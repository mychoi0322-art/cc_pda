# cc_pda frontend

React + Vite 프론트엔드이다.

현재 단계에서는 로그인 화면만 백엔드 인증 API와 연결한다.

- `POST /api/v1/auth/login`으로 로그인한다.
- access token과 refresh token은 브라우저 `localStorage`의 `cc_pda_auth` 키에 저장한다.
- 저장된 access token으로 `GET /api/v1/auth/me`를 호출해 내 정보를 조회한다.
- 로그아웃 시 `POST /api/v1/auth/logout`을 호출하고 저장 토큰을 삭제한다.
- 개발 서버에서는 `/api` 요청을 `http://127.0.0.1:3000` 백엔드로 프록시한다.

실제 로그인은 로컬 또는 OCI MySQL에 마이그레이션을 적용하고 사용자 계정을 만든 뒤 검증한다. 운영 DB endpoint, 비밀번호, 접속값은 Git에 넣지 않는다.

## Role Routes

로그인 후 사용자 역할에 따라 아래 기본 화면으로 이동한다. 현재는 메뉴와 기본 화면만 있으며 세부 기능은 아직 연결하지 않았다.

- 본사 관리자: `/head-admin`
- 지사장: `/branch-manager`
- 현장직원: `/field-staff`
- 개발자 관리자: `/developer-admin`

## Commands

```bash
npm run dev
npm run build
npm run preview
```
