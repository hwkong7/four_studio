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

// 사진 JPA 리포지토리. 모든 조회·삭제에 userId 조건이 들어간다.
interface SpringDataPhotoRepository : JpaRepository<Photo, UUID> {
    fun findByIdAndUserId(id: UUID, userId: UUID): Photo?
    // 내 사진을 최신순으로
    fun findAllByUserIdOrderByCreatedAtDescIdAsc(userId: UUID): List<Photo>

    // 사진 ID와 소유자가 모두 맞을 때만 지운다. 지운 행 수를 돌려준다.
    @Modifying
    @Query("delete from Photo e where e.id = :id and e.userId = :userId")
    fun deleteOwned(id: UUID, userId: UUID): Int
}

// PhotoRepository의 JPA 구현
@Repository
@Profile("h2", "supabase")
class JpaPhotoRepository(
    private val jpaRepository: SpringDataPhotoRepository,
    private val entityManager: EntityManager
) : PhotoRepository {
    // 새 사진이면 persist로 추가하고, 이미 있는 ID면 소유자가 같을 때만 수정한다.
    // (JPA save는 ID가 있으면 merge하므로, 남의 사진 ID로 덮어쓰는 일을 막기 위해 직접 확인한다.)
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
