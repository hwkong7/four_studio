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

// 회원가입, 로그인, 토큰 갱신, 비밀번호 재설정, 구글 로그인을 처리하는 API.
// 실제 인증은 Supabase Auth가 하고, 이 컨트롤러는 AuthService를 통해 요청을 전달한다.
@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Auth", description = "사용자 인증 API")
class AuthController(private val service: AuthService) {

    // 닉네임, 이메일, 비밀번호로 가입한다. 가입 확인 메일이 필요한지 여부를 함께 돌려준다.
    @PostMapping("/signup")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "이메일 회원가입")
    fun signup(@RequestBody request: SignupRequest): SignupResponse = service.signup(request)

    // 가입 확인 메일을 받지 못했을 때 다시 보낸다.
    @PostMapping("/resend")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "가입 확인 메일 다시 보내기")
    fun resend(@RequestBody request: AuthEmailRequest) = service.resendSignupEmail(request.email)

    // 비밀번호를 잊었을 때 재설정 링크를 메일로 보낸다.
    @PostMapping("/forgot-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "비밀번호 재설정 메일 보내기")
    fun forgotPassword(@RequestBody request: AuthEmailRequest) = service.sendPasswordEmail(request.email)

    // 재설정 링크로 받은 토큰(또는 로그인 토큰)으로 새 비밀번호를 저장한다.
    @PutMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "비밀번호 변경", description = "재설정 메일의 링크로 받은 토큰이나 로그인 토큰이 필요하다.")
    @SecurityRequirement(name = "bearerAuth")
    fun changePassword(@AuthenticationPrincipal jwt: Jwt, @RequestBody request: PasswordRequest) =
        service.changePassword(jwt.tokenValue, request.password)

    // 로그인에 성공하면 access/refresh 토큰을 돌려준다.
    // 토큰이 브라우저나 중간 서버에 캐시되지 않도록 Cache-Control: no-store를 붙인다.
    @PostMapping("/login")
    @Operation(summary = "이메일 로그인")
    fun login(@RequestBody request: AuthRequest): ResponseEntity<SupabaseTokenResponse> =
        ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.login(request))

    // 구글 로그인 페이지로 이동할 주소를 돌려준다. Supabase에서 구글 로그인이 꺼져 있으면 503으로 안내한다.
    @GetMapping("/google")
    @Operation(summary = "구글 로그인 시작 주소 조회")
    fun googleLoginUrl(): GoogleLoginResponse = service.googleLoginUrl()

    // 구글 로그인 후 돌아올 때 받은 일회용 코드를 토큰으로 바꾼다(PKCE 방식).
    @PostMapping("/google")
    @Operation(summary = "구글 로그인 완료", description = "구글에서 돌아올 때 받은 일회용 코드를 토큰으로 바꾼다.")
    fun googleLogin(@RequestBody request: GoogleLoginRequest): ResponseEntity<SupabaseTokenResponse> =
        ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.googleLogin(request))

    // access 토큰이 만료되면 refresh 토큰으로 새 토큰을 받는다.
    @PostMapping("/refresh")
    @Operation(summary = "토큰 갱신")
    fun refresh(@RequestBody request: RefreshTokenRequest): ResponseEntity<SupabaseTokenResponse> =
        ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.refresh(request.refreshToken))

    // 현재 토큰을 Supabase에서 무효로 만든다.
    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "로그아웃")
    @SecurityRequirement(name = "bearerAuth")
    fun logout(@AuthenticationPrincipal jwt: Jwt) = service.logout(jwt.tokenValue)

    // 토큰에 담긴 정보(ID, 이메일, 닉네임, 역할)를 돌려준다. DB를 조회하지 않는다.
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