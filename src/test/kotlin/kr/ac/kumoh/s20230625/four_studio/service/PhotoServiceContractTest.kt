package kr.ac.kumoh.s20230625.four_studio.service

import kr.ac.kumoh.s20230625.four_studio.dto.AddPhotoBookItemRequest
import kr.ac.kumoh.s20230625.four_studio.dto.CreatePhotoBookRequest
import kr.ac.kumoh.s20230625.four_studio.dto.CreatePhotoRequest
import kr.ac.kumoh.s20230625.four_studio.dto.UpdatePhotoBookOrderRequest
import kr.ac.kumoh.s20230625.four_studio.dto.UpdatePhotoBookRequest
import kr.ac.kumoh.s20230625.four_studio.repository.FrameRepository
import kr.ac.kumoh.s20230625.four_studio.repository.PhotoRepository
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.test.context.ActiveProfiles
import java.util.UUID
import kotlin.test.*

abstract class PhotoServiceContractTest {
    @Autowired lateinit var photoService: PhotoService
    @Autowired lateinit var photoBookService: PhotoBookService
    @Autowired lateinit var frames: FrameRepository
    @Autowired lateinit var photos: PhotoRepository

    private val owner = UUID.randomUUID()
    private val other = UUID.randomUUID()

    private fun createPhoto(userId: UUID = owner) =
        photoService.create(userId, CreatePhotoRequest(frames.findAll().first().id)).id

    private fun createBook(userId: UUID = owner) =
        photoBookService.create(userId, CreatePhotoBookRequest("겨울 사진", "설명")).id

    private fun add(bookId: UUID, photoId: UUID) =
        photoBookService.addPhoto(bookId, owner, AddPhotoBookItemRequest(photoId))

    private fun photoIds(bookId: UUID) =
        photoBookService.findById(bookId, owner).items.map { it.photoId }

    @Test
    fun `사진을 등록하면 사용자별 경로로 저장하고 본인만 조회한다`() {
        val id = createPhoto()

        assertTrue(photos.findByIdAndUserId(id, owner)!!.storagePath.startsWith("$owner/$id"))
        assertEquals(id, photoService.findById(id, owner).id)
        assertEquals(listOf(id), photoService.findAll(owner).map { it.id })
        assertTrue(photoService.findAll(other).isEmpty())
        assertFailsWith<NoSuchElementException> { photoService.findById(id, other) }
    }

    @Test
    fun `존재하지 않는 프레임으로는 사진을 등록할 수 없다`() {
        assertFailsWith<NoSuchElementException> {
            photoService.create(owner, CreatePhotoRequest(UUID.randomUUID()))
        }
        assertTrue(photoService.findAll(owner).isEmpty())
    }

    @Test
    fun `사진을 삭제하면 모든 포토북에서 빠지고 포토북은 남는다`() {
        val photo = createPhoto()
        val kept = createPhoto()
        val first = createBook()
        val second = createBook()
        add(first, photo)
        add(first, kept)
        add(second, photo)

        assertFailsWith<NoSuchElementException> { photoService.delete(photo, other) }
        assertEquals(listOf(photo, kept), photoIds(first))

        photoService.delete(photo, owner)

        assertFailsWith<NoSuchElementException> { photoService.findById(photo, owner) }
        assertEquals(listOf(kept), photoIds(first))
        assertTrue(photoIds(second).isEmpty())
    }

    @Test
    fun `포토북을 수정하고 삭제해도 사진은 남는다`() {
        val photo = createPhoto()
        val book = createBook()
        add(book, photo)

        photoBookService.update(book, owner, UpdatePhotoBookRequest("여름 사진"))
        val updated = photoBookService.findById(book, owner).book
        assertEquals("여름 사진", updated.name)
        assertNull(updated.description)

        photoBookService.delete(book, owner)
        assertTrue(photoBookService.findAll(owner).isEmpty())
        assertFailsWith<NoSuchElementException> { photoBookService.findById(book, owner) }
        assertEquals(photo, photoService.findById(photo, owner).id)
    }

    @Test
    fun `다른 사용자의 포토북과 사진은 사용할 수 없다`() {
        val photo = createPhoto()
        val othersPhoto = createPhoto(other)
        val book = createBook()
        add(book, photo)

        assertTrue(photoBookService.findAll(other).isEmpty())
        val attempts = listOf<() -> Unit>(
            { photoBookService.findById(book, other) },
            { photoBookService.update(book, other, UpdatePhotoBookRequest("변경")) },
            { photoBookService.delete(book, other) },
            { photoBookService.addPhoto(book, other, AddPhotoBookItemRequest(othersPhoto)) },
            { photoBookService.removePhoto(book, photo, other) },
            { photoBookService.updateOrder(book, other, UpdatePhotoBookOrderRequest(listOf(photo))) },
            { add(book, othersPhoto) }
        )
        attempts.forEach { assertFailsWith<NoSuchElementException> { it() } }

        assertEquals("겨울 사진", photoBookService.findById(book, owner).book.name)
        assertEquals(listOf(photo), photoIds(book))
    }

    @Test
    fun `사진은 맨 뒤에 추가되고 중복 추가는 거부한다`() {
        val (a, b, c) = List(3) { createPhoto() }
        val book = createBook()
        add(book, a)
        add(book, b)
        photoBookService.removePhoto(book, a, owner)
        val detail = add(book, c)

        assertEquals(listOf(b, c), detail.items.map { it.photoId })
        assertFailsWith<IllegalStateException> { add(book, b) }
        assertFailsWith<NoSuchElementException> { photoBookService.removePhoto(book, a, owner) }
        assertEquals(listOf(b, c), photoIds(book))
    }

    @Test
    fun `전체 사진 목록으로만 순서를 변경한다`() {
        val (a, b, c) = List(3) { createPhoto() }
        val book = createBook()
        listOf(a, b, c).forEach { add(book, it) }

        val detail = photoBookService.updateOrder(book, owner, UpdatePhotoBookOrderRequest(listOf(c, a, b)))
        assertEquals(listOf(c, a, b), detail.items.map { it.photoId })

        listOf(listOf(a, b), listOf(a, b, b), listOf(a, b, c, c), listOf(a, b, UUID.randomUUID())).forEach {
            assertFailsWith<IllegalArgumentException> {
                photoBookService.updateOrder(book, owner, UpdatePhotoBookOrderRequest(it))
            }
        }
        assertEquals(listOf(c, a, b), photoIds(book))
    }
}

@SpringBootTest
@ActiveProfiles("h2")
class JpaPhotoServiceTest : PhotoServiceContractTest()

@SpringBootTest
@ActiveProfiles("memory")
class MemoryPhotoServiceTest : PhotoServiceContractTest()
