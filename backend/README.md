# cc_pda backend

Node.js + Express API 서버이다.

현재 단계에서는 기본 서버와 health check API만 구성한다.

## Commands

```bash
npm run dev
npm run start
npm run test
```

root에서는 다음 명령으로 실행할 수 있다.

```bash
npm run dev:backend
npm run start
npm run test:backend
```

## Health check

```text
GET /api/v1/health
```

기본 실행 주소:

```text
http://127.0.0.1:3000/api/v1/health
```

## Structure

```text
backend/
  src/
    app.js
    server.js
    config/
    db/
    middlewares/
    modules/
      health/
        health.routes.js
    utils/
  migrations/
  seeds/
```

