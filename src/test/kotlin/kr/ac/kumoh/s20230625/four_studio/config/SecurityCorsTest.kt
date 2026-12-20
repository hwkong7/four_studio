package kr.ac.kumoh.s20230625.four_studio.config

import kr.ac.kumoh.s20230625.four_studio.controller.AuthController
import kr.ac.kumoh.s20230625.four_studio.controller.CollectionController
import kr.ac.kumoh.s20230625.four_studio.controller.FrameController
import kr.ac.kumoh.s20230625.four_studio.domain.Frame
import kr.ac.kumoh.s20230625.four_studio.domain.FrameCollection
import kr.ac.kumoh.s20230625.four_studio.exception.GlobalExceptionHandler
import kr.ac.kumoh.s20230625.four_studio.repository.MemoryCollectionRepository
import kr.ac.kumoh.s20230625.four_studio.repository.MemoryFrameRepository
import kr.ac.kumoh.s20230625.four_studio.service.AuthService
import kr.ac.kumoh.s20230625.four_studio.service.CollectionService
import kr.ac.kumoh.s20230625.four_studio.service.FrameService
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.beans.factory.annotation.Qualifier
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.context.annotation.Import
import org.springframework.http.HttpHeaders
import org.springframework.http.MediaType
import org.springframework.mock.web.MockHttpServletRequest
import org.springframework.security.oauth2.jwt.JwtDecoder
import org.springframework.security.web.FilterChainProxy
import org.springframework.test.context.ActiveProfiles
import org.springframework.test.context.TestPropertySource
import org.springframework.test.context.junit.jupiter.web.SpringJUnitWebConfig
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.*
import org.springframework.test.web.servlet.setup.DefaultMockMvcBuilder
import org.springframework.test.web.servlet.setup.MockMvcBuilders
import org.springframework.web.context.WebApplicationContext
import org.springframework.web.servlet.config.annotation.EnableWebMvc
import java.util.UUID
import kotlin.test.assertEquals
import kotlin.test.assertFalse

private const val DEVELOPMENT_ORIGIN = "http://localhost:5173"
private const val DEPLOYMENT_ORIGIN = "https://studio.example.test"
private val collectionId = UUID.fromString("cc0087fe-5cc2-44b9-bec6-305686a6dc3b")
private val frameId = UUID.fromString("ea8b738a-71e9-4580-898c-33d291cbdf86")

@SpringJUnitWebConfig(SecurityCorsTest.WebConfig::class)
@ActiveProfiles("supabase")
@TestPropertySource(properties = ["FOUR_STUDIO_CORS_ALLOWED_ORIGINS=$DEVELOPMENT_ORIGIN, $DEPLOYMENT_ORIGIN"])
class SecurityCorsTest {
    @Autowired private lateinit var context: WebApplicationContext
    @Autowired @Qualifier("springSecurityFilterChain")
    private lateinit var securityFilter: FilterChainProxy
    private lateinit var mvc: MockMvc

    @BeforeEach
    fun setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(context)
            .addFilters<DefaultMockMvcBuilder>(securityFilter)
            .build()
    }

    @Test
    fun `허용 Origin의 사진 업로드 사전 요청에 JWT가 필요하지 않다`() {
        mvc.perform(options("/api/v1/photos")
            .header(HttpHeaders.ORIGIN, DEVELOPMENT_ORIGIN)
            .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST")
            .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "Authorization, Content-Type"))
            .andExpect(status().isOk)
            .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, DEVELOPMENT_ORIGIN))
            .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_HEADERS, "Authorization, Content-Type"))
            .andExpect(header().doesNotExist(HttpHeaders.ACCESS_CONTROL_ALLOW_CREDENTIALS))
    }

    @Test
    fun `미등록 Origin의 사전 요청을 차단한다`() {
        mvc.perform(options("/api/v1/photo-books")
            .header(HttpHeaders.ORIGIN, "https://other.example.test")
            .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "DELETE"))
            .andExpect(status().isForbidden)
            .andExpect(header().doesNotExist(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN))
    }

    @Test
    fun `허용 Origin에서도 JWT 없는 회원 요청은 차단한다`() {
        mvc.perform(get("/api/v1/photos").header(HttpHeaders.ORIGIN, DEPLOYMENT_ORIGIN))
            .andExpect(status().isUnauthorized)
            .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, DEPLOYMENT_ORIGIN))
    }

    @Test
    fun `공개 조회는 유지하고 기존 컬렉션 쓰기는 차단한다`() {
        mvc.perform(get("/api/v1/collections").header(HttpHeaders.ORIGIN, DEPLOYMENT_ORIGIN))
            .andExpect(status().isOk)
            .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_EXPOSE_HEADERS, "Location"))
        mvc.perform(post("/api/v1/collections")
            .header(HttpHeaders.ORIGIN, DEPLOYMENT_ORIGIN)
            .header(HttpHeaders.AUTHORIZATION, "Bearer test-token"))
            .andExpect(status().isForbidden)
    }

    @Test
    fun `비회원이 컬렉션과 프레임 목록 및 상세를 조회한다`() {
        mvc.perform(get("/api/v1/collections"))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$[0].id").value(collectionId.toString()))
        mvc.perform(get("/api/v1/collections/{id}", collectionId))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.name").value("Basic"))
        mvc.perform(get("/api/v1/frames"))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$[0].id").value(frameId.toString()))
        mvc.perform(get("/api/v1/frames/{id}", frameId))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.collectionId").value(collectionId.toString()))
        mvc.perform(get("/api/v1/frames/collection/{id}", collectionId))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$[0].name").value("Pure White"))
    }

    @Test
    fun `없는 컬렉션과 프레임은 404를 반환한다`() {
        val missing = UUID.randomUUID()
        listOf("/api/v1/collections/{id}", "/api/v1/frames/{id}", "/api/v1/frames/collection/{id}").forEach { path ->
            mvc.perform(get(path, missing)).andExpect(status().isNotFound)
        }
    }

    @Test
    fun `회원의 컬렉션 및 프레임 등록 수정 삭제를 차단한다`() {
        val requests = listOf(
            post("/api/v1/collections"),
            put("/api/v1/collections/{id}", collectionId),
            delete("/api/v1/collections/{id}", collectionId),
            post("/api/v1/frames"),
            put("/api/v1/frames/{id}", frameId),
            delete("/api/v1/frames/{id}", frameId)
        )
        requests.forEach { request ->
            mvc.perform(request.header(HttpHeaders.AUTHORIZATION, "Bearer test-token"))
                .andExpect(status().isForbidden)
        }
    }

    @Test
    fun `등록된 Origin만 공개 프레임 SVG를 합성에 사용할 수 있다`() {
        val path = "/images/frames/pure-white.svg"
        mvc.perform(options(path)
            .header(HttpHeaders.ORIGIN, DEVELOPMENT_ORIGIN)
            .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET"))
            .andExpect(status().isOk)
            .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, DEVELOPMENT_ORIGIN))
            .andExpect(header().doesNotExist(HttpHeaders.ACCESS_CONTROL_ALLOW_CREDENTIALS))
        mvc.perform(options(path)
            .header(HttpHeaders.ORIGIN, "https://other.example.test")
            .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET"))
            .andExpect(status().isForbidden)
        mvc.perform(options(path)
            .header(HttpHeaders.ORIGIN, DEVELOPMENT_ORIGIN)
            .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST"))
            .andExpect(status().isForbidden)
    }

    @Test
    fun `가입 로그인 갱신은 JWT 없이 요청하고 로그아웃과 내 정보는 차단한다`() {
        val credentials = """{"nickname":"네컷이","email":"user@example.com","password":"password"}"""
        // 테스트 설정에는 Supabase 키가 없어, 보안 필터를 지난 요청은 503을 받는다.
        mapOf(
            "signup" to credentials, "login" to credentials, "resend" to credentials, "forgot-password" to credentials,
            "refresh" to """{"refreshToken":"token"}"""
        ).forEach { (path, body) ->
            mvc.perform(post("/api/v1/auth/$path").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isServiceUnavailable)
        }
        mvc.perform(post("/api/v1/auth/logout")).andExpect(status().isUnauthorized)
        mvc.perform(get("/api/v1/auth/me")).andExpect(status().isUnauthorized)
        mvc.perform(put("/api/v1/auth/password").contentType(MediaType.APPLICATION_JSON).content("""{"password":"password"}"""))
            .andExpect(status().isUnauthorized)
    }

    @Test
    fun `환경변수가 비어 있으면 교차 출처를 허용하지 않는다`() {
        val request = MockHttpServletRequest("OPTIONS", "/api/v1/photos")
        val configuration = checkNotNull(SecurityConfig().apiCorsConfigurationSource("")
            .getCorsConfiguration(request))
        assertEquals(emptyList(), configuration.allowedOrigins)
        assertFalse(configuration.allowCredentials ?: true)
    }

    @Configuration
    @EnableWebMvc
    @Import(SecurityConfig::class, AuthController::class, CollectionController::class, FrameController::class, GlobalExceptionHandler::class)
    class WebConfig {
        @Bean
        fun jwtDecoder() = JwtDecoder { token ->
            org.springframework.security.oauth2.jwt.Jwt.withTokenValue(token)
                .header("alg", "ES256").subject("25a08652-47a7-4605-8a6f-15dd1c21d44e").build()
        }
        @Bean
        fun authService() = AuthService("http://127.0.0.1:1", "")

        @Bean
        fun collections() = MemoryCollectionRepository().apply {
            save(FrameCollection(id = collectionId, name = "Basic", description = "기본 컬렉션", price = 0))
        }

        @Bean
        fun frames() = MemoryFrameRepository().apply {
            save(Frame(id = frameId, collectionId = collectionId, name = "Pure White",
                description = "흰색 프레임", backgroundColor = "#FFFFFF"))
        }

        @Bean
        fun collectionService(collections: MemoryCollectionRepository, frames: MemoryFrameRepository) =
            CollectionService(collections, frames)

        @Bean
        fun frameService(collections: MemoryCollectionRepository, frames: MemoryFrameRepository) =
            FrameService(frames, collections)
    }
}
