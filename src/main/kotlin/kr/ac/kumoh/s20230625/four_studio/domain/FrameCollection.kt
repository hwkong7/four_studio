package kr.ac.kumoh.s20230625.four_studio.domain

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.Id
import jakarta.persistence.Table
import java.time.OffsetDateTime
import java.util.*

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

    var price: Int,

    @Column(columnDefinition = "TEXT")
    var thumbnailUrl: String? = null,

    var isActive: Boolean = true,
    var availableFrom: OffsetDateTime? = null,
    var availableUntil: OffsetDateTime? = null
)