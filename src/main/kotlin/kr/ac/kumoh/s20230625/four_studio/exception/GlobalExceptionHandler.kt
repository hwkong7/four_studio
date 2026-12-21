package kr.ac.kumoh.s20230625.four_studio.exception

import kr.ac.kumoh.s20230625.four_studio.service.AuthException
import org.springframework.dao.DataIntegrityViolationException
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.http.converter.HttpMessageNotReadableException
import org.springframework.web.bind.MethodArgumentNotValidException
import org.springframework.web.bind.annotation.ExceptionHandler
import org.springframework.web.bind.annotation.RestControllerAdvice
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException
import java.time.OffsetDateTime

// 모든 오류 응답의 공통 형식. 프론트엔드는 message를 그대로 화면에 보여준다.
data class ErrorResponse(
    val timestamp: OffsetDateTime = OffsetDateTime.now(),
    val status: Int,
    val error: String,
    val message: String
)

// 서비스에서 던진 예외를 HTTP 상태 코드와 ErrorResponse로 바꾼다.
// 서비스는 상태 코드를 몰라도 되고, 예외 종류만 정하면 된다.
@RestControllerAdvice
class GlobalExceptionHandler {

    // 로그인 관련 오류: AuthService가 정한 상태 코드 그대로
    @ExceptionHandler(AuthException::class)
    fun handleAuth(e: AuthException): ResponseEntity<ErrorResponse> =
        ResponseEntity.status(e.status).body(
            ErrorResponse(
                status = e.status.value(),
                error = e.status.reasonPhrase,
                message = e.message
            )
        )

    // 찾을 수 없음 → 404 (다른 사람의 데이터도 여기로 와서 존재 여부가 드러나지 않는다)
    @ExceptionHandler(NoSuchElementException::class)
    fun handleNotFound(
        e: NoSuchElementException
    ): ResponseEntity<ErrorResponse> =
        ResponseEntity.status(HttpStatus.NOT_FOUND).body(
            ErrorResponse(
                status = HttpStatus.NOT_FOUND.value(),
                error = "Not Found",
                message = e.message ?: "요청한 리소스를 찾을 수 없습니다."
            )
        )

    // @Valid 검증 실패 → 400. 잘못된 항목과 이유를 모두 이어서 보여준다.
    @ExceptionHandler(MethodArgumentNotValidException::class)
    fun handleValidation(
        e: MethodArgumentNotValidException
    ): ResponseEntity<ErrorResponse> {
        val errorMessage = e.bindingResult.fieldErrors
            .joinToString(", ") { "${it.field}: ${it.defaultMessage}" }

        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(
            ErrorResponse(
                status = HttpStatus.BAD_REQUEST.value(),
                error = "Bad Request",
                message = errorMessage
            )
        )
    }

    // 주소에 들어간 값의 형식이 틀렸을 때(예: ID가 UUID가 아님) → 400
    @ExceptionHandler(MethodArgumentTypeMismatchException::class)
    fun handleTypeMismatch(
        e: MethodArgumentTypeMismatchException
    ): ResponseEntity<ErrorResponse> =
        ResponseEntity.status(HttpStatus.BAD_REQUEST).body(
            ErrorResponse(
                status = HttpStatus.BAD_REQUEST.value(),
                error = "Bad Request",
                message = "잘못된 형식의 파라미터입니다: ${e.name}"
            )
        )

    // 요청 본문 JSON을 읽을 수 없을 때 → 400
    @ExceptionHandler(HttpMessageNotReadableException::class)
    fun handleUnreadable(
        e: HttpMessageNotReadableException
    ): ResponseEntity<ErrorResponse> =
        ResponseEntity.status(HttpStatus.BAD_REQUEST).body(
            ErrorResponse(
                status = HttpStatus.BAD_REQUEST.value(),
                error = "Bad Request",
                message = "요청 본문의 형식이 올바르지 않습니다."
            )
        )

    // DB 제약 조건 위반(중복, 외래 키 등) → 400
    @ExceptionHandler(DataIntegrityViolationException::class)
    fun handleDataIntegrityViolation(
        e: DataIntegrityViolationException
    ): ResponseEntity<ErrorResponse> =
        ResponseEntity.status(HttpStatus.BAD_REQUEST).body(
            ErrorResponse(
                status = HttpStatus.BAD_REQUEST.value(),
                error = "Bad Request",
                message = "데이터 무결성 제약 조건을 위반했습니다. 입력값을 확인해 주세요."
            )
        )

    // require(...) 실패: 잘못된 입력 → 400
    @ExceptionHandler(IllegalArgumentException::class)
    fun handleIllegalArgument(
        e: IllegalArgumentException
    ): ResponseEntity<ErrorResponse> =
        ResponseEntity.status(HttpStatus.BAD_REQUEST).body(
            ErrorResponse(
                status = HttpStatus.BAD_REQUEST.value(),
                error = "Bad Request",
                message = e.message ?: "잘못된 요청입니다."
            )
        )

    // check(...) 실패: 지금 상태에서 할 수 없는 요청(이미 결제함, 이미 추가함 등) → 409
    @ExceptionHandler(IllegalStateException::class)
    fun handleIllegalState(
        e: IllegalStateException
    ): ResponseEntity<ErrorResponse> =
        ResponseEntity.status(HttpStatus.CONFLICT).body(
            ErrorResponse(
                status = HttpStatus.CONFLICT.value(),
                error = "Conflict",
                message = e.message ?: "현재 상태에서는 요청을 처리할 수 없습니다."
            )
        )
}