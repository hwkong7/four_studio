package kr.ac.kumoh.s20230625.four_studio.controller

import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import kr.ac.kumoh.s20230625.four_studio.dto.CollectionResponse
import kr.ac.kumoh.s20230625.four_studio.dto.CreateCollectionRequest
import kr.ac.kumoh.s20230625.four_studio.dto.UpdateCollectionRequest
import kr.ac.kumoh.s20230625.four_studio.service.CollectionService
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.*
import java.util.*

// 컬렉션(기본, 무드, 패턴, 크리스마스 등 프레임 묶음)을 다루는 REST API.
// 조회는 누구나 할 수 있고, 생성·수정·삭제는 SecurityConfig에서 막아 두었다.
@RestController
@RequestMapping("/api/v1/collections")
@Tag(name = "Collection", description = "컬렉션 관리 API")
class CollectionController(
    private val collectionService: CollectionService
) {
    // GET /api/v1/collections : 모든 컬렉션을 돌려준다. 프론트엔드 프레임 화면의 탭이 이 목록으로 만들어진다.
    @GetMapping
    @Operation(summary = "전체 컬렉션 조회")
    fun findAll(): ResponseEntity<List<CollectionResponse>> =
        ResponseEntity.ok(collectionService.findAll())

    // GET /api/v1/collections/{id} : 컬렉션 하나를 돌려준다. 없으면 서비스에서 예외가 나고 404로 바뀐다.
    @GetMapping("/{id}")
    @Operation(summary = "특정 컬렉션 조회")
    fun findById(
        @PathVariable id: UUID
    ): ResponseEntity<CollectionResponse> =
        ResponseEntity.ok(collectionService.findById(id))

    // POST /api/v1/collections : 요청 본문을 검증(@Valid)한 뒤 새 컬렉션을 만들고 201을 돌려준다.
    @PostMapping
    @Operation(summary = "컬렉션 생성")
    fun create(
        @Valid @RequestBody request: CreateCollectionRequest
    ): ResponseEntity<CollectionResponse> =
        ResponseEntity.status(HttpStatus.CREATED)
            .body(collectionService.create(request))

    // PUT /api/v1/collections/{id} : 이름, 가격, 판매 기간 등을 바꾼다.
    @PutMapping("/{id}")
    @Operation(summary = "컬렉션 수정")
    fun update(
        @PathVariable id: UUID,
        @Valid @RequestBody request: UpdateCollectionRequest
    ): ResponseEntity<CollectionResponse> =
        ResponseEntity.ok(collectionService.update(id, request))

    // DELETE /api/v1/collections/{id} : 삭제에 성공하면 본문 없이 204를 돌려준다.
    @DeleteMapping("/{id}")
    @Operation(summary = "컬렉션 삭제")
    fun delete(
        @PathVariable id: UUID
    ): ResponseEntity<Void> {
        collectionService.delete(id)
        return ResponseEntity.noContent().build()
    }
}