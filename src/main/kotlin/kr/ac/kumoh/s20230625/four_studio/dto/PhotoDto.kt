package kr.ac.kumoh.s20230625.four_studio.dto

import io.swagger.v3.oas.annotations.media.Schema
import kr.ac.kumoh.s20230625.four_studio.domain.Photo
import java.time.OffsetDateTime
import java.util.UUID

// 사진 기록 생성 요청. 파일은 multipart로 따로 받는다.
@Schema(description = "완성된 사진의 등록 정보")
data class CreatePhotoRequest(val frameId: UUID) {
    // 업로드 경로와 사진 ID는 서버에서 함께 결정한다.
    fun toEntity(id: UUID, userId: UUID, storagePath: String) =
        Photo(id = id, userId = userId, frameId = frameId, storagePath = storagePath)
}

// 사진 응답. 저장 경로는 내려주지 않고, 사진을 볼 때는 download-url API를 쓴다.
@Schema(description = "저장한 사진 정보")
data class PhotoResponse(
    val id: UUID,
    val frameId: UUID,
    val createdAt: OffsetDateTime
) {
    companion object {
        fun from(photo: Photo) = PhotoResponse(photo.id, photo.frameId, photo.createdAt)
    }
}
