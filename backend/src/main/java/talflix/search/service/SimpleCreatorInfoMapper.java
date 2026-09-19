package talflix.search.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import talflix.escapemap.service.MapImageService;
import talflix.search.domain.SimpleCreatorInfo;

@Component
@RequiredArgsConstructor
public class SimpleCreatorInfoMapper {

    private final MapImageService mapImageService;

    public SimpleCreatorInfo from(String creator) {
        return SimpleCreatorInfo.from(
                creator,
                mapImageService.createCreatorImageUrl(creator)
        );
    }
}
