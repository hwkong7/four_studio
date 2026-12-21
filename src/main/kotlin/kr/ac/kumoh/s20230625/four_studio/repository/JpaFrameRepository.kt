package kr.ac.kumoh.s20230625.four_studio.repository

import kr.ac.kumoh.s20230625.four_studio.domain.Frame
import org.springframework.context.annotation.Profile
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository
import java.util.*

// 프레임 JPA 리포지토리
interface SpringDataFrameRepository :
    JpaRepository<Frame, UUID> {

    // 표시 순서, 같으면 이름순
    fun findAllByOrderByDisplayOrderAscNameAsc(): List<Frame>

    fun findAllByCollectionIdOrderByDisplayOrderAsc(
        collectionId: UUID
    ): List<Frame>
}

// FrameRepository의 JPA 구현 (h2, supabase 프로필)
@Repository
@Profile("h2", "supabase")
class JpaFrameRepository(
    private val jpaRepository: SpringDataFrameRepository
) : FrameRepository {

    override fun save(frame: Frame): Frame =
        jpaRepository.save(frame)

    override fun findById(id: UUID): Frame? =
        jpaRepository.findById(id).orElse(null)

    override fun findAll(): List<Frame> =
        jpaRepository.findAllByOrderByDisplayOrderAscNameAsc()

    override fun findAllByCollectionId(
        collectionId: UUID
    ): List<Frame> =
        jpaRepository.findAllByCollectionIdOrderByDisplayOrderAsc(
            collectionId
        )

    // 없는 ID면 false
    override fun deleteById(id: UUID): Boolean {
        if (!jpaRepository.existsById(id)) {
            return false
        }

        jpaRepository.deleteById(id)
        return true
    }
}