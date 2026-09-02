ALTER TABLE escape_map
    ADD COLUMN uuid UUID;

UPDATE escape_map
SET uuid = gen_random_uuid()
WHERE uuid IS NULL;

ALTER TABLE escape_map
    ALTER COLUMN uuid SET NOT NULL;

CREATE UNIQUE INDEX ux_escape_map_uuid
    ON escape_map(uuid);
