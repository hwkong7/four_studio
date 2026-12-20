package kr.ac.kumoh.s20230625.four_studio.service

import org.springframework.beans.factory.annotation.Value
import org.springframework.context.annotation.Profile
import org.springframework.core.io.InputStreamResource
import org.springframework.http.MediaType
import org.springframework.http.HttpMethod
import org.springframework.http.HttpStatus
import org.springframework.http.client.JdkClientHttpRequestFactory
import org.springframework.stereotype.Component
import org.springframework.web.client.RestClient
import org.springframework.web.client.RestClientException
import org.springframework.web.client.RestClientResponseException
import org.springframework.web.multipart.MultipartFile
import org.springframework.web.bind.annotation.ResponseStatus
import java.net.http.HttpClient
import java.time.Duration

@Component
@Profile("supabase")
class SupabasePhotoStorage(
    @Value("\${four-studio.storage.url}") url: String,
    @Value("\${four-studio.storage.bucket}") private val bucket: String,
    @Value("\${four-studio.storage.key}") key: String
) : PhotoStorage {
    private val baseUrl = url.trimEnd('/') + "/storage/v1"
    private val client = RestClient.builder()
        .baseUrl(baseUrl)
        .requestFactory(JdkClientHttpRequestFactory(
            HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build()
        ).apply { setReadTimeout(Duration.ofSeconds(20)) })
        .defaultHeaders { headers ->
            headers.set("apikey", key)
            if (!key.startsWith("sb_secret_")) headers.setBearerAuth(key)
        }
        .build()

    override fun upload(path: String, file: MultipartFile, contentType: String) = request {
        file.inputStream.use { input ->
            client.post().uri { it.pathSegment("object", bucket).pathSegment(*path.split('/').toTypedArray()).build() }
                .header("x-upsert", "false")
                .contentType(MediaType.parseMediaType(contentType))
                .contentLength(file.size)
                .body(InputStreamResource(input))
                .retrieve().toBodilessEntity()
        }
        Unit
    }

    override fun signedUrl(path: String, expiresIn: Int): String = request {
        val result = client.post()
            .uri { it.pathSegment("object", "sign", bucket).pathSegment(*path.split('/').toTypedArray()).build() }
            .contentType(MediaType.APPLICATION_JSON)
            .body(mapOf("expiresIn" to expiresIn))
            .retrieve().body(SignedUrlResponse::class.java)
        val signedPath = result?.signedURL?.takeIf { it.startsWith("/object/sign/") }
            ?: throw PhotoStorageException()
        baseUrl + signedPath
    }

    override fun delete(path: String) = request {
        client.method(HttpMethod.DELETE)
            .uri { it.pathSegment("object", bucket).build() }
            .contentType(MediaType.APPLICATION_JSON)
            .body(mapOf("prefixes" to listOf(path)))
            .retrieve().toBodilessEntity()
        Unit
    }

    private fun <T> request(action: () -> T): T = try {
        action()
    } catch (e: RestClientResponseException) {
        throw PhotoStorageException(outcomeUnknown = e.statusCode.is5xxServerError)
    } catch (_: RestClientException) {
        throw PhotoStorageException(outcomeUnknown = true)
    }

    data class SignedUrlResponse(val signedURL: String)
}

@ResponseStatus(HttpStatus.BAD_GATEWAY)
class PhotoStorageException(val outcomeUnknown: Boolean = false) :
    RuntimeException("사진 저장소 요청을 처리할 수 없습니다.")
