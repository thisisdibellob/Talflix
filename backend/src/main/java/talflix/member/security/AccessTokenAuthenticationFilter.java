package talflix.member.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.server.ResponseStatusException;
import talflix.member.exception.AuthSessionCacheUnavailableException;
import talflix.member.service.MemberAuthService;

import java.io.IOException;
import java.util.List;

public class AccessTokenAuthenticationFilter extends OncePerRequestFilter {

    private static final String BEARER_PREFIX = "Bearer ";

    private final MemberAuthService memberAuthService;

    public AccessTokenAuthenticationFilter(MemberAuthService memberAuthService) {
        this.memberAuthService = memberAuthService;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String authorization = request.getHeader(HttpHeaders.AUTHORIZATION);

        if (hasBearerToken(authorization) && SecurityContextHolder.getContext().getAuthentication() == null) {
            try {
                MemberPrincipal principal = memberAuthService.authenticate(authorization);
                UsernamePasswordAuthenticationToken authentication =
                        new UsernamePasswordAuthenticationToken(
                                principal,
                                null,
                                List.of(new SimpleGrantedAuthority("ROLE_" + principal.grade().name()))
                        );
                authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                SecurityContextHolder.getContext().setAuthentication(authentication);
            } catch (ResponseStatusException | AuthSessionCacheUnavailableException exception) {
                SecurityContextHolder.clearContext();
                if (exception instanceof AuthSessionCacheUnavailableException) {
                    response.sendError(
                            HttpServletResponse.SC_SERVICE_UNAVAILABLE,
                            "인증 서버를 일시적으로 사용할 수 없습니다."
                    );
                } else {
                    response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "유효하지 않은 access token입니다.");
                }
                return;
            }
        }

        filterChain.doFilter(request, response);
    }

    private boolean hasBearerToken(String authorization) {
        return authorization != null
                && authorization.startsWith(BEARER_PREFIX)
                && authorization.length() > BEARER_PREFIX.length();
    }
}
