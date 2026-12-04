package kr.ac.kumoh.s20230625.four_studio.repository

import kr.ac.kumoh.s20230625.four_studio.domain.FrameCollection
import java.util.*

interface CollectionRepository {
    fun save(collection: FrameCollection): FrameCollection
    fun findById(id: UUID): FrameCollection?
    fun findAll(): List<FrameCollection>
    fun deleteById(id: UUID): Boolean
}