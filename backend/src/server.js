import { createApp } from './app.js';

const port = Number.parseInt(process.env.PORT ?? '3000', 10);
const host = process.env.HOST ?? '127.0.0.1';

const app = createApp();

app.listen(port, host, () => {
  console.log(`cc_pda API server listening on http://${host}:${port}`);
});
