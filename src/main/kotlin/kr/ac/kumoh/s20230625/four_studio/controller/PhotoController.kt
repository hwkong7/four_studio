package kr.ac.kumoh.s20230625.four_studio.controller

import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.security.SecurityRequirement
import io.swagger.v3.oas.annotations.tags.Tag
import kr.ac.kumoh.s20230625.four_studio.dto.PhotoResponse
import kr.ac.kumoh.s20230625.four_studio.service.PhotoFileService
import kr.ac.kumoh.s20230625.four_studio.service.PhotoService
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

@RestController
@RequestMapping("/api/v1/photos")
@Tag(name = "Photo", description = "사진 관리 API")
@SecurityRequirement(name = "bearerAuth")
class PhotoController(
    private val service: PhotoService,
    private val fileService: PhotoFileService? = null
) {
    @GetMapping
    @Operation(summary = "나의 사진 목록 조회")
    fun findAll(
        @AuthenticationPrincipal jwt: Jwt?
    ): ResponseEntity<List<PhotoResponse>> =
        ResponseEntity.ok(service.findAll(jwt.requireUserId()))

    @GetMapping("/{id}")
    @Operation(summary = "나의 사진 상세 조회")
    fun findById(
        @AuthenticationPrincipal jwt: Jwt?,
        @PathVariable id: UUID
    ): ResponseEntity<PhotoResponse> =
        ResponseEntity.ok(service.findById(id, jwt.requireUserId()))

    @DeleteMapping("/{id}")
    @Operation(summary = "나의 사진 삭제")
    fun delete(
        @AuthenticationPrincipal jwt: Jwt?,
        @PathVariable id: UUID
    ): ResponseEntity<Void> {
        val userId = jwt.requireUserId()
        if (fileService != null) {
            fileService.delete(id, userId)
        } else {
            service.delete(id, userId)
        }
        return ResponseEntity.noContent().build()
    }
}
