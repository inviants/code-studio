
import { query } from "../config/database.js";

// GET ALL USERS
export const getAllUsers = async (req, res) => {
  try {
    const result = await query(
      `SELECT id, full_name, username, email,
              role, is_verified, created_at
       FROM app_users
       ORDER BY created_at DESC`
    );

    return res.status(200).json({
      success: true,
      users: result.rows,
    });
  } catch (error) {
    console.error("Get users error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch users",
    });
  }
};

// UPDATE USER ROLE
export const updateUserRole = async (req, res) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;

    if (!["user", "admin"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role",
      });
    }

    if (userId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: "You cannot change your own role",
      });
    }

    const result = await query(
      `UPDATE app_users
       SET role = $1, updated_at = NOW()
       WHERE id = $2
         AND role <> 'super_admin'
       RETURNING id, full_name, username, email, role`,
      [role, userId]
    );

    if (!result.rows[0]) {
      return res.status(404).json({
        success: false,
        message: "User not found or protected account",
      });
    }

    return res.status(200).json({
      success: true,
      message: `User role updated to ${role}`,
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Update role error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update user role",
    });
  }
};
