package talflix.escapemap.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import talflix.escapemap.domain.type.Genre;
import talflix.escapemap.dto.CachedMapDetail;
import talflix.escapemap.dto.SimpleMapInfo;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class RecommendService {

    private final MapDetailCache mapDetailCache;
    private final SimpleMapInfoMapper simpleMapInfoMapper;

    private static final int RECOMMEND_COUNT = 6;

    public List<SimpleMapInfo> getRecommendMaps(CachedMapDetail detail) {

        // 현재 작품 제외
        List<CachedMapDetail> others = mapDetailCache.findAll().stream()
                .filter(map -> !map.code().equals(detail.code()))
                .toList();

        Optional<Genre> primaryGenre = detail.genres().stream().findFirst();

        // 장르가 겹치는 작품
        List<CachedMapDetail> candidates = primaryGenre
                .map(genre -> others.stream()
                        .filter(map -> map.genres().contains(genre))
                        .toList())
                .orElse(List.of());

        // 장르 후보가 6개보다 적으면 전체 작품을 후보로 사용
        if (candidates.size() < RECOMMEND_COUNT) {
            candidates = others;
        }

        List<CachedMapDetail> shuffled = new ArrayList<>(candidates);
        Collections.shuffle(shuffled);

        return shuffled.stream()
                .limit(RECOMMEND_COUNT)
                .map(simpleMapInfoMapper::from)
                .flatMap(Optional::stream)
                .toList();
    }
}
