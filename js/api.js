"use strict";

/**
 * Lớp gọi API sẵn sàng để chuyển frontend (index.html / admin.html)
 * từ chế độ demo localStorage sang backend Express + MySQL khi team DB bàn giao.
 *
 * Cách bật chế độ API thật:
 *   window.NHE_CONFIG = { mode: "api", apiBase: "http://localhost:3000/api" };
 */
window.NHE_CONFIG = Object.assign(
  {
    mode: "local", // "local" | "api"
    apiBase: "/api",
    tokenKey: "nhe-ie103-jwt",
  },
  window.NHE_CONFIG || {}
);

(function (global) {
  function getToken() {
    try {
      return localStorage.getItem(global.NHE_CONFIG.tokenKey) || "";
    } catch (e) {
      return "";
    }
  }

  function setToken(token) {
    try {
      if (token) localStorage.setItem(global.NHE_CONFIG.tokenKey, token);
      else localStorage.removeItem(global.NHE_CONFIG.tokenKey);
    } catch (e) {}
  }

  async function request(method, path, body) {
    const headers = { "Content-Type": "application/json" };
    const token = getToken();
    if (token) headers.Authorization = "Bearer " + token;

    const res = await fetch(global.NHE_CONFIG.apiBase + path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || `HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  global.NHEApi = {
    isApiMode: () => global.NHE_CONFIG.mode === "api",
    getToken,
    setToken,

    // Health
    health: () => request("GET", "/health"),

    // Auth (M01)
    login: (username, password) => request("POST", "/auth/login", { username, password }),
    me: () => request("GET", "/auth/me"),

    // Public (M18)
    getStandings: (seasonId = 1) => request("GET", `/public/standings?seasonId=${seasonId}`),
    getSchedule: (round) => request("GET", round ? `/public/schedule?round=${round}` : "/public/schedule"),
    getTopScorers: (seasonId = 1, limit = 10) => request("GET", `/public/top-scorers?seasonId=${seasonId}&limit=${limit}`),
    getSuspensions: (seasonId = 1) => request("GET", `/public/suspensions?seasonId=${seasonId}`),
    getMatchSeats: (matchId) => request("GET", `/public/matches/${matchId}/seats`),

    // Admin (M02, M03)
    listUsers: () => request("GET", "/admin/users"),
    createUser: (payload) => request("POST", "/admin/users", payload),
    updateUser: (id, payload) => request("PUT", `/admin/users/${id}`, payload),
    setUserLock: (id, locked) => request("PATCH", `/admin/users/${id}/lock`, { locked }),
    listBackups: () => request("GET", "/admin/backups"),

    // BTC — Mùa giải & Duyệt đội (M04, M06)
    listSeasons: () => request("GET", "/admin/seasons"),
    createSeason: (payload) => request("POST", "/admin/seasons", payload),
    listRegistrations: (seasonId = 1) => request("GET", `/admin/registrations?seasonId=${seasonId}`),
    reviewRegistration: (id, status, reason) => request("PATCH", `/admin/registrations/${id}/review`, { status, reason }),

    // BTC — Lịch & Trọng tài (M07, M08)
    rescheduleMatch: (matchId, payload) => request("PUT", `/admin/matches/${matchId}/schedule`, payload),

    // Vé (M09–M12)
    updateTicketSales: (matchId, payload) => request("PUT", `/admin/matches/${matchId}/ticket-sales`, payload),
    createTicketOrder: (payload) => request("POST", "/admin/tickets/orders", payload),
    payTicketOrder: (orderId) => request("POST", `/admin/tickets/orders/${orderId}/pay`),
    cancelTicketOrder: (orderId, refund) => request("POST", `/admin/tickets/orders/${orderId}/cancel`, { refund }),
    refundTicket: (ticketId) => request("POST", `/admin/tickets/${ticketId}/refund`),
    checkinTicket: (payload) => request("POST", "/admin/tickets/checkin", payload),

    // Trận đấu (M13–M15)
    submitLineup: (matchId, payload) => request("POST", `/admin/matches/${matchId}/lineups`, payload),
    recordEvent: (matchId, payload) => request("POST", `/admin/matches/${matchId}/events`, payload),
    confirmResult: (matchId) => request("POST", `/admin/matches/${matchId}/confirm`),

    // Tổng kết & Báo cáo (M16, M17)
    getSummary: (seasonId = 1) => request("GET", `/admin/reports/summary?seasonId=${seasonId}`),
    getRevenue: (seasonId = 1) => request("GET", `/admin/reports/revenue?seasonId=${seasonId}`),
    getOccupancy: (seasonId = 1) => request("GET", `/admin/reports/occupancy?seasonId=${seasonId}`),
    getCards: (seasonId = 1) => request("GET", `/admin/reports/cards?seasonId=${seasonId}`),
  };
})(window);
