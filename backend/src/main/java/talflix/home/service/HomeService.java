package talflix.home.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.domain.type.*;
import talflix.escapemap.dto.SimpleMapInfo;
import talflix.escapemap.repository.EscapeMapRepository;
import talflix.escapemap.service.EscapeMapService;
import talflix.home.dto.HomeMapsResponse;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
public class HomeService {

    EscapeMapRepository escapeMapRepository;

    private static final int COUNT_PER_CATEGORY = 20;

    public List<HomeMapsResponse> getHomeMaps() {

        List<HomeMapsResponse> response = new ArrayList<>();

        // 레디스에 있는지 검사해줭

//        response.add(getRecommendCategory());
        response.add(getRecentCategory());
        response.add(getStoryCategory());
        response.add(getJumpCategory());
//        response.add(getOriginalCategory());
        response.add(getLittleTimeCategory());
        response.add(getHardCategory());
        response.add(getLargeScalCategory());
        response.add(getForeignCategory());
        response.add(getPuzzleCategory());
        response.add(getQualityCategory());
        response.add(getActionCategory());
        response.add(getDropperCategory());
        response.add(getHorrorCategory());
        response.add(getForOnePersonCategory());
        response.add(getAdventureCategory());
        response.add(getMasterPieceCategory());
        response.add(getForeignJumpCategory());

        return response;
    }

//    private HomeMapsResponse getRecommendCategory() {}

//    private HomeMapsResponse getOriginalCategory() {}

    private HomeMapsResponse getRecentCategory() {

        List<SimpleMapInfo> simpleMapsInfo = escapeMapRepository
                .findRecentMaps(PageRequest.of(0, COUNT_PER_CATEGORY))
                .stream()
                .map(SimpleMapInfo::from)
                .toList();

        return new HomeMapsResponse("최신작", simpleMapsInfo);
    }

    private HomeMapsResponse getStoryCategory() {

        List<SimpleMapInfo> selected = getCategoryFromGenre(Genre.STORY);

        return new HomeMapsResponse("스토리 탈출맵", selected);
    }

    private HomeMapsResponse getJumpCategory() {

        List<SimpleMapInfo> selected = getCategoryFromGenre(Genre.JUMP);

        return new HomeMapsResponse("점프맵 마니아를 위한 탈출맵", selected);
    }

    private HomeMapsResponse getLittleTimeCategory() {

        List<SimpleMapInfo> simpleMapsInfo = escapeMapRepository.findAll().stream()
                .filter(map -> map.getPlaytime() == Playtime.TIME_5M)
                .map(SimpleMapInfo::from)
                .toList();

        return new HomeMapsResponse("빠르게 끝낼 수 있는 간단한 탈출맵", shuffled(simpleMapsInfo));
    }

    private HomeMapsResponse getHardCategory() {

        List<SimpleMapInfo> simpleMapsInfo = escapeMapRepository.findAll().stream()
                .filter(map -> map.getDifficulty() == Difficulty.HARD)
                .map(SimpleMapInfo::from)
                .toList();

        return new HomeMapsResponse("난이도 최상 탈출맵", shuffled(simpleMapsInfo));
    }

    private HomeMapsResponse getLargeScalCategory() {

        List<SimpleMapInfo> simpleMapsInfo = escapeMapRepository.findAll().stream()
                .filter(map -> map.getPlaytime().compareTo(Playtime.TIME_1H) >= 0)
                .map(SimpleMapInfo::from)
                .toList();

        return new HomeMapsResponse("대규모 탈출맵", shuffled(simpleMapsInfo));
    }

    private HomeMapsResponse getForeignCategory() {

        List<SimpleMapInfo> simpleMapsInfo = escapeMapRepository.findAll().stream()
                .filter(map -> map.getLanguage() != Language.KOREA)
                .map(SimpleMapInfo::from)
                .toList();

        return new HomeMapsResponse("해외 탈출맵", shuffled(simpleMapsInfo));
    }

    private HomeMapsResponse getPuzzleCategory() {

        List<SimpleMapInfo> selected = getCategoryFromGenre(Genre.PUZZLE);

        return new HomeMapsResponse("퍼즐 탈출맵", selected);
    }

    private HomeMapsResponse getQualityCategory() {

        List<SimpleMapInfo> simpleMapsInfo = escapeMapRepository.findAll().stream()
                .filter(map -> map.getQuality().compareTo(Quality.GOOD) >= 0)
                .map(SimpleMapInfo::from)
                .toList();

        return new HomeMapsResponse("퀄리티가 보장된 탈출맵", shuffled(simpleMapsInfo));
    }

    private HomeMapsResponse getActionCategory() {

        List<SimpleMapInfo> selected = getCategoryFromGenre(Genre.ACTION);

        return new HomeMapsResponse("액션 탈출맵", selected);
    }

    private HomeMapsResponse getDropperCategory() {

        List<SimpleMapInfo> selected = getCategoryFromGenre(Genre.DROPPER);

        return new HomeMapsResponse("드로퍼 탈출맵", selected);
    }

    private HomeMapsResponse getHorrorCategory() {

        List<SimpleMapInfo> selected = getCategoryFromGenre(Genre.HORROR);

        return new HomeMapsResponse("공포 탈출맵", selected);
    }

    private HomeMapsResponse getForOnePersonCategory() {

        List<SimpleMapInfo> simpleMapsInfo = escapeMapRepository.findAll().stream()
                .filter(map -> map.getPlayers() == 1)
                .map(SimpleMapInfo::from)
                .toList();

        return new HomeMapsResponse("최고의 몰입을 선사하는 1인용 탈출맵", shuffled(simpleMapsInfo));
    }

    private HomeMapsResponse getAdventureCategory() {

        List<SimpleMapInfo> selected = getCategoryFromGenre(Genre.ADVENTURE);

        return new HomeMapsResponse("어드벤쳐 탈출맵", selected);
    }

    private HomeMapsResponse getMasterPieceCategory() {

        List<SimpleMapInfo> simpleMapsInfo = escapeMapRepository.findAll().stream()
                .filter(map -> map.getQuality() == Quality.MASTERPIECE)
                .map(SimpleMapInfo::from)
                .toList();

        return new HomeMapsResponse("세기의 명작 탈출맵", shuffled(simpleMapsInfo));
    }

    private HomeMapsResponse getForeignJumpCategory() {

        List<SimpleMapInfo> simpleMapsInfo = escapeMapRepository.findAll().stream()
                .filter(map -> map.getLanguage() != Language.KOREA)
                .filter(map -> map.getGenres().contains(Genre.JUMP))
                .map(SimpleMapInfo::from)
                .toList();

        return new HomeMapsResponse("세기의 명작 탈출맵", shuffled(simpleMapsInfo));
    }

    private List<SimpleMapInfo> getCategoryFromGenre(Genre genre) {

        List<SimpleMapInfo> simpleMapsInfo = escapeMapRepository.findAll().stream()
                .filter(map -> map.getGenres().contains(genre))
                .map(SimpleMapInfo::from)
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
