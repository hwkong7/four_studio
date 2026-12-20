package kr.ac.kumoh.s20230625.four_studio.service

import kr.ac.kumoh.s20230625.four_studio.dto.CreatePhotoRequest
import kr.ac.kumoh.s20230625.four_studio.dto.PhotoResponse
import kr.ac.kumoh.s20230625.four_studio.repository.PhotoRepository
import org.slf4j.LoggerFactory
import org.springframework.context.annotation.Profile
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.PlatformTransactionManager
import org.springframework.transaction.TransactionDefinition
import org.springframework.transaction.support.TransactionSynchronization
import org.springframework.transaction.support.TransactionSynchronizationManager
import org.springframework.transaction.support.TransactionTemplate
import org.springframework.web.multipart.MultipartFile
import org.springframework.web.server.ResponseStatusException
import java.io.IOException
import java.util.UUID
import javax.imageio.ImageIO
import javax.imageio.stream.MemoryCacheImageInputStream

@Service
@Profile("supabase")
class PhotoFileService(
    private val storage: PhotoStorage,
    private val photos: PhotoRepository,
    private val photoService: PhotoService,
    transactionManager: PlatformTransactionManager
) {
    private val logger = LoggerFactory.getLogger(javaClass)
    private val transaction = TransactionTemplate(transactionManager).apply {
        propagationBehavior = TransactionDefinition.PROPAGATION_REQUIRES_NEW
    }

    fun upload(userId: UUID, frameId: UUID, file: MultipartFile): PhotoResponse {
        photoService.requireFrameAccess(userId, frameId)
        val format = validateImage(file)
        val id = UUID.randomUUID()
        val path = "$userId/$id.${format.extension}"

        try {
            storage.upload(path, file, format.contentType)
        } catch (e: PhotoStorageException) {
            // 타임아웃 이후에도 업로드가 완료될 수 있으므로 정리 대상으로 남긴다.
            if (e.outcomeUnknown) logger.warn("업로드 상태 확인 필요 photoId={} path={}", id, path)
            throw e
        }

        var completion: Int? = null
        try {
            return checkNotNull(transaction.execute { status ->
                TransactionSynchronizationManager.registerSynchronization(object : TransactionSynchronization {
                    override fun afterCompletion(status: Int) {
                        completion = status
                    }
                })
                val response = photoService.create(userId, CreatePhotoRequest(frameId), id, path)
                // 제약 조건 위반을 트랜잭션 안에서 확인해 롤백 상태를 알 수 있게 한다.
                status.flush()
                response
            })
        } catch (e: RuntimeException) {
            // DB 커밋 결과를 모를 때 파일을 삭제하면 정상 사진이 손상될 수 있다.
            if (completion == TransactionSynchronization.STATUS_ROLLED_BACK) {
                removeFile(id, path)
            } else {
                logger.warn("DB 저장 상태 확인 필요 photoId={} path={} status={}", id, path, completion)
            }
            throw e
        }
    }

    fun downloadUrl(id: UUID, userId: UUID): String =
        storage.signedUrl(findOwnedPath(id, userId), 60)

    fun delete(id: UUID, userId: UUID) {
        val path = checkNotNull(transaction.execute {
            val ownedPath = findOwnedPath(id, userId)
            photoService.delete(id, userId)
            ownedPath
        })
        removeFile(id, path)
    }

    private fun findOwnedPath(id: UUID, userId: UUID): String =
        photos.findByIdAndUserId(id, userId)?.storagePath
            ?: throw NoSuchElementException("사진을 찾을 수 없습니다.")

    private fun removeFile(id: UUID, path: String) {
        repeat(2) {
            try {
                storage.delete(path)
                return
            } catch (_: PhotoStorageException) {
                // 이미 삭제된 경로도 같은 요청으로 재시도할 수 있다.
            }
        }
        logger.warn("Storage 파일 삭제 재처리 필요 photoId={} path={}", id, path)
    }

    private fun validateImage(file: MultipartFile): ImageFormat {
        if (file.size > 10L * 1024 * 1024) {
            throw ResponseStatusException(HttpStatus.CONTENT_TOO_LARGE, "사진은 최대 10MB까지 업로드할 수 있습니다.")
        }
        require(!file.isEmpty) { "사진 파일이 비어 있습니다." }

        try {
            file.inputStream.use { input ->
                MemoryCacheImageInputStream(input).use { image ->
                    val reader = ImageIO.getImageReaders(image).asSequence().firstOrNull()
                        ?: throw IllegalArgumentException("PNG 또는 JPEG 이미지를 업로드해 주세요.")
                    try {
                        val format = when (reader.formatName.lowercase()) {
                            "png" -> ImageFormat("png", "image/png")
                            "jpeg" -> ImageFormat("jpg", "image/jpeg")
                            else -> throw IllegalArgumentException("PNG 또는 JPEG 이미지를 업로드해 주세요.")
                        }
                        reader.setInput(image, true, true)
                        require(reader.getWidth(0).toLong() * reader.getHeight(0) <= 12_000_000) {
                            "이미지는 1,200만 픽셀 이하여야 합니다."
                        }
                        reader.read(0).flush()
                        return format
                    } finally {
                        reader.dispose()
                    }
                }
            }
        } catch (_: IOException) {
            throw IllegalArgumentException("이미지 파일을 읽을 수 없습니다.")
        }
    }

    private data class ImageFormat(val extension: String, val contentType: String)
}
