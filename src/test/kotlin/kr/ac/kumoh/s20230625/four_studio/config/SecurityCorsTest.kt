package kr.ac.kumoh.s20230625.four_studio.config

import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.beans.factory.annotation.Qualifier
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.context.annotation.Import
import org.springframework.http.HttpHeaders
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
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RestController
import org.springframework.web.context.WebApplicationContext
import org.springframework.web.servlet.config.annotation.EnableWebMvc
import kotlin.test.assertEquals
import kotlin.test.assertFalse

private const val DEVELOPMENT_ORIGIN = "http://localhost:5173"
private const val DEPLOYMENT_ORIGIN = "https://studio.example.test"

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
    fun `환경변수가 비어 있으면 교차 출처를 허용하지 않는다`() {
        val request = MockHttpServletRequest("OPTIONS", "/api/v1/photos")
        val configuration = checkNotNull(SecurityConfig().apiCorsConfigurationSource("")
            .getCorsConfiguration(request))
        assertEquals(emptyList(), configuration.allowedOrigins)
        assertFalse(configuration.allowCredentials ?: true)
    }

    @Configuration
    @EnableWebMvc
    @Import(SecurityConfig::class, PublicCollectionEndpoint::class)
    class WebConfig {
        @Bean
        fun jwtDecoder() = JwtDecoder { token ->
            org.springframework.security.oauth2.jwt.Jwt.withTokenValue(token)
                .header("alg", "ES256").subject("25a08652-47a7-4605-8a6f-15dd1c21d44e").build()
        }
    }

    @RestController
    class PublicCollectionEndpoint {
        @GetMapping("/api/v1/collections")
        fun findAll(): List<String> = emptyList()
    }
}
