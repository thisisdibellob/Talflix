-- 회원이 "관심없음"으로 표시한 맵. 추천 결과에서 제외하고, 해당 맵의 속성은 감점하는 데 사용한다.
-- 현재 상태를 저장하는 테이블이라 회원과 맵 조합당 한 행만 둔다.

CREATE TABLE map_dismiss (
    id BIGSERIAL PRIMARY KEY,
    member_uuid UUID NOT NULL REFERENCES member(uuid) ON DELETE CASCADE,
    map_id BIGINT NOT NULL REFERENCES escape_map(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uk_map_dismiss_member_map UNIQUE (member_uuid, map_id)
);

CREATE INDEX idx_map_dismiss_member_created_at ON map_dismiss(member_uuid, created_at DESC);
CREATE INDEX idx_map_dismiss_map_created_at ON map_dismiss(map_id, created_at DESC);
