"use strict";

/**
 * Tab Mua vé và soát vé tại cổng.
 */
(function (app) {
  app.views = app.views || {};

  app.views["ve"] = function () {
    const up = app.matches.filter((m) => !m.done).slice(0, 20);
    if (!up.some((m) => m.id == app.state.seatMatch)) {
      app.state.seatMatch = (up[0] || { id: 0 }).id;
    }
    const matchOpts = up
      .map((m) => app.opt(m.id, app.mlabel(m) + " · " + m.date, app.state.seatMatch))
      .join("");
    const standOpts = ["Bắc", "Nam", "Đông", "Tây"]
      .map((s) => app.opt(s, "Khán đài " + s))
      .join("");

    return `<div class="row">
        <select id="sm" aria-label="Trận">${matchOpts}</select>
        <select id="stand" aria-label="Khán đài">${standOpts}</select>
        <button class="alt" id="auto">Chọn 1 ghế trống</button>
      </div>
      <p class="mute">Kéo để xoay, lăn chuột để phóng to, bấm vào ghế để chọn. Xám: đã bán. Đỏ: đang chọn. Giá: Bắc và Nam 90.000 đ, Đông 150.000 đ, Tây 200.000 đ.</p>
      <div class="grid">
        <section class="card">
          <h3>Giỏ vé</h3>
          <div id="cart"></div>
          <div class="row">
            <select id="chan" aria-label="Kênh bán">${app.opt("Trực tuyến", "Trực tuyến") + app.opt("Tại quầy", "Tại quầy")}</select>
            <button class="hot" id="buy">Thanh toán thử</button>
          </div>
          <div id="buyMsg" class="mute" role="status"></div>
        </section>
        <section class="card">
          <h3>Soát vé tại cổng</h3>
          <p class="mute">Cổng của trận đang chọn ở trên.</p>
          <div class="row">
            <input id="code" placeholder="Mã vé" aria-label="Mã vé">
            <button id="check">Soát vé</button>
          </div>
          <div id="chk" role="status"></div>
          <h3>Vé đã mua</h3>
          <div class="scroll" id="mine"></div>
        </section>
      </div>`;
  };
})(window.NHE);
