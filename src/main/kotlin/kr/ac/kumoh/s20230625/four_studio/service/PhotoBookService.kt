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

// 포토북과 포토북에 담긴 사진(항목)을 다루는 서비스.
// 모든 메서드가 userId를 받아 '내 포토북', '내 사진'인지 먼저 확인한다.
// DB 관리자 연결은 Supabase RLS를 거치지 않으므로, 소유자 확인을 이 계층에서 직접 한다.
@Service
@Transactional(readOnly = true)
class PhotoBookService(
    private val photoBookRepository: PhotoBookRepository,
    private val photoBookItemRepository: PhotoBookItemRepository,
    private val photoRepository: PhotoRepository
) {
    // 내 포토북 목록
    fun findAll(userId: UUID): List<PhotoBookResponse> =
        photoBookRepository.findAllByUserId(userId)
            .map { toResponse(it) }

    // 내 포토북 하나와 그 안의 사진 목록
    fun findById(id: UUID, userId: UUID): PhotoBookDetailResponse =
        toDetail(findPhotoBook(id, userId))

    // 새 포토북. 소유자는 요청 본문이 아니라 JWT에서 꺼낸 userId로 정한다.
    @Transactional
    fun create(userId: UUID, request: CreatePhotoBookRequest): PhotoBookResponse =
        toResponse(photoBookRepository.save(request.toEntity(userId)))

    // 이름과 설명을 바꾸고 수정 시각을 갱신한다.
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

    // 포토북 항목을 먼저 지운 뒤 포토북을 지운다. 사진 자체는 남는다.
    @Transactional
    fun delete(id: UUID, userId: UUID) {
        photoBookItemRepository.deleteAllByPhotoBookIdAndUserId(id, userId)

        if (!photoBookRepository.deleteByIdAndUserId(id, userId)) {
            throw NoSuchElementException("포토북을 찾을 수 없습니다.")
        }
    }

    // 사진을 포토북 맨 뒤에 넣는다.
    // 내 포토북인지, 내 사진인지, 이미 들어 있지 않은지를 차례로 확인한다.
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
                // 지금 가장 큰 순서 번호 다음 번호를 준다. 비어 있으면 0번부터 시작한다.
                displayOrder = (items.maxOfOrNull { it.displayOrder } ?: -1) + 1
            )
        )
        touch(photoBook)

        return toDetail(photoBook)
    }

    // 포토북에서 사진 하나를 뺀다.
    @Transactional
    fun removePhoto(id: UUID, photoId: UUID, userId: UUID) {
        val photoBook = findPhotoBook(id, userId)

        if (!photoBookItemRepository.deleteByPhotoBookIdAndPhotoIdAndUserId(id, photoId, userId)) {
            throw NoSuchElementException("포토북에서 사진을 찾을 수 없습니다.")
        }
        touch(photoBook)
    }

    // 사진 순서를 통째로 바꾼다. 맨 앞(0번)이 표지가 된다.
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
            // 일부만 보내거나 중복·다른 사진 ID를 섞으면 순서가 꼬이므로, 포토북의 사진 전체를 정확히 보냈는지 확인한다.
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

    // 내 포토북을 찾는다. 다른 사람의 포토북이면 없는 것과 똑같이 처리한다.
    private fun findPhotoBook(id: UUID, userId: UUID): PhotoBook =
        photoBookRepository.findByIdAndUserId(id, userId)
            ?: throw NoSuchElementException("포토북을 찾을 수 없습니다.")

    // 사진을 넣거나 뺐을 때 포토북의 수정 시각을 갱신한다.
    private fun touch(photoBook: PhotoBook) {
        photoBook.updatedAt = OffsetDateTime.now()
        photoBookRepository.save(photoBook)
    }

    // 목록용 응답(사진 수, 표지 포함)
    private fun toResponse(photoBook: PhotoBook): PhotoBookResponse =
        PhotoBookResponse.from(
            photoBook,
            photoBookItemRepository.findAllByPhotoBookIdAndUserId(photoBook.id, photoBook.userId)
        )

    // 상세용 응답(사진 목록 포함)
    private fun toDetail(photoBook: PhotoBook): PhotoBookDetailResponse =
        PhotoBookDetailResponse.from(
            photoBook,
            photoBookItemRepository.findAllByPhotoBookIdAndUserId(photoBook.id, photoBook.userId)
        )
}
