package talflix.escapemap.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.dto.CachedMapDetail;
import talflix.escapemap.dto.SimpleMapInfo;
import talflix.home.dto.CachedSimpleMapInfo;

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
                    mapImageService.createThumbnailUrlWithCode(escapeMap.getCode())
            ));
        } catch (Exception exception) {
            log.warn("맵 정보 변환 실패, 목록에서 제외함: code={}", escapeMap.getCode(), exception);
            return Optional.empty();
        }
    }

    public Optional<SimpleMapInfo> from(CachedMapDetail detail) {
        try {
            return Optional.of(new SimpleMapInfo(
                    detail.uuid(),
                    detail.title(),
                    mapImageService.createThumbnailUrlWithCode(detail.code())
            ));
        } catch (Exception exception) {
            log.warn("맵 정보 변환 실패, 목록에서 제외함: code={}", detail.code(), exception);
            return Optional.empty();
        }
    }

    public Optional<SimpleMapInfo> from(CachedSimpleMapInfo cachedSimpleMapInfo) {
        try {
            return Optional.of(SimpleMapInfo.from(
                    cachedSimpleMapInfo,
                    mapImageService.createThumbnailUrlWithKey(cachedSimpleMapInfo.thumbnailKey())
            ));
        } catch (Exception exception) {
            return Optional.empty();
        }
    }
}
