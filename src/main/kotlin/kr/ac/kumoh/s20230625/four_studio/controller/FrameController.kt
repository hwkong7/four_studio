package kr.ac.kumoh.s20230625.four_studio.controller

import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import kr.ac.kumoh.s20230625.four_studio.dto.CreateFrameRequest
import kr.ac.kumoh.s20230625.four_studio.dto.FrameResponse
import kr.ac.kumoh.s20230625.four_studio.dto.UpdateFrameRequest
import kr.ac.kumoh.s20230625.four_studio.service.FrameService
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.*
import java.util.*

@RestController
@RequestMapping("/api/v1/frames")
@Tag(name = "Frame", description = "프레임 관리 API")
class FrameController(
    private val frameService: FrameService
) {
    @GetMapping
    @Operation(summary = "전체 프레임 조회")
    fun findAll(): ResponseEntity<List<FrameResponse>> =
        ResponseEntity.ok(frameService.findAll())

    @GetMapping("/{id}")
    @Operation(summary = "특정 프레임 조회")
    fun findById(
        @PathVariable id: UUID
    ): ResponseEntity<FrameResponse> =
        ResponseEntity.ok(frameService.findById(id))

    @GetMapping("/collection/{collectionId}")
    @Operation(summary = "컬렉션별 프레임 조회")
    fun findAllByCollectionId(
        @PathVariable collectionId: UUID
    ): ResponseEntity<List<FrameResponse>> =
        ResponseEntity.ok(
            frameService.findAllByCollectionId(collectionId)
        )

    @PostMapping
    @Operation(summary = "프레임 생성")
    fun create(
        @Valid @RequestBody request: CreateFrameRequest
    ): ResponseEntity<FrameResponse> =
        ResponseEntity.status(HttpStatus.CREATED)
            .body(frameService.create(request))

    @PutMapping("/{id}")
    @Operation(summary = "프레임 수정")
    fun update(
        @PathVariable id: UUID,
        @Valid @RequestBody request: UpdateFrameRequest
    ): ResponseEntity<FrameResponse> =
        ResponseEntity.ok(frameService.update(id, request))

    @DeleteMapping("/{id}")
    @Operation(summary = "프레임 삭제")
    fun delete(
        @PathVariable id: UUID
    ): ResponseEntity<Void> {
        frameService.delete(id)
        return ResponseEntity.noContent().build()
    }
}