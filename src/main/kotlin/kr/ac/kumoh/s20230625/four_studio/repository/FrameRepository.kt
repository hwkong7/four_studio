package kr.ac.kumoh.s20230625.four_studio.repository

import kr.ac.kumoh.s20230625.four_studio.domain.Frame
import java.util.*

// 프레임 저장소 인터페이스 (memory / JPA 구현)
interface FrameRepository {
    fun save(frame: Frame): Frame
    fun findById(id: UUID): Frame?
    fun findAll(): List<Frame>
    fun findAllByCollectionId(collectionId: UUID): List<Frame>
    fun deleteById(id: UUID): Boolean
}