package talflix.escapemap.dto;

import talflix.escapemap.domain.EscapeMap;

public record SimpleMapInfo(
    String code,
    String title
) {
    public static SimpleMapInfo from(EscapeMap escapeMap) {
        return new SimpleMapInfo(
                escapeMap.getCode(),
                escapeMap.getTitle()
        );
    }
}
