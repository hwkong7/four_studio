package kr.ac.kumoh.s20230625.four_studio.repository

import kr.ac.kumoh.s20230625.four_studio.domain.Frame
import java.util.*

interface FrameRepository {
    fun save(frame: Frame): Frame
    fun findById(id: UUID): Frame?
    fun findAll(): List<Frame>
    fun findAllByCollectionId(collectionId: UUID): List<Frame>
    fun deleteById(id: UUID): Boolean
}