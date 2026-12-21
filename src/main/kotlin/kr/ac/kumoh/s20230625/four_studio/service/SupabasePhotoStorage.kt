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

// Supabase Storage REST API로 사진 파일을 다룬다.
// 버킷은 비공개이며, 서버만 가진 비밀 키로 접근한다. 브라우저는 서명된 주소로만 사진을 볼 수 있다.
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
            // 새 형식 비밀 키(sb_secret_)는 apikey 헤더만, 예전 service_role 키는 Bearer 헤더도 함께 보낸다.
            if (!key.startsWith("sb_secret_")) headers.setBearerAuth(key)
        }
        .build()

    // x-upsert: false → 같은 경로에 파일이 이미 있으면 덮어쓰지 않고 실패한다.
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

    // 서명된 주소를 만든다. 응답 경로가 예상한 형식이 아니면 오류로 처리한다.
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

    // 경로를 지정해 파일을 지운다.
    override fun delete(path: String) = request {
        client.method(HttpMethod.DELETE)
            .uri { it.pathSegment("object", bucket).build() }
            .contentType(MediaType.APPLICATION_JSON)
            .body(mapOf("prefixes" to listOf(path)))
            .retrieve().toBodilessEntity()
        Unit
    }

    // 5xx나 연결 오류는 실제로 처리됐는지 알 수 없으므로 outcomeUnknown=true로 표시한다.
    private fun <T> request(action: () -> T): T = try {
        action()
    } catch (e: RestClientResponseException) {
        throw PhotoStorageException(outcomeUnknown = e.statusCode.is5xxServerError)
    } catch (_: RestClientException) {
        throw PhotoStorageException(outcomeUnknown = true)
    }

    // 서명 주소 응답
    data class SignedUrlResponse(val signedURL: String)
}

// 저장소 오류. 사용자에게는 502로 알린다.
@ResponseStatus(HttpStatus.BAD_GATEWAY)
class PhotoStorageException(val outcomeUnknown: Boolean = false) :
    RuntimeException("사진 저장소 요청을 처리할 수 없습니다.")
