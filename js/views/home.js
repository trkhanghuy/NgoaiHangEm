"use strict";

/**
 * Tab Trang chủ.
 */
(function (app) {
  app.views = app.views || {};

  app.views["trang-chu"] = function () {
    const r = app.nextRound();
    const upcoming = app.matches
      .filter((m) => m.r == r)
      .slice(0, 5)
      .map(app.mrow)
      .join("");
    const latest = app.matches
      .filter((m) => m.done)
      .sort((a, b) => b.r - a.r)
      .slice(0, 5)
      .map(app.mrow)
      .join("");

    return `<div class="grid">
      <section class="card"><h3>Vòng ${r} sắp đá</h3>${upcoming}</section>
      <section class="card"><h3>Kết quả mới nhất</h3>${latest}</section>
    </div>
    <div class="grid">
      <section class="card"><h3>Đầu bảng</h3>${app.standings(6)}</section>
      <section class="card"><h3>Vua phá lưới</h3>${app.scorers(6)}</section>
    </div>`;
  };
})(window.NHE);
