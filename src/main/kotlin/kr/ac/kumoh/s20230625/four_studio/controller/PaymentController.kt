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

// 유료 컬렉션(크리스마스 프레임) 테스트 결제 API.
// four-studio.payments.enabled가 true일 때만 빈으로 등록되므로, 결제를 끄면 이 주소들은 아예 생기지 않는다.
// 모든 요청은 로그인이 필요하고, 사용자 ID는 JWT에서만 꺼낸다.
@RestController
@Profile("h2", "supabase")
@ConditionalOnProperty(prefix = "four-studio.payments", name = ["enabled"], havingValue = "true")
@RequestMapping("/api/v1")
@Tag(name = "Payment", description = "컬렉션 테스트 결제 API")
@SecurityRequirement(name = "bearerAuth")
class PaymentController(private val service: PaymentService) {
    // 결제창을 열기 전에 서버에서 주문을 만든다. 금액은 클라이언트가 아니라 DB의 컬렉션 가격으로 정한다.
    // 이미 진행 중인 주문이 있으면 새로 만들지 않고 그 주문을 200으로 돌려준다.
    @PostMapping("/payment-orders")
    @Operation(summary = "유료 컬렉션 테스트 주문 생성")
    fun create(
        @AuthenticationPrincipal jwt: Jwt?,
        @Valid @RequestBody request: CreatePaymentOrderRequest
    ): ResponseEntity<PaymentOrderResponse> {
        val result = service.create(jwt.requireUserId(), request.collectionId)
        return ResponseEntity.status(if (result.created) HttpStatus.CREATED else HttpStatus.OK).body(result.order)
    }

    // 토스 결제창에서 돌아온 뒤 호출한다. 서버가 토스에 승인을 요청하고, 성공하면 컬렉션 사용 권한을 준다.
    // 토스 응답이 늦어 아직 확정되지 않았으면 202(CONFIRMING)를 돌려주고, 프론트엔드가 다시 확인한다.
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

    // 로그인한 사용자가 결제한 컬렉션 목록. 프레임 화면에서 결제 버튼을 보여줄지 판단할 때 쓴다.
    @GetMapping("/me/collection-entitlements")
    @Operation(summary = "내 컬렉션 사용 권한 조회")
    fun findEntitlements(
        @AuthenticationPrincipal jwt: Jwt?
    ): ResponseEntity<List<CollectionEntitlementResponse>> =
        ResponseEntity.ok(service.findEntitlements(jwt.requireUserId()))
}
