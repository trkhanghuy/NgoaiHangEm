"use strict";

/**
 * Màn hình BTC (QT1): Tạo mùa giải & Duyệt/Trả về hồ sơ đăng ký đội.
 */
(function (A) {
  A.views.seasons = function () {
    const active = A.activeSeason();
    const seasonRows = A.data.seasons.map((s) => `
      <tr>
        <td><strong>${A.esc(s.name)}</strong></td>
        <td>${s.startDate} → ${s.endDate}</td>
        <td>${s.format === "round_robin_2" ? "Vòng tròn 2 lượt" : s.format === "round_robin_1" ? "Vòng tròn 1 lượt" : "Loại trực tiếp"}</td>
        <td>Tối đa ${s.maxTeams} đội · ${s.minPlayers}–${s.maxPlayers} CT · ${s.minAge}–${s.maxAge} tuổi</td>
        <td><span class="pill ${s.status === "completed" ? "" : s.status === "ongoing" ? "g" : "b"}">${A.SEASON_STATUS_LABELS[s.status] || s.status}</span></td>
        <td>
          ${s.id === active.id
            ? '<span class="pill p">Đang chọn</span>'
            : `<button class="sm alt" data-action="select-season" data-id="${s.id}">Chọn</button>`}
        </td>
      </tr>`).join("");

    const regs = A.data.registrations.filter((r) => r.seasonId === active.id);
    const regRows = regs.map((r) => {
      const errs = A.validateRegistration(r, active);
      const pillCls = r.status === "approved" ? "g" : r.status === "rejected" ? "r" : "y";
      return `
        <tr>
          <td><strong>${A.esc(A.teamName(r.teamId))}</strong><br><small class="mute">${A.esc(r.stadium)} · ${A.esc(r.coach)}</small></td>
          <td>${r.playerIds.length} cầu thủ</td>
          <td>${errs.length
            ? errs.map((e) => `<div class="mute" style="color:#9c0c49">⚠ ${A.esc(e)}</div>`).join("")
            : '<span class="pill g">Đạt điều kiện</span>'}</td>
          <td><span class="pill ${pillCls}">${A.REG_STATUS_LABELS[r.status]}</span>${r.reason ? `<br><small class="mute">Lý do: ${A.esc(r.reason)}</small>` : ""}</td>
          <td>
            <div class="row" style="margin:0">
              ${r.status !== "approved"
                ? `<button class="sm ok" data-action="approve-reg" data-id="${r.id}" ${errs.length ? "disabled" : ""}>Duyệt</button>`
                : ""}
              ${r.status !== "rejected"
                ? `<button class="sm warn" data-action="reject-reg" data-id="${r.id}">Trả về</button>`
                : ""}
            </div>
          </td>
        </tr>`;
    }).join("");

    return `
      <section class="card">
        <h3>QT1.1 — Tạo mùa giải mới</h3>
        <form data-form="create-season">
          <div class="form-grid">
            <label class="field">Tên mùa giải
              <input name="name" required placeholder="Ngoại hạng Em Mùa 2027">
            </label>
            <label class="field">Ngày bắt đầu
              <input name="startDate" type="date" required value="2027-03-01">
            </label>
            <label class="field">Ngày kết thúc
              <input name="endDate" type="date" required value="2027-06-30">
            </label>
            <label class="field">Thể thức
              <select name="format">
                <option value="round_robin_2">Vòng tròn 2 lượt</option>
                <option value="round_robin_1">Vòng tròn 1 lượt</option>
                <option value="knockout">Loại trực tiếp</option>
              </select>
            </label>
            <label class="field">Số đội tối đa
              <input name="maxTeams" type="number" min="2" max="32" value="10">
            </label>
            <label class="field">Cầu thủ tối thiểu
              <input name="minPlayers" type="number" min="7" max="25" value="11">
            </label>
            <label class="field">Cầu thủ tối đa
              <input name="maxPlayers" type="number" min="11" max="35" value="25">
            </label>
            <label class="field">Tuổi tối thiểu
              <input name="minAge" type="number" min="12" max="25" value="16">
            </label>
            <label class="field">Tuổi tối đa
              <input name="maxAge" type="number" min="25" max="60" value="40">
            </label>
          </div>
          <div class="row">
            <label class="check"><input type="checkbox" name="allowSameCityRef"> Cho phép trọng tài cùng địa phương bắt trận</label>
          </div>
          <button type="submit" class="hot">Tạo mùa giải (Đang mở đăng ký)</button>
        </form>
      </section>

      <section class="card">
        <h3>Danh sách mùa giải</h3>
        <div class="scroll"><table>
          <tr><th>Mùa giải</th><th>Thời gian</th><th>Thể thức</th><th>Quy định</th><th>Trạng thái</th><th></th></tr>
          ${seasonRows}
        </table></div>
      </section>

      <section class="card">
        <h3>QT1.2 — Duyệt hồ sơ đội (${A.esc(active.name)})</h3>
        <p class="mute">Hệ thống tự động kiểm tra: số lượng cầu thủ [${active.minPlayers}–${active.maxPlayers}], không trùng số áo, không trùng cầu thủ giữa 2 đội cùng mùa, độ tuổi [${active.minAge}–${active.maxAge}].</p>
        <div class="scroll"><table>
          <tr><th>Đội / Sân nhà / HLV</th><th>Cầu thủ</th><th>Kiểm tra tự động</th><th>Trạng thái</th><th>Quyết định BTC</th></tr>
          ${regRows || '<tr><td colspan="5" class="mute">Chưa có hồ sơ đội nào.</td></tr>'}
        </table></div>
      </section>
    `;
  };

  A.handlers = A.handlers || {};

  A.handlers["form:create-season"] = (form) => {
    const fd = new FormData(form);
    const startDate = String(fd.get("startDate"));
    const endDate = String(fd.get("endDate"));
    if (endDate <= startDate) {
      return A.toast("Ngày kết thúc phải sau ngày bắt đầu.", "err");
    }
    const season = {
      id: A.data.seq.season++,
      name: String(fd.get("name")).trim(),
      startDate,
      endDate,
      format: String(fd.get("format")),
      maxTeams: Number(fd.get("maxTeams")),
      minPlayers: Number(fd.get("minPlayers")),
      maxPlayers: Number(fd.get("maxPlayers")),
      minAge: Number(fd.get("minAge")),
      maxAge: Number(fd.get("maxAge")),
      allowSameCityRef: fd.get("allowSameCityRef") === "on",
      yellowBanAt: 3,
      redBanMatches: 1,
      status: "registration_open",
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
    A.save();
    A.render();
  };

  A.handlers["click:approve-reg"] = (el) => {
    const reg = A.data.registrations.find((r) => r.id === Number(el.dataset.id));
    if (!reg) return;
    const season = A.activeSeason();
    const errs = A.validateRegistration(reg, season);
    if (errs.length) return A.toast("Hồ sơ chưa đạt: " + errs[0], "err");
    const approvedCnt = A.data.registrations.filter((r) => r.seasonId === season.id && r.status === "approved").length;
    if (approvedCnt >= season.maxTeams) return A.toast(`Mùa giải đã đủ ${season.maxTeams} đội.`, "err");

    reg.status = "approved";
    reg.reason = "";
    A.pushNotification("team_manager", "Hồ sơ đã được duyệt", `Đội ${A.teamName(reg.teamId)} chính thức tham gia mùa ${season.name}.`);
    A.logAudit("APPROVE_TEAM", `Duyệt hồ sơ đội ${A.teamName(reg.teamId)}.`);
    A.save();
    A.toast(`Đã duyệt ${A.teamName(reg.teamId)} — Chính thức tham gia.`);
    A.render();
  };

  A.handlers["click:reject-reg"] = (el) => {
    const reg = A.data.registrations.find((r) => r.id === Number(el.dataset.id));
    if (!reg) return;
    const reason = prompt("Nhập lý do trả về hồ sơ cho đội " + A.teamName(reg.teamId) + ":", "Thiếu giấy tờ hợp lệ");
    if (reason === null) return;
    reg.status = "rejected";
    reg.reason = reason.trim() || "Không đạt yêu cầu điều lệ.";
    A.pushNotification("team_manager", "Hồ sơ bị trả về", `Đội ${A.teamName(reg.teamId)} bị trả về. Lý do: ${reg.reason}`);
    A.logAudit("REJECT_TEAM", `Trả về hồ sơ đội ${A.teamName(reg.teamId)}: ${reg.reason}`);
    A.save();
    A.toast(`Đã trả về hồ sơ ${A.teamName(reg.teamId)}.`);
    A.render();
  };
})(window.NHEAdmin);
