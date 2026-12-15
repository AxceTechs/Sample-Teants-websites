CREATE EXTENSION IF NOT EXISTS "pgcrypto";

DO $$ BEGIN CREATE TYPE house_type AS ENUM ('land','residential','industrial','commercial');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE period_unit AS ENUM ('day','week','month','year');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE currency_code AS ENUM ('XAF','NGN');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS collections (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text NOT NULL,
  description text,
  is_default  boolean NOT NULL DEFAULT false,
  created_by  text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS collections_name_ci ON collections (lower(name));
CREATE UNIQUE INDEX IF NOT EXISTS one_default_collection ON collections (is_default) WHERE is_default;

CREATE TABLE IF NOT EXISTS houses (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id  uuid NOT NULL REFERENCES collections(id) ON DELETE RESTRICT,
  nickname       text NOT NULL,
  address        text NOT NULL,
  location       text NOT NULL,
  type           house_type NOT NULL,
  notes          text,
  created_by     text NOT NULL,
  created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS houses_collection_idx ON houses(collection_id);

-- House photos: slot 1 = main, slot 2 = secondary
CREATE TABLE IF NOT EXISTS house_images (
  house_id    uuid NOT NULL REFERENCES houses(id) ON DELETE CASCADE,
  slot        smallint NOT NULL CHECK (slot IN (1,2)),
  mime        text NOT NULL CHECK (mime IN ('image/jpeg','image/png','image/webp')),
  data        bytea NOT NULL,
  byte_size   integer NOT NULL CHECK (byte_size > 0 AND byte_size <= 1048576),
  updated_by  text NOT NULL,
  updated_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (house_id, slot)
);

CREATE TABLE IF NOT EXISTS units (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  house_id              uuid NOT NULL REFERENCES houses(id) ON DELETE CASCADE,
  label                 text NOT NULL,                 -- "Apartment 1", "Plot A"
  default_rent_amount   numeric(14,2),
  default_period_count  integer CHECK (default_period_count BETWEEN 1 AND 3650),
  default_period_unit   period_unit,
  default_currency      currency_code,
  notes                 text,
  archived_at           timestamptz,                   -- soft delete when history exists
  created_by            text NOT NULL,
  created_at            timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS units_label_unique
  ON units (house_id, lower(label)) WHERE archived_at IS NULL;
CREATE INDEX IF NOT EXISTS units_house_idx ON units(house_id);

CREATE TABLE IF NOT EXISTS tenants (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name        text NOT NULL,
  phone            text,
  email            text,
  national_id      text,
  occupation       text,
  emergency_name   text,
  emergency_phone  text,
  notes            text,
  created_by       text NOT NULL,
  created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS tenants_name_idx ON tenants (lower(full_name));

CREATE TABLE IF NOT EXISTS tenant_images (
  tenant_id   uuid PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
  mime        text NOT NULL CHECK (mime IN ('image/jpeg','image/png','image/webp')),
  data        bytea NOT NULL,
  byte_size   integer NOT NULL CHECK (byte_size > 0 AND byte_size <= 1048576),
  updated_by  text NOT NULL,
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS leases (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id       uuid NOT NULL REFERENCES units(id) ON DELETE RESTRICT,
  start_date    date NOT NULL,
  end_date      date,                                   -- NULL = active
  rent_amount   numeric(14,2) NOT NULL CHECK (rent_amount >= 0),
  period_count  integer NOT NULL CHECK (period_count BETWEEN 1 AND 3650),  -- custom: "every N ..."
  period_unit   period_unit NOT NULL,                                       -- day | week | month | year
  currency      currency_code NOT NULL,
  deposit       numeric(14,2) NOT NULL DEFAULT 0,       -- informational only
  notes         text,
  created_by    text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date IS NULL OR end_date >= start_date)
);
CREATE UNIQUE INDEX IF NOT EXISTS one_active_lease_per_unit ON leases (unit_id) WHERE end_date IS NULL;

CREATE TABLE IF NOT EXISTS lease_tenants (
  lease_id    uuid NOT NULL REFERENCES leases(id) ON DELETE CASCADE,
  tenant_id   uuid NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
  is_primary  boolean NOT NULL DEFAULT false,
  joined_on   date NOT NULL,
  left_on     date,
  PRIMARY KEY (lease_id, tenant_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS one_primary_per_lease
  ON lease_tenants (lease_id) WHERE is_primary AND left_on IS NULL;
CREATE INDEX IF NOT EXISTS lease_tenants_tenant_idx ON lease_tenants(tenant_id);

CREATE TABLE IF NOT EXISTS rent_charges (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lease_id      uuid NOT NULL REFERENCES leases(id) ON DELETE CASCADE,
  period_start  date NOT NULL,
  period_end    date NOT NULL,
  due_date      date NOT NULL,                          -- = period_start
  amount_due    numeric(14,2) NOT NULL,                 -- snapshot of lease rent at generation time
  UNIQUE (lease_id, period_start)
);
CREATE INDEX IF NOT EXISTS charges_lease_idx ON rent_charges(lease_id);

CREATE SEQUENCE IF NOT EXISTS receipt_seq START 1;

-- Payments are IMMUTABLE: to fix a mistake, VOID and re-enter.
CREATE TABLE IF NOT EXISTS payments (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  receipt_no         bigint NOT NULL UNIQUE DEFAULT nextval('receipt_seq'),
  lease_id           uuid NOT NULL REFERENCES leases(id) ON DELETE RESTRICT,
  paid_by_tenant_id  uuid REFERENCES tenants(id) ON DELETE RESTRICT,
  amount             numeric(14,2) NOT NULL CHECK (amount > 0),
  currency           currency_code NOT NULL,
  paid_on            date NOT NULL,
  method             text NOT NULL DEFAULT 'cash',      -- cash | bank_transfer | mobile_money | other
  reference          text,
  note               text,                              -- "Reason / note" box
  snapshot           jsonb NOT NULL,                    -- frozen receipt data (section 10.2)
  created_by         text NOT NULL,
  created_at         timestamptz NOT NULL DEFAULT now(),
  voided_at          timestamptz,
  voided_by          text,
  void_reason        text,
  CHECK ((voided_at IS NULL) = (voided_by IS NULL))
);
CREATE INDEX IF NOT EXISTS payments_lease_idx ON payments(lease_id, created_at);
ALTER TABLE leases ADD COLUMN IF NOT EXISTS track_from date;
ALTER TABLE units ADD COLUMN IF NOT EXISTS unit_type text;
ALTER TABLE leases ADD COLUMN IF NOT EXISTS rent_history jsonb NOT NULL DEFAULT '[]';
CREATE TABLE IF NOT EXISTS unit_files (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), unit_id uuid NOT NULL REFERENCES units(id) ON DELETE CASCADE, name text NOT NULL, mime text NOT NULL, data bytea NOT NULL, byte_size int NOT NULL, created_by text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE collections ADD COLUMN IF NOT EXISTS currency currency_code NOT NULL DEFAULT 'XAF';
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS is_owner boolean NOT NULL DEFAULT false;
ALTER TABLE leases ADD COLUMN IF NOT EXISTS rent_mode text CHECK (rent_mode IN ('income','none','outgoing'));
ALTER TABLE leases ADD COLUMN IF NOT EXISTS opening_balance numeric(14,2) NOT NULL DEFAULT 0;
CREATE TABLE IF NOT EXISTS activity_log (id bigserial PRIMARY KEY, at timestamptz NOT NULL DEFAULT now(), actor text NOT NULL, text text NOT NULL, house_id uuid, unit_id uuid, tenant_id uuid);
CREATE INDEX IF NOT EXISTS activity_at_idx ON activity_log (at DESC);
CREATE INDEX IF NOT EXISTS payments_paid_on_idx ON payments (paid_on);
