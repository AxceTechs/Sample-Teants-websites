export const ASSIGN = `WITH t AS (INSERT INTO tenants (full_name, phone, created_by)
  SELECT $2::text, $3::text, $4::text WHERE $1::uuid IS NULL RETURNING id),
l AS (INSERT INTO leases (unit_id, start_date, rent_amount, period_count, period_unit, currency, track_from, created_by, opening_balance, deposit)
  VALUES ($5, $6::date, $7, $8, $9, $10, $11, $4::text, $12, $13) RETURNING id)
INSERT INTO lease_tenants (lease_id, tenant_id, is_primary, joined_on)
SELECT l.id, COALESCE($1::uuid, (SELECT id FROM t)), true, $6::date FROM l`;
