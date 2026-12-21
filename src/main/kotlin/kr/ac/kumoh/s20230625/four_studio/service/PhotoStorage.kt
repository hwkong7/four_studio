package kr.ac.kumoh.s20230625.four_studio.service

import org.springframework.web.multipart.MultipartFile

// 사진 파일 저장소. 실제 구현은 SupabasePhotoStorage이고, 테스트에서는 가짜 구현으로 바꿔 끼운다.
interface PhotoStorage {
    // 파일 올리기
    fun upload(path: String, file: MultipartFile, contentType: String)
    // 정해진 시간(초) 동안만 열 수 있는 주소 만들기
    fun signedUrl(path: String, expiresIn: Int): String
    // 파일 지우기
    fun delete(path: String)
}
