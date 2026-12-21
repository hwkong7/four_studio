package kr.ac.kumoh.s20230625.four_studio.service

import kr.ac.kumoh.s20230625.four_studio.dto.CreateFrameRequest
import kr.ac.kumoh.s20230625.four_studio.dto.FrameResponse
import kr.ac.kumoh.s20230625.four_studio.dto.UpdateFrameRequest
import kr.ac.kumoh.s20230625.four_studio.repository.CollectionRepository
import kr.ac.kumoh.s20230625.four_studio.repository.FrameRepository
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.OffsetDateTime
import java.util.*

// 프레임 조회와 관리. 프레임은 반드시 존재하는 컬렉션에 속해야 한다.
@Service
@Transactional(readOnly = true)
class FrameService(
    private val frameRepository: FrameRepository,
    private val collectionRepository: CollectionRepository
) {
    // 전체 프레임 목록
    fun findAll(): List<FrameResponse> =
        frameRepository.findAll()
            .map { FrameResponse.from(it) }

    // 프레임 하나
    fun findById(id: UUID): FrameResponse {
        val frame = frameRepository.findById(id)
            ?: throw NoSuchElementException("프레임을 찾을 수 없습니다.")

        return FrameResponse.from(frame)
    }

    // 한 컬렉션의 프레임 목록
    fun findAllByCollectionId(
        collectionId: UUID
    ): List<FrameResponse> {
        validateCollection(collectionId)

        return frameRepository.findAllByCollectionId(collectionId)
            .map { FrameResponse.from(it) }
    }

    // 속할 컬렉션이 있는지 확인한 뒤 프레임을 저장한다.
    @Transactional
    fun create(request: CreateFrameRequest): FrameResponse {
        validateCollection(request.collectionId)

        val frame = frameRepository.save(request.toEntity())

        return FrameResponse.from(frame)
    }

    // 프레임 정보를 바꾼다. 다른 컬렉션으로 옮길 때도 그 컬렉션이 있는지 확인한다.
    @Transactional
    fun update(
        id: UUID,
        request: UpdateFrameRequest
    ): FrameResponse {
        val frame = frameRepository.findById(id)
            ?: throw NoSuchElementException("프레임을 찾을 수 없습니다.")

        validateCollection(request.collectionId)

        frame.collectionId = request.collectionId
        frame.name = request.name
        frame.description = request.description
        frame.imageUrl = request.imageUrl
        frame.backgroundColor = request.backgroundColor
        frame.photoCount = request.photoCount
        frame.displayOrder = request.displayOrder
        frame.updatedAt = OffsetDateTime.now()

        return FrameResponse.from(frameRepository.save(frame))
    }

    // 프레임을 지운다.
    @Transactional
    fun delete(id: UUID) {
        if (!frameRepository.deleteById(id)) {
            throw NoSuchElementException("프레임을 찾을 수 없습니다.")
        }
    }

    // 컬렉션이 실제로 있는지 확인한다.
    private fun validateCollection(collectionId: UUID) {
        if (collectionRepository.findById(collectionId) == null) {
            throw NoSuchElementException("컬렉션을 찾을 수 없습니다.")
        }
    }
}
