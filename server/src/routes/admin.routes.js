
import express from "express";

import {
  getAllUsers,
  updateUserRole,
} from "../controllers/admin.controller.js";

import {
  authenticateUser,
  requireSuperAdmin,
} from "../middleware/auth.middleware.js";

const router = express.Router();

// All admin management routes require Super Admin access
router.use(authenticateUser, requireSuperAdmin);

// Get all registered users
router.get("/users", getAllUsers);

// Promote or demote a user
router.patch("/users/:userId/role", updateUserRole);

export default router;
