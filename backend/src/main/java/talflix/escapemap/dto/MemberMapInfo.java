package talflix.escapemap.dto;

import java.util.List;
import java.util.Map;

public record MemberMapInfo(
        List<SimpleMapInfo> likeMaps,
        List<SimpleMapInfo> zzimMaps,
        Map<String, String> codeName,
        // Added alongside codeName so older app versions keep working.
        Map<String, String> codeThumbnail,
        int maxStorageCount
) {

}
