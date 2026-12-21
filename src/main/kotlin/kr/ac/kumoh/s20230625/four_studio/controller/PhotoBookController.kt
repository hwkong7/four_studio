package kr.ac.kumoh.s20230625.four_studio.controller

import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.security.SecurityRequirement
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import kr.ac.kumoh.s20230625.four_studio.dto.AddPhotoBookItemRequest
import kr.ac.kumoh.s20230625.four_studio.dto.CreatePhotoBookRequest
import kr.ac.kumoh.s20230625.four_studio.dto.PhotoBookDetailResponse
import kr.ac.kumoh.s20230625.four_studio.dto.PhotoBookResponse
import kr.ac.kumoh.s20230625.four_studio.dto.UpdatePhotoBookOrderRequest
import kr.ac.kumoh.s20230625.four_studio.dto.UpdatePhotoBookRequest
import kr.ac.kumoh.s20230625.four_studio.service.PhotoBookService
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

// 포토북(네컷을 묶어 두는 앨범)을 만들고 관리하는 API.
// 포토북과 그 안의 항목은 모두 JWT의 사용자 ID로 소유자를 확인한 뒤에만 읽고 바꾼다.
@RestController
@RequestMapping("/api/v1/photo-books")
@Tag(name = "PhotoBook", description = "포토북 관리 API")
@SecurityRequirement(name = "bearerAuth")
class PhotoBookController(
    private val service: PhotoBookService
) {
    // POST /api/v1/photo-books : 이름과 설명으로 새 포토북을 만든다.
    @PostMapping
    @Operation(summary = "포토북 생성")
    fun create(
        @AuthenticationPrincipal jwt: Jwt?,
        @Valid @RequestBody request: CreatePhotoBookRequest
    ): ResponseEntity<PhotoBookResponse> =
        ResponseEntity.status(HttpStatus.CREATED).body(service.create(jwt.requireUserId(), request))

    // GET /api/v1/photo-books : 내 포토북 목록. 각 포토북의 사진 수와 표지(맨 앞 사진)를 함께 돌려준다.
    @GetMapping
    @Operation(summary = "나의 포토북 목록 조회")
    fun findAll(
        @AuthenticationPrincipal jwt: Jwt?
    ): ResponseEntity<List<PhotoBookResponse>> =
        ResponseEntity.ok(service.findAll(jwt.requireUserId()))

    // GET /api/v1/photo-books/{id} : 포토북 하나와 그 안의 사진 목록(순서대로)을 돌려준다.
    @GetMapping("/{id}")
    @Operation(summary = "포토북 상세 조회")
    fun findById(
        @AuthenticationPrincipal jwt: Jwt?,
        @PathVariable id: UUID
    ): ResponseEntity<PhotoBookDetailResponse> =
        ResponseEntity.ok(service.findById(id, jwt.requireUserId()))

    // PUT /api/v1/photo-books/{id} : 포토북 이름과 설명을 바꾼다.
    @PutMapping("/{id}")
    @Operation(summary = "포토북 수정")
    fun update(
        @AuthenticationPrincipal jwt: Jwt?,
        @PathVariable id: UUID,
        @Valid @RequestBody request: UpdatePhotoBookRequest
    ): ResponseEntity<PhotoBookResponse> =
        ResponseEntity.ok(service.update(id, jwt.requireUserId(), request))

    // DELETE /api/v1/photo-books/{id} : 포토북을 지운다. 안에 있던 사진은 나의 네컷에 그대로 남는다.
    @DeleteMapping("/{id}")
    @Operation(summary = "포토북 삭제")
    fun delete(
        @AuthenticationPrincipal jwt: Jwt?,
        @PathVariable id: UUID
    ): ResponseEntity<Void> {
        service.delete(id, jwt.requireUserId())
        return ResponseEntity.noContent().build()
    }

    // POST /api/v1/photo-books/{id}/photos : 내 사진을 포토북 맨 뒤에 넣는다. 같은 사진은 한 번만 넣을 수 있다.
    @PostMapping("/{id}/photos")
    @Operation(summary = "포토북에 사진 추가")
    fun addPhoto(
        @AuthenticationPrincipal jwt: Jwt?,
        @PathVariable id: UUID,
        @Valid @RequestBody request: AddPhotoBookItemRequest
    ): ResponseEntity<PhotoBookDetailResponse> =
        ResponseEntity.status(HttpStatus.CREATED).body(service.addPhoto(id, jwt.requireUserId(), request))

    // DELETE /api/v1/photo-books/{id}/photos/{photoId} : 포토북에서 사진을 뺀다. 사진 자체는 지우지 않는다.
    @DeleteMapping("/{id}/photos/{photoId}")
    @Operation(summary = "포토북에서 사진 제거")
    fun removePhoto(
        @AuthenticationPrincipal jwt: Jwt?,
        @PathVariable id: UUID,
        @PathVariable photoId: UUID
    ): ResponseEntity<Void> {
        service.removePhoto(id, photoId, jwt.requireUserId())
        return ResponseEntity.noContent().build()
    }

    // PUT /api/v1/photo-books/{id}/photos/order : 포토북 사진 순서를 바꾼다.
    // 맨 앞 사진이 표지가 되므로, 프론트엔드의 '표지로' 버튼도 이 API를 쓴다.
    @PutMapping("/{id}/photos/order")
    @Operation(summary = "포토북 사진 순서 변경")
    fun updateOrder(
        @AuthenticationPrincipal jwt: Jwt?,
        @PathVariable id: UUID,
        @Valid @RequestBody request: UpdatePhotoBookOrderRequest
    ): ResponseEntity<PhotoBookDetailResponse> =
        ResponseEntity.ok(service.updateOrder(id, jwt.requireUserId(), request))
}
