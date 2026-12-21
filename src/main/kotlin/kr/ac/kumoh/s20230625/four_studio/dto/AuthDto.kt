package kr.ac.kumoh.s20230625.four_studio.dto

import com.fasterxml.jackson.annotation.JsonIgnoreProperties
import com.fasterxml.jackson.annotation.JsonProperty
import io.swagger.v3.oas.annotations.media.Schema

// 회원가입 요청
@Schema(description = "이메일 회원가입 요청")
data class SignupRequest(val nickname: String, val email: String, val password: String) {
    override fun toString() = "SignupRequest"
}

@Schema(description = "이메일 로그인 요청")
data class AuthRequest(val email: String, val password: String) {
    // 비밀번호가 로그에 남지 않게 한다.
    override fun toString() = "AuthRequest"
}

// 메일 발송 요청(가입 확인 재전송, 비밀번호 재설정)
@Schema(description = "인증 메일 요청")
data class AuthEmailRequest(val email: String)

@Schema(description = "새 비밀번호 요청")
data class PasswordRequest(val password: String) {
    override fun toString() = "PasswordRequest"
}

// 토큰 갱신 요청
@Schema(description = "토큰 갱신 요청")
data class RefreshTokenRequest(val refreshToken: String) {
    override fun toString() = "RefreshTokenRequest"
}

// 구글 로그인 페이지 주소
@Schema(description = "구글 로그인 시작 주소")
data class GoogleLoginResponse(val url: String)

// 구글에서 돌아올 때 받은 코드와, 처음에 만든 code_verifier
@Schema(description = "구글 로그인 완료 요청")
data class GoogleLoginRequest(val code: String, val codeVerifier: String) {
    override fun toString() = "GoogleLoginRequest"
}

// Supabase가 발급한 토큰
@Schema(description = "로그인 토큰")
@JsonIgnoreProperties(ignoreUnknown = true)
data class SupabaseTokenResponse(
    @field:JsonProperty("access_token") @param:JsonProperty("access_token") val accessToken: String,
    @field:JsonProperty("refresh_token") @param:JsonProperty("refresh_token") val refreshToken: String,
    @field:JsonProperty("expires_in") @param:JsonProperty("expires_in") val expiresIn: Int,
    @field:JsonProperty("token_type") @param:JsonProperty("token_type") val tokenType: String
) {
    override fun toString() = "SupabaseTokenResponse"
}

// 가입 결과. requiresEmailConfirmation이 true면 메일 인증 안내 화면을 보여준다.
@Schema(description = "회원가입 결과")
data class SignupResponse(val email: String, val requiresEmailConfirmation: Boolean)
