package kr.ac.kumoh.s20230625.four_studio.controller

import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.tags.Tag
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Auth", description = "사용자 인증 API")
class AuthController {

    @GetMapping("/me")
    @Operation(summary = "현재 로그인한 사용자 조회")
    fun me(@AuthenticationPrincipal jwt: Jwt): Map<String, Any?> {
        return mapOf(
            "id" to jwt.subject,
            "email" to jwt.getClaimAsString("email"),
            "role" to jwt.getClaimAsString("role")
        )
    }
}