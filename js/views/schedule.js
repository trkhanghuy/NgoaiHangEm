"use strict";

/**
 * Tab Lịch và kết quả.
 */
(function (app) {
  app.views = app.views || {};

  app.views["lich"] = function () {
    app.state.round = app.state.round || app.nextRound();
    const r = app.state.round;
    const roundOptions = Array.from({ length: 38 }, (_, i) =>
      app.opt(i + 1, "Vòng " + (i + 1), r)
    ).join("");
    const list = app.matches
      .filter((m) => m.r == r)
      .map(app.mrow)
      .join("");

    return `<h2>Lịch và kết quả</h2>
      <div class="row"><select id="round" aria-label="Vòng">${roundOptions}</select></div>
      <div class="card">${list}</div>`;
  };
})(window.NHE);
