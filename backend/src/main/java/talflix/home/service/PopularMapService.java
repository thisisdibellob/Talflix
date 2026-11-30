package talflix.home.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import talflix.activity.repository.MapActivityCount;
import talflix.activity.repository.MapDownloadRepository;
import talflix.activity.repository.MapLikeRepository;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.repository.EscapeMapRepository;

import java.time.Duration;
import java.time.Instant;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/** 최근 좋아요와 다운로드를 합산한 홈 인기작. 모자라면 누적 좋아요와 다운로드로 채운다. */
@Service
@RequiredArgsConstructor
public class PopularMapService {

    private static final Duration PERIOD = Duration.ofDays(7);
    private static final double LIKE_WEIGHT = 0.4;
    private static final double DOWNLOAD_WEIGHT = 0.6;

    private final MapLikeRepository mapLikeRepository;
    private final MapDownloadRepository mapDownloadRepository;
    private final EscapeMapRepository escapeMapRepository;

    /**
     * 최근 점수가 높은 순으로 {@code count}개를 반환한다. 모자라면 누적 점수가 높은 맵으로 뒤를 채운다.
     * 채워도 모자라면 빈 리스트를 반환한다.
     */
    public List<EscapeMap> findPopularMaps(int count) {
        Instant since = Instant.now().minus(PERIOD);
        List<Long> recentIds = rank(
                toCountByMapId(mapLikeRepository.countMembersByMapSince(since)),
                toCountByMapId(mapDownloadRepository.countMembersByMapSince(since)));

        Map<Long, EscapeMap> mapById = escapeMapRepository.findAll().stream()
                .collect(Collectors.toMap(EscapeMap::getId, Function.identity()));
        Set<Long> selectedIds = new LinkedHashSet<>(recentIds);
        if (selectedIds.size() < count) {
            selectedIds.addAll(rankByTotal(mapById.values()));
        }

        List<EscapeMap> maps = selectedIds.stream()
                .map(mapById::get)
                .filter(Objects::nonNull)
                .limit(count)
                .toList();
        return maps.size() < count ? List.of() : maps;
    }

    private static List<Long> rankByTotal(Collection<EscapeMap> maps) {
        return rank(
                toTotalByMapId(maps, EscapeMap::getLikeCount),
                toTotalByMapId(maps, EscapeMap::getDownloadCount));
    }

    /** 활동이 있는 맵만 점수순으로 정렬한다. 점수가 같으면 다운로드가 많은 맵, 그다음 id가 작은 맵을 앞에 둔다. */
    private static List<Long> rank(Map<Long, Long> likes, Map<Long, Long> downloads) {
        Set<Long> mapIds = new HashSet<>(likes.keySet());
        mapIds.addAll(downloads.keySet());

        long maxLikes = max(likes);
        long maxDownloads = max(downloads);
        return mapIds.stream()
                .sorted(Comparator
                        .comparingDouble((Long id) ->
                                LIKE_WEIGHT * ratio(likes.getOrDefault(id, 0L), maxLikes)
                                        + DOWNLOAD_WEIGHT * ratio(downloads.getOrDefault(id, 0L), maxDownloads))
                        .thenComparingLong(id -> downloads.getOrDefault(id, 0L))
                        .reversed()
                        .thenComparing(Comparator.naturalOrder()))
                .toList();
    }

    private static Map<Long, Long> toTotalByMapId(
            Collection<EscapeMap> maps,
            Function<EscapeMap, Integer> total
    ) {
        return maps.stream()
                .filter(map -> total.apply(map) > 0)
                .collect(Collectors.toMap(EscapeMap::getId, map -> total.apply(map).longValue()));
    }

    private static Map<Long, Long> toCountByMapId(List<MapActivityCount> counts) {
        return counts.stream()
                .collect(Collectors.toMap(MapActivityCount::mapId, MapActivityCount::memberCount));
    }

    private static long max(Map<Long, Long> counts) {
        return counts.values().stream().mapToLong(Long::longValue).max().orElse(0);
    }

    private static double ratio(long count, long max) {
        return max == 0 ? 0 : (double) count / max;
    }
}
