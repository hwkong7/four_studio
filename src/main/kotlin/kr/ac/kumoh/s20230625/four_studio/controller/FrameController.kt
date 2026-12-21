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

// 네컷 프레임을 다루는 REST API.
// 프레임 이미지 주소, 색, 표시 순서를 내려주며 조회는 로그인 없이 가능하다.
@RestController
@RequestMapping("/api/v1/frames")
@Tag(name = "Frame", description = "프레임 관리 API")
class FrameController(
    private val frameService: FrameService
) {
    // GET /api/v1/frames : 모든 프레임을 돌려준다. 프론트엔드는 이 목록을 컬렉션별로 나눠 보여준다.
    @GetMapping
    @Operation(summary = "전체 프레임 조회")
    fun findAll(): ResponseEntity<List<FrameResponse>> =
        ResponseEntity.ok(frameService.findAll())

    // GET /api/v1/frames/{id} : 프레임 하나를 돌려준다.
    @GetMapping("/{id}")
    @Operation(summary = "특정 프레임 조회")
    fun findById(
        @PathVariable id: UUID
    ): ResponseEntity<FrameResponse> =
        ResponseEntity.ok(frameService.findById(id))

    // GET /api/v1/frames/collection/{collectionId} : 한 컬렉션에 속한 프레임만 돌려준다.
    @GetMapping("/collection/{collectionId}")
    @Operation(summary = "컬렉션별 프레임 조회")
    fun findAllByCollectionId(
        @PathVariable collectionId: UUID
    ): ResponseEntity<List<FrameResponse>> =
        ResponseEntity.ok(
            frameService.findAllByCollectionId(collectionId)
        )

    // POST /api/v1/frames : 새 프레임을 만들고 201을 돌려준다.
    @PostMapping
    @Operation(summary = "프레임 생성")
    fun create(
        @Valid @RequestBody request: CreateFrameRequest
    ): ResponseEntity<FrameResponse> =
        ResponseEntity.status(HttpStatus.CREATED)
            .body(frameService.create(request))

    // PUT /api/v1/frames/{id} : 프레임 정보를 바꾼다.
    @PutMapping("/{id}")
    @Operation(summary = "프레임 수정")
    fun update(
        @PathVariable id: UUID,
        @Valid @RequestBody request: UpdateFrameRequest
    ): ResponseEntity<FrameResponse> =
        ResponseEntity.ok(frameService.update(id, request))

    // DELETE /api/v1/frames/{id} : 삭제에 성공하면 204를 돌려준다.
    @DeleteMapping("/{id}")
    @Operation(summary = "프레임 삭제")
    fun delete(
        @PathVariable id: UUID
    ): ResponseEntity<Void> {
        frameService.delete(id)
        return ResponseEntity.noContent().build()
    }
}