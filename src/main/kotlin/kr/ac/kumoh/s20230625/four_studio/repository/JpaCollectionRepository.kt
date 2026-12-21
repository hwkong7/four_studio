package kr.ac.kumoh.s20230625.four_studio.repository

import kr.ac.kumoh.s20230625.four_studio.domain.FrameCollection
import org.springframework.context.annotation.Profile
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository
import java.util.*

// Spring Data JPA가 메서드 이름을 보고 쿼리를 만들어 준다.
interface SpringDataCollectionRepository :
    JpaRepository<FrameCollection, UUID> {

    // 최근에 만든 컬렉션부터
    fun findAllByOrderByCreatedAtDesc(): List<FrameCollection>
}

// CollectionRepository의 JPA 구현 (h2, supabase 프로필)
@Repository
@Profile("h2", "supabase")
class JpaCollectionRepository(
    private val jpaRepository: SpringDataCollectionRepository
) : CollectionRepository {

    override fun save(
        collection: FrameCollection
    ): FrameCollection =
        jpaRepository.save(collection)

    override fun findById(id: UUID): FrameCollection? =
        jpaRepository.findById(id).orElse(null)

    override fun findAll(): List<FrameCollection> =
        jpaRepository.findAllByOrderByCreatedAtDesc()

    // 없는 ID면 false를 돌려 서비스가 404로 처리할 수 있게 한다.
    override fun deleteById(id: UUID): Boolean {
        if (!jpaRepository.existsById(id)) {
            return false
        }

        jpaRepository.deleteById(id)
        return true
    }
}