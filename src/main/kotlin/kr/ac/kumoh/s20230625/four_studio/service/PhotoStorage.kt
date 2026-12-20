package kr.ac.kumoh.s20230625.four_studio.service

import org.springframework.web.multipart.MultipartFile

interface PhotoStorage {
    fun upload(path: String, file: MultipartFile, contentType: String)
    fun signedUrl(path: String, expiresIn: Int): String
    fun delete(path: String)
}
