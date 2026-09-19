package talflix.escapemap.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.dto.SimpleMapInfo;

import java.util.Optional;

@Slf4j
@Component
@RequiredArgsConstructor
public class SimpleMapInfoMapper {

    private final MapImageService mapImageService;

    public Optional<SimpleMapInfo> from(EscapeMap escapeMap) {
        try {
            return Optional.of(SimpleMapInfo.from(
                    escapeMap,
                    mapImageService.createThumbnailUrl(escapeMap.getCode())
            ));
        } catch (Exception exception) {
            log.warn("맵 정보 변환 실패, 목록에서 제외함: code={}", escapeMap.getCode(), exception);
            return Optional.empty();
        }
    }
}
