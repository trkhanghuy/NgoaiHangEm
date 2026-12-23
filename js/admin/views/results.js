"use strict";

/**
 * Màn hình Trọng tài / Giám sát & BTC (QT5):
 * - Giám sát ghi diễn biến (bàn thắng, phản lưới, thẻ vàng, thẻ đỏ, thay người) và gửi tỷ số
 * - BTC xác nhận kết quả -> tự động cập nhật bảng xếp hạng & kỷ luật (thẻ đỏ = nghỉ trận kế, 3 vàng = nghỉ 1 trận)
 */
(function (A) {
  const EV_LABELS = {
    goal: "Bàn thắng",
    own_goal: "Phản lưới",
    yellow: "Thẻ vàng",
    red: "Thẻ đỏ",
    sub: "Thay người",
  };

  A.views.results = function () {
    const user = A.getSession();
    const season = A.activeSeason();
    const matches = A.data.matches
      .filter((m) => m.seasonId === season.id && !["cancelled", "postponed", "draft"].includes(m.status))
      .sort((a, b) => a.round - b.round || a.id - b.id);

    if (!matches.some((m) => m.id === A.ui.resultMatchId) && matches[0]) {
      A.ui.resultMatchId = matches[0].id;
    }
    const match = matches.find((m) => m.id === A.ui.resultMatchId);
    const disc = A.computeDiscipline(season.id);
    const canRecord = user.role === "official" || user.role === "btc";
    const canConfirm = user.role === "btc";

    const matchPlayers = match
      ? A.data.players.filter((p) => p.teamId === match.homeId || p.teamId === match.awayId)
      : [];

    return `
      <div class="row">
        <label class="field" style="flex:1;min-width:260px">Chọn trận đấu
          <select id="res-match-sel">
            ${matches.map((m) => A.opt(m.id, `V${m.round}: ${A.teamName(m.homeId)} ${m.homeScore}-${m.awayScore} ${A.teamName(m.awayId)} [${A.MATCH_STATUS_LABELS[m.status]}]`, match && match.id)).join("")}
          </select>
        </label>
      </div>

      ${match ? `
      <div class="card">
        <div class="row" style="justify-content:space-between">
          <div>
            <h2>${A.esc(A.teamName(match.homeId))} ${match.homeScore} — ${match.awayScore} ${A.esc(A.teamName(match.awayId))}</h2>
            <div class="mute">Vòng ${match.round} · ${match.date} ${match.time} · ${A.esc(match.stadium)}</div>
          </div>
          <span class="pill ${match.status === "finished" ? "g" : match.status === "submitted" ? "y" : "b"}">${A.MATCH_STATUS_LABELS[match.status]}</span>
        </div>
        <div class="row" style="margin-top:8px">
          ${canRecord && match.status !== "finished"
            ? `<button class="alt" data-action="submit-result" data-id="${match.id}">Giám sát gửi tỷ số chờ xác nhận</button>` : ""}
          ${canConfirm && match.status !== "finished"
            ? `<button class="hot" data-action="confirm-result" data-id="${match.id}">BTC xác nhận kết quả (Chốt BXH & treo giò)</button>` : ""}
        </div>
      </div>

      <div class="grid-2">
        <section class="card">
          <h3>Ghi nhận diễn biến</h3>
          ${match.status === "finished" ? '<div class="alert g">Trận đấu đã kết thúc và BTC đã xác nhận kết quả.</div>' : `
          <form data-form="add-match-event">
            <input type="hidden" name="matchId" value="${match.id}">
            <div class="form-grid">
              <label class="field">Loại sự kiện
                <select name="type">
                  ${Object.entries(EV_LABELS).map(([k, v]) => A.opt(k, v)).join("")}
                </select>
              </label>
              <label class="field">Cầu thủ (chặn người đang treo giò)
                <select name="playerId">
                  ${matchPlayers.map((p) => {
                    const b = disc[p.id] && disc[p.id].ban > 0;
                    return `<option value="${p.id}"${b ? " disabled" : ""}>${A.esc(p.name)} (${A.esc(A.teamName(p.teamId))})${b ? " — TREO GIÒ" : ""}</option>`;
                  }).join("")}
                </select>
              </label>
              <label class="field">Phút
                <input name="min" type="number" min="1" max="120" value="15" required>
              </label>
              <label class="field">Ghi chú
                <input name="note" placeholder="Tùy chọn">
              </label>
            </div>
            <button type="submit" class="ok">Thêm sự kiện</button>
          </form>`}
        </section>

        <section class="card">
          <h3>Diễn biến trận đấu (${(match.events || []).length})</h3>
          <div class="scroll"><table>
            <tr><th>Phút</th><th>Sự kiện</th><th>Cầu thủ</th><th>Đội</th><th></th></tr>
            ${(match.events || []).slice().sort((a, b) => a.min - b.min).map((ev) => `
              <tr>
                <td><strong>${ev.min}'</strong></td>
                <td><span class="pill ${ev.type === "red" ? "r" : ev.type === "yellow" ? "y" : ev.type === "goal" ? "g" : "b"}">${EV_LABELS[ev.type]}</span></td>
                <td>${A.esc(A.playerName(ev.playerId))}${ev.note ? `<br><small class="mute">${A.esc(ev.note)}</small>` : ""}</td>
                <td>${A.esc(A.teamName(ev.teamId))}</td>
                <td>${match.status !== "finished" ? `<button class="sm alt" data-action="del-event" data-mid="${match.id}" data-eid="${ev.id}">Xóa</button>` : ""}</td>
              </tr>`).join("") || '<tr><td colspan="5" class="mute">Chưa có sự kiện nào.</td></tr>'}
          </table></div>
        </section>
      </div>

      <section class="card">
        <h3>Kỷ luật IE103 hiện tại (Thẻ đỏ = nghỉ 1 trận kế, Tích lũy 3 vàng = nghỉ 1 trận)</h3>
        <div class="scroll"><table>
          <tr><th>Cầu thủ</th><th>Đội</th><th>Vàng</th><th>Đỏ</th><th>Án treo giò còn</th><th>Lý do</th></tr>
          ${Object.values(disc).filter((d) => d.ban > 0 || d.yellows > 0 || d.reds > 0).map((d) => `
            <tr>
              <td><strong>${A.esc(A.playerName(d.playerId))}</strong></td>
              <td>${A.esc(A.teamName(d.teamId))}</td>
              <td>${d.yellows}</td>
              <td>${d.reds}</td>
              <td>${d.ban > 0 ? `<span class="pill r">Treo giò ${d.ban} trận</span>` : '<span class="pill g">Được thi đấu</span>'}</td>
              <td class="mute">${A.esc(d.reasons.join(", "))}</td>
            </tr>`).join("") || '<tr><td colspan="6" class="mute">Chưa có thẻ phạt nào.</td></tr>'}
        </table></div>
      </section>
      ` : '<div class="card mute">Chưa có trận đấu nào.</div>'}
    `;
  };

  A.handlers = A.handlers || {};

  A.handlers["change:res-match-sel"] = (el) => {
    A.ui.resultMatchId = Number(el.value);
    A.render();
  };

  A.handlers["form:add-match-event"] = (form) => {
    const fd = new FormData(form);
    const match = A.data.matches.find((m) => m.id === Number(fd.get("matchId")));
    if (!match || match.status === "finished") return;
    const playerId = Number(fd.get("playerId"));
    const player = A.data.players.find((p) => p.id === playerId);
    const type = String(fd.get("type"));
    const min = Number(fd.get("min"));
    const note = String(fd.get("note") || "").trim();

    const disc = A.computeDiscipline(match.seasonId);
    if (disc[playerId] && disc[playerId].ban > 0) {
      return A.toast("Cầu thủ đang bị treo giò, không được ghi sự kiện!", "err");
    }

    match.events = match.events || [];
    match.events.push({ id: A.data.seq.event++, type, teamId: player.teamId, playerId, min, note });
    if (match.status === "scheduled") match.status = "live";
    A.recomputeMatchScore(match);
    A.save();
    A.toast(`Đã ghi ${EV_LABELS[type]} phút ${min}' cho ${player.name}.`);
    A.render();
  };

  A.handlers["click:del-event"] = (el) => {
    const m = A.data.matches.find((x) => x.id === Number(el.dataset.mid));
    if (!m || m.status === "finished") return;
    m.events = m.events.filter((ev) => ev.id !== Number(el.dataset.eid));
    A.recomputeMatchScore(m);
    A.save();
    A.render();
  };

  A.handlers["click:submit-result"] = (el) => {
    const m = A.data.matches.find((x) => x.id === Number(el.dataset.id));
    if (!m) return;
    const user = A.getSession();
    m.status = "submitted";
    m.submittedBy = user.username;
    A.pushNotification("btc", `Kết quả trận #${m.id} chờ xác nhận`, `${A.teamName(m.homeId)} ${m.homeScore}-${m.awayScore} ${A.teamName(m.awayId)} đã được giám sát gửi.`);
    A.logAudit("SUBMIT_RESULT", `Gửi tỷ số trận #${m.id}: ${m.homeScore}-${m.awayScore}.`);
    A.save();
    A.toast("Đã gửi tỷ số chờ BTC xác nhận.");
    A.render();
  };

  A.handlers["click:confirm-result"] = (el) => {
    const m = A.data.matches.find((x) => x.id === Number(el.dataset.id));
    if (!m) return;
    const user = A.getSession();
    A.recomputeMatchScore(m);
    m.status = "finished";
    m.salesOpen = false;
    m.confirmedBy = user.username;
    A.logAudit("CONFIRM_RESULT", `Xác nhận kết quả trận #${m.id}: ${A.teamName(m.homeId)} ${m.homeScore}-${m.awayScore} ${A.teamName(m.awayId)}.`);
    A.pushNotification("all", `Kết quả chính thức V${m.round}`, `${A.teamName(m.homeId)} ${m.homeScore}-${m.awayScore} ${A.teamName(m.awayId)}. BXH & án treo giò đã cập nhật.`);
    A.save();
    A.toast("Đã xác nhận kết quả! Bảng xếp hạng và treo giò đã tự động cập nhật.");
    A.render();
  };
})(window.NHEAdmin);
