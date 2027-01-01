"use strict";

/**
 * M05 Hồ sơ đội (Quản lý đội): tên đội, sân nhà, HLV, bảng cầu thủ (họ tên, ngày sinh, số áo, vị trí).
 * M13 Đội hình (Quản lý đội): chọn trận, 11 chính thức + dự bị, cầu thủ treo giò bị mờ.
 */
(function (A) {
  const myTeamId = () => (A.getSession().teamId || 1);

  A.views.team_profile = function () {
    const season = A.activeSeason();
    const teamId = myTeamId();
    const team = A.teamObj(teamId);
    const reg = A.data.registrations.find((r) => r.seasonId === season.id && r.teamId === teamId);
    const players = A.data.players.filter((p) => p.teamId === teamId).sort((a, b) => a.shirtNo - b.shirtNo);
    const errs = reg ? A.validateRegistration(reg, season) : [];

    return `
      <section class="card">
        <h3>Hồ sơ đội</h3>
        <p class="mute">Trạng thái: <span class="pill ${reg ? (reg.status === "approved" ? "g" : reg.status === "rejected" ? "r" : "y") : ""}">${reg ? A.REG_STATUS_LABELS[reg.status] : "Chưa nộp"}</span>${reg && reg.reason ? " · Lý do trả về: " + A.esc(reg.reason) : ""}</p>
        ${errs.length ? `<div class="alert r">${errs.map((e) => "• " + A.esc(e)).join("<br>")}</div>` : ""}
        <form data-form="submit-team-reg">
          <input type="hidden" name="teamId" value="${teamId}">
          <div class="form-grid">
            <label class="field">Tên đội<input name="teamName" value="${A.esc(team.name)}"></label>
            <label class="field">Sân nhà<input name="stadium" value="${A.esc(reg ? reg.stadium : team.stadium)}"></label>
            <label class="field">Huấn luyện viên<input name="coach" value="${A.esc(reg ? reg.coach : team.coach)}"></label>
          </div>
          <button type="submit" class="hot">Nộp hồ sơ</button>
          <span class="mute">Sau khi nộp: Chờ duyệt.</span>
        </form>
      </section>

      <section class="card">
        <h3>Cầu thủ (${players.length})</h3>
        <form data-form="add-team-player" class="form-grid">
          <input type="hidden" name="teamId" value="${teamId}">
          <label class="field">Họ tên<input name="name" placeholder="Nguyễn Văn B"></label>
          <label class="field">Ngày sinh<input name="dob" type="date"></label>
          <label class="field">Số áo<input name="shirtNo" type="number" value="${players.length + 1}"></label>
          <label class="field">Vị trí
            <select name="position"><option>GK</option><option>DF</option><option>MF</option><option selected>FW</option></select>
          </label>
          <div style="display:flex;align-items:end"><button type="submit" class="alt">Thêm cầu thủ</button></div>
        </form>
        <div class="scroll"><table>
          <tr><th>Số áo</th><th>Họ tên</th><th>Ngày sinh</th><th>Tuổi</th><th>Vị trí</th></tr>
          ${players.map((p) => `<tr><td>#${p.shirtNo}</td><td>${A.esc(p.name)}</td><td>${p.dob || "—"}</td><td>${A.ageOf(p)}</td><td>${p.position}</td></tr>`).join("")}
        </table></div>
      </section>`;
  };

  A.views.lineup = function () {
    const season = A.activeSeason();
    const teamId = myTeamId();
    const players = A.data.players.filter((p) => p.teamId === teamId).sort((a, b) => a.shirtNo - b.shirtNo);
    const disc = A.computeDiscipline(season.id);
    const teamMatches = A.data.matches.filter(
      (m) => m.seasonId === season.id && (m.homeId === teamId || m.awayId === teamId) && !["finished", "cancelled", "postponed"].includes(m.status)
    );
    if (!teamMatches.some((m) => m.id === A.ui.lineupMatchId) && teamMatches[0]) A.ui.lineupMatchId = teamMatches[0].id;
    const sel = teamMatches.find((m) => m.id === A.ui.lineupMatchId);
    if (!sel) return '<section class="card"><p class="mute">Đội chưa có trận sắp diễn ra.</p></section>';
    const cur = (sel.lineups && sel.lineups[teamId]) || { starters: [], subs: [] };

    return `
      <section class="card">
        <label class="field" style="max-width:480px">Chọn trận
          <select id="lineup-match-sel">${teamMatches.map((m) => A.opt(m.id, `V${m.round}: ${A.teamName(m.homeId)} vs ${A.teamName(m.awayId)} (${m.date})`, sel.id)).join("")}</select>
        </label>
        <p class="mute">Chọn tối đa 11 cầu thủ chính thức và các cầu thủ dự bị. Cầu thủ treo giò bị mờ, không chọn được.</p>
        <form data-form="submit-lineup">
          <input type="hidden" name="matchId" value="${sel.id}">
          <input type="hidden" name="teamId" value="${teamId}">
          <div class="scroll"><table>
            <tr><th>Số</th><th>Cầu thủ</th><th>Tình trạng</th><th>Vai trò</th></tr>
            ${players.map((p) => {
              const st = disc[p.id] || { ban: 0, yellows: 0, reds: 0, reasons: [] };
              const banned = st.ban > 0;
              const role = cur.starters.includes(p.id) ? "starter" : cur.subs.includes(p.id) ? "sub" : "none";
              return `<tr class="${banned ? "dim" : ""}">
                <td>#${p.shirtNo}</td>
                <td><strong>${A.esc(p.name)}</strong><br><small class="mute">${p.position}</small></td>
                <td>${banned ? `<span class="pill r">Treo giò ${st.ban} trận</span>` : `<span class="pill g">Được thi đấu</span>`}</td>
                <td><select name="role_${p.id}" ${banned ? "disabled" : ""}>
                  <option value="none"${role === "none" ? " selected" : ""}>—</option>
                  <option value="starter"${role === "starter" ? " selected" : ""}>Chính thức</option>
                  <option value="sub"${role === "sub" ? " selected" : ""}>Dự bị</option>
                </select></td>
              </tr>`;
            }).join("")}
          </table></div>
          <div class="row" style="margin-top:10px">
            <button type="submit" class="ok">Nộp đội hình</button>
            <span class="mute">Đã nộp: ${cur.starters.length} chính thức, ${cur.subs.length} dự bị.</span>
          </div>
        </form>
      </section>`;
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
    const teamName = String(fd.get("teamName") || "").trim();
    const stadium = String(fd.get("stadium") || "").trim();
    const coach = String(fd.get("coach") || "").trim();
    let bad = false;
    if (!teamName) bad = A.fieldError(form, "teamName", "Nhập tên đội") || true;
    else if (A.data.teams.some((t) => t.id !== teamId && t.name.toLowerCase() === teamName.toLowerCase())) bad = A.fieldError(form, "teamName", "Tên đội đã tồn tại") || true;
    if (!stadium) bad = A.fieldError(form, "stadium", "Nhập sân nhà") || true;
    if (!coach) bad = A.fieldError(form, "coach", "Nhập tên huấn luyện viên") || true;
    if (bad) return;

    A.teamObj(teamId).name = teamName;
    const playerIds = A.data.players.filter((p) => p.teamId === teamId).map((p) => p.id);
    let reg = A.data.registrations.find((r) => r.seasonId === season.id && r.teamId === teamId);
    if (!reg) {
      reg = { id: A.data.seq.reg++, seasonId: season.id, teamId, stadium, coach, status: "pending", reason: "", playerIds };
      A.data.registrations.push(reg);
    } else {
      Object.assign(reg, { stadium, coach, playerIds, status: "pending", reason: "" });
    }
    A.pushNotification("btc", "Hồ sơ đội chờ duyệt", `Đội ${teamName} đã nộp hồ sơ mùa ${season.name}.`);
    A.logAudit("SUBMIT_REGISTRATION", `Đội ${teamName} nộp hồ sơ (${playerIds.length} cầu thủ).`);
    A.save();
    A.toast("Đã nộp hồ sơ — trạng thái Chờ duyệt.");
    A.render();
  };

  A.handlers["form:add-team-player"] = (form) => {
    const fd = new FormData(form);
    const season = A.activeSeason();
    const teamId = Number(fd.get("teamId"));
    const name = String(fd.get("name") || "").trim();
    const dob = String(fd.get("dob") || "");
    const shirtNo = Number(fd.get("shirtNo"));
    const position = String(fd.get("position"));
    let bad = false;
    if (!name) bad = A.fieldError(form, "name", "Nhập họ tên") || true;
    if (!dob) bad = A.fieldError(form, "dob", "Chọn ngày sinh") || true;
    else {
      const age = A.ageOf({ dob });
      if (age < season.minAge || age > season.maxAge) bad = A.fieldError(form, "dob", `Tuổi ${age} ngoài khoảng [${season.minAge}–${season.maxAge}]`) || true;
    }
    if (!(shirtNo >= 1 && shirtNo <= 99)) bad = A.fieldError(form, "shirtNo", "Số áo từ 1 đến 99") || true;
    else if (A.data.players.some((p) => p.teamId === teamId && p.shirtNo === shirtNo)) bad = A.fieldError(form, "shirtNo", `Số áo #${shirtNo} đã có trong đội`) || true;
    if (bad) return;

    const p = { id: A.data.seq.player++, teamId, shirtNo, name, dob, age: A.ageOf({ dob }), position };
    A.data.players.push(p);
    const reg = A.data.registrations.find((r) => r.seasonId === season.id && r.teamId === teamId);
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
      if (!k.startsWith("role_") || v === "none") continue;
      const pid = Number(k.slice(5));
      if (disc[pid] && disc[pid].ban > 0) return A.fieldError(form, k, `${A.playerName(pid)} đang bị treo giò`);
      (v === "starter" ? starters : subs).push(pid);
    }
    if (starters.length > 11) return A.fieldError(form, "matchId", `Chỉ được tối đa 11 cầu thủ chính thức (đang chọn ${starters.length})`);
    match.lineups = match.lineups || {};
    match.lineups[teamId] = { starters, subs, submittedAt: new Date().toISOString() };
    A.logAudit("SUBMIT_LINEUP", `Đội ${A.teamName(teamId)} nộp đội hình trận #${matchId} (${starters.length} chính, ${subs.length} dự bị).`);
    A.save();
    A.toast(`Đã nộp đội hình: ${starters.length} chính thức, ${subs.length} dự bị.`);
    A.render();
  };
})(window.NHEAdmin);
