<div align="center">

# 📸 네컷공방 · Four Studio

**찍고, 고르고, 다듬고, 프레임에 담는 웹 네컷 사진관**

[![Web](https://img.shields.io/badge/서비스-four--studio.vercel.app-C3222C?style=for-the-badge)](https://four-studio.vercel.app)
[![API](https://img.shields.io/badge/API-Render-46E3B7?style=for-the-badge&logo=render&logoColor=white)](https://four-studio-api.onrender.com/scalar)

웹서버프로그래밍 Term Project

<img src="docs/images/pc-home.png" width="720" alt="네컷공방 홈 화면">

</div>

## 소개

즉석사진 부스를 웹으로 옮긴 서비스입니다. 휴대폰 카메라로 여덟 컷을 찍거나 가진 사진을 올린 뒤, 네 컷을 골라 다듬고 프레임에 담아 PNG로 저장합니다. 로그인 없이도 끝까지 쓸 수 있고, 로그인하면 네컷을 계정에 보관하고 포토북으로 묶을 수 있습니다.

### 만든 이유

네컷 사진으로 일상을 기록하고 다양한 프레임을 구경하는 취미에서 시작했습니다. 사진관에 가는 일 자체도 추억이지만, 건강이나 이동의 어려움으로 사진관에 가기 힘든 사람도 있습니다. 고령층, 휠체어 이용자, 반려동물과 함께 찍고 싶은 사람도 장소에 가지 않고 집에서 네컷을 남길 수 있도록 만들었습니다. 그래서 복잡한 편집보다 큰 버튼, 분명한 단계, 휴대폰에서 쓰기 편한 화면을 먼저 생각했습니다.

## 화면

| 홈 | 사진 고르기 | 사진 다듬기 | 크리스마스 프레임 | 완성 | 내 앨범 |
| :-: | :-: | :-: | :-: | :-: | :-: |
| <img src="docs/images/m-home.png" width="130"> | <img src="docs/images/m-pick.png" width="130"> | <img src="docs/images/m-edit.png" width="130"> | <img src="docs/images/m-christmas.png" width="130"> | <img src="docs/images/m-result.png" width="130"> | <img src="docs/images/m-album.png" width="130"> |

| 프레임 고르기 (PC) | 완성 (PC) |
| :-: | :-: |
| <img src="docs/images/pc-frames.png" width="420"> | <img src="docs/images/pc-result.png" width="420"> |

## 주요 기능

| 기능 | 설명 |
| --- | --- |
| 📷 촬영 | 카메라 확인 화면, 타이머 3·5·10초, 컬러·흑백, 여덟 컷 촬영 또는 사진 올리기 |
| ✂️ 고르기·다듬기 | 여덟 컷 중 네 컷 선택, 컷별 확대·이동, 순서 바꾸기 |
| 🖼️ 프레임 | 기본·무드·패턴·크리스마스 컬렉션, 고른 프레임에 따라 벽 색이 바뀜 |
| 🖨️ 완성 | 인쇄 애니메이션, PNG 다운로드, 공유, 프린트, 한 컷 오리기 |
| 🗂️ 내 앨범 | 로그인 없이 이 기기에 보관 |
| ☁️ 나의 네컷·포토북 | 로그인 후 계정에 보관, 포토북 만들기, 표지 고르기 |
| 🔐 로그인 | 이메일 회원가입·로그인, 비밀번호 찾기, 구글 로그인 |
| 💳 시즌 프레임 | 크리스마스 프레임 8종 토스페이먼츠 테스트 결제 (회원 결제) |

## 기술 스택

| 영역 | 기술 |
| --- | --- |
| 프론트엔드 | React 19, TypeScript, Vite, React Router, Zustand, TanStack Query, Axios, Tailwind CSS |
| 백엔드 | Kotlin, Spring Boot 4, Spring Data JPA, Spring Security (OAuth2 Resource Server) |
| 데이터·인증 | Supabase PostgreSQL, Supabase Auth, Supabase Storage |
| 결제 | 토스페이먼츠 JavaScript SDK v2 결제창 (테스트 모드) |
| 배포 | Vercel (프론트엔드), Render Docker (백엔드) |

## 구성

```mermaid
flowchart LR
  U[브라우저<br/>React · Vercel] -- REST /api/v1 --> S[Spring Boot<br/>Render]
  S -- JPA --> DB[(Supabase<br/>PostgreSQL)]
  S -- 사진 파일 --> ST[(Supabase<br/>Storage)]
  S -- 로그인 --> AU[Supabase Auth]
  S -- 결제 승인 --> T[토스페이먼츠]
  U -- 결제창 --> T
```

- 로그인한 사용자는 JWT의 subject로만 식별하고, 사진과 포토북은 서버에서 소유자를 다시 확인합니다.
- 결제 성공 여부는 브라우저 값이 아니라 서버가 토스페이먼츠에 승인을 요청한 결과로 정합니다.

### 데이터

| 표 | 내용 |
| --- | --- |
| `collections`, `frames` | 프레임 컬렉션과 프레임 |
| `photos` | 계정에 보관한 네컷 |
| `photo_books`, `photo_book_items` | 포토북과 포토북에 넣은 네컷 |
| `payment_orders`, `collection_entitlements` | 결제 주문과 결제한 컬렉션 이용 권한 |

### API

| 경로 | 내용 |
| --- | --- |
| `GET /api/v1/collections`, `/frames` | 컬렉션·프레임 조회 |
| `/api/v1/auth/*` | 회원가입, 로그인, 토큰 갱신, 비밀번호 찾기, 구글 로그인 |
| `/api/v1/photos` | 네컷 보관·조회·삭제 |
| `/api/v1/photo-books` | 포토북 만들기·수정·삭제, 네컷 넣기·빼기, 순서 바꾸기 |
| `/api/v1/payment-orders` | 결제 주문 만들기와 승인 |

전체 API 문서는 [Scalar](https://four-studio-api.onrender.com/scalar)에서 볼 수 있습니다.

## 폴더 구조

```
four_studio
├── src/main/kotlin/.../four_studio   # Spring Boot
│   ├── controller   # REST API
│   ├── service      # 비즈니스 로직, 소유권 확인
│   ├── repository   # JPA Repository, 결제 SQL
│   ├── domain       # JPA 엔티티
│   ├── dto          # 요청·응답
│   └── config       # 보안·CORS, API 문서, 초기 데이터
├── frontend/src                      # React
│   ├── pages        # 화면
│   ├── components   # 공통 컴포넌트
│   ├── api          # Axios 요청, TanStack Query
│   ├── store        # Zustand 상태
│   └── lib          # 사진 합성, 카메라, 결제
├── render.yaml, Dockerfile           # Render 배포
└── frontend/vercel.json              # Vercel 배포
```

## 로컬 실행

Supabase 접속 정보를 환경변수로 넣고 `gradlew.bat bootRun`을 실행한다. 프론트엔드는 [frontend/README.md](frontend/README.md)를 따른다. API 문서는 `http://localhost:8080/scalar`에서 본다.
테스트는 `SPRING_PROFILES_ACTIVE=h2`로 `gradlew.bat test`를 실행한다.
