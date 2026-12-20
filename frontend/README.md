# 네컷공방 프론트엔드

Vite, React, TypeScript로 만든 모바일 우선 웹 앱이다. 컬렉션과 프레임은 Spring Boot의 공개 API에서 불러온다.

## 로컬 실행

1. Spring Boot를 실행한다. `supabase` 프로필에서 `FOUR_STUDIO_CORS_ALLOWED_ORIGINS`에 `http://127.0.0.1:5173`을 포함한다.
2. `.env.example`을 `.env.local`로 복사하고 `VITE_API_BASE_URL`을 Spring Boot 주소로 지정한다. 로컬 기본값은 `http://localhost:8080`이다.
3. 이 디렉터리에서 다음을 실행한다.

```powershell
pnpm.cmd install --frozen-lockfile
pnpm.cmd dev
```

브라우저에서 `http://127.0.0.1:5173`으로 접속한다. 빌드와 타입 검사는 `pnpm.cmd build`로 실행한다.

## 구현 범위

- 홈, 컬렉션 목록, 컬렉션별 프레임 선택
- 프레임 이미지와 가격·이용 기간 표시
- 무료 이용 가능 프레임 선택 상태를 브라우저 메모리에 보관
- 유료 컬렉션은 미리보기만 제공. 로그인·결제 화면은 후속 단계
- 카메라 촬영: 3·5·10초 타이머, 컷별 다시 찍기, 전·후면 전환. HTTPS 또는 localhost(127.0.0.1)에서만 동작한다.
- 갤러리 사진 4장 선택·교체·순서 변경, 위치·확대 편집, 1000×2200 PNG 합성과 다운로드
- 고른 사진과 완성본은 브라우저 메모리에만 두며 서버로 보내지 않는다. 새로고침하면 사라진다.

Vercel 배포에서는 루트 디렉터리를 `frontend`로 지정한다. `VITE_API_BASE_URL`에는 공개 HTTPS 백엔드 주소만 설정한다. 서버 비밀값은 프론트엔드 환경 변수에 넣지 않는다.
