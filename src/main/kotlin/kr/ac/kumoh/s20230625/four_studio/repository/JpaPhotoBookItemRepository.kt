package kr.ac.kumoh.s20230625.four_studio.repository

import kr.ac.kumoh.s20230625.four_studio.domain.PhotoBookItem
import jakarta.persistence.EntityManager
import org.springframework.context.annotation.Profile
import org.springframework.stereotype.Repository
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Modifying
import org.springframework.data.jpa.repository.Query
import org.springframework.transaction.annotation.Transactional
import java.util.UUID

// 포토북 항목 JPA 리포지토리
interface SpringDataPhotoBookItemRepository : JpaRepository<PhotoBookItem, UUID> {
    fun findByPhotoBookIdAndPhotoIdAndUserId(photoBookId: UUID, photoId: UUID, userId: UUID): PhotoBookItem?
    // 포토북 안의 사진을 순서대로
    fun findAllByPhotoBookIdAndUserIdOrderByDisplayOrderAscIdAsc(photoBookId: UUID, userId: UUID): List<PhotoBookItem>

    // 포토북에서 사진 하나 빼기
    @Modifying
    @Query("delete from PhotoBookItem e where e.photoBookId = :photoBookId and e.photoId = :photoId and e.userId = :userId")
    fun deleteOwned(photoBookId: UUID, photoId: UUID, userId: UUID): Int

    // 사진을 지울 때 그 사진이 들어간 모든 포토북 항목 지우기
    @Modifying
    @Query("delete from PhotoBookItem e where e.photoId = :photoId and e.userId = :userId")
    fun deleteAllByPhotoIdAndUserId(photoId: UUID, userId: UUID): Int

    // 포토북을 지울 때 그 안의 항목 모두 지우기
    @Modifying
    @Query("delete from PhotoBookItem e where e.photoBookId = :photoBookId and e.userId = :userId")
    fun deleteAllByPhotoBookIdAndUserId(photoBookId: UUID, userId: UUID): Int
}

// PhotoBookItemRepository의 JPA 구현
@Repository
@Profile("h2", "supabase")
class JpaPhotoBookItemRepository(
    private val jpaRepository: SpringDataPhotoBookItemRepository,
    private val entityManager: EntityManager,
    private val photos: PhotoRepository,
    private val books: PhotoBookRepository
) : PhotoBookItemRepository {
    // 저장하기 전에 포토북과 사진이 모두 같은 사용자의 것인지 한 번 더 확인한다.
    // 서비스에서 이미 확인하지만, 다른 경로로 호출돼도 남의 사진이 들어가지 않도록 저장소에서도 막는다.
    @Transactional
    override fun save(item: PhotoBookItem): PhotoBookItem {
        require(item.displayOrder >= 0) { "표시 순서는 0 이상이어야 합니다." }
        if (books.findByIdAndUserId(item.photoBookId, item.userId) == null ||
            photos.findByIdAndUserId(item.photoId, item.userId) == null
        ) throw NoSuchElementException("사진 또는 포토북을 찾을 수 없습니다.")
        val existing = jpaRepository.findById(item.id).orElse(null)
        if (existing == null) {
            entityManager.persist(item)
            return item
        }
        check(existing.userId == item.userId) { "저장할 수 없는 ID입니다." }
        return jpaRepository.save(item)
    }

    override fun findByPhotoBookIdAndPhotoIdAndUserId(photoBookId: UUID, photoId: UUID, userId: UUID): PhotoBookItem? =
        jpaRepository.findByPhotoBookIdAndPhotoIdAndUserId(photoBookId, photoId, userId)

    override fun findAllByPhotoBookIdAndUserId(photoBookId: UUID, userId: UUID): List<PhotoBookItem> =
        jpaRepository.findAllByPhotoBookIdAndUserIdOrderByDisplayOrderAscIdAsc(photoBookId, userId)

    @Transactional
    override fun deleteByPhotoBookIdAndPhotoIdAndUserId(photoBookId: UUID, photoId: UUID, userId: UUID): Boolean =
        jpaRepository.deleteOwned(photoBookId, photoId, userId) > 0

    @Transactional
    override fun deleteAllByPhotoIdAndUserId(photoId: UUID, userId: UUID): Int =
        jpaRepository.deleteAllByPhotoIdAndUserId(photoId, userId)

    @Transactional
    override fun deleteAllByPhotoBookIdAndUserId(photoBookId: UUID, userId: UUID): Int =
        jpaRepository.deleteAllByPhotoBookIdAndUserId(photoBookId, userId)
}
