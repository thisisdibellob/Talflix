-- Adds map identifiers, ordered member-map collections, normalized search fields,
-- and the member download counter date.
ALTER TABLE escape_map
    ADD COLUMN uuid UUID;

UPDATE escape_map
SET uuid = gen_random_uuid()
WHERE uuid IS NULL;

ALTER TABLE escape_map
    ALTER COLUMN uuid SET NOT NULL;

CREATE UNIQUE INDEX ux_escape_map_uuid
    ON escape_map(uuid);

CREATE TEMPORARY TABLE member_like_maps_ordered AS
SELECT member_uuid,
       map_code,
       ROW_NUMBER() OVER (
           PARTITION BY member_uuid
           ORDER BY map_code
       ) - 1 AS map_order
FROM member_like_maps;

DELETE FROM member_like_maps;

ALTER TABLE member_like_maps
    ADD COLUMN map_order INTEGER;

INSERT INTO member_like_maps (member_uuid, map_code, map_order)
SELECT member_uuid, map_code, map_order
FROM member_like_maps_ordered;

DROP TABLE member_like_maps_ordered;

ALTER TABLE member_like_maps
    ALTER COLUMN map_order SET NOT NULL;

CREATE UNIQUE INDEX ux_member_like_maps_order
    ON member_like_maps(member_uuid, map_order);

CREATE UNIQUE INDEX ux_member_like_maps_member_map
    ON member_like_maps(member_uuid, map_code);

CREATE TEMPORARY TABLE member_favorite_maps_ordered AS
SELECT member_uuid,
       map_code,
       ROW_NUMBER() OVER (
           PARTITION BY member_uuid
           ORDER BY map_code
       ) - 1 AS map_order
FROM member_favorite_maps;

DELETE FROM member_favorite_maps;

ALTER TABLE member_favorite_maps
    ADD COLUMN map_order INTEGER;

INSERT INTO member_favorite_maps (member_uuid, map_code, map_order)
SELECT member_uuid, map_code, map_order
FROM member_favorite_maps_ordered;

DROP TABLE member_favorite_maps_ordered;

ALTER TABLE member_favorite_maps
    ALTER COLUMN map_order SET NOT NULL;

CREATE UNIQUE INDEX ux_member_favorite_maps_order
    ON member_favorite_maps(member_uuid, map_order);

CREATE UNIQUE INDEX ux_member_favorite_maps_member_map
    ON member_favorite_maps(member_uuid, map_code);

ALTER TABLE escape_map
    ADD COLUMN normalized_title VARCHAR(255);

ALTER TABLE escape_map
    ADD COLUMN normalized_creator VARCHAR(255);

UPDATE escape_map
SET normalized_title = lower(regexp_replace(title, '\s+', '', 'g')),
    normalized_creator = lower(regexp_replace(creator, '\s+', '', 'g'));

ALTER TABLE escape_map
    ALTER COLUMN normalized_title SET NOT NULL;

ALTER TABLE escape_map
    ALTER COLUMN normalized_creator SET NOT NULL;

ALTER TABLE escape_map
    ALTER COLUMN source_url TYPE TEXT;

ALTER TABLE member
    ADD COLUMN download_count_date DATE;
