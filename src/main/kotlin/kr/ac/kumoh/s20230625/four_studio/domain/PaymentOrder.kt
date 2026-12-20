package kr.ac.kumoh.s20230625.four_studio.domain

import java.time.OffsetDateTime
import java.util.UUID

enum class PaymentOrderStatus { PENDING, CONFIRMING, PAID, FAILED, EXPIRED }

data class PaymentOrder(
    val id: UUID,
    val userId: UUID,
    val collectionId: UUID,
    val amount: Int,
    val status: PaymentOrderStatus,
    val paymentKey: String?,
    val confirmIdempotencyKey: UUID,
    val expiresAt: OffsetDateTime,
    val approvedAt: OffsetDateTime?
)
