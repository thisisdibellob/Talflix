package talflix.search.service;

import talflix.escapemap.domain.type.Genre;
import talflix.search.domain.SearchGenreLog;
import talflix.search.repository.SearchGenreLogRepository;
import java.util.List;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import talflix.common.text.SearchTextNormalizer;
import talflix.search.domain.SearchLog;
import talflix.search.repository.SearchLogRepository;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

/**
 * 회원 검색어 기록을 저장한다.
 *
 * <p>앱은 입력하는 동안 검색을 보내기 때문에 "점" → "점프" → "점프맵"이 각각 요청으로 들어온다.
 * {@link #MERGE_WINDOW} 안에 들어온 검색어가 직전 검색어를 늘리거나 줄인 것이면
 * 새 행을 만들지 않고 직전 행을 교체해서, 회원이 최종적으로 입력한 검색어만 남긴다.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class SearchLogService {

    static final Duration MERGE_WINDOW = Duration.ofSeconds(10);
    /** 이 시간 안에 같은 장르를 다시 고르면 한 번만 기록한다. */
    static final Duration GENRE_DEDUP_WINDOW = Duration.ofMinutes(30);
    private static final int MAX_KEYWORD_LENGTH = 100;

    private final SearchLogRepository searchLogRepository;
    private final SearchGenreLogRepository searchGenreLogRepository;

    public void recordSearch(UUID memberUuid, String keyword, long resultCount) {
        String trimmed = keyword == null ? "" : keyword.strip();
        String normalized = SearchTextNormalizer.normalize(trimmed);
        if (memberUuid == null || normalized.isEmpty()) {
            return;
        }

        String storedKeyword = truncate(trimmed);
        String storedNormalized = truncate(normalized);
        Instant now = Instant.now();

        Optional<SearchLog> mergeTarget = findRecent(memberUuid, now)
                .filter(previous -> isRefinement(previous.getNormalizedKeyword(), storedNormalized));

        if (mergeTarget.isPresent()) {
            mergeTarget.get().refine(storedKeyword, storedNormalized, resultCount, now);
            return;
        }

        searchLogRepository.save(SearchLog.create(memberUuid, storedKeyword, storedNormalized, resultCount, now));
    }

    /** 카테고리 검색에서 고른 장르를 기록한다. */
    public void recordGenres(UUID memberUuid, List<Genre> genres) {
        if (memberUuid == null) {
            return;
        }

        Instant now = Instant.now();
        Instant windowStart = now.minus(GENRE_DEDUP_WINDOW);
        genres.stream()
                .filter(Objects::nonNull)
                .filter(genre -> !searchGenreLogRepository.existsByMemberUuidAndGenreAndSearchedAtAfter(
                        memberUuid, genre, windowStart))
                .forEach(genre -> searchGenreLogRepository.save(
                        SearchGenreLog.create(memberUuid, genre, now)));
    }

    private Optional<SearchLog> findRecent(UUID memberUuid, Instant now) {
        Instant windowStart = now.minus(MERGE_WINDOW);
        return searchLogRepository.findFirstByMemberUuidOrderBySearchedAtDesc(memberUuid)
                .filter(previous -> previous.getSearchedAt().isAfter(windowStart));
    }

    private static boolean isRefinement(String previous, String current) {
        return current.startsWith(previous) || previous.startsWith(current);
    }

    private static String truncate(String value) {
        return value.length() <= MAX_KEYWORD_LENGTH
                ? value
                : value.substring(0, MAX_KEYWORD_LENGTH);
    }
}
