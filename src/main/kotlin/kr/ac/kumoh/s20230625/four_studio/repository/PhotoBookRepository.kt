package kr.ac.kumoh.s20230625.four_studio.repository

import kr.ac.kumoh.s20230625.four_studio.domain.PhotoBook
import java.util.UUID

interface PhotoBookRepository {
    fun save(book: PhotoBook): PhotoBook
    fun findByIdAndUserId(id: UUID, userId: UUID): PhotoBook?
    fun findAllByUserId(userId: UUID): List<PhotoBook>
    fun deleteByIdAndUserId(id: UUID, userId: UUID): Boolean
}
