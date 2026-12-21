package kr.ac.kumoh.s20230625.four_studio.dto

import io.swagger.v3.oas.annotations.media.Schema
import jakarta.validation.constraints.Min
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size
import kr.ac.kumoh.s20230625.four_studio.domain.FrameCollection
import java.time.OffsetDateTime
import java.util.*

// 컬렉션 생성 요청
@Schema(description = "컬렉션 생성 요청")
data class CreateCollectionRequest(
    @field:NotBlank(message = "컬렉션 이름은 필수입니다.")
    @field:Size(max = 100)
    @field:Schema(description = "컬렉션 이름", example = "Christmas")
    val name: String,

    @field:NotBlank(message = "컬렉션 설명은 필수입니다.")
    @field:Schema(example = "크리스마스 특별 컬렉션")
    val description: String,

    @field:Min(0)
    @field:Schema(description = "컬렉션 가격", example = "1000")
    val price: Int,

    val thumbnailUrl: String? = null,
    val isActive: Boolean = true,
    val availableFrom: OffsetDateTime? = null,
    val availableUntil: OffsetDateTime? = null
) {
    // 요청을 엔티티로 바꾼다.
    fun toEntity() = FrameCollection(
        name = name,
        description = description,
        price = price,
        thumbnailUrl = thumbnailUrl,
        isActive = isActive,
        availableFrom = availableFrom,
        availableUntil = availableUntil
    )
}

// 컬렉션 수정 요청
@Schema(description = "컬렉션 수정 요청")
data class UpdateCollectionRequest(
    @field:NotBlank
    @field:Size(max = 100)
    @field:Schema(example = "Christmas")
    val name: String,

    @field:NotBlank
    @field:Schema(example = "겨울 한정 프레임 컬렉션")
    val description: String,

    @field:Min(0)
    @field:Schema(example = "1000")
    val price: Int,

    val thumbnailUrl: String? = null,
    val isActive: Boolean,
    val availableFrom: OffsetDateTime? = null,
    val availableUntil: OffsetDateTime? = null
)

// 컬렉션 응답
@Schema(description = "컬렉션 응답")
data class CollectionResponse(
    val id: UUID,
    val name: String,
    val description: String,
    val price: Int,
    val thumbnailUrl: String?,
    val isActive: Boolean,
    val availableFrom: OffsetDateTime?,
    val availableUntil: OffsetDateTime?,
    val createdAt: OffsetDateTime,
    val updatedAt: OffsetDateTime
) {
    companion object {
        fun from(collection: FrameCollection) = CollectionResponse(
            id = collection.id,
            name = collection.name,
            description = collection.description,
            price = collection.price,
            thumbnailUrl = collection.thumbnailUrl,
            isActive = collection.isActive,
            availableFrom = collection.availableFrom,
            availableUntil = collection.availableUntil,
            createdAt = collection.createdAt,
            updatedAt = collection.updatedAt
        )
    }
}