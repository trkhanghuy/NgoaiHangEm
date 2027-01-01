"use strict";

const express = require("express");
const bcrypt = require("bcryptjs");
const { pool } = require("../db");
const { signToken, requireAuth } = require("../auth");

const router = express.Router();

// POST /api/auth/login (M01)
router.post("/login", async (req, res, next) => {
  try {
    const username = String(req.body.username || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    if (!username || !password) {
      return res.status(400).json({ error: "Vui lòng nhập tên đăng nhập và mật khẩu." });
    }

    const [rows] = await pool.query(
      `SELECT user_id, username, password_hash, full_name, role_code, team_id, is_locked
         FROM app_users WHERE username = ? LIMIT 1`,
      [username]
    );
    const user = rows[0];
    if (!user) {
      return res.status(401).json({ error: "Sai tài khoản hoặc mật khẩu" });
    }
    if (user.is_locked) {
      return res.status(403).json({ error: "Tài khoản đã bị khóa" });
    }

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) {
      return res.status(401).json({ error: "Sai tài khoản hoặc mật khẩu" });
    }

    await pool.query("UPDATE app_users SET last_login_at = NOW() WHERE user_id = ?", [user.user_id]);
    const token = signToken(user);

    return res.json({
      token,
      user: {
        id: user.user_id,
        username: user.username,
        fullName: user.full_name,
        role: user.role_code,
        teamId: user.team_id,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/auth/me
router.get("/me", requireAuth, (req, res) => {
  return res.json({ user: req.user });
});

module.exports = router;
