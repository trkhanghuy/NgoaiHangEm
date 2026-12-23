"use strict";

/**
 * Nghiệp vụ cốt lõi: tính treo giò, tỷ số, bảng xếp hạng, trạng thái vé và kiểm tra xung đột lịch.
 */
(function (app) {
  const { NAMES, players, matches, teamP, rnd, pick } = app;

  // Treo giò: trả về số trận còn bị cấm (ban), thẻ vàng tích lũy (y), đỏ (r), bàn thắng (g)
  app.discipline = function () {
    const out = players.map(() => ({ y: 0, r: 0, ban: 0, g: 0 }));
    const count = Array(20).fill(0);
    const played = matches
      .filter((m) => m.done)
      .sort((a, b) => a.r - b.r);

    for (const m of played) {
      for (const t of [m.h, m.a]) {
        count[t]++;
        for (const p of teamP(t)) {
          const s = out[p.id];
          if (s.ban > 0) {
            s.ban--;
            continue;
          }
          const ev = m.ev.filter((e) => e.p == p.id);
          const y = ev.filter((e) => e.k == "Y").length;
          const red = ev.some((e) => e.k == "R");
          s.g += ev.filter((e) => e.k == "G").length;
          if (y >= 2) {
            s.r++;
            s.ban += 1;
          } else if (red) {
            s.r++;
            s.ban += 3;
          }
          if (y == 1) {
            s.y++;
            if (s.y == 5 && count[t] <= 19) s.ban += 1;
            if (s.y == 10 && count[t] <= 32) s.ban += 2;
            if (s.y == 15) s.ban += 3;
          }
        }
      }
    }
    return out;
  };

  // Mô phỏng kết quả 17 vòng đầu (giữ đúng thứ tự gọi rnd() như bản gốc)
  app.simulateInitialRounds = function () {
    let banned = app.discipline();
    for (let r = 1; r <= 17; r++) {
      for (const m of matches.filter((m) => m.r == r)) {
        for (const t of [m.h, m.a]) {
          const ok = teamP(t).filter((p) => !banned[p.id].ban && p.no > 1);
          const g = pick([0, 0, 1, 1, 1, 2, 2, 3, 4]);
          for (let i = 0; i < g; i++) {
            m.ev.push({ k: "G", p: pick(ok).id, min: 1 + Math.floor(rnd() * 90) });
          }
          const y = pick([0, 1, 1, 2, 2, 3]);
          const s = [...ok];
          for (let i = 0; i < y; i++) {
            m.ev.push({
              k: "Y",
              p: s.splice(Math.floor(rnd() * s.length), 1)[0].id,
              min: 1 + Math.floor(rnd() * 90),
            });
          }
          if (rnd() < 0.03) {
            m.ev.push({ k: "R", p: pick(s).id, min: 80 });
          }
        }
        m.done = true;
      }
      banned = app.discipline();
    }
  };

  app.score = function (m) {
    let h = 0;
    let a = 0;
    m.ev.forEach((e) => {
      if (e.k == "G") {
        if (players[e.p].team == m.h) h++;
        else a++;
      }
    });
    return [h, a];
  };

  app.table = function () {
    const T = NAMES.map((n, i) => ({
      i, n, P: 0, W: 0, D: 0, L: 0, F: 0, A: 0, pts: 0,
    }));
    const played = matches.filter((m) => m.done);
    for (const m of played) {
      const [h, a] = app.score(m);
      for (const [t, f, g] of [
        [T[m.h], h, a],
        [T[m.a], a, h],
      ]) {
        t.P++;
        t.F += f;
        t.A += g;
        if (f > g) {
          t.W++;
          t.pts += 3;
        } else if (f == g) {
          t.D++;
          t.pts++;
        } else {
          t.L++;
        }
      }
    }
    const h2h = (x, y) => {
      let px = 0, py = 0, ax = 0, ay = 0;
      for (const m of played) {
        if (![m.h, m.a].includes(x) || ![m.h, m.a].includes(y)) continue;
        const [h, a] = app.score(m);
        const xf = m.h == x ? h : a;
        const yf = m.h == x ? a : h;
        px += xf > yf ? 3 : xf == yf ? 1 : 0;
        py += yf > xf ? 3 : xf == yf ? 1 : 0;
        if (m.a == x) ax += a;
        else ay += a;
      }
      return py - px || ay - ax;
    };
    return T.sort(
      (x, y) =>
        y.pts - x.pts ||
        (y.F - y.A) - (x.F - x.A) ||
        y.F - x.F ||
        h2h(x.i, y.i) ||
        x.n.localeCompare(y.n)
    );
  };

  app.nextRound = () => (matches.find((m) => !m.done) || { r: 38 }).r;

  app.preSold = (mid, i) => {
    const m = matches[mid];
    const rate = m.done ? 0.62 + ((mid * 13) % 34) / 100 : 0.3;
    return ((i * 7919 + mid * 104729) % 1000) / 1000 < rate;
  };

  app.soldSet = (mid) =>
    new Set(app.state.save.tickets.filter((t) => t.m == mid).map((t) => t.i));

  app.isSold = (mid, i, s) => s.has(i) || app.preSold(mid, i);

  // Kiểm tra xung đột lịch thi đấu: sân (150'), trọng tài (150'), đội nghỉ >= 48h (2880')
  app.checkScheduleConflicts = function (matchId, candidate, labelFn) {
    const m = matches[matchId];
    const mins = (x) => Date.parse(x.date + "T" + x.time + "Z") / 60000;
    const bad = [];
    for (const o of matches) {
      if (o.id == matchId) continue;
      const gap = Math.abs(mins(o) - mins(candidate));
      if (gap < 150 && o.venue == candidate.venue) {
        bad.push("Trùng sân với " + labelFn(o));
      }
      if (gap < 150 && o.ref == candidate.ref) {
        bad.push("Trùng trọng tài với " + labelFn(o));
      }
      if (gap < 2880 && [o.h, o.a].some((t) => t == m.h || t == m.a)) {
        bad.push("Đội chưa đủ 48 giờ nghỉ: " + labelFn(o));
      }
    }
    return bad;
  };
})(window.NHE);
