
import express from "express";

import {
  getAdminProblems,
  getAdminProblemById,
  createProblem,
  updateProblem,
  deleteProblem,
} from "../controllers/adminProblem.controller.js";

import {
  authenticateUser,
  requireAdmin,
} from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(authenticateUser, requireAdmin);

router.get("/", getAdminProblems);
router.get("/:problemId", getAdminProblemById);
router.post("/", createProblem);
router.put("/:problemId", updateProblem);
router.delete("/:problemId", deleteProblem);

export default router;
