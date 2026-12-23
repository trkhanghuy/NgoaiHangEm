"use strict";

/**
 * Tab Đội và cầu thủ.
 */
(function (app) {
  app.views = app.views || {};

  app.views["cau-thu"] = function () {
    const d = app.discipline();
    const teamSel = app.state.teamSel;
    const list = app.teamP(+teamSel);
    const teamOpts = app.NAMES.map((n, i) => app.opt(i, n, teamSel)).join("");
    const rows = list
      .map(
        (p) =>
          `<tr><td>${p.no}</td><td>${app.esc(p.name)} ${
            p.u21 ? '<span class="pill">U21</span>' : ""
          }</td><td>${d[p.id].g}</td><td>${d[p.id].y}</td><td>${
            d[p.id].r
          }</td><td>${
            d[p.id].ban
              ? `<span class="pill r">Treo giò ${d[p.id].ban} trận</span>`
              : d[p.id].y == 4
                ? '<span class="pill y">Sắp bị treo giò</span>'
                : '<span class="pill g">Được thi đấu</span>'
          }</td></tr>`
      )
      .join("");

    return `<h2>Đội và cầu thủ</h2>
      <div class="row"><select id="team" aria-label="Đội">${teamOpts}</select></div>
      <div class="card scroll"><table><tr><th>Số</th><th>Cầu thủ</th><th>Bàn</th><th>Vàng</th><th>Đỏ</th><th>Tình trạng</th></tr>${rows}</table></div>`;
  };
})(window.NHE);
