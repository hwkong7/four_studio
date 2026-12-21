package kr.ac.kumoh.s20230625.four_studio.domain

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.Id
import jakarta.persistence.Table
import java.time.OffsetDateTime
import java.util.*

// 네컷 프레임 (frames 테이블)
// 프레임 이미지는 투명한 사진 칸이 뚫린 SVG/PNG이고, 그 아래에 사진을 깔아 합성한다.
@Entity
@Table(name = "frames")
class Frame(
    @Id
    val id: UUID = UUID.randomUUID(),
    val createdAt: OffsetDateTime = OffsetDateTime.now(),
    var updatedAt: OffsetDateTime = OffsetDateTime.now(),

    // 이 프레임이 속한 컬렉션
    var collectionId: UUID,

    @Column(length = 100)
    var name: String,

    @Column(columnDefinition = "TEXT")
    var description: String,

    // 프레임 이미지 주소 (/images/frames/...)
    @Column(columnDefinition = "TEXT")
    var imageUrl: String? = null,

    // 프레임 대표 색 (#RRGGBB). 이미지가 없을 때 배경색으로 쓴다.
    @Column(length = 7)
    var backgroundColor: String,

    // 사진 칸 수 (네컷이면 4)
    var photoCount: Int = 4,
    // 화면에 보여줄 순서
    var displayOrder: Int = 0
)