package kr.ac.kumoh.s20230625.four_studio.repository

import kr.ac.kumoh.s20230625.four_studio.domain.Photo
import org.springframework.context.annotation.Profile
import org.springframework.stereotype.Repository
import java.util.concurrent.ConcurrentHashMap
import java.util.UUID

// 메모리 구현 (memory 프로필). DB 없이 실행하거나 빠르게 시험할 때 쓴다.
@Repository
@Profile("memory")
class MemoryPhotoRepository : PhotoRepository {
    private val store = ConcurrentHashMap<UUID, Photo>()

    @Synchronized
    override fun save(photo: Photo): Photo {
        val existing = store[photo.id]
        check(existing == null || existing.userId == photo.userId) { "저장할 수 없는 ID입니다." }
        check(store.values.none { it.id != photo.id && it.storagePath == photo.storagePath }) {
            "이미 사용 중인 사진 경로입니다."
        }
        store[photo.id] = photo
        return photo
    }

    override fun findByIdAndUserId(id: UUID, userId: UUID): Photo? =
        store[id]?.takeIf { it.userId == userId }

    override fun findAllByUserId(userId: UUID): List<Photo> =
        store.values.filter { it.userId == userId }
            .sortedWith(compareByDescending<Photo> { it.createdAt.toInstant() }.thenBy { it.id.toString() })

    @Synchronized
    override fun deleteByIdAndUserId(id: UUID, userId: UUID): Boolean {
        val existing = findByIdAndUserId(id, userId) ?: return false
        return store.remove(existing.id, existing)
    }
}
