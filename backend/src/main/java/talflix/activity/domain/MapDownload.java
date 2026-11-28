package talflix.activity.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "map_download")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class MapDownload {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "member_uuid", nullable = false, updatable = false)
    private UUID memberUuid;

    @Column(name = "map_id", nullable = false, updatable = false)
    private Long mapId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    public static MapDownload create(UUID memberUuid, Long mapId, Instant createdAt) {
        MapDownload entity = new MapDownload();
        entity.memberUuid = Objects.requireNonNull(memberUuid);
        entity.mapId = Objects.requireNonNull(mapId);
        entity.createdAt = Objects.requireNonNull(createdAt);
        return entity;
    }
}
