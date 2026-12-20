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
        authenticate(owner.toString())
        mvc.perform(get("/api/v1/photos/{id}", photo.id))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.id").value(photo.id.toString()))
        mvc.perform(post("/api/v1/photos")).andExpect(status().isMethodNotAllowed)
        mvc.perform(delete("/api/v1/photos/{id}", photo.id)).andExpect(status().isNoContent)
    }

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
