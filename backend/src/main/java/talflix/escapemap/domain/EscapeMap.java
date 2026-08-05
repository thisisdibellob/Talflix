package talflix.escapemap.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import jakarta.persistence.Id;
import talflix.escapemap.domain.type.*;

import java.time.LocalDate;
import java.util.List;

@Entity
@Getter
@NoArgsConstructor
public class EscapeMap {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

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

    private LocalDate releaseDate;

    @Column(nullable = false)
    private Integer players;

    @Column(nullable = false)
    private String creator;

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

    @Column(length = 1000)
    private String sourceUrl;

    private Integer like;

    private Integer zzim;

    private Integer download;

    @Column(name = "map_file_key", unique = true)
    private String mapFileKey;
}

/*
앱
 → GET /api/escape-maps/001001/download
 → 백엔드가 DB에서 mapFileKey 조회
 → S3의 임시 다운로드 URL 생성
 → 앱에 URL 반환
 → 앱이 S3에서 직접 다운로드
 */