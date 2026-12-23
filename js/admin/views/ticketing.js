"use strict";

/**
 * Màn hình NV vé (QT3 & QT4):
 * - Bán vé tại quầy: chọn ghế trống, giữ ghế 10 phút (có đếm ngược), thu tiền xuất mã QR
 * - Hủy & hoàn vé: kiểm tra quy tắc trước giờ đá >= 24h hoặc trận hoãn/hủy (hoặc chuyển sang trận mới)
 * - Soát vé bằng mã QR: kiểm tra tồn tại, đúng trận, đúng cổng/khán đài, chưa dùng
 */
(function (A) {
  function seatStatus(matchId, standCode, row, col) {
    const tk = A.data.tickets.find(
      (t) => t.matchId === matchId && t.stand === standCode && t.row === row && t.col === col && ["held", "sold", "used"].includes(t.status)
    );
    return tk ? tk.status : "empty";
  }

  A.views.ticketing = function () {
    A.releaseExpiredHolds();
    const season = A.activeSeason();
    const matches = A.data.matches.filter((m) => m.seasonId === season.id && m.status !== "cancelled");
    if (!matches.some((m) => m.id === A.ui.selectedMatchId) && matches[0]) {
      A.ui.selectedMatchId = matches[0].id;
    }
    const match = matches.find((m) => m.id === A.ui.selectedMatchId);
    const stand = A.STANDS.find((s) => s.code === A.ui.selectedStand) || A.STANDS[0];

    const gridRows = [];
    if (match) {
      for (let r = 1; r <= stand.rows; r++) {
        const btns = [];
        for (let c = 1; c <= stand.cols; c++) {
          const st = seatStatus(match.id, stand.code, r, c);
          const key = `${stand.code}-${r}-${c}`;
          const isSel = A.ui.selectedSeats.includes(key);
          const cls = isSel ? "selected" : st === "empty" ? "" : st;
          btns.push(`<button type="button" class="seat ${cls}" data-action="toggle-admin-seat" data-key="${key}" ${st !== "empty" ? "disabled" : ""} title="Hàng ${r} Ghế ${c} (${st})">${c}</button>`);
        }
        gridRows.push(`<div class="seat-row"><small>H${r}</small>${btns.join("")}</div>`);
      }
    }

    const matchTickets = match ? A.data.tickets.filter((t) => t.matchId === match.id) : [];
    const heldTickets = matchTickets.filter((t) => t.status === "held");
    const recentSold = matchTickets.filter((t) => ["sold", "used"].includes(t.status)).slice(-6).reverse();
    const otherMatches = A.data.matches.filter((m) => m.seasonId === season.id && m.id !== (match && match.id) && m.salesOpen && m.status === "scheduled");

    return `
      <div class="row">
        <label class="field" style="flex:1;min-width:260px">Chọn trận đấu
          <select id="tk-match-sel">
            ${matches.map((m) => A.opt(m.id, `V${m.round}: ${A.teamName(m.homeId)} vs ${A.teamName(m.awayId)} (${m.date} ${m.time}) ${m.salesOpen ? "— Mở bán" : ""}`, match && match.id)).join("")}
          </select>
        </label>
      </div>

      ${match ? `
      <div class="grid-2">
        <section class="card">
          <h3>QT3 — Bán vé tại quầy (${A.esc(stand.name)} — ${A.money(match.prices[stand.code])})</h3>
          ${!match.salesOpen ? '<div class="alert y">Trận này hiện chưa mở bán vé (BTC cấu hình ở mục Mở bán vé).</div>' : ""}
          <div class="stand-tabs">
            ${A.STANDS.map((s) => `<button type="button" class="sm ${s.code === stand.code ? "hot" : "alt"}" data-action="pick-stand" data-code="${s.code}">${s.name} (${A.money(match.prices[s.code])})</button>`).join("")}
          </div>
          <div class="seat-grid scroll">${gridRows.join("")}</div>
          <div class="mute" style="margin-bottom:10px">
            <span class="pill">Trống</span>
            <span class="pill r">Đang chọn</span>
            <span class="pill y">Đang giữ (10p)</span>
            <span class="pill">Đã bán / Đã dùng</span>
          </div>

          <form data-form="hold-seats">
            <div class="form-grid">
              <label class="field">Tên khách hàng <input name="buyer" required placeholder="Nguyễn Văn Khách"></label>
              <label class="field">Số điện thoại <input name="phone" placeholder="090..."></label>
            </div>
            <div class="row">
              <span class="mute">Đang chọn: <strong>${A.ui.selectedSeats.length}</strong> ghế</span>
              <button type="submit" class="hot" ${!match.salesOpen || !A.ui.selectedSeats.length ? "disabled" : ""}>Giữ ghế 10 phút</button>
              <button type="button" class="alt" data-action="clear-admin-seats" ${!A.ui.selectedSeats.length ? "disabled" : ""}>Bỏ chọn</button>
            </div>
          </form>

          ${heldTickets.length ? `
            <hr style="border:0;border-top:1px solid var(--line);margin:12px 0">
            <h4>Vé đang giữ chờ thu tiền (10 phút)</h4>
            <div class="scroll"><table>
              <tr><th>Ghế</th><th>Khách</th><th>Còn lại</th><th>Thao tác</th></tr>
              ${heldTickets.map((t) => {
                const leftSec = Math.max(0, Math.ceil((Date.parse(t.holdUntil) - Date.now()) / 1000));
                const mm = Math.floor(leftSec / 60);
                const ss = String(leftSec % 60).padStart(2, "0");
                return `<tr>
                  <td>${t.stand} H${t.row}-G${t.col}<br><small class="mute">${A.money(t.price)}</small></td>
                  <td>${A.esc(t.buyer)}</td>
                  <td><span class="pill y hold-timer" data-until="${t.holdUntil}">${mm}:${ss}</span></td>
                  <td>
                    <button class="sm ok" data-action="confirm-ticket-pay" data-id="${t.id}">Thu tiền & Xuất QR</button>
                    <button class="sm alt" data-action="release-ticket-hold" data-id="${t.id}">Trả ghế</button>
                  </td>
                </tr>`;
              }).join("")}
            </table></div>
          ` : ""}
        </section>

        <section class="card">
          <h3>QT4 — Soát vé bằng mã QR</h3>
          <p class="mute">Kiểm tra: vé tồn tại, đúng trận đang chọn, <strong>đúng cổng / khán đài</strong> và chưa sử dụng.</p>
          <form data-form="checkin-qr">
            <div class="form-grid">
              <label class="field">Mã vé (QR)
                <input name="code" required placeholder="vd: NHE-M3-T-1-1" value="${A.esc(recentSold[0] ? recentSold[0].code : "")}">
              </label>
              <label class="field">Cổng / Khán đài soát vé
                <select name="stand">
                  ${A.STANDS.map((s) => A.opt(s.code, `Cổng ${s.name} (${s.code})`)).join("")}
                </select>
              </label>
            </div>
            <button type="submit" class="ok">Soát vé</button>
          </form>
          <div id="checkin-result" style="margin-top:10px"></div>

          <hr style="border:0;border-top:1px solid var(--line);margin:14px 0">
          <h4>Vé đã xuất gần đây & Hủy/Hoàn vé</h4>
          ${recentSold.map((t) => `
            <div class="qr-card">
              ${A.qrSvg(t.code, 72)}
              <div style="flex:1;min-width:0">
                <div class="mono"><strong>${A.esc(t.code)}</strong></div>
                <div>${A.esc(t.buyer)} · Khán đài <strong>${t.stand}</strong> H${t.row}-G${t.col} · ${A.money(t.price)}</div>
                <div class="row" style="margin:6px 0 0">
                  <span class="pill ${t.status === "used" ? "" : "g"}">${t.status === "used" ? "Đã sử dụng" : "Đã bán"}</span>
                  ${t.status === "sold" ? `<button type="button" class="sm warn" data-action="refund-ticket" data-id="${t.id}">Hủy / Hoàn vé</button>` : ""}
                  ${t.status === "sold" && ["postponed", "cancelled"].includes(match.status) && otherMatches.length
                    ? `<button type="button" class="sm alt" data-action="transfer-ticket" data-id="${t.id}" data-to="${otherMatches[0].id}">Chuyển sang V${otherMatches[0].round}</button>`
                    : ""}
                </div>
              </div>
            </div>`).join("") || '<p class="mute">Chưa có vé đã bán cho trận này.</p>'}
        </section>
      </div>

      <section class="card">
        <h3>Nhật ký soát vé gần nhất</h3>
        <div class="scroll"><table>
          <tr><th>Thời gian</th><th>Mã vé</th><th>Cổng</th><th>Kết quả</th><th>Chi tiết</th></tr>
          ${A.data.checkinLogs.slice(0, 10).map((l) => `
            <tr>
              <td class="mute">${new Date(l.at).toLocaleString("vi-VN")}</td>
              <td class="mono">${A.esc(l.code)}</td>
              <td>${A.esc(l.gate)}</td>
              <td><span class="pill ${l.ok ? "g" : "r"}">${l.ok ? "Cho vào" : "Từ chối"}</span></td>
              <td>${A.esc(l.msg)}</td>
            </tr>`).join("") || '<tr><td colspan="5" class="mute">Chưa có lượt soát vé nào.</td></tr>'}
        </table></div>
      </section>
      ` : '<div class="card mute">Chưa có trận đấu khả dụng.</div>'}
    `;
  };

  A.handlers = A.handlers || {};

  A.handlers["change:tk-match-sel"] = (el) => {
    A.ui.selectedMatchId = Number(el.value);
    A.ui.selectedSeats = [];
    A.render();
  };

  A.handlers["click:pick-stand"] = (el) => {
    A.ui.selectedStand = el.dataset.code;
    A.render();
  };

  A.handlers["click:toggle-admin-seat"] = (el) => {
    const k = el.dataset.key;
    const idx = A.ui.selectedSeats.indexOf(k);
    if (idx >= 0) A.ui.selectedSeats.splice(idx, 1);
    else if (A.ui.selectedSeats.length >= 6) return A.toast("Tối đa 6 ghế mỗi lượt giữ.", "err");
    else A.ui.selectedSeats.push(k);
    A.render();
  };

  A.handlers["click:clear-admin-seats"] = () => {
    A.ui.selectedSeats = [];
    A.render();
  };

  A.handlers["form:hold-seats"] = (form) => {
    A.releaseExpiredHolds();
    const match = A.data.matches.find((m) => m.id === A.ui.selectedMatchId);
    if (!match || !match.salesOpen) return A.toast("Trận đấu hiện không mở bán vé.", "err");
    const fd = new FormData(form);
    const buyer = String(fd.get("buyer")).trim();
    const phone = String(fd.get("phone") || "").trim();
    const holdUntil = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    let count = 0;
    for (const key of A.ui.selectedSeats) {
      const [stand, rStr, cStr] = key.split("-");
      const row = Number(rStr);
      const col = Number(cStr);
      if (seatStatus(match.id, stand, row, col) !== "empty") continue;
      const id = A.data.seq.ticket++;
      const code = `NHE-M${match.id}-${stand}-${row}-${col}-${String(id).padStart(2, "0")}`;
      A.data.tickets.push({
        id, code, matchId: match.id, stand, row, col,
        price: match.prices[stand] || 90000,
        status: "held", buyer, phone, holdUntil,
        createdAt: new Date().toISOString(), checkedGate: null, checkedAt: null,
      });
      count++;
    }
    A.ui.selectedSeats = [];
    A.logAudit("HOLD_TICKETS", `Giữ ${count} ghế trận #${match.id} cho ${buyer} (10 phút).`);
    A.save();
    A.toast(`Đã giữ ${count} ghế trong 10 phút. Vui lòng thu tiền để xuất vé QR.`);
    A.render();
  };

  A.handlers["click:confirm-ticket-pay"] = (el) => {
    A.releaseExpiredHolds();
    const tk = A.data.tickets.find((t) => t.id === Number(el.dataset.id));
    if (!tk) return;
    if (tk.status !== "held") return A.toast("Vé đã hết hạn giữ ghế, ghế đã trở về Trống.", "err");
    tk.status = "sold";
    tk.holdUntil = null;
    A.logAudit("SELL_TICKET", `Thu tiền & xuất vé QR ${tk.code} (${A.money(tk.price)}).`);
    A.save();
    A.toast(`Đã thu tiền & xuất vé QR ${tk.code}!`);
    A.render();
  };

  A.handlers["click:release-ticket-hold"] = (el) => {
    const tk = A.data.tickets.find((t) => t.id === Number(el.dataset.id));
    if (!tk || tk.status !== "held") return;
    tk.status = "expired";
    tk.holdUntil = null;
    A.save();
    A.toast("Đã trả ghế về trạng thái Trống.");
    A.render();
  };

  A.handlers["click:refund-ticket"] = (el) => {
    const tk = A.data.tickets.find((t) => t.id === Number(el.dataset.id));
    if (!tk) return;
    const match = A.data.matches.find((m) => m.id === tk.matchId);
    const policy = A.computeRefundPolicy(tk, match);
    if (!policy.allowed) return A.toast(policy.reason, "err");
    if (!confirm(`Xác nhận hủy vé ${tk.code}?\n${policy.reason}\nSố tiền hoàn: ${A.money(policy.amount)}`)) return;
    tk.status = "refunded";
    tk.refundAmount = policy.amount;
    A.logAudit("REFUND_TICKET", `Hoàn vé ${tk.code}: ${A.money(policy.amount)} (${policy.reason}).`);
    A.save();
    A.toast(`Đã hoàn vé ${tk.code} (${A.money(policy.amount)}). Ghế đã về Trống.`);
    A.render();
  };

  A.handlers["click:transfer-ticket"] = (el) => {
    const tk = A.data.tickets.find((t) => t.id === Number(el.dataset.id));
    const toId = Number(el.dataset.to);
    if (!tk || !toId) return;
    tk.matchId = toId;
    tk.code = `NHE-M${toId}-${tk.stand}-${tk.row}-${tk.col}-T${tk.id}`;
    A.logAudit("TRANSFER_TICKET", `Chuyển vé #${tk.id} sang trận #${toId} (${tk.code}).`);
    A.save();
    A.toast(`Đã chuyển vé sang trận #${toId} — mã mới ${tk.code}.`);
    A.render();
  };

  A.handlers["form:checkin-qr"] = (form) => {
    const fd = new FormData(form);
    const code = String(fd.get("code") || "").trim().toUpperCase();
    const stand = String(fd.get("stand"));
    const matchId = A.ui.selectedMatchId;
    const tk = A.data.tickets.find((t) => t.code.toUpperCase() === code);

    let ok = false;
    let msg = "";
    if (!tk) msg = "Từ chối: Không tìm thấy mã vé trong hệ thống.";
    else if (tk.matchId !== matchId) msg = `Từ chối: Sai trận đấu (vé thuộc trận #${tk.matchId}).`;
    else if (tk.stand !== stand) msg = `Từ chối: Sai cổng/khán đài (vé thuộc khán đài ${tk.stand}, đang quét tại ${stand}).`;
    else if (tk.status === "held") msg = "Từ chối: Vé đang giữ ghế, chưa thu tiền.";
    else if (tk.status === "used") msg = "Từ chối: Vé đã được sử dụng trước đó.";
    else if (tk.status !== "sold") msg = `Từ chối: Vé không còn hiệu lực (${tk.status}).`;
    else {
      tk.status = "used";
      tk.checkedGate = `Cổng ${stand}`;
      tk.checkedAt = new Date().toISOString();
      ok = true;
      msg = `Hợp lệ — mời khán giả ${tk.buyer} vào Khán đài ${stand} (H${tk.row}-G${tk.col}).`;
    }

    A.data.checkinLogs.unshift({
      id: A.data.seq.checkin++,
      at: new Date().toISOString(),
      code, gate: `Cổng ${stand}`, ok, msg,
    });
    A.save();
    const box = A.$("checkin-result");
    A.toast(msg, ok ? "ok" : "err");
    A.render();
    if (A.$("checkin-result")) {
      A.$("checkin-result").innerHTML = `<div class="alert ${ok ? "g" : "r"}">${A.esc(msg)}</div>`;
    }
    void box;
  };
})(window.NHEAdmin);
