package talflix.home.dto;

import java.time.LocalDate;
import java.util.List;

public record CachedHomeResponse(
        List<CachedCategoryInfo> categoryInfos,
        LocalDate modifiedAt
) {
    public CachedHomeResponse(List<CachedCategoryInfo> cachedCategoryInfo) {
        this(cachedCategoryInfo, LocalDate.now());
    }
}
