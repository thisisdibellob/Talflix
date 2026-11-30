package talflix.member.service;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import talflix.member.domain.Member;
import talflix.member.domain.PasswordResetToken;
import talflix.member.dto.PasswordResetConfirmRequest;
import talflix.member.repository.AuthSessionRepository;
import talflix.member.repository.MemberRepository;
import talflix.member.repository.PasswordResetTokenRepository;
import talflix.member.repository.RefreshSessionFamilyRepository;
import talflix.member.repository.RefreshSessionRepository;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class PasswordResetTransactionService {

    private static final Duration RESET_TOKEN_TTL = Duration.ofMinutes(15);

    private final MemberRepository memberRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final AuthSessionRepository authSessionRepository;
    private final RefreshSessionRepository refreshSessionRepository;
    private final RefreshSessionFamilyRepository familyRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthSessionCache authSessionCache;

    @Transactional
    public Optional<PasswordResetEmailRequest> createToken(String normalizedEmail) {
        Member member = memberRepository.findByEmail(normalizedEmail).orElse(null);
        if (member == null) {
            return Optional.empty();
        }

        passwordResetTokenRepository.deleteAllByMemberId(member.getId());

        String resetToken = AuthTokenSupport.createToken();
        passwordResetTokenRepository.save(PasswordResetToken.create(
                member,
                AuthTokenSupport.hash(resetToken),
                Instant.now().plus(RESET_TOKEN_TTL)
        ));

        return Optional.of(new PasswordResetEmailRequest(member.getEmail(), resetToken));
    }

    @Transactional
    public void confirm(PasswordResetConfirmRequest request) {
        PasswordResetToken resetToken = passwordResetTokenRepository
                .findByTokenHashForUpdate(AuthTokenSupport.hash(request.token()))
                .orElseThrow(this::invalidResetToken);

        Instant now = Instant.now();
        if (!resetToken.isUsable(now)) {
            throw invalidResetToken();
        }

        Member member = resetToken.getMember();
        List<String> accessTokenHashes =
                authSessionRepository.findTokenHashesByMemberId(member.getId());

        authSessionCache.evictAllRequired(accessTokenHashes);
        refreshSessionRepository.deleteAllByMemberId(member.getId());
        authSessionRepository.deleteAllByMemberId(member.getId());
        familyRepository.deleteAllByMemberId(member.getId());

        member.changePassword(passwordEncoder.encode(request.newPassword()));
        resetToken.markUsed(now);
        passwordResetTokenRepository.deleteAllByMemberIdAndIdNot(
                member.getId(),
                resetToken.getId()
        );
    }

    private ResponseStatusException invalidResetToken() {
        return new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "비밀번호 재설정 링크가 유효하지 않거나 만료되었습니다."
        );
    }
}
