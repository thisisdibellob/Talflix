package talflix.escapemap.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import jakarta.persistence.Id;
import talflix.common.text.SearchTextNormalizer;
import talflix.escapemap.domain.type.*;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

@Entity
@Getter
@NoArgsConstructor
public class EscapeMap {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, updatable = false)
    private UUID uuid;

    @Column(nullable = false, unique = true, length = 6)
    private String code;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Quality quality;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Difficulty difficulty;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Playtime playtime;

    @Column(nullable = false)
    private String title;

    @Column(name = "normalized_title", nullable = false)
    private String normalizedTitle;

    private LocalDate releaseDate;

    @Column(nullable = false)
    private Integer players;

    @Column(nullable = false)
    private String creator;

    @Column(name = "normalized_creator", nullable = false)
    private String normalizedCreator;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Language language;

    @ElementCollection
    @CollectionTable(
            name = "escape_map_genres",
            joinColumns = @JoinColumn(name = "escape_map_id")
    )
    @Enumerated(EnumType.STRING)
    @OrderColumn(name = "genre_order")
    @Column(name = "genre", nullable = false)
    private List<Genre> genres;

    @Column(columnDefinition = "text")
    private String sourceUrl;

    @Enumerated(EnumType.STRING)
    @Column
    private Source source;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Licence licence;

    @Column(name = "like_count", nullable = false)
    private Integer likeCount = 0;

    @Column(name = "favorite_count", nullable = false)
    private Integer favoriteCount = 0;

    @Column(name = "download_count", nullable = false)
    private Integer downloadCount = 0;

//    @Column(name = "map_file_key", unique = true)
//    private String mapFileKey;



    public static EscapeMap create(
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
            Source source,
            String sourceUrl
    ) {
        EscapeMap escapeMap = new EscapeMap();

        escapeMap.code = Objects.requireNonNull(code);
        escapeMap.uuid = UUID.randomUUID();
        escapeMap.quality = Objects.requireNonNull(quality);
        escapeMap.difficulty = Objects.requireNonNull(difficulty);
        escapeMap.playtime = Objects.requireNonNull(playtime);
        escapeMap.title = Objects.requireNonNull(title);
        escapeMap.normalizedTitle = SearchTextNormalizer.normalize(title);
        escapeMap.releaseDate = releaseDate;
        escapeMap.players = Objects.requireNonNull(players);
        escapeMap.creator = Objects.requireNonNull(creator);
        escapeMap.normalizedCreator = SearchTextNormalizer.normalize(creator);
        escapeMap.language = Objects.requireNonNull(language);
        escapeMap.genres = new ArrayList<>(Objects.requireNonNull(genres));
        escapeMap.licence = Objects.requireNonNull(licence);
        escapeMap.source = source;
        escapeMap.sourceUrl = sourceUrl;
        escapeMap.likeCount = 0;
        escapeMap.favoriteCount = 0;
        escapeMap.downloadCount = 0;
        return escapeMap;
    }

    public boolean updateMetadata(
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
            Source source,
            String sourceUrl
    ) {
        Quality newQuality = Objects.requireNonNull(quality);
        Difficulty newDifficulty = Objects.requireNonNull(difficulty);
        Playtime newPlaytime = Objects.requireNonNull(playtime);
        String newTitle = Objects.requireNonNull(title);
        Integer newPlayers = Objects.requireNonNull(players);
        String newCreator = Objects.requireNonNull(creator);
        Language newLanguage = Objects.requireNonNull(language);
        List<Genre> newGenres = List.copyOf(Objects.requireNonNull(genres));
        Licence newLicence = Objects.requireNonNull(licence);
        Source newSource = source;

        boolean changed = this.quality != newQuality
                        || this.difficulty != newDifficulty
                        || this.playtime != newPlaytime
                        || !Objects.equals(this.title, newTitle)
                        || !Objects.equals(this.releaseDate, releaseDate)
                        || !Objects.equals(this.players, newPlayers)
                        || !Objects.equals(this.creator, newCreator)
                        || this.language != newLanguage
                        || !Objects.equals(this.genres, newGenres)
                        || this.licence != newLicence
                        || this.source != newSource
                        || !Objects.equals(this.sourceUrl, sourceUrl);

        if (!changed) {
            return false;
        }

        this.quality = newQuality;
        this.difficulty = newDifficulty;
        this.playtime = newPlaytime;
        this.title = newTitle;
        this.normalizedTitle = SearchTextNormalizer.normalize(newTitle);
        this.releaseDate = releaseDate;
        this.players = newPlayers;
        this.creator = newCreator;
        this.normalizedCreator = SearchTextNormalizer.normalize(newCreator);
        this.language = newLanguage;
        this.licence = newLicence;
        this.source = newSource;
        this.sourceUrl = sourceUrl;
        this.genres.clear();
        this.genres.addAll(newGenres);

        return true;
    }

    @PrePersist
    @PreUpdate
    private void normalizeSearchText() {
        normalizedTitle = SearchTextNormalizer.normalize(title);
        normalizedCreator = SearchTextNormalizer.normalize(creator);
    }

    public void increaseLikeCount() {
        this.likeCount++;
    }

    public void decreaseLikeCount() {
        if (this.likeCount > 0) {
            this.likeCount--;
        }
    }

    public void increaseFavoriteCount() {
        this.favoriteCount++;
    }

    public void decreaseFavoriteCount() {
        if (this.favoriteCount > 0) {
            this.favoriteCount--;
        }
    }

    public void increaseDownloadCount() {
        this.downloadCount++;
    }

}

/*
앱
 → POST /api/escape-map/{mapUuid}/download
 → 백엔드가 DB에서 mapFileKey 조회
 → S3의 임시 다운로드 URL 생성
 → 앱에 URL 반환
 → 앱이 S3에서 직접 다운로드
 */
