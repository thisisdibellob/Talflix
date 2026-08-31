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
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Entity
@Table(
        name = "member_identity",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_member_identity_provider_subject", columnNames = {"provider", "provider_subject"}),
                @UniqueConstraint(name = "uk_member_identity_member_provider", columnNames = {"member_uuid", "provider"})
        }
)
@Getter
@NoArgsConstructor
public class MemberIdentity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "member_uuid", nullable = false)
    private Member member;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private OAuthProvider provider;

    @Column(name = "provider_subject", nullable = false, length = 255)
    private String providerSubject;

    @Column(name = "provider_email", length = 320)
    private String providerEmail;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public static MemberIdentity create(
            Member member,
            OAuthProvider provider,
            String providerSubject,
            String providerEmail
    ) {
        MemberIdentity identity = new MemberIdentity();
        identity.member = member;
        identity.provider = provider;
        identity.providerSubject = providerSubject;
        identity.providerEmail = providerEmail == null ? null : Member.normalizeEmail(providerEmail);
        identity.createdAt = Instant.now();
        return identity;
    }
}
