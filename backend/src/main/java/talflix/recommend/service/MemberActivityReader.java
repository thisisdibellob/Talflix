package talflix.recommend.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import talflix.activity.repository.MapDismissRepository;
import talflix.activity.repository.MapDownloadRepository;
import talflix.activity.repository.MapLikeRepository;
import talflix.activity.repository.MapViewRepository;
import talflix.activity.repository.MapZzimRepository;
import talflix.recommend.RecommendProperties;
import talflix.recommend.domain.MemberActivity;
import talflix.search.repository.SearchGenreLogRepository;
import talflix.search.repository.SearchLogRepository;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

/** 추천에 필요한 회원의 활동 기록을 커넥션 하나로 읽는다. */
@Component
@RequiredArgsConstructor
public class MemberActivityReader {

    private final MapLikeRepository mapLikeRepository;
    private final MapZzimRepository mapZzimRepository;
    private final MapDownloadRepository mapDownloadRepository;
    private final MapDismissRepository mapDismissRepository;
    private final MapViewRepository mapViewRepository;
    private final SearchLogRepository searchLogRepository;
    private final SearchGenreLogRepository searchGenreLogRepository;
    private final RecommendProperties properties;

    @Transactional(readOnly = true)
    public MemberActivity read(UUID memberUuid, Instant now) {
        Instant viewSince = now.minus(Duration.ofDays(properties.signal().viewLookbackDays()));
        Instant recentViewSince = now.minus(Duration.ofDays(properties.score().ignoredViewDays()));
        Instant searchSince = now.minus(Duration.ofDays(properties.signal().searchLookbackDays()));

        return new MemberActivity(
                mapLikeRepository.findActivityTimes(memberUuid),
                mapZzimRepository.findActivityTimes(memberUuid),
                mapDownloadRepository.findActivityTimes(memberUuid),
                mapDismissRepository.findActivityTimes(memberUuid),
                mapViewRepository.summarize(memberUuid, viewSince, recentViewSince),
                searchLogRepository
                        .findTop50ByMemberUuidAndSearchedAtAfterOrderBySearchedAtDesc(memberUuid, searchSince)
                        .stream()
                        .map(log -> new MemberActivity.KeywordSearch(
                                log.getNormalizedKeyword(), log.getSearchedAt()))
                        .toList(),
                searchGenreLogRepository
                        .findTop50ByMemberUuidAndSearchedAtAfterOrderBySearchedAtDesc(memberUuid, searchSince)
                        .stream()
                        .map(log -> new MemberActivity.GenreSearch(log.getGenre(), log.getSearchedAt()))
                        .toList()
        );
    }
}
