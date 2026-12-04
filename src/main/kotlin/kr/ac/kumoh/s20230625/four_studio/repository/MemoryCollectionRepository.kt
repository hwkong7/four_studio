package kr.ac.kumoh.s20230625.four_studio.repository

import kr.ac.kumoh.s20230625.four_studio.domain.FrameCollection
import org.springframework.context.annotation.Profile
import org.springframework.stereotype.Repository
import java.util.*
import java.util.concurrent.ConcurrentHashMap

@Repository
@Profile("memory")
class MemoryCollectionRepository : CollectionRepository {
    private val store = ConcurrentHashMap<UUID, FrameCollection>()

    override fun save(collection: FrameCollection): FrameCollection {
        store[collection.id] = collection
        return collection
    }

    override fun findById(id: UUID): FrameCollection? = store[id]

    override fun findAll(): List<FrameCollection> =
        store.values.sortedByDescending { it.createdAt }

    override fun deleteById(id: UUID): Boolean =
        store.remove(id) != null
}