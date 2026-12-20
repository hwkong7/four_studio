# 네컷공방

네컷 사진을 찍고, 프레임을 골라 완성하고, 포토북으로 모으는 웹 서비스.

- 백엔드: Kotlin, Spring Boot, JPA, Supabase(PostgreSQL, Auth, Storage)
- 프론트엔드: React, TypeScript, Vite ([frontend/README.md](frontend/README.md))

## 로컬 실행

아래 환경변수를 넣고 `gradlew.bat bootRun`을 실행한다. API 문서는 `http://localhost:8080/scalar`에서 본다.
테스트는 `SPRING_PROFILES_ACTIVE=h2`로 `gradlew.bat test`를 실행한다.

## 배포

| 위치 | 대상 | 설정 파일 |
| --- | --- | --- |
| Render | 백엔드 | `render.yaml`, `Dockerfile` |
| Vercel | 프론트엔드(Root Directory `frontend`) | `frontend/vercel.json` |

비밀값은 저장소에 적지 않고 각 서비스의 환경변수 화면에 넣는다.

| 환경변수 | 위치 | 값 |
| --- | --- | --- |
| `SUPABASE_DB_USERNAME`, `SUPABASE_DB_PASSWORD` | Render | Supabase 데이터베이스 접속 정보 |
| `SUPABASE_STORAGE_KEY` | Render | 사진 저장용 Supabase 비밀 키 |
| `SUPABASE_PUBLISHABLE_KEY` | Render | 로그인용 Supabase 공개 키 |
| `FOUR_STUDIO_CORS_ALLOWED_ORIGINS` | Render | Vercel 주소(끝에 `/` 없음) |
| `VITE_API_BASE_URL` | Vercel | Render 주소 |
| `FOUR_STUDIO_PAYMENTS_ENABLED`, `TOSS_PAYMENTS_SECRET_KEY` | Render | 테스트 결제를 열 때 `true`와 `test_sk_` 키 |
| `VITE_TOSS_CLIENT_KEY` | Vercel | 테스트 결제를 열 때 `test_ck_` 키 |

1. Render에서 New → Blueprint로 이 저장소를 연결하고 환경변수를 넣는다.
2. Vercel에서 저장소를 가져와 Root Directory를 `frontend`로 정하고 `VITE_API_BASE_URL`을 넣는다.
3. Render의 `FOUR_STUDIO_CORS_ALLOWED_ORIGINS`를 실제 Vercel 주소로 바꾼다.
4. Supabase의 Authentication → URL Configuration → Site URL을 Vercel 주소로 바꾸고, Redirect URLs에 `Vercel 주소/login`을 넣는다.
5. 테스트 결제를 열려면 `sql/step-8-test-payments.sql`을 한 번 실행한 뒤 위의 결제 환경변수를 넣는다.
