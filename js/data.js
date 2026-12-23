"use strict";

/**
 * Hằng số giải đấu và bộ dữ liệu mô phỏng (đội, trọng tài, cầu thủ, lịch vòng tròn 2 lượt, sơ đồ ghế).
 */
(function (app) {
  const NAMES =
    "Arsenal,Aston Villa,Bournemouth,Brentford,Brighton,Chelsea,Coventry City,Crystal Palace,Everton,Fulham,Hull City,Ipswich Town,Leeds United,Liverpool,Manchester City,Manchester United,Newcastle,Nottingham Forest,Sunderland,Tottenham".split(
      ","
    );
  const HO = "Nguyễn,Trần,Lê,Phạm,Hoàng,Vũ,Đặng,Bùi,Đỗ,Ngô".split(",");
  const TEN =
    "An,Bình,Cường,Dũng,Hải,Khang,Long,Minh,Nam,Phúc,Quân,Sơn,Tài,Vinh,Khôi,Đạt".split(
      ","
    );
  const REFS = Array.from(
    { length: 12 },
    (_, i) => "Trọng tài " + HO[i % 10] + " " + TEN[(i * 5) % 16]
  );

  const TABS = {
    "trang-chu": "Trang chủ",
    lich: "Lịch và kết quả",
    bxh: "Xếp hạng",
    "cau-thu": "Cầu thủ",
    ve: "Mua vé",
    san: "Sân 3D",
    "quan-tri": "Quản trị",
  };

  const EVENT_LABELS = {
    G: "Bàn thắng",
    Y: "Thẻ vàng",
    R: "Thẻ đỏ",
    S: "Thay người",
  };

  const players = [];
  NAMES.forEach((_, t) => {
    for (let i = 0; i < 18; i++) {
      players.push({
        id: players.length,
        team: t,
        no: i + 1,
        name: "Cầu thủ " + NAMES[t] + " " + (i + 1),
        home: i % 3 === 0,
        u21: i > 15,
      });
    }
  });

  // Lịch vòng tròn hai lượt (38 vòng, 380 trận)
  const matches = [];
  {
    const n = 20;
    const arr = [...Array(n).keys()];
    for (let r = 0; r < 19; r++) {
      for (let i = 0; i < 10; i++) {
        let h = arr[i];
        let a = arr[n - 1 - i];
        if ((r + i) % 2) [h, a] = [a, h];
        matches.push({ r: r + 1, h, a });
      }
      arr.splice(1, 0, arr.pop());
    }
    matches.slice().forEach((m) => matches.push({ r: m.r + 19, h: m.a, a: m.h }));
    matches.forEach((m, i) => {
      const d = new Date(
        Date.UTC(2026, 7, 29 + (m.r - 1) * 7 + (i % 10 > 4 ? 1 : 0))
      );
      Object.assign(m, {
        id: i,
        date: d.toISOString().slice(0, 10),
        time: ["14:00", "16:00", "18:00", "19:30", "21:00"][i % 5],
        venue: m.h,
        ref: i % 10,
        ev: [],
        done: false,
      });
    });
  }

  // Sơ đồ ghế 4 khán đài (tổng 736 ghế)
  const SEATS = [];
  [
    ["Bắc", 0, 28, 90000],
    ["Nam", Math.PI, 28, 90000],
    ["Đông", Math.PI / 2, 18, 150000],
    ["Tây", -Math.PI / 2, 18, 200000],
  ].forEach(([s, rot, cols, price]) => {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < cols; c++) {
        const x = (c - (cols - 1) / 2) * 0.62;
        const d = (rot === 0 || rot === Math.PI ? 7.6 : 11.2) + r * 0.65;
        SEATS.push({
          s,
          price,
          row: r + 1,
          col: c + 1,
          rot,
          x: Math.cos(rot) * x - Math.sin(rot) * d,
          z: -Math.sin(rot) * x - Math.cos(rot) * d,
          y: 0.3 + r * 0.42,
        });
      }
    }
  });

  app.NAMES = NAMES;
  app.HO = HO;
  app.TEN = TEN;
  app.REFS = REFS;
  app.TABS = TABS;
  app.EVENT_LABELS = EVENT_LABELS;
  app.players = players;
  app.matches = matches;
  app.SEATS = SEATS;
  app.teamP = (t) => players.filter((p) => p.team == t);
  app.nm = (i) => NAMES[i];
})(window.NHE);
