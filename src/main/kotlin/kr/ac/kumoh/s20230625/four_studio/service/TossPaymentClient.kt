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

interface PaymentGateway {
    fun confirm(order: PaymentOrder): PaymentGatewayResult
    fun lookup(paymentKey: String): PaymentGatewayResult
}

@JsonIgnoreProperties(ignoreUnknown = true)
data class TossPayment(
    val paymentKey: String,
    val orderId: String,
    val totalAmount: Int,
    val currency: String,
    val status: String
)

sealed interface PaymentGatewayResult {
    data class Found(val payment: TossPayment) : PaymentGatewayResult
    data object NotFound : PaymentGatewayResult
    data object Declined : PaymentGatewayResult
    data object Unknown : PaymentGatewayResult
}

@Component
@Profile("h2", "supabase")
@ConditionalOnProperty(prefix = "four-studio.payments", name = ["enabled"], havingValue = "true")
class TossPaymentClient(
    @Value("\${four-studio.payments.secret-key}") secretKey: String
) : PaymentGateway {
    private val client: RestClient

    init {
        require(Regex("test_(gsk|sk)_[A-Za-z0-9_-]+").matches(secretKey)) {
            "토스페이먼츠 테스트 시크릿 키가 필요합니다."
        }
        client = RestClient.builder()
            .baseUrl("https://api.tosspayments.com")
            .defaultHeaders { it.setBasicAuth(secretKey, "") }
            .requestFactory(JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build()
            ).apply { setReadTimeout(Duration.ofSeconds(15)) })
            .build()
    }

    override fun confirm(order: PaymentOrder): PaymentGatewayResult = request(isLookup = false) {
        client.post().uri("/v1/payments/confirm")
            .header("Idempotency-Key", order.confirmIdempotencyKey.toString())
            .contentType(MediaType.APPLICATION_JSON)
            .body(mapOf("paymentKey" to checkNotNull(order.paymentKey), "orderId" to order.id.toString(), "amount" to order.amount))
            .retrieve().body(TossPayment::class.java)
    }

    override fun lookup(paymentKey: String): PaymentGatewayResult = request(isLookup = true) {
        client.get().uri("/v1/payments/{paymentKey}", paymentKey)
            .retrieve().body(TossPayment::class.java)
    }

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

    @JsonIgnoreProperties(ignoreUnknown = true)
    data class TossError(val code: String)
}
