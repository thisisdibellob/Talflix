package talflix.member.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "refresh_session_family")
@Getter
@NoArgsConstructor
public class RefreshSessionFamily {

    @Id
    @Column(length = 64)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "member_uuid", nullable = false)
    private Member member;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private RefreshFamilyStatus status;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "revoked_at")
    private Instant revokedAt;

    @Column(name = "revoke_reason", length = 30)
    private String revokeReason;

    public static RefreshSessionFamily create(Member member, Instant expiresAt) {
        RefreshSessionFamily family = new RefreshSessionFamily();
        family.id = UUID.randomUUID().toString();
        family.member = member;
        family.status = RefreshFamilyStatus.ACTIVE;
        family.expiresAt = expiresAt;
        family.createdAt = Instant.now();
        return family;
    }

    public void extendUntil(Instant expiresAt) {
        this.expiresAt = expiresAt;
    }

    public void revoke(Instant now, String reason) {
        this.status = RefreshFamilyStatus.REVOKED;
        this.revokedAt = now;
        this.revokeReason = reason;
    }

    public boolean isActive() {
        return status == RefreshFamilyStatus.ACTIVE;
    }

    public boolean isExpired(Instant now) {
        return !expiresAt.isAfter(now);
    }
}
