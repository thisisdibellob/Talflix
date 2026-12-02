package talflix.member.domain;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Entity
@Table(name = "member")
@Getter
@NoArgsConstructor
public class Member {

    @Id
    @Column(name = "uuid")
    private UUID id;

    @Column(nullable = false, unique = true, length = 320)
    private String email;

    @Column(name = "password_hash", length = 100)
    private String passwordHash;

    @Column(nullable = false, length = 30)
    private String provider;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Grade grade;

    @Column(nullable = false, length = 30)
    private String name;

    @Column(name = "current_download_count", nullable = false)
    private Integer currentDownloadCount;

    @Column(name = "max_download_count", nullable = false)
    private Integer maxDownloadCount;

    @Column(name = "download_count_date")
    private LocalDate downloadCountDate;

    @Column(name = "max_storage_count", nullable = false)
    private Integer maxStorageCount;

    @ElementCollection
    @CollectionTable(name = "member_like_maps", joinColumns = @JoinColumn(name = "member_uuid"))
    @OrderColumn(name = "map_order")
    @Column(name = "map_code", nullable = false, length = 6)
    private List<String> likeMaps = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "member_favorite_maps", joinColumns = @JoinColumn(name = "member_uuid"))
    @OrderColumn(name = "map_order")
    @Column(name = "map_code", nullable = false, length = 6)
    private List<String> zzimMaps = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "member_download_maps", joinColumns = @JoinColumn(name = "member_uuid"))
    @Column(name = "map_code", nullable = false, length = 6)
    private List<String> downloadMaps = new ArrayList<>();

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "last_login_at")
    private Instant lastLoginAt;

    @Column(name = "email_verified_at", nullable = false)
    private Instant emailVerifiedAt;

    @Column(name = "subscription_expired_at")
    private Instant subscriptionExpiredAt;

    public static Member createLocal(String email, String passwordHash, String name) {
        Member member = new Member();
        member.id = UUID.randomUUID();
        member.email = normalizeEmail(email);
        member.passwordHash = passwordHash;
        member.provider = "LOCAL";
        member.grade = Grade.BASIC;
        member.name = name.trim();
        member.currentDownloadCount = 0;
        member.maxDownloadCount = 5;
        member.maxStorageCount = 10;
        Instant now = Instant.now();
        member.createdAt = now;
        member.updatedAt = now;
        member.lastLoginAt = now;
        member.emailVerifiedAt = now;
        return member;
    }

    public static Member createOAuth(String email, String name, String provider) {
        Member member = new Member();
        member.id = UUID.randomUUID();
        member.email = normalizeEmail(email);
        member.passwordHash = null;
        member.provider = provider;
        member.grade = Grade.BASIC;
        String normalizedName = name == null || name.isBlank() ? "Talflix 회원" : name.trim();
        member.name = normalizedName.substring(0, Math.min(normalizedName.length(), 30));
        member.currentDownloadCount = 0;
        member.maxDownloadCount = 5;
        member.maxStorageCount = 10;
        Instant now = Instant.now();
        member.createdAt = now;
        member.updatedAt = now;
        member.lastLoginAt = now;
        member.emailVerifiedAt = now;
        return member;
    }

    public void recordLogin() {
        lastLoginAt = Instant.now();
    }

    public void changePassword(String passwordHash) {
        this.passwordHash = passwordHash;
        this.updatedAt = Instant.now();
    }

    public static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    @PrePersist
    void initializeId() {
        if (id == null) {
            id = UUID.randomUUID();
        }
    }

    public boolean addLike(String code) {
        if (likeMaps.contains(code)) {
            return false;
        }

        likeMaps.add(code);
        return true;
    }

    public boolean removeLike(String code) {
        return likeMaps.remove(code);
    }

    public boolean addZzim(String code) {
        if (zzimMaps.contains(code)) {
            return false;
        }

        zzimMaps.add(code);
        return true;
    }

    public boolean removeZzim(String code) {
        return zzimMaps.remove(code);
    }

    public boolean tryConsumeDownload(LocalDate today) {
        if (!today.equals(downloadCountDate)) {
            downloadCountDate = today;
            currentDownloadCount = 0;
        }

        if (currentDownloadCount >= maxDownloadCount) {
            return false;
        }

        currentDownloadCount++;
        return true;
    }

    public int getRemainingDownloadCount(LocalDate today) {
        if (!today.equals(downloadCountDate)) {
            return maxDownloadCount;
        }

        return Math.max(0, maxDownloadCount - currentDownloadCount);
    }

    public void addDownloadMap(String code) {
        if (!downloadMaps.contains(code)) {
            downloadMaps.add(code);
        }
    }
}
