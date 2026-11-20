package talflix.escapemap.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.domain.type.Genre;
import talflix.escapemap.dto.SimpleMapInfo;
import talflix.escapemap.repository.EscapeMapRepository;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class RecommendService {

    private final EscapeMapRepository escapeMapRepository;
    private final SimpleMapInfoMapper simpleMapInfoMapper;

    private static final int RECOMMEND_COUNT = 6;

    public List<SimpleMapInfo> getRecommendMaps(EscapeMap escapeMap) {

        Optional<Genre> primaryGenre = escapeMap.getGenres().stream().findFirst();

        List<EscapeMap> candidates;
        if (primaryGenre.isEmpty()) {
            candidates = List.of();
        } else {
            Genre genre = primaryGenre.get();
            candidates = escapeMapRepository.findAll().stream()
                    .filter(map -> !map.getCode().equals(escapeMap.getCode())) // 현재 작품 제외
                    .filter(map -> map.getGenres().contains(genre)) // 장르가 겹치는 작품
                    .toList();
        }

        // 장르 후보가 6개보다 적으면 전체 작품을 후보로 사용
        if (candidates.size() < RECOMMEND_COUNT) {
            candidates = escapeMapRepository.findAll().stream()
                    .filter(map ->!map.getCode().equals(escapeMap.getCode()))
                    .toList();
        }

        List<EscapeMap> shuffled = new ArrayList<>(candidates);
        Collections.shuffle(shuffled);

        return shuffled.stream()
                .limit(RECOMMEND_COUNT)
                .map(simpleMapInfoMapper::from)
                .flatMap(Optional::stream)
                .toList();
    }
}
