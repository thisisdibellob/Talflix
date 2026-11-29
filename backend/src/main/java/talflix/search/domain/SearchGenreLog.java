package talflix.search.domain;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import talflix.escapemap.domain.type.Genre;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "search_genre_log")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SearchGenreLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "member_uuid", nullable = false, updatable = false)
    private UUID memberUuid;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false)
    private Genre genre;

    @Column(name = "searched_at", nullable = false, updatable = false)
    private Instant searchedAt;

    public static SearchGenreLog create(UUID memberUuid, Genre genre, Instant searchedAt) {
        SearchGenreLog log = new SearchGenreLog();
        log.memberUuid = Objects.requireNonNull(memberUuid);
        log.genre = Objects.requireNonNull(genre);
        log.searchedAt = Objects.requireNonNull(searchedAt);
        return log;
    }
}
