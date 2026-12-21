package kr.ac.kumoh.s20230625.four_studio.service

import com.fasterxml.jackson.annotation.JsonIgnoreProperties
import kr.ac.kumoh.s20230625.four_studio.domain.PaymentOrder
import org.springframework.beans.factory.annotation.Value
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty
import org.springframework.context.annotation.Profile
import org.springframework.http.MediaType
import org.springframework.http.client.JdkClientHttpRequestFactory
import org.springframework.stereotype.Component
import org.springframework.web.client.RestClient
import org.springframework.web.client.RestClientException
import org.springframework.web.client.RestClientResponseException
import java.net.http.HttpClient
import java.time.Duration

// 결제 승인·조회를 맡는 인터페이스. 테스트에서는 가짜 구현으로 바꿔 끼운다.
interface PaymentGateway {
    fun confirm(order: PaymentOrder): PaymentGatewayResult
    fun lookup(paymentKey: String): PaymentGatewayResult
}

// 토스 결제 응답 중 주문 확인에 필요한 값만 받는다.
@JsonIgnoreProperties(ignoreUnknown = true)
data class TossPayment(
    val paymentKey: String,
    val orderId: String,
    val totalAmount: Int,
    val currency: String,
    val status: String
)

// 토스 요청 결과
// Found: 결제 정보를 받음 / NotFound: 결제가 없음 / Declined: 카드 거절·취소 / Unknown: 시간 초과 등으로 결과를 모름
sealed interface PaymentGatewayResult {
    data class Found(val payment: TossPayment) : PaymentGatewayResult
    data object NotFound : PaymentGatewayResult
    data object Declined : PaymentGatewayResult
    data object Unknown : PaymentGatewayResult
}

// 토스페이먼츠 결제 API를 호출하는 클라이언트. 결제 기능이 켜져 있을 때만 만들어진다.
@Component
@Profile("h2", "supabase")
@ConditionalOnProperty(prefix = "four-studio.payments", name = ["enabled"], havingValue = "true")
class TossPaymentClient(
    @Value("\${four-studio.payments.secret-key}") secretKey: String
) : PaymentGateway {
    private val client: RestClient

    init {
        // 실수로 실제 결제 키를 넣지 않도록 테스트 시크릿 키(test_sk_, test_gsk_)만 받는다.
        require(Regex("test_(gsk|sk)_[A-Za-z0-9_-]+").matches(secretKey)) {
            "토스페이먼츠 테스트 시크릿 키가 필요합니다."
        }
        client = RestClient.builder()
            .baseUrl("https://api.tosspayments.com")
            // 토스 API는 '시크릿키:'를 Base64로 인코딩한 Basic 인증을 쓴다.
            .defaultHeaders { it.setBasicAuth(secretKey, "") }
            .requestFactory(JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build()
            ).apply { setReadTimeout(Duration.ofSeconds(15)) })
            .build()
    }

    // 결제 승인 요청. 주문마다 정해진 멱등키(Idempotency-Key)를 보내므로, 같은 요청을 다시 보내도 두 번 결제되지 않는다.
    override fun confirm(order: PaymentOrder): PaymentGatewayResult = request(isLookup = false) {
        client.post().uri("/v1/payments/confirm")
            .header("Idempotency-Key", order.confirmIdempotencyKey.toString())
            .contentType(MediaType.APPLICATION_JSON)
            .body(mapOf("paymentKey" to checkNotNull(order.paymentKey), "orderId" to order.id.toString(), "amount" to order.amount))
            .retrieve().body(TossPayment::class.java)
    }

    // 결제 키로 결제 상태를 조회한다. 승인 결과를 모를 때 다시 확인하는 용도다.
    override fun lookup(paymentKey: String): PaymentGatewayResult = request(isLookup = true) {
        client.get().uri("/v1/payments/{paymentKey}", paymentKey)
            .retrieve().body(TossPayment::class.java)
    }

    // 토스 오류 코드를 결과 종류로 나눈다. 모르는 오류는 Unknown으로 두어 결제 성공을 실패로 잘못 처리하지 않게 한다.
    private fun request(isLookup: Boolean, action: () -> TossPayment?): PaymentGatewayResult = try {
        action()?.let { PaymentGatewayResult.Found(it) } ?: PaymentGatewayResult.Unknown
    } catch (e: RestClientResponseException) {
        val code = runCatching { e.getResponseBodyAs(TossError::class.java)?.code }.getOrNull()
        when {
            isLookup && e.statusCode.value() == 404 && code == "NOT_FOUND_PAYMENT" -> PaymentGatewayResult.NotFound
            !isLookup && code in setOf("REJECT_CARD_PAYMENT", "PAY_PROCESS_CANCELED", "EXPIRED_PAYMENT") ->
                PaymentGatewayResult.Declined
            else -> PaymentGatewayResult.Unknown
        }
    } catch (_: RestClientException) {
        PaymentGatewayResult.Unknown
    }

    // 토스 오류 응답의 code
    @JsonIgnoreProperties(ignoreUnknown = true)
    data class TossError(val code: String)
}
