package kr.ac.kumoh.s20230625.four_studio.controller

import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.security.SecurityRequirement
import io.swagger.v3.oas.annotations.tags.Tag
import kr.ac.kumoh.s20230625.four_studio.dto.PhotoResponse
import kr.ac.kumoh.s20230625.four_studio.service.PhotoFileService
import org.springframework.context.annotation.Profile
import org.springframework.http.CacheControl
import org.springframework.http.MediaType
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestPart
import org.springframework.web.bind.annotation.RestController
import org.springframework.web.multipart.MultipartFile
import java.net.URI
import java.util.UUID

// 완성한 네컷 이미지 파일을 올리고, 볼 수 있는 임시 주소를 발급하는 API.
// Supabase Storage가 설정된 환경(PhotoFileService 빈이 있을 때)에서만 동작한다.
@RestController
@Profile("supabase")
@RequestMapping("/api/v1/photos")
@Tag(name = "Photo", description = "사진 관리 API")
@SecurityRequirement(name = "bearerAuth")
class PhotoFileController(private val service: PhotoFileService) {
    // POST /api/v1/photos (multipart) : 완성한 PNG와 사용한 프레임 ID를 받아 저장한다.
    // 파일 검증과 저장은 PhotoFileService가 맡고, 만들어진 사진 정보를 201과 함께 돌려준다.
    @PostMapping(consumes = [MediaType.MULTIPART_FORM_DATA_VALUE])
    @Operation(summary = "완성한 사진 업로드")
    fun upload(
        @AuthenticationPrincipal jwt: Jwt?,
        @RequestPart frameId: String,
        @RequestPart file: MultipartFile
    ): ResponseEntity<PhotoResponse> {
        val userId = jwt.requireUserId()
        // 폼 데이터로 받은 프레임 ID 문자열이 올바른 UUID인지 확인한다.
        val frameUuid = UUID.fromString(frameId)
        require(frameUuid.toString().equals(frameId, ignoreCase = true)) { "프레임 ID 형식이 올바르지 않습니다." }
        val photo = service.upload(userId, frameUuid, file)
        return ResponseEntity.created(URI.create("/api/v1/photos/${photo.id}")).body(photo)
    }

    // GET /api/v1/photos/{id}/download-url : 비공개 저장소에 있는 사진을 잠깐 볼 수 있는 서명된 주소를 발급한다.
    // 주소가 캐시되어 다른 사람에게 보이지 않도록 no-store로 응답한다.
    @GetMapping("/{id}/download-url")
    @Operation(summary = "사진 다운로드 URL 발급")
    fun downloadUrl(
        @AuthenticationPrincipal jwt: Jwt?,
        @PathVariable id: UUID
    ): ResponseEntity<PhotoDownloadResponse> =
        ResponseEntity.ok().cacheControl(CacheControl.noStore())
            .body(PhotoDownloadResponse(service.downloadUrl(id, jwt.requireUserId())))

    // 다운로드 주소 응답 본문
    data class PhotoDownloadResponse(val url: String)
}
