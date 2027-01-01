"use strict";

require("dotenv").config();
const path = require("path");
const express = require("express");
const cors = require("cors");

const { pool } = require("./db");
const authRoutes = require("./routes/auth");
const publicRoutes = require("./routes/public");
const adminRoutes = require("./routes/admin");

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(cors());
app.use(express.json({ limit: "1mb" }));

// Kiểm tra tình trạng server & kết nối MySQL
app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    return res.json({ status: "ok", db: "connected" });
  } catch (err) {
    return res.status(503).json({ status: "error", db: "disconnected", message: err.message });
  }
});

// Nhóm API
app.use("/api/auth", authRoutes);
app.use("/api/public", publicRoutes);
app.use("/api/admin", adminRoutes);

// Phục vụ luôn giao diện tĩnh (index.html, admin.html, css/, js/) từ thư mục gốc dự án
const webRoot = path.resolve(__dirname, "../..");
app.use(express.static(webRoot));

// Xử lý lỗi chung (chuyển lỗi SIGNAL SQLSTATE '45000' từ MySQL trigger/SP thành 400 Bad Request)
app.use((err, req, res, next) => {
  if (err && err.sqlState === "45000") {
    return res.status(400).json({ error: err.sqlMessage || err.message });
  }
  console.error("[API ERROR]", err);
  return res.status(500).json({ error: "Lỗi máy chủ nội bộ." });
});

app.listen(PORT, () => {
  console.log(`Ngoại hạng Em server đang chạy: http://localhost:${PORT}`);
  console.log(`  - Trang khán giả : http://localhost:${PORT}/index.html`);
  console.log(`  - Trang quản trị : http://localhost:${PORT}/admin.html`);
  console.log(`  - Health check   : http://localhost:${PORT}/api/health`);
});
