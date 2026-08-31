package talflix.member.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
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

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "family_id", nullable = false)
    private RefreshSessionFamily family;

    @Column(name = "token_hash", nullable = false, unique = true, length = 64)
    private String tokenHash;

    @Column(name = "access_token_hash", nullable = false, unique = true, length = 64)
    private String accessTokenHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private RefreshTokenStatus status;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "used_at")
    private Instant usedAt;

    @Column(name = "revoked_at")
    private Instant revokedAt;

    public static RefreshSession create(
            Member member,
            RefreshSessionFamily family,
            String tokenHash,
            String accessTokenHash,
            Instant expiresAt
    ) {
        RefreshSession session = new RefreshSession();
        session.member = member;
        session.family = family;
        session.tokenHash = tokenHash;
        session.accessTokenHash = accessTokenHash;
        session.status = RefreshTokenStatus.ACTIVE;
        session.expiresAt = expiresAt;
        session.createdAt = Instant.now();
        session.updatedAt = session.createdAt;
        return session;
    }

    public void markUsed(Instant now) {
        this.status = RefreshTokenStatus.USED;
        this.usedAt = now;
        this.updatedAt = now;
    }

    public void revoke(Instant now) {
        this.status = RefreshTokenStatus.REVOKED;
        this.revokedAt = now;
        this.updatedAt = now;
    }

    public boolean isActive() {
        return status == RefreshTokenStatus.ACTIVE;
    }

    public boolean isUsed() {
        return status == RefreshTokenStatus.USED;
    }

    public boolean isExpired(Instant now) {
        return !expiresAt.isAfter(now);
    }
}
