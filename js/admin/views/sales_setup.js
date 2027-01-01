"use strict";

/**
 * Màn hình BTC (QT3 - Mở bán): Đặt giá theo khu ghế, khung giờ mở/đóng bán vé.
 */
(function (A) {
  A.views.sales_setup = function () {
    const season = A.activeSeason();
    const matches = A.data.matches.filter(
      (m) => m.seasonId === season.id && !["finished", "cancelled"].includes(m.status)
    );

    const cards = matches.map((m) => `
      <form data-form="save-sales-config" class="card">
        <input type="hidden" name="matchId" value="${m.id}">
        <div class="row" style="justify-content:space-between">
          <div>
            <strong>V${m.round}: ${A.esc(A.teamName(m.homeId))} vs ${A.esc(A.teamName(m.awayId))}</strong>
            <div class="mute">${m.date} ${m.time} · ${A.esc(m.stadium)}</div>
          </div>
          <span class="pill ${m.salesOpen ? "g" : ""}">${m.salesOpen ? "Đang mở bán vé" : "Đang đóng bán"}</span>
        </div>
        <div class="form-grid">
          <label class="field">Giá Bắc (đ)<input name="price_B" type="number" min="1000" step="1000" value="${m.prices.B}"></label>
          <label class="field">Giá Nam (đ)<input name="price_N" type="number" min="1000" step="1000" value="${m.prices.N}"></label>
          <label class="field">Giá Đông (đ)<input name="price_D" type="number" min="1000" step="1000" value="${m.prices.D}"></label>
          <label class="field">Giá Tây (đ)<input name="price_T" type="number" min="1000" step="1000" value="${m.prices.T}"></label>
          <label class="field">Mở bán từ<input name="salesOpenAt" type="datetime-local" value="${A.esc(m.salesOpenAt || "")}"></label>
          <label class="field">Đóng bán lúc<input name="salesCloseAt" type="datetime-local" value="${A.esc(m.salesCloseAt || "")}"></label>
        </div>
        <div class="row">
          <label class="check"><input type="checkbox" name="salesOpen" ${m.salesOpen ? "checked" : ""}> Đang mở bán vé</label>
          <button type="submit" class="hot">Lưu cấu hình vé</button>
        </div>
      </form>`).join("");

    return `
      <h3>QT3 — Mở bán & Đặt giá vé theo khu ghế</h3>
      <p class="mute">Cấu hình giá theo 4 khán đài (Bắc, Nam, Đông, Tây) và thời gian mở/đóng bán cho từng trận.</p>
      ${cards || '<div class="card mute">Không có trận sắp diễn ra để mở bán.</div>'}
    `;
  };

  A.handlers = A.handlers || {};

  A.handlers["form:save-sales-config"] = (form) => {
    const fd = new FormData(form);
    const m = A.data.matches.find((x) => x.id === Number(fd.get("matchId")));
    if (!m) return;
    const openAt = String(fd.get("salesOpenAt") || "");
    const closeAt = String(fd.get("salesCloseAt") || "");
    if (openAt && closeAt && closeAt <= openAt) {
      return A.fieldError(form, "salesCloseAt", "Thời gian đóng bán phải sau thời gian mở bán");
    }
    m.prices = {
      B: Number(fd.get("price_B")),
      N: Number(fd.get("price_N")),
      D: Number(fd.get("price_D")),
      T: Number(fd.get("price_T")),
    };
    m.salesOpenAt = openAt;
    m.salesCloseAt = closeAt;
    m.salesOpen = fd.get("salesOpen") === "on";
    A.logAudit("UPDATE_TICKET_SALES", `${m.salesOpen ? "Mở" : "Đóng"} bán vé trận #${m.id}, Tây ${A.money(m.prices.T)}.`);
    A.save();
    A.toast(`Đã lưu cấu hình vé trận #${m.id}.`);
    A.render();
  };
})(window.NHEAdmin);
