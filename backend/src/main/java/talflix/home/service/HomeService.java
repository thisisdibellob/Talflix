package talflix.home.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.domain.type.*;
import talflix.escapemap.dto.SimpleMapInfo;
import talflix.escapemap.repository.EscapeMapRepository;
import talflix.escapemap.service.MapImageService;
import talflix.escapemap.service.SimpleMapInfoMapper;
import talflix.home.dto.*;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class HomeService {

    private final EscapeMapRepository escapeMapRepository;
    private final HomeMapCacheService homeMapCacheService;
    private final SimpleMapInfoMapper simpleMapInfoMapper;
    private final MapImageService mapImageService;
    private final PopularMapService popularMapService;

    private static final int COUNT_PER_CATEGORY = 20;
    private static final int POPULAR_COUNT = 10;


    public HomeResponse getHomeMaps() {
        CachedHomeResponse cached = homeMapCacheService.getHomeResponse()
                .orElseGet(this::refreshHomeCache);
        return toHomeResponse(cached);
    }

    public CachedHomeResponse refreshHomeCache() {
        return homeMapCacheService.saveHomeResponse(generateHomeResponse());
    }

    // CachedSimpleMapInfo -> SimpleMapInfo로 변경하는 메서드
    private HomeResponse toHomeResponse(CachedHomeResponse cached) {
        List<CategoryInfo> categories = cached.categoryInfos().stream()
                .map(category -> new CategoryInfo(
                        category.category(),
                        category.maps().stream()
                                .map(simpleMapInfoMapper::from)
                                .flatMap(Optional::stream)
                                .toList()
                ))
                .toList();

        return new HomeResponse(categories, cached.modifiedAt());
    }

    private CachedHomeResponse generateHomeResponse() {

        List<CachedCategoryInfo> categoryInfos = new ArrayList<>();

        categoryInfos.add(getBannerCategory());
//        categoryInfos.add(getRecommendCategory());
        categoryInfos.add(getRecentCategory());
        categoryInfos.add(getStoryCategory());
        // 비어 있으면 앱에 제목만 남으므로 카테고리를 넣지 않는다.
        CachedCategoryInfo popularCategory = getPopularCategory();
        if (!popularCategory.maps().isEmpty()) {
            categoryInfos.add(popularCategory);
        }
        categoryInfos.add(getJumpCategory());
        categoryInfos.add(getLittleTimeCategory());
        categoryInfos.add(getHardCategory());
        categoryInfos.add(getOriginalCategory());
        categoryInfos.add(getLargeScaleCategory());
        categoryInfos.add(getForeignCategory());
        categoryInfos.add(getPuzzleCategory());
        categoryInfos.add(getQualityCategory());
        categoryInfos.add(getActionCategory());
        categoryInfos.add(getDropperCategory());
        categoryInfos.add(getHorrorCategory());
        categoryInfos.add(getForOnePersonCategory());
        categoryInfos.add(getAdventureCategory());
        categoryInfos.add(getMasterPieceCategory());
        categoryInfos.add(getForeignJumpCategory());

        return new CachedHomeResponse(categoryInfos);
    }

    private CachedCategoryInfo getBannerCategory() {
        List<String> codeList = List.of(
                "001029",
                "003010",
                "002022",
                "401001",
                "003013"
        );

        Map<String, EscapeMap> mapByCode = escapeMapRepository
                .findAllByCodeIn(codeList)
                .stream()
                .collect(Collectors.toMap(
                        EscapeMap::getCode,
                        Function.identity()
                ));

        List<CachedSimpleMapInfo> cachedSimpleMapInfo = codeList.stream()
                .map(mapByCode::get)
                .filter(Objects::nonNull)
                .map(this::toCachedInfo)
                .toList();

        return new CachedCategoryInfo("홈배너", cachedSimpleMapInfo);
    }

//    private CategoryInfo getRecommendCategory() {}

    private CachedCategoryInfo getOriginalCategory() {

        List<CachedSimpleMapInfo> cachedSimpleMapInfos = escapeMapRepository
                .findByCodeStartingWith("901")
                .stream()
                .map(this::toCachedInfo)
                .toList();

        return new CachedCategoryInfo("탈플릭스 오리지널 작품", cachedSimpleMapInfos);
    }

    private CachedCategoryInfo getRecentCategory() {

        List<CachedSimpleMapInfo> cachedSimpleMapInfos = escapeMapRepository
                .findRecentMaps(PageRequest.of(0, COUNT_PER_CATEGORY))
                .stream()
                .map(this::toCachedInfo)
                .toList();

        return new CachedCategoryInfo("최신작", cachedSimpleMapInfos);
    }

    private CachedCategoryInfo getPopularCategory() {

        List<CachedSimpleMapInfo> cachedSimpleMapInfos = popularMapService
                .findPopularMaps(POPULAR_COUNT)
                .stream()
                .map(this::toCachedInfo)
                .toList();

        return new CachedCategoryInfo("이번주 인기작 TOP 10", cachedSimpleMapInfos);
    }

    private CachedCategoryInfo getStoryCategory() {

        List<CachedSimpleMapInfo> selected = getCategoryFromGenre(Genre.STORY);

        return new CachedCategoryInfo("스토리 탈출맵", selected);
    }

    private CachedCategoryInfo getJumpCategory() {

        List<CachedSimpleMapInfo> selected = getCategoryFromGenre(Genre.JUMP);

        return new CachedCategoryInfo("점프맵 마니아를 위한 탈출맵", selected);
    }

    private CachedCategoryInfo getLittleTimeCategory() {

        List<CachedSimpleMapInfo> cachedSimpleMapInfos = escapeMapRepository.findAll().stream()
                .filter(map -> map.getPlaytime() == Playtime.TIME_5M)
                .map(this::toCachedInfo)
                .toList();

        return new CachedCategoryInfo("빠르게 끝낼 수 있는 간단한 탈출맵", shuffled(cachedSimpleMapInfos));
    }

    private CachedCategoryInfo getHardCategory() {

        List<CachedSimpleMapInfo> cachedSimpleMapInfos = escapeMapRepository.findAll().stream()
                .filter(map -> map.getDifficulty() == Difficulty.HARD)
                .map(this::toCachedInfo)
                .toList();

        return new CachedCategoryInfo("난이도 최상 탈출맵", shuffled(cachedSimpleMapInfos));
    }

    private CachedCategoryInfo getLargeScaleCategory() {

        List<CachedSimpleMapInfo> cachedSimpleMapInfos = escapeMapRepository.findAll().stream()
                .filter(map -> map.getPlaytime().compareTo(Playtime.TIME_1H) >= 0)
                .map(this::toCachedInfo)
                .toList();

        return new CachedCategoryInfo("대규모 탈출맵", shuffled(cachedSimpleMapInfos));
    }

    private CachedCategoryInfo getForeignCategory() {

        List<CachedSimpleMapInfo> cachedSimpleMapInfos = escapeMapRepository.findAll().stream()
                .filter(map -> map.getLanguage() != Language.KOREA)
                .map(this::toCachedInfo)
                .toList();

        return new CachedCategoryInfo("해외 탈출맵", shuffled(cachedSimpleMapInfos));
    }

    private CachedCategoryInfo getPuzzleCategory() {

        List<CachedSimpleMapInfo> selected = getCategoryFromGenre(Genre.PUZZLE);

        return new CachedCategoryInfo("퍼즐 탈출맵", selected);
    }

    private CachedCategoryInfo getQualityCategory() {

        List<CachedSimpleMapInfo> cachedSimpleMapInfos = escapeMapRepository.findAll().stream()
                .filter(map -> map.getQuality().compareTo(Quality.GOOD) >= 0)
                .map(this::toCachedInfo)
                .toList();

        return new CachedCategoryInfo("퀄리티가 보장된 탈출맵", shuffled(cachedSimpleMapInfos));
    }

    private CachedCategoryInfo getActionCategory() {

        List<CachedSimpleMapInfo> selected = getCategoryFromGenre(Genre.ACTION);

        return new CachedCategoryInfo("액션 탈출맵", selected);
    }

    private CachedCategoryInfo getDropperCategory() {

        List<CachedSimpleMapInfo> selected = getCategoryFromGenre(Genre.DROPPER);

        return new CachedCategoryInfo("드로퍼 탈출맵", selected);
    }

    private CachedCategoryInfo getHorrorCategory() {

        List<CachedSimpleMapInfo> selected = getCategoryFromGenre(Genre.HORROR);

        return new CachedCategoryInfo("공포 탈출맵", selected);
    }

    private CachedCategoryInfo getForOnePersonCategory() {

        List<CachedSimpleMapInfo> cachedSimpleMapInfos = escapeMapRepository.findAll().stream()
                .filter(map -> map.getPlayers() == 1)
                .map(this::toCachedInfo)
                .toList();

        return new CachedCategoryInfo("최고의 몰입을 선사하는 1인용 탈출맵", shuffled(cachedSimpleMapInfos));
    }

    private CachedCategoryInfo getAdventureCategory() {

        List<CachedSimpleMapInfo> selected = getCategoryFromGenre(Genre.ADVENTURE);

        return new CachedCategoryInfo("어드벤쳐 탈출맵", selected);
    }

    private CachedCategoryInfo getMasterPieceCategory() {

        List<CachedSimpleMapInfo> cachedSimpleMapInfos = escapeMapRepository.findAll().stream()
                .filter(map -> map.getQuality() == Quality.MASTERPIECE)
                .map(this::toCachedInfo)
                .toList();

        return new CachedCategoryInfo("세기의 명작 탈출맵", shuffled(cachedSimpleMapInfos));
    }

    private CachedCategoryInfo getForeignJumpCategory() {

        List<CachedSimpleMapInfo> cachedSimpleMapInfos = escapeMapRepository.findAll().stream()
                .filter(map -> map.getLanguage() != Language.KOREA)
                .filter(map -> map.getQuality().compareTo(Quality.GOOD) >= 0)
                .filter(map -> !map.getGenres().isEmpty() && map.getGenres().get(0) == Genre.JUMP)
                .map(this::toCachedInfo)
                .toList();

        return new CachedCategoryInfo("해외 명작 점프맵", shuffled(cachedSimpleMapInfos));
    }

    private List<CachedSimpleMapInfo> getCategoryFromGenre(Genre genre) {

        List<CachedSimpleMapInfo> cachedSimpleMapInfos = escapeMapRepository.findAll().stream()
                .filter(map -> map.getGenres().contains(genre))
                .map(this::toCachedInfo)
                .toList();

         return shuffled(cachedSimpleMapInfos);
    }

    private CachedSimpleMapInfo toCachedInfo(EscapeMap map) {
        return CachedSimpleMapInfo.from(
                map,
                mapImageService.resolveThumbnailKey(map.getCode())
        );
    }

    private List<CachedSimpleMapInfo> shuffled(List<CachedSimpleMapInfo> beforeShuffle) {

        List<CachedSimpleMapInfo> shuffled = new ArrayList<>(beforeShuffle);
        Collections.shuffle(shuffled);

        return shuffled.stream()
                .limit(COUNT_PER_CATEGORY)
                .toList();
    }
}
