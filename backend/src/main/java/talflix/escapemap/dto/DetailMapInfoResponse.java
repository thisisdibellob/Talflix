package talflix.escapemap.dto;

import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.domain.type.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record DetailMapInfoResponse(
        UUID uuid,
        Quality quality,
        Difficulty difficulty,
        Playtime playtime,
        String title,
        LocalDate releaseDate,
        Integer players,
        String creator,
        Language language,
        List<Genre> genres,
        String sourceUrl,
        Integer likeCount,
        Integer favoriteCount,
        Integer downloadCount,
        List<SimpleMapInfo> recommendMaps,
        List<String> imageUrls
) {

    public static DetailMapInfoResponse from(EscapeMap escapeMap) {
        return new DetailMapInfoResponse(
                escapeMap.getUuid(),
                escapeMap.getQuality(),
                escapeMap.getDifficulty(),
                escapeMap.getPlaytime(),
                escapeMap.getTitle(),
                escapeMap.getReleaseDate(),
                escapeMap.getPlayers(),
                escapeMap.getCreator(),
                escapeMap.getLanguage(),
                List.copyOf(escapeMap.getGenres()),
                escapeMap.getSourceUrl(),
                escapeMap.getLikeCount(),
                escapeMap.getFavoriteCount(),
                escapeMap.getDownloadCount(),
                null,
                List.of()
        );
    }

    public static DetailMapInfoResponse from(
            EscapeMap escapeMap,
            List<SimpleMapInfo> recommendMaps,
            List<String> imageUrls
    ) {
        return new DetailMapInfoResponse(
                escapeMap.getUuid(),
                escapeMap.getQuality(),
                escapeMap.getDifficulty(),
                escapeMap.getPlaytime(),
                escapeMap.getTitle(),
                escapeMap.getReleaseDate(),
                escapeMap.getPlayers(),
                escapeMap.getCreator(),
                escapeMap.getLanguage(),
                List.copyOf(escapeMap.getGenres()),
                escapeMap.getSourceUrl(),
                escapeMap.getLikeCount(),
                escapeMap.getFavoriteCount(),
                escapeMap.getDownloadCount(),
                List.copyOf(recommendMaps),
                List.copyOf(imageUrls)
        );
    }
}
