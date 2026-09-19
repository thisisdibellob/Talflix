package talflix.home.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.domain.type.*;
import talflix.escapemap.dto.SimpleMapInfo;
import talflix.escapemap.repository.EscapeMapRepository;
import talflix.escapemap.service.SimpleMapInfoMapper;
import talflix.home.dto.CategoryInfo;
import talflix.home.dto.HomeResponse;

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

    private static final int COUNT_PER_CATEGORY = 20;


    public HomeResponse getHomeMaps() {
        return homeMapCacheService.getHomeResponse()
                .orElseGet(() -> {
                    HomeResponse homeResponse = generateHomeResponse();
                    homeMapCacheService.saveHomeResponse(homeResponse);
                    return homeResponse;
                });
    }

    public void refreshHomeCache() {
        HomeResponse homeResponse = generateHomeResponse();
        homeMapCacheService.saveHomeResponse(homeResponse);
    }

    private HomeResponse generateHomeResponse() {

        List<CategoryInfo> categoryInfos = new ArrayList<>();

        categoryInfos.add(getBannerCategory());
//        categoryInfos.add(getRecommendCategory());
        categoryInfos.add(getRecentCategory());
        categoryInfos.add(getStoryCategory());
        categoryInfos.add(getJumpCategory());
        categoryInfos.add(getOriginalCategory());
        categoryInfos.add(getLittleTimeCategory());
        categoryInfos.add(getHardCategory());
        categoryInfos.add(getLargeScalCategory());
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

        return new HomeResponse(categoryInfos);
    }

    private CategoryInfo getBannerCategory() {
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

        List<SimpleMapInfo> simpleMapsInfo = codeList.stream()
                .map(mapByCode::get)
                .filter(Objects::nonNull)
                .map(simpleMapInfoMapper::from)
                .flatMap(Optional::stream)
                .toList();

        return new CategoryInfo("홈배너", simpleMapsInfo);
    }

//    private CategoryInfo getRecommendCategory() {}

    private CategoryInfo getOriginalCategory() {

        List<SimpleMapInfo> simpleMapsInfo = escapeMapRepository
                .findByCodeStartingWith("901")
                .stream()
                .map(simpleMapInfoMapper::from)
                .flatMap(Optional::stream)
                .toList();

        return new CategoryInfo("탈플릭스 오리지널 작품", simpleMapsInfo);
    }

    private CategoryInfo getRecentCategory() {

        List<SimpleMapInfo> simpleMapsInfo = escapeMapRepository
                .findRecentMaps(PageRequest.of(0, COUNT_PER_CATEGORY))
                .stream()
                .map(simpleMapInfoMapper::from)
                .flatMap(Optional::stream)
                .toList();

        return new CategoryInfo("최신작", simpleMapsInfo);
    }

    private CategoryInfo getStoryCategory() {

        List<SimpleMapInfo> selected = getCategoryFromGenre(Genre.STORY);

        return new CategoryInfo("스토리 탈출맵", selected);
    }

    private CategoryInfo getJumpCategory() {

        List<SimpleMapInfo> selected = getCategoryFromGenre(Genre.JUMP);

        return new CategoryInfo("점프맵 마니아를 위한 탈출맵", selected);
    }

    private CategoryInfo getLittleTimeCategory() {

        List<SimpleMapInfo> simpleMapsInfo = escapeMapRepository.findAll().stream()
                .filter(map -> map.getPlaytime() == Playtime.TIME_5M)
                .map(simpleMapInfoMapper::from)
                .flatMap(Optional::stream)
                .toList();

        return new CategoryInfo("빠르게 끝낼 수 있는 간단한 탈출맵", shuffled(simpleMapsInfo));
    }

    private CategoryInfo getHardCategory() {

        List<SimpleMapInfo> simpleMapsInfo = escapeMapRepository.findAll().stream()
                .filter(map -> map.getDifficulty() == Difficulty.HARD)
                .map(simpleMapInfoMapper::from)
                .flatMap(Optional::stream)
                .toList();

        return new CategoryInfo("난이도 최상 탈출맵", shuffled(simpleMapsInfo));
    }

    private CategoryInfo getLargeScalCategory() {

        List<SimpleMapInfo> simpleMapsInfo = escapeMapRepository.findAll().stream()
                .filter(map -> map.getPlaytime().compareTo(Playtime.TIME_1H) >= 0)
                .map(simpleMapInfoMapper::from)
                .flatMap(Optional::stream)
                .toList();

        return new CategoryInfo("대규모 탈출맵", shuffled(simpleMapsInfo));
    }

    private CategoryInfo getForeignCategory() {

        List<SimpleMapInfo> simpleMapsInfo = escapeMapRepository.findAll().stream()
                .filter(map -> map.getLanguage() != Language.KOREA)
                .map(simpleMapInfoMapper::from)
                .flatMap(Optional::stream)
                .toList();

        return new CategoryInfo("해외 탈출맵", shuffled(simpleMapsInfo));
    }

    private CategoryInfo getPuzzleCategory() {

        List<SimpleMapInfo> selected = getCategoryFromGenre(Genre.PUZZLE);

        return new CategoryInfo("퍼즐 탈출맵", selected);
    }

    private CategoryInfo getQualityCategory() {

        List<SimpleMapInfo> simpleMapsInfo = escapeMapRepository.findAll().stream()
                .filter(map -> map.getQuality().compareTo(Quality.GOOD) >= 0)
                .map(simpleMapInfoMapper::from)
                .flatMap(Optional::stream)
                .toList();

        return new CategoryInfo("퀄리티가 보장된 탈출맵", shuffled(simpleMapsInfo));
    }

    private CategoryInfo getActionCategory() {

        List<SimpleMapInfo> selected = getCategoryFromGenre(Genre.ACTION);

        return new CategoryInfo("액션 탈출맵", selected);
    }

    private CategoryInfo getDropperCategory() {

        List<SimpleMapInfo> selected = getCategoryFromGenre(Genre.DROPPER);

        return new CategoryInfo("드로퍼 탈출맵", selected);
    }

    private CategoryInfo getHorrorCategory() {

        List<SimpleMapInfo> selected = getCategoryFromGenre(Genre.HORROR);

        return new CategoryInfo("공포 탈출맵", selected);
    }

    private CategoryInfo getForOnePersonCategory() {

        List<SimpleMapInfo> simpleMapsInfo = escapeMapRepository.findAll().stream()
                .filter(map -> map.getPlayers() == 1)
                .map(simpleMapInfoMapper::from)
                .flatMap(Optional::stream)
                .toList();

        return new CategoryInfo("최고의 몰입을 선사하는 1인용 탈출맵", shuffled(simpleMapsInfo));
    }

    private CategoryInfo getAdventureCategory() {

        List<SimpleMapInfo> selected = getCategoryFromGenre(Genre.ADVENTURE);

        return new CategoryInfo("어드벤쳐 탈출맵", selected);
    }

    private CategoryInfo getMasterPieceCategory() {

        List<SimpleMapInfo> simpleMapsInfo = escapeMapRepository.findAll().stream()
                .filter(map -> map.getQuality() == Quality.MASTERPIECE)
                .map(simpleMapInfoMapper::from)
                .flatMap(Optional::stream)
                .toList();

        return new CategoryInfo("세기의 명작 탈출맵", shuffled(simpleMapsInfo));
    }

    private CategoryInfo getForeignJumpCategory() {

        List<SimpleMapInfo> simpleMapsInfo = escapeMapRepository.findAll().stream()
                .filter(map -> map.getLanguage() != Language.KOREA)
                .filter(map -> map.getGenres().contains(Genre.JUMP))
                .map(simpleMapInfoMapper::from)
                .flatMap(Optional::stream)
                .toList();

        return new CategoryInfo("세기의 명작 탈출맵", shuffled(simpleMapsInfo));
    }

    private List<SimpleMapInfo> getCategoryFromGenre(Genre genre) {

        List<SimpleMapInfo> simpleMapsInfo = escapeMapRepository.findAll().stream()
                .filter(map -> map.getGenres().contains(genre))
                .map(simpleMapInfoMapper::from)
                .flatMap(Optional::stream)
                .toList();

         return shuffled(simpleMapsInfo);
    }

    private List<SimpleMapInfo> shuffled(List<SimpleMapInfo> beforeShuffle) {

        List<SimpleMapInfo> shuffled = new ArrayList<>(beforeShuffle);
        Collections.shuffle(shuffled);

        return shuffled.stream()
                .limit(COUNT_PER_CATEGORY)
                .toList();
    }
}
