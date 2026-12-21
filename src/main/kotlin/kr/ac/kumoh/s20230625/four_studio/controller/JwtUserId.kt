package kr.ac.kumoh.s20230625.four_studio.controller

import org.springframework.http.HttpStatus
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.web.server.ResponseStatusException
import java.util.UUID

// 로그인한 사용자의 ID를 JWT의 subject(sub)에서 꺼낸다.
// 요청 본문에 담긴 사용자 ID는 조작될 수 있으므로 믿지 않고, 서명이 확인된 토큰의 값만 사용한다.
// 토큰이 없거나 subject가 UUID 형식이 아니면 401을 돌려준다.
internal fun Jwt?.requireUserId(): UUID {
    val subject = this?.subject
        ?: throw ResponseStatusException(HttpStatus.UNAUTHORIZED, "인증된 사용자 ID가 필요합니다.")

    val userId = try {
        UUID.fromString(subject)
    } catch (_: IllegalArgumentException) {
        throw ResponseStatusException(HttpStatus.UNAUTHORIZED, "사용자 ID 형식이 올바르지 않습니다.")
    }

    // UUID.fromString은 일부 잘못된 형식도 받아들이므로, 다시 문자열로 바꿨을 때 원래 값과 같은지 한 번 더 확인한다.
    if (!userId.toString().equals(subject, ignoreCase = true)) {
        throw ResponseStatusException(HttpStatus.UNAUTHORIZED, "사용자 ID 형식이 올바르지 않습니다.")
    }

    return userId
}
