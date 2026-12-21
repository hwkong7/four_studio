package kr.ac.kumoh.s20230625.four_studio.service

import kr.ac.kumoh.s20230625.four_studio.dto.CollectionResponse
import kr.ac.kumoh.s20230625.four_studio.dto.CreateCollectionRequest
import kr.ac.kumoh.s20230625.four_studio.dto.UpdateCollectionRequest
import kr.ac.kumoh.s20230625.four_studio.repository.CollectionRepository
import kr.ac.kumoh.s20230625.four_studio.repository.FrameRepository
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.OffsetDateTime
import java.util.*

// 프레임 컬렉션 조회와 관리. 컬렉션은 모든 사용자가 함께 보는 공용 데이터라 소유자가 없다.
@Service
@Transactional(readOnly = true)
class CollectionService(
    private val collectionRepository: CollectionRepository,
    private val frameRepository: FrameRepository
) {
    // 전체 컬렉션 목록
    fun findAll(): List<CollectionResponse> =
        collectionRepository.findAll()
            .map { CollectionResponse.from(it) }

    // 컬렉션 하나. 없으면 NoSuchElementException → 404
    fun findById(id: UUID): CollectionResponse {
        val collection = collectionRepository.findById(id)
            ?: throw NoSuchElementException("컬렉션을 찾을 수 없습니다.")

        return CollectionResponse.from(collection)
    }

    // 판매 기간이 올바른지 확인한 뒤 새 컬렉션을 저장한다.
    @Transactional
    fun create(request: CreateCollectionRequest): CollectionResponse {
        validatePeriod(request.availableFrom, request.availableUntil)

        val collection = collectionRepository.save(request.toEntity())

        return CollectionResponse.from(collection)
    }

    // 컬렉션 정보를 모두 새 값으로 바꾸고 수정 시각을 갱신한다.
    @Transactional
    fun update(
        id: UUID,
        request: UpdateCollectionRequest
    ): CollectionResponse {
        val collection = collectionRepository.findById(id)
            ?: throw NoSuchElementException("컬렉션을 찾을 수 없습니다.")

        validatePeriod(request.availableFrom, request.availableUntil)

        collection.name = request.name
        collection.description = request.description
        collection.price = request.price
        collection.thumbnailUrl = request.thumbnailUrl
        collection.isActive = request.isActive
        collection.availableFrom = request.availableFrom
        collection.availableUntil = request.availableUntil
        collection.updatedAt = OffsetDateTime.now()

        return CollectionResponse.from(
            collectionRepository.save(collection)
        )
    }

    // 컬렉션을 지운다. 프레임이 남아 있으면 프레임이 갈 곳이 없어지므로 지울 수 없게 막는다(409).
    @Transactional
    fun delete(id: UUID) {
        if (collectionRepository.findById(id) == null) {
            throw NoSuchElementException("컬렉션을 찾을 수 없습니다.")
        }

        if (frameRepository.findAllByCollectionId(id).isNotEmpty()) {
            throw IllegalStateException(
                "프레임이 남아 있는 컬렉션은 삭제할 수 없습니다."
            )
        }

        collectionRepository.deleteById(id)
    }

    // 판매 시작일이 종료일보다 늦으면 잘못된 요청으로 본다.
    private fun validatePeriod(
        from: OffsetDateTime?,
        until: OffsetDateTime?
    ) {
        if (from != null && until != null && from.isAfter(until)) {
            throw IllegalArgumentException(
                "판매 종료일은 시작일보다 빠를 수 없습니다."
            )
        }
    }
}