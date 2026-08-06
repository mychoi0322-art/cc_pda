import express from "express";
import healthRouter from "./modules/health/health.routes.js";

const app = express();

app.disable("x-powered-by");
app.use(express.json());

app.use("/api/v1/health", healthRouter);

app.use((req, res) => {
  res.status(404).json({
    status: "error",
    message: "Route not found"
  });
});

app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;

  res.status(statusCode).json({
    status: "error",
    message: statusCode === 500 ? "Internal server error" : err.message
  });
});

export default app;
