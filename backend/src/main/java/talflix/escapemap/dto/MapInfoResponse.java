package talflix.escapemap.dto;

import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.domain.type.*;

import java.time.LocalDate;
import java.util.List;

public record MapInfoResponse(
        String code,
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
        Licence licence,
        Integer likeCount,
        Integer favoriteCount,
        Integer downloadCount
) {

    public static MapInfoResponse from(EscapeMap escapeMap) {
        return new MapInfoResponse(
                escapeMap.getCode(),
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
                escapeMap.getLicence(),
                escapeMap.getLikeCount(),
                escapeMap.getFavoriteCount(),
                escapeMap.getDownloadCount()
        );
    }
}
