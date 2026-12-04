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

@Service
@Transactional(readOnly = true)
class CollectionService(
    private val collectionRepository: CollectionRepository,
    private val frameRepository: FrameRepository
) {
    fun findAll(): List<CollectionResponse> =
        collectionRepository.findAll()
            .map { CollectionResponse.from(it) }

    fun findById(id: UUID): CollectionResponse {
        val collection = collectionRepository.findById(id)
            ?: throw NoSuchElementException("컬렉션을 찾을 수 없습니다.")

        return CollectionResponse.from(collection)
    }

    @Transactional
    fun create(request: CreateCollectionRequest): CollectionResponse {
        validatePeriod(request.availableFrom, request.availableUntil)

        val collection = collectionRepository.save(request.toEntity())

        return CollectionResponse.from(collection)
    }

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