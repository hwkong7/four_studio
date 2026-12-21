package kr.ac.kumoh.s20230625.four_studio.repository

import kr.ac.kumoh.s20230625.four_studio.domain.PhotoBook
import jakarta.persistence.EntityManager
import org.springframework.context.annotation.Profile
import org.springframework.stereotype.Repository
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Modifying
import org.springframework.data.jpa.repository.Query
import org.springframework.transaction.annotation.Transactional
import java.util.UUID

// 포토북 JPA 리포지토리
interface SpringDataPhotoBookRepository : JpaRepository<PhotoBook, UUID> {
    fun findByIdAndUserId(id: UUID, userId: UUID): PhotoBook?
    fun findAllByUserIdOrderByCreatedAtDescIdAsc(userId: UUID): List<PhotoBook>

    // 포토북 ID와 소유자가 모두 맞을 때만 지운다.
    @Modifying
    @Query("delete from PhotoBook e where e.id = :id and e.userId = :userId")
    fun deleteOwned(id: UUID, userId: UUID): Int
}

// PhotoBookRepository의 JPA 구현
@Repository
@Profile("h2", "supabase")
class JpaPhotoBookRepository(
    private val jpaRepository: SpringDataPhotoBookRepository,
    private val entityManager: EntityManager
) : PhotoBookRepository {
    // 새 포토북은 persist, 기존 포토북은 소유자가 같을 때만 수정한다.
    @Transactional
    override fun save(book: PhotoBook): PhotoBook {
        val existing = jpaRepository.findById(book.id).orElse(null)
        if (existing == null) {
            entityManager.persist(book)
            return book
        }
        check(existing.userId == book.userId) { "저장할 수 없는 ID입니다." }
        return jpaRepository.save(book)
    }

    override fun findByIdAndUserId(id: UUID, userId: UUID): PhotoBook? =
        jpaRepository.findByIdAndUserId(id, userId)

    override fun findAllByUserId(userId: UUID): List<PhotoBook> =
        jpaRepository.findAllByUserIdOrderByCreatedAtDescIdAsc(userId)

    @Transactional
    override fun deleteByIdAndUserId(id: UUID, userId: UUID): Boolean =
        jpaRepository.deleteOwned(id, userId) > 0
}
