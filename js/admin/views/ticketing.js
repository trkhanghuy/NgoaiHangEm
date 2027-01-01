"use strict";

/**
 * M10 Bán vé tại quầy (NV vé): sơ đồ ghế xanh/vàng/xám, giữ 10 phút đếm ngược, Xác nhận thu tiền, Hủy giữ.
 * M11 Hủy và hoàn vé (NV vé): tìm vé theo mã, chính sách 24h, trận hoãn/hủy chọn Hoàn tiền hoặc Đổi sang ngày mới.
 * M12 Soát vé (NV vé): chọn trận và cổng, nhập/quét QR, kết quả nền xanh/đỏ rõ lý do.
 */
(function (A) {
  function seatStatus(matchId, standCode, row, col) {
    const tk = A.data.tickets.find(
      (t) =>
        t.matchId === matchId &&
        t.stand === standCode &&
        t.row === row &&
        t.col === col &&
        ["held", "sold", "used"].includes(t.status)
    );
    return tk ? tk.status : "empty";
  }

  // M10: Bán vé tại quầy
  A.views.ticketing = function () {
    A.releaseExpiredHolds();
    const season = A.activeSeason();
    const matches = A.data.matches.filter(
      (m) => m.seasonId === season.id && m.status !== "cancelled"
    );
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
          const label =
            st === "empty" ? "Trống" : st === "held" ? "Đang giữ" : st === "used" ? "Đã dùng" : "Đã bán";
          btns.push(
            `<button type="button" class="seat ${cls}" data-action="toggle-admin-seat" data-key="${key}" ${st !== "empty" ? "disabled" : ""} title="Hàng ${r}, ghế ${c} — ${label}">${c}</button>`
          );
        }
        gridRows.push(`<div class="seat-row"><small>H${r}</small>${btns.join("")}</div>`);
      }
    }

    const matchTickets = match ? A.data.tickets.filter((t) => t.matchId === match.id) : [];
    const heldTickets = matchTickets.filter((t) => t.status === "held");
    const recentSold = matchTickets
      .filter((t) => ["sold", "used"].includes(t.status))
      .slice(-6)
      .reverse();

    return `
      <section class="card">
        <label class="field" style="max-width:520px">Trận đấu
          <select id="tk-match-sel">
            ${matches
              .map((m) =>
                A.opt(
                  m.id,
                  `V${m.round}: ${A.teamName(m.homeId)} – ${A.teamName(m.awayId)} (${m.date} ${m.time})${m.salesOpen ? " · Đang mở bán" : ""}`,
                  match && match.id
                )
              )
              .join("")}
          </select>
        </label>
      </section>

      ${
        match
          ? `
      <div class="grid-2">
        <section class="card">
          <h3>Sơ đồ ghế — ${A.esc(stand.name)}</h3>
          ${
            !match.salesOpen
              ? '<div class="alert y">Trận này chưa mở bán vé. BTC bật mở bán ở mục Mở bán vé.</div>'
              : ""
          }
          <div class="stand-tabs">
            ${A.STANDS.map(
              (s) =>
                `<button type="button" class="sm ${s.code === stand.code ? "hot" : "alt"}" data-action="pick-stand" data-code="${s.code}">${s.name} · ${A.money(match.prices[s.code])}</button>`
            ).join("")}
          </div>
          <div class="seat-grid scroll">${gridRows.join("")}</div>
          <div class="legend-row">
            <span class="legend-item"><i class="sw empty"></i>Trống</span>
            <span class="legend-item"><i class="sw selected"></i>Đang chọn</span>
            <span class="legend-item"><i class="sw held"></i>Đang giữ (10 phút)</span>
            <span class="legend-item"><i class="sw sold"></i>Đã bán</span>
          </div>

          <form data-form="hold-seats">
            <div class="form-grid">
              <label class="field">Tên khách hàng<input name="buyer" placeholder="Nguyễn Văn Minh"></label>
              <label class="field">Số điện thoại<input name="phone" placeholder="0901234567"></label>
            </div>
            <div class="row">
              <span class="mute">Đã chọn <strong>${A.ui.selectedSeats.length}</strong> ghế · tối đa 6 ghế/lượt</span>
              <button type="submit" class="hot" ${!match.salesOpen || !A.ui.selectedSeats.length ? "disabled" : ""}>Giữ ghế 10 phút</button>
              <button type="button" class="alt" data-action="clear-admin-seats" ${!A.ui.selectedSeats.length ? "disabled" : ""}>Bỏ chọn</button>
            </div>
          </form>
        </section>

        <section class="card">
          <h3>Đang giữ chờ thu tiền (${heldTickets.length})</h3>
          ${
            heldTickets.length
              ? `<div class="scroll"><table>
              <tr><th>Ghế</th><th>Khách</th><th>Còn lại</th><th></th></tr>
              ${heldTickets
                .map((t) => {
                  const leftSec = Math.max(
                    0,
                    Math.ceil((Date.parse(t.holdUntil) - Date.now()) / 1000)
                  );
                  const mm = Math.floor(leftSec / 60);
                  const ss = String(leftSec % 60).padStart(2, "0");
                  return `<tr>
                    <td>${t.stand} H${t.row}-G${t.col}<br><span class="mute">${A.money(t.price)}</span></td>
                    <td>${A.esc(t.buyer)}</td>
                    <td><span class="pill y hold-timer" data-until="${t.holdUntil}">${mm}:${ss}</span></td>
                    <td>
                      <div class="row" style="margin:0">
                        <button type="button" class="sm ok" data-action="confirm-ticket-pay" data-id="${t.id}">Xác nhận thu tiền</button>
                        <button type="button" class="sm alt" data-action="release-ticket-hold" data-id="${t.id}">Hủy giữ</button>
                      </div>
                    </td>
                  </tr>`;
                })
                .join("")}
            </table></div>`
              : '<p class="mute">Chưa có ghế nào đang giữ.</p>'
          }

          <hr class="sep">
          <h3>Vé vừa xuất</h3>
          ${
            recentSold
              .map(
                (t) => `
            <div class="qr-card">
              ${A.qrSvg(t.code, 68)}
              <div style="flex:1;min-width:0">
                <div class="mono"><strong>${A.esc(t.code)}</strong></div>
                <div>${A.esc(t.buyer)} · Khán đài ${t.stand} H${t.row}-G${t.col} · ${A.money(t.price)}</div>
                <span class="pill ${t.status === "used" ? "" : "g"}">${t.status === "used" ? "Đã sử dụng" : "Đã bán"}</span>
              </div>
            </div>`
              )
              .join("") || '<p class="mute">Chưa có vé đã bán cho trận này.</p>'
          }
        </section>
      </div>`
          : '<section class="card"><p class="mute">Chưa có trận đấu khả dụng.</p></section>'
      }
    `;
  };

  // M11: Hủy và hoàn vé
  A.views.refund = function () {
    const q = (A.ui.refundQ || "").trim().toUpperCase();
    const season = A.activeSeason();
    const found = q
      ? A.data.tickets.filter((t) => t.code.toUpperCase().includes(q))
      : A.data.tickets.filter((t) => ["sold", "refunded"].includes(t.status)).slice(-12).reverse();

    const rows = found
      .map((t) => {
        const m = A.data.matches.find((x) => x.id === t.matchId);
        const policy = A.computeRefundPolicy(t, m);
        const isPostponed = m && ["postponed", "cancelled"].includes(m.status);
        const altMatches = isPostponed
          ? A.data.matches.filter(
              (x) =>
                x.seasonId === season.id &&
                x.id !== m.id &&
                x.status === "scheduled"
            )
          : [];

        return `
          <tr>
            <td class="mono"><strong>${A.esc(t.code)}</strong><br><span class="mute">${A.esc(t.buyer)}</span></td>
            <td>${m ? `V${m.round}: ${A.teamName(m.homeId)} – ${A.teamName(m.awayId)}<br><span class="mute">${m.date} ${m.time} · ${A.MATCH_STATUS_LABELS[m.status]}</span>` : "—"}</td>
            <td>Khán đài ${t.stand} H${t.row}-G${t.col}<br><span class="mute">${A.money(t.price)}</span></td>
            <td>
              ${
                t.status === "sold"
                  ? `<strong>${A.money(policy.amount)}</strong><br><span class="mute">${A.esc(policy.reason)}</span>`
                  : t.status === "refunded"
                    ? `<span class="pill">Đã hoàn ${A.money(t.refundAmount || 0)}</span>`
                    : `<span class="pill">${A.esc(t.status)}</span>`
              }
            </td>
            <td>
              ${
                t.status === "sold"
                  ? `<div class="row" style="margin:0">
                      <button type="button" class="sm warn" data-action="refund-ticket" data-id="${t.id}" ${policy.allowed ? "" : "disabled"}>Hoàn tiền</button>
                      ${
                        isPostponed && altMatches.length
                          ? `<button type="button" class="sm alt" data-action="transfer-ticket" data-id="${t.id}" data-to="${altMatches[0].id}">Đổi sang ngày mới</button>`
                          : ""
                      }
                    </div>`
                  : "—"
              }
            </td>
          </tr>`;
      })
      .join("");

    return `
      <section class="card">
        <h3>Tìm vé theo mã</h3>
        <form data-form="refund-search" class="filters">
          <label class="field" style="min-width:260px">Mã vé
            <input name="q" value="${A.esc(A.ui.refundQ || "")}" placeholder="vd: NHE-M3-T-1-1">
          </label>
          <button type="submit" class="hot">Tìm vé</button>
          ${q ? '<button type="button" class="alt" data-action="refund-clear">Hiện gần đây</button>' : ""}
        </form>
        <p class="mute">Khách được hủy trước giờ đá ít nhất 24 giờ (hoàn 80%). Trận hủy hoặc hoãn: hoàn 100% hoặc đổi sang ngày mới.</p>
      </section>

      <section class="card">
        <h3>${q ? `Kết quả tìm "${A.esc(q)}" (${found.length})` : "Vé đã bán gần đây"}</h3>
        <div class="scroll"><table>
          <tr><th>Mã vé / Khách</th><th>Trận đấu</th><th>Ghế / Giá</th><th>Số tiền hoàn</th><th>Xử lý</th></tr>
          ${rows || '<tr><td colspan="5" class="mute">Không tìm thấy vé phù hợp.</td></tr>'}
        </table></div>
      </section>
    `;
  };

  // M12: Soát vé
  A.views.checkin = function () {
    const season = A.activeSeason();
    const matches = A.data.matches.filter(
      (m) => m.seasonId === season.id && m.status !== "cancelled"
    );
    if (!matches.some((m) => m.id === A.ui.selectedMatchId) && matches[0]) {
      A.ui.selectedMatchId = matches[0].id;
    }
    const match = matches.find((m) => m.id === A.ui.selectedMatchId);
    const sample = match
      ? A.data.tickets.find((t) => t.matchId === match.id && t.status === "sold")
      : null;
    const last = A.ui.lastCheckin;

    return `
      <section class="card">
        <h3>Soát vé tại cổng</h3>
        <form data-form="checkin-qr">
          <div class="form-grid">
            <label class="field">Trận đấu
              <select id="tk-match-sel" name="matchId">
                ${matches
                  .map((m) =>
                    A.opt(
                      m.id,
                      `V${m.round}: ${A.teamName(m.homeId)} – ${A.teamName(m.awayId)} (${m.date} ${m.time})`,
                      match && match.id
                    )
                  )
                  .join("")}
              </select>
            </label>
            <label class="field">Cổng / Khán đài
              <select name="stand">
                ${A.STANDS.map((s) => A.opt(s.code, `Cổng ${s.name} (${s.code})`, A.ui.checkinStand || "B")).join("")}
              </select>
            </label>
            <label class="field">Mã vé (quét hoặc nhập)
              <input name="code" placeholder="vd: NHE-M3-T-1-1" value="${A.esc(sample ? sample.code : "")}">
            </label>
          </div>
          <button type="submit" class="ok">Soát vé</button>
        </form>
        ${
          last
            ? `<div class="checkin-banner ${last.ok ? "ok" : "bad"}" role="status">
                <strong>${last.ok ? "Hợp lệ — mời vào sân" : "Từ chối vé"}</strong>
                <div>${A.esc(last.msg)}</div>
              </div>`
            : ""
        }
      </section>

      <section class="card">
        <h3>Nhật ký soát vé gần nhất</h3>
        <div class="scroll"><table>
          <tr><th>Thời gian</th><th>Mã vé</th><th>Cổng</th><th>Kết quả</th><th>Lý do / Ghi chú</th></tr>
          ${
            A.data.checkinLogs
              .slice(0, 12)
              .map(
                (l) => `
            <tr>
              <td class="mute">${new Date(l.at).toLocaleString("vi-VN")}</td>
              <td class="mono">${A.esc(l.code)}</td>
              <td>${A.esc(l.gate)}</td>
              <td><span class="pill ${l.ok ? "g" : "r"}">${l.ok ? "Đã sử dụng" : "Từ chối"}</span></td>
              <td>${A.esc(l.msg)}</td>
            </tr>`
              )
              .join("") || '<tr><td colspan="5" class="mute">Chưa có lượt soát vé nào.</td></tr>'
          }
        </table></div>
      </section>
    `;
  };

  A.handlers = A.handlers || {};

  A.handlers["change:tk-match-sel"] = (el) => {
    A.ui.selectedMatchId = Number(el.value);
    A.ui.selectedSeats = [];
    A.ui.lastCheckin = null;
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
    const buyer = String(fd.get("buyer") || "").trim();
    const phone = String(fd.get("phone") || "").trim();
    if (!buyer) return A.fieldError(form, "buyer", "Nhập tên khách hàng");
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
        id,
        code,
        matchId: match.id,
        stand,
        row,
        col,
        price: match.prices[stand] || 90000,
        status: "held",
        buyer,
        phone,
        holdUntil,
        createdAt: new Date().toISOString(),
        checkedGate: null,
        checkedAt: null,
      });
      count++;
    }
    A.ui.selectedSeats = [];
    A.logAudit("HOLD_TICKETS", `Giữ ${count} ghế trận #${match.id} cho ${buyer} (10 phút).`);
    A.save();
    A.toast(`Đã giữ ${count} ghế trong 10 phút.`);
    A.render();
  };

  A.handlers["click:confirm-ticket-pay"] = (el) => {
    A.releaseExpiredHolds();
    const tk = A.data.tickets.find((t) => t.id === Number(el.dataset.id));
    if (!tk) return;
    if (tk.status !== "held") return A.toast("Hết giờ giữ ghế. Ghế đã trở về Trống.", "err");
    tk.status = "sold";
    tk.holdUntil = null;
    A.logAudit("SELL_TICKET", `Thu tiền và xuất vé QR ${tk.code} (${A.money(tk.price)}).`);
    A.save();
    A.toast(`Đã xuất vé QR ${tk.code}.`);
    A.render();
  };

  A.handlers["click:release-ticket-hold"] = (el) => {
    const tk = A.data.tickets.find((t) => t.id === Number(el.dataset.id));
    if (!tk || tk.status !== "held") return;
    if (!confirm(`Hủy giữ ghế ${tk.stand} H${tk.row}-G${tk.col}?`)) return;
    tk.status = "expired";
    tk.holdUntil = null;
    A.save();
    A.toast("Ghế đã trở về Trống.");
    A.render();
  };

  A.handlers["form:refund-search"] = (form) => {
    A.ui.refundQ = String(new FormData(form).get("q") || "").trim();
    A.render();
  };
  A.handlers["click:refund-clear"] = () => {
    A.ui.refundQ = "";
    A.render();
  };

  A.handlers["click:refund-ticket"] = (el) => {
    const tk = A.data.tickets.find((t) => t.id === Number(el.dataset.id));
    if (!tk) return;
    const match = A.data.matches.find((m) => m.id === tk.matchId);
    const policy = A.computeRefundPolicy(tk, match);
    if (!policy.allowed) return A.toast(policy.reason, "err");
    if (!confirm(`Hủy và hoàn vé ${tk.code}?\n${policy.reason}\nSố tiền hoàn: ${A.money(policy.amount)}`)) return;
    tk.status = "refunded";
    tk.refundAmount = policy.amount;
    A.logAudit("REFUND_TICKET", `Hoàn vé ${tk.code}: ${A.money(policy.amount)} (${policy.reason}).`);
    A.save();
    A.toast(`Đã hoàn ${A.money(policy.amount)} cho vé ${tk.code}.`);
    A.render();
  };

  A.handlers["click:transfer-ticket"] = (el) => {
    const tk = A.data.tickets.find((t) => t.id === Number(el.dataset.id));
    const toId = Number(el.dataset.to);
    if (!tk || !toId) return;
    const toMatch = A.data.matches.find((m) => m.id === toId);
    if (!confirm(`Đổi vé ${tk.code} sang trận ngày ${toMatch ? toMatch.date : "#" + toId}?`)) return;
    tk.matchId = toId;
    tk.code = `NHE-M${toId}-${tk.stand}-${tk.row}-${tk.col}-T${tk.id}`;
    A.logAudit("TRANSFER_TICKET", `Đổi vé #${tk.id} sang trận #${toId} (${tk.code}).`);
    A.save();
    A.toast(`Đã đổi vé sang mã mới ${tk.code}.`);
    A.render();
  };

  A.handlers["form:checkin-qr"] = (form) => {
    const fd = new FormData(form);
    const code = String(fd.get("code") || "").trim().toUpperCase();
    const stand = String(fd.get("stand"));
    const matchId = Number(fd.get("matchId")) || A.ui.selectedMatchId;
    A.ui.checkinStand = stand;
    if (!code) return A.fieldError(form, "code", "Nhập hoặc quét mã vé");

    const tk = A.data.tickets.find((t) => t.code.toUpperCase() === code);
    let ok = false;
    let msg = "";
    if (!tk) msg = "Không tồn tại mã vé này.";
    else if (tk.matchId !== matchId) msg = `Sai trận đấu (vé thuộc trận #${tk.matchId}).`;
    else if (tk.stand !== stand) msg = `Sai cổng/khán đài (vé thuộc khán đài ${tk.stand}, đang quét tại cổng ${stand}).`;
    else if (tk.status === "held") msg = "Vé đang giữ chỗ, chưa thu tiền.";
    else if (tk.status === "used") msg = "Vé đã sử dụng trước đó.";
    else if (tk.status !== "sold") msg = `Vé không còn hiệu lực (${tk.status}).`;
    else {
      tk.status = "used";
      tk.checkedGate = `Cổng ${stand}`;
      tk.checkedAt = new Date().toISOString();
      ok = true;
      msg = `${tk.buyer} · Khán đài ${stand} (H${tk.row}-G${tk.col}).`;
    }

    A.ui.lastCheckin = { ok, msg };
    A.data.checkinLogs.unshift({
      id: A.data.seq.checkin++,
      at: new Date().toISOString(),
      code,
      gate: `Cổng ${stand}`,
      ok,
      msg,
    });
    A.save();
    A.render();
  };
})(window.NHEAdmin);
