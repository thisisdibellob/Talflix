package talflix.member.controller;

import jakarta.validation.Valid;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import talflix.member.dto.AuthResponse;
import talflix.member.dto.LoginRequest;
import talflix.member.dto.OAuthLoginRequest;
import talflix.member.domain.OAuthProvider;
import talflix.member.dto.MemberResponse;
import talflix.member.dto.PasswordResetConfirmRequest;
import talflix.member.dto.PasswordResetRequest;
import talflix.member.dto.RefreshTokenRequest;
import talflix.member.dto.SignupRequest;
import talflix.member.dto.SignupConfirmRequest;
import talflix.member.dto.SignupResponse;
import talflix.member.dto.SignupVerificationResendRequest;
import talflix.member.security.MemberPrincipal;
import talflix.member.service.MemberAuthService;
import talflix.member.service.MemberReactionCache;
import talflix.member.service.OAuthLoginService;
import talflix.member.service.PasswordResetService;
import talflix.member.service.RefreshTokenService;
import talflix.member.service.SignupService;

@RestController
@RequestMapping("/api/members")
@RequiredArgsConstructor
public class MemberController {

    private final MemberAuthService memberAuthService;
    private final RefreshTokenService refreshTokenService;
    private final PasswordResetService passwordResetService;
    private final SignupService signupService;
    private final OAuthLoginService oAuthLoginService;
    private final MemberReactionCache memberReactionCache;

    @PostMapping("/signup")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public SignupResponse signup(
            @Valid @RequestBody SignupRequest request,
            HttpServletRequest httpRequest
    ) {
        return signupService.request(request, httpRequest.getRemoteAddr());
    }

    @PostMapping("/signup/confirm")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void confirmSignup(@Valid @RequestBody SignupConfirmRequest request) {
        signupService.confirm(request);
    }

    @PostMapping("/signup/verification/resend")
    public SignupResponse resendSignupVerification(
            @Valid @RequestBody SignupVerificationResendRequest request,
            HttpServletRequest httpRequest
    ) {
        return signupService.resend(request, httpRequest.getRemoteAddr());
    }

    @PostMapping("/login")
    public AuthResponse login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest
    ) {
        return memberAuthService.login(request, httpRequest.getRemoteAddr());
    }

    @PostMapping("/oauth/{provider}/login")
    public AuthResponse oauthLogin(
            @PathVariable String provider,
            @Valid @RequestBody OAuthLoginRequest request
    ) {
        return oAuthLoginService.login(OAuthProvider.fromPath(provider), request);
    }

    @PostMapping("/oauth/{provider}/link")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void linkOAuthAccount(
            @AuthenticationPrincipal MemberPrincipal principal,
            @PathVariable String provider,
            @Valid @RequestBody OAuthLoginRequest request
    ) {
        oAuthLoginService.link(principal.memberId(), OAuthProvider.fromPath(provider), request);
    }

    @PostMapping("/password/reset/request")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void requestPasswordReset(
            @Valid @RequestBody PasswordResetRequest request,
            HttpServletRequest httpRequest
    ) {
        passwordResetService.request(request, httpRequest.getRemoteAddr());
    }

    @PostMapping("/password/reset/confirm")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void confirmPasswordReset(@Valid @RequestBody PasswordResetConfirmRequest request) {
        passwordResetService.confirm(request);
    }

    // access 토큰으로 세션 인증용
    @GetMapping("/me")
    public MemberResponse me(@AuthenticationPrincipal MemberPrincipal principal) {
        return memberAuthService.me(principal);
    }

    @PostMapping("/session/refresh")
    public AuthResponse refresh(@Valid @RequestBody RefreshTokenRequest request) {
        return refreshTokenService.refresh(request);
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(@Valid @RequestBody RefreshTokenRequest request) {
        refreshTokenService.logout(request.refreshToken());
    }

    @DeleteMapping("/me")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void withdraw(@AuthenticationPrincipal MemberPrincipal principal) {
        memberAuthService.withdraw(principal.memberId());
        memberReactionCache.evict(principal.memberId());
    }
}
