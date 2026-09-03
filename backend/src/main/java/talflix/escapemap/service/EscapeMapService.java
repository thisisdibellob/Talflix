package talflix.escapemap.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.dto.DetailMapInfoResponse;
import talflix.escapemap.dto.SimpleMapInfo;
import talflix.escapemap.exception.EscapeMapNotFoundException;
import talflix.escapemap.repository.EscapeMapRepository;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class EscapeMapService {

    private final EscapeMapRepository escapeMapRepository;
    private final RecommendService recommendService;
    private final MapImageService mapImageService;

    public List<DetailMapInfoResponse> getAllMapsInfo() {
        return escapeMapRepository.findAll()
                .stream()
                .map(DetailMapInfoResponse::from)
                .toList();
    }

    public DetailMapInfoResponse getMapInfo(UUID uuid) {

        EscapeMap findMap = escapeMapRepository.findByUuid(uuid)
                .orElseThrow(() -> new EscapeMapNotFoundException(uuid.toString()));

        return getMapInfo(findMap);
    }

    private DetailMapInfoResponse getMapInfo(EscapeMap findMap) {
        List<SimpleMapInfo> recommendMaps = recommendService.getRecommendMaps(findMap);
        List<String> imageUrls = mapImageService.createImageUrls(findMap.getCode());

        return DetailMapInfoResponse.from(findMap, recommendMaps, imageUrls);
    }

    public List<SimpleMapInfo> getCreatorsMapSimpleInfo(String creator) {
        return escapeMapRepository.findByCreator(creator)
                .stream()
                .map(SimpleMapInfo::from)
                .toList();
    }
}
