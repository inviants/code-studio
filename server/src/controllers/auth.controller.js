
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import { query } from "../config/database.js";
import { generateOTP, verifyOTP } from "../services/otp.service.js";
import { sendOTPEmail } from "../services/email.service.js";

const createToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }

  return jwt.sign(
    {
      id: user.id,
      email: user.email,
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};

const publicUser = (user) => ({
  id: user.id,
  full_name: user.full_name,
  username: user.username ?? "",
  email: user.email,
  role: user.role,
  is_verified: user.is_verified,
  created_at: user.created_at,
});

// SIGNUP
export const signup = async (req, res) => {
  try {
    const { fullName, email, password } = req.body;

    if (!fullName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedName = fullName.trim();

    if (!normalizedName || normalizedName.length > 80) {
      return res.status(400).json({
        success: false,
        message: "Name must be between 1 and 80 characters",
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Invalid email address",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters",
      });
    }

    const existingResult = await query(
      `SELECT id, is_verified
       FROM app_users
       WHERE email = $1`,
      [normalizedEmail]
    );

    const existingUser = existingResult.rows[0];

    if (existingUser?.is_verified) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    let user;

    if (existingUser) {
      const result = await query(
        `UPDATE app_users
         SET full_name = $1,
             password_hash = $2,
             updated_at = NOW()
         WHERE id = $3
         RETURNING id, full_name, email, role`,
        [normalizedName, passwordHash, existingUser.id]
      );

      user = result.rows[0];
    } else {
      const result = await query(
        `INSERT INTO app_users
         (full_name, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, full_name, email, role`,
        [normalizedName, normalizedEmail, passwordHash]
      );

      user = result.rows[0];
    }

    const otp = generateOTP(normalizedEmail);

    await sendOTPEmail(normalizedEmail, otp);

    return res.status(201).json({
      success: true,
      message: "OTP sent to your email address",
      userId: user.id,
    });
  } catch (error) {
    console.error("Signup error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to complete signup. Please try again.",
    });
  }
};

// VERIFY EMAIL
export const verifyEmail = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: "Email and OTP are required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!verifyOTP(normalizedEmail, String(otp))) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired OTP",
      });
    }

    const result = await query(
      `UPDATE app_users
       SET is_verified = TRUE,
           updated_at = NOW()
       WHERE email = $1
         AND is_verified = FALSE
       RETURNING id, full_name, username, email,
                 role, is_verified, created_at`,
      [normalizedEmail]
    );

    const user = result.rows[0];

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found or already verified",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Email verified successfully",
      token: createToken(user),
      user: publicUser(user),
    });
  } catch (error) {
    console.error("Email verification error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to verify email",
    });
  }
};

// LOGIN
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const result = await query(
      `SELECT id, full_name, username, email,
              password_hash, role, is_verified, created_at
       FROM app_users
       WHERE email = $1`,
      [email.trim().toLowerCase()]
    );

    const user = result.rows[0];

    if (
      !user ||
      !(await bcrypt.compare(password, user.password_hash))
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (!user.is_verified) {
      return res.status(403).json({
        success: false,
        message: "Please verify your email before logging in",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token: createToken(user),
      user: publicUser(user),
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to login. Please try again.",
    });
  }
};

// GET PROFILE
export const getProfile = async (req, res) => {
  try {
    const result = await query(
      `SELECT id, full_name, username, email,
              role, is_verified, created_at
       FROM app_users
       WHERE id = $1`,
      [req.user.id]
    );

    const user = result.rows[0];

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      user: publicUser(user),
    });
  } catch (error) {
    console.error("Profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch profile",
    });
  }
};

// UPDATE PROFILE
export const updateProfile = async (req, res) => {
  try {
    const { fullName, username } = req.body;

    if (!fullName || !username) {
      return res.status(400).json({
        success: false,
        message: "Full name and username are required",
      });
    }

    const normalizedName = fullName.trim();
    const normalizedUsername = username.trim();

    if (!normalizedName || normalizedName.length > 80) {
      return res.status(400).json({
        success: false,
        message: "Name must be between 1 and 80 characters",
      });
    }

    if (!/^[a-zA-Z0-9_]{3,20}$/.test(normalizedUsername)) {
      return res.status(400).json({
        success: false,
        message:
          "Username must contain 3–20 letters, numbers or underscores",
      });
    }

    const result = await query(
      `UPDATE app_users
       SET full_name = $1,
           username = $2,
           updated_at = NOW()
       WHERE id = $3
       RETURNING id, full_name, username, email,
                 role, is_verified, created_at`,
      [normalizedName, normalizedUsername, req.user.id]
    );

    if (!result.rows[0]) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: publicUser(result.rows[0]),
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "This username is already taken",
      });
    }

    console.error("Update profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update profile",
    });
  }
};
