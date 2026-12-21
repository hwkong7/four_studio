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
    name = "photos",
    // (id, user_id) 유니크: 포토북 항목이 '같은 사용자의 사진'만 참조하도록 복합 외래 키의 대상으로 쓴다.
    uniqueConstraints = [UniqueConstraint(columnNames = ["id", "user_id"])]
)
// 계정에 보관한 완성 네컷 (photos 테이블)
// 이미지 파일은 Supabase Storage에 있고, 여기에는 저장 경로만 둔다.
class Photo(
    @Id
    val id: UUID = UUID.randomUUID(),
    // 소유자 (Supabase Auth 사용자 ID = JWT의 sub)
    @Column(nullable = false)
    val userId: UUID,
    // 만들 때 사용한 프레임
    @Column(nullable = false)
    val frameId: UUID,
    // Storage 안의 파일 경로 ({userId}/{photoId}.png)
    @Column(nullable = false, unique = true, columnDefinition = "TEXT")
    val storagePath: String,
    @Column(nullable = false)
    val createdAt: OffsetDateTime = OffsetDateTime.now()
)
