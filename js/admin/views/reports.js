"use strict";

/**
 * M16 Tổng kết mùa (BTC): nút Chốt BXH chỉ bật khi mọi trận đã kết thúc,
 * hiện vô địch, á quân, vua phá lưới, đội fair-play, nút Kết thúc mùa giải.
 * M17 Báo cáo (BTC): bộ lọc mùa giải/vòng/trận, 5 báo cáo riêng (BXH, vua phá lưới,
 * doanh thu vé, khán giả & lấp đầy, thẻ phạt), xuất CSV cho từng báo cáo.
 */
(function (A) {
  function reportFilterState() {
    const seasonId = Number(A.ui.repSeasonId) || A.activeSeason().id;
    const round = Number(A.ui.repRound) || 0;
    const matchId = Number(A.ui.repMatchId) || 0;
    const kind = A.ui.repKind || "standings";
    return { seasonId, round, matchId, kind };
  }

  function buildReportData(seasonId, round, matchId) {
    const seasonMatches = A.data.matches.filter((m) => m.seasonId === seasonId);
    const filteredMatches = seasonMatches.filter(
      (m) => (!round || m.round === round) && (!matchId || m.id === matchId)
    );
    const fIds = new Set(filteredMatches.map((m) => m.id));
    const standings = A.computeStandings(seasonId, (m) => fIds.has(m.id));
    const disc = {};
    for (const p of A.data.players) {
      disc[p.id] = { playerId: p.id, teamId: p.teamId, goals: 0, ownGoals: 0, yellows: 0, reds: 0 };
    }
    for (const m of filteredMatches) {
      if (m.status !== "finished") continue;
      for (const ev of m.events || []) {
        const d = disc[ev.playerId];
        if (!d) continue;
        if (ev.type === "goal") d.goals++;
        if (ev.type === "own_goal") d.ownGoals++;
        if (ev.type === "yellow") d.yellows++;
        if (ev.type === "red") d.reds++;
      }
    }
    const scorers = Object.values(disc)
      .filter((d) => d.goals > 0)
      .sort((a, b) => b.goals - a.goals || A.playerName(a.playerId).localeCompare(A.playerName(b.playerId)));
    const cards = Object.values(disc)
      .filter((d) => d.yellows > 0 || d.reds > 0)
      .sort((a, b) => (b.reds * 3 + b.yellows) - (a.reds * 3 + a.yellows));

    const cap = A.standCapacity();
    const ticketRows = filteredMatches.map((m) => {
      const sold = A.data.tickets.filter((t) => t.matchId === m.id && ["sold", "used"].includes(t.status));
      const used = sold.filter((t) => t.status === "used");
      const rev = sold.reduce((s, t) => s + t.price, 0);
      return { m, sold: sold.length, used: used.length, rev, occ: cap ? (sold.length / cap) * 100 : 0 };
    });

    return { seasonMatches, filteredMatches, standings, scorers, cards, ticketRows, cap };
  }

  // M16: Tổng kết mùa
  A.views.summary = function () {
    const season = A.activeSeason();
    const seasonMatches = A.data.matches.filter((m) => m.seasonId === season.id);
    const unfinished = seasonMatches.filter((m) => !["finished", "cancelled"].includes(m.status));
    const canClose = unfinished.length === 0 && seasonMatches.length > 0;
    const standings = A.computeStandings(season.id);
    const disc = A.computeDiscipline(season.id);
    const topScorer = Object.values(disc)
      .filter((d) => d.goals > 0)
      .sort((a, b) => b.goals - a.goals)[0];
    const champion = standings[0];
    const runnerUp = standings[1];
    const fairPlay = standings.slice().sort((a, b) => a.fairPlayPts - b.fairPlayPts || b.pts - a.pts)[0];

    return `
      <section class="card">
        <div class="row" style="justify-content:space-between">
          <div>
            <h3>Tổng kết mùa giải — ${A.esc(season.name)}</h3>
            <div class="mute">Trạng thái: <span class="pill ${season.status === "completed" ? "g" : "b"}">${A.SEASON_STATUS_LABELS[season.status]}</span> · BXH: <strong>${season.standingsLocked ? "Đã chốt" : "Chưa chốt"}</strong></div>
          </div>
          <div class="row" style="margin:0">
            <button type="button" class="ok" data-action="lock-standings" ${canClose && !season.standingsLocked && season.status !== "completed" ? "" : "disabled"}>Chốt BXH</button>
            <button type="button" class="hot" data-action="close-season" ${canClose && season.standingsLocked && season.status !== "completed" ? "" : "disabled"}>Kết thúc mùa giải</button>
          </div>
        </div>
        ${
          unfinished.length
            ? `<div class="alert y" style="margin-top:10px">Còn ${unfinished.length} trận chưa kết thúc. Nút Chốt BXH chỉ bật khi mọi trận đã kết thúc.</div>`
            : !season.standingsLocked
              ? '<div class="alert g" style="margin-top:10px">Mọi trận đã kết thúc. Bạn có thể bấm Chốt BXH.</div>'
              : ""
        }
      </section>

      <div class="grid">
        <div class="card"><div class="mute">Vô địch</div><div class="num sm-num">${champion ? A.esc(champion.teamName) : "—"}</div><div class="mute">${champion ? `${champion.pts} điểm · HS ${champion.GD}` : ""}</div></div>
        <div class="card"><div class="mute">Á quân</div><div class="num sm-num">${runnerUp ? A.esc(runnerUp.teamName) : "—"}</div><div class="mute">${runnerUp ? `${runnerUp.pts} điểm · HS ${runnerUp.GD}` : ""}</div></div>
        <div class="card"><div class="mute">Vua phá lưới</div><div class="num sm-num">${topScorer ? A.esc(A.playerName(topScorer.playerId)) : "—"}</div><div class="mute">${topScorer ? `${topScorer.goals} bàn · ${A.teamName(topScorer.teamId)}` : ""}</div></div>
        <div class="card"><div class="mute">Đội fair-play</div><div class="num sm-num">${fairPlay ? A.esc(fairPlay.teamName) : "—"}</div><div class="mute">${fairPlay ? `${fairPlay.fairPlayPts} điểm phạt (${fairPlay.yellows}V, ${fairPlay.reds}Đ)` : ""}</div></div>
      </div>

      <section class="card">
        <h3>Bảng xếp hạng</h3>
        <div class="scroll"><table>
          <tr><th>#</th><th>Đội</th><th>Trận</th><th>T</th><th>H</th><th>B</th><th>BT</th><th>BB</th><th>HS</th><th>Điểm</th><th>V/Đ</th></tr>
          ${standings
            .map(
              (r, i) => `
            <tr>
              <td>${i + 1}</td><td><strong>${A.esc(r.teamName)}</strong></td>
              <td>${r.P}</td><td>${r.W}</td><td>${r.D}</td><td>${r.L}</td>
              <td>${r.GF}</td><td>${r.GA}</td><td>${r.GD}</td><td><strong>${r.pts}</strong></td>
              <td class="mute">${r.yellows}/${r.reds}</td>
            </tr>`
            )
            .join("")}
        </table></div>
      </section>
    `;
  };

  // M17: Báo cáo (5 báo cáo + bộ lọc + xuất file)
  A.views.reports = function () {
    const { seasonId, round, matchId, kind } = reportFilterState();
    const { seasonMatches, standings, scorers, cards, ticketRows, cap } = buildReportData(seasonId, round, matchId);
    const maxRound = seasonMatches.reduce((x, m) => Math.max(x, m.round), 0);

    const totalRev = ticketRows.reduce((s, x) => s + x.rev, 0);
    const totalSold = ticketRows.reduce((s, x) => s + x.sold, 0);
    const totalAtt = ticketRows.reduce((s, x) => s + x.used, 0);
    const avgOcc = ticketRows.length ? ticketRows.reduce((s, x) => s + x.occ, 0) / ticketRows.length : 0;

    const tabs = [
      ["standings", "Bảng xếp hạng"],
      ["scorers", "Vua phá lưới"],
      ["revenue", "Doanh thu vé"],
      ["occupancy", "Khán giả & lấp đầy"],
      ["cards", "Thẻ phạt"],
    ];

    let body = "";
    if (kind === "standings") {
      body = `<table><tr><th>#</th><th>Đội</th><th>Trận</th><th>T</th><th>H</th><th>B</th><th>BT</th><th>BB</th><th>HS</th><th>Điểm</th></tr>
        ${standings.map((r, i) => `<tr><td>${i + 1}</td><td><strong>${A.esc(r.teamName)}</strong></td><td>${r.P}</td><td>${r.W}</td><td>${r.D}</td><td>${r.L}</td><td>${r.GF}</td><td>${r.GA}</td><td>${r.GD}</td><td><strong>${r.pts}</strong></td></tr>`).join("")}</table>`;
    } else if (kind === "scorers") {
      body = `<table><tr><th>#</th><th>Cầu thủ</th><th>Đội</th><th>Bàn thắng</th><th>Phản lưới</th></tr>
        ${scorers.map((d, i) => `<tr><td>${i + 1}</td><td><strong>${A.esc(A.playerName(d.playerId))}</strong></td><td>${A.esc(A.teamName(d.teamId))}</td><td><strong>${d.goals}</strong></td><td>${d.ownGoals}</td></tr>`).join("") || '<tr><td colspan="5" class="mute">Không có bàn thắng trong phạm vi lọc.</td></tr>'}</table>`;
    } else if (kind === "revenue") {
      body = `<div class="grid">
          <div class="card"><div class="mute">Tổng doanh thu vé</div><div class="num">${A.money(totalRev)}</div></div>
          <div class="card"><div class="mute">Tổng vé đã bán</div><div class="num">${totalSold}</div></div>
        </div>
        <table><tr><th>Trận</th><th>Ngày</th><th>Vé bán</th><th>Doanh thu</th></tr>
        ${ticketRows.map((x) => `<tr><td>V${x.m.round}: ${A.esc(A.teamName(x.m.homeId))} – ${A.esc(A.teamName(x.m.awayId))}</td><td>${x.m.date}</td><td>${x.sold}</td><td><strong>${A.money(x.rev)}</strong></td></tr>`).join("")}</table>`;
    } else if (kind === "occupancy") {
      body = `<div class="grid">
          <div class="card"><div class="mute">Tổng khán giả vào sân</div><div class="num">${totalAtt}</div></div>
          <div class="card"><div class="mute">Tỷ lệ lấp đầy trung bình</div><div class="num">${avgOcc.toFixed(1)}%</div><div class="bar"><i style="width:${Math.min(100, avgOcc)}%"></i></div></div>
        </div>
        <table><tr><th>Trận</th><th>Ngày</th><th>Sức chứa</th><th>Vé bán</th><th>Vào sân</th><th>Lấp đầy</th></tr>
        ${ticketRows.map((x) => `<tr><td>V${x.m.round}: ${A.esc(A.teamName(x.m.homeId))} – ${A.esc(A.teamName(x.m.awayId))}</td><td>${x.m.date}</td><td>${cap}</td><td>${x.sold}</td><td>${x.used}</td><td>${x.occ.toFixed(1)}%</td></tr>`).join("")}</table>`;
    } else if (kind === "cards") {
      body = `<table><tr><th>Cầu thủ</th><th>Đội</th><th>Thẻ vàng</th><th>Thẻ đỏ</th><th>Điểm phạt</th></tr>
        ${cards.map((d) => `<tr><td><strong>${A.esc(A.playerName(d.playerId))}</strong></td><td>${A.esc(A.teamName(d.teamId))}</td><td>${d.yellows}</td><td>${d.reds}</td><td>${d.yellows + d.reds * 3}</td></tr>`).join("") || '<tr><td colspan="5" class="mute">Không có thẻ phạt trong phạm vi lọc.</td></tr>'}</table>`;
    }

    return `
      <section class="card">
        <form data-form="report-filter" class="filters">
          <label class="field">Mùa giải
            <select name="seasonId">${A.data.seasons.map((s) => A.opt(s.id, s.name, seasonId)).join("")}</select>
          </label>
          <label class="field">Vòng
            <select name="round"><option value="">Tất cả</option>${Array.from({ length: maxRound }, (_, i) => A.opt(i + 1, "Vòng " + (i + 1), round)).join("")}</select>
          </label>
          <label class="field">Trận
            <select name="matchId"><option value="">Tất cả</option>${seasonMatches.map((m) => A.opt(m.id, `V${m.round}: ${A.teamName(m.homeId)} – ${A.teamName(m.awayId)}`, matchId)).join("")}</select>
          </label>
          <button type="submit" class="alt">Áp dụng lọc</button>
          <button type="button" class="hot" data-action="export-report-csv">Xuất file</button>
        </form>
        <div class="stand-tabs">
          ${tabs.map(([k, label]) => `<button type="button" class="sm ${k === kind ? "hot" : "alt"}" data-action="pick-report" data-kind="${k}">${label}</button>`).join("")}
        </div>
      </section>

      <section class="card">
        <div class="scroll">${body}</div>
      </section>
    `;
  };

  A.handlers = A.handlers || {};

  A.handlers["form:report-filter"] = (form) => {
    const fd = new FormData(form);
    A.ui.repSeasonId = Number(fd.get("seasonId"));
    A.ui.repRound = Number(fd.get("round")) || 0;
    A.ui.repMatchId = Number(fd.get("matchId")) || 0;
    A.render();
  };
  A.handlers["click:pick-report"] = (el) => {
    A.ui.repKind = el.dataset.kind;
    A.render();
  };

  A.handlers["click:lock-standings"] = () => {
    const season = A.activeSeason();
    const unfinished = A.data.matches.filter((m) => m.seasonId === season.id && !["finished", "cancelled"].includes(m.status));
    if (unfinished.length) return A.toast(`Còn ${unfinished.length} trận chưa kết thúc.`, "err");
    if (!confirm(`Chốt bảng xếp hạng mùa "${season.name}"?`)) return;
    season.standingsLocked = true;
    A.logAudit("LOCK_STANDINGS", `Chốt BXH mùa "${season.name}".`);
    A.save();
    A.toast("Đã chốt bảng xếp hạng.");
    A.render();
  };

  A.handlers["click:close-season"] = () => {
    const season = A.activeSeason();
    if (!season.standingsLocked) return A.toast("Hãy chốt BXH trước khi kết thúc mùa giải.", "err");
    if (!confirm(`Kết thúc và lưu trữ mùa giải "${season.name}"?`)) return;
    season.status = "completed";
    A.logAudit("CLOSE_SEASON", `Kết thúc và lưu trữ mùa "${season.name}".`);
    A.pushNotification("all", "Kết thúc mùa giải", `BTC đã lưu trữ dữ liệu mùa ${season.name}.`);
    A.save();
    A.toast("Mùa giải đã kết thúc và được lưu trữ.");
    A.render();
  };

  A.handlers["click:export-report-csv"] = () => {
    const { seasonId, round, matchId, kind } = reportFilterState();
    const { standings, scorers, cards, ticketRows, cap } = buildReportData(seasonId, round, matchId);
    const lines = [];
    if (kind === "standings") {
      lines.push("Hang,Doi,Tran,Thang,Hoa,Thua,BT,BB,HS,Diem");
      standings.forEach((r, i) => lines.push([i + 1, `"${r.teamName}"`, r.P, r.W, r.D, r.L, r.GF, r.GA, r.GD, r.pts].join(",")));
    } else if (kind === "scorers") {
      lines.push("Hang,CauThu,Doi,BanThang,PhanLuoi");
      scorers.forEach((d, i) => lines.push([i + 1, `"${A.playerName(d.playerId)}"`, `"${A.teamName(d.teamId)}"`, d.goals, d.ownGoals].join(",")));
    } else if (kind === "revenue") {
      lines.push("Tran,Ngay,VeBan,DoanhThu");
      ticketRows.forEach((x) => lines.push([`"V${x.m.round}: ${A.teamName(x.m.homeId)} - ${A.teamName(x.m.awayId)}"`, x.m.date, x.sold, x.rev].join(",")));
    } else if (kind === "occupancy") {
      lines.push("Tran,Ngay,SucChua,VeBan,VaoSan,TyLeLapDay");
      ticketRows.forEach((x) => lines.push([`"V${x.m.round}: ${A.teamName(x.m.homeId)} - ${A.teamName(x.m.awayId)}"`, x.m.date, cap, x.sold, x.used, x.occ.toFixed(1)].join(",")));
    } else {
      lines.push("CauThu,Doi,TheVang,TheDo,DiemPhat");
      cards.forEach((d) => lines.push([`"${A.playerName(d.playerId)}"`, `"${A.teamName(d.teamId)}"`, d.yellows, d.reds, d.yellows + d.reds * 3].join(",")));
    }
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `bao-cao-${kind}-mua-${seasonId}.csv`;
    a.click();
    A.toast(`Đã xuất tệp CSV báo cáo (${kind}).`);
  };
})(window.NHEAdmin);
