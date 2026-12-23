"use strict";

/**
 * Màn hình Quản lý đội (QT1 & QT5):
 * - Đăng ký hồ sơ đội (sân nhà, HLV, danh sách cầu thủ)
 * - Nộp đội hình thi đấu (11 chính thức + dự bị, tự động chặn cầu thủ đang treo giò)
 */
(function (A) {
  A.views.teams = function () {
    const user = A.getSession();
    const season = A.activeSeason();
    const teamId = user.teamId || 1;
    const team = A.teamObj(teamId);
    let reg = A.data.registrations.find((r) => r.seasonId === season.id && r.teamId === teamId);
    const teamPlayers = A.data.players.filter((p) => p.teamId === teamId);
    const disc = A.computeDiscipline(season.id);

    const validationErrs = reg ? A.validateRegistration(reg, season) : [];
    const teamMatches = A.data.matches.filter(
      (m) => m.seasonId === season.id && (m.homeId === teamId || m.awayId === teamId) && m.status !== "finished"
    );
    if (!teamMatches.some((m) => m.id === A.ui.lineupMatchId) && teamMatches[0]) {
      A.ui.lineupMatchId = teamMatches[0].id;
    }
    const selMatch = teamMatches.find((m) => m.id === A.ui.lineupMatchId);
    const existingLineup = selMatch && selMatch.lineups && selMatch.lineups[teamId]
      ? selMatch.lineups[teamId]
      : { starters: [], subs: [] };

    return `
      <div class="grid-2">
        <section class="card">
          <h3>QT1 — Hồ sơ đội ${A.esc(team.name)}</h3>
          <p class="mute">Trạng thái: <span class="pill ${reg ? (reg.status === "approved" ? "g" : reg.status === "rejected" ? "r" : "y") : ""}">${reg ? A.REG_STATUS_LABELS[reg.status] : "Chưa nộp"}</span>${reg && reg.reason ? ` · Lý do: ${A.esc(reg.reason)}` : ""}</p>
          ${validationErrs.length ? `<div class="alert r">${validationErrs.map((e) => `• ${A.esc(e)}`).join("<br>")}</div>` : ""}
          <form data-form="submit-team-reg">
            <input type="hidden" name="teamId" value="${teamId}">
            <div class="form-grid">
              <label class="field">Sân nhà
                <input name="stadium" required value="${A.esc(reg ? reg.stadium : team.stadium)}">
              </label>
              <label class="field">Huấn luyện viên
                <input name="coach" required value="${A.esc(reg ? reg.coach : team.coach)}">
              </label>
            </div>
            <button type="submit" class="hot">Nộp / Cập nhật hồ sơ (Chờ duyệt)</button>
          </form>

          <hr style="border:0;border-top:1px solid var(--line);margin:14px 0">
          <h4>Thêm cầu thủ vào đội</h4>
          <form data-form="add-team-player" class="form-grid">
            <input type="hidden" name="teamId" value="${teamId}">
            <label class="field">Họ tên <input name="name" required placeholder="Nguyễn Văn B"></label>
            <label class="field">Số áo <input name="shirtNo" type="number" min="1" max="99" required value="${teamPlayers.length + 1}"></label>
            <label class="field">Tuổi <input name="age" type="number" min="12" max="50" required value="22"></label>
            <label class="field">Vị trí
              <select name="position"><option>GK</option><option>DF</option><option>MF</option><option selected>FW</option></select>
            </label>
            <div style="display:flex;align-items:end"><button type="submit" class="alt">Thêm cầu thủ</button></div>
          </form>
        </section>

        <section class="card">
          <h3>QT5 — Nộp đội hình thi đấu</h3>
          ${selMatch ? `
            <div class="row">
              <select id="lineup-match-sel">
                ${teamMatches.map((m) => A.opt(m.id, `V${m.round}: ${A.teamName(m.homeId)} vs ${A.teamName(m.awayId)} (${m.date})`, selMatch.id)).join("")}
              </select>
            </div>
            <p class="mute">Chọn tối đa <strong>11 chính thức</strong> và các cầu thủ dự bị. Hệ thống tự khóa cầu thủ đang bị treo giò.</p>
            <form data-form="submit-lineup">
              <input type="hidden" name="matchId" value="${selMatch.id}">
              <input type="hidden" name="teamId" value="${teamId}">
              <div class="scroll"><table>
                <tr><th>Số</th><th>Cầu thủ</th><th>Tình trạng</th><th>Đội hình</th></tr>
                ${teamPlayers.map((p) => {
                  const st = disc[p.id] || { ban: 0, yellows: 0, reds: 0, reasons: [] };
                  const banned = st.ban > 0;
                  const role = existingLineup.starters.includes(p.id) ? "starter"
                    : existingLineup.subs.includes(p.id) ? "sub" : "none";
                  return `
                    <tr>
                      <td>#${p.shirtNo}</td>
                      <td><strong>${A.esc(p.name)}</strong><br><small class="mute">${p.position} · ${p.age}t</small></td>
                      <td>${banned
                        ? `<span class="pill r">Treo giò ${st.ban} trận</span><br><small class="mute">${A.esc(st.reasons.join(", "))}</small>`
                        : `<span class="pill g">Đủ ĐK</span> <small class="mute">${st.yellows}V ${st.reds}Đ</small>`}</td>
                      <td>
                        <select name="role_${p.id}" ${banned ? "disabled" : ""}>
                          <option value="none"${role === "none" ? " selected" : ""}>—</option>
                          <option value="starter"${role === "starter" ? " selected" : ""}>Chính thức</option>
                          <option value="sub"${role === "sub" ? " selected" : ""}>Dự bị</option>
                        </select>
                      </td>
                    </tr>`;
                }).join("")}
              </table></div>
              <div class="row" style="margin-top:10px">
                <button type="submit" class="ok">Nộp đội hình</button>
                <span class="mute">Đã lưu: ${existingLineup.starters.length} chính thức, ${existingLineup.subs.length} dự bị.</span>
              </div>
            </form>
          ` : '<p class="mute">Đội chưa có trận đấu sắp diễn ra.</p>'}
        </section>
      </div>
    `;
  };

  A.handlers = A.handlers || {};

  A.handlers["change:lineup-match-sel"] = (el) => {
    A.ui.lineupMatchId = Number(el.value);
    A.render();
  };

  A.handlers["form:submit-team-reg"] = (form) => {
    const fd = new FormData(form);
    const season = A.activeSeason();
    const teamId = Number(fd.get("teamId"));
    const stadium = String(fd.get("stadium")).trim();
    const coach = String(fd.get("coach")).trim();
    const playerIds = A.data.players.filter((p) => p.teamId === teamId).map((p) => p.id);

    let reg = A.data.registrations.find((r) => r.seasonId === season.id && r.teamId === teamId);
    if (!reg) {
      reg = { id: A.data.seq.reg++, seasonId: season.id, teamId, stadium, coach, status: "pending", reason: "", playerIds };
      A.data.registrations.push(reg);
    } else {
      Object.assign(reg, { stadium, coach, playerIds, status: "pending", reason: "" });
    }
    const errs = A.validateRegistration(reg, season);
    A.pushNotification("btc", "Hồ sơ đội chờ duyệt", `Đội ${A.teamName(teamId)} đã nộp hồ sơ mùa ${season.name}.`);
    A.logAudit("SUBMIT_REGISTRATION", `Đội ${A.teamName(teamId)} nộp hồ sơ (${playerIds.length} cầu thủ).`);
    A.save();
    A.toast(errs.length ? `Đã lưu nhưng còn ${errs.length} lỗi cần sửa trước khi BTC duyệt.` : "Đã nộp hồ sơ — trạng thái Chờ duyệt.", errs.length ? "err" : "ok");
    A.render();
  };

  A.handlers["form:add-team-player"] = (form) => {
    const fd = new FormData(form);
    const teamId = Number(fd.get("teamId"));
    const shirtNo = Number(fd.get("shirtNo"));
    const age = Number(fd.get("age"));
    const name = String(fd.get("name")).trim();
    const position = String(fd.get("position"));
    if (A.data.players.some((p) => p.teamId === teamId && p.shirtNo === shirtNo)) {
      return A.toast(`Số áo #${shirtNo} đã tồn tại trong đội.`, "err");
    }
    const p = { id: A.data.seq.player++, teamId, shirtNo, name, age, position };
    A.data.players.push(p);
    const reg = A.data.registrations.find((r) => r.seasonId === A.activeSeason().id && r.teamId === teamId);
    if (reg && !reg.playerIds.includes(p.id)) reg.playerIds.push(p.id);
    A.save();
    A.toast(`Đã thêm ${name} (#${shirtNo}).`);
    A.render();
  };

  A.handlers["form:submit-lineup"] = (form) => {
    const fd = new FormData(form);
    const matchId = Number(fd.get("matchId"));
    const teamId = Number(fd.get("teamId"));
    const match = A.data.matches.find((m) => m.id === matchId);
    if (!match) return;
    const disc = A.computeDiscipline(match.seasonId);
    const starters = [];
    const subs = [];
    for (const [k, v] of fd.entries()) {
      if (!k.startsWith("role_")) continue;
      const pid = Number(k.slice(5));
      if (v === "none") continue;
      if (disc[pid] && disc[pid].ban > 0) {
        return A.toast(`Bị chặn: ${A.playerName(pid)} đang bị treo giò!`, "err");
      }
      if (v === "starter") starters.push(pid);
      if (v === "sub") subs.push(pid);
    }
    if (starters.length > 11) {
      return A.toast(`Chỉ được tối đa 11 cầu thủ đá chính (bạn chọn ${starters.length}).`, "err");
    }
    match.lineups = match.lineups || {};
    match.lineups[teamId] = { starters, subs, submittedAt: new Date().toISOString() };
    A.logAudit("SUBMIT_LINEUP", `Đội ${A.teamName(teamId)} nộp đội hình trận #${matchId} (${starters.length} chính, ${subs.length} dự bị).`);
    A.save();
    A.toast(`Đã nộp đội hình: ${starters.length} chính thức, ${subs.length} dự bị.`);
    A.render();
  };
})(window.NHEAdmin);
