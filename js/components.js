"use strict";

/**
 * Các thành phần giao diện dùng chung giữa nhiều tab.
 */
(function (app) {
  const {
    $,
    REFS,
    SEATS,
    EVENT_LABELS,
    players,
    matches,
    nm,
    opt,
    esc,
    money,
    score,
    table,
    discipline,
    state,
  } = app;

  app.mrow = (m) =>
    `<div class="match"><span>${nm(m.h)}</span><span class="sc">${
      m.done ? score(m).join(" - ") : m.time
    }</span><span>${nm(m.a)}<br><small class="mute">${m.date} · ${
      REFS[m.ref]
    }</small></span></div>`;

  app.mlabel = (m) => `V${m.r}: ${nm(m.h)} - ${nm(m.a)}`;

  app.standings = (n) =>
    `<div class="scroll"><table><tr><th>#</th><th>Đội</th><th>Trận</th><th>T</th><th>H</th><th>B</th><th>HS</th><th>Điểm</th></tr>${table()
      .slice(0, n)
      .map(
        (t, i) =>
          `<tr><td><span class="pill ${
            i < 4 ? "g" : i > 16 ? "r" : ""
          }">${i + 1}</span></td><td>${t.n}</td><td>${t.P}</td><td>${t.W}</td><td>${
            t.D
          }</td><td>${t.L}</td><td>${t.F - t.A}</td><td><b>${t.pts}</b></td></tr>`
      )
      .join("")}</table></div>`;

  app.scorers = (n) => {
    const d = discipline();
    return `<table>${players
      .slice()
      .sort((a, b) => d[b.id].g - d[a.id].g)
      .slice(0, n)
      .map(
        (p, i) =>
          `<tr><td>${i + 1}</td><td>${esc(p.name)}<br><small class="mute">${nm(
            p.team
          )}</small></td><td><b>${d[p.id].g}</b></td></tr>`
      )
      .join("")}</table>`;
  };

  app.cart = function () {
    if (!$("cart")) return;
    const l = [...state.selected];
    const left = Math.max(0, Math.ceil((state.hold - Date.now()) / 1000));
    $("cart").innerHTML = l.length
      ? l
          .map((i) => {
            const s = SEATS[i];
            return `<div>Khán đài ${s.s}, hàng ${s.row}, ghế ${s.col}: ${money(
              s.price
            )}</div>`;
          })
          .join("") +
        `<p><b>Tổng ${money(
          l.reduce((a, i) => a + SEATS[i].price, 0)
        )}</b> · giữ ghế còn ${Math.floor(left / 60)}:${String(
          left % 60
        ).padStart(2, "0")}</p>`
      : '<p class="mute">Chưa chọn ghế.</p>';
    $("buy").disabled = !l.length;

    $("mine").innerHTML = state.save.tickets.length
      ? "<table>" +
        state.save.tickets
          .slice(-8)
          .reverse()
          .map(
            (t) =>
              `<tr><td><b>${t.code}</b></td><td>${app.mlabel(
                matches[t.m]
              )}</td><td>${SEATS[t.i].s} ${SEATS[t.i].row}-${
                SEATS[t.i].col
              }</td><td><span class="pill ${t.used ? "" : "g"}">${
                t.used ? "Đã vào" : "Chưa dùng"
              }</span></td></tr>`
          )
          .join("") +
        "</table>"
      : '<p class="mute">Chưa có vé.</p>';
  };

  app.need = function () {
    const m = matches[$("am").value];
    const d = discipline();
    $("ap").innerHTML = players
      .filter((p) => (p.team == m.h || p.team == m.a) && !d[p.id].ban)
      .map((p) => opt(p.id, esc(p.name) + " (" + nm(p.team) + ")"))
      .join("");
  };

  app.evs = function () {
    $("evs").innerHTML = state.draft
      .map(
        (e) =>
          `<div>${e.min}' ${EVENT_LABELS[e.k]}: ${esc(players[e.p].name)} (${nm(
            players[e.p].team
          )})</div>`
      )
      .join("");
  };
})(window.NHE);
