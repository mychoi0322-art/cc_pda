# 1단계 준비 작업

## 목적

0단계 점검 결과를 기준으로, 실제 프로젝트 구조 전환 전에 기존 데모 보존 방식과 생성 예정 폴더 범위를 확정한다.

## 현재 기준 상태

- 현재 프로젝트는 정적 HTML/CSS/JavaScript 데모 구조이다.
- 루트 데모 파일은 `index.html`, `style.css`, `app.js`이다.
- 추가 데모/포터블 자료는 `company-report-demo/`, `starbucks/`, `starbucks-report-portable/`, `starbucks.zip`, `starbucks-full-portable.zip`에 있다.
- 현재 repo에는 root `package.json`, `frontend/`, `backend/`, `ops/`가 없다.
- 최신 개발 기준 문서는 `docs/cc_pda(개발 시방서).md`와 `docs/명령어문서.md`이다.

## 기존 데모 보존 방식

기존 HTML/CSS/JS 데모는 삭제하지 않는다.

다음 단계에서 구조 전환을 시작할 때 권장 보존 방식은 다음과 같다.

1. 루트의 `index.html`, `style.css`, `app.js`는 새 React/Vite 앱과 충돌하므로 `legacy/root-demo/`로 복사 보존한다.
2. 이미 존재하는 `company-report-demo/`, `starbucks/`, `starbucks-report-portable/`는 원본 참고 자료로 그대로 둔다.
3. zip 파일 `starbucks.zip`, `starbucks-full-portable.zip`는 삭제하지 않고 그대로 둔다.
4. React/Vite 생성 전에는 루트 데모 파일을 바로 삭제하지 않고, 복사 보존 완료 후 다음 단계에서 이동 또는 보관 방식을 다시 확인한다.

## 생성 예정 폴더

대규모 구조 전환 단계에서 만들 예정인 폴더는 다음과 같다.

```text
cc_pda/
  legacy/
    root-demo/
  frontend/
  backend/
  ops/
  docs/
```

세부 구조는 다음 단계에서 작은 단위로 생성한다.

```text
frontend/
  src/
  public/

backend/
  src/
    config/
    db/
    middlewares/
    modules/
    utils/
  migrations/
  seeds/

ops/
```

## 변경 예정 파일 원칙

- 기존 데모 파일은 삭제하지 않는다.
- 운영 비용 0원 기준을 벗어나는 의존성이나 외부 서비스는 추가하지 않는다.
- 프레임워크 설치, 의존성 다운로드, OCI/Firebase 설정은 별도 단계에서 사용자 확인 후 진행한다.
- `docs/development-spec.md`가 필요한 경우, 다음 단계에서 `docs/cc_pda(개발 시방서).md` 기준으로 별도 생성하거나 동기화한다.

## 다음 단계 후보

다음 단계에서는 실제 파일 이동 없이 먼저 시방서 표준 경로를 정리한다.

권장 다음 명령어:

```text
docs/development-spec.md를 repo 안에 추가하거나 최신 내용으로 업데이트해줘.
무료 운영 기준이 반드시 반영되어야 해.
완료 후 파일 경로, 변경 내용, 다음 명령어를 알려줘.
```
