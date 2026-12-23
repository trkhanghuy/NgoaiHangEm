"use strict";

/**
 * Controller chính của trang quản trị IE103:
 * - Đăng nhập & phân quyền menu theo vai trò
 * - Router tab & delegation sự kiện
 * - Bộ đếm thời gian giữ ghế 10 phút & thông báo
 */
(function (A) {
  function allowedMenus(user) {
    return A.MENUS.filter((m) => m.roles.includes(user.role));
  }

  function renderLogin() {
    const quickBtns = A.data.users.map((u) => `
      <button type="button" class="demo-btn" data-action="quick-login" data-user="${A.esc(u.username)}">
        <strong>${A.esc(A.ROLE_LABELS[u.role])}</strong>
        <span class="mono">${A.esc(u.username)}</span> / 123
      </button>`).join("");

    A.$("app").innerHTML = `
      <div class="login-wrap">
        <div class="login-card">
          <div class="login-logo">NGOẠI HẠNG <b>EM</b></div>
          <p class="mute" style="margin-bottom:16px">Trang quản trị giải đấu — bám sát đặc tả <strong>Quy trình trang quản trị (IE103)</strong>.</p>
          <form data-form="login">
            <label class="field" style="margin-bottom:10px">Tên đăng nhập
              <input name="username" required placeholder="admin / btc / qly_ars / giamsat / nvve">
            </label>
            <label class="field" style="margin-bottom:14px">Mật khẩu
              <input name="password" type="password" required placeholder="Nhập mật khẩu (demo: 123)">
            </label>
            <button type="submit" class="hot" style="width:100%">Đăng nhập</button>
          </form>
          <div style="margin-top:18px;border-top:1px solid var(--line);padding-top:12px">
            <div class="mute">Đăng nhập nhanh theo vai trò (demo):</div>
            <div class="demo-accounts">${quickBtns}</div>
          </div>
          <div style="margin-top:14px;text-align:center">
            <a href="index.html" class="mute">← Quay về trang công khai dành cho khán giả</a>
          </div>
        </div>
      </div>`;
  }

  A.render = function () {
    const user = A.getSession();
    if (!user) return renderLogin();

    const menus = allowedMenus(user);
    if (!menus.some((m) => m.key === A.ui.currentTab)) {
      A.ui.currentTab = menus[0].key;
    }

    const season = A.activeSeason();
    const myNotifs = A.data.notifications.filter(
      (n) => n.targetRole === "all" || n.targetRole === user.role
    ).slice(0, 3);

    const activeMenu = menus.find((m) => m.key === A.ui.currentTab);
    const bodyHtml = A.views[A.ui.currentTab] ? A.views[A.ui.currentTab]() : "<p>Đang phát triển...</p>";

    A.$("app").innerHTML = `
      <div class="shell">
        <aside class="sidebar">
          <div class="brand">NGOẠI HẠNG <b>EM</b><small>Trang quản trị IE103</small></div>
          <nav class="side-nav">
            ${menus.map((m) => `<a href="#${m.key}" data-action="nav" data-tab="${m.key}" class="${m.key === A.ui.currentTab ? "on" : ""}">${A.esc(m.label)}</a>`).join("")}
          </nav>
          <div class="side-foot">
            <div class="user-chip">
              <strong>${A.esc(user.fullName)}</strong>
              <span>${A.esc(A.ROLE_LABELS[user.role])}</span>
            </div>
            <a href="index.html" class="btn-link alt" style="background:rgba(255,255,255,.12);color:#fff">Trang khán giả</a>
            <button type="button" class="alt" data-action="logout" style="background:rgba(255,255,255,.15);color:#fff;border:0">Đăng xuất</button>
          </div>
        </aside>
        <main class="content">
          <div class="topbar">
            <div>
              <h1 style="margin:0">${A.esc(activeMenu ? activeMenu.label : "")}</h1>
              <div class="mute">Vai trò hiện tại chỉ hiển thị các chức năng được phép theo ma trận phân quyền.</div>
            </div>
            <div class="row" style="margin:0">
              <span class="season-tag">🏆 ${A.esc(season.name)} · <span class="pill ${season.status === "completed" ? "" : "g"}">${A.SEASON_STATUS_LABELS[season.status]}</span></span>
            </div>
          </div>

          <div class="flow-strip">
            <span class="flow-step ${A.ui.currentTab === "seasons" ? "active" : ""}">QT1 Tạo mùa & Duyệt đội</span>
            <span class="flow-step ${A.ui.currentTab === "schedule" ? "active" : ""}">QT2 Lịch & Trọng tài</span>
            <span class="flow-step ${A.ui.currentTab === "sales_setup" || A.ui.currentTab === "ticketing" ? "active" : ""}">QT3–4 Bán & Soát vé QR</span>
            <span class="flow-step ${A.ui.currentTab === "teams" || A.ui.currentTab === "results" ? "active" : ""}">QT5 Đội hình & Kết quả</span>
            <span class="flow-step ${A.ui.currentTab === "reports" ? "active" : ""}">QT6 Tổng kết mùa</span>
          </div>

          ${myNotifs.length ? `
            <div class="card" style="padding:10px 14px;background:#faf8ff">
              <div class="mute" style="font-weight:600;margin-bottom:4px">Thông báo mới nhất</div>
              ${myNotifs.map((n) => `<div style="font-size:12.5px">• <strong>${A.esc(n.title)}:</strong> ${A.esc(n.body)}</div>`).join("")}
            </div>` : ""}

          ${bodyHtml}
        </main>
      </div>`;
  };

  A.handlers = A.handlers || {};

  A.handlers["form:login"] = (form) => {
    const fd = new FormData(form);
    const username = String(fd.get("username") || "").trim().toLowerCase();
    const password = String(fd.get("password") || "");
    const u = A.data.users.find((x) => x.username === username);
    if (!u || u.password !== password) {
      return A.toast("Sai tài khoản hoặc mật khẩu.", "err");
    }
    if (u.locked) {
      return A.toast("Tài khoản đã bị khóa. Vui lòng liên hệ Admin.", "err");
    }
    A.setSession(u.id);
    A.ui.currentTab = "";
    A.toast(`Xin chào ${u.fullName} (${A.ROLE_LABELS[u.role]}).`);
    A.render();
  };

  A.handlers["click:quick-login"] = (el) => {
    const u = A.data.users.find((x) => x.username === el.dataset.user);
    if (!u) return;
    if (u.locked) return A.toast("Tài khoản đã bị khóa.", "err");
    A.setSession(u.id);
    A.ui.currentTab = "";
    A.toast(`Đăng nhập: ${A.ROLE_LABELS[u.role]}.`);
    A.render();
  };

  A.handlers["click:logout"] = () => {
    A.setSession(null);
    A.ui.currentTab = "";
    A.render();
  };

  A.handlers["click:nav"] = (el) => {
    A.ui.currentTab = el.dataset.tab;
    location.hash = "#" + el.dataset.tab;
    A.render();
  };

  // Global event delegation
  document.addEventListener("submit", (e) => {
    const form = e.target.closest("form[data-form]");
    if (!form) return;
    e.preventDefault();
    const key = "form:" + form.dataset.form;
    if (A.handlers[key]) A.handlers[key](form);
  });

  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-action]");
    if (!el) return;
    if (el.tagName === "A") e.preventDefault();
    const key = "click:" + el.dataset.action;
    if (A.handlers[key]) A.handlers[key](el);
  });

  document.addEventListener("change", (e) => {
    const key = "change:" + e.target.id;
    if (A.handlers[key]) A.handlers[key](e.target);
  });

  // Cập nhật đồng hồ giữ ghế 10 phút mỗi giây
  setInterval(() => {
    if (A.releaseExpiredHolds() && A.ui.currentTab === "ticketing") {
      A.toast("Một số ghế đã hết hạn giữ 10 phút và quay về Trống.");
      A.render();
      return;
    }
    document.querySelectorAll(".hold-timer").forEach((el) => {
      const leftSec = Math.max(0, Math.ceil((Date.parse(el.dataset.until) - Date.now()) / 1000));
      el.textContent = `${Math.floor(leftSec / 60)}:${String(leftSec % 60).padStart(2, "0")}`;
    });
  }, 1000);

  // Khởi động từ hash nếu có
  const initialHash = location.hash.slice(1);
  if (initialHash) A.ui.currentTab = initialHash;
  A.render();
})(window.NHEAdmin);
