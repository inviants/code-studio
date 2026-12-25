
import express from "express";

import {
  getPublishedProblems,
  getProblemBySlug,
} from "../controllers/problem.controller.js";

const router = express.Router();

router.get("/", getPublishedProblems);
router.get("/:slug", getProblemBySlug);

export default router;
