"use strict";

/**
 * Core store, RBAC matrix, seed data (bám sát "Quy trinh trang quan tri.md" - đồ án IE103)
 * và các hàm tiện ích dùng chung (toast, esc, money, QR SVG generator).
 */
window.NHEAdmin = window.NHEAdmin || {};

(function (A) {
  const STORE_KEY = "nhe-ie103-admin-v1";
  const SESSION_KEY = "nhe-ie103-session-v1";

  const ROLE_LABELS = {
    admin: "Admin hệ thống",
    btc: "Ban tổ chức (BTC)",
    team_manager: "Quản lý đội",
    official: "Trọng tài / Giám sát",
    ticket_staff: "Nhân viên vé",
  };

  // Ma trận phân quyền nằm ở A.MENUS phía dưới (bám sát Mo_ta_giao_dien_IE103.md)

  const STANDS = [
    { code: "B", name: "Khán đài Bắc",  rows: 4, cols: 10, defaultPrice: 90000 },
    { code: "N", name: "Khán đài Nam",  rows: 4, cols: 10, defaultPrice: 90000 },
    { code: "D", name: "Khán đài Đông", rows: 4, cols: 8,  defaultPrice: 150000 },
    { code: "T", name: "Khán đài Tây",  rows: 4, cols: 8,  defaultPrice: 200000 },
  ];

  const SEASON_STATUS_LABELS = {
    registration_open: "Đang mở đăng ký",
    ongoing: "Đang diễn ra",
    completed: "Đã kết thúc",
  };

  const REG_STATUS_LABELS = {
    pending: "Chờ duyệt",
    approved: "Chính thức tham gia",
    rejected: "Trả về",
  };

  const MATCH_STATUS_LABELS = {
    draft: "Lịch nháp",
    scheduled: "Đã lên lịch",
    live: "Đang diễn ra",
    submitted: "Chờ BTC xác nhận",
    finished: "Đã kết thúc",
    postponed: "Hoãn",
    cancelled: "Hủy",
  };

  function makeInitialData() {
    const teams = [
      { id: 1, code: "ARS", name: "Arsenal", city: "Hà Nội", stadium: "Sân Arsenal", coach: "HLV Nguyễn Minh" },
      { id: 2, code: "CHE", name: "Chelsea", city: "TP.HCM", stadium: "Sân Chelsea", coach: "HLV Trần Quốc" },
      { id: 3, code: "LIV", name: "Liverpool", city: "TP.HCM", stadium: "Sân Liverpool", coach: "HLV Lê Khanh" },
      { id: 4, code: "MCI", name: "Manchester City", city: "Hà Nội", stadium: "Sân Man City", coach: "HLV Phạm Đạt" },
      { id: 5, code: "MUN", name: "Manchester United", city: "Đà Nẵng", stadium: "Sân Man United", coach: "HLV Hoàng Anh" },
      { id: 6, code: "TOT", name: "Tottenham", city: "Đà Nẵng", stadium: "Sân Tottenham", coach: "HLV Vũ Long" },
    ];

    const players = [];
    const squadCount = 13;
    let pid = 1;
    teams.forEach((t) => {
      for (let n = 1; n <= squadCount; n++) {
        players.push({
          id: pid++,
          teamId: t.id,
          shirtNo: n,
          name: `Cầu thủ ${t.code} ${n}`,
          age: 18 + ((t.id * 3 + n) % 14),
          dob: `${2026 - (18 + ((t.id * 3 + n) % 14))}-06-15`,
          position: n === 1 ? "GK" : n <= 5 ? "DF" : n <= 9 ? "MF" : "FW",
        });
      }
    });

    const referees = [
      { id: 1, name: "TT Nguyễn An", city: "Huế", role: "FIFA" },
      { id: 2, name: "TT Trần Khang", city: "Cần Thơ", role: "FIFA" },
      { id: 3, name: "TT Lê Quân", city: "Hải Phòng", role: "National" },
      { id: 4, name: "TT Phạm Đạt", city: "Nghệ An", role: "National" },
      { id: 5, name: "TT Hoàng Hải", city: "Hà Nội", role: "National" },
      { id: 6, name: "TT Vũ Phúc", city: "TP.HCM", role: "National" },
      { id: 7, name: "TT Đặng Khôi", city: "Đà Nẵng", role: "Regional" },
      { id: 8, name: "TT Bùi Dũng", city: "Khánh Hòa", role: "Regional" },
    ];

    const users = [
      { id: 1, username: "admin",   password: "123", fullName: "Quản trị viên",   role: "admin",        teamId: null, locked: false },
      { id: 2, username: "btc",     password: "123", fullName: "Trưởng BTC",      role: "btc",          teamId: null, locked: false },
      { id: 3, username: "qly_ars", password: "123", fullName: "QLĐ Arsenal",     role: "team_manager", teamId: 1,    locked: false },
      { id: 4, username: "qly_che", password: "123", fullName: "QLĐ Chelsea",     role: "team_manager", teamId: 2,    locked: false },
      { id: 5, username: "giamsat", password: "123", fullName: "Giám sát trận",   role: "official",     teamId: null, locked: false },
      { id: 6, username: "nvve",    password: "123", fullName: "NV Bán & Soát vé",role: "ticket_staff", teamId: null, locked: false },
    ];

    const seasons = [
      {
        id: 1,
        name: "Ngoại hạng Em IE103 - 2026/27",
        startDate: "2026-12-20",
        endDate: "2027-02-28",
        format: "round_robin_2",
        maxTeams: 8,
        minPlayers: 11,
        maxPlayers: 25,
        minAge: 16,
        maxAge: 40,
        allowSameCityRef: false,
        yellowBanAt: 3,
        redBanMatches: 1,
        status: "ongoing",
      },
    ];

    // 4 đội đã duyệt chính thức, 1 đội đang chờ duyệt (để demo QT1), 1 đội trả về
    const registrations = [
      { id: 1, seasonId: 1, teamId: 1, coach: "HLV Nguyễn Minh", stadium: "Sân Arsenal", status: "approved", reason: "", playerIds: players.filter((p) => p.teamId === 1).map((p) => p.id) },
      { id: 2, seasonId: 1, teamId: 2, coach: "HLV Trần Quốc",   stadium: "Sân Chelsea", status: "approved", reason: "", playerIds: players.filter((p) => p.teamId === 2).map((p) => p.id) },
      { id: 3, seasonId: 1, teamId: 3, coach: "HLV Lê Khanh",    stadium: "Sân Liverpool", status: "approved", reason: "", playerIds: players.filter((p) => p.teamId === 3).map((p) => p.id) },
      { id: 4, seasonId: 1, teamId: 4, coach: "HLV Phạm Đạt",    stadium: "Sân Man City", status: "approved", reason: "", playerIds: players.filter((p) => p.teamId === 4).map((p) => p.id) },
      { id: 5, seasonId: 1, teamId: 5, coach: "HLV Hoàng Anh",   stadium: "Sân Man United", status: "pending", reason: "", playerIds: players.filter((p) => p.teamId === 5).map((p) => p.id) },
      { id: 6, seasonId: 1, teamId: 6, coach: "HLV Vũ Long",     stadium: "Sân Tottenham", status: "rejected", reason: "Cần bổ sung giấy khám sức khỏe cầu thủ.", playerIds: players.filter((p) => p.teamId === 6).map((p) => p.id) },
    ];

    // Lịch mẫu (4 đội đã duyệt: 1 vs 2, 3 vs 4 vòng 1 đã xong; vòng 2 sắp đá & mở bán vé)
    const matches = [
      {
        id: 1, seasonId: 1, round: 1, homeId: 1, awayId: 2, stadium: "Sân Arsenal",
        date: "2026-12-20", time: "16:00",
        refs: { main: 1, ar1: 2, ar2: 3, fourth: 4 },
        status: "finished", published: true,
        salesOpen: false, salesOpenAt: "2026-12-10T08:00", salesCloseAt: "2026-12-20T15:00",
        prices: { B: 90000, N: 90000, D: 150000, T: 200000 },
        homeScore: 2, awayScore: 1,
        events: [
          { id: 1, type: "goal", teamId: 1, playerId: 10, min: 18, note: "Sút xa" },
          { id: 2, type: "yellow", teamId: 2, playerId: 16, min: 35, note: "Phạm lỗi" },
          { id: 3, type: "goal", teamId: 2, playerId: 23, min: 52, note: "" },
          { id: 4, type: "red", teamId: 2, playerId: 17, min: 70, note: "Thẻ đỏ trực tiếp (sẽ bị treo giò trận kế)" },
          { id: 5, type: "goal", teamId: 1, playerId: 11, min: 82, note: "" },
        ],
        lineups: {},
        submittedBy: "giamsat", confirmedBy: "btc",
      },
      {
        id: 2, seasonId: 1, round: 1, homeId: 3, awayId: 4, stadium: "Sân Liverpool",
        date: "2026-12-20", time: "19:00",
        refs: { main: 2, ar1: 3, ar2: 4, fourth: 1 },
        status: "finished", published: true,
        salesOpen: false, salesOpenAt: "2026-12-10T08:00", salesCloseAt: "2026-12-20T18:00",
        prices: { B: 90000, N: 90000, D: 150000, T: 200000 },
        homeScore: 1, awayScore: 1,
        events: [
          { id: 6, type: "goal", teamId: 3, playerId: 36, min: 27, note: "" },
          { id: 7, type: "own_goal", teamId: 3, playerId: 30, min: 64, note: "Phản lưới nhà" },
          { id: 8, type: "yellow", teamId: 4, playerId: 43, min: 77, note: "" },
        ],
        lineups: {},
        submittedBy: "giamsat", confirmedBy: "btc",
      },
      {
        id: 3, seasonId: 1, round: 2, homeId: 2, awayId: 3, stadium: "Sân Chelsea",
        date: "2026-12-27", time: "17:00",
        refs: { main: 1, ar1: 2, ar2: 3, fourth: 4 },
        status: "scheduled", published: true,
        salesOpen: true, salesOpenAt: "2026-12-21T08:00", salesCloseAt: "2026-12-27T16:30",
        prices: { B: 100000, N: 100000, D: 160000, T: 220000 },
        homeScore: 0, awayScore: 0,
        events: [],
        lineups: {},
        submittedBy: null, confirmedBy: null,
      },
      {
        id: 4, seasonId: 1, round: 2, homeId: 4, awayId: 1, stadium: "Sân Man City",
        date: "2026-12-28", time: "19:30",
        refs: { main: 2, ar1: 3, ar2: 4, fourth: 1 },
        status: "scheduled", published: true,
        salesOpen: true, salesOpenAt: "2026-12-21T08:00", salesCloseAt: "2026-12-28T19:00",
        prices: { B: 90000, N: 90000, D: 150000, T: 200000 },
        homeScore: 0, awayScore: 0,
        events: [],
        lineups: {},
        submittedBy: null, confirmedBy: null,
      },
    ];

    // Vé mẫu để có số liệu doanh thu, khán giả và demo soát vé ngay khi đăng nhập
    const tickets = [
      { id: 1, code: "NHE-M1-B-1-1", matchId: 1, stand: "B", row: 1, col: 1, price: 90000, status: "used", buyer: "Nguyễn Minh", phone: "0901111222", holdUntil: null, createdAt: "2026-12-18T10:00:00", checkedGate: "Cổng B1", checkedAt: "2026-12-20T15:30:00" },
      { id: 2, code: "NHE-M1-T-1-1", matchId: 1, stand: "T", row: 1, col: 1, price: 200000, status: "used", buyer: "Trần Hà", phone: "0901111223", holdUntil: null, createdAt: "2026-12-18T11:00:00", checkedGate: "Cổng VIP T", checkedAt: "2026-12-20T15:40:00" },
      { id: 3, code: "NHE-M2-D-1-2", matchId: 2, stand: "D", row: 1, col: 2, price: 150000, status: "used", buyer: "Lê Nam", phone: "0901111224", holdUntil: null, createdAt: "2026-12-19T09:00:00", checkedGate: "Cổng D1", checkedAt: "2026-12-20T18:20:00" },
      { id: 4, code: "NHE-M3-T-1-1", matchId: 3, stand: "T", row: 1, col: 1, price: 220000, status: "sold", buyer: "Phạm Bảo", phone: "0901111225", holdUntil: null, createdAt: "2026-12-22T14:00:00", checkedGate: null, checkedAt: null },
      { id: 5, code: "NHE-M3-B-1-1", matchId: 3, stand: "B", row: 1, col: 1, price: 100000, status: "sold", buyer: "Đỗ Lan", phone: "0901111226", holdUntil: null, createdAt: "2026-12-22T15:00:00", checkedGate: null, checkedAt: null },
    ];

    const notifications = [
      { id: 1, targetRole: "all", title: "Công bố lịch thi đấu Vòng 1–2", body: "BTC đã công bố lịch Vòng 1 và Vòng 2 mùa giải Ngoại hạng Em IE103 - 2026/27.", at: "2026-12-19T09:00:00", by: "btc" },
      { id: 2, targetRole: "ticket_staff", title: "Mở bán vé Vòng 2", body: "Trận Chelsea vs Liverpool (27/12) và Man City vs Arsenal (28/12) đã mở bán.", at: "2026-12-21T08:05:00", by: "btc" },
    ];

    const auditLogs = [
      { id: 1, at: "2026-12-19T09:00:00", actor: "btc", action: "PUBLISH_SCHEDULE", detail: "Công bố lịch thi đấu vòng 1-2." },
      { id: 2, at: "2026-12-20T21:15:00", actor: "btc", action: "CONFIRM_RESULT", detail: "Xác nhận kết quả trận Arsenal 2-1 Chelsea & Liverpool 1-1 Man City." },
    ];

    return {
      activeSeasonId: 1,
      backupSchedule: { enabled: true, dailyTime: "03:00" },
      users,
      seasons,
      teams,
      players,
      referees,
      registrations,
      matches,
      tickets,
      checkinLogs: [],
      notifications,
      auditLogs,
      backups: [],
      seq: { user: 10, season: 2, team: 10, player: 200, reg: 10, match: 10, event: 20, ticket: 10, notif: 10, audit: 10, backup: 1, checkin: 1 },
    };
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return makeInitialData();
  }

  A.STORE_KEY = STORE_KEY;
  A.SESSION_KEY = SESSION_KEY;
  A.ROLE_LABELS = ROLE_LABELS;
  // Menu tách riêng từng mục đúng theo "Mo_ta_giao_dien_IE103.md"
  A.MENUS = [
    { key: "users",        label: "Tài khoản",          roles: ["admin"] },
    { key: "backup",       label: "Sao lưu",            roles: ["admin"] },
    { key: "seasons",      label: "Mùa giải",           roles: ["btc"] },
    { key: "review",       label: "Duyệt đội",          roles: ["btc"] },
    { key: "schedule",     label: "Lịch và trọng tài", roles: ["btc"] },
    { key: "sales_setup",  label: "Mở bán vé",          roles: ["btc"] },
    { key: "confirm",      label: "Xác nhận kết quả",   roles: ["btc"] },
    { key: "summary",      label: "Tổng kết",           roles: ["btc"] },
    { key: "reports",      label: "Báo cáo",            roles: ["btc"] },
    { key: "team_profile", label: "Hồ sơ đội",          roles: ["team_manager"] },
    { key: "lineup",       label: "Đội hình",           roles: ["team_manager"] },
    { key: "results",      label: "Diễn biến trận",     roles: ["official"] },
    { key: "ticketing",    label: "Bán vé",             roles: ["ticket_staff"] },
    { key: "refund",       label: "Hủy/hoàn vé",        roles: ["ticket_staff"] },
    { key: "checkin",      label: "Soát vé",            roles: ["ticket_staff"] },
  ];
  A.STANDS = STANDS;
  A.SEASON_STATUS_LABELS = SEASON_STATUS_LABELS;
  A.REG_STATUS_LABELS = REG_STATUS_LABELS;
  A.MATCH_STATUS_LABELS = MATCH_STATUS_LABELS;

  A.data = loadData();
  A.makeInitialData = makeInitialData;
  A.views = {};
  A.ui = {
    currentTab: "",
    selectedMatchId: 3,
    selectedStand: "B",
    selectedSeats: [],
    resultMatchId: 3,
    lineupMatchId: 3,
    pendingRestoreId: null,
  };

  A.save = () => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(A.data)); } catch (e) {}
  };

  A.getSession = () => {
    try {
      const id = Number(localStorage.getItem(SESSION_KEY));
      if (!id) return null;
      const u = A.data.users.find((x) => x.id === id && !x.locked);
      return u || null;
    } catch (e) {
      return null;
    }
  };

  A.setSession = (userId) => {
    try {
      if (userId) localStorage.setItem(SESSION_KEY, String(userId));
      else localStorage.removeItem(SESSION_KEY);
    } catch (e) {}
  };

  A.$ = (id) => document.getElementById(id);
  A.esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  A.money = (n) => Number(n || 0).toLocaleString("vi-VN") + " đ";
  A.opt = (v, l, s) => `<option value="${A.esc(v)}"${String(v) === String(s) ? " selected" : ""}>${A.esc(l)}</option>`;
  A.teamName = (id) => (A.data.teams.find((t) => t.id == id) || { name: "Đội #" + id }).name;
  A.teamObj = (id) => A.data.teams.find((t) => t.id == id);
  A.playerName = (id) => (A.data.players.find((p) => p.id == id) || { name: "CT #" + id }).name;
  A.refName = (id) => (A.data.referees.find((r) => r.id == id) || { name: "Chưa phân công" }).name;
  A.activeSeason = () => A.data.seasons.find((s) => s.id === A.data.activeSeasonId) || A.data.seasons[0];
  A.standCapacity = () => STANDS.reduce((sum, s) => sum + s.rows * s.cols, 0);

  A.toast = (msg, type = "ok") => {
    const root = A.$("toast-root");
    if (!root) return;
    const el = document.createElement("div");
    el.className = "toast " + type;
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(() => el.remove(), 3500);
  };

  // Lỗi nhập liệu hiện ngay dưới ô sai
  A.clearErrors = (form) => {
    form.querySelectorAll(".field-error").forEach((e) => e.remove());
    form.querySelectorAll(".invalid").forEach((e) => e.classList.remove("invalid"));
  };
  A.fieldError = (form, name, msg) => {
    const input = form.querySelector(`[name="${name}"]`);
    const div = document.createElement("div");
    div.className = "field-error";
    div.setAttribute("role", "alert");
    div.textContent = msg;
    if (input) {
      input.classList.add("invalid");
      (input.closest("label.field") || input.parentElement).appendChild(div);
      if (input.focus) input.focus();
    } else {
      form.appendChild(div);
    }
    return false;
  };

  A.ageOf = (p) => {
    if (!p.dob) return p.age;
    const d = new Date(p.dob);
    const n = new Date();
    let a = n.getFullYear() - d.getFullYear();
    const m = n.getMonth() - d.getMonth();
    if (m < 0 || (m === 0 && n.getDate() < d.getDate())) a--;
    return a;
  };

  A.logAudit = (action, detail) => {
    const user = A.getSession();
    A.data.auditLogs.unshift({
      id: A.data.seq.audit++,
      at: new Date().toISOString(),
      actor: user ? user.username : "system",
      action,
      detail,
    });
    if (A.data.auditLogs.length > 200) A.data.auditLogs.length = 200;
  };

  A.pushNotification = (targetRole, title, body) => {
    const user = A.getSession();
    A.data.notifications.unshift({
      id: A.data.seq.notif++,
      targetRole,
      title,
      body,
      at: new Date().toISOString(),
      by: user ? user.username : "system",
    });
  };

  // Tạo mã QR SVG deterministic từ chuỗi mã vé (không cần thư viện ngoài)
  A.qrSvg = (text, size = 76) => {
    const n = 15;
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    const isFinder = (r, c) =>
      (r < 5 && c < 5) || (r < 5 && c >= n - 5) || (r >= n - 5 && c < 5);
    const finderBit = (r, c) => {
      const lr = r >= n - 5 ? r - (n - 5) : r;
      const lc = c >= n - 5 ? c - (n - 5) : c;
      return lr === 0 || lr === 4 || lc === 0 || lc === 4 || (lr === 2 && lc === 2);
    };
    const cells = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        let on = false;
        if (isFinder(r, c)) on = finderBit(r, c);
        else {
          h = Math.imul(h ^ (r * 31 + c * 17), 1664525) + 1013904223 >>> 0;
          on = (h & 3) !== 0 && (h & 1) === 1;
        }
        if (on) cells.push(`<rect x="${c}" y="${r}" width="1" height="1"/>`);
      }
    }
    return `<svg width="${size}" height="${size}" viewBox="-1 -1 ${n + 2} ${n + 2}" style="background:#fff;border-radius:6px;flex:none" fill="#171a35" role="img" aria-label="QR ${A.esc(text)}">${cells.join("")}</svg>`;
  };
})(window.NHEAdmin);
