package kr.ac.kumoh.s20230625.four_studio.service

import kr.ac.kumoh.s20230625.four_studio.domain.Photo
import kr.ac.kumoh.s20230625.four_studio.controller.PhotoFileController
import kr.ac.kumoh.s20230625.four_studio.exception.GlobalExceptionHandler
import kr.ac.kumoh.s20230625.four_studio.repository.FrameRepository
import kr.ac.kumoh.s20230625.four_studio.repository.PhotoBookItemRepository
import kr.ac.kumoh.s20230625.four_studio.repository.PhotoRepository
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.mock.web.MockMultipartFile
import org.springframework.mock.web.MockPart
import org.springframework.security.core.context.SecurityContextHolder
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken
import org.springframework.security.web.method.annotation.AuthenticationPrincipalArgumentResolver
import org.springframework.test.context.ActiveProfiles
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.header
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status
import org.springframework.test.web.servlet.setup.MockMvcBuilders
import org.springframework.transaction.PlatformTransactionManager
import org.springframework.transaction.support.TransactionSynchronization
import org.springframework.transaction.support.TransactionSynchronizationManager
import org.springframework.web.multipart.MultipartFile
import java.awt.image.BufferedImage
import java.io.ByteArrayOutputStream
import java.util.UUID
import javax.imageio.ImageIO
import kotlin.test.*

@SpringBootTest
@ActiveProfiles("h2")
class PhotoFileServiceTest {
    @Autowired lateinit var photos: PhotoRepository
    @Autowired lateinit var frames: FrameRepository
    @Autowired lateinit var items: PhotoBookItemRepository
    @Autowired lateinit var transactions: PlatformTransactionManager

    @Test
    fun `사진 업로드 POST가 JWT 사용자의 사진을 저장하고 위치를 반환한다`() {
        val owner = UUID.randomUUID()
        val jwt = Jwt.withTokenValue("test-token").header("alg", "ES256").subject(owner.toString()).build()
        val mvc = MockMvcBuilders.standaloneSetup(PhotoFileController(service(FakeStorage())))
            .setCustomArgumentResolvers(AuthenticationPrincipalArgumentResolver())
            .build()

        SecurityContextHolder.getContext().authentication = JwtAuthenticationToken(jwt)
        try {
            val result = mvc.perform(
                multipart("/api/v1/photos").file(png())
                    .part(MockPart("frameId", frames.findAll().first().id.toString().toByteArray()))
            )
                .andExpect(status().isCreated)
                .andExpect(header().exists("Location"))
                .andReturn()
            assertEquals("/api/v1/photos/${photos.findAllByUserId(owner).single().id}", result.response.getHeader("Location"))
        } finally {
            SecurityContextHolder.clearContext()
        }
    }

    @Test
    fun `서명 URL은 소유자에게만 발급하고 캐시를 금지한다`() {
        val service = service(FakeStorage())
        val owner = UUID.randomUUID()
        val photo = service.upload(owner, frames.findAll().first().id, png())
        val mvc = MockMvcBuilders.standaloneSetup(PhotoFileController(service))
            .setControllerAdvice(GlobalExceptionHandler())
            .setCustomArgumentResolvers(AuthenticationPrincipalArgumentResolver())
            .build()
        val request = get("/api/v1/photos/{id}/download-url", photo.id)
        try {
            mvc.perform(request).andExpect(status().isUnauthorized)
            val otherJwt = Jwt.withTokenValue("other-token").header("alg", "ES256")
                .subject(UUID.randomUUID().toString()).build()
            SecurityContextHolder.getContext().authentication = JwtAuthenticationToken(otherJwt)
            mvc.perform(request).andExpect(status().isNotFound)

            val ownerJwt = Jwt.withTokenValue("owner-token").header("alg", "ES256").subject(owner.toString()).build()
            SecurityContextHolder.getContext().authentication = JwtAuthenticationToken(ownerJwt)
            mvc.perform(request)
                .andExpect(status().isOk)
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.url").value("https://example.test/$owner/${photo.id}.png?expires=60"))
        } finally {
            SecurityContextHolder.clearContext()
            service.delete(photo.id, owner)
        }
    }

    @Test
    fun `PNG 파일을 등록하고 소유자만 다운로드 및 삭제한다`() {
        val storage = FakeStorage()
        val service = service(storage)
        val owner = UUID.randomUUID()
        val photo = service.upload(owner, frames.findAll().first().id, png())
        val path = "$owner/${photo.id}.png"

        assertEquals(path, photos.findByIdAndUserId(photo.id, owner)?.storagePath)
        assertEquals("image/png", storage.contentType)
        assertFailsWith<NoSuchElementException> { service.downloadUrl(photo.id, UUID.randomUUID()) }
        assertFailsWith<NoSuchElementException> { service.delete(photo.id, UUID.randomUUID()) }
        assertTrue(path in storage.objects)
        assertEquals("https://example.test/$path?expires=60", service.downloadUrl(photo.id, owner))

        storage.onDelete = { assertNull(photos.findByIdAndUserId(photo.id, owner)) }
        service.delete(photo.id, owner)
        assertFalse(path in storage.objects)
    }

    @Test
    fun `DB 커밋 직전에 실패하면 업로드한 파일을 보상 삭제한다`() {
        val storage = FakeStorage()
        val owner = UUID.randomUUID()
        val failingPhotos = object : PhotoRepository by photos {
            override fun save(photo: Photo): Photo {
                val saved = photos.save(photo)
                TransactionSynchronizationManager.registerSynchronization(object : TransactionSynchronization {
                    override fun beforeCommit(readOnly: Boolean) {
                        error("DB 커밋 직전 실패")
                    }
                })
                return saved
            }
        }

        assertFailsWith<IllegalStateException> {
            service(storage, failingPhotos).upload(owner, frames.findAll().first().id, png())
        }

        assertTrue(photos.findAllByUserId(owner).isEmpty())
        assertEquals(1, storage.deleteAttempts)
        assertTrue(storage.objects.isEmpty())
    }

    @Test
    fun `Storage 삭제 실패는 재시도하고 사진 행은 삭제된 상태로 유지한다`() {
        val storage = FakeStorage()
        val service = service(storage)
        val owner = UUID.randomUUID()
        val photo = service.upload(owner, frames.findAll().first().id, png())
        storage.failDeletes = true

        service.delete(photo.id, owner)

        assertNull(photos.findByIdAndUserId(photo.id, owner))
        assertEquals(2, storage.deleteAttempts)
        assertEquals(1, storage.objects.size)
    }

    @Test
    fun `업로드 실패와 이미지 위장은 사진 행을 만들지 않는다`() {
        val storage = FakeStorage()
        val service = service(storage)
        val owner = UUID.randomUUID()
        val frame = frames.findAll().first().id
        assertFailsWith<IllegalArgumentException> {
            service.upload(owner, frame, MockMultipartFile("file", "fake.png", "image/png", byteArrayOf(1)))
        }
        assertEquals(0, storage.uploadAttempts)
        storage.failUpload = true
        assertFailsWith<PhotoStorageException> { service.upload(owner, frame, png()) }
        assertTrue(photos.findAllByUserId(owner).isEmpty())
    }

    private fun service(storage: FakeStorage, repository: PhotoRepository = photos) =
        PhotoFileService(storage, repository, PhotoService(repository, items, frames), transactions)

    private fun png(): MockMultipartFile {
        val output = ByteArrayOutputStream()
        ImageIO.write(BufferedImage(4, 4, BufferedImage.TYPE_INT_RGB), "png", output)
        return MockMultipartFile("file", "photo.png", "image/png", output.toByteArray())
    }

    private class FakeStorage : PhotoStorage {
        val objects = mutableSetOf<String>()
        var uploadAttempts = 0
        var deleteAttempts = 0
        var failUpload = false
        var failDeletes = false
        var contentType: String? = null
        var onDelete: () -> Unit = {}

        override fun upload(path: String, file: MultipartFile, contentType: String) {
            uploadAttempts++
            if (failUpload) throw PhotoStorageException()
            this.contentType = contentType
            objects.add(path)
        }

        override fun signedUrl(path: String, expiresIn: Int) = "https://example.test/$path?expires=$expiresIn"

        override fun delete(path: String) {
            deleteAttempts++
            onDelete()
            if (failDeletes) throw PhotoStorageException()
            objects.remove(path)
        }
    }
}
