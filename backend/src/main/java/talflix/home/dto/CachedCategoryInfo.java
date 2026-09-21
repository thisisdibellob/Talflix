package talflix.home.dto;

import java.util.List;

public record CachedCategoryInfo(
        String category,
        List<CachedSimpleMapInfo> maps
) {
}
