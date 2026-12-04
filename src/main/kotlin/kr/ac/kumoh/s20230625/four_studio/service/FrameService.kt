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

@Service
@Transactional(readOnly = true)
class FrameService(
    private val frameRepository: FrameRepository,
    private val collectionRepository: CollectionRepository
) {
    fun findAll(): List<FrameResponse> =
        frameRepository.findAll()
            .map { FrameResponse.from(it) }

    fun findById(id: UUID): FrameResponse {
        val frame = frameRepository.findById(id)
            ?: throw NoSuchElementException("프레임을 찾을 수 없습니다.")

        return FrameResponse.from(frame)
    }

    fun findAllByCollectionId(
        collectionId: UUID
    ): List<FrameResponse> {
        validateCollection(collectionId)

        return frameRepository.findAllByCollectionId(collectionId)
            .map { FrameResponse.from(it) }
    }

    @Transactional
    fun create(request: CreateFrameRequest): FrameResponse {
        validateCollection(request.collectionId)

        val frame = frameRepository.save(request.toEntity())

        return FrameResponse.from(frame)
    }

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

    @Transactional
    fun delete(id: UUID) {
        if (!frameRepository.deleteById(id)) {
            throw NoSuchElementException("프레임을 찾을 수 없습니다.")
        }
    }

    private fun validateCollection(collectionId: UUID) {
        if (collectionRepository.findById(collectionId) == null) {
            throw NoSuchElementException("컬렉션을 찾을 수 없습니다.")
        }
    }
}
