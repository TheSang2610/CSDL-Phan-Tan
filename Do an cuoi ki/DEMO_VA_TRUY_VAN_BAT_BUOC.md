# CÁCH DEMO VÀ CÁC CÂU TRUY VẤN BẮT BUỘC PHẢI THUỘC

> Đồ án Cơ sở dữ liệu phân tán · Đề tài 2 — Quản lý kho vật tư đa chi nhánh · Nhóm 2
>
> Cầm file này khi demo. Phần **A** là việc làm trước khi thầy tới. Phần **B** là thứ tự demo trên web kèm lời nói. Phần **C** là các câu SQL phải gõ được không cần nhìn: thầy hỏi câu nào thì mở SSMS gõ câu đó.
>
> Muốn hiểu sâu từng luồng (web → server.js → thủ tục → Linked Server) thì đọc `HOC_DOC_LUONG_VA_TRA_LOI_SQL.md`. Dựng ba máy từ đầu thì xem `HUONG_DAN_NGAY_DEMO.md`.

| Site | Máy | IP ZeroTier | Thể hiện | CSDL | Cổng |
|---|---|---|---|---|---|
| KHO_A Kho Trung tâm | Mignon | 10.91.229.18 | `Mignon\KHO_A` | KhoA | 1440 |
| KHO_B Kho Miền Bắc | Admin-PC | 10.91.229.252 | `Admin-PC\KHO_B` | KhoB | 1441 |
| KHO_C Kho Miền Nam | GiaBinh | 10.91.229.121 | `GiaBinh\KHO_C` | KhoC | 1442 |

Tài khoản SQL: `sa` / `123`.

---

# A. TRƯỚC KHI THẦY TỚI (15 phút)

1. **Ba máy chung một wifi/LAN, bật ZeroTier.** Trên máy Kho A, chạy `ping 10.91.229.252` và `ping 10.91.229.121`. Phải **dưới khoảng 50 ms**. Nếu ping cỡ 2000 ms, mạng đang đi vòng qua relay: điều chuyển sẽ mất hơn 1 phút rồi báo hết thời gian. Phải sửa mạng trước, code không có lỗi.
2. **Mỗi máy** bấm đúp `CHAY_BAT_MSDTC.bat` (bật MS DTC cho giao tác 2PC).
3. **Máy Kho A** mở SSMS:
   - Chạy `SQL\13_DoiCheDo_MotMay_BaMay.sql` với dòng `@CheDo = 'BAMAY'`. Bảng cuối phải ghi `THONG` cho cả `Mignon\KHO_B` và `Mignon\KHO_C`.
   - Chạy `SQL\07b_ResetDeChupLaiAnh.sql` để đưa số liệu về mốc chuẩn. Phải thấy VT009 `KHO_A 800`, `KHO_B 150`, `SoPhieuDieuChuyenConLai 0`.
4. **Máy Kho A** bấm đúp `UngDungWeb\CHAY_KHO_A.bat`, **không đóng cửa sổ đen**. Mở `http://localhost:3001`.
5. Nhìn thanh trạng thái trên web: phải là **3/3 máy online**, và dưới mỗi chip hiện IP `10.91.229.x`, **không phải `localhost`**. Thấy `localhost` nghĩa là vẫn đang ở chế độ một máy, quay lại bước 3.
6. Mở sẵn **ba tab SSMS**: nối `Mignon\KHO_A`, `10.91.229.252,1441`, `10.91.229.121,1442`.
7. Ở tab Kho A chạy thử **C1** và **C2** (phần C): phải ra 3 tên máy khác nhau và IP `10.91.229.x`.

---

# B. THỨ TỰ DEMO (khoảng 12 phút)

Phần in nghiêng là câu nói, nói gần đúng ý là được.

## Màn 1 — Ba máy thật (1 phút) · SSMS tab Kho A

Chạy **câu C1** và **câu C2** ở phần C.

> *Thưa thầy, cột MayTinhThat cho ra ba tên máy khác nhau: Mignon, Admin-PC và GiaBinh. Ba máy nối qua mạng riêng ảo ZeroTier. Tên Linked Server vẫn là `Mignon\KHO_B` nhưng địa chỉ thật trỏ vào IP máy Admin-PC: ứng dụng chỉ gọi theo tên nên không cần biết dữ liệu nằm ở máy nào. Đó là trong suốt vị trí.*

## Màn 2 — Thanh trạng thái và trong suốt phân mảnh (1 phút) · Web

Chỉ vào thanh trạng thái 3 chip xanh, rồi bấm tab **Tồn kho toàn hệ thống**.

> *Thanh này cứ 10 giây gọi `sp_testlinkedserver` một lần để kiểm tra từng máy. Bảng bên dưới gộp tồn kho từ ba máy: kho tại chỗ đọc thẳng, hai kho kia đi qua Linked Server. Người dùng chỉ thấy một bảng duy nhất. Đó là trong suốt phân mảnh.*

## Màn 3 — Điều chuyển thành công (3 phút) · Web, tab Điều chuyển

Chọn **Kho đích KHO_B · VT009 · 50**, bấm **Điều chuyển**.

> *Kho Miền Bắc tồn bóng đèn LED 150, dưới mức tối thiểu 200. Kho Trung tâm điều chuyển sang 50. Nghiệp vụ này ghi vào hai cơ sở dữ liệu trên hai máy khác nhau trong cùng một giao tác phân tán.*

Khi hai bảng TRƯỚC và SAU hiện ra:

> *Kho A từ 800 xuống 750, Kho B từ 150 lên 200. Tổng không đổi. Phiếu DCA001 được ghi ở cả hai máy: không có chuyện một bên có phiếu còn bên kia không.*

## Màn 4 — Không đủ hàng (1 phút) · Web

Đổi số lượng thành **999999**, bấm **Điều chuyển**.

> *Thủ tục khóa dòng tồn kho bằng `UPDLOCK, HOLDLOCK` rồi kiểm tra trước khi trừ. Không đủ hàng thì từ chối ngay, chưa ghi gì vào máy nào.*

## Màn 5 — LỖI GIỮA CHỪNG ⭐ (3 phút) · Web

> Đây là yêu cầu chính của đề. Còn thời gian cho một màn thôi thì chọn màn này.

Số lượng **50**, bấm nút đỏ **Mô phỏng lỗi giữa chừng**.

> *Nút này bật tham số `@GayLoiThuNghiem`: thủ tục cố tình bung lỗi sau khi đã trừ kho A và ghi phiếu, nhưng chưa cộng cho kho B. Không có hai pha thì 50 đơn vị sẽ biến mất. Hai bảng TRƯỚC và SAU giống hệt nhau: MS DTC đã quay lui cả hai máy. Giao tác hỏng giữa chừng mà dữ liệu vẫn nhất quán, đúng yêu cầu đề bài.*

Nếu còn thời gian (làm **sau** màn này): nhờ bạn GiaBinh tắt ZeroTier, sau khoảng 10 giây chip KHO_C chuyển đỏ. Nhớ bật lại trước khi chạy tiếp.

## Màn 6 — Phân quyền (1 phút) · SSMS tab Kho A

Chạy **câu C9**.

> *Web là phần mềm trạm, nối bằng một tài khoản dịch vụ. Phân quyền nằm ở tầng cơ sở dữ liệu: bốn vai trò và sáu trigger. Nhân viên kho đọc được tồn kho nhưng ghi thẳng thì bị lỗi 229. Muốn đổi tồn kho phải đi qua thủ tục nhập/xuất, nơi có giao tác và khóa.*

## Màn 7 — Tương tranh (nếu thầy hỏi) · SSMS tab Kho B, hai cửa sổ

Mở `SQL\08_TuongTranh_Concurrency.sql` trên **KHO_B**, chạy các kịch bản C1 (mất cập nhật), C2 (khóa bi quan), C3 (ROWVERSION, lạc quan), C4 (deadlock 1205) theo chú thích trong file.

---

# C. CÁC CÂU TRUY VẤN BẮT BUỘC PHẢI THUỘC

Tất cả chạy ở **tab Kho A** (`USE KhoA;`), trừ câu C10. Đã chạy thử cả 11 câu ở chế độ một máy (13/12): đều chạy đúng. Riêng **C1 và C2** khi đó ra `Mignon`/`localhost` vì hai máy bạn tắt; kết quả ghi bên dưới là kết quả mong đợi trên 3 máy thật, **phải chạy lại hai câu này một lần trước buổi demo** (bước A.7).

### C1. Chứng minh ba máy vật lý

```sql
SELECT 'KHO_A' AS Site, CAST(SERVERPROPERTY('MachineName') AS NVARCHAR(40)) COLLATE DATABASE_DEFAULT AS MayTinhThat
UNION ALL
SELECT 'KHO_B', May COLLATE DATABASE_DEFAULT
  FROM OPENQUERY([Mignon\KHO_B], 'SELECT CAST(SERVERPROPERTY(''MachineName'') AS NVARCHAR(40)) May')
UNION ALL
SELECT 'KHO_C', May COLLATE DATABASE_DEFAULT
  FROM OPENQUERY([Mignon\KHO_C], 'SELECT CAST(SERVERPROPERTY(''MachineName'') AS NVARCHAR(40)) May');
```
**Ra:** Mignon / Admin-PC / GiaBinh.
**Vì sao `OPENQUERY`:** chuỗi lệnh được gửi sang máy kia và hàm chạy **tại máy đó**. Viết `SERVERPROPERTY` trực tiếp thì hàm chạy tại máy gọi, cả ba dòng sẽ ra cùng một tên.

### C2. Linked Server trỏ đi đâu (trong suốt vị trí)

```sql
SELECT name, data_source FROM sys.servers WHERE is_linked = 1;
```
**Ra:** `Mignon\KHO_B → 10.91.229.252,1441`, `Mignon\KHO_C → 10.91.229.121,1442`.
Tên gọi giữ nguyên, chỉ địa chỉ đổi (script 11/13), nên không phải sửa script nào khác.

### C3. Dữ liệu đi qua mạng TCP

```sql
SELECT net_transport, local_tcp_port FROM sys.dm_exec_connections WHERE session_id = @@SPID;
```
**Ra:** `TCP 1440`.

### C4. Mỗi site chỉ giữ mảnh của mình (phân mảnh ngang)

```sql
SELECT MaKho, COUNT(*) AS SoDong FROM dbo.TonKho GROUP BY MaKho;
```
**Ra:** chỉ một dòng `KHO_A 10`. Tiêu chí phân mảnh là `MaKho`, vì hầu hết truy cập chỉ đụng dữ liệu kho mình.

### C5. Gộp ba mảnh (tái thiết bằng UNION ALL)

```sql
SELECT 'KHO_A' Site, COUNT(*) SoDong, SUM(SoLuong) Tong FROM dbo.TonKho
UNION ALL SELECT 'KHO_B', COUNT(*), SUM(SoLuong) FROM [Mignon\KHO_B].KhoB.dbo.TonKho
UNION ALL SELECT 'KHO_C', COUNT(*), SUM(SoLuong) FROM [Mignon\KHO_C].KhoC.dbo.TonKho;
```
**Ra:** 10 + 7 + 7 = 24 dòng. **Đầy đủ:** mọi dòng đều nằm ở một mảnh. **Tách rời:** không dòng nào nằm hai nơi. **Tái thiết:** UNION ALL dựng lại bảng gốc.

### C6. Thủ tục tồn kho toàn hệ thống (cái web đang gọi)

```sql
EXEC dbo.sp_TonKhoToanHeThong_Site @MaVT = 'VT009';
```
**Ra:** 3 dòng, VT009 = 800 / 150 / 420. Thủ tục đọc danh sách kho từ bảng `Kho` (bảng nhân bản), dựng SQL động `UNION ALL` và có `COLLATE DATABASE_DEFAULT`. Thiếu `COLLATE` thì báo **lỗi 457**, vì mỗi máy dùng một collation (Vietnamese_CI_AS và SQL_Latin1_General_CP1_CI_AS).

### C7. Ghi sai mảnh bị chặn

```sql
INSERT INTO dbo.TonKho (MaKho, MaVT, SoLuong) VALUES ('KHO_B', 'VT001', 1);
```
**Ra:** **lỗi 547**, vi phạm `CHECK CK_TonKho_Manh`. Câu này bị chặn nên không ghi gì.

### C8. Phân mảnh dẫn xuất (nửa kết nối)

```sql
SELECT p.MaKho, c.MaPN, c.MaVT, c.SoLuong
FROM dbo.ChiTietNhap c JOIN dbo.PhieuNhap p ON p.MaPN = c.MaPN;
```
`ChiTietNhap` không có cột `MaKho`, nên đi theo phiếu cha: `ChiTietNhap ⋉ PhieuNhap`. Trigger `trg_ChiTietNhap_BaoVeManhDanXuat` chặn chi tiết của phiếu không có trong mảnh.

### C9. Phân quyền: đóng vai nhân viên kho

```sql
EXECUTE AS USER = 'nv_kho';
SELECT USER_NAME() AS DangLa, COUNT(*) AS SoDong FROM dbo.TonKho;   -- đọc: được
UPDATE dbo.TonKho SET SoLuong = 0 WHERE MaVT = 'VT001';             -- ghi thẳng: lỗi 229
REVERT;                                                             -- LUÔN REVERT
```
Bốn vai trò: `NhanVienKho`, `TruongKho`, `BanGiamDoc`, `QuanTriDanhMuc`. Bốn user mẫu tương ứng: `nv_kho`, `truong_kho`, `giam_doc`, `qt_danhmuc`.

### C10. Bản sao danh mục ở kho con chỉ đọc · chạy ở **tab Kho B**

```sql
USE KhoB;
UPDATE dbo.VatTu SET DonGia = 1 WHERE MaVT = 'VT001';
```
**Ra:** lỗi 50000 "BẢNG NHÂN BẢN CHỈ ĐỌC…", do trigger `trg_VatTu_ChiSuaTaiTrungTam` chặn. Danh mục chỉ sửa ở KHO_A, rồi replication đẩy xuống.

### C11. Nhân bản (replication) và giao tác phân tán

```sql
-- Ai nhận bản sao: xem 2 cột subscriber + article
EXEC sp_helpsubscription;
-- Ba bản danh mục bằng nhau
SELECT 'A' Site, COUNT(*) SoVatTu FROM dbo.VatTu
UNION ALL SELECT 'B', COUNT(*) FROM [Mignon\KHO_B].KhoB.dbo.VatTu
UNION ALL SELECT 'C', COUNT(*) FROM [Mignon\KHO_C].KhoC.dbo.VatTu;

-- 2PC gây lỗi giữa chừng: KHÔNG làm đổi dữ liệu
DECLARE @ma CHAR(6);
EXEC dbo.sp_DieuChuyenVatTu @MaKhoDich = 'KHO_B', @MaVT = 'VT009', @SoLuong = 50,
     @NguoiLap = N'Demo', @GhiChu = NULL, @GayLoiThuNghiem = 1, @MaDC = @ma OUTPUT;

-- Đọc mã thủ tục khi thầy hỏi
EXEC sp_helptext 'dbo.sp_DieuChuyenVatTu';
```
**Kết quả:**
- **Replication:** publication `PUB_DanhMuc` (VatTu, NhaCungCap, Kho), kiểu transactional, push, một chiều từ A xuống `ADMIN-PC\KHO_B` và `GIABINH\KHO_C`. Mỗi bản có 10 vật tư.
- **Giao tác gây lỗi:** báo "THẤT BẠI - ĐÃ ROLLBACK TOÀN BỘ" kèm lỗi 50000, tồn kho vẫn 800 / 150.
- **Bên trong thủ tục:** `SET XACT_ABORT ON`, `BEGIN DISTRIBUTED TRANSACTION`, `UPDLOCK, HOLDLOCK`.

---

# D. THẦY HỎI — TRẢ LỜI NGẮN

| Thầy hỏi | Trả lời |
|---|---|
| Vì sao nhân bản danh mục mà không phân mảnh? | Đọc ở mọi nơi, ghi rất ít. Có bản sao tại chỗ thì JOIN không phải qua mạng. |
| Vì sao chứng từ chi tiết phân mảnh dẫn xuất? | Bảng chi tiết không có `MaKho`, phải bám theo phiếu cha bằng nửa kết nối. |
| Có phân mảnh dọc không? | Không. Bảng lớn nhất chỉ 4 cột, không có nhóm cột nào tách được theo tần suất truy cập. |
| 2PC là gì? | Pha 1: DTC hỏi từng máy đã sẵn sàng chưa. Pha 2: tất cả sẵn sàng thì commit, một máy hỏng thì tất cả rollback. |
| `XACT_ABORT` để làm gì? | Lỗi nào cũng hủy toàn bộ giao tác. Bắt buộc khi sửa dữ liệu từ xa trong giao tác phân tán. |
| Hai người cùng xuất một mặt hàng? | `UPDLOCK, HOLDLOCK`: người sau phải chờ. File 08 kịch bản C2. |
| Lạc quan khác bi quan? | Bi quan khóa ngay khi đọc nên người sau phải chờ. Lạc quan không khóa, khi ghi mới kiểm tra `ROWVERSION` và từ chối nếu đã bị đổi. |
| Deadlock? | SQL Server phát hiện chu trình chờ và hủy một phiên (lỗi 1205); ứng dụng thử lại. |
| Web có đăng nhập không? | Không. Web là phần mềm trạm (Bonus), dùng tài khoản dịch vụ. Phân quyền ở tầng CSDL (C9). Web chỉ gọi thủ tục, không INSERT/UPDATE thẳng. |
| MS DTC để No Authentication? | Ba máy không chung domain nên không dùng được Mutual. Môi trường thật phải vào domain. |
| Khó khăn khi lên ba máy? | MS DTC mặc định cấm giao tác qua mạng; collation khác nhau gây lỗi 457; replication cần tên máy thật; ZeroTier đi relay làm ping 2 giây. |

---

# E. KHI CÓ SỰ CỐ

| Thấy gì | Làm gì |
|---|---|
| Chip đỏ `Quá 8 giây không phản hồi` | Máy đó tắt, ngủ hoặc rớt ZeroTier. Bảo bạn mở lại, chờ 10 giây. |
| Web báo `Server web trạm đã tắt` | Cửa sổ `CHAY_KHO_A.bat` đã bị đóng. Chạy lại, trang tự hồi phục. |
| Tab tồn kho toàn hệ thống quay lâu | Ping tới một máy quá cao. Cứ chờ, hoặc sửa mạng (mục A.1). |
| Điều chuyển báo `Timeout … 60000ms` | Mạng chậm. Giao tác đã tự rollback, dữ liệu không lệch. Sửa mạng rồi làm lại. |
| `No transaction is active` / lỗi MS DTC | Chạy lại `CHAY_BAT_MSDTC.bat` trên cả hai máy liên quan. |
| Lỗi 457 / 451 collation | Thiếu `COLLATE DATABASE_DEFAULT` trong câu `UNION ALL` gõ tay. |
| Số liệu lệch kịch bản | Chạy lại `SQL\07b_ResetDeChupLaiAnh.sql`. |
| Mạng chết hẳn | Chạy script 13 với `'MOTMAY'`, demo trên ba thể hiện của máy mình. Nói thẳng với thầy là mạng có vấn đề. |
