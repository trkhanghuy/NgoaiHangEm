# Ngoại hạng Em ⚽

Đồ án IE103: hệ thống quản lý sự kiện bóng đá.

## 👉 [Xem demo](https://trkhanghuy.github.io/NgoaiHangEm/)<img width="2636" height="2054" alt="demo" src="https://github.com/user-attachments/assets/92d04c44-fbe9-450f-b0b2-f0531c95d9e9" />

- [Trang quản trị](https://trkhanghuy.github.io/NgoaiHangEm/admin.html)

## Chức năng
- Lịch thi đấu, kết quả, bảng xếp hạng, cầu thủ
- Mua vé theo ghế, chống bán trùng, soát vé bằng mã vé
- Trang quản trị theo quy trình QT1 đến QT6
- Tự động xác định cầu thủ bị treo giò
- Cơ sở dữ liệu MySQL: bảng, trigger, thủ tục, view, phân quyền

## Công nghệ
HTML, CSS, JavaScript, Three.js, MySQL 8.0.16+

## Chạy trên máy
```bash
python3 -m http.server 8000
```
Mở http://localhost:8000. Xem thêm [RUN.md](RUN.md) và [mysql/README.md](mysql/README.md).

## Tài khoản demo trang quản trị
Mật khẩu chung: `123`

| Tài khoản | Vai trò |
|---|---|
| `admin` | Quản trị hệ thống |
| `btc` | Ban tổ chức |
| `qly_ars`, `qly_che` | Quản lý đội |
| `giamsat` | Trọng tài / Giám sát |
| `nvve` | Nhân viên vé |

## Nguồn và giấy phép
Sân 3D trong `san.html` là [StadiView](https://github.com/thebuggeddev/football-stadium) của thebuggeddev, không phải do nhóm tự làm.

Required Notice: Copyright 2026 thebuggeddev. Contact: <thebuggeddev@gmail.com>. Creator: <https://x.com/thebuggeddev>

Giấy phép: [PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0)

## Lưu ý
Dự án học tập, không liên quan đến Premier League. Dữ liệu là mô phỏng, không có thanh toán thật.
