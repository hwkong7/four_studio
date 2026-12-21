package kr.ac.kumoh.s20230625.four_studio.dto

import kr.ac.kumoh.s20230625.four_studio.domain.PaymentOrder
import kr.ac.kumoh.s20230625.four_studio.domain.PaymentOrderStatus
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Positive
import jakarta.validation.constraints.Size
import java.time.OffsetDateTime
import java.util.UUID

// 주문 생성 요청. 금액은 받지 않고 서버가 DB 가격으로 정한다.
data class CreatePaymentOrderRequest(val collectionId: UUID)

// 결제 승인 요청. 토스 결제창이 돌려준 결제 키와 금액을 보낸다.
// 금액은 서버에서 주문 금액과 같은지 다시 확인한다.
data class ConfirmPaymentRequest(
    @field:NotBlank @field:Size(max = 200)
    val paymentKey: String,
    @field:Positive
    val amount: Int
)

// 생성된 주문. 프론트엔드는 이 값으로 토스 결제창을 연다.
data class PaymentOrderResponse(
    val orderId: UUID,
    val collectionId: UUID,
    val orderName: String,
    val amount: Int,
    val status: PaymentOrderStatus,
    val expiresAt: OffsetDateTime,
    val currency: String = "KRW",
    val testMode: Boolean = true
)

// 승인 결과. status가 CONFIRMING이면 프론트엔드가 잠시 뒤 다시 확인한다.
data class PaymentConfirmationResponse(
    val orderId: UUID,
    val collectionId: UUID,
    val amount: Int,
    val status: PaymentOrderStatus,
    val approvedAt: OffsetDateTime?,
    val entitlementGranted: Boolean,
    val currency: String = "KRW",
    val testMode: Boolean = true
) {
    companion object {
        fun from(order: PaymentOrder) = PaymentConfirmationResponse(
            order.id, order.collectionId, order.amount, order.status, order.approvedAt,
            order.status == PaymentOrderStatus.PAID
        )
    }
}

// 사용 권한 하나 (어떤 컬렉션을 언제 받았는지)
data class CollectionEntitlementResponse(
    val collectionId: UUID,
    val grantedAt: OffsetDateTime,
    val testMode: Boolean = true
)
