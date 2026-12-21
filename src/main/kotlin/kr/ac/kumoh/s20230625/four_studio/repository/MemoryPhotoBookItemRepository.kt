package kr.ac.kumoh.s20230625.four_studio.repository

import kr.ac.kumoh.s20230625.four_studio.domain.PhotoBookItem
import org.springframework.context.annotation.Profile
import org.springframework.stereotype.Repository
import java.util.concurrent.ConcurrentHashMap
import java.util.UUID

// 메모리 구현 (memory 프로필). DB 없이 실행하거나 빠르게 시험할 때 쓴다.
@Repository
@Profile("memory")
class MemoryPhotoBookItemRepository(
    private val photos: PhotoRepository,
    private val books: PhotoBookRepository
) : PhotoBookItemRepository {
    private val store = ConcurrentHashMap<UUID, PhotoBookItem>()

    @Synchronized
    override fun save(item: PhotoBookItem): PhotoBookItem {
        require(item.displayOrder >= 0) { "표시 순서는 0 이상이어야 합니다." }
        if (books.findByIdAndUserId(item.photoBookId, item.userId) == null ||
            photos.findByIdAndUserId(item.photoId, item.userId) == null
        ) throw NoSuchElementException("사진 또는 포토북을 찾을 수 없습니다.")
        val existing = store[item.id]
        check(existing == null || existing.userId == item.userId) { "저장할 수 없는 ID입니다." }
        check(store.values.none { it.id != item.id && it.photoBookId == item.photoBookId && it.photoId == item.photoId }) {
            "이미 포토북에 추가한 사진입니다."
        }
        store[item.id] = item
        return item
    }

    override fun findByPhotoBookIdAndPhotoIdAndUserId(photoBookId: UUID, photoId: UUID, userId: UUID): PhotoBookItem? =
        store.values.firstOrNull { it.userId == userId && it.photoBookId == photoBookId && it.photoId == photoId }

    override fun findAllByPhotoBookIdAndUserId(photoBookId: UUID, userId: UUID): List<PhotoBookItem> =
        store.values.filter { it.userId == userId && it.photoBookId == photoBookId }
            .sortedWith(compareBy<PhotoBookItem> { it.displayOrder }.thenBy { it.id.toString() })

    @Synchronized
    override fun deleteByPhotoBookIdAndPhotoIdAndUserId(photoBookId: UUID, photoId: UUID, userId: UUID): Boolean {
        val existing = findByPhotoBookIdAndPhotoIdAndUserId(photoBookId, photoId, userId) ?: return false
        return store.remove(existing.id, existing)
    }

    @Synchronized
    override fun deleteAllByPhotoIdAndUserId(photoId: UUID, userId: UUID): Int {
        val matches = store.values.filter { it.userId == userId && it.photoId == photoId }
        matches.forEach { store.remove(it.id) }
        return matches.size
    }

    @Synchronized
    override fun deleteAllByPhotoBookIdAndUserId(photoBookId: UUID, userId: UUID): Int {
        val matches = store.values.filter { it.userId == userId && it.photoBookId == photoBookId }
        matches.forEach { store.remove(it.id) }
        return matches.size
    }
}
