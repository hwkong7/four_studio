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

@Repository
@Profile("h2", "supabase")
@ConditionalOnProperty(prefix = "four-studio.payments", name = ["enabled"], havingValue = "true")
class PaymentRepository(private val jdbc: JdbcTemplate) {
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

    fun lockCollection(id: UUID): Boolean =
        jdbc.queryForList("SELECT id FROM collections WHERE id = ? FOR UPDATE", UUID::class.java, id).isNotEmpty()

    fun findActiveOrder(userId: UUID, collectionId: UUID): PaymentOrder? =
        jdbc.query(
            """SELECT * FROM payment_orders WHERE user_id = ? AND collection_id = ?
               AND status IN ('PENDING', 'CONFIRMING', 'PAID') FOR UPDATE""",
            orderMapper, userId, collectionId
        ).singleOrNull()

    fun findOwnedOrderForUpdate(id: UUID, userId: UUID): PaymentOrder? =
        jdbc.query("SELECT * FROM payment_orders WHERE id = ? AND user_id = ? FOR UPDATE", orderMapper, id, userId)
            .singleOrNull()

    fun insertOrder(order: PaymentOrder, createdAt: OffsetDateTime) {
        jdbc.update(
            """INSERT INTO payment_orders (id, user_id, collection_id, amount, status,
               confirm_idempotency_key, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            order.id, order.userId, order.collectionId, order.amount, order.status.name,
            order.confirmIdempotencyKey, createdAt, order.expiresAt
        )
    }

    fun updateOrder(order: PaymentOrder) {
        check(jdbc.update(
            "UPDATE payment_orders SET status = ?, payment_key = ?, approved_at = ? WHERE id = ?",
            order.status.name, order.paymentKey, order.approvedAt, order.id
        ) == 1)
    }

    fun grant(order: PaymentOrder, grantedAt: OffsetDateTime) {
        jdbc.update(
            "INSERT INTO collection_entitlements (user_id, collection_id, order_id, granted_at) VALUES (?, ?, ?, ?)",
            order.userId, order.collectionId, order.id, grantedAt
        )
    }

    fun hasEntitlement(userId: UUID, collectionId: UUID): Boolean =
        jdbc.queryForList(
            "SELECT order_id FROM collection_entitlements WHERE user_id = ? AND collection_id = ?",
            UUID::class.java, userId, collectionId
        ).isNotEmpty()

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
