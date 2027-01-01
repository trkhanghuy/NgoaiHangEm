"use strict";

/**
 * M04 Mùa giải (BTC) và M06 Duyệt đội (BTC) có trang chi tiết với 4 mục kiểm tra.
 */
(function (A) {
  const FORMAT_LABELS = { round_robin_2: "Vòng tròn 2 lượt", round_robin_1: "Vòng tròn 1 lượt", knockout: "Loại trực tiếp" };

  A.views.seasons = function () {
    const active = A.activeSeason();
    const q = (A.ui.seasonQ || "").trim().toLowerCase();
    const list = A.data.seasons.filter((s) => !q || s.name.toLowerCase().includes(q));
    const rows = list.map((s) => `
      <tr>
        <td><strong>${A.esc(s.name)}</strong></td>
        <td>${s.startDate} → ${s.endDate}</td>
        <td>${FORMAT_LABELS[s.format] || s.format}</td>
        <td>Tối đa ${s.maxTeams} đội · ${s.minPlayers}–${s.maxPlayers} cầu thủ · ${s.minAge}–${s.maxAge} tuổi</td>
        <td><span class="pill ${s.status === "completed" ? "" : s.status === "ongoing" ? "g" : "b"}">${A.SEASON_STATUS_LABELS[s.status] || s.status}</span></td>
        <td>${s.id === active.id ? '<span class="pill p">Đang chọn</span>' : `<button class="sm alt" data-action="select-season" data-id="${s.id}">Chọn</button>`}</td>
      </tr>`).join("");

    return `
      <section class="card">
        <h3>Tạo mùa giải</h3>
        <form data-form="create-season">
          <div class="form-grid">
            <label class="field">Tên mùa giải<input name="name" placeholder="Ngoại hạng Em Mùa 2027"></label>
            <label class="field">Ngày bắt đầu<input name="startDate" type="date" value="2027-03-01"></label>
            <label class="field">Ngày kết thúc<input name="endDate" type="date" value="2027-06-30"></label>
            <label class="field">Thể thức
              <select name="format">
                <option value="round_robin_2">Vòng tròn 2 lượt</option>
                <option value="round_robin_1">Vòng tròn 1 lượt</option>
                <option value="knockout">Loại trực tiếp</option>
              </select>
            </label>
            <label class="field">Số đội tối đa<input name="maxTeams" type="number" value="10"></label>
            <label class="field">Số cầu thủ tối thiểu<input name="minPlayers" type="number" value="11"></label>
            <label class="field">Số cầu thủ tối đa<input name="maxPlayers" type="number" value="25"></label>
            <label class="field">Tuổi tối thiểu<input name="minAge" type="number" value="16"></label>
            <label class="field">Tuổi tối đa<input name="maxAge" type="number" value="40"></label>
          </div>
          <div class="row"><label class="check"><input type="checkbox" name="allowSameCityRef"> Cho phép trọng tài cùng địa phương bắt trận</label></div>
          <button type="submit" class="hot">Tạo mùa giải</button>
          <span class="mute">Trạng thái sau khi tạo: Đang mở đăng ký.</span>
        </form>
      </section>
      <section class="card">
        <form data-form="season-filter" class="filters">
          <label class="field">Tìm kiếm<input name="q" value="${A.esc(A.ui.seasonQ || "")}" placeholder="Tên mùa giải"></label>
          <button type="submit" class="alt">Lọc</button>
        </form>
        <div class="scroll"><table>
          <tr><th>Mùa giải</th><th>Thời gian</th><th>Thể thức</th><th>Quy định</th><th>Trạng thái</th><th></th></tr>
          ${rows || '<tr><td colspan="6" class="mute">Không có mùa giải phù hợp.</td></tr>'}
        </table></div>
      </section>`;
  };

  A.views.review = function () {
    const season = A.activeSeason();
    const q = (A.ui.regQ || "").trim().toLowerCase();
    const st = A.ui.regStatus || "";
    const regs = A.data.registrations.filter(
      (r) => r.seasonId === season.id &&
        (!st || r.status === st) &&
        (!q || A.teamName(r.teamId).toLowerCase().includes(q))
    );
    const sel = A.data.registrations.find((r) => r.id === A.ui.reviewRegId && r.seasonId === season.id);

    const rows = regs.map((r) => `
      <tr class="${sel && sel.id === r.id ? "" : ""}">
        <td><strong>${A.esc(A.teamName(r.teamId))}</strong><br><small class="mute">${A.esc(r.stadium)} · ${A.esc(r.coach)}</small></td>
        <td>${r.playerIds.length}</td>
        <td><span class="pill ${r.status === "approved" ? "g" : r.status === "rejected" ? "r" : "y"}">${A.REG_STATUS_LABELS[r.status]}</span></td>
        <td><button class="sm alt" data-action="open-reg" data-id="${r.id}">Xem chi tiết</button></td>
      </tr>`).join("");

    let detail = "";
    if (sel) {
      const checks = A.registrationChecks(sel, season);
      const allOk = checks.every((c) => c.ok);
      const ps = sel.playerIds.map((id) => A.data.players.find((p) => p.id === id)).filter(Boolean);
      detail = `
        <section class="card">
          <h3>Chi tiết hồ sơ: ${A.esc(A.teamName(sel.teamId))}</h3>
          <p class="mute">Sân nhà: ${A.esc(sel.stadium)} · HLV: ${A.esc(sel.coach)} · Trạng thái: <span class="pill ${sel.status === "approved" ? "g" : sel.status === "rejected" ? "r" : "y"}">${A.REG_STATUS_LABELS[sel.status]}</span>${sel.reason ? " · Lý do trả về: " + A.esc(sel.reason) : ""}</p>
          <h4>Kết quả kiểm tra</h4>
          ${checks.map((c) => `
            <div class="check-item ${c.ok ? "ok" : "bad"}">
              <span class="ico">${c.ok ? "✔" : "✖"}</span>
              <div><strong>${A.esc(c.label)}</strong><div class="mute">${A.esc(c.detail)}</div></div>
            </div>`).join("")}
          <div class="scroll" style="margin:10px 0"><table>
            <tr><th>Số áo</th><th>Họ tên</th><th>Ngày sinh</th><th>Tuổi</th><th>Vị trí</th></tr>
            ${ps.map((p) => `<tr><td>#${p.shirtNo}</td><td>${A.esc(p.name)}</td><td>${p.dob || "—"}</td><td>${A.ageOf(p)}</td><td>${p.position}</td></tr>`).join("")}
          </table></div>
          <div class="grid-2">
            <div>
              <button class="ok" data-action="approve-reg" data-id="${sel.id}" ${!allOk || sel.status === "approved" ? "disabled" : ""}>Duyệt (Chính thức tham gia)</button>
              ${!allOk ? '<div class="mute">Cần đạt cả 4 mục kiểm tra mới được duyệt.</div>' : ""}
            </div>
            <form data-form="reject-reg">
              <input type="hidden" name="id" value="${sel.id}">
              <label class="field">Lý do trả về (bắt buộc)<textarea name="reason" placeholder="Nhập lý do..."></textarea></label>
              <button type="submit" class="warn" style="margin-top:6px">Trả về</button>
            </form>
          </div>
        </section>`;
    }

    return `
      <section class="card">
        <h3>Hồ sơ đội — ${A.esc(season.name)}</h3>
        <form data-form="reg-filter" class="filters">
          <label class="field">Tìm kiếm<input name="q" value="${A.esc(A.ui.regQ || "")}" placeholder="Tên đội"></label>
          <label class="field">Trạng thái
            <select name="status"><option value="">Tất cả</option>${Object.entries(A.REG_STATUS_LABELS).map(([k, v]) => A.opt(k, v, st)).join("")}</select>
          </label>
          <button type="submit" class="alt">Lọc</button>
        </form>
        <div class="scroll"><table>
          <tr><th>Đội</th><th>Cầu thủ</th><th>Trạng thái</th><th></th></tr>
          ${rows || '<tr><td colspan="4" class="mute">Không có hồ sơ phù hợp.</td></tr>'}
        </table></div>
      </section>
      ${detail}`;
  };

  A.handlers = A.handlers || {};

  A.handlers["form:season-filter"] = (form) => {
    A.ui.seasonQ = String(new FormData(form).get("q") || "");
    A.render();
  };
  A.handlers["form:reg-filter"] = (form) => {
    const fd = new FormData(form);
    A.ui.regQ = String(fd.get("q") || "");
    A.ui.regStatus = String(fd.get("status") || "");
    A.render();
  };

  A.handlers["form:create-season"] = (form) => {
    const fd = new FormData(form);
    const g = (k) => String(fd.get(k) || "").trim();
    const n = (k) => Number(fd.get(k));
    let bad = false;
    if (!g("name")) bad = A.fieldError(form, "name", "Nhập tên mùa giải") || true;
    if (!g("startDate")) bad = A.fieldError(form, "startDate", "Chọn ngày bắt đầu") || true;
    if (!g("endDate")) bad = A.fieldError(form, "endDate", "Chọn ngày kết thúc") || true;
    else if (g("startDate") && g("endDate") <= g("startDate")) bad = A.fieldError(form, "endDate", "Ngày kết thúc phải sau ngày bắt đầu") || true;
    if (!(n("maxTeams") >= 2)) bad = A.fieldError(form, "maxTeams", "Tối thiểu 2 đội") || true;
    if (!(n("minPlayers") >= 7)) bad = A.fieldError(form, "minPlayers", "Tối thiểu 7 cầu thủ") || true;
    if (n("maxPlayers") < n("minPlayers")) bad = A.fieldError(form, "maxPlayers", "Phải lớn hơn hoặc bằng số tối thiểu") || true;
    if (!(n("minAge") >= 10)) bad = A.fieldError(form, "minAge", "Tuổi tối thiểu không hợp lệ") || true;
    if (n("maxAge") < n("minAge")) bad = A.fieldError(form, "maxAge", "Phải lớn hơn hoặc bằng tuổi tối thiểu") || true;
    if (bad) return;

    const season = {
      id: A.data.seq.season++, name: g("name"), startDate: g("startDate"), endDate: g("endDate"),
      format: g("format"), maxTeams: n("maxTeams"), minPlayers: n("minPlayers"), maxPlayers: n("maxPlayers"),
      minAge: n("minAge"), maxAge: n("maxAge"), allowSameCityRef: fd.get("allowSameCityRef") === "on",
      yellowBanAt: 3, redBanMatches: 1, status: "registration_open",
    };
    A.data.seasons.push(season);
    A.data.activeSeasonId = season.id;
    A.logAudit("CREATE_SEASON", `Tạo mùa giải "${season.name}" (Đang mở đăng ký).`);
    A.save();
    A.toast(`Đã tạo mùa giải "${season.name}".`);
    A.render();
  };

  A.handlers["click:select-season"] = (el) => {
    A.data.activeSeasonId = Number(el.dataset.id);
    A.ui.reviewRegId = null;
    A.save();
    A.render();
  };

  A.handlers["click:open-reg"] = (el) => {
    A.ui.reviewRegId = Number(el.dataset.id);
    A.render();
  };

  A.handlers["click:approve-reg"] = (el) => {
    const reg = A.data.registrations.find((r) => r.id === Number(el.dataset.id));
    if (!reg) return;
    const season = A.activeSeason();
    if (season.teamsLocked) return A.toast("Đã chốt danh sách đội. Hãy mở lại danh sách ở mục Lịch và trọng tài.", "err");
    if (A.validateRegistration(reg, season).length) return A.toast("Hồ sơ chưa đạt đủ điều kiện kiểm tra.", "err");
    const approvedCnt = A.data.registrations.filter((r) => r.seasonId === season.id && r.status === "approved").length;
    if (approvedCnt >= season.maxTeams) return A.toast(`Mùa giải đã đủ ${season.maxTeams} đội.`, "err");
    if (!confirm(`Duyệt hồ sơ đội ${A.teamName(reg.teamId)}?`)) return;
    reg.status = "approved";
    reg.reason = "";
    A.pushNotification("team_manager", "Hồ sơ đã được duyệt", `Đội ${A.teamName(reg.teamId)} chính thức tham gia mùa ${season.name}.`);
    A.logAudit("APPROVE_TEAM", `Duyệt hồ sơ đội ${A.teamName(reg.teamId)}.`);
    A.save();
    A.toast(`Đã duyệt ${A.teamName(reg.teamId)} — Chính thức tham gia.`);
    A.render();
  };

  A.handlers["form:reject-reg"] = (form) => {
    const fd = new FormData(form);
    const reg = A.data.registrations.find((r) => r.id === Number(fd.get("id")));
    const reason = String(fd.get("reason") || "").trim();
    if (!reg) return;
    if (!reason) return A.fieldError(form, "reason", "Bắt buộc ghi lý do trả về");
    if (!confirm(`Trả về hồ sơ đội ${A.teamName(reg.teamId)}?`)) return;
    reg.status = "rejected";
    reg.reason = reason;
    A.pushNotification("team_manager", "Hồ sơ bị trả về", `Đội ${A.teamName(reg.teamId)} bị trả về. Lý do: ${reason}`);
    A.logAudit("REJECT_TEAM", `Trả về hồ sơ đội ${A.teamName(reg.teamId)}: ${reason}`);
    A.save();
    A.toast(`Đã trả về hồ sơ ${A.teamName(reg.teamId)}.`);
    A.render();
  };
})(window.NHEAdmin);
