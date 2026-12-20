package kr.ac.kumoh.s20230625.four_studio.service

import com.sun.net.httpserver.HttpServer
import kr.ac.kumoh.s20230625.four_studio.dto.AuthRequest
import kr.ac.kumoh.s20230625.four_studio.dto.GoogleLoginRequest
import kr.ac.kumoh.s20230625.four_studio.dto.SignupRequest
import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.springframework.http.HttpStatus
import java.net.InetSocketAddress
import kotlin.test.assertContains
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class AuthServiceTest {
    private var status = 200
    private var response = "{}"
    private var requestedUri = ""
    private var requestBody = ""
    private var apiKey: String? = null
    private var authorization: String? = null

    private val server = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0).apply {
        createContext("/") { exchange ->
            requestedUri = exchange.requestURI.toString()
            requestBody = exchange.requestBody.readAllBytes().decodeToString()
            apiKey = exchange.requestHeaders.getFirst("apikey")
            authorization = exchange.requestHeaders.getFirst("Authorization")
            val body = response.toByteArray()
            exchange.responseHeaders.add("Content-Type", "application/json")
            exchange.sendResponseHeaders(status, if (status == 204) -1 else body.size.toLong())
            if (status != 204) exchange.responseBody.write(body)
            exchange.close()
        }
        start()
    }
    private val service = AuthService("http://127.0.0.1:${server.address.port}/", "publishable-key")
    private val credentials = AuthRequest(" user@example.com ", "password")
    private val newUser = SignupRequest(" 네컷이 ", " user@example.com ", "password")

    @AfterEach
    fun stopServer() = server.stop(0)

    @Test
    fun `로그인하면 토큰을 돌려준다`() {
        response = TOKENS
        val tokens = service.login(credentials)

        assertEquals("access", tokens.accessToken)
        assertEquals("refresh", tokens.refreshToken)
        assertEquals("/auth/v1/token?grant_type=password", requestedUri)
        assertEquals("publishable-key", apiKey)
        assertContains(requestBody, "\"user@example.com\"")
    }

    @Test
    fun `이메일 확인 설정에 따라 가입 결과를 구분한다`() {
        response = """{"id":"25a08652-47a7-4605-8a6f-15dd1c21d44e","email":"user@example.com"}"""
        assertTrue(service.signup(newUser).requiresEmailConfirmation)
        assertContains(requestBody, "\"data\":{\"nickname\":\"네컷이\"}")
        response = TOKENS
        assertFalse(service.signup(newUser).requiresEmailConfirmation)
    }

    @Test
    fun `갱신 토큰으로 새 토큰을 받고 로그아웃한다`() {
        response = TOKENS
        assertEquals("access", service.refresh("old").accessToken)
        assertEquals("/auth/v1/token?grant_type=refresh_token", requestedUri)

        status = 204
        service.logout("access")
        assertEquals("/auth/v1/logout?scope=local", requestedUri)
        assertEquals("Bearer access", authorization)

        fail(403, "session_not_found")
        service.logout("access")
    }

    @Test
    fun `구글 로그인을 켠 경우에만 시작 주소를 주고 코드를 토큰으로 바꾼다`() {
        response = """{"external":{"google":false,"email":true},"disable_signup":false}"""
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, assertThrows<AuthException> { service.googleLoginUrl() }.status)

        response = """{"external":{"google":true,"email":true},"disable_signup":false}"""
        assertTrue(service.googleLoginUrl().url.endsWith("/auth/v1/authorize?provider=google"))
        assertEquals("/auth/v1/settings", requestedUri)

        response = TOKENS
        assertEquals("access", service.googleLogin(GoogleLoginRequest("code", "verifier")).accessToken)
        assertEquals("/auth/v1/token?grant_type=pkce", requestedUri)
        assertContains(requestBody, "\"auth_code\":\"code\"")
        assertContains(requestBody, "\"code_verifier\":\"verifier\"")

        fail(400, "bad_code_verifier")
        assertEquals(HttpStatus.UNAUTHORIZED,
            assertThrows<AuthException> { service.googleLogin(GoogleLoginRequest("code", "wrong")) }.status)
    }

    @Test
    fun `인증 메일을 보내고 비밀번호를 바꾼다`() {
        service.resendSignupEmail(" user@example.com ")
        assertEquals("/auth/v1/resend", requestedUri)
        assertContains(requestBody, "\"type\":\"signup\"")
        assertContains(requestBody, "\"user@example.com\"")

        service.sendPasswordEmail("user@example.com")
        assertEquals("/auth/v1/recover", requestedUri)

        service.changePassword("access", "new-password")
        assertEquals("/auth/v1/user", requestedUri)
        assertEquals("Bearer access", authorization)
        assertContains(requestBody, "\"new-password\"")
    }

    @Test
    fun `Supabase 오류를 알맞은 상태 코드로 바꾼다`() {
        mapOf(
            (400 to "invalid_credentials") to HttpStatus.UNAUTHORIZED,
            (400 to "email_not_confirmed") to HttpStatus.FORBIDDEN,
            (422 to "user_already_exists") to HttpStatus.CONFLICT,
            (422 to "same_password") to HttpStatus.BAD_REQUEST,
            (429 to "over_email_send_rate_limit") to HttpStatus.TOO_MANY_REQUESTS,
            (400 to "refresh_token_not_found") to HttpStatus.UNAUTHORIZED,
            (500 to "unexpected_failure") to HttpStatus.BAD_GATEWAY
        ).forEach { (upstream, expected) ->
            fail(upstream.first, upstream.second)
            assertEquals(expected, assertThrows<AuthException> { service.login(credentials) }.status)
        }
    }

    @Test
    fun `잘못된 입력은 외부로 보내지 않는다`() {
        assertThrows<IllegalArgumentException> { service.signup(SignupRequest("네컷이", "user", "password")) }
        assertThrows<IllegalArgumentException> { service.signup(SignupRequest("네컷이", "user@example.com", "1234567")) }
        assertThrows<IllegalArgumentException> { service.signup(SignupRequest(" ", "user@example.com", "password")) }
        assertThrows<IllegalArgumentException> { service.changePassword("access", "1234567") }
        assertThrows<IllegalArgumentException> { service.sendPasswordEmail("user") }
        assertThrows<IllegalArgumentException> { service.login(AuthRequest("user@example.com", "")) }
        assertThrows<IllegalArgumentException> { service.refresh(" ") }
        assertEquals("", requestedUri)
    }

    @Test
    fun `요청과 토큰을 문자열로 바꿔도 비밀값이 드러나지 않는다`() {
        response = TOKENS
        assertFalse("password" in credentials.toString())
        assertFalse("access" in service.login(credentials).toString())
    }

    private fun fail(status: Int, code: String) {
        this.status = status
        response = """{"code":$status,"error_code":"$code","msg":"upstream detail"}"""
    }

    private companion object {
        const val TOKENS = """{"access_token":"access","refresh_token":"refresh","expires_in":3600,"token_type":"bearer","user":{"id":"1"}}"""
    }
}
