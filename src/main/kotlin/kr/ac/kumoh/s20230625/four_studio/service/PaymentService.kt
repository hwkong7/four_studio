package kr.ac.kumoh.s20230625.four_studio.service

import kr.ac.kumoh.s20230625.four_studio.domain.PaymentOrder
import kr.ac.kumoh.s20230625.four_studio.domain.PaymentOrderStatus.*
import kr.ac.kumoh.s20230625.four_studio.dto.ConfirmPaymentRequest
import kr.ac.kumoh.s20230625.four_studio.dto.PaymentConfirmationResponse
import kr.ac.kumoh.s20230625.four_studio.dto.PaymentOrderResponse
import kr.ac.kumoh.s20230625.four_studio.repository.CollectionRepository
import kr.ac.kumoh.s20230625.four_studio.repository.PaymentRepository
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty
import org.springframework.context.annotation.Profile
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.PlatformTransactionManager
import org.springframework.transaction.support.TransactionTemplate
import org.springframework.web.server.ResponseStatusException
import java.time.OffsetDateTime
import java.time.ZoneOffset
import java.time.temporal.ChronoUnit
import java.util.UUID

@Service
@Profile("h2", "supabase")
@ConditionalOnProperty(prefix = "four-studio.payments", name = ["enabled"], havingValue = "true")
class PaymentService(
    private val orders: PaymentRepository,
    private val collections: CollectionRepository,
    private val gateway: PaymentGateway,
    transactionManager: PlatformTransactionManager
) {
    private val transaction = TransactionTemplate(transactionManager)

    data class OrderCreation(val order: PaymentOrderResponse, val created: Boolean)

    fun create(userId: UUID, collectionId: UUID): OrderCreation = inTransaction {
        // 컬렉션 행으로 같은 상품의 주문 생성을 직렬화한다.
        if (!orders.lockCollection(collectionId)) throw NoSuchElementException("컬렉션을 찾을 수 없습니다.")
        val collection = collections.findById(collectionId)
            ?: throw NoSuchElementException("컬렉션을 찾을 수 없습니다.")
        val now = OffsetDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS)
        val active = orders.findActiveOrder(userId, collectionId)
        check(active?.status != PAID && !orders.hasEntitlement(userId, collectionId)) { "이미 구매한 컬렉션입니다." }
        check(active?.status != CONFIRMING) { "확인 중인 주문이 있습니다." }
        require(collection.price > 0) { "유료 컬렉션만 주문할 수 있습니다." }
        check(collection.isActive &&
            collection.availableFrom?.isAfter(now) != true &&
            collection.availableUntil?.isBefore(now) != true) { "판매 중인 컬렉션이 아닙니다." }

        val orderName = "네컷공방 ${collection.name}".take(100)
        if (active != null && active.expiresAt.isAfter(now)) {
            return@inTransaction OrderCreation(toOrderResponse(active, orderName), false)
        }
        if (active != null) orders.updateOrder(active.copy(status = EXPIRED))
        val order = PaymentOrder(
            UUID.randomUUID(), userId, collectionId, collection.price, PENDING,
            null, UUID.randomUUID(), now.plusMinutes(15), null
        )
        orders.insertOrder(order, now)
        OrderCreation(toOrderResponse(order, orderName), true)
    }

    fun confirm(userId: UUID, orderId: UUID, request: ConfirmPaymentRequest): PaymentConfirmationResponse {
        val (order, firstAttempt) = inTransaction {
            val owned = findOwned(orderId, userId)
            require(owned.amount == request.amount) { "주문 금액이 일치하지 않습니다." }
            require(request.paymentKey.isNotBlank() && request.paymentKey.length <= 200) { "결제 키 형식이 올바르지 않습니다." }
            require(owned.paymentKey == null || owned.paymentKey == request.paymentKey) { "주문의 결제 키가 일치하지 않습니다." }
            when (owned.status) {
                PAID -> owned to false
                CONFIRMING -> owned to false
                PENDING -> {
                    check(owned.expiresAt.isAfter(OffsetDateTime.now())) { "주문이 만료되었습니다." }
                    val started = owned.copy(status = CONFIRMING, paymentKey = request.paymentKey)
                    orders.updateOrder(started)
                    started to true
                }
                FAILED, EXPIRED -> throw IllegalStateException("승인할 수 없는 주문입니다.")
            }
        }
        if (order.status == PAID) return PaymentConfirmationResponse.from(order)

        // 외부 HTTP 요청은 DB 잠금을 해제한 후 동일한 멱등키로 실행한다.
        val result = if (firstAttempt) gateway.confirm(order) else {
            when (val existing = gateway.lookup(checkNotNull(order.paymentKey))) {
                PaymentGatewayResult.NotFound -> gateway.confirm(order)
                else -> existing
            }
        }
        val next = when (result) {
            is PaymentGatewayResult.Found -> {
                val payment = result.payment
                if (payment.orderId != order.id.toString() || payment.paymentKey != order.paymentKey ||
                    payment.totalAmount != order.amount || payment.currency != "KRW") {
                    throw ResponseStatusException(HttpStatus.BAD_GATEWAY, "토스 결제 정보가 주문과 일치하지 않습니다.")
                }
                when (payment.status) {
                    "DONE" -> PAID
                    "ABORTED", "EXPIRED", "CANCELED", "PARTIAL_CANCELED" -> FAILED
                    else -> CONFIRMING
                }
            }
            PaymentGatewayResult.Declined -> FAILED
            else -> CONFIRMING
        }
        val finalOrder = inTransaction {
            val current = findOwned(orderId, userId)
            if (current.status != CONFIRMING || next == CONFIRMING) return@inTransaction current
            val now = OffsetDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS)
            val updated = current.copy(status = next, approvedAt = if (next == PAID) now else null)
            orders.updateOrder(updated)
            if (next == PAID) orders.grant(updated, now)
            updated
        }
        if (finalOrder.status == FAILED) {
            throw ResponseStatusException(HttpStatus.UNPROCESSABLE_CONTENT, "테스트 결제가 승인되지 않았습니다.")
        }
        return PaymentConfirmationResponse.from(finalOrder)
    }

    fun findEntitlements(userId: UUID) = orders.findEntitlements(userId)

    fun requireCollectionAccess(userId: UUID, collectionId: UUID) {
        val collection = collections.findById(collectionId)
            ?: throw NoSuchElementException("컬렉션을 찾을 수 없습니다.")
        if (collection.price > 0 && !orders.hasEntitlement(userId, collectionId)) {
            throw ResponseStatusException(HttpStatus.FORBIDDEN, "유료 컬렉션을 사용할 권한이 없습니다.")
        }
    }

    private fun findOwned(orderId: UUID, userId: UUID): PaymentOrder =
        orders.findOwnedOrderForUpdate(orderId, userId)
            ?: throw NoSuchElementException("주문을 찾을 수 없습니다.")

    private fun toOrderResponse(order: PaymentOrder, name: String) =
        PaymentOrderResponse(order.id, order.collectionId, name, order.amount, order.status, order.expiresAt)

    private fun <T : Any> inTransaction(action: () -> T): T = checkNotNull(transaction.execute { action() })
}
