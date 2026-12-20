package kr.ac.kumoh.s20230625.four_studio.service

import kr.ac.kumoh.s20230625.four_studio.domain.PhotoBook
import kr.ac.kumoh.s20230625.four_studio.domain.PhotoBookItem
import kr.ac.kumoh.s20230625.four_studio.dto.AddPhotoBookItemRequest
import kr.ac.kumoh.s20230625.four_studio.dto.CreatePhotoBookRequest
import kr.ac.kumoh.s20230625.four_studio.dto.PhotoBookDetailResponse
import kr.ac.kumoh.s20230625.four_studio.dto.PhotoBookResponse
import kr.ac.kumoh.s20230625.four_studio.dto.UpdatePhotoBookOrderRequest
import kr.ac.kumoh.s20230625.four_studio.dto.UpdatePhotoBookRequest
import kr.ac.kumoh.s20230625.four_studio.repository.PhotoBookItemRepository
import kr.ac.kumoh.s20230625.four_studio.repository.PhotoBookRepository
import kr.ac.kumoh.s20230625.four_studio.repository.PhotoRepository
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.OffsetDateTime
import java.util.UUID

@Service
@Transactional(readOnly = true)
class PhotoBookService(
    private val photoBookRepository: PhotoBookRepository,
    private val photoBookItemRepository: PhotoBookItemRepository,
    private val photoRepository: PhotoRepository
) {
    fun findAll(userId: UUID): List<PhotoBookResponse> =
        photoBookRepository.findAllByUserId(userId)
            .map { toResponse(it) }

    fun findById(id: UUID, userId: UUID): PhotoBookDetailResponse =
        toDetail(findPhotoBook(id, userId))

    @Transactional
    fun create(userId: UUID, request: CreatePhotoBookRequest): PhotoBookResponse =
        toResponse(photoBookRepository.save(request.toEntity(userId)))

    @Transactional
    fun update(
        id: UUID,
        userId: UUID,
        request: UpdatePhotoBookRequest
    ): PhotoBookResponse {
        val photoBook = findPhotoBook(id, userId)

        photoBook.name = request.name
        photoBook.description = request.description
        photoBook.updatedAt = OffsetDateTime.now()

        return toResponse(photoBookRepository.save(photoBook))
    }

    @Transactional
    fun delete(id: UUID, userId: UUID) {
        photoBookItemRepository.deleteAllByPhotoBookIdAndUserId(id, userId)

        if (!photoBookRepository.deleteByIdAndUserId(id, userId)) {
            throw NoSuchElementException("포토북을 찾을 수 없습니다.")
        }
    }

    @Transactional
    fun addPhoto(
        id: UUID,
        userId: UUID,
        request: AddPhotoBookItemRequest
    ): PhotoBookDetailResponse {
        val photoBook = findPhotoBook(id, userId)

        if (photoRepository.findByIdAndUserId(request.photoId, userId) == null) {
            throw NoSuchElementException("사진을 찾을 수 없습니다.")
        }

        val items = photoBookItemRepository.findAllByPhotoBookIdAndUserId(id, userId)
        check(items.none { it.photoId == request.photoId }) {
            "이미 포토북에 추가한 사진입니다."
        }

        photoBookItemRepository.save(
            PhotoBookItem(
                photoBookId = id,
                photoId = request.photoId,
                userId = userId,
                displayOrder = (items.maxOfOrNull { it.displayOrder } ?: -1) + 1
            )
        )
        touch(photoBook)

        return toDetail(photoBook)
    }

    @Transactional
    fun removePhoto(id: UUID, photoId: UUID, userId: UUID) {
        val photoBook = findPhotoBook(id, userId)

        if (!photoBookItemRepository.deleteByPhotoBookIdAndPhotoIdAndUserId(id, photoId, userId)) {
            throw NoSuchElementException("포토북에서 사진을 찾을 수 없습니다.")
        }
        touch(photoBook)
    }

    @Transactional
    fun updateOrder(
        id: UUID,
        userId: UUID,
        request: UpdatePhotoBookOrderRequest
    ): PhotoBookDetailResponse {
        val photoBook = findPhotoBook(id, userId)
        val items = photoBookItemRepository.findAllByPhotoBookIdAndUserId(id, userId)
            .associateBy { it.photoId }

        require(
            request.photoIds.size == items.size &&
                request.photoIds.toSet() == items.keys
        ) { "포토북의 전체 사진 ID를 중복 없이 입력해야 합니다." }

        request.photoIds.forEachIndexed { index, photoId ->
            val item = items.getValue(photoId)
            item.displayOrder = index
            photoBookItemRepository.save(item)
        }

        return toDetail(photoBook)
    }

    private fun findPhotoBook(id: UUID, userId: UUID): PhotoBook =
        photoBookRepository.findByIdAndUserId(id, userId)
            ?: throw NoSuchElementException("포토북을 찾을 수 없습니다.")

    private fun touch(photoBook: PhotoBook) {
        photoBook.updatedAt = OffsetDateTime.now()
        photoBookRepository.save(photoBook)
    }

    private fun toResponse(photoBook: PhotoBook): PhotoBookResponse =
        PhotoBookResponse.from(
            photoBook,
            photoBookItemRepository.findAllByPhotoBookIdAndUserId(photoBook.id, photoBook.userId)
        )

    private fun toDetail(photoBook: PhotoBook): PhotoBookDetailResponse =
        PhotoBookDetailResponse.from(
            photoBook,
            photoBookItemRepository.findAllByPhotoBookIdAndUserId(photoBook.id, photoBook.userId)
        )
}
