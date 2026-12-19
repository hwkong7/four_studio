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
    private val frameRepository: FrameRepository
) {
    fun findAll(userId: UUID): List<PhotoResponse> =
        photoRepository.findAllByUserId(userId)
            .map { PhotoResponse.from(it) }

    fun findById(id: UUID, userId: UUID): PhotoResponse {
        val photo = photoRepository.findByIdAndUserId(id, userId)
            ?: throw NoSuchElementException("사진을 찾을 수 없습니다.")

        return PhotoResponse.from(photo)
    }

    // TODO: Storage 연동 시 이미지 업로드와 파일 형식별 확장자를 처리한다.
    @Transactional
    fun create(userId: UUID, request: CreatePhotoRequest): PhotoResponse {
        if (frameRepository.findById(request.frameId) == null) {
            throw NoSuchElementException("프레임을 찾을 수 없습니다.")
        }

        val id = UUID.randomUUID()
        val photo = photoRepository.save(
            request.toEntity(id, userId, "$userId/$id.png")
        )

        return PhotoResponse.from(photo)
    }

    // TODO: Storage 연동 시 이미지 파일도 함께 삭제한다.
    @Transactional
    fun delete(id: UUID, userId: UUID) {
        photoBookItemRepository.deleteAllByPhotoIdAndUserId(id, userId)

        if (!photoRepository.deleteByIdAndUserId(id, userId)) {
            throw NoSuchElementException("사진을 찾을 수 없습니다.")
        }
    }
}
