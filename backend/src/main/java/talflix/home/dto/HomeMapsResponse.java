package talflix.home.dto;

import talflix.escapemap.dto.SimpleMapInfo;

import java.util.List;

public record HomeMapsResponse (
        String category,
        List<SimpleMapInfo> maps
) {
}
