package kr.ac.kumoh.s20230625.four_studio.config

import io.swagger.v3.oas.annotations.enums.SecuritySchemeType
import io.swagger.v3.oas.annotations.security.SecurityScheme
import org.springframework.context.annotation.Configuration

// API 문서(Scalar)에서 'Authorize'에 JWT를 넣어 로그인이 필요한 API를 시험할 수 있게 한다.
@Configuration
@SecurityScheme(name = "bearerAuth", type = SecuritySchemeType.HTTP, scheme = "bearer", bearerFormat = "JWT")
class OpenApiConfig
