"use strict";

/**
 * M02 Tài khoản (Admin): tìm kiếm, lọc, Thêm, Sửa, Khóa/Mở (không có nút xóa).
 * M03 Sao lưu và phục hồi (Admin): lịch hằng ngày, Sao lưu ngay, Phục hồi (xác nhận 2 lần, ghi nhật ký).
 */
(function (A) {
  A.views.users = function () {
    const q = (A.ui.userQ || "").trim().toLowerCase();
    const roleF = A.ui.userRole || "";
    const list = A.data.users.filter(
      (u) =>
        (!q || u.username.includes(q) || u.fullName.toLowerCase().includes(q)) &&
        (!roleF || u.role === roleF)
    );
    const ed = A.data.users.find((u) => u.id === A.ui.editUserId);
    const teamOpts =
      `<option value="">— Không gắn đội —</option>` +
      A.data.teams.map((t) => A.opt(t.id, t.name, ed ? ed.teamId : "")).join("");

    const rows = list.map((u) => `
      <tr>
        <td class="mono">${A.esc(u.username)}</td>
        <td>${A.esc(u.fullName)}</td>
        <td><span class="pill p">${A.esc(A.ROLE_LABELS[u.role] || u.role)}</span></td>
        <td>${u.teamId ? A.esc(A.teamName(u.teamId)) : "—"}</td>
        <td><span class="pill ${u.locked ? "r" : "g"}">${u.locked ? "Đã khóa" : "Hoạt động"}</span></td>
        <td>
          <div class="row" style="margin:0">
            <button class="sm alt" data-action="edit-user" data-id="${u.id}">Sửa</button>
            ${u.username === "admin"
              ? ""
              : `<button class="sm ${u.locked ? "ok" : "warn"}" data-action="toggle-user-lock" data-id="${u.id}">${u.locked ? "Mở khóa" : "Khóa"}</button>`}
          </div>
        </td>
      </tr>`).join("");

    return `
      <section class="card">
        <h3>${ed ? "Sửa tài khoản " + A.esc(ed.username) : "Thêm tài khoản"}</h3>
        <form data-form="save-user">
          <input type="hidden" name="id" value="${ed ? ed.id : ""}">
          <div class="form-grid">
            <label class="field">Tên đăng nhập
              <input name="username" ${ed ? "readonly" : ""} value="${ed ? A.esc(ed.username) : ""}" placeholder="vd: btc_phu">
            </label>
            <label class="field">Mật khẩu ${ed ? "(để trống nếu không đổi)" : ""}
              <input name="password" type="password" placeholder="Tối thiểu 3 ký tự">
            </label>
            <label class="field">Họ tên
              <input name="fullName" value="${ed ? A.esc(ed.fullName) : ""}" placeholder="Nguyễn Văn A">
            </label>
            <label class="field">Vai trò
              <select name="role">${Object.entries(A.ROLE_LABELS).map(([k, v]) => A.opt(k, v, ed ? ed.role : "")).join("")}</select>
            </label>
            <label class="field">Đội (nếu Quản lý đội)
              <select name="teamId">${teamOpts}</select>
            </label>
          </div>
          <div class="row">
            <button type="submit" class="hot">${ed ? "Lưu thay đổi" : "Thêm"}</button>
            ${ed ? '<button type="button" class="alt" data-action="cancel-edit-user">Hủy sửa</button>' : ""}
          </div>
        </form>
      </section>

      <section class="card">
        <form data-form="user-filter" class="filters">
          <label class="field">Tìm kiếm<input name="q" value="${A.esc(A.ui.userQ || "")}" placeholder="Tên đăng nhập / họ tên"></label>
          <label class="field">Vai trò
            <select name="role"><option value="">Tất cả</option>${Object.entries(A.ROLE_LABELS).map(([k, v]) => A.opt(k, v, roleF)).join("")}</select>
          </label>
          <button type="submit" class="alt">Lọc</button>
        </form>
        <div class="scroll"><table>
          <tr><th>Tên đăng nhập</th><th>Họ tên</th><th>Vai trò</th><th>Đội</th><th>Trạng thái</th><th></th></tr>
          ${rows || '<tr><td colspan="6" class="mute">Không có tài khoản phù hợp.</td></tr>'}
        </table></div>
        <p class="mute">Không có nút xóa — chỉ Khóa/Mở để giữ lịch sử thao tác.</p>
      </section>`;
  };

  A.views.backup = function () {
    const { backups, auditLogs, backupSchedule } = A.data;
    const backupRows = backups.length
      ? backups.map((b) => `
        <tr>
          <td class="mono">${A.esc(b.name)}</td>
          <td><span class="pill ${b.type === "auto" ? "b" : "p"}">${b.type === "auto" ? "Tự động" : "Thủ công"}</span></td>
          <td>${new Date(b.at).toLocaleString("vi-VN")}</td>
          <td>${Math.round((b.size / 1024) * 10) / 10} KB</td>
          <td>${A.esc(b.by)}</td>
          <td>
            ${A.ui.pendingRestoreId === b.id
              ? `<button class="sm hot" data-action="restore-confirm" data-id="${b.id}">Xác nhận lần 2: Phục hồi!</button>
                 <button class="sm alt" data-action="restore-cancel">Hủy</button>`
              : `<button class="sm alt" data-action="restore-ask" data-id="${b.id}">Phục hồi</button>`}
          </td>
        </tr>`).join("")
      : '<tr><td colspan="6" class="mute">Chưa có bản sao lưu nào.</td></tr>';

    const logRows = auditLogs.slice(0, 12).map((l) => `
      <tr>
        <td class="mute">${new Date(l.at).toLocaleString("vi-VN")}</td>
        <td class="mono">${A.esc(l.actor)}</td>
        <td><span class="pill">${A.esc(l.action)}</span></td>
        <td>${A.esc(l.detail)}</td>
      </tr>`).join("");

    return `
      <section class="card">
        <h3>Lịch sao lưu hằng ngày</h3>
        <form data-form="backup-schedule" class="row">
          <label class="check"><input type="checkbox" name="enabled" ${backupSchedule.enabled ? "checked" : ""}> Bật tự động hằng ngày</label>
          <input type="time" name="dailyTime" value="${A.esc(backupSchedule.dailyTime)}">
          <button type="submit" class="alt">Lưu lịch</button>
          <button type="button" class="ok" data-action="create-backup" data-type="manual">Sao lưu ngay</button>
        </form>
        <p class="mute">Phục hồi yêu cầu xác nhận hai lần và được ghi vào nhật ký.</p>
      </section>
      <section class="card">
        <h3>Các bản sao lưu</h3>
        <div class="scroll"><table>
          <tr><th>Tên</th><th>Loại</th><th>Thời điểm</th><th>Kích thước</th><th>Người tạo</th><th></th></tr>
          ${backupRows}
        </table></div>
      </section>
      <section class="card">
        <h3>Nhật ký thao tác</h3>
        <div class="scroll"><table>
          <tr><th>Thời gian</th><th>Tài khoản</th><th>Hành động</th><th>Chi tiết</th></tr>
          ${logRows}
        </table></div>
      </section>`;
  };

  A.handlers = A.handlers || {};

  A.handlers["form:user-filter"] = (form) => {
    const fd = new FormData(form);
    A.ui.userQ = String(fd.get("q") || "");
    A.ui.userRole = String(fd.get("role") || "");
    A.render();
  };

  A.handlers["form:save-user"] = (form) => {
    const fd = new FormData(form);
    const id = Number(fd.get("id")) || null;
    const username = String(fd.get("username") || "").trim().toLowerCase();
    const password = String(fd.get("password") || "");
    const fullName = String(fd.get("fullName") || "").trim();
    const role = String(fd.get("role"));
    const teamId = fd.get("teamId") ? Number(fd.get("teamId")) : null;
    let bad = false;

    if (!username) bad = A.fieldError(form, "username", "Nhập tên đăng nhập") || true;
    else if (!id && A.data.users.some((u) => u.username === username)) {
      bad = A.fieldError(form, "username", "Tên đăng nhập đã tồn tại") || true;
    }
    if (!fullName) bad = A.fieldError(form, "fullName", "Nhập họ tên") || true;
    if ((!id && password.length < 3) || (id && password && password.length < 3)) {
      bad = A.fieldError(form, "password", "Mật khẩu tối thiểu 3 ký tự") || true;
    }
    if (role === "team_manager" && !teamId) bad = A.fieldError(form, "teamId", "Quản lý đội phải gắn với một đội") || true;
    if (bad) return;

    if (id) {
      const u = A.data.users.find((x) => x.id === id);
      Object.assign(u, { fullName, role, teamId: role === "team_manager" ? teamId : null });
      if (password) u.password = password;
      A.logAudit("UPDATE_USER", `Sửa tài khoản ${u.username}.`);
      A.ui.editUserId = null;
      A.toast(`Đã cập nhật tài khoản ${u.username}.`);
    } else {
      A.data.users.push({ id: A.data.seq.user++, username, password, fullName, role, teamId: role === "team_manager" ? teamId : null, locked: false });
      A.logAudit("CREATE_USER", `Tạo tài khoản ${username} (${A.ROLE_LABELS[role]}).`);
      A.toast(`Đã thêm tài khoản ${username}.`);
    }
    A.save();
    A.render();
  };

  A.handlers["click:edit-user"] = (el) => {
    A.ui.editUserId = Number(el.dataset.id);
    A.render();
  };
  A.handlers["click:cancel-edit-user"] = () => {
    A.ui.editUserId = null;
    A.render();
  };

  A.handlers["click:toggle-user-lock"] = (el) => {
    const u = A.data.users.find((x) => x.id === Number(el.dataset.id));
    if (!u) return;
    if (!confirm(`${u.locked ? "Mở khóa" : "Khóa"} tài khoản ${u.username}?`)) return;
    u.locked = !u.locked;
    A.logAudit(u.locked ? "LOCK_USER" : "UNLOCK_USER", `${u.locked ? "Khóa" : "Mở khóa"} tài khoản ${u.username}.`);
    A.save();
    A.toast(`Đã ${u.locked ? "khóa" : "mở khóa"} tài khoản ${u.username}.`);
    A.render();
  };

  A.handlers["form:backup-schedule"] = (form) => {
    const fd = new FormData(form);
    A.data.backupSchedule = { enabled: fd.get("enabled") === "on", dailyTime: String(fd.get("dailyTime") || "03:00") };
    A.logAudit("BACKUP_SCHEDULE", `Lịch sao lưu tự động: ${A.data.backupSchedule.enabled ? "BẬT lúc " + A.data.backupSchedule.dailyTime : "TẮT"}.`);
    A.save();
    A.toast("Đã lưu lịch sao lưu hằng ngày.");
  };

  A.handlers["click:create-backup"] = (el) => {
    const type = el.dataset.type === "auto" ? "auto" : "manual";
    const clone = JSON.parse(JSON.stringify(A.data));
    delete clone.backups;
    const payload = JSON.stringify(clone);
    const user = A.getSession();
    const name = `backup_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}_${type}.json`;
    A.data.backups.unshift({ id: A.data.seq.backup++, name, type, at: new Date().toISOString(), by: user ? user.username : "system", size: payload.length, payload });
    A.logAudit("CREATE_BACKUP", `Tạo bản sao lưu ${name} (${type}).`);
    A.save();
    A.toast("Đã tạo bản sao lưu " + name);
    A.render();
  };

  A.handlers["click:restore-ask"] = (el) => {
    A.ui.pendingRestoreId = Number(el.dataset.id);
    A.render();
  };
  A.handlers["click:restore-cancel"] = () => {
    A.ui.pendingRestoreId = null;
    A.render();
  };
  A.handlers["click:restore-confirm"] = (el) => {
    const b = A.data.backups.find((x) => x.id === Number(el.dataset.id));
    if (!b) return;
    const savedBackups = A.data.backups;
    const restored = JSON.parse(b.payload);
    restored.backups = savedBackups;
    A.data = restored;
    A.ui.pendingRestoreId = null;
    A.logAudit("RESTORE_BACKUP", `Phục hồi dữ liệu từ bản sao lưu ${b.name} (đã xác nhận 2 lần).`);
    A.save();
    A.toast("Đã phục hồi dữ liệu từ " + b.name);
    A.render();
  };
})(window.NHEAdmin);
