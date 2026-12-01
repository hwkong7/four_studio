package kr.ac.kumoh.s20230625.four_studio.dto

import io.swagger.v3.oas.annotations.media.Schema
import jakarta.validation.constraints.Min
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.Size
import kr.ac.kumoh.s20230625.four_studio.domain.Frame
import java.time.OffsetDateTime
import java.util.*

@Schema(description = "프레임 생성 요청")
data class CreateFrameRequest(
    @field:Schema(description = "소속 컬렉션 ID")
    val collectionId: UUID,

    @field:NotBlank(message = "프레임 이름은 필수입니다.")
    @field:Size(max = 100)
    @field:Schema(example = "Pure White")
    val name: String,

    @field:NotBlank
    @field:Schema(example = "깔끔한 흰색 프레임")
    val description: String,

    val imageUrl: String? = null,

    @field:Pattern(
        regexp = "^#[0-9A-Fa-f]{6}$",
        message = "올바른 HEX 색상 코드를 입력해주세요."
    )
    @field:Schema(example = "#FFFFFF")
    val backgroundColor: String,

    @field:Min(1)
    @field:Schema(example = "4")
    val photoCount: Int = 4,

    @field:Min(0)
    @field:Schema(example = "1")
    val displayOrder: Int = 0
) {
    fun toEntity() = Frame(
        collectionId = collectionId,
        name = name,
        description = description,
        imageUrl = imageUrl,
        backgroundColor = backgroundColor,
        photoCount = photoCount,
        displayOrder = displayOrder
    )
}

@Schema(description = "프레임 수정 요청")
data class UpdateFrameRequest(
    val collectionId: UUID,

    @field:NotBlank
    @field:Size(max = 100)
    @field:Schema(example = "Pure White")
    val name: String,

    @field:NotBlank
    @field:Schema(example = "심플한 흰색 네컷 프레임")
    val description: String,

    val imageUrl: String? = null,

    @field:Pattern(
        regexp = "^#[0-9A-Fa-f]{6}$",
        message = "올바른 HEX 색상 코드를 입력해주세요."
    )
    @field:Schema(example = "#FFFFFF")
    val backgroundColor: String,

    @field:Min(1)
    val photoCount: Int,

    @field:Min(0)
    val displayOrder: Int
)

@Schema(description = "프레임 응답")
data class FrameResponse(
    val id: UUID,
    val collectionId: UUID,
    val name: String,
    val description: String,
    val imageUrl: String?,
    val backgroundColor: String,
    val photoCount: Int,
    val displayOrder: Int,
    val createdAt: OffsetDateTime,
    val updatedAt: OffsetDateTime
) {
    companion object {
        fun from(frame: Frame) = FrameResponse(
            id = frame.id,
            collectionId = frame.collectionId,
            name = frame.name,
            description = frame.description,
            imageUrl = frame.imageUrl,
            backgroundColor = frame.backgroundColor,
            photoCount = frame.photoCount,
            displayOrder = frame.displayOrder,
            createdAt = frame.createdAt,
            updatedAt = frame.updatedAt
        )
    }
}