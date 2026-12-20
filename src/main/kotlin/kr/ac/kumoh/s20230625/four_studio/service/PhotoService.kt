package kr.ac.kumoh.s20230625.four_studio.service

import kr.ac.kumoh.s20230625.four_studio.dto.CreatePhotoRequest
import kr.ac.kumoh.s20230625.four_studio.dto.PhotoResponse
import kr.ac.kumoh.s20230625.four_studio.repository.FrameRepository
import kr.ac.kumoh.s20230625.four_studio.repository.PhotoBookItemRepository
import kr.ac.kumoh.s20230625.four_studio.repository.PhotoRepository
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.util.UUID

@Service
@Transactional(readOnly = true)
class PhotoService(
    private val photoRepository: PhotoRepository,
    private val photoBookItemRepository: PhotoBookItemRepository,
    private val frameRepository: FrameRepository,
    private val paymentService: PaymentService? = null
) {
    fun findAll(userId: UUID): List<PhotoResponse> =
        photoRepository.findAllByUserId(userId)
            .map { PhotoResponse.from(it) }

    fun findById(id: UUID, userId: UUID): PhotoResponse {
        val photo = photoRepository.findByIdAndUserId(id, userId)
            ?: throw NoSuchElementException("사진을 찾을 수 없습니다.")

        return PhotoResponse.from(photo)
    }

    @Transactional
    fun create(
        userId: UUID,
        request: CreatePhotoRequest,
        id: UUID = UUID.randomUUID(),
        storagePath: String = "$userId/$id.png"
    ): PhotoResponse {
        requireFrameAccess(userId, request.frameId)
        val photo = photoRepository.save(
            request.toEntity(id, userId, storagePath)
        )

        return PhotoResponse.from(photo)
    }

    fun requireFrameAccess(userId: UUID, frameId: UUID) {
        val frame = frameRepository.findById(frameId)
            ?: throw NoSuchElementException("프레임을 찾을 수 없습니다.")
        paymentService?.requireCollectionAccess(userId, frame.collectionId)
    }

    @Transactional
    fun delete(id: UUID, userId: UUID) {
        photoBookItemRepository.deleteAllByPhotoIdAndUserId(id, userId)

        if (!photoRepository.deleteByIdAndUserId(id, userId)) {
            throw NoSuchElementException("사진을 찾을 수 없습니다.")
        }
    }
}
