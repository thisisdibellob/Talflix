package talflix.recommend.service;

import org.springframework.stereotype.Service;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.dto.SimpleMapInfo;
import talflix.escapemap.repository.EscapeMapRepository;
import talflix.escapemap.service.SimpleMapInfoMapper;
import talflix.home.dto.CategoryInfo;
import talflix.recommend.RecommendProperties;
import talflix.recommend.domain.MapCatalog;
import talflix.recommend.domain.MapRecommender;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/** 홈 화면의 회원별 추천작. 썸네일을 S3에서 확인하므로 트랜잭션을 열지 않는다. */
@Service
public class HomeRecommendService {

    private static final String CATEGORY_NAME = "추천작";
    private static final ZoneId ZONE = ZoneId.of("Asia/Seoul");

    private final MapCatalogProvider mapCatalogProvider;
    private final MemberActivityReader memberActivityReader;
    private final RecommendCacheService recommendCacheService;
    private final EscapeMapRepository escapeMapRepository;
    private final SimpleMapInfoMapper simpleMapInfoMapper;
    private final RecommendProperties properties;
    private final MapRecommender mapRecommender;

    public HomeRecommendService(
            MapCatalogProvider mapCatalogProvider,
            MemberActivityReader memberActivityReader,
            RecommendCacheService recommendCacheService,
            EscapeMapRepository escapeMapRepository,
            SimpleMapInfoMapper simpleMapInfoMapper,
            RecommendProperties properties
    ) {
        this.mapCatalogProvider = mapCatalogProvider;
        this.memberActivityReader = memberActivityReader;
        this.recommendCacheService = recommendCacheService;
        this.escapeMapRepository = escapeMapRepository;
        this.simpleMapInfoMapper = simpleMapInfoMapper;
        this.properties = properties;
        this.mapRecommender = new MapRecommender(properties);
    }

    public CategoryInfo getRecommendCategory(UUID memberUuid) {
        return new CategoryInfo(CATEGORY_NAME, toMapInfos(findMapIds(memberUuid)));
    }

    private List<Long> findMapIds(UUID memberUuid) {
        Optional<String> resultKey = recommendCacheService.findResultKey(memberUuid);
        Optional<List<Long>> cached = resultKey.flatMap(recommendCacheService::find);
        if (cached.isPresent()) {
            return cached.get();
        }

        List<Long> mapIds = calculate(memberUuid);
        resultKey.filter(key -> !mapIds.isEmpty())
                .ifPresent(key -> recommendCacheService.save(key, mapIds));
        return mapIds;
    }

    private List<Long> calculate(UUID memberUuid) {
        MapCatalog catalog = mapCatalogProvider.get();
        Instant now = Instant.now();
        // 새로고침해도 하루 동안은 같은 발견 맵이 나오도록 회원과 날짜로 시드를 만든다.
        long seed = memberUuid.getMostSignificantBits()
                ^ memberUuid.getLeastSignificantBits()
                ^ (LocalDate.ofInstant(now, ZONE).toEpochDay() * 0xBF58476D1CE4E5B9L);
        return mapRecommender.recommend(catalog, memberActivityReader.read(memberUuid, now), now, seed);
    }

    private List<SimpleMapInfo> toMapInfos(List<Long> mapIds) {
        Map<Long, EscapeMap> mapById = escapeMapRepository.findAllById(mapIds).stream()
                .collect(Collectors.toMap(EscapeMap::getId, Function.identity()));

        // 변환에 실패한 맵은 뒤에 있는 예비 맵이 대신한다.
        return mapIds.stream()
                .map(mapById::get)
                .filter(Objects::nonNull)
                .map(simpleMapInfoMapper::from)
                .flatMap(Optional::stream)
                .limit(properties.selection().size())
                .toList();
    }
}
