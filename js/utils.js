"use strict";

/**
 * Không gian tên chung window.NHE và các hàm tiện ích dùng lại.
 * Sử dụng classic script để chạy được cả khi mở trực tiếp bằng file:// lẫn qua HTTP server.
 */
window.NHE = window.NHE || {};

(function (app) {
  let seed = 7;

  app.$ = (id) => document.getElementById(id);
  app.money = (n) => n.toLocaleString("vi-VN") + " đ";
  app.rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  app.pick = (a) => a[Math.floor(app.rnd() * a.length)];

  app.opt = (v, l, s) =>
    `<option value="${v}"${v == s ? " selected" : ""}>${l}</option>`;

  app.esc = (s) =>
    String(s).replace(
      /[&<>"]/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]
    );

  app.say = (id, t) => {
    const el = app.$(id);
    if (el) el.textContent = t;
  };
})(window.NHE);
