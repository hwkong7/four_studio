package kr.ac.kumoh.s20230625.four_studio.domain

import java.time.OffsetDateTime
import java.util.UUID

// 주문 상태
// PENDING: 결제 대기 / CONFIRMING: 토스 승인 확인 중 / PAID: 결제 완료 / FAILED: 실패 / EXPIRED: 기한 만료
enum class PaymentOrderStatus { PENDING, CONFIRMING, PAID, FAILED, EXPIRED }

// 결제 주문 (payment_orders 테이블)
// 잠금(FOR UPDATE)과 상태 조건이 필요한 SQL이 많아 JPA 엔티티 대신 JdbcTemplate으로 다룬다.
data class PaymentOrder(
    val id: UUID,
    val userId: UUID,
    val collectionId: UUID,
    // 결제 금액. 주문을 만들 때 DB의 컬렉션 가격으로 정해진다.
    val amount: Int,
    val status: PaymentOrderStatus,
    // 토스가 발급한 결제 키. 승인 요청 전에는 비어 있다.
    val paymentKey: String?,
    // 승인 요청에 쓰는 멱등키. 같은 주문은 몇 번 요청해도 한 번만 승인된다.
    val confirmIdempotencyKey: UUID,
    // 주문 만료 시각 (생성 후 15분)
    val expiresAt: OffsetDateTime,
    val approvedAt: OffsetDateTime?
)
