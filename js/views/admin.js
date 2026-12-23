"use strict";

/**
 * Tab Quản trị và báo cáo (doanh thu, tỷ lệ lấp đầy, ghi diễn biến, đổi lịch, đăng ký cầu thủ).
 */
(function (app) {
  app.views = app.views || {};

  app.views["quan-tri"] = function () {
    const {
      NAMES,
      REFS,
      SEATS,
      players,
      matches,
      teamP,
      soldSet,
      isSold,
      discipline,
      money,
      opt,
      mlabel,
      scorers,
      state,
    } = app;

    const up = matches.filter((m) => !m.done).slice(0, 10);
    const first = up[0];
    const rows = matches.filter(
      (m) => m.done || state.save.tickets.some((t) => t.m == m.id)
    );

    let rev = 0;
    let occ = 0;
    let n = 0;
    for (const m of rows) {
      const s = soldSet(m.id);
      let c = 0;
      SEATS.forEach((q, i) => {
        if (isSold(m.id, i, s)) {
          c++;
          rev += q.price;
        }
      });
      if (m.done) {
        occ += c / SEATS.length;
        n++;
      }
    }

    const d = discipline();
    const cards = NAMES.map((t, i) => ({
      t,
      y: teamP(i).reduce((a, p) => a + d[p.id].y, 0),
      r: teamP(i).reduce((a, p) => a + d[p.id].r, 0),
    }))
      .sort((a, b) => b.y - a.y)
      .slice(0, 8);

    const avgOcc = n ? occ / n : 0;

    return `<h2>Quản trị và báo cáo</h2>
      <div class="grid">
        <div class="card"><p class="num">${money(rev)}</p>Doanh thu vé cả mùa</div>
        <div class="card">
          <p class="num">${n ? Math.round(avgOcc * 100) : 0}%</p>
          Lấp đầy trung bình
          <div class="bar"><i style="width:${avgOcc * 100}%"></i></div>
          <small class="mute">Sức chứa demo ${SEATS.length} ghế</small>
        </div>
        <div class="card"><p class="num">${players.filter((p) => d[p.id].ban).length}</p>Cầu thủ đang bị treo giò</div>
      </div>
      ${
        first
          ? `<div class="grid">
        <section class="card">
          <h3>Ghi diễn biến trận</h3>
          <select id="am" aria-label="Trận cần ghi">${up.map((m) => opt(m.id, mlabel(m))).join("")}</select>
          <div class="row" style="margin-top:8px">
            <select id="ak" aria-label="Sự kiện">${opt("G", "Bàn thắng") + opt("Y", "Thẻ vàng") + opt("R", "Thẻ đỏ") + opt("S", "Thay người (ra sân)")}</select>
            <select id="ap" aria-label="Cầu thủ"></select>
            <input id="amin" type="number" min="1" max="120" value="10" aria-label="Phút" style="width:80px">
            <button id="addEv">Thêm</button>
          </div>
          <div id="evs"></div>
          <div class="row"><button class="hot" id="confirm">Xác nhận kết quả</button></div>
          <div id="amsg" class="mute" role="status"></div>
        </section>
        <section class="card">
          <h3>Đổi lịch thi đấu</h3>
          <select id="rm" aria-label="Trận cần đổi">${up.map((m) => opt(m.id, mlabel(m))).join("")}</select>
          <div class="row" style="margin-top:8px">
            <input type="date" id="rd" value="${first.date}" aria-label="Ngày">
            <input type="time" id="rt" value="${first.time}" aria-label="Giờ">
            <select id="rv" aria-label="Sân">${NAMES.map((t, i) => opt(i, "Sân " + t, first.venue)).join("")}</select>
            <select id="rr" aria-label="Trọng tài">${REFS.map((t, i) => opt(i, t, first.ref)).join("")}</select>
            <button id="move">Lưu lịch</button>
          </div>
          <div id="rmsg" role="status"></div>
          <h3>Đăng ký cầu thủ</h3>
          <div class="row">
            <select id="nt" aria-label="Đội đăng ký">${NAMES.map((t, i) => opt(i, t)).join("")}</select>
            <input id="nn" placeholder="Họ tên" aria-label="Họ tên">
            <label><input type="checkbox" id="nh"> Home Grown</label>
            <button id="addP">Đăng ký</button>
          </div>
          <div id="pmsg" class="mute" role="status"></div>
        </section>
      </div>`
          : ""
      }
      <div class="grid">
        <section class="card"><h3>Vua phá lưới</h3>${scorers(8)}</section>
        <section class="card">
          <h3>Thẻ phạt theo đội</h3>
          <table><tr><th>Đội</th><th>Vàng</th><th>Đỏ</th></tr>${cards
            .map((c) => `<tr><td>${c.t}</td><td>${c.y}</td><td>${c.r}</td></tr>`)
            .join("")}</table>
        </section>
      </div>
      <button class="alt" id="reset">Xóa dữ liệu demo đã nhập</button>`;
  };
})(window.NHE);
