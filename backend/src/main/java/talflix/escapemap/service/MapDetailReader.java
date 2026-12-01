package talflix.escapemap.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import talflix.activity.repository.MapActivityCount;
import talflix.activity.repository.MapDownloadRepository;
import talflix.escapemap.dto.CachedMapDetail;
import talflix.escapemap.repository.EscapeMapRepository;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

/** 캐시에 넣을 맵 상세 정보를 DB에서 읽는다. */
@Component
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class MapDetailReader {

    private final EscapeMapRepository escapeMapRepository;
    private final MapDownloadRepository mapDownloadRepository;

    public List<CachedMapDetail> readAll() {
        Map<Long, Long> downloadCounts = mapDownloadRepository.countTotalsByMap().stream()
                .collect(Collectors.toMap(MapActivityCount::mapId, MapActivityCount::count));

        return escapeMapRepository.findAll().stream()
                .map(map -> CachedMapDetail.from(map, downloadCounts.getOrDefault(map.getId(), 0L)))
                .toList();
    }

    public Optional<CachedMapDetail> read(UUID mapId) {
        return escapeMapRepository.findByUuid(mapId)
                .map(map -> CachedMapDetail.from(map, mapDownloadRepository.countByMapId(map.getId())));
    }
}
