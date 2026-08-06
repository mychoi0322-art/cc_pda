import app from "./app.js";

const port = process.env.PORT || 4000;

const server = app.listen(port, () => {
  console.log(`cc_pda backend listening on http://127.0.0.1:${port}`);
});

const shutdown = (signal) => {
  console.log(`${signal} received. Shutting down backend server.`);
  server.close(() => {
    process.exit(0);
  });
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
