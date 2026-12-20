package kr.ac.kumoh.s20230625.four_studio.controller

import kr.ac.kumoh.s20230625.four_studio.domain.Photo
import kr.ac.kumoh.s20230625.four_studio.exception.GlobalExceptionHandler
import kr.ac.kumoh.s20230625.four_studio.repository.MemoryFrameRepository
import kr.ac.kumoh.s20230625.four_studio.repository.MemoryPhotoBookItemRepository
import kr.ac.kumoh.s20230625.four_studio.repository.MemoryPhotoBookRepository
import kr.ac.kumoh.s20230625.four_studio.repository.MemoryPhotoRepository
import kr.ac.kumoh.s20230625.four_studio.service.PhotoBookService
import kr.ac.kumoh.s20230625.four_studio.service.PhotoService
import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.Test
import org.springframework.http.MediaType
import org.springframework.security.core.context.SecurityContextHolder
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken
import org.springframework.security.web.method.annotation.AuthenticationPrincipalArgumentResolver
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.*
import org.springframework.test.web.servlet.setup.MockMvcBuilders
import java.util.UUID

class PhotoControllersTest {
    private val photos = MemoryPhotoRepository()
    private val books = MemoryPhotoBookRepository()
    private val items = MemoryPhotoBookItemRepository(photos, books)
    private val mvc = MockMvcBuilders.standaloneSetup(
        PhotoController(PhotoService(photos, items, MemoryFrameRepository())),
        PhotoBookController(PhotoBookService(books, items, photos))
    )
        .setControllerAdvice(GlobalExceptionHandler())
        .setCustomArgumentResolvers(AuthenticationPrincipalArgumentResolver())
        .build()

    @AfterEach
    fun clearAuthentication() = SecurityContextHolder.clearContext()

    @Test
    fun `사진 조회는 JWT 소유자만 허용한다`() {
        val owner = UUID.randomUUID()
        val photo = photos.save(Photo(userId = owner, frameId = UUID.randomUUID(), storagePath = "photo.png"))

        mvc.perform(get("/api/v1/photos")).andExpect(status().isUnauthorized)
        authenticate("1-1-1-1-1")
        mvc.perform(get("/api/v1/photos")).andExpect(status().isUnauthorized)
        authenticate(UUID.randomUUID().toString())
        mvc.perform(get("/api/v1/photos/{id}", photo.id)).andExpect(status().isNotFound)
        mvc.perform(delete("/api/v1/photos/{id}", photo.id)).andExpect(status().isNotFound)
        mvc.perform(get("/api/v1/photos")).andExpect(jsonPath("$").isEmpty())
        authenticate(owner.toString())
        mvc.perform(get("/api/v1/photos"))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$[0].id").value(photo.id.toString()))
        mvc.perform(get("/api/v1/photos/{id}", photo.id))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.id").value(photo.id.toString()))
        mvc.perform(post("/api/v1/photos")).andExpect(status().isMethodNotAllowed)
        mvc.perform(delete("/api/v1/photos/{id}", photo.id)).andExpect(status().isNoContent)
        mvc.perform(get("/api/v1/photos/{id}", photo.id)).andExpect(status().isNotFound)
    }

    @Test
    fun `포토북 이름과 사진 순서를 수정하고 항목과 포토북을 삭제한다`() {
        val owner = UUID.randomUUID()
        authenticate(owner.toString())
        val first = savePhoto(owner)
        val second = savePhoto(owner)
        val book = createBook(owner)

        mvc.perform(get("/api/v1/photo-books"))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$[0].id").value(book.toString()))
            .andExpect(jsonPath("$[0].photoCount").value(0))
            .andExpect(jsonPath("$[0].coverPhotoId").isEmpty())
        mvc.perform(put("/api/v1/photo-books/{id}", book)
            .contentType(MediaType.APPLICATION_JSON).content("""{"name":"여행","description":"기록"}"""))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.name").value("여행"))
        mvc.perform(addPhoto(book, first)).andExpect(status().isCreated)
        mvc.perform(addPhoto(book, second)).andExpect(status().isCreated)
        mvc.perform(put("/api/v1/photo-books/{id}/photos/order", book)
            .contentType(MediaType.APPLICATION_JSON).content("""{"photoIds":["$second","$first"]}"""))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.items[0].photoId").value(second.toString()))
            .andExpect(jsonPath("$.items[1].displayOrder").value(1))
        mvc.perform(get("/api/v1/photo-books/{id}", book))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.book.description").value("기록"))
            .andExpect(jsonPath("$.book.photoCount").value(2))
            .andExpect(jsonPath("$.book.coverPhotoId").value(second.toString()))
            .andExpect(jsonPath("$.items[0].photoId").value(second.toString()))
        mvc.perform(delete("/api/v1/photo-books/{id}/photos/{photoId}", book, second))
            .andExpect(status().isNoContent)
        mvc.perform(get("/api/v1/photo-books/{id}", book))
            .andExpect(jsonPath("$.items.length()").value(1))
        mvc.perform(delete("/api/v1/photo-books/{id}", book)).andExpect(status().isNoContent)
        mvc.perform(get("/api/v1/photo-books/{id}", book)).andExpect(status().isNotFound)
        mvc.perform(get("/api/v1/photos/{id}", second)).andExpect(status().isOk)
    }

    @Test
    fun `포토북 API가 중복 등록과 잘못된 순서를 거부한다`() {
        val owner = UUID.randomUUID()
        authenticate(owner.toString())
        val photo = savePhoto(owner)
        val book = createBook(owner)

        mvc.perform(addPhoto(book, photo)).andExpect(status().isCreated)
        mvc.perform(addPhoto(book, photo)).andExpect(status().isConflict)
        mvc.perform(put("/api/v1/photo-books/{id}/photos/order", book)
            .contentType(MediaType.APPLICATION_JSON).content("""{"photoIds":[]}"""))
            .andExpect(status().isBadRequest)
        mvc.perform(get("/api/v1/photos/{id}", "invalid-uuid")).andExpect(status().isBadRequest)
    }

    @Test
    fun `다른 회원의 포토북을 조회 수정하거나 사진을 연결할 수 없다`() {
        val owner = UUID.randomUUID()
        authenticate(owner.toString())
        val ownerBook = createBook(owner)
        val ownerPhoto = savePhoto(owner)
        mvc.perform(addPhoto(ownerBook, ownerPhoto)).andExpect(status().isCreated)

        val other = UUID.randomUUID()
        authenticate(other.toString())
        val otherBook = createBook(other)
        mvc.perform(get("/api/v1/photo-books")).andExpect(jsonPath("$[0].id").value(otherBook.toString()))
            .andExpect(jsonPath("$.length()").value(1))
        mvc.perform(get("/api/v1/photo-books/{id}", ownerBook)).andExpect(status().isNotFound)
        mvc.perform(put("/api/v1/photo-books/{id}", ownerBook)
            .contentType(MediaType.APPLICATION_JSON).content("""{"name":"다른 회원 수정"}"""))
            .andExpect(status().isNotFound)
        mvc.perform(delete("/api/v1/photo-books/{id}/photos/{photoId}", ownerBook, ownerPhoto))
            .andExpect(status().isNotFound)
        mvc.perform(addPhoto(otherBook, ownerPhoto)).andExpect(status().isNotFound)
    }

    private fun savePhoto(owner: UUID): UUID =
        photos.save(Photo(userId = owner, frameId = UUID.randomUUID(), storagePath = "${UUID.randomUUID()}.png")).id

    private fun createBook(owner: UUID): UUID {
        mvc.perform(post("/api/v1/photo-books").contentType(MediaType.APPLICATION_JSON).content("""{"name":"테스트 포토북"}"""))
            .andExpect(status().isCreated)
        return books.findAllByUserId(owner).single().id
    }

    private fun addPhoto(book: UUID, photo: UUID) =
        post("/api/v1/photo-books/{id}/photos", book)
            .contentType(MediaType.APPLICATION_JSON).content("""{"photoId":"$photo"}""")

    @Test
    fun `포토북 요청을 검증하고 JWT 사용자에게 저장한다`() {
        val owner = UUID.randomUUID()
        authenticate(owner.toString())
        mvc.perform(post("/api/v1/photo-books").contentType(MediaType.APPLICATION_JSON).content("""{"name":" "}"""))
            .andExpect(status().isBadRequest)
        mvc.perform(post("/api/v1/photo-books").contentType(MediaType.APPLICATION_JSON).content("""{"name":"겨울"}"""))
            .andExpect(status().isCreated)
        val book = books.findAllByUserId(owner).single()
        mvc.perform(put("/api/v1/photo-books/{id}/photos/order", book.id)
            .contentType(MediaType.APPLICATION_JSON).content("""{"photoIds":[]}"""))
            .andExpect(status().isOk)
        authenticate(UUID.randomUUID().toString())
        mvc.perform(delete("/api/v1/photo-books/{id}", book.id)).andExpect(status().isNotFound)
    }

    private fun authenticate(subject: String) {
        val jwt = Jwt.withTokenValue("test-token").header("alg", "ES256").subject(subject).build()
        SecurityContextHolder.getContext().authentication = JwtAuthenticationToken(jwt)
    }
}
