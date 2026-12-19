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
    uniqueConstraints = [UniqueConstraint(columnNames = ["id", "user_id"])]
)
class Photo(
    @Id
    val id: UUID = UUID.randomUUID(),
    @Column(nullable = false)
    val userId: UUID,
    @Column(nullable = false)
    val frameId: UUID,
    @Column(nullable = false, unique = true, columnDefinition = "TEXT")
    val storagePath: String,
    @Column(nullable = false)
    val createdAt: OffsetDateTime = OffsetDateTime.now()
)
