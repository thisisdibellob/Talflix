-- Timestamped member activity on maps (like / zzim / download), used for recommendations.
-- map_like and map_zzim hold the current state (one row per member and map).
-- map_download is an append-only log (one row per download).

CREATE TABLE map_like (
    id BIGSERIAL PRIMARY KEY,
    member_uuid UUID NOT NULL REFERENCES member(uuid) ON DELETE CASCADE,
    map_id BIGINT NOT NULL REFERENCES escape_map(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uk_map_like_member_map UNIQUE (member_uuid, map_id)
);

CREATE INDEX idx_map_like_member_created_at ON map_like(member_uuid, created_at DESC);
CREATE INDEX idx_map_like_map_created_at ON map_like(map_id, created_at DESC);

CREATE TABLE map_zzim (
    id BIGSERIAL PRIMARY KEY,
    member_uuid UUID NOT NULL REFERENCES member(uuid) ON DELETE CASCADE,
    map_id BIGINT NOT NULL REFERENCES escape_map(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uk_map_zzim_member_map UNIQUE (member_uuid, map_id)
);

CREATE INDEX idx_map_zzim_member_created_at ON map_zzim(member_uuid, created_at DESC);
CREATE INDEX idx_map_zzim_map_created_at ON map_zzim(map_id, created_at DESC);

CREATE TABLE map_download (
    id BIGSERIAL PRIMARY KEY,
    member_uuid UUID NOT NULL REFERENCES member(uuid) ON DELETE CASCADE,
    map_id BIGINT NOT NULL REFERENCES escape_map(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX idx_map_download_member_created_at ON map_download(member_uuid, created_at DESC);
CREATE INDEX idx_map_download_map_created_at ON map_download(map_id, created_at DESC);

-- Backfill from the existing member collections. They have no timestamps,
-- so existing rows get the migration time.
INSERT INTO map_like (member_uuid, map_id, created_at)
SELECT DISTINCT l.member_uuid, m.id, NOW()
FROM member_like_maps l
JOIN escape_map m ON m.code = l.map_code;

INSERT INTO map_zzim (member_uuid, map_id, created_at)
SELECT DISTINCT z.member_uuid, m.id, NOW()
FROM member_favorite_maps z
JOIN escape_map m ON m.code = z.map_code;

INSERT INTO map_download (member_uuid, map_id, created_at)
SELECT DISTINCT d.member_uuid, m.id, NOW()
FROM member_download_maps d
JOIN escape_map m ON m.code = d.map_code;
