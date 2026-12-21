package kr.ac.kumoh.s20230625.four_studio.service

import com.fasterxml.jackson.annotation.JsonIgnoreProperties
import com.fasterxml.jackson.annotation.JsonProperty
import kr.ac.kumoh.s20230625.four_studio.dto.AuthRequest
import kr.ac.kumoh.s20230625.four_studio.dto.GoogleLoginRequest
import kr.ac.kumoh.s20230625.four_studio.dto.GoogleLoginResponse
import kr.ac.kumoh.s20230625.four_studio.dto.SignupRequest
import kr.ac.kumoh.s20230625.four_studio.dto.SignupResponse
import kr.ac.kumoh.s20230625.four_studio.dto.SupabaseTokenResponse
import org.springframework.beans.factory.annotation.Value
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.http.client.JdkClientHttpRequestFactory
import org.springframework.stereotype.Service
import org.springframework.web.client.RestClient
import org.springframework.web.client.RestClientException
import org.springframework.web.client.RestClientResponseException
import java.net.http.HttpClient
import java.time.Duration

// Supabase Auth REST API를 대신 호출하는 서비스.
// 프론트엔드는 Supabase에 직접 접속하지 않고 이 서버만 부르며, 공개 키(publishable key)만 사용한다.
@Service
class AuthService(
    @Value("\${four-studio.auth.url}") url: String,
    @Value("\${four-studio.auth.publishable-key}") publishableKey: String
) {
    // 키가 비어 있으면(로컬 테스트 등) 로그인 기능을 쓰지 않고 '설정 필요'로 안내한다.
    private val configured = publishableKey.isNotBlank()
    private val authUrl = url.trimEnd('/') + "/auth/v1"
    private val client = RestClient.builder()
        .baseUrl(authUrl)
        .requestFactory(JdkClientHttpRequestFactory(
            HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build()
        ).apply { setReadTimeout(Duration.ofSeconds(15)) })
        .defaultHeader("apikey", publishableKey)
        .build()

    // 회원가입. 닉네임은 Supabase의 user_metadata에 저장되고, 이후 JWT에 함께 담겨 화면에 표시된다.
    fun signup(request: SignupRequest): SignupResponse {
        val email = validEmail(request.email)
        val nickname = request.nickname.trim()
        require(nickname.length in 1..MAX_NICKNAME_LENGTH) { "닉네임은 1자 이상 ${MAX_NICKNAME_LENGTH}자 이하여야 합니다." }
        requirePassword(request.password)

        val result = request {
            client.post().uri("/signup").contentType(MediaType.APPLICATION_JSON)
                .body(mapOf("email" to email, "password" to request.password, "data" to mapOf("nickname" to nickname)))
                .retrieve().body(SupabaseSignupResponse::class.java)
        }
        // 이메일 확인을 켠 프로젝트에서는 토큰 없이 회원 정보만 돌아온다.
        return SignupResponse(email, requiresEmailConfirmation = result.accessToken == null)
    }

    fun resendSignupEmail(email: String) = sendEmail("/resend", mapOf("type" to "signup", "email" to validEmail(email)))

    // 가입하지 않은 이메일이어도 Supabase가 같은 응답을 주므로 가입 여부가 드러나지 않는다.
    fun sendPasswordEmail(email: String) = sendEmail("/recover", mapOf("email" to validEmail(email)))

    // 새 비밀번호 저장. 재설정 메일 링크의 토큰으로 본인임을 확인한다.
    fun changePassword(accessToken: String, password: String) {
        requirePassword(password)
        request {
            client.put().uri("/user").headers { it.setBearerAuth(accessToken) }
                .contentType(MediaType.APPLICATION_JSON).body(mapOf("password" to password))
                .retrieve().toBodilessEntity()
        }
    }

    // 이메일과 비밀번호로 로그인하고 토큰을 받는다.
    fun login(request: AuthRequest): SupabaseTokenResponse {
        val email = validEmail(request.email)
        require(request.password.isNotEmpty()) { "비밀번호를 입력해 주세요." }
        return requestToken("password", mapOf("email" to email, "password" to request.password))
    }

    // Supabase에서 구글 로그인을 켜기 전에는 오류 화면으로 보내지 않고 미리 안내한다.
    fun googleLoginUrl(): GoogleLoginResponse {
        val settings = request { client.get().uri("/settings").retrieve().body(SupabaseSettings::class.java) }
        if (settings.external?.get("google") != true) {
            throw AuthException(HttpStatus.SERVICE_UNAVAILABLE, "구글 로그인은 아직 준비 중이에요. 이메일로 로그인해 주세요.")
        }
        return GoogleLoginResponse("$authUrl/authorize?provider=google")
    }

    // 구글 로그인 완료. 일회용 코드와, 브라우저가 처음에 만든 code_verifier를 함께 보내야 토큰을 받을 수 있다(PKCE).
    fun googleLogin(request: GoogleLoginRequest): SupabaseTokenResponse {
        require(request.code.isNotBlank() && request.codeVerifier.isNotBlank()) { "구글 로그인 정보가 필요합니다." }
        return requestToken("pkce", mapOf("auth_code" to request.code, "code_verifier" to request.codeVerifier))
    }

    // refresh 토큰으로 새 access 토큰을 받는다.
    fun refresh(refreshToken: String): SupabaseTokenResponse {
        require(refreshToken.isNotBlank()) { "갱신 토큰이 필요합니다." }
        return requestToken("refresh_token", mapOf("refresh_token" to refreshToken))
    }

    // 이 기기의 세션만 끝낸다(scope=local). 다른 기기의 로그인은 유지된다.
    fun logout(accessToken: String) {
        try {
            request {
                client.post().uri("/logout?scope=local").headers { it.setBearerAuth(accessToken) }
                    .retrieve().toBodilessEntity()
            }
        } catch (e: AuthException) {
            // 이미 끝난 세션이면 로그아웃된 것으로 본다.
            if (e.status != HttpStatus.UNAUTHORIZED) throw e
        }
    }

    // 토큰 발급 공통 처리(password, pkce, refresh_token)
    private fun requestToken(grantType: String, body: Map<String, String>): SupabaseTokenResponse = request {
        client.post().uri("/token?grant_type={type}", grantType).contentType(MediaType.APPLICATION_JSON)
            .body(body).retrieve().body(SupabaseTokenResponse::class.java)
    }

    // 메일 발송 공통 처리(가입 확인, 비밀번호 재설정)
    private fun sendEmail(path: String, body: Map<String, String>) {
        request {
            client.post().uri(path).contentType(MediaType.APPLICATION_JSON).body(body).retrieve().toBodilessEntity()
        }
    }

    // 비밀번호는 8자 이상
    private fun requirePassword(password: String) =
        require(password.length >= MIN_PASSWORD_LENGTH) { "비밀번호는 ${MIN_PASSWORD_LENGTH}자 이상이어야 합니다." }

    // 앞뒤 공백을 지우고 이메일 형식인지 확인한다.
    private fun validEmail(value: String): String = value.trim().also {
        require(EMAIL.matches(it)) { "이메일 형식이 올바르지 않습니다." }
    }

    // Supabase 요청 공통 처리: 설정 확인, 오류 변환, 연결 실패 처리
    private fun <T : Any> request(action: () -> T?): T {
        if (!configured) {
            throw AuthException(HttpStatus.SERVICE_UNAVAILABLE, "로그인 서버 설정이 필요합니다.")
        }
        return try {
            action() ?: throw unavailable()
        } catch (e: RestClientResponseException) {
            throw toAuthException(e)
        } catch (_: RestClientException) {
            throw unavailable()
        }
    }

    // 외부 응답을 그대로 노출하지 않고 사용자에게 필요한 내용만 전달한다.
    private fun toAuthException(e: RestClientResponseException): AuthException {
        val code = runCatching { e.getResponseBodyAs(SupabaseError::class.java)?.errorCode }.getOrNull()
        return when {
            code == "invalid_credentials" ->
                AuthException(HttpStatus.UNAUTHORIZED, "이메일 또는 비밀번호가 맞지 않습니다.")
            code == "email_not_confirmed" ->
                AuthException(HttpStatus.FORBIDDEN, "메일함에서 이메일 인증을 먼저 완료해 주세요.")
            code == "weak_password" ->
                AuthException(HttpStatus.BAD_REQUEST, "더 길고 복잡한 비밀번호를 사용해 주세요.")
            code == "same_password" ->
                AuthException(HttpStatus.BAD_REQUEST, "지금 쓰는 비밀번호와 다르게 적어 주세요.")
            code in setOf("user_already_exists", "email_exists") ->
                AuthException(HttpStatus.CONFLICT, "이 이메일로 만든 계정이 이미 있습니다.")
            code in setOf("email_address_invalid", "validation_failed") ->
                AuthException(HttpStatus.BAD_REQUEST, "이 이메일은 사용할 수 없습니다.")
            code == "email_address_not_authorized" ->
                AuthException(HttpStatus.BAD_REQUEST, "지금은 이 주소로 메일을 보낼 수 없습니다.")
            code in setOf("signup_disabled", "email_provider_disabled") ->
                AuthException(HttpStatus.FORBIDDEN, "지금은 가입할 수 없습니다.")
            code in setOf("flow_state_not_found", "flow_state_expired", "bad_code_verifier") ->
                AuthException(HttpStatus.UNAUTHORIZED, "로그인 시간이 지났습니다. 구글 로그인을 다시 시도해 주세요.")
            e.statusCode.value() == 429 ->
                AuthException(HttpStatus.TOO_MANY_REQUESTS, "요청이 많습니다. 잠시 뒤 다시 시도해 주세요.")
            code in setOf("refresh_token_not_found", "refresh_token_already_used", "session_not_found", "session_expired", "bad_jwt") ->
                AuthException(HttpStatus.UNAUTHORIZED, "다시 로그인해 주세요.")
            else -> unavailable()
        }
    }

    // Supabase에 연결할 수 없을 때 돌려주는 공통 오류
    private fun unavailable() =
        AuthException(HttpStatus.BAD_GATEWAY, "로그인 서버에 연결할 수 없습니다. 잠시 뒤 다시 시도해 주세요.")

    // 가입 응답. 이메일 확인이 켜져 있으면 access_token이 비어 온다.
    @JsonIgnoreProperties(ignoreUnknown = true)
    private data class SupabaseSignupResponse(@param:JsonProperty("access_token") val accessToken: String?)

    // Supabase Auth 설정. 구글 로그인이 켜져 있는지 확인할 때 쓴다.
    @JsonIgnoreProperties(ignoreUnknown = true)
    private data class SupabaseSettings(@param:JsonProperty("external") val external: Map<String, Boolean>?)

    // Supabase 오류 응답에서 error_code만 읽는다.
    @JsonIgnoreProperties(ignoreUnknown = true)
    private data class SupabaseError(@param:JsonProperty("error_code") val errorCode: String?)

    private companion object {
        const val MIN_PASSWORD_LENGTH = 8
        const val MAX_NICKNAME_LENGTH = 20
        val EMAIL = Regex("[^\\s@]+@[^\\s@]+\\.[^\\s@]+")
    }
}

class AuthException(val status: HttpStatus, override val message: String) : RuntimeException(message)
