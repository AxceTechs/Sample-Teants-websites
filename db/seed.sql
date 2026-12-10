INSERT INTO collections (name, description, is_default, created_by)
VALUES ('General Collections', 'Default collection', true, 'system')
ON CONFLICT DO NOTHING;
