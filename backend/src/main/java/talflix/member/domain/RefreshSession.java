package talflix.member.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Entity
@Table(name = "refresh_session")
@Getter
@NoArgsConstructor
public class RefreshSession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "member_uuid", nullable = false)
    private Member member;

    @Column(name = "token_hash", nullable = false, unique = true, length = 64)
    private String tokenHash;

    @Column(name = "access_token_hash", nullable = false, unique = true, length = 64)
    private String accessTokenHash;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public static RefreshSession create(
            Member member,
            String tokenHash,
            String accessTokenHash,
            Instant expiresAt
    ) {
        RefreshSession session = new RefreshSession();
        session.member = member;
        session.tokenHash = tokenHash;
        session.accessTokenHash = accessTokenHash;
        session.expiresAt = expiresAt;
        session.createdAt = Instant.now();
        session.updatedAt = session.createdAt;
        return session;
    }

    public void rotate(String tokenHash, String accessTokenHash, Instant expiresAt) {
        this.tokenHash = tokenHash;
        this.accessTokenHash = accessTokenHash;
        this.expiresAt = expiresAt;
        this.updatedAt = Instant.now();
    }

    public boolean isExpired(Instant now) {
        return !expiresAt.isAfter(now);
    }
}
