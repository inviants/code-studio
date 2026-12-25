
import express from "express";
import { runSample } from "../controllers/run.controller.js";

const router = express.Router();

router.post("/sample", runSample);

export default router;
