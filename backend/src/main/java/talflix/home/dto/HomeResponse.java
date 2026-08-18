package talflix.home.dto;

import java.time.LocalDate;
import java.util.List;

public record HomeResponse(
        List<CategoryInfo> categoryInfos,
        LocalDate modifiedAt
) {
    public HomeResponse(List<CategoryInfo> categoryInfos) {
        this(categoryInfos, LocalDate.now());
    }
}
