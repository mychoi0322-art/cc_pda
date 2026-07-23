# 스타벅스 공사 일정 관리 프로그램 설계 시방서

## 1. 문서 목적

이 문서는 현재 개발 중인 `스타벅스 공사 일정 관리 프로그램`을 다른 Codex 계정 또는 다른 개발자가 이어서 작업할 수 있도록 정리한 설계 시방서이다.

현재 버전은 HTML/CSS/JavaScript 기반의 프론트엔드 단독 데모이며, 데이터는 브라우저 `localStorage`에 저장된다. 향후 실제 업무용 시스템으로 발전시키기 위해 백엔드 서버, 데이터베이스, 모바일 앱, 알림 기능까지 확장하는 것을 목표로 한다.

## 2. 현재 프로젝트 위치

작업 폴더:

```text
C:\Users\ash_com\Documents\Codex\2026-05-25\1-2-3-4-5-vscode
```

주요 파일:

```text
index.html
style.css
app.js
```

전체 기능 USB 배포용:

```text
starbucks/
starbucks.zip
starbucks-full-portable.zip
```

보고용 축약 데모:

```text
company-report-demo/
starbucks-report-portable/
```

## 3. 현재 구현 상태

현재 메인 앱은 프론트엔드 단독 구조이다.

```text
브라우저
├─ index.html
├─ style.css
└─ app.js
   └─ localStorage 저장
```

현재 데이터 저장 키:

```text
starbucks-construction-schedules
starbucks-construction-session
starbucks-construction-done-events
```

현재 포함 기능:

- 로그인 화면
- 테스트 계정 표시 및 바로 로그인
- 본사/지역 공사팀 권한 구분
- 로그인 후 첫 화면: 오늘/이번주
- 두 번째 페이지: 월간 달력
- 세 번째 페이지: 데이터 입력
- 점포명, 주소, 공사팀, 현장담당자, 전화번호 입력
- 현장실측, 현장설명회, 착공미팅 일정 입력
- 로컬공사 시작일/종료일 입력
- 09:00부터 18:00까지 30분 단위 시간 선택
- 일정 목록 표시
- 일정 수정
- 선택 삭제
- 본사 계정은 월간 달력의 일정 클릭 시 수정 화면 이동
- 지역 공사팀은 자기 공사팀 일정만 조회/관리
- 오늘 할일 체크
- 이번주 할일 주간 캘린더 표시

## 4. 현재 테스트 계정

현재 로그인은 실제 보안 인증이 아니라 프론트엔드 데모용이다.

```text
head / 1234         : 본사 공사팀, 전체 일정 관리 가능
chungcheong / 1234 : 충청 공사팀
jeolla / 1234      : 전라 공사팀
gyeongnam / 1234   : 경남 공사팀
gyeongbuk / 1234   : 경북 공사팀
gangwon / 1234     : 강원 공사팀
```

권한 정책:

```text
본사 공사팀:
- 전체 일정 조회
- 전체 일정 등록
- 전체 일정 수정
- 전체 일정 선택 삭제
- 월간 달력 일정 클릭 수정 가능

지역 공사팀:
- 자기 공사팀 일정만 조회
- 자기 공사팀 일정만 등록
- 자기 공사팀 일정만 수정
- 자기 공사팀 일정만 선택 삭제
```

## 5. 현재 한계

현재 앱은 업무 시연 및 초기 검토용으로 적합하지만, 실제 운영에는 한계가 있다.

- 데이터가 브라우저 `localStorage`에만 저장된다.
- 같은 PC, 같은 브라우저에서만 데이터가 유지된다.
- 브라우저 저장소를 삭제하면 데이터가 사라진다.
- 여러 사용자가 같은 데이터를 동시에 공유할 수 없다.
- 실제 로그인 보안이 없다.
- 비밀번호가 코드 안에 노출되어 있다.
- 데이터 백업/복구 기능이 없다.
- 변경 이력 관리가 없다.
- 파일 첨부, 사진 첨부 기능이 없다.
- 모바일 푸시 알림 기능이 없다.
- 서버 기반 권한 검증이 없다.

## 6. 목표 시스템 구조

향후 실제 운영용 구조는 아래와 같이 분리하는 것을 권장한다.

```text
사용자
├─ 웹 브라우저
└─ 모바일 앱

프론트엔드
├─ 관리자/본사용 웹
├─ 공사팀용 웹
└─ 모바일 대응 화면

백엔드 API 서버
├─ 로그인/인증
├─ 권한 관리
├─ 일정 등록/조회/수정/삭제
├─ 오늘/이번주 할일 조회
├─ 완료 체크
├─ 알림 예약
├─ 변경 이력 관리
└─ 파일/사진 업로드

데이터베이스
├─ 사용자
├─ 공사팀
├─ 점포
├─ 공사 일정
├─ 할일 체크
├─ 알림 설정
└─ 변경 이력
```

## 7. 추천 기술 스택

### 7.1 1차 운영 전환용

현재 앱을 빠르게 운영형으로 바꾸는 단계에서는 아래 구성을 추천한다.

```text
Frontend: 기존 HTML/CSS/JavaScript 유지
Backend: Node.js + Express
DB: SQLite
```

장점:

- 기존 화면을 크게 갈아엎지 않아도 된다.
- 회사 PC 또는 내부 서버에서 실행하기 쉽다.
- SQLite는 파일 하나로 관리되어 백업이 쉽다.
- 추후 PostgreSQL/MySQL로 전환 가능하다.

### 7.2 장기 운영용

실제 다중 사용자, 모바일 앱, 알림까지 확장할 경우 아래 구성을 추천한다.

```text
Frontend Web: React 또는 Next.js
Backend: Node.js + NestJS 또는 Express
DB: PostgreSQL
Auth: JWT + Refresh Token
Push: Firebase Cloud Messaging
Mobile: React Native 또는 PWA
File Storage: 서버 로컬 저장소, NAS, S3 호환 스토리지
```

## 8. 백엔드 API 설계 초안

### 8.1 인증

```http
POST /api/auth/login
POST /api/auth/logout
GET  /api/auth/me
```

로그인 요청:

```json
{
  "loginId": "head",
  "password": "1234"
}
```

로그인 응답:

```json
{
  "token": "jwt-token",
  "user": {
    "id": 1,
    "loginId": "head",
    "name": "본사 공사팀",
    "team": "본사",
    "role": "admin"
  }
}
```

### 8.2 일정

```http
GET    /api/schedules
GET    /api/schedules/:id
POST   /api/schedules
PUT    /api/schedules/:id
DELETE /api/schedules/:id
POST   /api/schedules/bulk-delete
```

조회 정책:

```text
admin 또는 본사:
- 전체 일정 반환

지역 공사팀:
- 자기 team 일정만 반환
```

일정 생성/수정 데이터 예시:

```json
{
  "storeName": "강남대로점",
  "address": "서울 강남구 테헤란로 123",
  "team": "전라",
  "siteManager": "김담당",
  "sitePhone": "010-1234-5678",
  "surveyDate": "2026-07-20",
  "surveyTime": "09:30",
  "briefingDate": "2026-07-21",
  "briefingTime": "14:00",
  "meetingDate": "2026-07-22",
  "meetingTime": "10:00",
  "localStartDate": "2026-07-25",
  "localEndDate": "2026-07-30",
  "localTime": "09:00",
  "memo": "현장 출입 확인 필요"
}
```

### 8.3 할일 체크

```http
GET  /api/tasks/today
GET  /api/tasks/week
POST /api/tasks/:eventId/check
```

체크 요청:

```json
{
  "done": true
}
```

### 8.4 알림

```http
GET    /api/notifications
POST   /api/notifications
PUT    /api/notifications/:id
DELETE /api/notifications/:id
```

알림 예시:

```json
{
  "scheduleId": 10,
  "eventType": "survey",
  "notifyAt": "2026-07-19T09:00:00+09:00",
  "channel": "push"
}
```

## 9. DB 테이블 설계 초안

### 9.1 users

```text
id
login_id
password_hash
name
team
role
created_at
updated_at
```

role 예시:

```text
admin
team_manager
viewer
```

### 9.2 schedules

```text
id
store_name
address
team
site_manager
site_phone
survey_date
survey_time
briefing_date
briefing_time
meeting_date
meeting_time
local_start_date
local_end_date
local_time
memo
created_by
created_at
updated_at
deleted_at
```

### 9.3 task_checks

```text
id
schedule_id
event_type
event_date
checked_by
checked_at
done
```

### 9.4 notifications

```text
id
user_id
schedule_id
event_type
notify_at
channel
sent_at
status
created_at
updated_at
```

status 예시:

```text
pending
sent
failed
cancelled
```

### 9.5 audit_logs

```text
id
user_id
action
target_type
target_id
before_json
after_json
created_at
```

## 10. 프론트엔드 화면 구성

현재 화면 순서:

```text
1. 로그인
2. 오늘/이번주
3. 달력 보기
4. 데이터 입력
```

로그인 후 기본 화면:

```text
오늘/이번주
```

상단 메뉴 순서:

```text
오늘/이번주 → 달력 보기 → 데이터 입력
```

### 10.1 오늘/이번주

목적:

- 오늘 처리해야 할 업무 확인
- 이번주 업무를 주간 캘린더 형태로 확인
- 완료 체크

향후 개선:

- 담당자별 필터
- 공사팀별 필터
- 미완료만 보기
- 알림 설정 버튼

### 10.2 달력 보기

목적:

- 월간 공사 일정 확인
- 일정 종류별 색상 표시
- 본사 계정은 일정 클릭 시 수정 화면 이동

일정 색상:

```text
현장실측
현장설명회
착공미팅
로컬공사
```

향후 개선:

- 주간/월간 전환
- 공사팀 필터
- 일정 검색
- 일정 상세 팝업
- 엑셀 내보내기

### 10.3 데이터 입력

현재 입력 항목:

```text
점포명
주소
공사팀
현장담당자
현장담당자 전화번호
현장실측 일자/시간
현장설명회 일자/시간
착공미팅 일자/시간
로컬공사 시작일/종료일/시간
메모
```

관리 기능:

```text
일정 저장
수정 저장
수정 취소
초기화
선택 삭제
```

## 11. 모바일 앱 확장 방향

모바일 앱은 웹과 동일한 백엔드 API를 사용하도록 설계한다.

추천 순서:

```text
1. 현재 웹을 반응형으로 보강
2. PWA로 설치형 웹앱 구성
3. 필요 시 React Native 앱 개발
4. Firebase Cloud Messaging으로 푸시 알림 연동
```

모바일 주요 기능:

- 로그인
- 오늘 할일
- 이번주 일정
- 일정 상세 보기
- 완료 체크
- 일정 변경 알림
- 현장 사진 첨부
- 담당자 전화 바로 걸기
- 주소 지도 열기

## 12. 알림 기능 설계

알림 대상:

```text
현장실측
현장설명회
착공미팅
로컬공사 시작일
로컬공사 종료일
일정 변경
담당자 변경
```

알림 방식:

```text
웹 알림
모바일 푸시
이메일
카카오워크/슬랙 등 업무 메신저
```

1차 추천:

```text
Firebase Cloud Messaging
```

알림 예시:

```text
[현장실측 알림]
강남대로점 현장실측이 내일 09:30 예정입니다.
담당자: 김담당 / 010-1234-5678
```

## 13. 다음 개발자가 먼저 해야 할 일

우선순위 1:

```text
현재 localStorage 구조를 API 호출 구조로 분리
```

우선순위 2:

```text
Node.js + Express 서버 생성
SQLite DB 연결
```

우선순위 3:

```text
로그인 API 구현
권한별 일정 조회 구현
```

우선순위 4:

```text
프론트엔드 app.js에서 localStorage 직접 접근 제거
fetch API로 백엔드 호출
```

우선순위 5:

```text
엑셀 다운로드, 검색, 필터, 변경 이력 추가
```

## 14. 추천 폴더 구조

백엔드 전환 후 추천 구조:

```text
starbucks-construction-manager/
├─ frontend/
│  ├─ index.html
│  ├─ style.css
│  └─ app.js
├─ backend/
│  ├─ package.json
│  ├─ server.js
│  ├─ db/
│  │  ├─ database.sqlite
│  │  └─ schema.sql
│  ├─ routes/
│  │  ├─ auth.js
│  │  ├─ schedules.js
│  │  ├─ tasks.js
│  │  └─ notifications.js
│  ├─ middleware/
│  │  └─ auth.js
│  └─ services/
│     ├─ scheduleService.js
│     └─ notificationService.js
├─ docs/
│  └─ PROGRAM_SPEC.md
└─ README.md
```

## 15. 운영 시 고려사항

보안:

- 비밀번호는 반드시 해시 저장
- JWT 또는 세션 기반 인증 적용
- 서버에서 권한 검증 필수
- 삭제는 소프트 삭제 권장

백업:

- SQLite 사용 시 DB 파일 정기 백업
- PostgreSQL 사용 시 자동 백업 설정

감사 이력:

- 누가 언제 어떤 일정을 수정/삭제했는지 기록

동시 편집:

- 여러 사용자가 같은 일정을 수정할 때 충돌 방지 필요

데이터 이관:

- 기존 localStorage 데이터를 JSON으로 내보내 DB에 import하는 기능을 만들면 좋다.

## 16. Codex 이어받기용 요약 프롬프트

다른 Codex 계정에서 이어서 작업할 때 아래 문장을 사용하면 된다.

```text
이 프로젝트는 스타벅스 공사 일정 관리 웹앱입니다.
현재 HTML/CSS/JavaScript 단독 앱이고 데이터는 localStorage에 저장됩니다.
주요 파일은 index.html, style.css, app.js입니다.
현재 기능은 로그인, 본사/지역 공사팀 권한, 오늘/이번주, 월간 달력, 데이터 입력/수정, 선택 삭제, 30분 단위 시간 선택입니다.
다음 목표는 Node.js + Express + SQLite 백엔드를 추가하고, localStorage 저장을 API/DB 저장 방식으로 바꾸는 것입니다.
PROGRAM_SPEC.md를 먼저 읽고 현재 구조를 유지하면서 백엔드 전환을 진행해 주세요.
```

