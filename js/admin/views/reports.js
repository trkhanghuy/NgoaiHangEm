"use strict";

/**
 * Màn hình BTC (QT6): Báo cáo & Tổng kết mùa giải
 * - Vô địch, Á quân, Vua phá lưới, Đội Fair-Play
 * - Doanh thu vé, số khán giả, tỷ lệ lấp đầy, thống kê thẻ phạt
 * - Xuất CSV & Chốt / Lưu trữ mùa giải
 */
(function (A) {
  A.views.reports = function () {
    const season = A.activeSeason();
    const standings = A.computeStandings(season.id);
    const disc = A.computeDiscipline(season.id);
    const topScorers = Object.values(disc)
      .filter((d) => d.goals > 0)
      .sort((a, b) => b.goals - a.goals || A.playerName(a.playerId).localeCompare(A.playerName(b.playerId)));

    const champion = standings[0];
    const runnerUp = standings[1];
    const fairPlay = standings.slice().sort((a, b) => a.fairPlayPts - b.fairPlayPts || b.pts - a.pts)[0];
    const goldenBoot = topScorers[0];

    const seasonMatches = A.data.matches.filter((m) => m.seasonId === season.id);
    const unfinished = seasonMatches.filter((m) => !["finished", "cancelled"].includes(m.status));
    const capPerMatch = A.standCapacity();

    const matchStats = seasonMatches.map((m) => {
      const sold = A.data.tickets.filter((t) => t.matchId === m.id && ["sold", "used"].includes(t.status));
      const used = sold.filter((t) => t.status === "used");
      const rev = sold.reduce((s, t) => s + t.price, 0);
      return { m, sold: sold.length, used: used.length, rev, occ: capPerMatch ? (sold.length / capPerMatch) * 100 : 0 };
    });

    const totalRev = matchStats.reduce((s, x) => s + x.rev, 0);
    const totalSold = matchStats.reduce((s, x) => s + x.sold, 0);
    const totalAtt = matchStats.reduce((s, x) => s + x.used, 0);
    const avgOcc = matchStats.length ? matchStats.reduce((s, x) => s + x.occ, 0) / matchStats.length : 0;

    return `
      <div class="row" style="justify-content:space-between">
        <h3>QT6 — Báo cáo & Tổng kết mùa giải (${A.esc(season.name)})</h3>
        <div class="row" style="margin:0">
          <button class="alt" data-action="export-report-csv">Xuất báo cáo CSV</button>
          ${season.status !== "completed"
            ? `<button class="hot" data-action="close-season" ${unfinished.length ? "" : ""}>Chốt & Lưu trữ mùa giải</button>`
            : '<span class="pill g">Mùa giải đã kết thúc & lưu trữ</span>'}
        </div>
      </div>

      ${unfinished.length && season.status !== "completed"
        ? `<div class="alert y">Còn <strong>${unfinished.length}</strong> trận chưa kết thúc. Theo QT6, BTC chỉ chốt bảng xếp hạng khi tất cả trận đã kết thúc.</div>`
        : ""}

      <div class="grid">
        <div class="card"><div class="mute">Vô địch</div><div class="num" style="font-size:28px">${champion ? A.esc(champion.teamName) : "—"}</div><div class="mute">${champion ? `${champion.pts} điểm · HS ${champion.GD}` : ""}</div></div>
        <div class="card"><div class="mute">Á quân</div><div class="num" style="font-size:28px">${runnerUp ? A.esc(runnerUp.teamName) : "—"}</div><div class="mute">${runnerUp ? `${runnerUp.pts} điểm · HS ${runnerUp.GD}` : ""}</div></div>
        <div class="card"><div class="mute">Vua phá lưới</div><div class="num" style="font-size:28px">${goldenBoot ? A.esc(A.playerName(goldenBoot.playerId)) : "—"}</div><div class="mute">${goldenBoot ? `${goldenBoot.goals} bàn (${A.teamName(goldenBoot.teamId)})` : ""}</div></div>
        <div class="card"><div class="mute">Đội Fair-Play</div><div class="num" style="font-size:28px">${fairPlay ? A.esc(fairPlay.teamName) : "—"}</div><div class="mute">${fairPlay ? `${fairPlay.fairPlayPts} điểm phạt (${fairPlay.yellows}V / ${fairPlay.reds}Đ)` : ""}</div></div>
      </div>

      <div class="grid">
        <div class="card"><div class="mute">Tổng doanh thu vé</div><div class="num">${A.money(totalRev)}</div><div class="mute">${totalSold} vé đã bán</div></div>
        <div class="card"><div class="mute">Tổng khán giả vào sân</div><div class="num">${totalAtt}</div><div class="mute">Đã soát mã QR hợp lệ</div></div>
        <div class="card"><div class="mute">Tỷ lệ lấp đầy TB</div><div class="num">${avgOcc.toFixed(1)}%</div><div class="bar"><i style="width:${Math.min(100, avgOcc)}%"></i></div></div>
      </div>

      <div class="grid-2">
        <section class="card">
          <h3>Bảng xếp hạng</h3>
          <div class="scroll"><table>
            <tr><th>#</th><th>Đội</th><th>Tr</th><th>T</th><th>H</th><th>B</th><th>BT</th><th>BB</th><th>HS</th><th>Điểm</th><th>V/Đ</th></tr>
            ${standings.map((r, i) => `
              <tr>
                <td><span class="pill ${i === 0 ? "g" : i === 1 ? "b" : ""}">${i + 1}</span></td>
                <td><strong>${A.esc(r.teamName)}</strong></td>
                <td>${r.P}</td><td>${r.W}</td><td>${r.D}</td><td>${r.L}</td>
                <td>${r.GF}</td><td>${r.GA}</td><td>${r.GD}</td><td><strong>${r.pts}</strong></td>
                <td class="mute">${r.yellows}/${r.reds}</td>
              </tr>`).join("")}
          </table></div>
        </section>

        <section class="card">
          <h3>Vua phá lưới</h3>
          <div class="scroll"><table>
            <tr><th>#</th><th>Cầu thủ</th><th>Đội</th><th>Bàn thắng</th><th>Phản lưới</th></tr>
            ${topScorers.map((d, i) => `
              <tr><td>${i + 1}</td><td><strong>${A.esc(A.playerName(d.playerId))}</strong></td><td>${A.esc(A.teamName(d.teamId))}</td><td><strong>${d.goals}</strong></td><td>${d.ownGoals}</td></tr>`).join("") || '<tr><td colspan="5" class="mute">Chưa có bàn thắng.</td></tr>'}
          </table></div>
        </section>
      </div>

      <section class="card">
        <h3>Doanh thu vé & Tỷ lệ lấp đầy theo trận (Sức chứa demo ${capPerMatch} ghế/sân)</h3>
        <div class="scroll"><table>
          <tr><th>Trận</th><th>Ngày</th><th>Vé bán</th><th>Vào sân</th><th>Lấp đầy</th><th>Doanh thu</th></tr>
          ${matchStats.map((x) => `
            <tr>
              <td>V${x.m.round}: ${A.esc(A.teamName(x.m.homeId))} vs ${A.esc(A.teamName(x.m.awayId))}</td>
              <td>${x.m.date}</td>
              <td>${x.sold}</td>
              <td>${x.used}</td>
              <td>${x.occ.toFixed(1)}%</td>
              <td><strong>${A.money(x.rev)}</strong></td>
            </tr>`).join("")}
        </table></div>
      </section>
    `;
  };

  A.handlers = A.handlers || {};

  A.handlers["click:export-report-csv"] = () => {
    const season = A.activeSeason();
    const standings = A.computeStandings(season.id);
    const lines = ["Hang,Doi,Tran,Thang,Hoa,Thua,BT,BB,HS,Diem,Vang,Do,DiemFairPlay"];
    standings.forEach((r, i) => {
      lines.push([i + 1, `"${r.teamName}"`, r.P, r.W, r.D, r.L, r.GF, r.GA, r.GD, r.pts, r.yellows, r.reds, r.fairPlayPts].join(","));
    });
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `bao-cao-bxh-${season.id}.csv`;
    a.click();
    A.toast("Đã xuất tệp CSV báo cáo bảng xếp hạng.");
  };

  A.handlers["click:close-season"] = () => {
    const season = A.activeSeason();
    const unfinished = A.data.matches.filter((m) => m.seasonId === season.id && !["finished", "cancelled"].includes(m.status));
    if (unfinished.length) {
      return A.toast(`Chưa thể chốt: còn ${unfinished.length} trận chưa kết thúc.`, "err");
    }
    if (!confirm(`Chốt và lưu trữ mùa giải "${season.name}"?`)) return;
    season.status = "completed";
    A.logAudit("CLOSE_SEASON", `Chốt & lưu trữ mùa giải "${season.name}".`);
    A.pushNotification("all", "Kết thúc mùa giải", `BTC đã chốt bảng xếp hạng và lưu trữ dữ liệu mùa ${season.name}.`);
    A.save();
    A.toast("Mùa giải đã chuyển sang trạng thái Đã kết thúc.");
    A.render();
  };
})(window.NHEAdmin);
