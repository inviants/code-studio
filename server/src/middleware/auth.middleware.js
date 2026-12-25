
import jwt from "jsonwebtoken";
import { query } from "../config/database.js";

export const authenticateUser = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const result = await query(
      `SELECT id, email, role, is_verified
       FROM app_users
       WHERE id = $1`,
      [decoded.id]
    );

    const user = result.rows[0];

    if (!user || !user.is_verified) {
      return res.status(401).json({
        success: false,
        message: "User not found or email not verified",
      });
    }

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role,
    };

    next();
  } catch (error) {
    console.error("Authentication error:", error.message);

    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
};

// Allow selected roles only
export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to perform this action",
      });
    }

    next();
  };
};

export const requireAdmin = authorizeRoles("admin", "super_admin");

export const requireSuperAdmin = authorizeRoles("super_admin");
