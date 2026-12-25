
import express from "express";

import {
  submitCode,
  getMyProgress,
  getProblemSubmissions,
  getSubmissionHistory,
  getLeaderboard,
} from "../controllers/submission.controller.js";

import { authenticateUser } from "../middleware/auth.middleware.js";

const router = express.Router();

// Public leaderboard (no login required)
router.get("/leaderboard", getLeaderboard);

router.get("/me", authenticateUser, getMyProgress);

router.get("/history", authenticateUser, getSubmissionHistory);

router.get(
  "/problem/:problemId",
  authenticateUser,
  getProblemSubmissions
);

router.post("/", authenticateUser, submitCode);

export default router;
