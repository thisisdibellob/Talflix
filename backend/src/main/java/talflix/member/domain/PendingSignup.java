package talflix.member.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "pending_signup")
@Getter
@NoArgsConstructor
public class PendingSignup {

    @Id
    private UUID id;

    @Column(nullable = false, unique = true, length = 320)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;

    @Column(nullable = false, length = 30)
    private String name;

    @Column(name = "token_hash", nullable = false, unique = true, length = 64)
    private String tokenHash;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public static PendingSignup create(
            String email,
            String passwordHash,
            String name,
            String tokenHash,
            Instant expiresAt
    ) {
        PendingSignup signup = new PendingSignup();
        signup.id = UUID.randomUUID();
        signup.email = Member.normalizeEmail(email);
        signup.passwordHash = passwordHash;
        signup.name = name.trim();
        signup.tokenHash = tokenHash;
        signup.expiresAt = expiresAt;
        signup.createdAt = Instant.now();
        signup.updatedAt = signup.createdAt;
        return signup;
    }

    public void renew(
            String passwordHash,
            String name,
            String tokenHash,
            Instant expiresAt
    ) {
        this.passwordHash = passwordHash;
        this.name = name.trim();
        renewToken(tokenHash, expiresAt);
    }

    public void renewToken(String tokenHash, Instant expiresAt) {
        this.tokenHash = tokenHash;
        this.expiresAt = expiresAt;
        this.updatedAt = Instant.now();
    }

    public boolean isExpired(Instant now) {
        return !expiresAt.isAfter(now);
    }
}
