package talflix.escapemap.dto;

import talflix.escapemap.domain.EscapeMap;

import java.util.UUID;

public record SimpleMapInfo(
    UUID uuid,
    String title
) {
    public static SimpleMapInfo from(EscapeMap escapeMap) {
        return new SimpleMapInfo(
                escapeMap.getUuid(),
                escapeMap.getTitle()
        );
    }
}
