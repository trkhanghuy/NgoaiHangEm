"use strict";

const express = require("express");
const bcrypt = require("bcryptjs");
const { pool } = require("../db");
const { requireAuth, requireRole } = require("../auth");

const router = express.Router();
router.use(requireAuth);

// ======================== M02 & M03: ADMIN ========================

router.get("/users", requireRole("admin"), async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT user_id, username, full_name, email, role_code, team_id, referee_id, is_locked, last_login_at, created_at
         FROM app_users ORDER BY user_id ASC`
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

router.post("/users", requireRole("admin"), async (req, res, next) => {
  try {
    const { username, password, fullName, role, teamId } = req.body;
    if (!username || !password || !fullName || !role) {
      return res.status(400).json({ error: "Thiếu thông tin bắt buộc." });
    }
    const hash = await bcrypt.hash(String(password), 10);
    const [result] = await pool.query(
      `INSERT INTO app_users (username, password_hash, full_name, role_code, team_id)
       VALUES (?, ?, ?, ?, ?)`,
      [String(username).trim().toLowerCase(), hash, String(fullName).trim(), role, teamId || null]
    );
    return res.status(201).json({ user_id: result.insertId });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "Tên đăng nhập đã tồn tại" });
    }
    return next(err);
  }
});

router.put("/users/:id", requireRole("admin"), async (req, res, next) => {
  try {
    const userId = Number(req.params.id);
    const { fullName, role, teamId, password } = req.body;
    if (password) {
      const hash = await bcrypt.hash(String(password), 10);
      await pool.query(
        "UPDATE app_users SET full_name = ?, role_code = ?, team_id = ?, password_hash = ? WHERE user_id = ?",
        [fullName, role, teamId || null, hash, userId]
      );
    } else {
      await pool.query(
        "UPDATE app_users SET full_name = ?, role_code = ?, team_id = ? WHERE user_id = ?",
        [fullName, role, teamId || null, userId]
      );
    }
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

router.patch("/users/:id/lock", requireRole("admin"), async (req, res, next) => {
  try {
    const userId = Number(req.params.id);
    const locked = req.body.locked ? 1 : 0;
    await pool.query("UPDATE app_users SET is_locked = ? WHERE user_id = ?", [locked, userId]);
    return res.json({ ok: true, is_locked: locked });
  } catch (err) {
    return next(err);
  }
});

router.get("/backups", requireRole("admin"), async (req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT * FROM backup_logs ORDER BY created_at DESC LIMIT 50");
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

// ======================== M04 & M06: SEASONS / REVIEW (BTC) ========================

router.get("/seasons", requireRole("btc"), async (req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT * FROM seasons ORDER BY season_id DESC");
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

router.post("/seasons", requireRole("btc"), async (req, res, next) => {
  try {
    const { name, startDate, endDate, format, maxTeams, minPlayers, maxPlayers, minAge, maxAge, allowSameCityRef } = req.body;
    const [result] = await pool.query(
      `INSERT INTO seasons (season_name, start_date, end_date, format_type, max_teams, min_players, max_players, min_age, max_age, allow_same_city_ref, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'registration_open')`,
      [name, startDate, endDate, format || "round_robin_2", maxTeams || 20, minPlayers || 11, maxPlayers || 25, minAge || 16, maxAge || 45, allowSameCityRef ? 1 : 0]
    );
    return res.status(201).json({ season_id: result.insertId });
  } catch (err) {
    return next(err);
  }
});

router.get("/registrations", requireRole("btc", "team_manager"), async (req, res, next) => {
  try {
    const seasonId = Number(req.query.seasonId) || 1;
    const [rows] = await pool.query(
      `SELECT r.*, t.team_name, s.stadium_name
         FROM team_registrations r
         JOIN teams t ON t.team_id = r.team_id
         JOIN stadiums s ON s.stadium_id = r.home_stadium_id
        WHERE r.season_id = ?
        ORDER BY r.created_at DESC`,
      [seasonId]
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

router.patch("/registrations/:id/review", requireRole("btc"), async (req, res, next) => {
  try {
    const regId = Number(req.params.id);
    const { status, reason } = req.body;
    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({ error: "Trạng thái duyệt không hợp lệ." });
    }
    if (status === "rejected" && !String(reason || "").trim()) {
      return res.status(400).json({ error: "Bắt buộc ghi lý do trả về" });
    }
    await pool.query(
      `UPDATE team_registrations
          SET status = ?, rejection_reason = ?, reviewed_by = ?, reviewed_at = NOW()
        WHERE registration_id = ?`,
      [status, status === "rejected" ? String(reason).trim() : null, req.user.sub, regId]
    );
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

// ======================== M07 & M08: SCHEDULE & REFEREES (BTC) ========================

router.put("/matches/:id/schedule", requireRole("btc"), async (req, res, next) => {
  try {
    const matchId = Number(req.params.id);
    const { kickoffTime, stadiumId, mainRefereeId, assistantRef1Id, assistantRef2Id, fourthOfficialId } = req.body;
    await pool.query(
      "CALL sp_reschedule_match(?, ?, ?, ?, ?, ?, ?)",
      [matchId, kickoffTime, stadiumId, mainRefereeId, assistantRef1Id || null, assistantRef2Id || null, fourthOfficialId || null]
    );
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

// ======================== M09–M12: TICKETS ========================

router.put("/matches/:id/ticket-sales", requireRole("btc"), async (req, res, next) => {
  try {
    const matchId = Number(req.params.id);
    const { salesOpen, salesOpenAt, salesCloseAt, prices } = req.body;
    await pool.query(
      "UPDATE matches SET ticket_sales_open = ?, sales_open_at = ?, sales_close_at = ? WHERE match_id = ?",
      [salesOpen ? 1 : 0, salesOpenAt || null, salesCloseAt || null, matchId]
    );
    if (Array.isArray(prices)) {
      for (const p of prices) {
        await pool.query(
          `INSERT INTO match_price_tiers (match_id, stand_id, price)
           VALUES (?, ?, ?)
           ON DUPLICATE KEY UPDATE price = VALUES(price)`,
          [matchId, Number(p.standId), Number(p.price)]
        );
      }
    }
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

// POST /api/admin/tickets/orders — gọi sp_create_ticket_order (chống bán trùng ghế, giữ 10 phút)
router.post("/tickets/orders", requireRole("ticket_staff"), async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { matchId, seatIds, customerId, buyerName, buyerPhone, salesChannel, payImmediately } = req.body;
    await conn.query(
      "CALL sp_create_ticket_order(?, ?, ?, ?, ?, ?, ?, ?, @oid, @ocode, @tot)",
      [
        Number(matchId),
        JSON.stringify(seatIds || []),
        customerId || null,
        buyerName || "Khách tại quầy",
        buyerPhone || null,
        salesChannel || "box_office",
        req.user.username,
        payImmediately ? 1 : 0,
      ]
    );
    const [out] = await conn.query("SELECT @oid AS orderId, @ocode AS orderCode, @tot AS totalAmount");
    return res.status(201).json(out[0]);
  } catch (err) {
    return next(err);
  } finally {
    conn.release();
  }
});

router.post("/tickets/orders/:id/pay", requireRole("ticket_staff"), async (req, res, next) => {
  try {
    await pool.query("CALL sp_confirm_order_payment(?)", [Number(req.params.id)]);
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

router.post("/tickets/orders/:id/cancel", requireRole("ticket_staff"), async (req, res, next) => {
  try {
    await pool.query("CALL sp_cancel_ticket_order(?, ?)", [Number(req.params.id), req.body.refund ? 1 : 0]);
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

router.post("/tickets/:id/refund", requireRole("ticket_staff"), async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    await conn.query("CALL sp_refund_ticket_ie103(?, ?, @refAmt, @msg)", [
      Number(req.params.id),
      req.user.username,
    ]);
    const [out] = await conn.query("SELECT @refAmt AS refundAmount, @msg AS message");
    return res.json(out[0]);
  } catch (err) {
    return next(err);
  } finally {
    conn.release();
  }
});

router.post("/tickets/checkin", requireRole("ticket_staff"), async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { ticketCode, matchId, standCode, gateName } = req.body;
    await conn.query("CALL sp_checkin_ticket_ie103(?, ?, ?, ?, ?, @ok, @msg)", [
      ticketCode,
      Number(matchId),
      standCode || "",
      gateName || "",
      req.user.username,
    ]);
    const [out] = await conn.query("SELECT @ok AS isValid, @msg AS message");
    return res.json({ isValid: Boolean(out[0].isValid), message: out[0].message });
  } catch (err) {
    return next(err);
  } finally {
    conn.release();
  }
});

// ======================== M13–M15: LINEUPS, EVENTS, CONFIRM ========================

router.post("/matches/:id/lineups", requireRole("team_manager"), async (req, res, next) => {
  try {
    const matchId = Number(req.params.id);
    const teamId = req.user.teamId || Number(req.body.teamId);
    const entries = req.body.players || [];
    for (const item of entries) {
      await pool.query(
        `INSERT INTO match_lineups (match_id, team_id, player_id, lineup_role, submitted_by)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE lineup_role = VALUES(lineup_role), submitted_by = VALUES(submitted_by)`,
        [matchId, teamId, Number(item.playerId), item.role, req.user.username]
      );
    }
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

router.post("/matches/:id/events", requireRole("official", "btc"), async (req, res, next) => {
  try {
    const matchId = Number(req.params.id);
    const { teamId, playerId, relatedPlayerId, eventType, minute, extraMinute, notes } = req.body;
    await pool.query("CALL sp_record_match_event(?, ?, ?, ?, ?, ?, ?, ?)", [
      matchId,
      Number(teamId),
      Number(playerId),
      relatedPlayerId ? Number(relatedPlayerId) : null,
      eventType,
      Number(minute),
      Number(extraMinute || 0),
      notes || null,
    ]);
    return res.status(201).json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

router.post("/matches/:id/confirm", requireRole("btc"), async (req, res, next) => {
  try {
    const [rows] = await pool.query("CALL sp_confirm_match_result(?)", [Number(req.params.id)]);
    return res.json(rows[0] ? rows[0][0] : { ok: true });
  } catch (err) {
    return next(err);
  }
});

// ======================== M16 & M17: SUMMARY & REPORTS (BTC) ========================

router.get("/reports/summary", requireRole("btc"), async (req, res, next) => {
  try {
    const seasonId = Number(req.query.seasonId) || 1;
    const [rows] = await pool.query("SELECT * FROM vw_season_summary_ie103 WHERE season_id = ?", [seasonId]);
    return res.json(rows[0] || null);
  } catch (err) {
    return next(err);
  }
});

router.get("/reports/revenue", requireRole("btc"), async (req, res, next) => {
  try {
    const seasonId = Number(req.query.seasonId) || 1;
    const [byMatch] = await pool.query("SELECT * FROM vw_ticket_revenue_summary WHERE season_id = ?", [seasonId]);
    const [byChannel] = await pool.query("CALL sp_report_revenue_by_channel(?)", [seasonId]);
    return res.json({ byMatch, byChannel: byChannel[0] || [] });
  } catch (err) {
    return next(err);
  }
});

router.get("/reports/occupancy", requireRole("btc"), async (req, res, next) => {
  try {
    const seasonId = Number(req.query.seasonId) || 1;
    const [rows] = await pool.query("SELECT * FROM vw_stadium_occupancy WHERE season_id = ?", [seasonId]);
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

router.get("/reports/cards", requireRole("btc"), async (req, res, next) => {
  try {
    const seasonId = Number(req.query.seasonId) || 1;
    const [players] = await pool.query("SELECT * FROM vw_card_statistics_players WHERE season_id = ?", [seasonId]);
    const [teams] = await pool.query("SELECT * FROM vw_card_statistics_teams WHERE season_id = ?", [seasonId]);
    return res.json({ players, teams });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
