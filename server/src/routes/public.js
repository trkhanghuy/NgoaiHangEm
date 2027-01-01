"use strict";

const express = require("express");
const { pool } = require("../db");

const router = express.Router();

// GET /api/public/standings?seasonId=1
router.get("/standings", async (req, res, next) => {
  try {
    const seasonId = Number(req.query.seasonId) || 1;
    const [rows] = await pool.query(
      "SELECT * FROM vw_standings WHERE season_id = ? ORDER BY rank_position ASC",
      [seasonId]
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

// GET /api/public/schedule?round=3
router.get("/schedule", async (req, res, next) => {
  try {
    const round = req.query.round ? Number(req.query.round) : null;
    const [rows] = round
      ? await pool.query(
          "SELECT * FROM vw_match_schedule_details WHERE round_no = ? ORDER BY kickoff_time, match_id",
          [round]
        )
      : await pool.query(
          "SELECT * FROM vw_match_schedule_details ORDER BY round_no, kickoff_time, match_id"
        );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

// GET /api/public/top-scorers?seasonId=1&limit=10
router.get("/top-scorers", async (req, res, next) => {
  try {
    const seasonId = Number(req.query.seasonId) || 1;
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const [rows] = await pool.query(
      "SELECT * FROM vw_top_scorers WHERE season_id = ? ORDER BY goals DESC, penalty_goals ASC, full_name ASC LIMIT ?",
      [seasonId, limit]
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

// GET /api/public/suspensions?seasonId=1
router.get("/suspensions", async (req, res, next) => {
  try {
    const seasonId = Number(req.query.seasonId) || 1;
    const [rows] = await pool.query(
      "SELECT * FROM vw_suspended_players WHERE season_id = ?",
      [seasonId]
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

// GET /api/public/matches/:id/seats — trạng thái ghế của 1 trận để vẽ sơ đồ
router.get("/matches/:id/seats", async (req, res, next) => {
  try {
    const matchId = Number(req.params.id);
    const [rows] = await pool.query(
      `SELECT
          s.seat_id, sd.stand_code, sd.stand_name, s.row_num, s.col_num, s.seat_label, s.seat_type,
          COALESCE(mpt.price, sd.base_price) AS price,
          CASE
            WHEN tk.ticket_status = 'used'  THEN 'used'
            WHEN tk.ticket_status = 'valid' THEN 'sold'
            WHEN tk.ticket_status = 'held'  THEN 'held'
            ELSE 'empty'
          END AS seat_status
        FROM matches m
        JOIN stands sd ON sd.stadium_id = m.stadium_id
        JOIN seats s   ON s.stand_id    = sd.stand_id AND s.is_active = 1
        LEFT JOIN match_price_tiers mpt ON mpt.match_id = m.match_id AND mpt.stand_id = sd.stand_id
        LEFT JOIN tickets tk ON tk.match_id = m.match_id AND tk.active_seat_lock = s.seat_id
       WHERE m.match_id = ?
       ORDER BY sd.stand_code, s.row_num, s.col_num`,
      [matchId]
    );
    return res.json(rows);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
