package kr.ac.kumoh.s20230625.four_studio.dto

import kr.ac.kumoh.s20230625.four_studio.domain.PaymentOrder
import kr.ac.kumoh.s20230625.four_studio.domain.PaymentOrderStatus
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Positive
import jakarta.validation.constraints.Size
import java.time.OffsetDateTime
import java.util.UUID

data class CreatePaymentOrderRequest(val collectionId: UUID)

data class ConfirmPaymentRequest(
    @field:NotBlank @field:Size(max = 200)
    val paymentKey: String,
    @field:Positive
    val amount: Int
)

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

data class CollectionEntitlementResponse(
    val collectionId: UUID,
    val grantedAt: OffsetDateTime,
    val testMode: Boolean = true
)
