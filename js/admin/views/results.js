"use strict";

/**
 * M14 Diễn biến trận (Giám sát): bàn thắng (có ô phản lưới), thẻ vàng, thẻ đỏ, thay người (ra/vào),
 * dòng thời gian sự kiện, ô nhập tỉ số.
 * M15 Xác nhận kết quả (BTC): xem tỉ số và sự kiện, Xác nhận (Đã kết thúc), cập nhật BXH & treo giò.
 */
(function (A) {
  const EV_LABELS = {
    goal: "Bàn thắng",
    own_goal: "Phản lưới",
    yellow: "Thẻ vàng",
    red: "Thẻ đỏ",
    sub: "Thay người",
  };

  function getMatchList(season) {
    return A.data.matches
      .filter((m) => m.seasonId === season.id && !["cancelled", "postponed", "draft"].includes(m.status))
      .sort((a, b) => a.round - b.round || a.id - b.id);
  }

  function timelineHtml(match, editable) {
    const evs = (match.events || []).slice().sort((a, b) => a.min - b.min);
    if (!evs.length) return '<tr><td colspan="5" class="mute">Chưa có sự kiện nào.</td></tr>';
    return evs
      .map((ev) => {
        const desc =
          ev.type === "sub"
            ? `${A.esc(A.playerName(ev.playerId))} ra → ${A.esc(A.playerName(ev.playerInId))} vào`
            : `${A.esc(A.playerName(ev.playerId))}${ev.type === "own_goal" ? " (phản lưới)" : ""}`;
        return `
        <tr>
          <td><strong>${ev.min}'</strong></td>
          <td><span class="pill ${ev.type === "red" ? "r" : ev.type === "yellow" ? "y" : ev.type === "goal" ? "g" : "b"}">${EV_LABELS[ev.type] || ev.type}</span></td>
          <td>${desc}${ev.note ? `<div class="mute">${A.esc(ev.note)}</div>` : ""}</td>
          <td>${A.esc(A.teamName(ev.teamId))}</td>
          <td>${editable ? `<button type="button" class="sm alt" data-action="del-event" data-mid="${match.id}" data-eid="${ev.id}">Xóa</button>` : ""}</td>
        </tr>`;
      })
      .join("");
  }

  // M14: Diễn biến trận (Giám sát)
  A.views.results = function () {
    const season = A.activeSeason();
    const matches = getMatchList(season);
    if (!matches.some((m) => m.id === A.ui.resultMatchId) && matches[0]) {
      A.ui.resultMatchId = matches[0].id;
    }
    const match = matches.find((m) => m.id === A.ui.resultMatchId);
    const disc = A.computeDiscipline(season.id);
    const matchPlayers = match
      ? A.data.players.filter((p) => p.teamId === match.homeId || p.teamId === match.awayId)
      : [];
    const evType = A.ui.evType || "goal";

    const playerOpts = (includeEmpty) =>
      (includeEmpty ? '<option value="">— Chọn cầu thủ —</option>' : "") +
      matchPlayers
        .map((p) => {
          const b = disc[p.id] && disc[p.id].ban > 0;
          return `<option value="${p.id}"${b ? " disabled" : ""}>${A.esc(p.name)} (${A.esc(A.teamName(p.teamId))})${b ? " — Treo giò" : ""}</option>`;
        })
        .join("");

    return `
      <section class="card">
        <label class="field" style="max-width:520px">Trận đấu
          <select id="res-match-sel">
            ${matches
              .map((m) =>
                A.opt(
                  m.id,
                  `V${m.round}: ${A.teamName(m.homeId)} ${m.homeScore}–${m.awayScore} ${A.teamName(m.awayId)} · ${A.MATCH_STATUS_LABELS[m.status]}`,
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
      <section class="card">
        <div class="row" style="justify-content:space-between">
          <div>
            <h2>${A.esc(A.teamName(match.homeId))} ${match.homeScore} – ${match.awayScore} ${A.esc(A.teamName(match.awayId))}</h2>
            <div class="mute">Vòng ${match.round} · ${match.date} ${match.time} · ${A.esc(match.stadium)}</div>
          </div>
          <span class="pill ${match.status === "finished" ? "g" : match.status === "submitted" ? "y" : "b"}">${A.MATCH_STATUS_LABELS[match.status]}</span>
        </div>

        ${
          match.status !== "finished"
            ? `
        <form data-form="save-score" class="row" style="margin-top:12px">
          <input type="hidden" name="matchId" value="${match.id}">
          <label class="field" style="width:130px">${A.esc(A.teamName(match.homeId))}<input name="homeScore" type="number" min="0" value="${match.homeScore}"></label>
          <label class="field" style="width:130px">${A.esc(A.teamName(match.awayId))}<input name="awayScore" type="number" min="0" value="${match.awayScore}"></label>
          <button type="submit" class="alt">Lưu tỉ số</button>
          <button type="button" class="hot" data-action="submit-result" data-id="${match.id}">Gửi BTC xác nhận</button>
        </form>`
            : ""
        }
      </section>

      <div class="grid-2">
        <section class="card">
          <h3>Thêm sự kiện</h3>
          ${
            match.status === "finished"
              ? '<div class="alert g">Trận đấu đã kết thúc và được BTC xác nhận.</div>'
              : `
          <form data-form="add-match-event">
            <input type="hidden" name="matchId" value="${match.id}">
            <div class="form-grid">
              <label class="field">Sự kiện
                <select name="type" id="ev-type-sel">
                  <option value="goal"${evType === "goal" ? " selected" : ""}>Bàn thắng</option>
                  <option value="yellow"${evType === "yellow" ? " selected" : ""}>Thẻ vàng</option>
                  <option value="red"${evType === "red" ? " selected" : ""}>Thẻ đỏ</option>
                  <option value="sub"${evType === "sub" ? " selected" : ""}>Thay người</option>
                </select>
              </label>
              <label class="field">${evType === "sub" ? "Cầu thủ ra" : "Cầu thủ"}
                <select name="playerId">${playerOpts(false)}</select>
              </label>
              ${
                evType === "sub"
                  ? `<label class="field">Cầu thủ vào<select name="playerInId">${playerOpts(true)}</select></label>`
                  : ""
              }
              <label class="field">Phút<input name="min" type="number" min="1" max="120" value="15"></label>
              <label class="field">Ghi chú<input name="note" placeholder="Tùy chọn"></label>
            </div>
            ${
              evType === "goal"
                ? `<div class="row"><label class="check"><input type="checkbox" name="ownGoal"> Phản lưới nhà</label></div>`
                : ""
            }
            <button type="submit" class="ok">Thêm sự kiện</button>
          </form>`
          }
        </section>

        <section class="card">
          <h3>Dòng thời gian (${(match.events || []).length})</h3>
          <div class="scroll"><table>
            <tr><th>Phút</th><th>Sự kiện</th><th>Chi tiết</th><th>Đội</th><th></th></tr>
            ${timelineHtml(match, match.status !== "finished")}
          </table></div>
        </section>
      </div>`
          : '<section class="card"><p class="mute">Chưa có trận đấu khả dụng.</p></section>'
      }
    `;
  };

  // M15: Xác nhận kết quả (BTC)
  A.views.confirm = function () {
    const season = A.activeSeason();
    const matches = getMatchList(season);
    const pending = matches.filter((m) => m.status === "submitted");
    const disc = A.computeDiscipline(season.id);
    if (!matches.some((m) => m.id === A.ui.confirmMatchId)) {
      A.ui.confirmMatchId = (pending[0] || matches[0] || {}).id;
    }
    const sel = matches.find((m) => m.id === A.ui.confirmMatchId);

    const rows = matches
      .map(
        (m) => `
      <tr>
        <td>V${m.round}</td>
        <td><strong>${A.esc(A.teamName(m.homeId))}</strong> ${m.homeScore} – ${m.awayScore} <strong>${A.esc(A.teamName(m.awayId))}</strong></td>
        <td>${(m.events || []).length} sự kiện</td>
        <td><span class="pill ${m.status === "finished" ? "g" : m.status === "submitted" ? "y" : "b"}">${A.MATCH_STATUS_LABELS[m.status]}</span></td>
        <td><button type="button" class="sm alt" data-action="pick-confirm" data-id="${m.id}">Xem</button></td>
      </tr>`
      )
      .join("");

    return `
      <section class="card">
        <h3>Danh sách kết quả (${pending.length} trận chờ xác nhận)</h3>
        <div class="scroll"><table>
          <tr><th>Vòng</th><th>Tỉ số</th><th>Diễn biến</th><th>Trạng thái</th><th></th></tr>
          ${rows || '<tr><td colspan="5" class="mute">Chưa có trận đấu nào.</td></tr>'}
        </table></div>
      </section>

      ${
        sel
          ? `
      <section class="card">
        <div class="row" style="justify-content:space-between">
          <div>
            <h3>V${sel.round}: ${A.esc(A.teamName(sel.homeId))} ${sel.homeScore} – ${sel.awayScore} ${A.esc(A.teamName(sel.awayId))}</h3>
            <div class="mute">${sel.date} ${sel.time} · ${A.esc(sel.stadium)}</div>
          </div>
          ${
            sel.status !== "finished"
              ? `<button type="button" class="hot" data-action="confirm-result" data-id="${sel.id}">Xác nhận (Đã kết thúc)</button>`
              : '<span class="pill g">Đã kết thúc</span>'
          }
        </div>
        <div class="scroll" style="margin-top:10px"><table>
          <tr><th>Phút</th><th>Sự kiện</th><th>Chi tiết</th><th>Đội</th><th></th></tr>
          ${timelineHtml(sel, false)}
        </table></div>
        <p class="mute" style="margin-top:8px">Khi xác nhận: cập nhật bảng xếp hạng, danh sách ghi bàn và kỷ luật (thẻ đỏ nghỉ trận kế tiếp, tích lũy 3 thẻ vàng nghỉ 1 trận).</p>
      </section>`
          : ""
      }

      <section class="card">
        <h3>Án treo giò và thẻ phạt hiện tại</h3>
        <div class="scroll"><table>
          <tr><th>Cầu thủ</th><th>Đội</th><th>Vàng</th><th>Đỏ</th><th>Tình trạng</th><th>Lý do</th></tr>
          ${
            Object.values(disc)
              .filter((d) => d.ban > 0 || d.yellows > 0 || d.reds > 0)
              .map(
                (d) => `
            <tr>
              <td><strong>${A.esc(A.playerName(d.playerId))}</strong></td>
              <td>${A.esc(A.teamName(d.teamId))}</td>
              <td>${d.yellows}</td>
              <td>${d.reds}</td>
              <td>${d.ban > 0 ? `<span class="pill r">Treo giò ${d.ban} trận</span>` : '<span class="pill g">Được thi đấu</span>'}</td>
              <td class="mute">${A.esc(d.reasons.join(", "))}</td>
            </tr>`
              )
              .join("") || '<tr><td colspan="6" class="mute">Chưa có thẻ phạt nào.</td></tr>'
          }
        </table></div>
      </section>
    `;
  };

  A.handlers = A.handlers || {};

  A.handlers["change:res-match-sel"] = (el) => {
    A.ui.resultMatchId = Number(el.value);
    A.render();
  };
  A.handlers["change:ev-type-sel"] = (el) => {
    A.ui.evType = el.value;
    A.render();
  };
  A.handlers["click:pick-confirm"] = (el) => {
    A.ui.confirmMatchId = Number(el.dataset.id);
    A.render();
  };

  A.handlers["form:save-score"] = (form) => {
    const fd = new FormData(form);
    const m = A.data.matches.find((x) => x.id === Number(fd.get("matchId")));
    if (!m || m.status === "finished") return;
    const h = Number(fd.get("homeScore"));
    const a = Number(fd.get("awayScore"));
    if (h < 0 || Number.isNaN(h)) return A.fieldError(form, "homeScore", "Tỉ số không hợp lệ");
    if (a < 0 || Number.isNaN(a)) return A.fieldError(form, "awayScore", "Tỉ số không hợp lệ");
    m.homeScore = h;
    m.awayScore = a;
    m.scoreManual = true;
    if (m.status === "scheduled") m.status = "live";
    A.save();
    A.toast(`Đã lưu tỉ số ${h}–${a}.`);
    A.render();
  };

  A.handlers["form:add-match-event"] = (form) => {
    const fd = new FormData(form);
    const match = A.data.matches.find((m) => m.id === Number(fd.get("matchId")));
    if (!match || match.status === "finished") return;
    const rawType = String(fd.get("type"));
    const type = rawType === "goal" && fd.get("ownGoal") === "on" ? "own_goal" : rawType;
    const playerId = Number(fd.get("playerId"));
    const playerInId = fd.get("playerInId") ? Number(fd.get("playerInId")) : null;
    const min = Number(fd.get("min"));
    const note = String(fd.get("note") || "").trim();
    const player = A.data.players.find((p) => p.id === playerId);
    if (!player) return A.fieldError(form, "playerId", "Chọn cầu thủ");

    const disc = A.computeDiscipline(match.seasonId);
    if (disc[playerId] && disc[playerId].ban > 0) {
      return A.fieldError(form, "playerId", "Cầu thủ đang bị treo giò");
    }
    if (type === "sub") {
      if (!playerInId) return A.fieldError(form, "playerInId", "Chọn cầu thủ vào sân");
      if (playerInId === playerId) return A.fieldError(form, "playerInId", "Cầu thủ vào phải khác cầu thủ ra");
      const pIn = A.data.players.find((p) => p.id === playerInId);
      if (!pIn || pIn.teamId !== player.teamId) return A.fieldError(form, "playerInId", "Cầu thủ vào phải cùng đội");
      if (disc[playerInId] && disc[playerInId].ban > 0) return A.fieldError(form, "playerInId", "Cầu thủ vào đang bị treo giò");
    }
    if (!(min >= 1 && min <= 120)) return A.fieldError(form, "min", "Phút từ 1 đến 120");

    match.events = match.events || [];
    match.events.push({
      id: A.data.seq.event++,
      type,
      teamId: player.teamId,
      playerId,
      playerInId: type === "sub" ? playerInId : null,
      min,
      note,
    });
    if (match.status === "scheduled") match.status = "live";
    match.scoreManual = false;
    A.recomputeMatchScore(match);
    A.save();
    A.toast(`Đã thêm ${EV_LABELS[type]} phút ${min}'.`);
    A.render();
  };

  A.handlers["click:del-event"] = (el) => {
    const m = A.data.matches.find((x) => x.id === Number(el.dataset.mid));
    if (!m || m.status === "finished") return;
    if (!confirm("Xóa sự kiện này?")) return;
    m.events = m.events.filter((ev) => ev.id !== Number(el.dataset.eid));
    m.scoreManual = false;
    A.recomputeMatchScore(m);
    A.save();
    A.render();
  };

  A.handlers["click:submit-result"] = (el) => {
    const m = A.data.matches.find((x) => x.id === Number(el.dataset.id));
    if (!m) return;
    if (!confirm(`Gửi tỉ số ${m.homeScore}–${m.awayScore} cho BTC xác nhận?`)) return;
    const user = A.getSession();
    m.status = "submitted";
    m.submittedBy = user.username;
    A.pushNotification("btc", `Kết quả trận #${m.id} chờ xác nhận`, `${A.teamName(m.homeId)} ${m.homeScore}–${m.awayScore} ${A.teamName(m.awayId)}.`);
    A.logAudit("SUBMIT_RESULT", `Gửi tỉ số trận #${m.id}: ${m.homeScore}–${m.awayScore}.`);
    A.save();
    A.toast("Đã gửi tỉ số chờ BTC xác nhận.");
    A.render();
  };

  A.handlers["click:confirm-result"] = (el) => {
    const m = A.data.matches.find((x) => x.id === Number(el.dataset.id));
    if (!m) return;
    if (!confirm(`Xác nhận kết quả ${A.teamName(m.homeId)} ${m.homeScore}–${m.awayScore} ${A.teamName(m.awayId)}?`)) return;
    const user = A.getSession();
    if (!m.scoreManual) A.recomputeMatchScore(m);
    m.status = "finished";
    m.salesOpen = false;
    m.confirmedBy = user.username;
    A.logAudit("CONFIRM_RESULT", `Xác nhận kết quả trận #${m.id}: ${m.homeScore}–${m.awayScore}.`);
    A.pushNotification("all", `Kết quả chính thức V${m.round}`, `${A.teamName(m.homeId)} ${m.homeScore}–${m.awayScore} ${A.teamName(m.awayId)}.`);
    A.save();
    A.toast("Đã xác nhận. Bảng xếp hạng và treo giò đã cập nhật.");
    A.render();
  };
})(window.NHEAdmin);
