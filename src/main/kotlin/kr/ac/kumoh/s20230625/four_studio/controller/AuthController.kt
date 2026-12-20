package kr.ac.kumoh.s20230625.four_studio.controller

import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.security.SecurityRequirement
import io.swagger.v3.oas.annotations.tags.Tag
import kr.ac.kumoh.s20230625.four_studio.dto.AuthEmailRequest
import kr.ac.kumoh.s20230625.four_studio.dto.AuthRequest
import kr.ac.kumoh.s20230625.four_studio.dto.GoogleLoginRequest
import kr.ac.kumoh.s20230625.four_studio.dto.GoogleLoginResponse
import kr.ac.kumoh.s20230625.four_studio.dto.PasswordRequest
import kr.ac.kumoh.s20230625.four_studio.dto.RefreshTokenRequest
import kr.ac.kumoh.s20230625.four_studio.dto.SignupRequest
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
import org.springframework.web.bind.annotation.PutMapping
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
    fun signup(@RequestBody request: SignupRequest): SignupResponse = service.signup(request)

    @PostMapping("/resend")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "가입 확인 메일 다시 보내기")
    fun resend(@RequestBody request: AuthEmailRequest) = service.resendSignupEmail(request.email)

    @PostMapping("/forgot-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "비밀번호 재설정 메일 보내기")
    fun forgotPassword(@RequestBody request: AuthEmailRequest) = service.sendPasswordEmail(request.email)

    @PutMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "비밀번호 변경", description = "재설정 메일의 링크로 받은 토큰이나 로그인 토큰이 필요하다.")
    @SecurityRequirement(name = "bearerAuth")
    fun changePassword(@AuthenticationPrincipal jwt: Jwt, @RequestBody request: PasswordRequest) =
        service.changePassword(jwt.tokenValue, request.password)

    @PostMapping("/login")
    @Operation(summary = "이메일 로그인")
    fun login(@RequestBody request: AuthRequest): ResponseEntity<SupabaseTokenResponse> =
        ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.login(request))

    @GetMapping("/google")
    @Operation(summary = "구글 로그인 시작 주소 조회")
    fun googleLoginUrl(): GoogleLoginResponse = service.googleLoginUrl()

    @PostMapping("/google")
    @Operation(summary = "구글 로그인 완료", description = "구글에서 돌아올 때 받은 일회용 코드를 토큰으로 바꾼다.")
    fun googleLogin(@RequestBody request: GoogleLoginRequest): ResponseEntity<SupabaseTokenResponse> =
        ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.googleLogin(request))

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
            "nickname" to jwt.getClaimAsMap("user_metadata")?.get("nickname"),
            "role" to jwt.getClaimAsString("role")
        )
    }
}