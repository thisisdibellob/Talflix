package talflix.home.dto;

import talflix.escapemap.domain.EscapeMap;

import java.util.UUID;

public record CachedSimpleMapInfo(
        UUID uuid,
        String title,
        String thumbnailKey
) {

    public static CachedSimpleMapInfo from(EscapeMap escapeMap, String thumbnailKey) {
        return new CachedSimpleMapInfo(
                escapeMap.getUuid(),
                escapeMap.getTitle(),
                thumbnailKey
        );
    }
}
