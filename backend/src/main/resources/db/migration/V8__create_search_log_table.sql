-- 회원 검색어 기록. 추천의 취향 신호와 인기 검색어 집계에 사용한다.
-- 입력 중 연속으로 들어온 검색어는 한 행으로 합친다 (SearchLogService 참고).

CREATE TABLE search_log (
    id BIGSERIAL PRIMARY KEY,
    member_uuid UUID NOT NULL REFERENCES member(uuid) ON DELETE CASCADE,
    keyword VARCHAR(100) NOT NULL,
    normalized_keyword VARCHAR(100) NOT NULL,
    result_count BIGINT NOT NULL,
    searched_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX idx_search_log_member_searched_at ON search_log(member_uuid, searched_at DESC);
CREATE INDEX idx_search_log_normalized_keyword_searched_at ON search_log(normalized_keyword, searched_at DESC);
