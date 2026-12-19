package kr.ac.kumoh.s20230625.four_studio.repository

import kr.ac.kumoh.s20230625.four_studio.domain.Photo
import java.util.UUID

interface PhotoRepository {
    fun save(photo: Photo): Photo
    fun findByIdAndUserId(id: UUID, userId: UUID): Photo?
    fun findAllByUserId(userId: UUID): List<Photo>
    fun deleteByIdAndUserId(id: UUID, userId: UUID): Boolean
}
