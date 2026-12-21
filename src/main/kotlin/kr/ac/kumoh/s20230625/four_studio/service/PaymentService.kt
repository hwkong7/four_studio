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

// 유료 컬렉션(크리스마스 프레임) 테스트 결제를 처리하는 서비스.
// 흐름: 주문 생성(create) → 토스 결제창 → 결제 승인(confirm) → 컬렉션 사용 권한 부여
// 금액과 승인 여부는 클라이언트 값이 아니라 DB 주문과 토스 서버 응답으로만 판단한다.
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

    // created: 새로 만든 주문이면 true, 기존 진행 중 주문을 돌려주면 false
    data class OrderCreation(val order: PaymentOrderResponse, val created: Boolean)

    // 결제 주문을 만든다. 주문 유효 시간은 15분이다.
    // 이미 산 컬렉션, 승인 확인 중인 주문, 무료 컬렉션, 판매 기간이 아닌 컬렉션은 주문할 수 없다.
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

        // 토스 결제창에 보일 상품 이름(최대 100자)
        val orderName = "네컷공방 ${collection.name}".take(100)
        // 아직 유효한 주문이 있으면 새로 만들지 않고 그대로 돌려준다(버튼을 여러 번 눌러도 주문이 하나만 생긴다).
        if (active != null && active.expiresAt.isAfter(now)) {
            return@inTransaction OrderCreation(toOrderResponse(active, orderName), false)
        }
        // 기한이 지난 주문은 만료 처리한 뒤 새 주문을 만든다.
        if (active != null) orders.updateOrder(active.copy(status = EXPIRED))
        val order = PaymentOrder(
            UUID.randomUUID(), userId, collectionId, collection.price, PENDING,
            null, UUID.randomUUID(), now.plusMinutes(15), null
        )
        orders.insertOrder(order, now)
        OrderCreation(toOrderResponse(order, orderName), true)
    }

    // 토스 결제창에서 돌아온 뒤 결제를 승인한다. 세 단계로 나눠 처리한다.
    // 1) 트랜잭션: 내 주문인지, 금액·결제 키가 맞는지 확인하고 상태를 CONFIRMING으로 바꾼다.
    // 2) 트랜잭션 밖: 토스 서버에 승인을 요청한다.
    // 3) 트랜잭션: 토스 응답에 따라 PAID/FAILED로 바꾸고, 성공하면 사용 권한을 준다.
    fun confirm(userId: UUID, orderId: UUID, request: ConfirmPaymentRequest): PaymentConfirmationResponse {
        val (order, firstAttempt) = inTransaction {
            val owned = findOwned(orderId, userId)
            require(owned.amount == request.amount) { "주문 금액이 일치하지 않습니다." }
            require(request.paymentKey.isNotBlank() && request.paymentKey.length <= 200) { "결제 키 형식이 올바르지 않습니다." }
            require(owned.paymentKey == null || owned.paymentKey == request.paymentKey) { "주문의 결제 키가 일치하지 않습니다." }
            when (owned.status) {
                // 이미 승인된 주문이나 승인 중인 주문은 다시 승인 요청을 보내지 않는다(새로고침, 중복 요청 대비).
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
        // 처음 승인하는 경우가 아니면, 토스에 이미 승인된 결제가 있는지 먼저 조회한다.
        val result = if (firstAttempt) gateway.confirm(order) else {
            when (val existing = gateway.lookup(checkNotNull(order.paymentKey))) {
                PaymentGatewayResult.NotFound -> gateway.confirm(order)
                else -> existing
            }
        }
        val next = when (result) {
            is PaymentGatewayResult.Found -> {
                val payment = result.payment
                // 토스가 돌려준 결제가 이 주문의 것이 맞는지(주문 ID, 결제 키, 금액, 통화) 한 번 더 확인한다.
                if (payment.orderId != order.id.toString() || payment.paymentKey != order.paymentKey ||
                    payment.totalAmount != order.amount || payment.currency != "KRW") {
                    throw ResponseStatusException(HttpStatus.BAD_GATEWAY, "토스 결제 정보가 주문과 일치하지 않습니다.")
                }
                when (payment.status) {
                    // 토스 결제 상태를 주문 상태로 바꾼다. 결과를 알 수 없으면 CONFIRMING으로 두고 다음 요청에서 다시 확인한다.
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
            // 그사이 다른 요청이 먼저 처리했으면 그 결과를 그대로 쓴다.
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

    // 내가 결제한 컬렉션 목록
    fun findEntitlements(userId: UUID) = orders.findEntitlements(userId)

    // 유료 컬렉션의 프레임으로 사진을 저장할 때, 결제 권한이 있는지 확인한다.
    fun requireCollectionAccess(userId: UUID, collectionId: UUID) {
        val collection = collections.findById(collectionId)
            ?: throw NoSuchElementException("컬렉션을 찾을 수 없습니다.")
        if (collection.price > 0 && !orders.hasEntitlement(userId, collectionId)) {
            throw ResponseStatusException(HttpStatus.FORBIDDEN, "유료 컬렉션을 사용할 권한이 없습니다.")
        }
    }

    // 내 주문을 잠금(FOR UPDATE)을 걸고 가져온다. 같은 주문을 동시에 승인하는 일을 막는다.
    private fun findOwned(orderId: UUID, userId: UUID): PaymentOrder =
        orders.findOwnedOrderForUpdate(orderId, userId)
            ?: throw NoSuchElementException("주문을 찾을 수 없습니다.")

    private fun toOrderResponse(order: PaymentOrder, name: String) =
        PaymentOrderResponse(order.id, order.collectionId, name, order.amount, order.status, order.expiresAt)

    // 람다를 트랜잭션 하나로 실행한다.
    private fun <T : Any> inTransaction(action: () -> T): T = checkNotNull(transaction.execute { action() })
}
