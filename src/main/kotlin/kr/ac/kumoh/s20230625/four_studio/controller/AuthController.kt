package kr.ac.kumoh.s20230625.four_studio.controller

import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.security.SecurityRequirement
import io.swagger.v3.oas.annotations.tags.Tag
import kr.ac.kumoh.s20230625.four_studio.dto.AuthRequest
import kr.ac.kumoh.s20230625.four_studio.dto.RefreshTokenRequest
import kr.ac.kumoh.s20230625.four_studio.dto.SignupResponse
import kr.ac.kumoh.s20230625.four_studio.dto.SupabaseTokenResponse
import kr.ac.kumoh.s20230625.four_studio.service.AuthService
import org.springframework.http.CacheControl
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Auth", description = "사용자 인증 API")
class AuthController(private val service: AuthService) {

    @PostMapping("/signup")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "이메일 회원가입")
    fun signup(@RequestBody request: AuthRequest): SignupResponse = service.signup(request)

    @PostMapping("/login")
    @Operation(summary = "이메일 로그인")
    fun login(@RequestBody request: AuthRequest): ResponseEntity<SupabaseTokenResponse> =
        ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.login(request))

    @PostMapping("/refresh")
    @Operation(summary = "토큰 갱신")
    fun refresh(@RequestBody request: RefreshTokenRequest): ResponseEntity<SupabaseTokenResponse> =
        ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.refresh(request.refreshToken))

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "로그아웃")
    @SecurityRequirement(name = "bearerAuth")
    fun logout(@AuthenticationPrincipal jwt: Jwt) = service.logout(jwt.tokenValue)

    @GetMapping("/me")
    @Operation(summary = "현재 로그인한 사용자 조회")
    @SecurityRequirement(name = "bearerAuth")
    fun me(@AuthenticationPrincipal jwt: Jwt): Map<String, Any?> {
        return mapOf(
            "id" to jwt.subject,
            "email" to jwt.getClaimAsString("email"),
            "role" to jwt.getClaimAsString("role")
        )
    }
}