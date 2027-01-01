"use strict";

/**
 * Các hàm nghiệp vụ IE103:
 * - QT1: Kiểm tra hồ sơ đăng ký đội
 * - QT2: Sinh lịch vòng tròn & kiểm tra xung đột (sân, cùng ngày, nghỉ >= 2 ngày, trọng tài, cùng địa phương)
 * - QT3/QT4: Giải phóng ghế giữ quá 10 phút, tính chính sách hoàn vé 24h
 * - QT5: Kỷ luật (thẻ đỏ = nghỉ 1 trận kế, tích lũy 3 thẻ vàng = nghỉ 1 trận), BXH
 * - QT6: Tổng kết mùa (vô địch, á quân, vua phá lưới, fair-play)
 */
(function (A) {
  // QT1: Kiểm tra hồ sơ đăng ký đội
  A.validateRegistration = function (reg, season) {
    const errors = [];
    const teamPlayers = reg.playerIds
      .map((id) => A.data.players.find((p) => p.id === id))
      .filter(Boolean);

    if (teamPlayers.length < season.minPlayers || teamPlayers.length > season.maxPlayers) {
      errors.push(`Số cầu thủ (${teamPlayers.length}) phải nằm trong khoảng [${season.minPlayers}, ${season.maxPlayers}].`);
    }

    const shirts = new Set();
    for (const p of teamPlayers) {
      if (shirts.has(p.shirtNo)) errors.push(`Trùng số áo #${p.shirtNo} trong đội.`);
      shirts.add(p.shirtNo);
      if (A.ageOf(p) < season.minAge || A.ageOf(p) > season.maxAge) {
        errors.push(`${p.name} (${A.ageOf(p)} tuổi) không nằm trong độ tuổi [${season.minAge}, ${season.maxAge}].`);
      }
    }

    // Kiểm tra cầu thủ có thuộc đội khác đã nộp/duyệt trong cùng mùa không
    for (const other of A.data.registrations) {
      if (other.id === reg.id || other.seasonId !== season.id || other.status === "rejected") continue;
      for (const pid of reg.playerIds) {
        if (other.playerIds.includes(pid)) {
          errors.push(`${A.playerName(pid)} đang thuộc hồ sơ đội ${A.teamName(other.teamId)} trong cùng mùa.`);
        }
      }
    }

    return errors;
  };

  // M06: Kết quả kiểm tra chi tiết từng điều kiện của hồ sơ đội
  A.registrationChecks = function (reg, season) {
    const ps = reg.playerIds.map((id) => A.data.players.find((p) => p.id === id)).filter(Boolean);
    const n = ps.length;
    const dupShirt = ps.filter((p, i) => ps.findIndex((q) => q.shirtNo === p.shirtNo) === i ? false : true).map((p) => "#" + p.shirtNo);
    const other = [];
    for (const o of A.data.registrations) {
      if (o.id === reg.id || o.seasonId !== season.id || o.status === "rejected") continue;
      for (const pid of reg.playerIds) {
        if (o.playerIds.includes(pid)) other.push(`${A.playerName(pid)} (đội ${A.teamName(o.teamId)})`);
      }
    }
    const badAge = ps
      .filter((p) => { const a = A.ageOf(p); return a < season.minAge || a > season.maxAge; })
      .map((p) => `${p.name} (${A.ageOf(p)} tuổi)`);
    return [
      { label: `Số cầu thủ trong giới hạn [${season.minPlayers}–${season.maxPlayers}]`, ok: n >= season.minPlayers && n <= season.maxPlayers, detail: `Hiện có ${n} cầu thủ` },
      { label: "Số áo không trùng trong đội", ok: !dupShirt.length, detail: dupShirt.length ? "Trùng: " + dupShirt.join(", ") : "Không trùng" },
      { label: "Cầu thủ không thuộc hai đội cùng mùa", ok: !other.length, detail: other.length ? other.join("; ") : "Không có cầu thủ trùng" },
      { label: `Đúng độ tuổi [${season.minAge}–${season.maxAge}]`, ok: !badAge.length, detail: badAge.length ? badAge.join("; ") : "Tất cả đạt" },
    ];
  };

  // QT2: Sinh lịch vòng tròn nháp cho các đội đã được duyệt
  A.generateRoundRobinDraft = function (season) {
    const approvedIds = A.data.registrations
      .filter((r) => r.seasonId === season.id && r.status === "approved")
      .map((r) => r.teamId);

    if (approvedIds.length < 2) {
      return { ok: false, message: "Cần ít nhất 2 đội đã duyệt để sinh lịch." };
    }

    const list = approvedIds.slice();
    if (list.length % 2 === 1) list.push(null); // bye
    const n = list.length;
    const rounds = n - 1;
    const basePairs = [];

    for (let r = 0; r < rounds; r++) {
      for (let i = 0; i < n / 2; i++) {
        let h = list[i];
        let a = list[n - 1 - i];
        if (h === null || a === null) continue;
        if ((r + i) % 2 === 1) [h, a] = [a, h];
        basePairs.push({ round: r + 1, homeId: h, awayId: a });
      }
      list.splice(1, 0, list.pop());
    }

    const allPairs = season.format === "round_robin_2"
      ? basePairs.concat(basePairs.map((p) => ({ round: p.round + rounds, homeId: p.awayId, awayId: p.homeId })))
      : basePairs;

    // Bắt đầu sau ngày lớn nhất hiện có hoặc ngày bắt đầu mùa
    const start = new Date(season.startDate + "T00:00:00Z");
    const created = [];

    allPairs.forEach((p, idx) => {
      const exists = A.data.matches.some(
        (m) => m.seasonId === season.id && m.homeId === p.homeId && m.awayId === p.awayId
      );
      if (exists) return;

      const d = new Date(start.getTime() + ((p.round - 1) * 7 + (idx % 2)) * 86400000);
      const home = A.teamObj(p.homeId);
      const refs = A.data.referees;
      const offset = (idx * 2) % refs.length;
      const match = {
        id: A.data.seq.match++,
        seasonId: season.id,
        round: p.round,
        homeId: p.homeId,
        awayId: p.awayId,
        stadium: home ? home.stadium : "Sân chính",
        date: d.toISOString().slice(0, 10),
        time: idx % 2 === 0 ? "16:00" : "19:00",
        refs: {
          main: refs[offset % refs.length].id,
          ar1: refs[(offset + 1) % refs.length].id,
          ar2: refs[(offset + 2) % refs.length].id,
          fourth: refs[(offset + 3) % refs.length].id,
        },
        status: "draft",
        published: false,
        salesOpen: false,
        salesOpenAt: "",
        salesCloseAt: "",
        prices: { B: 90000, N: 90000, D: 150000, T: 200000 },
        homeScore: 0,
        awayScore: 0,
        events: [],
        lineups: {},
        submittedBy: null,
        confirmedBy: null,
      };
      A.data.matches.push(match);
      created.push(match);
    });

    return { ok: true, count: created.length };
  };

  // QT2: Kiểm tra xung đột lịch thi đấu theo đúng đặc tả
  A.checkMatchConflicts = function (candidate, ignoreMatchId) {
    const errors = [];
    const season = A.activeSeason();
    const toMins = (d, t) => Date.parse(`${d}T${t}:00Z`) / 60000;
    const cMins = toMins(candidate.date, candidate.time);
    if (!candidate.date || !candidate.time || Number.isNaN(cMins)) {
      errors.push("Chưa nhập ngày hoặc giờ thi đấu hợp lệ.");
      return errors;
    }

    const refIds = Object.values(candidate.refs || {}).filter(Boolean).map(Number);
    if (new Set(refIds).size !== refIds.length) {
      errors.push("Các vị trí trọng tài trong cùng một trận không được trùng người.");
    }

    // Kiểm tra điều lệ cùng địa phương
    if (season && !season.allowSameCityRef) {
      const homeCity = (A.teamObj(candidate.homeId) || {}).city;
      const awayCity = (A.teamObj(candidate.awayId) || {}).city;
      for (const rid of refIds) {
        const ref = A.data.referees.find((r) => r.id === rid);
        if (ref && (ref.city === homeCity || ref.city === awayCity)) {
          errors.push(`Trọng tài cùng địa phương với đội: ${ref.name} (${ref.city}).`);
        }
      }
    }

    for (const o of A.data.matches) {
      if (o.id === ignoreMatchId || o.seasonId !== candidate.seasonId) continue;
      if (["cancelled", "postponed"].includes(o.status)) continue;
      const oMins = toMins(o.date, o.time);
      const gap = Math.abs(oMins - cMins);

      if (o.stadium === candidate.stadium && gap < 150) {
        errors.push(`Sân đã có trận giờ này (trận #${o.id} V${o.round}, ${o.date} ${o.time}).`);
      }

      const sharesTeam =
        o.homeId === candidate.homeId ||
        o.awayId === candidate.homeId ||
        o.homeId === candidate.awayId ||
        o.awayId === candidate.awayId;

      if (sharesTeam) {
        if (o.date === candidate.date) {
          errors.push(`Đội đã đá trong ngày (trận #${o.id}: ${A.teamName(o.homeId)} - ${A.teamName(o.awayId)}).`);
        } else if (gap < 2880) {
          errors.push(`Đội chưa nghỉ đủ 2 ngày (so với trận #${o.id}, ${o.date} ${o.time}).`);
        }
      }

      const oRefs = Object.values(o.refs || {}).filter(Boolean).map(Number);
      const sharedRef = refIds.find((rid) => oRefs.includes(rid));
      if (sharedRef && gap < 150) {
        errors.push(`Trùng giờ phân công: ${A.refName(sharedRef)} (trận #${o.id}, ${o.date} ${o.time}).`);
      }
    }
    return errors;
  };

  // QT3: Giải phóng vé đang giữ quá 10 phút
  A.releaseExpiredHolds = function () {
    const now = Date.now();
    let changed = false;
    for (const tk of A.data.tickets) {
      if (tk.status === "held" && tk.holdUntil && Date.parse(tk.holdUntil) <= now) {
        tk.status = "expired";
        tk.holdUntil = null;
        changed = true;
      }
    }
    if (changed) A.save();
    return changed;
  };

  // QT3: Tính tiền hoàn vé theo chính sách 24 giờ
  A.computeRefundPolicy = function (ticket, match) {
    if (!match) return { allowed: false, amount: 0, reason: "Không tìm thấy trận." };
    if (["cancelled", "postponed"].includes(match.status)) {
      return { allowed: true, amount: ticket.price, reason: "Trận bị hoãn/hủy — hoàn 100%." };
    }
    const kickoffMs = Date.parse(`${match.date}T${match.time}:00`);
    const hoursLeft = (kickoffMs - Date.now()) / 3600000;
    if (hoursLeft < 24) {
      return { allowed: false, amount: 0, reason: `Chỉ còn ${Math.max(0, Math.floor(hoursLeft))}h trước giờ đá (yêu cầu >= 24h).` };
    }
    return { allowed: true, amount: Math.round(ticket.price * 0.8), reason: "Hủy trước >= 24h — hoàn 80% theo chính sách." };
  };

  // QT5: Tính kỷ luật IE103: thẻ đỏ = nghỉ trận kế (1 trận), tích lũy mỗi 3 thẻ vàng = nghỉ 1 trận
  A.computeDiscipline = function (seasonId) {
    const season = A.data.seasons.find((s) => s.id === seasonId) || A.activeSeason();
    const yThresh = season ? season.yellowBanAt : 3;
    const redBan = season ? season.redBanMatches : 1;

    const map = {};
    for (const p of A.data.players) {
      map[p.id] = { playerId: p.id, teamId: p.teamId, goals: 0, ownGoals: 0, yellows: 0, yellowsAccum: 0, reds: 0, ban: 0, reasons: [] };
    }

    const finished = A.data.matches
      .filter((m) => m.seasonId === seasonId && m.status === "finished")
      .sort((a, b) => a.round - b.round || a.date.localeCompare(b.date) || a.id - b.id);

    for (const m of finished) {
      // Đầu mỗi trận: cầu thủ đang treo giò của 2 đội được trừ 1 trận thi hành án
      for (const st of Object.values(map)) {
        if ((st.teamId === m.homeId || st.teamId === m.awayId) && st.ban > 0) {
          st.ban--;
          if (st.ban === 0) st.reasons = [];
        }
      }

      const byPlayer = {};
      for (const ev of m.events || []) {
        if (!byPlayer[ev.playerId]) byPlayer[ev.playerId] = { g: 0, og: 0, y: 0, r: 0 };
        if (ev.type === "goal") byPlayer[ev.playerId].g++;
        if (ev.type === "own_goal") byPlayer[ev.playerId].og++;
        if (ev.type === "yellow") byPlayer[ev.playerId].y++;
        if (ev.type === "red") byPlayer[ev.playerId].r++;
      }

      for (const [pidStr, c] of Object.entries(byPlayer)) {
        const st = map[pidStr];
        if (!st) continue;
        st.goals += c.g;
        st.ownGoals += c.og;
        st.yellows += c.y;

        if (c.r > 0 || c.y >= 2) {
          st.reds++;
          st.ban += redBan;
          st.reasons.push(c.r > 0 ? `Thẻ đỏ trận V${m.round}` : `2 vàng trận V${m.round}`);
        } else if (c.y === 1) {
          st.yellowsAccum++;
          if (st.yellowsAccum % yThresh === 0) {
            st.ban += 1;
            st.reasons.push(`Tích lũy ${st.yellowsAccum} thẻ vàng (V${m.round})`);
          }
        }
      }
    }

    return map;
  };

  // QT5 & QT6: Tính bảng xếp hạng (Điểm -> Hiệu số -> Bàn thắng -> Điểm phạt thấp hơn)
  A.computeStandings = function (seasonId, matchFilter) {
    const disc = A.computeDiscipline(seasonId);
    const approvedIds = A.data.registrations
      .filter((r) => r.seasonId === seasonId && r.status === "approved")
      .map((r) => r.teamId);

    const rows = {};
    for (const tid of approvedIds) {
      rows[tid] = {
        teamId: tid, teamName: A.teamName(tid),
        P: 0, W: 0, D: 0, L: 0, GF: 0, GA: 0, GD: 0, pts: 0,
        yellows: 0, reds: 0, fairPlayPts: 0,
      };
    }

    for (const st of Object.values(disc)) {
      if (rows[st.teamId]) {
        rows[st.teamId].yellows += st.yellows;
        rows[st.teamId].reds += st.reds;
        rows[st.teamId].fairPlayPts = rows[st.teamId].yellows + rows[st.teamId].reds * 3;
      }
    }

    const finished = A.data.matches.filter((m) => m.seasonId === seasonId && m.status === "finished" && (!matchFilter || matchFilter(m)));
    for (const m of finished) {
      if (!rows[m.homeId] || !rows[m.awayId]) continue;
      const h = rows[m.homeId];
      const a = rows[m.awayId];
      h.P++; a.P++;
      h.GF += m.homeScore; h.GA += m.awayScore;
      a.GF += m.awayScore; a.GA += m.homeScore;
      if (m.homeScore > m.awayScore) { h.W++; h.pts += 3; a.L++; }
      else if (m.homeScore < m.awayScore) { a.W++; a.pts += 3; h.L++; }
      else { h.D++; a.D++; h.pts++; a.pts++; }
    }

    return Object.values(rows)
      .map((r) => Object.assign(r, { GD: r.GF - r.GA }))
      .sort((x, y) => y.pts - x.pts || y.GD - x.GD || y.GF - x.GF || x.fairPlayPts - y.fairPlayPts || x.teamName.localeCompare(y.teamName));
  };

  A.recomputeMatchScore = function (match) {
    if (match.scoreManual) return;
    let h = 0;
    let a = 0;
    for (const ev of match.events || []) {
      if (ev.type === "goal") {
        if (ev.teamId === match.homeId) h++;
        else a++;
      } else if (ev.type === "own_goal") {
        if (ev.teamId === match.homeId) a++;
        else h++;
      }
    }
    match.homeScore = h;
    match.awayScore = a;
  };
})(window.NHEAdmin);
