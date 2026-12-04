package talflix.escapemapsync.domain;

import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.domain.type.Difficulty;
import talflix.escapemap.domain.type.Genre;
import talflix.escapemap.domain.type.Language;
import talflix.escapemap.domain.type.Licence;
import talflix.escapemap.domain.type.Playtime;
import talflix.escapemap.domain.type.Quality;
import talflix.escapemap.domain.type.Source;

import java.time.LocalDate;
import java.util.List;

public record EscapeMapSeed(
        String sourceFile,
        long rowNumber,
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
        Licence licence,
        String sourceUrl,
        Source source
) {
    public EscapeMap toEntity() {
        return EscapeMap.create(
                code,
                quality,
                difficulty,
                playtime,
                title,
                releaseDate,
                players,
                creator,
                language,
                genres,
                licence,
                source,
                sourceUrl
        );
    }

    public boolean applyTo(EscapeMap escapeMap) {
        return escapeMap.updateMetadata(
                quality,
                difficulty,
                playtime,
                title,
                releaseDate,
                players,
                creator,
                language,
                genres,
                licence,
                source,
                sourceUrl
        );
    }

    public String location() {
        return sourceFile + " " + rowNumber + "행";
    }
}
