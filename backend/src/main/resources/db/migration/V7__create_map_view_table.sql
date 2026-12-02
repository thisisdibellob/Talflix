-- Map detail view log, used as an implicit preference signal for recommendations.
-- Repeated views of the same map by the same member within a short window are recorded once.

CREATE TABLE map_view (
    id BIGSERIAL PRIMARY KEY,
    member_uuid UUID NOT NULL REFERENCES member(uuid) ON DELETE CASCADE,
    map_id BIGINT NOT NULL REFERENCES escape_map(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX idx_map_view_member_map_created_at ON map_view(member_uuid, map_id, created_at DESC);
CREATE INDEX idx_map_view_member_created_at ON map_view(member_uuid, created_at DESC);
CREATE INDEX idx_map_view_map_created_at ON map_view(map_id, created_at DESC);
