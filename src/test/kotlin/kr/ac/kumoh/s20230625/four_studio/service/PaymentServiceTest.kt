package kr.ac.kumoh.s20230625.four_studio.service

import kr.ac.kumoh.s20230625.four_studio.controller.PaymentController
import kr.ac.kumoh.s20230625.four_studio.domain.Frame
import kr.ac.kumoh.s20230625.four_studio.domain.FrameCollection
import kr.ac.kumoh.s20230625.four_studio.domain.PaymentOrder
import kr.ac.kumoh.s20230625.four_studio.domain.PaymentOrderStatus
import kr.ac.kumoh.s20230625.four_studio.dto.ConfirmPaymentRequest
import kr.ac.kumoh.s20230625.four_studio.dto.CreatePhotoRequest
import kr.ac.kumoh.s20230625.four_studio.exception.GlobalExceptionHandler
import kr.ac.kumoh.s20230625.four_studio.repository.MemoryCollectionRepository
import kr.ac.kumoh.s20230625.four_studio.repository.MemoryFrameRepository
import kr.ac.kumoh.s20230625.four_studio.repository.MemoryPhotoBookItemRepository
import kr.ac.kumoh.s20230625.four_studio.repository.MemoryPhotoBookRepository
import kr.ac.kumoh.s20230625.four_studio.repository.MemoryPhotoRepository
import kr.ac.kumoh.s20230625.four_studio.repository.PaymentRepository
import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.springframework.dao.DataIntegrityViolationException
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.jdbc.datasource.DataSourceTransactionManager
import org.springframework.jdbc.datasource.DriverManagerDataSource
import org.springframework.security.core.context.SecurityContextHolder
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken
import org.springframework.security.web.method.annotation.AuthenticationPrincipalArgumentResolver
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status
import org.springframework.test.web.servlet.setup.MockMvcBuilders
import org.springframework.web.server.ResponseStatusException
import java.nio.file.Files
import java.nio.file.Path
import java.time.OffsetDateTime
import java.util.UUID
import kotlin.test.*

class PaymentServiceTest {
    private val source = DriverManagerDataSource("jdbc:h2:mem:${UUID.randomUUID()};MODE=PostgreSQL;DB_CLOSE_DELAY=-1", "sa", "")
    private val jdbc = JdbcTemplate(source)
    private val collections = MemoryCollectionRepository()
    private val gateway = FakeGateway()
    private val service = PaymentService(PaymentRepository(jdbc), collections, gateway, DataSourceTransactionManager(source))
    private val owner = UUID.randomUUID()
    private val other = UUID.randomUUID()
    private val collection = FrameCollection(name = "Christmas", description = "시즌 프레임", price = 1000)

    @BeforeEach
    fun createSchema() {
        jdbc.execute("CREATE SCHEMA auth")
        jdbc.execute("CREATE TABLE auth.users (id UUID PRIMARY KEY)")
        jdbc.execute("CREATE TABLE collections (id UUID PRIMARY KEY)")
        jdbc.update("INSERT INTO auth.users (id) VALUES (?), (?)", owner, other)
        jdbc.update("INSERT INTO collections (id) VALUES (?)", collection.id)
        collections.save(collection)
        // PostgreSQL의 부분 인덱스와 RLS는 H2에서 실행하지 않는다.
        Files.readString(Path.of("src/test/resources/payment-tables.sql")).split(';')
            .map(String::trim)
            .filter { it.startsWith("CREATE TABLE") }
            .forEach { jdbc.execute(it.replace("TIMESTAMPTZ", "TIMESTAMP WITH TIME ZONE").replace("gen_random_uuid()", "random_uuid()")) }
    }

    @AfterEach
    fun cleanUp() {
        SecurityContextHolder.clearContext()
        jdbc.execute("SHUTDOWN")
    }

    @Test
    fun `서버 금액으로 생성하고 동일 주문과 승인 결과를 재사용한다`() {
        val first = service.create(owner, collection.id)
        assertTrue(first.created)
        assertEquals(1000, first.order.amount)
        assertFalse(service.create(owner, collection.id).created)
        assertEquals(first.order.orderId, service.create(owner, collection.id).order.orderId)

        val paid = service.confirm(owner, first.order.orderId, ConfirmPaymentRequest("test-payment", 1000))
        assertEquals(PaymentOrderStatus.PAID, paid.status)
        assertTrue(paid.entitlementGranted)
        assertEquals(paid, service.confirm(owner, first.order.orderId, ConfirmPaymentRequest("test-payment", 1000)))
        assertEquals(1, gateway.confirmations.size)
        assertEquals(collection.id, service.findEntitlements(owner).single().collectionId)
        assertTrue(service.findEntitlements(other).isEmpty())
        assertFailsWith<IllegalStateException> { service.create(owner, collection.id) }
    }

    @Test
    fun `타인 주문 금액 변조 및 만료 주문은 토스에 승인 요청하지 않는다`() {
        val order = service.create(owner, collection.id).order
        assertFailsWith<NoSuchElementException> {
            service.confirm(other, order.orderId, ConfirmPaymentRequest("test-payment", 1000))
        }
        assertFailsWith<IllegalArgumentException> {
            service.confirm(owner, order.orderId, ConfirmPaymentRequest("test-payment", 1))
        }
        val now = OffsetDateTime.now()
        jdbc.update("UPDATE payment_orders SET created_at = ?, expires_at = ? WHERE id = ?",
            now.minusMinutes(20), now.minusMinutes(5), order.orderId)
        assertFailsWith<IllegalStateException> {
            service.confirm(owner, order.orderId, ConfirmPaymentRequest("test-payment", 1000))
        }
        assertNotEquals(order.orderId, service.create(owner, collection.id).order.orderId)
        assertTrue(gateway.confirmations.isEmpty())
    }

    @Test
    fun `무료 및 판매 종료 컬렉션 주문은 차단한다`() {
        collection.price = 0
        assertFailsWith<IllegalArgumentException> { service.create(owner, collection.id) }
        collection.price = 1000
        collection.availableUntil = OffsetDateTime.now().minusDays(1)
        assertFailsWith<IllegalStateException> { service.create(owner, collection.id) }
        assertTrue(gateway.confirmations.isEmpty())
    }

    @Test
    fun `토스 응답을 잃으면 동일 결제만 조회하여 권한을 부여한다`() {
        val order = service.create(owner, collection.id).order
        gateway.loseResponse = true
        val pending = service.confirm(owner, order.orderId, ConfirmPaymentRequest("test-payment", 1000))
        assertEquals(PaymentOrderStatus.CONFIRMING, pending.status)
        assertTrue(service.findEntitlements(owner).isEmpty())
        assertFailsWith<IllegalArgumentException> {
            service.confirm(owner, order.orderId, ConfirmPaymentRequest("different-payment", 1000))
        }
        val recovered = service.confirm(owner, order.orderId, ConfirmPaymentRequest("test-payment", 1000))
        assertTrue(recovered.entitlementGranted)
        assertEquals(1, gateway.confirmations.size)
    }

    @Test
    fun `승인 응답 유실 후 토스에 승인 건이 없으면 같은 멱등키로 재시도한다`() {
        val order = service.create(owner, collection.id).order
        gateway.loseResponse = true
        gateway.storeApproval = false
        assertEquals(PaymentOrderStatus.CONFIRMING,
            service.confirm(owner, order.orderId, ConfirmPaymentRequest("test-payment", 1000)).status)
        gateway.loseResponse = false
        assertTrue(service.confirm(owner, order.orderId, ConfirmPaymentRequest("test-payment", 1000)).entitlementGranted)
        assertEquals(2, gateway.confirmations.size)
        assertEquals(1, gateway.confirmations.map { it.confirmIdempotencyKey }.distinct().size)
    }

    @Test
    fun `권한 저장이 실패하면 승인 기록을 롤백하고 토스 조회로 복구한다`() {
        val order = service.create(owner, collection.id).order
        jdbc.execute("ALTER TABLE collection_entitlements ADD CONSTRAINT test_reject_grant CHECK (1 = 0)")
        assertFailsWith<DataIntegrityViolationException> {
            service.confirm(owner, order.orderId, ConfirmPaymentRequest("test-payment", 1000))
        }
        assertEquals("CONFIRMING", jdbc.queryForObject("SELECT status FROM payment_orders WHERE id = ?", String::class.java, order.orderId))
        assertTrue(service.findEntitlements(owner).isEmpty())
        jdbc.execute("ALTER TABLE collection_entitlements DROP CONSTRAINT test_reject_grant")
        assertTrue(service.confirm(owner, order.orderId, ConfirmPaymentRequest("test-payment", 1000)).entitlementGranted)
        assertEquals(1, gateway.confirmations.size)
    }

    @Test
    fun `거절된 결제와 주문이 다른 승인 응답은 권한을 만들지 않는다`() {
        val order = service.create(owner, collection.id).order
        gateway.amountOverride = 1
        assertEquals(HttpStatus.BAD_GATEWAY, assertFailsWith<ResponseStatusException> {
            service.confirm(owner, order.orderId, ConfirmPaymentRequest("test-payment", 1000))
        }.statusCode)
        assertTrue(service.findEntitlements(owner).isEmpty())

        val second = service.create(other, collection.id).order
        gateway.decline = true
        assertEquals(HttpStatus.UNPROCESSABLE_CONTENT, assertFailsWith<ResponseStatusException> {
            service.confirm(other, second.orderId, ConfirmPaymentRequest("declined-payment", 1000))
        }.statusCode)
        assertTrue(service.findEntitlements(other).isEmpty())
    }

    @Test
    fun `유료 프레임 사진은 구매한 회원만 등록한다`() {
        val frames = MemoryFrameRepository()
        val frame = frames.save(Frame(collectionId = collection.id, name = "Snowy", description = "눈", backgroundColor = "#FFFFFF"))
        val photos = MemoryPhotoRepository()
        val serviceWithPhotos = PhotoService(photos, MemoryPhotoBookItemRepository(photos, MemoryPhotoBookRepository()), frames, service)
        val request = CreatePhotoRequest(frame.id)
        assertEquals(HttpStatus.FORBIDDEN, assertFailsWith<ResponseStatusException> {
            serviceWithPhotos.create(owner, request)
        }.statusCode)
        val order = service.create(owner, collection.id).order
        service.confirm(owner, order.orderId, ConfirmPaymentRequest("test-payment", 1000))
        assertEquals(frame.id, serviceWithPhotos.create(owner, request).frameId)
        assertFailsWith<ResponseStatusException> { serviceWithPhotos.create(other, request) }
    }

    @Test
    fun `결제 API는 JWT와 입력값을 검증하고 승인 상태를 응답한다`() {
        val mvc = MockMvcBuilders.standaloneSetup(PaymentController(service))
            .setControllerAdvice(GlobalExceptionHandler())
            .setCustomArgumentResolvers(AuthenticationPrincipalArgumentResolver())
            .build()
        val request = post("/api/v1/payment-orders").contentType(MediaType.APPLICATION_JSON)
            .content("""{"collectionId":"${collection.id}"}""")
        mvc.perform(request).andExpect(status().isUnauthorized)
        val jwt = Jwt.withTokenValue("test-token").header("alg", "ES256").subject(owner.toString()).build()
        SecurityContextHolder.getContext().authentication = JwtAuthenticationToken(jwt)
        mvc.perform(request).andExpect(status().isCreated)
            .andExpect(jsonPath("$.testMode").value(true))
            .andExpect(jsonPath("$.amount").value(1000))
        mvc.perform(request).andExpect(status().isOk)
        val order = service.create(owner, collection.id).order
        val endpoint = "/api/v1/payment-orders/{id}/confirm"
        mvc.perform(post(endpoint, order.orderId).contentType(MediaType.APPLICATION_JSON)
            .content("""{"paymentKey":" ","amount":1000}"""))
            .andExpect(status().isBadRequest)
        gateway.loseResponse = true
        val approval = post(endpoint, order.orderId).contentType(MediaType.APPLICATION_JSON)
            .content("""{"paymentKey":"test-payment","amount":1000}""")
        mvc.perform(approval).andExpect(status().isAccepted).andExpect(jsonPath("$.entitlementGranted").value(false))
        mvc.perform(approval).andExpect(status().isOk).andExpect(jsonPath("$.entitlementGranted").value(true))
        mvc.perform(get("/api/v1/me/collection-entitlements"))
            .andExpect(status().isOk).andExpect(jsonPath("$[0].collectionId").value(collection.id.toString()))
    }

    @Test
    fun `토스 클라이언트는 테스트 시크릿 키만 허용한다`() {
        assertFailsWith<IllegalArgumentException> { TossPaymentClient("live_sk_example") }
        assertFailsWith<IllegalArgumentException> { TossPaymentClient("live_gsk_example") }
        assertFailsWith<IllegalArgumentException> { TossPaymentClient("test_ck_example") }
        assertFailsWith<IllegalArgumentException> { TossPaymentClient("") }
        TossPaymentClient("test_sk_example")
        TossPaymentClient("test_gsk_example")
    }

    private class FakeGateway : PaymentGateway {
        val confirmations = mutableListOf<PaymentOrder>()
        private val approved = mutableMapOf<String, TossPayment>()
        var loseResponse = false
        var storeApproval = true
        var decline = false
        var amountOverride: Int? = null

        override fun confirm(order: PaymentOrder): PaymentGatewayResult {
            confirmations.add(order)
            if (decline) return PaymentGatewayResult.Declined
            val key = checkNotNull(order.paymentKey)
            val payment = TossPayment(key, order.id.toString(), amountOverride ?: order.amount, "KRW", "DONE")
            if (storeApproval) approved[key] = payment
            return if (loseResponse) PaymentGatewayResult.Unknown else PaymentGatewayResult.Found(payment)
        }

        override fun lookup(paymentKey: String): PaymentGatewayResult =
            approved[paymentKey]?.let { PaymentGatewayResult.Found(it) } ?: PaymentGatewayResult.NotFound
    }
}
