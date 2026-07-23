# cc_pda 현장 공사 일정관리 서비스 개발시방서

## 1. 문서 목적

이 문서는 `mychoi0322-art/cc_pda` repo를 현장직원, 지사장, 본사 관리자, 개발자 관리자가 실제로 사용할 수 있는 공사 일정관리 서비스로 전환하기 위한 개발시방서이다.

현재 `cc_pda`는 HTML/CSS/JavaScript 기반 데모 버전이다. 이후 구현 단계에서는 이 문서를 기준으로 React + Vite 프론트엔드, Node.js + Express 백엔드, DB, 인증, 권한, 알림, 운영 구조를 순서대로 구축한다.

첫 구현 목표는 모바일 앱까지 한 번에 만들기보다, PWA 대응이 가능한 웹 서비스 형태로 MVP를 완성하는 것이다. 현장직원 사용 목적이 주로 일정 조회와 알림 확인이므로 초기에는 PWA가 비용, 속도, 운영 난이도 면에서 가장 현실적이다.

추가 전제: 운영 비용은 가능한 한 0원으로 유지한다. OCI Always Free, Firebase 무료 범위처럼 무료 한도가 있는 서비스만 사용하고, 과금 가능성이 있는 기능은 MVP에서 제외하거나 명시적으로 비활성화한다.

## 2. 현재 cc_pda 데모 기능 분석

확인한 현재 구조:

```text
cc_pda/
  index.html
  style.css
  app.js
```

현재 기능:

- 로그인 화면 제공
- 테스트 계정 기반 로그인
- 본사 계정은 전체 공사팀 일정 조회/관리 가능
- 지사 계정은 자기 공사팀 일정만 조회/관리 가능
- 오늘/이번주 일정 화면 제공
- 월간 달력 화면 제공
- 공사 일정 입력 화면 제공
- 점포명, 주소, 공사팀, 담당자, 전화번호, 현장실측, 현장설명회, 착공미팅, 로컬공사 기간, 메모 입력
- 등록 일정 목록 표시
- 일정 수정, 삭제, 선택 삭제
- `localStorage` 기반 일정 저장
- `localStorage` 기반 로그인 세션 저장
- `localStorage` 기반 일정 확인 여부 저장

현재 한계:

- 실제 사용자 인증이 없음
- 계정 정보가 프론트엔드 코드에 노출됨
- DB와 백엔드 API가 없음
- 브라우저별 로컬 저장소에만 데이터가 남아 여러 사용자가 공유할 수 없음
- 직원 계정 생성/삭제/비활성화 정책이 없음
- 퇴사자나 외부인이 기존 정보를 보는 것을 차단할 구조가 없음
- 알림 기능이 없음
- 감사 로그, 백업, 장애 대응, 배포 구조가 없음
- 공사 종류가 코드에 고정되어 있어 확장성이 낮음

## 3. First Farm 참고 구조 분석

`mychoi0322-art/project`의 First Farm은 다음 구조를 참고한다.

```text
first-farm/
  frontend/   React + Vite 프론트엔드
  backend/    Node.js + Express API 서버
  ops/        서버 운영 및 배포 보조 스크립트
  outputs/    설계 문서와 산출물
```

참고할 부분:

- 프론트엔드와 백엔드를 분리한다.
- 백엔드는 Express API 서버로 구성한다.
- DB 마이그레이션과 시드 스크립트를 둔다.
- 운영 보조 파일을 `ops/`에 분리한다.
- 환경변수 예시는 `.env.example`로 관리한다.
- 역할별 화면과 API 권한을 분리한다.
- Firebase 인증 또는 Firebase Admin 연동 구조를 참고할 수 있다.
- PM2, nginx, backup, health-check 같은 운영 파일 구조를 참고한다.

주의할 부분:

- First Farm 코드를 그대로 복사하지 않는다.
- cc_pda의 업무 도메인에 맞게 계정, 지사, 공사 종류, 일정, 알림, 감사 로그 구조를 새로 설계한다.

## 4. 신규 서비스 목표

cc_pda의 목표는 본사, 지사장, 현장직원이 같은 공사 일정 데이터를 권한에 맞게 조회하고 관리하는 서비스이다.

주요 목표:

- 현장직원은 모바일에서 본인에게 배정된 공사 일정을 확인한다.
- 지사장은 자기 지사의 직원 계정과 공사 일정을 관리한다.
- 본사는 지사장 계정과 전체 지사 운영 상태를 관리한다.
- 개발자 관리자는 공사 종류, 시스템 설정, 전체 데이터 구조를 관리한다.
- 일정 등록/변경 시 해당 지사장과 직원에게 모바일 알림을 보낼 수 있는 구조를 만든다.
- 직원 퇴사나 계정 비활성화 시 즉시 접근을 차단한다.
- 모든 중요 변경 작업은 감사 로그로 남긴다.

## 5. 무료 운영 기준 권장 기술 방향

### 5.1 프론트엔드

권장:

- React
- Vite
- React Router
- Axios 또는 Fetch wrapper
- PWA 설정

초기에는 단일 웹 앱으로 시작하되 모바일 화면을 우선 설계한다. 현장직원은 휴대폰 사용 비중이 높으므로 일정 조회, 오늘 일정, 알림 확인, 일정 확인 체크 화면은 모바일에서 먼저 편해야 한다.

### 5.2 백엔드

권장:

- Node.js
- Express
- REST API
- Zod 또는 Joi 기반 요청 검증
- JWT 또는 Firebase Auth 토큰 검증
- RBAC 권한 미들웨어

백엔드는 프론트엔드와 완전히 분리한다. 프론트엔드는 직접 DB에 접근하지 않고, 모든 데이터 변경은 API를 통해서만 처리한다.

### 5.3 DB 선택

무료 운영 우선 권장: OCI Always Free MySQL HeatWave.

이유:

- OCI Always Free 범위 안에서 MySQL HeatWave DB System을 사용할 수 있다.
- 현장직원 약 100명 규모의 일정관리 MVP에는 MySQL 관계형 구조로 충분하다.
- 별도 유료 관리형 PostgreSQL을 붙이지 않아도 된다.
- First Farm도 MySQL 기반 구조를 사용하므로 참고하기 쉽다.

차선:

- OCI Always Free Compute 안에 PostgreSQL을 직접 설치할 수는 있다.
- 다만 DB 백업, 장애 대응, 디스크 관리, 업그레이드 책임이 커지므로 MVP 첫 선택으로는 권장하지 않는다.

결론:

- MVP DB는 MySQL로 설계한다.
- ORM 없이 `mysql2`와 SQL 마이그레이션으로 시작한다.
- 추후 비용을 허용하는 단계에서 PostgreSQL 전환 필요성이 생기면 별도 검토한다.

### 5.4 인증 선택

MVP 권장:

- 자체 JWT 인증 + 이메일/비밀번호 로그인
- 관리자 생성 방식으로 계정 발급
- bcrypt 비밀번호 해시
- access token + refresh token 구조
- 전화번호 인증은 MVP에서 제외

2차 권장:

- 이메일 인증 추가
- 전화번호 인증은 유료 SMS 과금 가능성이 있으므로 실제 비용 승인 후 검토
- 필요 시 Firebase Auth 전환 또는 병행 검토

비교:

| 방식 | 장점 | 단점 | 판단 |
| --- | --- | --- | --- |
| 자체 JWT | 서버 권한과 계정 비활성화 제어가 명확함 | 인증 구현 책임이 생김 | MVP에 적합 |
| Firebase Auth | 이메일 인증과 FCM 연동이 편함 | 전화번호 인증은 SMS 비용이 발생할 수 있고 내부 권한은 별도 DB 필요 | 이메일 인증은 2차 검토, 전화번호 인증은 유료 승인 전 제외 |
| 관리자 승인 로그인 | 퇴사자 차단과 계정 통제가 쉬움 | 사용자가 직접 가입하기 어려움 | 현장직 서비스에 적합 |

## 6. 사용자 역할과 권한

### 6.1 역할 정의

| 역할 | 설명 |
| --- | --- |
| 본사 관리자 | 지사장 계정, 전체 지사, 전체 공사 일정 조회/관리 |
| 지사장 | 자기 지사 직원 계정과 자기 지사 일정 관리 |
| 현장직원 | 자기 지사 또는 본인에게 배정된 일정 조회, 알림 수신, 일정 확인 체크 |
| 개발자 관리자 | 공사 종류, 시스템 설정, 전체 데이터 구조 관리 |

### 6.2 권한 정책

본사 관리자:

- 지사 생성/수정/비활성화
- 지사장 계정 생성/수정/삭제/비활성화
- 전체 일정 조회
- 전체 지사 운영 상태 조회
- 필요 시 일정 수정/삭제

지사장:

- 자기 지사 직원 계정 생성/수정/삭제/비활성화
- 자기 지사 일정 등록/수정/삭제
- 자기 지사 직원에게 일정 배정
- 퇴사자 계정 즉시 비활성화
- 자기 지사 일정 확인 상태 조회

현장직원:

- 자기 지사 또는 본인에게 배정된 일정 조회
- 일정 상세 조회
- 일정 확인 여부 체크
- 모바일 알림 수신
- 주요 데이터 수정 권한 없음

개발자 관리자:

- 공사 종류 추가/수정/삭제
- 시스템 설정 관리
- 알림 템플릿 관리
- 전체 감사 로그 조회
- 운영 진단 정보 조회

## 7. 계정 관리와 보안 정책

### 7.1 계정 생성

- 본사 관리자는 지사장 계정을 생성한다.
- 지사장은 자기 지사 직원 계정을 생성한다.
- 직원은 공개 회원가입을 하지 않는다.
- 계정 생성 시 이름, 휴대폰 번호, 이메일, 역할, 지사, 상태를 저장한다.

### 7.2 계정 비활성화

- 퇴사자 또는 권한 회수 대상은 `inactive` 상태로 변경한다.
- 비활성화 즉시 신규 로그인 차단
- refresh token 폐기
- 기존 access token도 짧은 만료 시간으로 위험을 줄임
- 서버 API 요청 시 매번 사용자 상태를 확인

### 7.3 토큰 정책

- access token 만료: 15분
- refresh token 만료: 14일
- refresh token은 DB에 해시로 저장
- 로그아웃 시 refresh token 폐기
- 계정 비활성화 시 해당 사용자 token 전체 폐기

### 7.4 감사 로그

감사 로그로 남길 작업:

- 로그인 성공/실패
- 계정 생성/수정/삭제/비활성화
- 지사 생성/수정/비활성화
- 공사 종류 생성/수정/삭제
- 일정 생성/수정/삭제
- 일정 배정 변경
- 알림 발송 요청/성공/실패
- 관리자 권한 변경

## 8. 공사와 일정 구조

### 8.1 공사 종류

현재 데모에는 다음 일정 유형이 고정되어 있다.

- 현장실측
- 현장설명회
- 착공미팅
- 로컬공사

신규 구조에서는 공사 종류를 DB에서 관리한다.

공사 종류 예시:

- 스타벅스 공사
- 일반 인테리어 공사
- 유지보수 공사
- 점검 공사

각 공사 종류 하위에 일정 항목을 둘 수 있다.

일정 항목 예시:

- 현장실측
- 현장설명회
- 착공미팅
- 로컬공사
- 준공점검
- 보수작업

### 8.2 일정 데이터 필드

일정에는 다음 항목을 고려한다.

- 공사 종류
- 일정 항목
- 점포명
- 주소
- 지사
- 담당 지사장
- 배정 직원
- 시작일
- 종료일
- 시작 시간
- 종료 시간
- 상태
- 메모
- 첨부파일 확장 가능성
- 알림 발송 여부
- 일정 확인 여부

### 8.3 일정 상태

권장 상태:

- `scheduled`: 예정
- `changed`: 변경됨
- `confirmed`: 담당자 확인
- `in_progress`: 진행 중
- `completed`: 완료
- `cancelled`: 취소

## 9. 데이터베이스 테이블 초안

MySQL 기준 초안이다. 무료 운영을 우선하므로 OCI Always Free MySQL HeatWave 또는 동일 SQL 호환 MySQL 환경에서 시작한다.

### 9.1 users

사용자 계정 테이블.

| 컬럼 | 타입 | 설명 |
| --- | --- | --- |
| id | char(36) | PK, UUID 문자열 |
| branch_id | char(36) nullable | 소속 지사 |
| role | varchar | `head_admin`, `branch_manager`, `field_staff`, `developer_admin` |
| name | varchar | 이름 |
| email | varchar nullable unique | 이메일 |
| phone | varchar nullable unique | 휴대폰 번호 |
| password_hash | varchar | 비밀번호 해시 |
| status | varchar | `active`, `inactive`, `deleted` |
| last_login_at | datetime nullable | 마지막 로그인 |
| created_at | datetime | 생성일 |
| updated_at | datetime | 수정일 |

### 9.2 branches

지사 테이블.

| 컬럼 | 타입 | 설명 |
| --- | --- | --- |
| id | char(36) | PK, UUID 문자열 |
| name | varchar | 지사명 |
| region | varchar nullable | 지역 |
| status | varchar | `active`, `inactive` |
| created_at | datetime | 생성일 |
| updated_at | datetime | 수정일 |

### 9.3 construction_types

공사 종류 테이블.

| 컬럼 | 타입 | 설명 |
| --- | --- | --- |
| id | char(36) | PK, UUID 문자열 |
| name | varchar | 공사 종류명 |
| description | text nullable | 설명 |
| is_active | boolean | 사용 여부 |
| sort_order | integer | 정렬 순서 |
| created_at | datetime | 생성일 |
| updated_at | datetime | 수정일 |

### 9.4 schedule_item_types

공사 종류 하위 일정 항목 테이블.

| 컬럼 | 타입 | 설명 |
| --- | --- | --- |
| id | char(36) | PK, UUID 문자열 |
| construction_type_id | char(36) | 공사 종류 ID |
| name | varchar | 일정 항목명 |
| color | varchar nullable | 캘린더 표시 색상 |
| default_duration_minutes | integer nullable | 기본 소요 시간 |
| is_range | boolean | 기간 일정 여부 |
| is_active | boolean | 사용 여부 |
| sort_order | integer | 정렬 순서 |
| created_at | datetime | 생성일 |
| updated_at | datetime | 수정일 |

### 9.5 projects

점포 또는 공사 단위 테이블.

| 컬럼 | 타입 | 설명 |
| --- | --- | --- |
| id | char(36) | PK, UUID 문자열 |
| construction_type_id | char(36) | 공사 종류 |
| branch_id | char(36) | 담당 지사 |
| store_name | varchar | 점포명 |
| address | varchar | 주소 |
| site_manager_name | varchar nullable | 현장담당자 |
| site_manager_phone | varchar nullable | 현장담당자 전화번호 |
| memo | text nullable | 메모 |
| status | varchar | `active`, `completed`, `cancelled` |
| created_by | char(36) | 생성자 |
| created_at | datetime | 생성일 |
| updated_at | datetime | 수정일 |

### 9.6 schedules

실제 일정 테이블.

| 컬럼 | 타입 | 설명 |
| --- | --- | --- |
| id | char(36) | PK, UUID 문자열 |
| project_id | char(36) | 공사/점포 ID |
| schedule_item_type_id | char(36) | 일정 항목 |
| branch_id | char(36) | 지사 |
| start_at | datetime | 시작 일시 |
| end_at | datetime nullable | 종료 일시 |
| status | varchar | 일정 상태 |
| memo | text nullable | 메모 |
| created_by | char(36) | 생성자 |
| updated_by | char(36) nullable | 수정자 |
| created_at | datetime | 생성일 |
| updated_at | datetime | 수정일 |

### 9.7 schedule_assignees

일정 배정 직원 테이블.

| 컬럼 | 타입 | 설명 |
| --- | --- | --- |
| id | char(36) | PK, UUID 문자열 |
| schedule_id | char(36) | 일정 ID |
| user_id | char(36) | 배정 직원 |
| assigned_by | char(36) | 배정자 |
| created_at | datetime | 생성일 |

### 9.8 schedule_confirmations

직원 일정 확인 테이블.

| 컬럼 | 타입 | 설명 |
| --- | --- | --- |
| id | char(36) | PK, UUID 문자열 |
| schedule_id | char(36) | 일정 ID |
| user_id | char(36) | 직원 ID |
| confirmed_at | datetime | 확인 시각 |
| created_at | datetime | 생성일 |

### 9.9 refresh_tokens

로그인 유지 토큰 테이블.

| 컬럼 | 타입 | 설명 |
| --- | --- | --- |
| id | char(36) | PK, UUID 문자열 |
| user_id | char(36) | 사용자 ID |
| token_hash | varchar | refresh token 해시 |
| expires_at | datetime | 만료 시각 |
| revoked_at | datetime nullable | 폐기 시각 |
| created_at | datetime | 생성일 |

### 9.10 device_tokens

모바일/PWA 알림 토큰 테이블.

| 컬럼 | 타입 | 설명 |
| --- | --- | --- |
| id | char(36) | PK, UUID 문자열 |
| user_id | char(36) | 사용자 ID |
| provider | varchar | `fcm` |
| token | text | FCM device token |
| device_label | varchar nullable | 기기명 |
| last_seen_at | datetime nullable | 마지막 사용 |
| revoked_at | datetime nullable | 폐기 시각 |
| created_at | datetime | 생성일 |

### 9.11 notifications

알림 이력 테이블.

| 컬럼 | 타입 | 설명 |
| --- | --- | --- |
| id | char(36) | PK, UUID 문자열 |
| user_id | char(36) | 수신자 |
| schedule_id | char(36) nullable | 관련 일정 |
| title | varchar | 제목 |
| body | text | 내용 |
| payload | json nullable | 추가 데이터 |
| status | varchar | `pending`, `sent`, `failed`, `read` |
| sent_at | datetime nullable | 발송 시각 |
| read_at | datetime nullable | 읽음 시각 |
| created_at | datetime | 생성일 |

### 9.12 audit_logs

감사 로그 테이블.

| 컬럼 | 타입 | 설명 |
| --- | --- | --- |
| id | char(36) | PK, UUID 문자열 |
| actor_user_id | char(36) nullable | 작업자 |
| action | varchar | 작업명 |
| target_type | varchar | 대상 종류 |
| target_id | char(36) nullable | 대상 ID |
| before_data | json nullable | 변경 전 데이터 |
| after_data | json nullable | 변경 후 데이터 |
| ip_address | varchar nullable | IP |
| user_agent | text nullable | User-Agent |
| created_at | datetime | 생성일 |

## 10. API 엔드포인트 초안

공통 prefix:

```text
/api/v1
```

### 10.1 인증

| Method | Endpoint | 설명 | 권한 |
| --- | --- | --- | --- |
| POST | `/auth/login` | 로그인 | 공개 |
| POST | `/auth/refresh` | access token 재발급 | refresh token |
| POST | `/auth/logout` | 로그아웃 | 로그인 |
| GET | `/auth/me` | 내 정보 조회 | 로그인 |
| PATCH | `/auth/me/password` | 내 비밀번호 변경 | 로그인 |

### 10.2 지사

| Method | Endpoint | 설명 | 권한 |
| --- | --- | --- | --- |
| GET | `/branches` | 지사 목록 | 본사, 개발자 |
| POST | `/branches` | 지사 생성 | 본사, 개발자 |
| PATCH | `/branches/:branchId` | 지사 수정 | 본사, 개발자 |
| PATCH | `/branches/:branchId/status` | 지사 활성/비활성 | 본사, 개발자 |

### 10.3 사용자

| Method | Endpoint | 설명 | 권한 |
| --- | --- | --- | --- |
| GET | `/users` | 사용자 목록 | 본사, 지사장, 개발자 |
| POST | `/users` | 사용자 생성 | 본사, 지사장, 개발자 |
| GET | `/users/:userId` | 사용자 상세 | 본사, 지사장, 개발자 |
| PATCH | `/users/:userId` | 사용자 수정 | 본사, 지사장, 개발자 |
| PATCH | `/users/:userId/status` | 사용자 활성/비활성 | 본사, 지사장, 개발자 |
| DELETE | `/users/:userId` | 사용자 삭제 처리 | 본사, 지사장, 개발자 |

권한 조건:

- 본사는 지사장 계정과 전체 사용자 관리 가능
- 지사장은 자기 지사 직원만 관리 가능
- 지사장은 본사 관리자나 다른 지사 계정 수정 불가

### 10.4 공사 종류

| Method | Endpoint | 설명 | 권한 |
| --- | --- | --- | --- |
| GET | `/construction-types` | 공사 종류 목록 | 로그인 |
| POST | `/construction-types` | 공사 종류 생성 | 개발자 |
| PATCH | `/construction-types/:typeId` | 공사 종류 수정 | 개발자 |
| DELETE | `/construction-types/:typeId` | 공사 종류 삭제/비활성 | 개발자 |
| POST | `/construction-types/:typeId/item-types` | 일정 항목 생성 | 개발자 |
| PATCH | `/schedule-item-types/:itemTypeId` | 일정 항목 수정 | 개발자 |
| DELETE | `/schedule-item-types/:itemTypeId` | 일정 항목 삭제/비활성 | 개발자 |

### 10.5 공사/점포

| Method | Endpoint | 설명 | 권한 |
| --- | --- | --- | --- |
| GET | `/projects` | 공사/점포 목록 | 본사, 지사장, 개발자 |
| POST | `/projects` | 공사/점포 생성 | 본사, 지사장 |
| GET | `/projects/:projectId` | 공사/점포 상세 | 권한 범위 |
| PATCH | `/projects/:projectId` | 공사/점포 수정 | 본사, 지사장 |
| DELETE | `/projects/:projectId` | 공사/점포 삭제 처리 | 본사, 지사장 |

### 10.6 일정

| Method | Endpoint | 설명 | 권한 |
| --- | --- | --- | --- |
| GET | `/schedules` | 일정 목록 | 로그인 |
| POST | `/schedules` | 일정 생성 | 본사, 지사장 |
| GET | `/schedules/:scheduleId` | 일정 상세 | 권한 범위 |
| PATCH | `/schedules/:scheduleId` | 일정 수정 | 본사, 지사장 |
| DELETE | `/schedules/:scheduleId` | 일정 삭제 | 본사, 지사장 |
| POST | `/schedules/:scheduleId/assignees` | 직원 배정 | 본사, 지사장 |
| DELETE | `/schedules/:scheduleId/assignees/:userId` | 직원 배정 해제 | 본사, 지사장 |
| POST | `/schedules/:scheduleId/confirm` | 일정 확인 체크 | 현장직원 |

쿼리 예시:

```text
GET /api/v1/schedules?from=2026-08-01&to=2026-08-31&branchId=...
GET /api/v1/schedules?view=today
GET /api/v1/schedules?view=week
GET /api/v1/schedules?assigneeId=me
```

### 10.7 알림

| Method | Endpoint | 설명 | 권한 |
| --- | --- | --- | --- |
| POST | `/devices` | FCM device token 등록 | 로그인 |
| DELETE | `/devices/:deviceTokenId` | device token 폐기 | 로그인 |
| GET | `/notifications` | 내 알림 목록 | 로그인 |
| PATCH | `/notifications/:notificationId/read` | 알림 읽음 처리 | 로그인 |
| POST | `/notifications/test` | 테스트 알림 발송 | 개발자 |

## 11. 프론트엔드 화면 구성 초안

### 11.1 공통

- 로그인
- 내 정보
- 비밀번호 변경
- 로그아웃
- 권한별 메뉴 표시
- 모바일 하단 탭 또는 상단 탭

### 11.2 본사 관리자 화면

- 전체 지사 대시보드
- 지사 목록/상세
- 지사장 계정 관리
- 전체 일정 캘린더
- 지사별 일정 필터
- 지사별 운영 상태

### 11.3 지사장 화면

- 자기 지사 대시보드
- 직원 목록
- 직원 계정 생성/수정/비활성화
- 공사/점포 목록
- 일정 등록/수정/삭제
- 직원 배정
- 일정 확인 현황

### 11.4 현장직원 화면

- 오늘 일정
- 이번주 일정
- 월간 일정
- 일정 상세
- 일정 확인 체크
- 알림 목록
- 내 정보

현장직원 화면은 입력보다 조회를 우선한다. 버튼은 크고 명확하게 배치하고, 주소, 시간, 담당자 연락처를 한눈에 확인할 수 있게 구성한다.

### 11.5 개발자 관리자 화면

- 공사 종류 관리
- 일정 항목 관리
- 시스템 설정
- 알림 템플릿 관리
- 감사 로그 조회
- API 상태 확인

## 12. 알림 시스템 구조

MVP에서는 알림 구조를 DB까지 먼저 설계하고, 실제 푸시는 2차 단계에서 Firebase Cloud Messaging으로 연결한다. FCM 자체는 무료 사용 범위에 포함되므로 푸시 발송 후보로 유지한다. 단, 전화번호 인증처럼 SMS 과금이 발생할 수 있는 기능은 MVP에서 사용하지 않는다.

알림 발생 조건:

- 일정 생성
- 일정 날짜/시간 변경
- 직원 배정
- 직원 배정 해제
- 일정 취소
- 일정 당일 리마인드

초기 알림 수신자:

- 해당 지사장
- 해당 일정에 배정된 현장직원

확장 고려:

- 알림 주기 커스터마이징
- 일정 하루 전 알림
- 일정 당일 오전 알림
- 일정 변경 즉시 알림
- 미확인 일정 재알림

## 13. 무료 인프라와 운영 체크리스트

OCI Always Free 구성을 전제로 한다. 무료 한도를 넘거나 과금 전환이 필요한 서비스는 MVP에서 사용하지 않는다.

필요 구성:

- 애플리케이션 서버: OCI Always Free Ampere A1 Compute 우선
- DB: OCI Always Free MySQL HeatWave 우선
- nginx reverse proxy
- SSL 인증서: Let's Encrypt 무료 인증서 우선
- 도메인: 이미 보유한 도메인이 있으면 연결, 없으면 서버 IP 접속 또는 무료 테스트 도메인 사용
- PM2 또는 systemd 기반 Node.js 프로세스 관리
- DB 백업 스크립트
- 애플리케이션 로그 보관
- API health check
- 수동 배포 스크립트
- `.env` 기반 환경변수 관리

무료 운영에서 제외:

- 유료 Load Balancer
- 유료 관리형 PostgreSQL
- 유료 SMS 전화번호 인증
- 유료 Object Storage 초과 사용
- 유료 CI/CD runner
- 유료 모니터링 SaaS
- 앱스토어/플레이스토어 개발자 계정 비용이 필요한 네이티브 앱 배포

무료 운영 주의사항:

- OCI Always Free 리소스는 홈 리전과 사용 가능 용량의 영향을 받는다.
- Ampere A1 Always Free 용량이 부족하면 인스턴스 생성이 실패할 수 있다.
- DB와 앱 서버를 무료 리소스에 운영하므로 백업 파일 크기를 제한한다.
- 파일 첨부는 MVP에서 제외하고, 꼭 필요할 때만 OCI Object Storage 무료 한도 안에서 검토한다.
- 외부 알림은 FCM만 우선 검토하고 SMS, 카카오 알림톡, 유료 이메일 발송 서비스는 제외한다.

추천 repo 구조:

```text
cc_pda/
  frontend/
    src/
    public/
    package.json
    vite.config.js
  backend/
    src/
      app.js
      server.js
      config/
      db/
      middlewares/
      modules/
        auth/
        users/
        branches/
        constructionTypes/
        projects/
        schedules/
        notifications/
        auditLogs/
      utils/
    migrations/
    seeds/
    package.json
    .env.example
  ops/
    nginx-cc-pda-http.conf
    nginx-cc-pda-https-template.conf
    backup-cc-pda.sh
    health-check.sh
    deploy.sh
  docs/
    development-spec.md
  package.json
```

## 14. MVP 범위

MVP에 반드시 포함:

- React + Vite 프론트엔드 기본 구조
- Express API 서버 기본 구조
- MySQL 연결
- DB 마이그레이션
- 로그인
- 역할 권한 분리
- 본사 관리자
- 지사장
- 현장직원
- 개발자 관리자
- 지사 관리
- 지사장 계정 관리
- 직원 계정 생성/수정/비활성화
- 공사 종류 관리
- 공사/점포 등록
- 공사 종류 하위 일정 등록
- 지사별 일정 조회
- 현장직원 일정 조회
- 일정 확인 체크
- 계정 비활성화 즉시 접근 차단
- 감사 로그 기본 저장

MVP에서 제외하고 구조만 준비:

- 실제 모바일 앱 출시
- 전화번호 인증
- 이메일 인증
- FCM 실제 푸시 발송
- 알림 주기 커스터마이징
- 파일 첨부/Object Storage
- 앱스토어/플레이스토어 배포
- OCI 자동 배포
- 상세 통계 대시보드
- 유료 DB 또는 유료 스토리지
- 유료 SMS/알림톡/메일 발송

## 15. 2차 개발 범위

- Firebase Cloud Messaging 실제 푸시 알림
- PWA install prompt와 service worker 개선
- 이메일 인증
- 전화번호 인증은 비용 승인 후 검토
- 알림 주기 설정
- 미확인 일정 재알림
- 파일 첨부
- Object Storage 연동
- 운영 관리자 화면
- 상세 감사 로그 검색
- OCI 배포 자동화
- 백업 복구 리허설
- React Native 앱 전환 여부 재검토

## 16. 단계별 개발 로드맵

### 1단계: 프로젝트 구조 전환

- 기존 `index.html`, `style.css`, `app.js` 데모를 참고 기능으로 보존
- `frontend/`, `backend/`, `ops/`, `docs/` 구조 생성
- root `package.json` workspace script 구성
- 프론트엔드 Vite 설정
- 백엔드 Express 서버 설정
- health check API 작성

### 2단계: DB와 기본 API

- MySQL 선택
- DB 연결 모듈 작성
- 마이그레이션 실행 구조 작성
- branches, users, construction_types, schedule_item_types 테이블 생성
- seed 데이터 작성
- API 에러 응답 형식 통일

### 3단계: 인증과 권한

- 로그인 API 작성
- 비밀번호 해시 저장
- JWT 발급
- refresh token 저장/폐기
- 인증 미들웨어 작성
- 역할별 권한 미들웨어 작성
- 비활성 계정 접근 차단

### 4단계: 사용자와 지사 관리

- 본사 관리자 지사 관리 API
- 본사 관리자 지사장 계정 관리 API
- 지사장 직원 계정 관리 API
- 프론트엔드 관리자 화면 연결

### 5단계: 공사 종류와 일정 관리

- 공사 종류 API
- 일정 항목 API
- 공사/점포 API
- 일정 API
- 직원 배정 API
- 일정 확인 API
- 캘린더/오늘/이번주 화면 연결

### 6단계: 감사 로그와 보안 보강

- 중요 변경 작업 감사 로그 저장
- 로그인 실패 로그 저장
- API 권한 테스트
- 퇴사자 계정 차단 테스트
- 입력값 검증 강화

### 7단계: PWA와 알림 준비

- manifest 설정
- service worker 기본 구성
- device token 테이블과 API 작성
- notification 테이블과 알림 이력 API 작성
- 실제 FCM 발송은 2차로 넘기되 구조는 유지

### 8단계: 운영 준비

- `.env.example` 작성
- nginx 설정 예시 작성
- PM2 또는 systemd 실행 문서 작성
- 백업 스크립트 작성
- health check 스크립트 작성
- 배포 체크리스트 작성

## 17. Codex 구현 작업 순서

다음 순서대로 Codex에게 구현을 맡긴다.

- [ ] 현재 `cc_pda` repo에 `docs/development-spec.md`를 추가한다.
- [ ] 기존 데모 파일을 분석하고 기능 목록을 별도 메모로 정리한다.
- [ ] `frontend/`, `backend/`, `ops/` 기본 폴더 구조를 만든다.
- [ ] root `package.json`에 프론트/백엔드 실행 스크립트를 추가한다.
- [ ] React + Vite 프론트엔드 기본 앱을 구성한다.
- [ ] Express 백엔드 서버와 `/api/v1/health`를 만든다.
- [ ] OCI Always Free MySQL HeatWave를 우선 전제로 MySQL 연결 설정과 `.env.example`을 만든다.
- [ ] DB 마이그레이션 구조를 만든다.
- [ ] branches, users, construction_types, schedule_item_types 테이블을 만든다.
- [ ] projects, schedules, schedule_assignees, schedule_confirmations 테이블을 만든다.
- [ ] refresh_tokens, device_tokens, notifications, audit_logs 테이블을 만든다.
- [ ] 로그인 API를 구현한다.
- [ ] 인증/권한 미들웨어를 구현한다.
- [ ] 지사 관리 API를 구현한다.
- [ ] 사용자 계정 관리 API를 구현한다.
- [ ] 공사 종류와 일정 항목 관리 API를 구현한다.
- [ ] 공사/점포 관리 API를 구현한다.
- [ ] 일정 관리 API를 구현한다.
- [ ] 일정 배정과 일정 확인 API를 구현한다.
- [ ] 프론트엔드 로그인 화면을 API와 연결한다.
- [ ] 본사 관리자 화면을 구현한다.
- [ ] 지사장 화면을 구현한다.
- [ ] 현장직원 화면을 구현한다.
- [ ] 개발자 관리자 화면을 구현한다.
- [ ] 감사 로그 저장을 주요 API에 연결한다.
- [ ] PWA 기본 설정을 추가한다.
- [ ] 알림 DB 구조와 device token API를 구현한다.
- [ ] 기본 테스트와 smoke test를 작성한다.
- [ ] 운영용 `ops/` 파일을 작성한다.

## 18. 첫 구현 지시문 예시

다음 단계에서 Codex에게 바로 전달할 수 있는 지시문:

```text
cc_pda repo의 docs/development-spec.md를 기준으로 1단계 MVP 구현을 시작해줘.
먼저 기존 HTML/CSS/JS 데모는 보존하고, repo를 frontend/backend/ops/docs 구조로 전환해줘.
frontend는 React + Vite, backend는 Node.js + Express로 구성하고, root package.json에서 각각 실행할 수 있게 스크립트를 만들어줘.
backend에는 /api/v1/health 엔드포인트를 만들고, OCI Always Free MySQL HeatWave를 우선 전제로 한 MySQL 연결용 .env.example과 DB 모듈 기본 구조까지 준비해줘.
아직 실제 기능 구현을 넓게 하지 말고, 다음 단계에서 인증/권한/DB 마이그레이션을 붙일 수 있는 기본 뼈대를 안정적으로 만들어줘.
```
