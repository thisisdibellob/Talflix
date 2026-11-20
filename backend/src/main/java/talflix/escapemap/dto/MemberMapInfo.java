package talflix.escapemap.dto;

import java.util.List;
import java.util.Map;

public record MemberMapInfo(
        List<SimpleMapInfo> likeMaps,
        List<SimpleMapInfo> zzimMaps,
        Map<String, String> codeName
) {

}
