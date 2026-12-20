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

@RestController
@Profile("supabase")
@RequestMapping("/api/v1/photos")
@Tag(name = "Photo", description = "사진 관리 API")
@SecurityRequirement(name = "bearerAuth")
class PhotoFileController(private val service: PhotoFileService) {
    @PostMapping(consumes = [MediaType.MULTIPART_FORM_DATA_VALUE])
    @Operation(summary = "완성한 사진 업로드")
    fun upload(
        @AuthenticationPrincipal jwt: Jwt?,
        @RequestPart frameId: String,
        @RequestPart file: MultipartFile
    ): ResponseEntity<PhotoResponse> {
        val userId = jwt.requireUserId()
        val frameUuid = UUID.fromString(frameId)
        require(frameUuid.toString().equals(frameId, ignoreCase = true)) { "프레임 ID 형식이 올바르지 않습니다." }
        val photo = service.upload(userId, frameUuid, file)
        return ResponseEntity.created(URI.create("/api/v1/photos/${photo.id}")).body(photo)
    }

    @GetMapping("/{id}/download-url")
    @Operation(summary = "사진 다운로드 URL 발급")
    fun downloadUrl(
        @AuthenticationPrincipal jwt: Jwt?,
        @PathVariable id: UUID
    ): ResponseEntity<PhotoDownloadResponse> =
        ResponseEntity.ok().cacheControl(CacheControl.noStore())
            .body(PhotoDownloadResponse(service.downloadUrl(id, jwt.requireUserId())))

    data class PhotoDownloadResponse(val url: String)
}
