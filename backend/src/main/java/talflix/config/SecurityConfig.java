package talflix.config;

import jakarta.servlet.DispatcherType;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import talflix.member.security.AccessTokenAuthenticationFilter;
import talflix.member.service.MemberAuthService;

@Configuration
@RequiredArgsConstructor
public class SecurityConfig {

    private final MemberAuthService memberAuthService;

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {

        AccessTokenAuthenticationFilter accessTokenFilter = new AccessTokenAuthenticationFilter(memberAuthService);

        return http
                .csrf(csrf -> csrf.disable())  // CSRF 보호 끔
                .cors(Customizer.withDefaults())  // CORS 기능 켬
                .formLogin(form -> form.disable())  // 기본 로그인 화면과 폼 로그인 끔
                .httpBasic(basic -> basic.disable())  // 아이디·비밀번호 기반 Basic 인증 끔
                .sessionManagement(session ->
                        session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))  // Spring Security가 서버의 HTTP 세션에 로그인 정보를 저장하지 않음
                .authorizeHttpRequests(authorize -> authorize
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                        .requestMatchers("/", "/post", "/privacy").permitAll()
                        // Prometheus 수집용. 관리 포트(127.0.0.1:8090)에서만 열려 있어서 외부에서는 접근할 수 없다
                        .requestMatchers(HttpMethod.GET, "/actuator/health", "/actuator/prometheus").permitAll()
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/members/signup",
                                "/api/members/signup/confirm",
                                "/api/members/signup/verification/resend",
                                "/api/members/login",
                                "/api/members/oauth/*/login",
                                "/api/members/session/refresh",
                                "/api/members/logout",
                                "/api/members/password/reset/request",
                                "/api/members/password/reset/confirm"
                        ).permitAll()  // 인증 필요 없음
                        // 회원별 추천은 로그인이 필요하다. 아래 "/api/home/**" 공개 규칙보다 먼저 와야 한다.
                        .requestMatchers(HttpMethod.GET, "/api/home/recommend").authenticated()
                        .requestMatchers(
                                HttpMethod.GET,
                                "/.well-known/assetlinks.json",
                                "/.well-known/apple-app-site-association",
                                "/api/privacy",
                                "/api/app-version",
                                "/api/home",
                                "/api/home/**"
                        ).permitAll()  // 홈 화면 공개
                        .anyRequest().authenticated()  // 나머지 API는 인증 필요함
                )
                .exceptionHandling(exceptions -> exceptions.authenticationEntryPoint(
                        (request, response, exception) ->
                                response.sendError(HttpStatus.UNAUTHORIZED.value())
                ))
                .addFilterBefore(accessTokenFilter, UsernamePasswordAuthenticationFilter.class)  //필터 등록
                .build();
    }
}
