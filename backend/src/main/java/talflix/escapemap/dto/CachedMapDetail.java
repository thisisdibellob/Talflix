package talflix.escapemap.dto;

import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.domain.type.Difficulty;
import talflix.escapemap.domain.type.Genre;
import talflix.escapemap.domain.type.Language;
import talflix.escapemap.domain.type.Licence;
import talflix.escapemap.domain.type.Playtime;
import talflix.escapemap.domain.type.Quality;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/** 모든 회원에게 같은 맵 상세 정보. 회원별 값과 만료되는 이미지 URL은 담지 않는다. */
public record CachedMapDetail(
        Long id,
        UUID uuid,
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
        long downloadCount
) {

    public static CachedMapDetail from(EscapeMap escapeMap, long downloadCount) {
        return new CachedMapDetail(
                escapeMap.getId(),
                escapeMap.getUuid(),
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
                downloadCount
        );
    }
}
