package talflix.escapemap.dto;

import talflix.escapemap.domain.EscapeMap;

import java.util.UUID;

public record SimpleMapInfo(
    UUID uuid,
    String title,
    String thumbnailUrl
) {
    public static SimpleMapInfo from(EscapeMap escapeMap, String thumbnailUrl) {
        return new SimpleMapInfo(
                escapeMap.getUuid(),
                escapeMap.getTitle(),
                thumbnailUrl
        );
    }
}
