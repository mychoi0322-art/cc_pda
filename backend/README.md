# cc_pda backend

Node.js + Express API 서버이다.

현재 단계에서는 `/api/v1/health` 엔드포인트만 제공한다.

## 실행

```bash
npm install
npm run dev
```

root에서는 다음 명령으로 실행할 수 있다.

```bash
npm run dev:backend
```

## Health check

```bash
curl http://127.0.0.1:4000/api/v1/health
```

예정 구조:

```text
backend/
  src/
    config/
    db/
    middlewares/
    modules/
    utils/
  migrations/
  seeds/
```
