package kr.ac.kumoh.s20230625.four_studio.repository

import kr.ac.kumoh.s20230625.four_studio.domain.FrameCollection
import org.springframework.context.annotation.Profile
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository
import java.util.*

interface SpringDataCollectionRepository :
    JpaRepository<FrameCollection, UUID> {

    fun findAllByOrderByCreatedAtDesc(): List<FrameCollection>
}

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

    override fun deleteById(id: UUID): Boolean {
        if (!jpaRepository.existsById(id)) {
            return false
        }

        jpaRepository.deleteById(id)
        return true
    }
}