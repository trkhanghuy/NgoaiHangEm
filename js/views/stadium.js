"use strict";

/**
 * Tab Sân 3D (nhúng san.html).
 */
(function (app) {
  app.views = app.views || {};

  app.views["san"] = function () {
    return `<p class="mute">Sân 3D StadiView của <a href="https://github.com/thebuggeddev/football-stadium" target="_blank" rel="noopener">thebuggeddev</a>, giấy phép PolyForm Noncommercial 1.0.0. Bấm vào ghế để xem góc nhìn. Vé ở đây chỉ để minh họa, mua và soát vé ở tab Mua vé.</p>
      <iframe src="san.html" title="Sân 3D" style="width:100%;height:80vh;min-height:520px;border:0;border-radius:16px"></iframe>`;
  };
})(window.NHE);
