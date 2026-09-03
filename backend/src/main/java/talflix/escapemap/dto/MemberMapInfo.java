package talflix.escapemap.dto;

import java.util.List;

public record MemberMapInfo(
        List<SimpleMapInfo> likeMaps,
        List<SimpleMapInfo> zzimMaps
) {

}
