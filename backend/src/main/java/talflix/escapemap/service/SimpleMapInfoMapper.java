package talflix.escapemap.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.dto.SimpleMapInfo;

@Component
@RequiredArgsConstructor
public class SimpleMapInfoMapper {

    private final MapImageService mapImageService;

    public SimpleMapInfo from(EscapeMap escapeMap) {
        return SimpleMapInfo.from(
                escapeMap,
                mapImageService.createThumbnailUrl(escapeMap.getCode())
        );
    }
}
