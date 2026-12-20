package kr.ac.kumoh.s20230625.four_studio.controller

import kr.ac.kumoh.s20230625.four_studio.domain.PaymentOrderStatus
import kr.ac.kumoh.s20230625.four_studio.dto.CollectionEntitlementResponse
import kr.ac.kumoh.s20230625.four_studio.dto.ConfirmPaymentRequest
import kr.ac.kumoh.s20230625.four_studio.dto.CreatePaymentOrderRequest
import kr.ac.kumoh.s20230625.four_studio.dto.PaymentConfirmationResponse
import kr.ac.kumoh.s20230625.four_studio.dto.PaymentOrderResponse
import kr.ac.kumoh.s20230625.four_studio.service.PaymentService
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.security.SecurityRequirement
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty
import org.springframework.context.annotation.Profile
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

@RestController
@Profile("h2", "supabase")
@ConditionalOnProperty(prefix = "four-studio.payments", name = ["enabled"], havingValue = "true")
@RequestMapping("/api/v1")
@Tag(name = "Payment", description = "컬렉션 테스트 결제 API")
@SecurityRequirement(name = "bearerAuth")
class PaymentController(private val service: PaymentService) {
    @PostMapping("/payment-orders")
    @Operation(summary = "유료 컬렉션 테스트 주문 생성")
    fun create(
        @AuthenticationPrincipal jwt: Jwt?,
        @Valid @RequestBody request: CreatePaymentOrderRequest
    ): ResponseEntity<PaymentOrderResponse> {
        val result = service.create(jwt.requireUserId(), request.collectionId)
        return ResponseEntity.status(if (result.created) HttpStatus.CREATED else HttpStatus.OK).body(result.order)
    }

    @PostMapping("/payment-orders/{orderId}/confirm")
    @Operation(summary = "테스트 결제 승인 및 컬렉션 권한 부여")
    fun confirm(
        @AuthenticationPrincipal jwt: Jwt?,
        @PathVariable orderId: UUID,
        @Valid @RequestBody request: ConfirmPaymentRequest
    ): ResponseEntity<PaymentConfirmationResponse> {
        val result = service.confirm(jwt.requireUserId(), orderId, request)
        return ResponseEntity.status(if (result.status == PaymentOrderStatus.CONFIRMING) HttpStatus.ACCEPTED else HttpStatus.OK)
            .body(result)
    }

    @GetMapping("/me/collection-entitlements")
    @Operation(summary = "내 컬렉션 사용 권한 조회")
    fun findEntitlements(
        @AuthenticationPrincipal jwt: Jwt?
    ): ResponseEntity<List<CollectionEntitlementResponse>> =
        ResponseEntity.ok(service.findEntitlements(jwt.requireUserId()))
}
