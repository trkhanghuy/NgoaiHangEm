"use strict";

/**
 * M07 Lịch thi đấu (BTC): Chốt danh sách đội, Sinh lịch, Công bố lịch, sửa vòng/ngày giờ/sân, hoãn/hủy.
 * M08 Phân công trọng tài (BTC): trọng tài chính, 2 trợ lý, 1 giám sát.
 */
(function (A) {
  function seasonMatches(season) {
    const q = (A.ui.schQ || "").trim().toLowerCase();
    const round = Number(A.ui.schRound) || 0;
    const st = A.ui.schStatus || "";
    return A.data.matches
      .filter((m) => m.seasonId === season.id)
      .filter((m) => !round || m.round === round)
      .filter((m) => !st || m.status === st)
      .filter((m) => !q || (A.teamName(m.homeId) + " " + A.teamName(m.awayId)).toLowerCase().includes(q))
      .sort((a, b) => a.round - b.round || a.date.localeCompare(b.date) || a.id - b.id);
  }

  A.views.schedule = function () {
    const season = A.activeSeason();
    const all = A.data.matches.filter((m) => m.seasonId === season.id);
    const matches = seasonMatches(season);
    const maxRound = all.reduce((x, m) => Math.max(x, m.round), 0);
    const approved = A.data.registrations.filter((r) => r.seasonId === season.id && r.status === "approved").length;
    const refOpts = (sel) => A.data.referees.map((r) => A.opt(r.id, `${r.name} (${r.city})`, sel)).join("");

    const rows = matches.map((m) => {
      const locked = m.status === "finished";
      const errs = ["cancelled", "postponed", "finished"].includes(m.status) ? [] : A.checkMatchConflicts(m, m.id);
      const pill = m.status === "finished" ? "" : m.status === "scheduled" ? "g" : m.status === "draft" ? "y" : "r";
      return `
        <tr>
          <td>${m.round}</td>
          <td><strong>${A.esc(A.teamName(m.homeId))}</strong></td>
          <td><strong>${A.esc(A.teamName(m.awayId))}</strong></td>
          <td>${m.date} ${m.time}</td>
          <td>${A.esc(m.stadium)}</td>
          <td><span class="pill ${pill}">${A.MATCH_STATUS_LABELS[m.status]}</span>${errs.length ? `<div class="field-error">${A.esc(errs[0])}</div>` : ""}</td>
          <td>${locked ? "" : `<button class="sm alt" data-action="edit-match" data-id="${m.id}">Sửa</button>`}</td>
        </tr>`;
    }).join("");

    const em = all.find((m) => m.id === A.ui.editMatchId && m.status !== "finished");
    const editForm = em ? `
      <section class="card">
        <h3>Sửa trận #${em.id}: ${A.esc(A.teamName(em.homeId))} vs ${A.esc(A.teamName(em.awayId))}</h3>
        <form data-form="update-match-schedule">
          <input type="hidden" name="matchId" value="${em.id}">
          <div class="form-grid">
            <label class="field">Vòng<input name="round" type="number" value="${em.round}"></label>
            <label class="field">Ngày<input name="date" type="date" value="${em.date}"></label>
            <label class="field">Giờ<input name="time" type="time" value="${em.time}"></label>
            <label class="field">Sân<input name="stadium" value="${A.esc(em.stadium)}"></label>
          </div>
          <div class="row">
            <button type="submit" class="ok">Lưu (Đã lên lịch)</button>
            <button type="button" class="warn" data-action="postpone-match" data-id="${em.id}">Hoãn trận</button>
            <button type="button" class="hot" data-action="cancel-match" data-id="${em.id}">Hủy trận</button>
            <button type="button" class="alt" data-action="close-edit-match">Đóng</button>
          </div>
        </form>
      </section>` : "";

    const rm = all.find((m) => m.id === A.ui.refMatchId && m.status !== "finished") || all.find((m) => m.status !== "finished");
    const refSection = rm ? `
      <section class="card">
        <h3>Phân công trọng tài</h3>
        <p class="mute">Điều lệ trọng tài cùng địa phương: <strong>${season.allowSameCityRef ? "Cho phép" : "Không cho phép"}</strong>.</p>
        <form data-form="assign-refs">
          <div class="form-grid">
            <label class="field">Chọn trận
              <select id="ref-match-sel" name="matchId">${all.filter((m) => m.status !== "finished").map((m) => A.opt(m.id, `V${m.round}: ${A.teamName(m.homeId)} vs ${A.teamName(m.awayId)} (${m.date})`, rm.id)).join("")}</select>
            </label>
            <label class="field">Trọng tài chính<select name="main">${refOpts(rm.refs.main)}</select></label>
            <label class="field">Trợ lý 1<select name="ar1">${refOpts(rm.refs.ar1)}</select></label>
            <label class="field">Trợ lý 2<select name="ar2">${refOpts(rm.refs.ar2)}</select></label>
            <label class="field">Giám sát<select name="fourth">${refOpts(rm.refs.fourth)}</select></label>
          </div>
          <button type="submit" class="ok">Lưu phân công</button>
        </form>
      </section>` : "";

    return `
      <section class="card">
        <div class="row">
          <button class="${season.teamsLocked ? "alt" : "hot"}" data-action="lock-teams">${season.teamsLocked ? "Mở lại danh sách đội" : "Chốt danh sách đội"}</button>
          <button class="alt" data-action="generate-schedule" ${season.teamsLocked ? "" : "disabled"}>Sinh lịch</button>
          <button class="hot" data-action="publish-schedule">Công bố lịch</button>
          <span class="mute">${approved} đội đã duyệt · Danh sách: ${season.teamsLocked ? "đã chốt" : "chưa chốt"}</span>
        </div>
        <form data-form="sched-filter" class="filters">
          <label class="field">Tìm kiếm<input name="q" value="${A.esc(A.ui.schQ || "")}" placeholder="Tên đội"></label>
          <label class="field">Vòng
            <select name="round"><option value="">Tất cả</option>${Array.from({ length: maxRound }, (_, i) => A.opt(i + 1, "Vòng " + (i + 1), A.ui.schRound)).join("")}</select>
          </label>
          <label class="field">Trạng thái
            <select name="status"><option value="">Tất cả</option>${Object.entries(A.MATCH_STATUS_LABELS).map(([k, v]) => A.opt(k, v, A.ui.schStatus)).join("")}</select>
          </label>
          <button type="submit" class="alt">Lọc</button>
        </form>
        <div class="scroll"><table>
          <tr><th>Vòng</th><th>Đội nhà</th><th>Đội khách</th><th>Ngày giờ</th><th>Sân</th><th>Trạng thái</th><th></th></tr>
          ${rows || '<tr><td colspan="7" class="mute">Chưa có trận. Chốt danh sách đội rồi bấm Sinh lịch.</td></tr>'}
        </table></div>
      </section>
      ${editForm}
      ${refSection}`;
  };

  A.handlers = A.handlers || {};

  A.handlers["form:sched-filter"] = (form) => {
    const fd = new FormData(form);
    A.ui.schQ = String(fd.get("q") || "");
    A.ui.schRound = String(fd.get("round") || "");
    A.ui.schStatus = String(fd.get("status") || "");
    A.render();
  };
  A.handlers["click:edit-match"] = (el) => { A.ui.editMatchId = Number(el.dataset.id); A.render(); };
  A.handlers["click:close-edit-match"] = () => { A.ui.editMatchId = null; A.render(); };
  A.handlers["change:ref-match-sel"] = (el) => { A.ui.refMatchId = Number(el.value); A.render(); };

  A.handlers["click:lock-teams"] = () => {
    const season = A.activeSeason();
    if (season.teamsLocked) {
      if (!confirm("Mở lại danh sách đội?")) return;
      season.teamsLocked = false;
    } else {
      const n = A.data.registrations.filter((r) => r.seasonId === season.id && r.status === "approved").length;
      if (n < 2) return A.toast("Cần ít nhất 2 đội đã duyệt để chốt danh sách.", "err");
      if (!confirm(`Chốt danh sách ${n} đội? Sau khi chốt sẽ không duyệt thêm đội.`)) return;
      season.teamsLocked = true;
    }
    A.logAudit("LOCK_TEAMS", `${season.teamsLocked ? "Chốt" : "Mở lại"} danh sách đội mùa ${season.name}.`);
    A.save();
    A.render();
  };

  A.handlers["click:generate-schedule"] = () => {
    const season = A.activeSeason();
    if (!season.teamsLocked) return A.toast("Hãy chốt danh sách đội trước khi sinh lịch.", "err");
    const res = A.generateRoundRobinDraft(season);
    if (!res.ok) return A.toast(res.message, "err");
    A.logAudit("GENERATE_SCHEDULE", `Sinh ${res.count} trận lịch nháp cho mùa ${season.name}.`);
    A.save();
    A.toast(res.count ? `Đã sinh ${res.count} trận lịch nháp.` : "Tất cả cặp đấu đã tồn tại.");
    A.render();
  };

  A.handlers["click:publish-schedule"] = () => {
    const season = A.activeSeason();
    const drafts = A.data.matches.filter((m) => m.seasonId === season.id && !m.published && m.status !== "cancelled");
    if (!drafts.length) return A.toast("Không có lịch nháp mới cần công bố.");
    for (const m of drafts) {
      const errs = A.checkMatchConflicts(m, m.id);
      if (errs.length) return A.toast(`Chưa thể công bố: trận #${m.id} — ${errs[0]}`, "err");
    }
    if (!confirm(`Công bố ${drafts.length} trận đấu?`)) return;
    drafts.forEach((m) => { m.published = true; if (m.status === "draft") m.status = "scheduled"; });
    A.pushNotification("all", "Công bố lịch thi đấu mới", `BTC vừa công bố ${drafts.length} trận đấu mùa ${season.name}.`);
    A.logAudit("PUBLISH_SCHEDULE", `Công bố ${drafts.length} trận đấu.`);
    A.save();
    A.toast(`Đã công bố ${drafts.length} trận và gửi thông báo.`);
    A.render();
  };

  A.handlers["form:update-match-schedule"] = (form) => {
    const fd = new FormData(form);
    const m = A.data.matches.find((x) => x.id === Number(fd.get("matchId")));
    if (!m) return;
    const cand = Object.assign({}, m, {
      round: Number(fd.get("round")), date: String(fd.get("date")), time: String(fd.get("time")), stadium: String(fd.get("stadium") || "").trim(),
    });
    let bad = false;
    if (!(cand.round >= 1)) bad = A.fieldError(form, "round", "Vòng phải từ 1 trở lên") || true;
    if (!cand.date) bad = A.fieldError(form, "date", "Chọn ngày") || true;
    if (!cand.time) bad = A.fieldError(form, "time", "Chọn giờ") || true;
    if (!cand.stadium) bad = A.fieldError(form, "stadium", "Nhập sân") || true;
    if (bad) return;
    const errs = A.checkMatchConflicts(cand, m.id);
    if (errs.length) {
      const field = /Sân/.test(errs[0]) ? "stadium" : "date";
      return A.fieldError(form, field, errs[0]);
    }
    const changed = m.date !== cand.date || m.time !== cand.time || m.stadium !== cand.stadium;
    Object.assign(m, { round: cand.round, date: cand.date, time: cand.time, stadium: cand.stadium, status: ["postponed", "draft"].includes(m.status) ? (m.published ? "scheduled" : "draft") : m.status });
    if (changed && m.published) {
      A.pushNotification("all", `Cập nhật lịch trận #${m.id}`, `${A.teamName(m.homeId)} vs ${A.teamName(m.awayId)} chuyển sang ${m.date} ${m.time} tại ${m.stadium}.`);
    }
    A.logAudit("UPDATE_SCHEDULE", `Cập nhật lịch trận #${m.id} (V${m.round}, ${m.date} ${m.time}, ${m.stadium}).`);
    A.ui.editMatchId = null;
    A.save();
    A.toast("Đã lưu lịch không xung đột" + (changed && m.published ? " và gửi thông báo." : "."));
    A.render();
  };

  A.handlers["form:assign-refs"] = (form) => {
    const fd = new FormData(form);
    const m = A.data.matches.find((x) => x.id === Number(fd.get("matchId")));
    if (!m) return;
    const cand = Object.assign({}, m, { refs: { main: Number(fd.get("main")), ar1: Number(fd.get("ar1")), ar2: Number(fd.get("ar2")), fourth: Number(fd.get("fourth")) } });
    const errs = A.checkMatchConflicts(cand, m.id).filter((e) => /trọng tài|phân công/i.test(e));
    if (errs.length) return A.fieldError(form, "main", errs[0]);
    m.refs = cand.refs;
    A.logAudit("ASSIGN_REFEREES", `Phân công trọng tài trận #${m.id}.`);
    A.save();
    A.toast(`Đã lưu phân công trọng tài trận #${m.id}.`);
    A.render();
  };

  function stopMatch(el, status, word) {
    const m = A.data.matches.find((x) => x.id === Number(el.dataset.id));
    if (!m) return;
    if (!confirm(`${word} trận #${m.id} (${A.teamName(m.homeId)} vs ${A.teamName(m.awayId)})?`)) return;
    m.status = status;
    m.salesOpen = false;
    A.pushNotification("all", `${word} trận #${m.id}`, `Trận ${A.teamName(m.homeId)} vs ${A.teamName(m.awayId)} đã ${word.toLowerCase()}. Vé được hoàn tiền hoặc đổi sang ngày mới.`);
    A.logAudit(status === "postponed" ? "POSTPONE_MATCH" : "CANCEL_MATCH", `${word} trận #${m.id}.`);
    A.ui.editMatchId = null;
    A.save();
    A.toast(`Đã ${word.toLowerCase()} trận và gửi thông báo.`);
    A.render();
  }
  A.handlers["click:postpone-match"] = (el) => stopMatch(el, "postponed", "Hoãn");
  A.handlers["click:cancel-match"] = (el) => stopMatch(el, "cancelled", "Hủy");
})(window.NHEAdmin);
