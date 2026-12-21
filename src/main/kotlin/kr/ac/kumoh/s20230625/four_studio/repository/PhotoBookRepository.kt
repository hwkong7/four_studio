package kr.ac.kumoh.s20230625.four_studio.repository

import kr.ac.kumoh.s20230625.four_studio.domain.PhotoBook
import java.util.UUID

// 포토북 저장소 인터페이스. 조회와 삭제는 항상 소유자(userId) 조건을 함께 건다.
interface PhotoBookRepository {
    fun save(book: PhotoBook): PhotoBook
    fun findByIdAndUserId(id: UUID, userId: UUID): PhotoBook?
    fun findAllByUserId(userId: UUID): List<PhotoBook>
    fun deleteByIdAndUserId(id: UUID, userId: UUID): Boolean
}
