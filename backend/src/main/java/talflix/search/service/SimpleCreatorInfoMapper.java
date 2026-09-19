package talflix.search.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import talflix.escapemap.service.MapImageService;
import talflix.search.domain.SimpleCreatorInfo;

import java.util.Optional;

@Slf4j
@Component
@RequiredArgsConstructor
public class SimpleCreatorInfoMapper {

    private final MapImageService mapImageService;

    public Optional<SimpleCreatorInfo> from(String creator) {
        try {
            return Optional.of(SimpleCreatorInfo.from(
                    creator,
                    mapImageService.createCreatorImageUrl(creator)
            ));
        } catch (Exception exception) {
            log.warn("제작자 정보 변환 실패, 목록에서 제외함: creator={}", creator, exception);
            return Optional.empty();
        }
    }
}
