package kr.ac.kumoh.s20230625.four_studio.dto

import io.swagger.v3.oas.annotations.media.Schema
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size
import kr.ac.kumoh.s20230625.four_studio.domain.PhotoBook
import kr.ac.kumoh.s20230625.four_studio.domain.PhotoBookItem
import java.time.OffsetDateTime
import java.util.UUID

// 포토북 생성 요청
@Schema(description = "포토북 생성 요청")
data class CreatePhotoBookRequest(
    @field:NotBlank(message = "포토북 이름은 필수입니다.")
    @field:Size(max = 100)
    val name: String,
    val description: String? = null
) {
    // 소유자는 요청이 아니라 JWT에서 꺼낸 userId로 넣는다.
    fun toEntity(userId: UUID) = PhotoBook(userId = userId, name = name, description = description)
}

// 포토북 수정 요청
@Schema(description = "포토북 수정 요청")
data class UpdatePhotoBookRequest(
    @field:NotBlank(message = "포토북 이름은 필수입니다.")
    @field:Size(max = 100)
    val name: String,
    val description: String? = null
)

// 포토북에 넣을 사진
@Schema(description = "포토북에 추가할 사진")
data class AddPhotoBookItemRequest(val photoId: UUID)

// 새 순서대로 나열한 포토북의 사진 ID 전체
@Schema(description = "표시할 순서대로 나열한 포토북 전체 사진 ID")
data class UpdatePhotoBookOrderRequest(val photoIds: List<UUID>)

// 포토북 목록용 응답
@Schema(description = "포토북 정보")
data class PhotoBookResponse(
    val id: UUID,
    val name: String,
    val description: String?,
    val photoCount: Int,
    @field:Schema(description = "표지로 쓰는 첫 사진 ID. 빈 포토북이면 null")
    val coverPhotoId: UUID?,
    val createdAt: OffsetDateTime,
    val updatedAt: OffsetDateTime
) {
    companion object {
        fun from(book: PhotoBook, items: List<PhotoBookItem>) = PhotoBookResponse(
            id = book.id,
            name = book.name,
            description = book.description,
            photoCount = items.size,
            // 순서가 가장 앞인 사진이 표지
            coverPhotoId = items.minByOrNull { it.displayOrder }?.photoId,
            createdAt = book.createdAt,
            updatedAt = book.updatedAt
        )
    }
}

@Schema(description = "포토북에 담긴 사진과 표시 순서")
data class PhotoBookItemResponse(val photoId: UUID, val displayOrder: Int) {
    companion object {
        fun from(item: PhotoBookItem) = PhotoBookItemResponse(item.photoId, item.displayOrder)
    }
}

// 포토북 상세 응답(사진 목록 포함)
@Schema(description = "포토북 정보와 수록 사진 목록")
data class PhotoBookDetailResponse(
    val book: PhotoBookResponse,
    val items: List<PhotoBookItemResponse>
) {
    companion object {
        fun from(book: PhotoBook, items: List<PhotoBookItem>) = PhotoBookDetailResponse(
            book = PhotoBookResponse.from(book, items),
            items = items.sortedBy { it.displayOrder }.map { PhotoBookItemResponse.from(it) }
        )
    }
}
