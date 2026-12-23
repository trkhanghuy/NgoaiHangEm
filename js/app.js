"use strict";

/**
 * Bộ điều phối chính: router theo hash, xử lý sự kiện người dùng, đếm ngược giữ ghế và khởi động 3D.
 */
(function (app) {
  const {
    $,
    TABS,
    SEATS,
    players,
    matches,
    teamP,
    nm,
    mlabel,
    soldSet,
    isSold,
    checkScheduleConflicts,
    state,
    persist,
    say,
    paint,
    cart,
    need,
    evs,
    toggleSeat,
    init3d,
    STORAGE_KEY,
  } = app;

  app.render = function () {
    const h = location.hash.slice(1);
    const nv = TABS[h] ? h : "trang-chu";
    if (nv !== state.view) {
      state.selected.clear();
      state.hold = 0;
    }
    state.view = nv;

    $("nav").innerHTML = Object.entries(TABS)
      .map(
        ([k, v]) =>
          `<a href="#${k}" class="${k === state.view ? "on" : ""}">${v}</a>`
      )
      .join("");
    $("stage").style.display =
      state.view === "ve" || state.view === "trang-chu" ? "" : "none";
    $("view").innerHTML = app.views[state.view]();

    const m = matches.find((x) => !x.done);
    $("over").innerHTML =
      state.view === "trang-chu" && m
        ? `<h1>${nm(m.h)} - ${nm(m.a)}</h1>Vòng ${m.r} · ${m.date} ${m.time} · Sân ${nm(
            m.venue
          )}`
        : "";

    paint();
    cart();
    state.draft = [];
    if ($("am")) need();
  };

  // Bộ đếm thời gian giữ ghế (5 phút)
  setInterval(() => {
    if (state.hold && Date.now() > state.hold) {
      state.selected.clear();
      state.hold = 0;
      paint();
      say("buyMsg", "Hết thời gian giữ ghế. Hãy chọn lại.");
    }
    if (state.hold) cart();
  }, 1000);

  // Xử lý sự kiện thay đổi bộ lọc / select
  document.addEventListener("change", (e) => {
    const i = e.target.id;
    if (i === "round") {
      state.round = +e.target.value;
      app.render();
    } else if (i === "team") {
      state.teamSel = +e.target.value;
      app.render();
    } else if (i === "sm") {
      state.seatMatch = +e.target.value;
      state.selected.clear();
      state.hold = 0;
      paint();
      cart();
    } else if (i === "am") {
      state.draft = [];
      evs();
      need();
    } else if (i === "rm") {
      const m = matches[e.target.value];
      $("rd").value = m.date;
      $("rt").value = m.time;
      $("rv").value = m.venue;
      $("rr").value = m.ref;
    }
  });

  // Xử lý sự kiện click trên tất cả các tab
  document.addEventListener("click", (e) => {
    const i = e.target.id;

    if (i === "auto") {
      const s = soldSet(state.seatMatch);
      const j = SEATS.findIndex(
        (q, idx) =>
          q.s === $("stand").value &&
          !state.selected.has(idx) &&
          !isSold(state.seatMatch, idx, s)
      );
      j < 0
        ? say("buyMsg", "Khán đài này đã hết ghế.")
        : toggleSeat(j);
    } else if (i === "buy") {
      const s = soldSet(state.seatMatch);
      const c = [];
      for (const j of state.selected) {
        if (isSold(state.seatMatch, j, s)) continue;
        const code =
          "EPL-" +
          state.seatMatch +
          "-" +
          j +
          "-" +
          Math.random().toString(36).slice(2, 6).toUpperCase();
        state.save.tickets.push({
          m: state.seatMatch,
          i: j,
          code,
          chan: $("chan").value,
          used: false,
        });
        c.push(code);
      }
      persist();
      state.selected.clear();
      state.hold = 0;
      paint();
      cart();
      say("buyMsg", "Đã bán. Mã vé: " + c.join(", "));
      if (c[0]) $("code").value = c[0];
    } else if (i === "check") {
      const t = state.save.tickets.find(
        (tk) => tk.code === $("code").value.trim().toUpperCase()
      );
      let msg;
      let ok = false;
      if (!t) msg = "Không tìm thấy mã vé";
      else if (t.m != state.seatMatch)
        msg = "Sai trận: vé của " + mlabel(matches[t.m]);
      else if (t.used) msg = "Vé đã dùng rồi";
      else {
        t.used = ok = true;
        persist();
        msg = "Hợp lệ, mời vào sân";
        cart();
      }
      $("chk").innerHTML = `<span class="pill ${ok ? "g" : "r"}">${msg}</span>`;
    } else if (i === "addEv") {
      const p = +$("ap").value;
      const k = $("ak").value;
      const min = +$("amin").value;
      const t = players[p].team;
      if (!(min >= 1 && min <= 120)) {
        return say("amsg", "Phút phải từ 1 đến 120.");
      }
      if (
        state.draft.some((x) => x.p === p && (x.k === "R" || x.k === "S")) ||
        state.draft.filter((x) => x.p === p && x.k === "Y").length >= 2
      ) {
        return say("amsg", "Cầu thủ này đã rời sân.");
      }
      if (k === "S") {
        const subs = state.draft.filter(
          (x) => x.k === "S" && players[x.p].team === t
        );
        const win = new Set(
          subs.map((x) => x.min).concat(min).filter((x) => x !== 45)
        );
        if (subs.length >= 5 || win.size > 3) {
          return say("amsg", "Mỗi đội thay tối đa 5 người trong 3 lượt.");
        }
      }
      state.draft.push({ k, p, min });
      state.draft.sort((a, b) => a.min - b.min);
      say("amsg", "");
      evs();
    } else if (i === "confirm") {
      const id = +$("am").value;
      const m = matches[id];
      m.ev = state.draft;
      m.done = true;
      state.save.done[id] = state.draft;
      persist();
      app.render();
      say("amsg", "Đã lưu. Bảng xếp hạng và án treo giò đã cập nhật.");
    } else if (i === "move") {
      const id = +$("rm").value;
      const m = matches[id];
      const n = {
        date: $("rd").value,
        time: $("rt").value,
        venue: +$("rv").value,
        ref: +$("rr").value,
      };
      if (!n.date || !n.time) {
        return say("rmsg", "Hãy nhập ngày và giờ.");
      }
      const bad = checkScheduleConflicts(id, n, mlabel);
      if (bad.length) {
        $("rmsg").innerHTML = bad
          .slice(0, 3)
          .map((b) => `<div><span class="pill r">${b}</span></div>`)
          .join("");
      } else {
        Object.assign(m, n);
        state.save.sched[id] = n;
        persist();
        $("rmsg").innerHTML =
          '<span class="pill g">Đã lưu lịch mới, không xung đột</span>';
      }
    } else if (i === "addP") {
      const t = +$("nt").value;
      const name = $("nn").value.trim();
      const home = $("nh").checked;
      const senior = teamP(t).filter((p) => !p.u21);
      if (!name) return say("pmsg", "Hãy nhập họ tên.");
      if (senior.length >= 25) return say("pmsg", "Đội đã đủ 25 cầu thủ.");
      if (!home && senior.filter((p) => !p.home).length >= 17) {
        return say("pmsg", "Đội đã đủ 17 cầu thủ ngoài diện Home Grown.");
      }
      const p = {
        id: players.length,
        team: t,
        no: Math.max(...teamP(t).map((x) => x.no)) + 1,
        name,
        home,
        u21: false,
      };
      players.push(p);
      state.save.added.push(p);
      persist();
      $("nn").value = "";
      say("pmsg", "Đã đăng ký số áo " + p.no + ".");
    } else if (i === "reset") {
      if (e.target.dataset.sure) {
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch (x) {}
        location.reload();
      } else {
        e.target.dataset.sure = 1;
        e.target.textContent = "Bấm lần nữa để xóa";
      }
    }
  });

  addEventListener("hashchange", app.render);
  app.render();
  init3d();
})(window.NHE);
