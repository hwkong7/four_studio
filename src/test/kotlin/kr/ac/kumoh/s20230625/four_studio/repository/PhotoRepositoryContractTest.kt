package kr.ac.kumoh.s20230625.four_studio.repository

import kr.ac.kumoh.s20230625.four_studio.domain.Photo
import kr.ac.kumoh.s20230625.four_studio.domain.PhotoBook
import kr.ac.kumoh.s20230625.four_studio.domain.PhotoBookItem
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.test.context.ActiveProfiles
import java.util.UUID
import kotlin.test.*

abstract class PhotoRepositoryContractTest {
    @Autowired lateinit var photos: PhotoRepository
    @Autowired lateinit var books: PhotoBookRepository
    @Autowired lateinit var items: PhotoBookItemRepository

    @Test
    fun `소유자만 사진과 포토북 항목을 조회하고 삭제한다`() {
        val owner = UUID.randomUUID()
        val other = UUID.randomUUID()
        val photo = photos.save(Photo(userId = owner, frameId = UUID.randomUUID(), storagePath = "$owner/1.png"))
        val book = books.save(PhotoBook(userId = owner, name = "겨울 사진"))
        val item = items.save(PhotoBookItem(photoBookId = book.id, photoId = photo.id, userId = owner))

        assertEquals(listOf(photo.id), photos.findAllByUserId(owner).map { it.id })
        assertNull(photos.findByIdAndUserId(photo.id, other))
        assertFalse(photos.deleteByIdAndUserId(photo.id, other))
        assertTrue(books.findAllByUserId(other).isEmpty())
        assertFalse(books.deleteByIdAndUserId(book.id, other))
        assertTrue(items.findAllByPhotoBookIdAndUserId(book.id, other).isEmpty())
        assertFalse(items.deleteByPhotoBookIdAndPhotoIdAndUserId(book.id, photo.id, other))
        assertEquals(item.id, items.findByPhotoBookIdAndPhotoIdAndUserId(book.id, photo.id, owner)?.id)

        val otherBook = books.save(PhotoBook(userId = other, name = "다른 포토북"))
        assertFailsWith<NoSuchElementException> {
            items.save(PhotoBookItem(photoBookId = otherBook.id, photoId = photo.id, userId = other))
        }

        assertTrue(items.deleteByPhotoBookIdAndPhotoIdAndUserId(book.id, photo.id, owner))
        assertNotNull(photos.findByIdAndUserId(photo.id, owner))
        assertTrue(books.deleteByIdAndUserId(book.id, owner))
        assertTrue(photos.deleteByIdAndUserId(photo.id, owner))
    }
}

@SpringBootTest
@ActiveProfiles("h2")
class JpaPhotoRepositoryTest : PhotoRepositoryContractTest()

@SpringBootTest
@ActiveProfiles("memory")
class MemoryPhotoRepositoryTest : PhotoRepositoryContractTest()
