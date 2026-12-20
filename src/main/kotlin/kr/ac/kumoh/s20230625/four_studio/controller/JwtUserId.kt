package kr.ac.kumoh.s20230625.four_studio.controller

import org.springframework.http.HttpStatus
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.web.server.ResponseStatusException
import java.util.UUID

internal fun Jwt?.requireUserId(): UUID {
    val subject = this?.subject
        ?: throw ResponseStatusException(HttpStatus.UNAUTHORIZED, "인증된 사용자 ID가 필요합니다.")

    val userId = try {
        UUID.fromString(subject)
    } catch (_: IllegalArgumentException) {
        throw ResponseStatusException(HttpStatus.UNAUTHORIZED, "사용자 ID 형식이 올바르지 않습니다.")
    }

    if (!userId.toString().equals(subject, ignoreCase = true)) {
        throw ResponseStatusException(HttpStatus.UNAUTHORIZED, "사용자 ID 형식이 올바르지 않습니다.")
    }

    return userId
}
