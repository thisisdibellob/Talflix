package talflix.member.security;

import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import talflix.member.domain.Grade;
import talflix.member.service.MemberAuthService;

import java.util.UUID;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AccessTokenAuthenticationFilterTest {

    @Mock
    MemberAuthService memberAuthService;

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void storesAuthenticatedMemberInSecurityContext() throws Exception {
        MemberPrincipal principal = new MemberPrincipal(
                UUID.randomUUID(),
                "member@example.com",
                "회원",
                Grade.BASIC
        );
        when(memberAuthService.authenticate("Bearer access-token")).thenReturn(principal);
        AccessTokenAuthenticationFilter filter = new AccessTokenAuthenticationFilter(memberAuthService);
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader(HttpHeaders.AUTHORIZATION, "Bearer access-token");
        MockHttpServletResponse response = new MockHttpServletResponse();
        AtomicBoolean chainCalled = new AtomicBoolean(false);
        FilterChain chain = (servletRequest, servletResponse) -> chainCalled.set(true);

        filter.doFilter(request, response, chain);

        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        assertEquals(principal, authentication.getPrincipal());
        assertTrue(authentication.getAuthorities().stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_BASIC")));
        assertTrue(chainCalled.get());
    }

    @Test
    void requestWithoutAccessTokenContinuesWithoutAuthentication() throws Exception {
        AccessTokenAuthenticationFilter filter = new AccessTokenAuthenticationFilter(memberAuthService);
        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpServletResponse response = new MockHttpServletResponse();
        AtomicBoolean chainCalled = new AtomicBoolean(false);
        FilterChain chain = (servletRequest, servletResponse) -> chainCalled.set(true);

        filter.doFilter(request, response, chain);

        verifyNoInteractions(memberAuthService);
        assertTrue(chainCalled.get());
    }
}
