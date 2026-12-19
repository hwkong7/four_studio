package kr.ac.kumoh.s20230625.four_studio.repository

import kr.ac.kumoh.s20230625.four_studio.domain.Photo
import jakarta.persistence.EntityManager
import org.springframework.context.annotation.Profile
import org.springframework.stereotype.Repository
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Modifying
import org.springframework.data.jpa.repository.Query
import org.springframework.transaction.annotation.Transactional
import java.util.UUID

interface SpringDataPhotoRepository : JpaRepository<Photo, UUID> {
    fun findByIdAndUserId(id: UUID, userId: UUID): Photo?
    fun findAllByUserIdOrderByCreatedAtDescIdAsc(userId: UUID): List<Photo>

    @Modifying
    @Query("delete from Photo e where e.id = :id and e.userId = :userId")
    fun deleteOwned(id: UUID, userId: UUID): Int
}

@Repository
@Profile("h2", "supabase")
class JpaPhotoRepository(
    private val jpaRepository: SpringDataPhotoRepository,
    private val entityManager: EntityManager
) : PhotoRepository {
    @Transactional
    override fun save(photo: Photo): Photo {
        val existing = jpaRepository.findById(photo.id).orElse(null)
        if (existing == null) {
            entityManager.persist(photo)
            return photo
        }
        check(existing.userId == photo.userId) { "저장할 수 없는 ID입니다." }
        return jpaRepository.save(photo)
    }

    override fun findByIdAndUserId(id: UUID, userId: UUID): Photo? =
        jpaRepository.findByIdAndUserId(id, userId)

    override fun findAllByUserId(userId: UUID): List<Photo> =
        jpaRepository.findAllByUserIdOrderByCreatedAtDescIdAsc(userId)

    @Transactional
    override fun deleteByIdAndUserId(id: UUID, userId: UUID): Boolean =
        jpaRepository.deleteOwned(id, userId) > 0
}
