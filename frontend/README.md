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

- 입구, 프레임 고르기, 찍기, 사진 나옴(한 컷 오리기 포함), 내 앨범 화면. 벽 색은 고른 프레임을 따라 바뀐다.
- 유료 컬렉션은 미리보기만 제공. 로그인·결제 화면은 후속 단계
- 카메라 촬영: 3·5·10초 타이머로 네 컷 연속 촬영, 컷별 다시 찍기, 전·후면 전환, 흑백. HTTPS 또는 localhost(127.0.0.1)에서만 동작한다.
- 가진 사진 올리기, 위치·확대·순서 편집, 1000×2200 PNG 합성, 저장·공유·프린트
- 작업 중인 사진은 브라우저 메모리에만 두며 서버로 보내지 않는다. 새로고침하면 사라진다.
- `앨범에 넣기`를 누른 완성본만 그 브라우저의 IndexedDB에 저장한다. 다른 기기에서는 보이지 않고, 브라우저 데이터를 지우면 함께 사라진다.

Vercel 배포에서는 루트 디렉터리를 `frontend`로 지정한다. `VITE_API_BASE_URL`에는 공개 HTTPS 백엔드 주소만 설정한다. 서버 비밀값은 프론트엔드 환경 변수에 넣지 않는다.
