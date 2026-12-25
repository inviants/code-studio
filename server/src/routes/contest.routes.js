
import express from "express";

import {
  getContests,
  getContestById,
  createContest,
  updateContest,
  deleteContest,
  joinContest,
  getMyContestRegistrations,
  getContestParticipants,
  getContestLeaderboard,
} from "../controllers/contest.controller.js";

import {
  authenticateUser,
  requireAdmin,
} from "../middleware/auth.middleware.js";

const router = express.Router();

// Authenticated contest listing
router.get("/", authenticateUser, getContests);

// Get contests registered by the logged-in user
router.get(
  "/my-registrations",
  authenticateUser,
  getMyContestRegistrations
);

// Contest leaderboard
router.get("/:contestId/leaderboard", getContestLeaderboard);

// Contest participants (Admin/Super Admin only)
router.get(
  "/:contestId/participants",
  authenticateUser,
  requireAdmin,
  getContestParticipants
);

// Contest details require login
router.get("/:contestId", authenticateUser, getContestById);

// Student joins using access code
router.post("/join", authenticateUser, joinContest);

// Admin and Super Admin routes
router.post("/", authenticateUser, requireAdmin, createContest);
router.patch("/:contestId", authenticateUser, requireAdmin, updateContest);
router.delete("/:contestId", authenticateUser, requireAdmin, deleteContest);

export default router;
