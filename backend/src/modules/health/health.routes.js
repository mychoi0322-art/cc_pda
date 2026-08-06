import { Router } from "express";

const router = Router();

router.get("/", (req, res) => {
  res.json({
    status: "ok",
    service: "cc_pda-backend",
    version: "0.1.0",
    timestamp: new Date().toISOString()
  });
});

export default router;
