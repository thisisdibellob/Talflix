-- 카테고리 검색에서 고른 장르 기록. 추천의 취향 신호로 사용한다.
-- 짧은 시간 안에 같은 장르를 다시 고른 경우는 한 번만 기록한다 (SearchLogService 참고).

CREATE TABLE search_genre_log (
    id BIGSERIAL PRIMARY KEY,
    member_uuid UUID NOT NULL REFERENCES member(uuid) ON DELETE CASCADE,
    genre VARCHAR(255) NOT NULL,
    searched_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX idx_search_genre_log_member_searched_at ON search_genre_log(member_uuid, searched_at DESC);
