
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import helmet from "helmet";

import authRoutes from "./routes/auth.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import adminProblemRoutes from "./routes/adminProblem.routes.js";
import submissionRoutes from "./routes/submission.routes.js";
import runRoutes from "./routes/run.routes.js";
import problemRoutes from "./routes/problem.routes.js";
import contestRoutes from "./routes/contest.routes.js";

import { pool } from "./config/database.js";

dotenv.config();

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: [
      "https://enriched-sandybrown-goshawk-90.hostingersite.com",
    ],
    credentials: true,
  })
);

app.use(express.json({ limit: "100kb" }));

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Code Studio API is running!",
  });
});

app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");

    res.json({
      success: true,
      message: "Server and PostgreSQL are connected",
      database: "connected",
    });
  } catch (error) {
    console.error("Database health check failed:", error);

    res.status(503).json({
      success: false,
      message: "Database connection failed",
      database: "disconnected",
    });
  }
});

app.use("/api/auth", authRoutes);

// Admin problem routes: admin and super_admin
app.use("/api/admin/problems", adminProblemRoutes);

// Admin management routes: super_admin only
app.use("/api/admin", adminRoutes);

app.use("/api/problems", problemRoutes);
app.use("/api/submissions", submissionRoutes);
app.use("/api/run", runRoutes);
app.use("/api/contests", contestRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found",
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Code Studio server running on port ${PORT}`);
});