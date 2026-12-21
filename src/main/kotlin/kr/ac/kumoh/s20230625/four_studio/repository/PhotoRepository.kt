package kr.ac.kumoh.s20230625.four_studio.repository

import kr.ac.kumoh.s20230625.four_studio.domain.Photo
import java.util.UUID

// 사진 저장소 인터페이스.
// save를 뺀 모든 메서드가 userId를 함께 받아, 소유자 조건 없이 사진을 찾거나 지울 수 없게 했다.
interface PhotoRepository {
    fun save(photo: Photo): Photo
    fun findByIdAndUserId(id: UUID, userId: UUID): Photo?
    fun findAllByUserId(userId: UUID): List<Photo>
    fun deleteByIdAndUserId(id: UUID, userId: UUID): Boolean
}
