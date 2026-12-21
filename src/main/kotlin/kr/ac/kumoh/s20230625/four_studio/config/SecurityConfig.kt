package kr.ac.kumoh.s20230625.four_studio.config

import org.springframework.beans.factory.annotation.Qualifier
import org.springframework.beans.factory.annotation.Value
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.context.annotation.Profile
import org.springframework.http.HttpMethod
import org.springframework.http.HttpHeaders
import org.springframework.security.config.annotation.web.builders.HttpSecurity
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity
import org.springframework.security.config.http.SessionCreationPolicy
import org.springframework.security.web.SecurityFilterChain
import org.springframework.web.cors.CorsConfiguration
import org.springframework.web.cors.UrlBasedCorsConfigurationSource

// Spring Security 설정 (supabase 프로필)
// Supabase가 발급한 JWT를 검증하는 OAuth2 Resource Server로 동작한다.
@Configuration
@EnableWebSecurity
@Profile("supabase")
class SecurityConfig {

    @Bean
    fun securityFilterChain(
        http: HttpSecurity,
        @Qualifier("apiCorsConfigurationSource") corsSource: UrlBasedCorsConfigurationSource
    ): SecurityFilterChain {

        http
            .cors { it.configurationSource(corsSource) }
            // 쿠키가 아니라 Authorization 헤더로 토큰을 보내므로 CSRF 보호와 서버 세션을 쓰지 않는다.
            .csrf { it.disable() }

            .sessionManagement {
                it.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            }

            .authorizeHttpRequests {
                it
                    // API 문서와 프레임 이미지는 누구나 볼 수 있다.
                    .requestMatchers(
                        "/",
                        "/error",
                        "/scalar",
                        "/scalar/**",
                        "/v3/api-docs",
                        "/v3/api-docs/**",
                        "/images/**"
                    ).permitAll()

                    // 컬렉션·프레임 조회는 로그인 없이 가능하다.
                    .requestMatchers(
                        HttpMethod.GET,
                        "/api/v1/collections",
                        "/api/v1/collections/**",
                        "/api/v1/frames",
                        "/api/v1/frames/**",
                        "/api/v1/auth/google"
                    ).permitAll()

                    // 컬렉션·프레임의 생성·수정·삭제는 운영 중에 막아 둔다. 데이터는 DB에서 직접 관리한다.
                    .requestMatchers(
                        "/api/v1/collections",
                        "/api/v1/collections/**",
                        "/api/v1/frames",
                        "/api/v1/frames/**"
                    ).denyAll()

                    // 로그인 전에 써야 하는 인증 API는 열어 둔다.
                    .requestMatchers(
                        HttpMethod.POST,
                        "/api/v1/auth/signup",
                        "/api/v1/auth/login",
                        "/api/v1/auth/google",
                        "/api/v1/auth/refresh",
                        "/api/v1/auth/resend",
                        "/api/v1/auth/forgot-password"
                    ).permitAll()

                    // 그 밖의 API(사진, 포토북, 결제 등)는 모두 로그인이 필요하다.
                    .anyRequest().authenticated()
            }

            .oauth2ResourceServer { oauth2 ->
                // JWT 서명 검증에 쓸 공개 키 주소는 application-supabase.yml의 jwk-set-uri에서 읽는다.
                oauth2.jwt { }
            }

        return http.build()
    }

    // CORS 설정. 허용할 프론트엔드 주소는 환경변수로 받고, 모든 주소 허용(*)은 막는다.
    @Bean
    fun apiCorsConfigurationSource(
        @Value("\${FOUR_STUDIO_CORS_ALLOWED_ORIGINS:}") allowedOrigins: String
    ): UrlBasedCorsConfigurationSource {
        val origins = allowedOrigins.split(',').map(String::trim).filter(String::isNotEmpty).distinct()
        require(origins.none { '*' in it }) { "CORS 허용 Origin에 와일드카드를 사용할 수 없습니다." }

        val configuration = CorsConfiguration().apply {
            this.allowedOrigins = origins
            allowedMethods = listOf("GET", "POST", "PUT", "DELETE", "OPTIONS")
            allowedHeaders = listOf(HttpHeaders.AUTHORIZATION, HttpHeaders.CONTENT_TYPE)
            exposedHeaders = listOf(HttpHeaders.LOCATION)
            allowCredentials = false
        }

        return UrlBasedCorsConfigurationSource().apply {
            registerCorsConfiguration("/api/v1/**", configuration)
            // 편집 화면에서 공개 SVG를 읽어 브라우저 Canvas에 합성한다.
            registerCorsConfiguration("/images/frames/**", CorsConfiguration().apply {
                this.allowedOrigins = origins
                allowedMethods = listOf("GET", "OPTIONS")
                allowCredentials = false
            })
        }
    }
}
