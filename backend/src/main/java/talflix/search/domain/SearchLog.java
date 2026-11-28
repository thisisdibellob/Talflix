package talflix.search.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "search_log")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SearchLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "member_uuid", nullable = false, updatable = false)
    private UUID memberUuid;

    @Column(nullable = false, length = 100)
    private String keyword;

    @Column(name = "normalized_keyword", nullable = false, length = 100)
    private String normalizedKeyword;

    @Column(name = "result_count", nullable = false)
    private Long resultCount;

    @Column(name = "searched_at", nullable = false)
    private Instant searchedAt;

    public static SearchLog create(
            UUID memberUuid,
            String keyword,
            String normalizedKeyword,
            long resultCount,
            Instant searchedAt
    ) {
        SearchLog log = new SearchLog();
        log.memberUuid = Objects.requireNonNull(memberUuid);
        log.keyword = Objects.requireNonNull(keyword);
        log.normalizedKeyword = Objects.requireNonNull(normalizedKeyword);
        log.resultCount = resultCount;
        log.searchedAt = Objects.requireNonNull(searchedAt);
        return log;
    }

    /** 직후에 이어서 입력한 검색어로 이 행의 검색어를 교체한다. */
    public void refine(String keyword, String normalizedKeyword, long resultCount, Instant searchedAt) {
        this.keyword = Objects.requireNonNull(keyword);
        this.normalizedKeyword = Objects.requireNonNull(normalizedKeyword);
        this.resultCount = resultCount;
        this.searchedAt = Objects.requireNonNull(searchedAt);
    }
}
