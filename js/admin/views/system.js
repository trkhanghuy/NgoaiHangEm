"use strict";

/**
 * Màn hình Admin: Tài khoản (tạo, phân quyền, khóa/mở không xóa hẳn),
 * sao lưu tự động/thủ công và phục hồi (xác nhận 2 lần + ghi nhật ký).
 */
(function (A) {
  A.views.system = function () {
    const { users, backups, auditLogs, backupSchedule } = A.data;
    const teamOpts = `<option value="">— Không gắn đội —</option>` +
      A.data.teams.map((t) => A.opt(t.id, t.name)).join("");

    const userRows = users.map((u) => `
      <tr>
        <td class="mono">${A.esc(u.username)}</td>
        <td>${A.esc(u.fullName)}</td>
        <td><span class="pill p">${A.esc(A.ROLE_LABELS[u.role] || u.role)}</span></td>
        <td>${u.teamId ? A.esc(A.teamName(u.teamId)) : "—"}</td>
        <td><span class="pill ${u.locked ? "r" : "g"}">${u.locked ? "Đã khóa" : "Hoạt động"}</span></td>
        <td>
          ${u.username === "admin"
            ? '<span class="mute">Mặc định</span>'
            : `<button class="sm ${u.locked ? "ok" : "warn"}" data-action="toggle-user-lock" data-id="${u.id}">${u.locked ? "Mở khóa" : "Khóa"}</button>`}
        </td>
      </tr>`).join("");

    const backupRows = backups.length
      ? backups.map((b) => `
        <tr>
          <td class="mono">${A.esc(b.name)}</td>
          <td><span class="pill ${b.type === "auto" ? "b" : "p"}">${b.type === "auto" ? "Tự động" : "Thủ công"}</span></td>
          <td>${new Date(b.at).toLocaleString("vi-VN")}</td>
          <td>${Math.round(b.size / 1024 * 10) / 10} KB</td>
          <td>${A.esc(b.by)}</td>
          <td>
            ${A.ui.pendingRestoreId === b.id
              ? `<button class="sm hot" data-action="restore-confirm" data-id="${b.id}">Xác nhận lần 2: Phục hồi!</button>
                 <button class="sm alt" data-action="restore-cancel">Hủy</button>`
              : `<button class="sm alt" data-action="restore-ask" data-id="${b.id}">Phục hồi</button>`}
          </td>
        </tr>`).join("")
      : '<tr><td colspan="6" class="mute">Chưa có bản sao lưu nào. Hãy tạo bản sao lưu thủ công đầu tiên.</td></tr>';

    const logRows = auditLogs.slice(0, 12).map((l) => `
      <tr>
        <td class="mute">${new Date(l.at).toLocaleString("vi-VN")}</td>
        <td class="mono">${A.esc(l.actor)}</td>
        <td><span class="pill">${A.esc(l.action)}</span></td>
        <td>${A.esc(l.detail)}</td>
      </tr>`).join("");

    return `
      <div class="grid-2">
        <section class="card">
          <h3>Tạo tài khoản mới</h3>
          <form data-form="create-user">
            <div class="form-grid">
              <label class="field">Tên đăng nhập
                <input name="username" required placeholder="vd: btc_phu">
              </label>
              <label class="field">Mật khẩu
                <input name="password" type="password" required placeholder="Tối thiểu 3 ký tự" value="123">
              </label>
              <label class="field">Họ tên
                <input name="fullName" required placeholder="Nguyễn Văn A">
              </label>
              <label class="field">Vai trò
                <select name="role">
                  ${Object.entries(A.ROLE_LABELS).map(([k, v]) => A.opt(k, v)).join("")}
                </select>
              </label>
              <label class="field">Đội (nếu Quản lý đội)
                <select name="teamId">${teamOpts}</select>
              </label>
            </div>
            <button type="submit" class="hot">Tạo tài khoản</button>
          </form>
        </section>

        <section class="card">
          <h3>Sao lưu dữ liệu</h3>
          <p class="mute">Hỗ trợ sao lưu thủ công và đặt lịch tự động hằng ngày (lưu snapshot trực tiếp vào bộ nhớ trình duyệt để demo phục hồi).</p>
          <form data-form="backup-schedule" class="row">
            <label class="check"><input type="checkbox" name="enabled" ${backupSchedule.enabled ? "checked" : ""}> Bật tự động hằng ngày</label>
            <input type="time" name="dailyTime" value="${A.esc(backupSchedule.dailyTime)}">
            <button type="submit" class="alt">Lưu lịch</button>
          </form>
          <div class="row">
            <button data-action="create-backup" data-type="manual" class="ok">Sao lưu thủ công ngay</button>
            <button data-action="create-backup" data-type="auto" class="alt">Chạy thử bản tự động</button>
          </div>
          <p class="mute">Mỗi thao tác phục hồi yêu cầu xác nhận 2 lần và tự động ghi vào nhật ký hệ thống.</p>
        </section>
      </div>

      <section class="card">
        <h3>Danh sách tài khoản (không xóa hẳn để giữ lịch sử thao tác)</h3>
        <div class="scroll"><table>
          <tr><th>Username</th><th>Họ tên</th><th>Vai trò</th><th>Đội</th><th>Trạng thái</th><th>Hành động</th></tr>
          ${userRows}
        </table></div>
      </section>

      <section class="card">
        <h3>Bản sao lưu & Phục hồi</h3>
        <div class="scroll"><table>
          <tr><th>Tên bản sao lưu</th><th>Loại</th><th>Thời điểm</th><th>Kích thước</th><th>Người tạo</th><th>Thao tác</th></tr>
          ${backupRows}
        </table></div>
      </section>

      <section class="card">
        <h3>Nhật ký thao tác gần nhất</h3>
        <div class="scroll"><table>
          <tr><th>Thời gian</th><th>Tài khoản</th><th>Hành động</th><th>Chi tiết</th></tr>
          ${logRows}
        </table></div>
      </section>
    `;
  };

  A.handlers = A.handlers || {};

  A.handlers["form:create-user"] = (form) => {
    const fd = new FormData(form);
    const username = String(fd.get("username") || "").trim().toLowerCase();
    const password = String(fd.get("password") || "");
    const fullName = String(fd.get("fullName") || "").trim();
    const role = String(fd.get("role"));
    const teamId = fd.get("teamId") ? Number(fd.get("teamId")) : null;

    if (!username || !fullName || password.length < 3) {
      return A.toast("Vui lòng nhập đủ thông tin (mật khẩu >= 3 ký tự).", "err");
    }
    if (A.data.users.some((u) => u.username === username)) {
      return A.toast("Tên đăng nhập đã tồn tại, không được trùng.", "err");
    }
    A.data.users.push({
      id: A.data.seq.user++,
      username,
      password,
      fullName,
      role,
      teamId: role === "team_manager" ? teamId : null,
      locked: false,
    });
    A.logAudit("CREATE_USER", `Tạo tài khoản ${username} (${A.ROLE_LABELS[role]}).`);
    A.save();
    A.toast(`Đã tạo tài khoản ${username}.`);
    A.render();
  };

  A.handlers["click:toggle-user-lock"] = (el) => {
    const u = A.data.users.find((x) => x.id === Number(el.dataset.id));
    if (!u) return;
    u.locked = !u.locked;
    A.logAudit(u.locked ? "LOCK_USER" : "UNLOCK_USER", `${u.locked ? "Khóa" : "Mở khóa"} tài khoản ${u.username}.`);
    A.save();
    A.toast(`Đã ${u.locked ? "khóa" : "mở khóa"} tài khoản ${u.username}.`);
    A.render();
  };

  A.handlers["form:backup-schedule"] = (form) => {
    const fd = new FormData(form);
    A.data.backupSchedule = {
      enabled: fd.get("enabled") === "on",
      dailyTime: String(fd.get("dailyTime") || "03:00"),
    };
    A.logAudit("BACKUP_SCHEDULE", `Lịch sao lưu tự động: ${A.data.backupSchedule.enabled ? "BẬT lúc " + A.data.backupSchedule.dailyTime : "TẮT"}.`);
    A.save();
    A.toast("Đã lưu cấu hình lịch sao lưu hằng ngày.");
  };

  A.handlers["click:create-backup"] = (el) => {
    const type = el.dataset.type === "auto" ? "auto" : "manual";
    const clone = JSON.parse(JSON.stringify(A.data));
    delete clone.backups; // tránh lồng đệ quy
    const payload = JSON.stringify(clone);
    const user = A.getSession();
    const name = `backup_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}_${type}.json`;
    A.data.backups.unshift({
      id: A.data.seq.backup++,
      name,
      type,
      at: new Date().toISOString(),
      by: user ? user.username : "system",
      size: payload.length,
      payload,
    });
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
    const bid = Number(el.dataset.id);
    const b = A.data.backups.find((x) => x.id === bid);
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
