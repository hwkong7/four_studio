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
    uniqueConstraints = [UniqueConstraint(columnNames = ["id", "user_id"])]
)
class PhotoBook(
    @Id
    val id: UUID = UUID.randomUUID(),
    @Column(nullable = false)
    val userId: UUID,
    @Column(nullable = false, length = 100)
    var name: String,
    @Column(columnDefinition = "TEXT")
    var description: String? = null,
    @Column(nullable = false)
    val createdAt: OffsetDateTime = OffsetDateTime.now(),
    @Column(nullable = false)
    var updatedAt: OffsetDateTime = createdAt
)
