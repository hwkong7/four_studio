package kr.ac.kumoh.s20230625.four_studio.service

import kr.ac.kumoh.s20230625.four_studio.dto.CreatePhotoRequest
import kr.ac.kumoh.s20230625.four_studio.dto.PhotoResponse
import kr.ac.kumoh.s20230625.four_studio.repository.FrameRepository
import kr.ac.kumoh.s20230625.four_studio.repository.PhotoBookItemRepository
import kr.ac.kumoh.s20230625.four_studio.repository.PhotoRepository
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.util.UUID

// 나의 네컷(계정에 보관한 사진) 기록을 다루는 서비스.
// 조회와 삭제는 항상 (사진 ID, 사용자 ID)를 함께 조건으로 걸어 다른 사람의 사진에 닿지 않게 한다.
// paymentService는 결제 기능이 켜져 있을 때만 주입된다.
@Service
@Transactional(readOnly = true)
class PhotoService(
    private val photoRepository: PhotoRepository,
    private val photoBookItemRepository: PhotoBookItemRepository,
    private val frameRepository: FrameRepository,
    private val paymentService: PaymentService? = null
) {
    // 내 사진 목록. Repository에서 최신순으로 정렬해 가져온다.
    fun findAll(userId: UUID): List<PhotoResponse> =
        photoRepository.findAllByUserId(userId)
            .map { PhotoResponse.from(it) }

    // 내 사진 하나. 사진이 없거나 다른 사람의 것이면 똑같이 '찾을 수 없음'으로 처리해 존재 여부를 드러내지 않는다.
    fun findById(id: UUID, userId: UUID): PhotoResponse {
        val photo = photoRepository.findByIdAndUserId(id, userId)
            ?: throw NoSuchElementException("사진을 찾을 수 없습니다.")

        return PhotoResponse.from(photo)
    }

    // 사진 기록을 만든다. 파일은 PhotoFileService가 먼저 Storage에 올리고, 그 경로를 받아 DB에 저장한다.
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

    // 이 사용자가 해당 프레임을 쓸 수 있는지 확인한다.
    // 유료 컬렉션의 프레임이면 결제 권한이 있어야 하고, 결제 기능이 꺼져 있으면(paymentService가 null) 확인을 건너뛴다.
    fun requireFrameAccess(userId: UUID, frameId: UUID) {
        val frame = frameRepository.findById(frameId)
            ?: throw NoSuchElementException("프레임을 찾을 수 없습니다.")
        paymentService?.requireCollectionAccess(userId, frame.collectionId)
    }

    // 사진을 지운다. 포토북에 들어 있던 항목을 먼저 지운 뒤 사진 기록을 지운다.
    @Transactional
    fun delete(id: UUID, userId: UUID) {
        photoBookItemRepository.deleteAllByPhotoIdAndUserId(id, userId)

        if (!photoRepository.deleteByIdAndUserId(id, userId)) {
            throw NoSuchElementException("사진을 찾을 수 없습니다.")
        }
    }
}
