"use strict";

require("dotenv").config();
const bcrypt = require("bcryptjs");
const { pool } = require("./db");

// Tạo 6 tài khoản demo IE103 với mật khẩu được băm bcrypt (mật khẩu demo: 123)
// Đổi mật khẩu trước khi triển khai thật!
const DEMO_USERS = [
  { username: "admin",   fullName: "Quản trị viên",    role: "admin",        teamId: null },
  { username: "btc",     fullName: "Trưởng BTC",       role: "btc",          teamId: null },
  { username: "qly_ars", fullName: "QLĐ Arsenal",      role: "team_manager", teamId: 1 },
  { username: "qly_che", fullName: "QLĐ Chelsea",      role: "team_manager", teamId: 2 },
  { username: "giamsat", fullName: "Giám sát trận",    role: "official",     teamId: null },
  { username: "nvve",    fullName: "NV Bán & Soát vé", role: "ticket_staff", teamId: null },
];

async function run() {
  const defaultPass = process.env.DEMO_PASSWORD || "123";
  const hash = await bcrypt.hash(defaultPass, 10);

  for (const u of DEMO_USERS) {
    await pool.query(
      `INSERT IGNORE INTO app_users (username, password_hash, full_name, role_code, team_id, is_locked)
       VALUES (?, ?, ?, ?, ?, 0)`,
      [u.username, hash, u.fullName, u.role, u.teamId]
    );
    console.log(`OK: ${u.username} (${u.role})`);
  }

  await pool.end();
  console.log("Hoàn tất seed app_users.");
}

run().catch((err) => {
  console.error("Seed lỗi:", err.message);
  process.exit(1);
});
