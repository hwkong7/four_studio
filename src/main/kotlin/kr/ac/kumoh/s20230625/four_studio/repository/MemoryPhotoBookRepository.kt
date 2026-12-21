package kr.ac.kumoh.s20230625.four_studio.repository

import kr.ac.kumoh.s20230625.four_studio.domain.PhotoBook
import org.springframework.context.annotation.Profile
import org.springframework.stereotype.Repository
import java.util.concurrent.ConcurrentHashMap
import java.util.UUID

// 메모리 구현 (memory 프로필). DB 없이 실행하거나 빠르게 시험할 때 쓴다.
@Repository
@Profile("memory")
class MemoryPhotoBookRepository : PhotoBookRepository {
    private val store = ConcurrentHashMap<UUID, PhotoBook>()

    @Synchronized
    override fun save(book: PhotoBook): PhotoBook {
        val existing = store[book.id]
        check(existing == null || existing.userId == book.userId) { "저장할 수 없는 ID입니다." }
        store[book.id] = book
        return book
    }

    override fun findByIdAndUserId(id: UUID, userId: UUID): PhotoBook? =
        store[id]?.takeIf { it.userId == userId }

    override fun findAllByUserId(userId: UUID): List<PhotoBook> =
        store.values.filter { it.userId == userId }
            .sortedWith(compareByDescending<PhotoBook> { it.createdAt.toInstant() }.thenBy { it.id.toString() })

    @Synchronized
    override fun deleteByIdAndUserId(id: UUID, userId: UUID): Boolean {
        val existing = findByIdAndUserId(id, userId) ?: return false
        return store.remove(existing.id, existing)
    }
}
