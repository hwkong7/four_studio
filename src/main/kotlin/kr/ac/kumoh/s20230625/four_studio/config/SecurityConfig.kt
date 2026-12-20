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
            .csrf { it.disable() }

            .sessionManagement {
                it.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            }

            .authorizeHttpRequests {
                it
                    .requestMatchers(
                        "/",
                        "/error",
                        "/scalar",
                        "/scalar/**",
                        "/v3/api-docs",
                        "/v3/api-docs/**",
                        "/images/**"
                    ).permitAll()

                    .requestMatchers(
                        HttpMethod.GET,
                        "/api/v1/collections",
                        "/api/v1/collections/**",
                        "/api/v1/frames",
                        "/api/v1/frames/**",
                        "/api/v1/auth/google"
                    ).permitAll()

                    .requestMatchers(
                        "/api/v1/collections",
                        "/api/v1/collections/**",
                        "/api/v1/frames",
                        "/api/v1/frames/**"
                    ).denyAll()

                    .requestMatchers(
                        HttpMethod.POST,
                        "/api/v1/auth/signup",
                        "/api/v1/auth/login",
                        "/api/v1/auth/google",
                        "/api/v1/auth/refresh",
                        "/api/v1/auth/resend",
                        "/api/v1/auth/forgot-password"
                    ).permitAll()

                    .anyRequest().authenticated()
            }

            .oauth2ResourceServer { oauth2 ->
                oauth2.jwt { }
            }

        return http.build()
    }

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
