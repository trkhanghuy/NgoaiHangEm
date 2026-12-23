"use strict";

/**
 * Màn hình BTC (QT2): Sinh lịch nháp, gán vòng/ngày giờ/sân/4 trọng tài,
 * kiểm tra xung đột (sân, cùng ngày, nghỉ >= 2 ngày, trọng tài, cùng địa phương),
 * công bố lịch, hoãn/đổi giờ và gửi thông báo.
 */
(function (A) {
  A.views.schedule = function () {
    const season = A.activeSeason();
    const matches = A.data.matches
      .filter((m) => m.seasonId === season.id)
      .sort((a, b) => a.round - b.round || a.date.localeCompare(b.date) || a.id - b.id);

    const refOpts = (sel) => A.data.referees.map((r) => A.opt(r.id, `${r.name} (${r.city})`, sel)).join("");

    const rows = matches.map((m) => {
      const conflicts = ["cancelled", "postponed", "finished"].includes(m.status)
        ? []
        : A.checkMatchConflicts(m, m.id);
      const pillCls = m.status === "finished" ? "" : m.status === "scheduled" ? "g" : m.status === "draft" ? "y" : "r";
      return `
        <tr>
          <td><strong>V${m.round}</strong><br><small class="mute">#${m.id}</small></td>
          <td><strong>${A.esc(A.teamName(m.homeId))}</strong> vs <strong>${A.esc(A.teamName(m.awayId))}</strong>
            ${conflicts.length ? conflicts.map((c) => `<div class="mute" style="color:#9c0c49">⚠ ${A.esc(c)}</div>`).join("") : ""}
          </td>
          <td>
            <form data-form="update-match-schedule" class="row" style="margin:0;gap:5px">
              <input type="hidden" name="matchId" value="${m.id}">
              <input type="date" name="date" value="${m.date}" ${m.status === "finished" ? "disabled" : ""} style="padding:5px">
              <input type="time" name="time" value="${m.time}" ${m.status === "finished" ? "disabled" : ""} style="padding:5px">
              <input type="text" name="stadium" value="${A.esc(m.stadium)}" ${m.status === "finished" ? "disabled" : ""} style="padding:5px;width:120px">
              <select name="main" ${m.status === "finished" ? "disabled" : ""} style="padding:5px">${refOpts(m.refs.main)}</select>
              <select name="ar1" ${m.status === "finished" ? "disabled" : ""} style="padding:5px">${refOpts(m.refs.ar1)}</select>
              <select name="ar2" ${m.status === "finished" ? "disabled" : ""} style="padding:5px">${refOpts(m.refs.ar2)}</select>
              <select name="fourth" ${m.status === "finished" ? "disabled" : ""} style="padding:5px">${refOpts(m.refs.fourth)}</select>
              ${m.status === "finished" ? "" : `<button type="submit" class="sm ok">Lưu</button>`}
            </form>
          </td>
          <td>
            <span class="pill ${pillCls}">${A.MATCH_STATUS_LABELS[m.status]}</span>
            ${m.published ? '<br><small class="mute">Đã công bố</small>' : '<br><small class="mute">Nháp</small>'}
          </td>
          <td>
            ${m.status === "finished" ? "—" : `
              <div class="row" style="margin:0">
                <button class="sm warn" data-action="postpone-match" data-id="${m.id}">Hoãn</button>
                <button class="sm hot" data-action="cancel-match" data-id="${m.id}">Hủy</button>
              </div>`}
          </td>
        </tr>`;
    }).join("");

    return `
      <section class="card">
        <div class="row" style="justify-content:space-between">
          <div>
            <h3>QT2 — Lập lịch & Phân công trọng tài (${A.esc(season.name)})</h3>
            <p class="mute">Điều lệ cùng địa phương: <strong>${season.allowSameCityRef ? "Cho phép" : "Không cho phép trọng tài bắt đội cùng địa phương"}</strong> · Nghỉ tối thiểu: <strong>2 ngày (48 giờ)</strong>.</p>
          </div>
          <div class="row" style="margin:0">
            <button class="alt" data-action="generate-schedule">Sinh lịch nháp</button>
            <button class="hot" data-action="publish-schedule">Công bố toàn bộ lịch</button>
          </div>
        </div>
      </section>

      <section class="card">
        <div class="scroll"><table>
          <tr><th>Vòng</th><th>Cặp đấu</th><th>Ngày / Giờ / Sân / 4 Trọng tài (Chính, Trợ lý 1, Trợ lý 2, Giám sát)</th><th>Trạng thái</th><th></th></tr>
          ${rows || '<tr><td colspan="5" class="mute">Chưa có trận nào. Bấm "Sinh lịch nháp" để tạo tự động.</td></tr>'}
        </table></div>
      </section>
    `;
  };

  A.handlers = A.handlers || {};

  A.handlers["click:generate-schedule"] = () => {
    const season = A.activeSeason();
    const res = A.generateRoundRobinDraft(season);
    if (!res.ok) return A.toast(res.message, "err");
    A.logAudit("GENERATE_SCHEDULE", `Sinh ${res.count} trận lịch nháp cho mùa ${season.name}.`);
    A.save();
    A.toast(res.count ? `Đã sinh ${res.count} trận lịch nháp mới.` : "Tất cả cặp đấu đã tồn tại.");
    A.render();
  };

  A.handlers["click:publish-schedule"] = () => {
    const season = A.activeSeason();
    const drafts = A.data.matches.filter((m) => m.seasonId === season.id && !m.published && m.status !== "cancelled");
    if (!drafts.length) return A.toast("Không có lịch nháp mới cần công bố.");
    for (const m of drafts) {
      const errs = A.checkMatchConflicts(m, m.id);
      if (errs.length) {
        return A.toast(`Chưa thể công bố: Trận #${m.id} lỗi — ${errs[0]}`, "err");
      }
    }
    drafts.forEach((m) => {
      m.published = true;
      if (m.status === "draft") m.status = "scheduled";
    });
    A.pushNotification("all", "Công bố lịch thi đấu mới", `BTC vừa công bố ${drafts.length} trận đấu mùa ${season.name}.`);
    A.logAudit("PUBLISH_SCHEDULE", `Công bố ${drafts.length} trận đấu.`);
    A.save();
    A.toast(`Đã công bố ${drafts.length} trận và gửi thông báo.`);
    A.render();
  };

  A.handlers["form:update-match-schedule"] = (form) => {
    const fd = new FormData(form);
    const id = Number(fd.get("matchId"));
    const m = A.data.matches.find((x) => x.id === id);
    if (!m) return;
    const candidate = Object.assign({}, m, {
      date: String(fd.get("date")),
      time: String(fd.get("time")),
      stadium: String(fd.get("stadium")).trim(),
      refs: {
        main: Number(fd.get("main")),
        ar1: Number(fd.get("ar1")),
        ar2: Number(fd.get("ar2")),
        fourth: Number(fd.get("fourth")),
      },
    });
    const errs = A.checkMatchConflicts(candidate, m.id);
    if (errs.length) {
      return A.toast("Xung đột lịch: " + errs[0], "err");
    }
    const changedTime = m.date !== candidate.date || m.time !== candidate.time || m.stadium !== candidate.stadium;
    Object.assign(m, {
      date: candidate.date,
      time: candidate.time,
      stadium: candidate.stadium,
      refs: candidate.refs,
      status: m.status === "postponed" ? "scheduled" : m.status,
    });
    if (changedTime && m.published) {
      A.pushNotification("all", `Cập nhật lịch trận #${m.id}`, `${A.teamName(m.homeId)} vs ${A.teamName(m.awayId)} chuyển sang ${m.date} ${m.time} tại ${m.stadium}.`);
    }
    A.logAudit("UPDATE_SCHEDULE", `Cập nhật lịch/trọng tài trận #${m.id} (${m.date} ${m.time}, ${m.stadium}).`);
    A.save();
    A.toast("Đã lưu lịch không xung đột" + (changedTime && m.published ? " & đã gửi thông báo." : "."));
    A.render();
  };

  A.handlers["click:postpone-match"] = (el) => {
    const m = A.data.matches.find((x) => x.id === Number(el.dataset.id));
    if (!m) return;
    m.status = "postponed";
    m.salesOpen = false;
    A.pushNotification("all", `Hoãn trận #${m.id}`, `Trận ${A.teamName(m.homeId)} vs ${A.teamName(m.awayId)} đã hoãn. Vé đã bán đủ điều kiện hoàn 100% hoặc chuyển lịch mới.`);
    A.logAudit("POSTPONE_MATCH", `Hoãn trận #${m.id}.`);
    A.save();
    A.toast("Đã hoãn trận và gửi thông báo.");
    A.render();
  };

  A.handlers["click:cancel-match"] = (el) => {
    const m = A.data.matches.find((x) => x.id === Number(el.dataset.id));
    if (!m) return;
    m.status = "cancelled";
    m.salesOpen = false;
    A.pushNotification("all", `Hủy trận #${m.id}`, `Trận ${A.teamName(m.homeId)} vs ${A.teamName(m.awayId)} đã bị hủy. Khách được hoàn tiền 100%.`);
    A.logAudit("CANCEL_MATCH", `Hủy trận #${m.id}.`);
    A.save();
    A.toast("Đã hủy trận và gửi thông báo.");
    A.render();
  };
})(window.NHEAdmin);
