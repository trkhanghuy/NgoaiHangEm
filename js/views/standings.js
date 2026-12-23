"use strict";

/**
 * Tab Bảng xếp hạng.
 */
(function (app) {
  app.views = app.views || {};

  app.views["bxh"] = function () {
    return `<h2>Bảng xếp hạng</h2>
      <p class="mute">Thắng 3, hòa 1. Xét điểm, hiệu số, bàn thắng rồi đối đầu. Xanh: top 4. Đỏ: xuống hạng.</p>
      <div class="card">${app.standings(20)}</div>`;
  };
})(window.NHE);
