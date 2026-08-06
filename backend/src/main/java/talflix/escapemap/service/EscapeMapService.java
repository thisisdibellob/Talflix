package talflix.escapemap.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.dto.MapInfoResponse;
import talflix.escapemap.exception.EscapeMapNotFoundException;
import talflix.escapemap.repository.EscapeMapRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class EscapeMapService {

    private final EscapeMapRepository escapeMapRepository;

    public List<MapInfoResponse> getAllMapsInfo() {
        return escapeMapRepository.findAll()
                .stream()
                .map(MapInfoResponse::from)
                .toList();
    }

    public MapInfoResponse getMapInfo(String code) {

        EscapeMap findMap = escapeMapRepository.findByCode(code)
                .orElseThrow(() -> new EscapeMapNotFoundException(code));

        return MapInfoResponse.from(findMap);
    }
}
