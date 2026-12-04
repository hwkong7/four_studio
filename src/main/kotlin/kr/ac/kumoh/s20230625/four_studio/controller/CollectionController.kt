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

@RestController
@RequestMapping("/api/v1/collections")
@Tag(name = "Collection", description = "컬렉션 관리 API")
class CollectionController(
    private val collectionService: CollectionService
) {
    @GetMapping
    @Operation(summary = "전체 컬렉션 조회")
    fun findAll(): ResponseEntity<List<CollectionResponse>> =
        ResponseEntity.ok(collectionService.findAll())

    @GetMapping("/{id}")
    @Operation(summary = "특정 컬렉션 조회")
    fun findById(
        @PathVariable id: UUID
    ): ResponseEntity<CollectionResponse> =
        ResponseEntity.ok(collectionService.findById(id))

    @PostMapping
    @Operation(summary = "컬렉션 생성")
    fun create(
        @Valid @RequestBody request: CreateCollectionRequest
    ): ResponseEntity<CollectionResponse> =
        ResponseEntity.status(HttpStatus.CREATED)
            .body(collectionService.create(request))

    @PutMapping("/{id}")
    @Operation(summary = "컬렉션 수정")
    fun update(
        @PathVariable id: UUID,
        @Valid @RequestBody request: UpdateCollectionRequest
    ): ResponseEntity<CollectionResponse> =
        ResponseEntity.ok(collectionService.update(id, request))

    @DeleteMapping("/{id}")
    @Operation(summary = "컬렉션 삭제")
    fun delete(
        @PathVariable id: UUID
    ): ResponseEntity<Void> {
        collectionService.delete(id)
        return ResponseEntity.noContent().build()
    }
}