package kr.ac.kumoh.s20230625.four_studio.domain

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.Id
import jakarta.persistence.Table
import jakarta.persistence.UniqueConstraint
import java.time.OffsetDateTime
import java.util.UUID

@Entity
@Table(
    name = "photo_book_items",
    uniqueConstraints = [UniqueConstraint(columnNames = ["photo_book_id", "photo_id"])]
)
// 포토북에 담긴 사진 한 장 (photo_book_items 테이블)
// 포토북과 사진의 다대다 관계를 잇는 연결 테이블이며, 순서(displayOrder)를 함께 저장한다.
class PhotoBookItem(
    @Id
    val id: UUID = UUID.randomUUID(),
    @Column(nullable = false)
    val photoBookId: UUID,
    @Column(nullable = false)
    val photoId: UUID,
    // 두 복합 외래 키가 같은 user_id를 공유해 소유자가 같은 사진과 포토북만 연결한다.
    @Column(nullable = false)
    val userId: UUID,
    // 포토북 안의 순서. 0번이 표지
    @Column(nullable = false)
    var displayOrder: Int = 0,
    @Column(nullable = false)
    val createdAt: OffsetDateTime = OffsetDateTime.now()
)
