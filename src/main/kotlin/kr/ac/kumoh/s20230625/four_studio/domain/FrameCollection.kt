package kr.ac.kumoh.s20230625.four_studio.domain

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.Id
import jakarta.persistence.Table
import java.time.OffsetDateTime
import java.util.*

// 프레임 묶음 (collections 테이블)
// price가 0이면 무료, 0보다 크면 결제가 필요한 유료 컬렉션이다.
@Entity
@Table(name = "collections")
class FrameCollection(
    @Id
    val id: UUID = UUID.randomUUID(),
    val createdAt: OffsetDateTime = OffsetDateTime.now(),
    var updatedAt: OffsetDateTime = OffsetDateTime.now(),

    @Column(length = 100)
    var name: String,

    @Column(columnDefinition = "TEXT")
    var description: String,

    // 가격(원)
    var price: Int,

    @Column(columnDefinition = "TEXT")
    var thumbnailUrl: String? = null,

    // 판매·노출 여부와 판매 기간. 기간이 비어 있으면 제한 없음
    var isActive: Boolean = true,
    var availableFrom: OffsetDateTime? = null,
    var availableUntil: OffsetDateTime? = null
)