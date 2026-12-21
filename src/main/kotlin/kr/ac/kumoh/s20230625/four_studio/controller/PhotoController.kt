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

// 로그인한 사용자가 계정에 보관한 네컷(나의 네컷)을 조회하고 지우는 API.
// 모든 요청은 JWT에서 꺼낸 사용자 ID로 처리하므로 다른 사람의 사진에는 접근할 수 없다.
@RestController
@RequestMapping("/api/v1/photos")
@Tag(name = "Photo", description = "사진 관리 API")
@SecurityRequirement(name = "bearerAuth")
class PhotoController(
    private val service: PhotoService,
    private val fileService: PhotoFileService? = null
) {
    // GET /api/v1/photos : 내 사진 목록을 최신순으로 돌려준다.
    @GetMapping
    @Operation(summary = "나의 사진 목록 조회")
    fun findAll(
        @AuthenticationPrincipal jwt: Jwt?
    ): ResponseEntity<List<PhotoResponse>> =
        ResponseEntity.ok(service.findAll(jwt.requireUserId()))

    // GET /api/v1/photos/{id} : 내 사진 하나를 돌려준다. 다른 사람의 사진이면 없는 것처럼 404를 돌려준다.
    @GetMapping("/{id}")
    @Operation(summary = "나의 사진 상세 조회")
    fun findById(
        @AuthenticationPrincipal jwt: Jwt?,
        @PathVariable id: UUID
    ): ResponseEntity<PhotoResponse> =
        ResponseEntity.ok(service.findById(id, jwt.requireUserId()))

    // DELETE /api/v1/photos/{id} : 사진을 지운다. 저장소(Supabase Storage) 파일과 포토북에 들어간 항목도 함께 정리한다.
    @DeleteMapping("/{id}")
    @Operation(summary = "나의 사진 삭제")
    fun delete(
        @AuthenticationPrincipal jwt: Jwt?,
        @PathVariable id: UUID
    ): ResponseEntity<Void> {
        val userId = jwt.requireUserId()
        // Storage를 쓰는 환경이면 파일까지 지우는 PhotoFileService로, 아니면(H2 테스트 등) DB 기록만 지운다.
        if (fileService != null) {
            fileService.delete(id, userId)
        } else {
            service.delete(id, userId)
        }
        return ResponseEntity.noContent().build()
    }
}
