package kr.ac.kumoh.s20230625.four_studio.config

import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.context.annotation.Profile
import org.springframework.http.HttpMethod
import org.springframework.security.config.annotation.web.builders.HttpSecurity
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity
import org.springframework.security.config.http.SessionCreationPolicy
import org.springframework.security.web.SecurityFilterChain

@Configuration
@EnableWebSecurity
@Profile("supabase")
class SecurityConfig {

    @Bean
    fun securityFilterChain(http: HttpSecurity): SecurityFilterChain {

        http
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
                        "/api/v1/frames/**"
                    ).permitAll()

                    .requestMatchers(
                        "/api/v1/collections",
                        "/api/v1/collections/**",
                        "/api/v1/frames",
                        "/api/v1/frames/**"
                    ).denyAll()

                    .anyRequest().authenticated()
            }

            .oauth2ResourceServer { oauth2 ->
                oauth2.jwt { }
            }

        return http.build()
    }
}