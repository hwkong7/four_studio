package kr.ac.kumoh.s20230625.four_studio.repository

import kr.ac.kumoh.s20230625.four_studio.domain.PhotoBookItem
import java.util.UUID

interface PhotoBookItemRepository {
    fun save(item: PhotoBookItem): PhotoBookItem
    fun findByPhotoBookIdAndPhotoIdAndUserId(photoBookId: UUID, photoId: UUID, userId: UUID): PhotoBookItem?
    fun findAllByPhotoBookIdAndUserId(photoBookId: UUID, userId: UUID): List<PhotoBookItem>
    fun deleteByPhotoBookIdAndPhotoIdAndUserId(photoBookId: UUID, photoId: UUID, userId: UUID): Boolean
    fun deleteAllByPhotoIdAndUserId(photoId: UUID, userId: UUID): Int
    fun deleteAllByPhotoBookIdAndUserId(photoBookId: UUID, userId: UUID): Int
}
