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
    name = "photo_books",
    // (id, user_id) 유니크: 포토북 항목의 복합 외래 키 대상
    uniqueConstraints = [UniqueConstraint(columnNames = ["id", "user_id"])]
)
// 포토북 (photo_books 테이블). 사진을 묶어 두는 앨범이다.
class PhotoBook(
    @Id
    val id: UUID = UUID.randomUUID(),
    // 소유자
    @Column(nullable = false)
    val userId: UUID,
    @Column(nullable = false, length = 100)
    var name: String,
    @Column(columnDefinition = "TEXT")
    var description: String? = null,
    @Column(nullable = false)
    val createdAt: OffsetDateTime = OffsetDateTime.now(),
    // 이름을 바꾸거나 사진을 넣고 뺄 때 갱신된다.
    @Column(nullable = false)
    var updatedAt: OffsetDateTime = createdAt
)
