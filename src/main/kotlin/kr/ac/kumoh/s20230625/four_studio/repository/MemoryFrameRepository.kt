package kr.ac.kumoh.s20230625.four_studio.repository

import kr.ac.kumoh.s20230625.four_studio.domain.Frame
import org.springframework.context.annotation.Profile
import org.springframework.stereotype.Repository
import java.util.*
import java.util.concurrent.ConcurrentHashMap

// 메모리 구현 (memory 프로필). DB 없이 실행하거나 빠르게 시험할 때 쓴다.
@Repository
@Profile("memory")
class MemoryFrameRepository : FrameRepository {
    private val store = ConcurrentHashMap<UUID, Frame>()

    override fun save(frame: Frame): Frame {
        store[frame.id] = frame
        return frame
    }

    override fun findById(id: UUID): Frame? = store[id]

    override fun findAll(): List<Frame> =
        store.values.sortedByDescending { it.createdAt }

    override fun findAllByCollectionId(collectionId: UUID): List<Frame> =
        store.values
            .filter { it.collectionId == collectionId }
            .sortedBy { it.displayOrder }

    override fun deleteById(id: UUID): Boolean =
        store.remove(id) != null
}