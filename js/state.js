"use strict";

/**
 * Quản lý trạng thái runtime và lưu trữ thay đổi của người dùng vào localStorage.
 */
(function (app) {
  const KEY = "aurora-v1";
  const save = { done: {}, sched: {}, tickets: [], added: [] };

  // Chạy mô phỏng 17 vòng đầu trước khi áp dụng dữ liệu người dùng đã lưu
  app.simulateInitialRounds();

  try {
    Object.assign(save, JSON.parse(localStorage.getItem(KEY)) || {});
  } catch (e) {}

  save.added.forEach((p) => app.players.push(p));
  for (const id in save.done) {
    Object.assign(app.matches[id], { ev: save.done[id], done: true });
  }
  for (const id in save.sched) {
    Object.assign(app.matches[id], save.sched[id]);
  }

  app.STORAGE_KEY = KEY;
  app.state = {
    save,
    three: null,
    selected: new Set(),
    seatMatch: 170,
    view: "",
    hold: 0,
    round: 0,
    teamSel: 0,
    draft: [],
  };

  app.persist = function () {
    try {
      localStorage.setItem(KEY, JSON.stringify(app.state.save));
    } catch (e) {}
  };
})(window.NHE);
