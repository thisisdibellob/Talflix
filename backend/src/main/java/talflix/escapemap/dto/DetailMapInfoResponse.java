package talflix.escapemap.dto;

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
        boolean isLike,
        boolean isFavorite,
        Integer likeCount,
        Integer favoriteCount,
        long downloadCount,
        List<SimpleMapInfo> recommendMaps,
        List<String> imageUrls,
        boolean downloadable
) {

    public static DetailMapInfoResponse create(
            CachedMapDetail map,
            List<SimpleMapInfo> recommendMaps,
            List<String> imageUrls,
            boolean isLike,
            boolean isFavorite,
            boolean downloadable
    ) {
        return new DetailMapInfoResponse(
                map.uuid(),
                map.quality(),
                map.difficulty(),
                map.playtime(),
                map.title(),
                map.releaseDate(),
                map.players(),
                map.creator(),
                map.language(),
                map.genres(),
                map.sourceUrl(),
                isLike,
                isFavorite,
                map.likeCount(),
                map.favoriteCount(),
                map.downloadCount(),
                List.copyOf(recommendMaps),
                List.copyOf(imageUrls),
                downloadable
        );
    }
}
