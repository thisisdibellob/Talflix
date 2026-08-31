package talflix.member.service;

import talflix.member.domain.AuthSession;
import talflix.member.domain.Grade;
import talflix.member.domain.Member;

import java.time.Instant;
import java.util.UUID;

public record CachedAuthSession(
        UUID memberId,
        String email,
        String name,
        Grade grade,
        Instant expiresAt
) {
    public static CachedAuthSession from(AuthSession session) {
        Member member = session.getMember();
        return new CachedAuthSession(
                member.getUuid(),
                member.getEmail(),
                member.getName(),
                member.getGrade(),
                session.getExpiresAt()
        );
    }

    public boolean isExpired(Instant now) {
        return !expiresAt.isAfter(now);
    }
}
