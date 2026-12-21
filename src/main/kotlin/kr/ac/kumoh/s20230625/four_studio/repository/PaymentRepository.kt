package kr.ac.kumoh.s20230625.four_studio.repository

import kr.ac.kumoh.s20230625.four_studio.domain.PaymentOrder
import kr.ac.kumoh.s20230625.four_studio.domain.PaymentOrderStatus
import kr.ac.kumoh.s20230625.four_studio.dto.CollectionEntitlementResponse
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty
import org.springframework.context.annotation.Profile
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.jdbc.core.RowMapper
import org.springframework.stereotype.Repository
import java.time.OffsetDateTime
import java.util.UUID

// 결제 주문과 컬렉션 사용 권한을 다루는 저장소.
// 행 잠금(SELECT ... FOR UPDATE)과 상태 조건을 SQL로 정확히 쓰기 위해 JdbcTemplate을 사용한다.
@Repository
@Profile("h2", "supabase")
@ConditionalOnProperty(prefix = "four-studio.payments", name = ["enabled"], havingValue = "true")
class PaymentRepository(private val jdbc: JdbcTemplate) {
    // 조회 결과 한 행을 PaymentOrder 객체로 바꾼다.
    private val orderMapper = RowMapper { rs, _ ->
        PaymentOrder(
            id = rs.getObject("id", UUID::class.java),
            userId = rs.getObject("user_id", UUID::class.java),
            collectionId = rs.getObject("collection_id", UUID::class.java),
            amount = rs.getInt("amount"),
            status = PaymentOrderStatus.valueOf(rs.getString("status")),
            paymentKey = rs.getString("payment_key"),
            confirmIdempotencyKey = rs.getObject("confirm_idempotency_key", UUID::class.java),
            expiresAt = rs.getObject("expires_at", OffsetDateTime::class.java),
            approvedAt = rs.getObject("approved_at", OffsetDateTime::class.java)
        )
    }

    // 컬렉션 행을 잠근다. 같은 사용자가 동시에 주문 버튼을 눌러도 주문이 하나만 만들어지게 한다.
    fun lockCollection(id: UUID): Boolean =
        jdbc.queryForList("SELECT id FROM collections WHERE id = ? FOR UPDATE", UUID::class.java, id).isNotEmpty()

    // 이 사용자의 진행 중이거나 완료된 주문 (DB의 부분 유니크 인덱스로 최대 1개만 존재)
    fun findActiveOrder(userId: UUID, collectionId: UUID): PaymentOrder? =
        jdbc.query(
            """SELECT * FROM payment_orders WHERE user_id = ? AND collection_id = ?
               AND status IN ('PENDING', 'CONFIRMING', 'PAID') FOR UPDATE""",
            orderMapper, userId, collectionId
        ).singleOrNull()

    // 주문 ID와 사용자 ID가 모두 맞는 주문만 잠금과 함께 가져온다.
    fun findOwnedOrderForUpdate(id: UUID, userId: UUID): PaymentOrder? =
        jdbc.query("SELECT * FROM payment_orders WHERE id = ? AND user_id = ? FOR UPDATE", orderMapper, id, userId)
            .singleOrNull()

    // 새 주문 저장
    fun insertOrder(order: PaymentOrder, createdAt: OffsetDateTime) {
        jdbc.update(
            """INSERT INTO payment_orders (id, user_id, collection_id, amount, status,
               confirm_idempotency_key, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            order.id, order.userId, order.collectionId, order.amount, order.status.name,
            order.confirmIdempotencyKey, createdAt, order.expiresAt
        )
    }

    // 주문 상태, 결제 키, 승인 시각 수정. 정확히 한 행이 바뀌지 않으면 오류로 본다.
    fun updateOrder(order: PaymentOrder) {
        check(jdbc.update(
            "UPDATE payment_orders SET status = ?, payment_key = ?, approved_at = ? WHERE id = ?",
            order.status.name, order.paymentKey, order.approvedAt, order.id
        ) == 1)
    }

    // 결제가 끝난 주문으로 컬렉션 사용 권한을 준다.
    fun grant(order: PaymentOrder, grantedAt: OffsetDateTime) {
        jdbc.update(
            "INSERT INTO collection_entitlements (user_id, collection_id, order_id, granted_at) VALUES (?, ?, ?, ?)",
            order.userId, order.collectionId, order.id, grantedAt
        )
    }

    // 이 컬렉션을 쓸 권한이 있는지
    fun hasEntitlement(userId: UUID, collectionId: UUID): Boolean =
        jdbc.queryForList(
            "SELECT order_id FROM collection_entitlements WHERE user_id = ? AND collection_id = ?",
            UUID::class.java, userId, collectionId
        ).isNotEmpty()

    // 내 사용 권한 목록 (최근에 받은 것부터)
    fun findEntitlements(userId: UUID): List<CollectionEntitlementResponse> =
        jdbc.query(
            """SELECT collection_id, granted_at FROM collection_entitlements
               WHERE user_id = ? ORDER BY granted_at DESC, collection_id""",
            { rs, _ ->
                CollectionEntitlementResponse(
                    rs.getObject("collection_id", UUID::class.java),
                    rs.getObject("granted_at", OffsetDateTime::class.java)
                )
            },
            userId
        )
}
