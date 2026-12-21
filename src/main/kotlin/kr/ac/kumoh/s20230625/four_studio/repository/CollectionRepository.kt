package kr.ac.kumoh.s20230625.four_studio.repository

import kr.ac.kumoh.s20230625.four_studio.domain.FrameCollection
import java.util.*

// 컬렉션 저장소 인터페이스.
// 실행 프로필에 따라 메모리 구현(memory)이나 JPA 구현(h2, supabase)이 주입되므로, 서비스는 구현을 몰라도 된다.
interface CollectionRepository {
    fun save(collection: FrameCollection): FrameCollection
    fun findById(id: UUID): FrameCollection?
    fun findAll(): List<FrameCollection>
    fun deleteById(id: UUID): Boolean
}