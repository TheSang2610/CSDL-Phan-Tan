# KỊCH BẢN DEMO TRỰC TIẾP TRÊN 3 MÁY

> Đồ án Cơ sở dữ liệu phân tán · Đề tài 2 — Quản lý kho vật tư đa chi nhánh · Nhóm 2
>
> Cầm file này trong buổi demo. Mỗi bước gồm 4 phần:
>
> - 🖱 **Bấm:** thao tác trên màn hình.
> - 👀 **Thầy thấy:** kết quả hiện ra.
> - 🗣 **Nói:** câu trình bày. Nói gần đúng ý là được, không cần thuộc từng chữ.
> - 🔍 **Bên dưới chạy gì:** câu truy vấn thật mà nút đó gọi. Thầy hỏi "bấm nút này thì SQL chạy gì" thì đọc phần này.
>
> Ôn các câu truy vấn để trả lời vấn đáp: xem `ON_TAP_TRUY_VAN_VAN_DAP.md`.

| Site | Máy | IP ZeroTier | Thể hiện | CSDL | Cổng | Đăng nhập web |
|---|---|---|---|---|---|---|
| KHO_A Kho Trung tâm | Mignon | 10.91.229.18 | `Mignon\KHO_A` | KhoA | 1440 | `kho_a` / `123` |
| KHO_B Kho Miền Bắc | Admin-PC | 10.91.229.252 | `Admin-PC\KHO_B` | KhoB | 1441 | `kho_b` / `123` |
| KHO_C Kho Miền Nam | GiaBinh | 10.91.229.121 | `GiaBinh\KHO_C` | KhoC | 1442 | `kho_c` / `123` |

Tài khoản SQL: `sa` / `123`. Người cầm chuột trình bày ngồi ở **máy Mignon (Kho A)**. Hai bạn giữ máy Admin-PC và GiaBinh ngồi cạnh máy mình để bật/tắt khi cần.

---

## 0. CHUẨN BỊ TRƯỚC 15 PHÚT

Làm theo đúng thứ tự, mỗi bước có cách kiểm tra.

| # | Làm gì | Ở máy | Kiểm tra đạt khi |
|---|---|---|---|
| 1 | Bật ZeroTier, cắm chung wifi/LAN | Cả 3 | Ở Mignon chạy `ping 10.91.229.252` và `ping 10.91.229.121` ra **dưới 50 ms**. Ping khoảng 2000 ms là mạng đi vòng qua relay, phải sửa mạng trước. |
| 2 | Bấm đúp `CHAY_BAT_MSDTC.bat` | Cả 3 | Cửa sổ báo MS DTC đã bật |
| 3 | Mở SSMS, chạy `SQL\13_DoiCheDo_MotMay_BaMay.sql` với dòng `@CheDo = 'BAMAY'` | Mignon | Bảng cuối ghi `THONG` cho `Mignon\KHO_B` và `Mignon\KHO_C` |
| 4 | Chạy `SQL\07b_ResetDeChupLaiAnh.sql` | Mignon | VT009: `KHO_A 800`, `KHO_B 150`, `KHO_C 420`, `SoPhieuDieuChuyenConLai 0` |
| 5 | Bấm đúp `UngDungWeb\CHAY_3_KHO_MOT_MAY.bat`, **không đóng 3 cửa sổ đen**. Chi tiết ở mục 0b bên dưới | Mignon | Trình duyệt tự mở 3 tab `localhost:3000`, mỗi tab một màn hình đăng nhập |
| 6 | Tab 1 đăng nhập `kho_a`, tab 2 `kho_b`, tab 3 `kho_c` (mật khẩu `123`). Nhìn thanh trạng thái đầu trang | Mignon | **3/3 máy online**. Ô "Máy chủ": tab 2 ghi `Admin-PC\KHO_B`, tab 3 ghi `GiaBinh\KHO_C` |
| 7 | Mở 3 tab SSMS: `Mignon\KHO_A`, `10.91.229.252,1441`, `10.91.229.121,1442` | Mignon | Cả 3 tab kết nối được |
| 8 | Ở tab Kho A chạy thử câu Màn 1 (bên dưới) | Mignon | Ra 3 tên máy khác nhau |

Phóng to chữ SSMS (Ctrl + lăn chuột) và trình duyệt (Ctrl +) để thầy nhìn rõ.

### 0b. Chạy một web trên máy Mignon, đăng nhập để chọn kho (cách khuyên dùng)

Hai máy Admin-PC và GiaBinh **không cần chạy web**. Hai bạn chỉ cần bật máy, bật **ZeroTier**, **SQL Server** và đã chạy `CHAY_BAT_MSDTC.bat`. Máy Mignon chạy **một** web ở `localhost:3000`; đăng nhập tài khoản kho nào thì web đọc ghi vào SQL Server của kho đó:

| Tài khoản / mật khẩu | Kho | Nối vào SQL Server của |
|---|---|---|
| `kho_a` / `123` | KHO_A | Mignon (ngay trên máy này) |
| `kho_b` / `123` | KHO_B | **Admin-PC** qua ZeroTier `10.91.229.252` |
| `kho_c` / `123` | KHO_C | **GiaBinh** qua ZeroTier `10.91.229.121` |

**Cách mở:** bấm đúp `UngDungWeb\CHAY_3_KHO_MOT_MAY.bat`. File này mở 1 cửa sổ đen (là web) rồi mở 3 tab trình duyệt. Mỗi tab giữ phiên riêng, nên 3 tab đăng nhập 3 kho khác nhau cùng lúc được. Muốn đổi kho trong một tab: bấm **"Đăng xuất / đổi kho"** ở góc phải trên.

**Trước khi bấm, đóng hết các cửa sổ web cũ** (`CHAY_KHO_A/B/C.bat`, cửa sổ đen cũ). Cổng 3000 đang bị chiếm thì web mới báo `EADDRINUSE`.

**Cách kiểm tra đã nối đúng máy thật:** nhìn ô **"Máy chủ"** ở đầu trang.
- Tab `kho_b` phải ghi `Admin-PC\KHO_B`, tab `kho_c` phải ghi `GiaBinh\KHO_C`.
- Nếu ghi `Mignon\KHO_B` hoặc `Mignon\KHO_C` là đang nối vào **instance tập dượt trên máy Mignon**: web được mở thiếu địa chỉ máy thật. Đóng cửa sổ đen, chạy lại `CHAY_3_KHO_MOT_MAY.bat`.
- Máy kia chưa bật hoặc rớt ZeroTier thì màn hình đăng nhập báo *"Đăng nhập đúng nhưng không nối được CSDL KHO_B"*: bật lại máy/ZeroTier rồi đăng nhập lại.

**Tự gõ lệnh** (nếu không dùng file .bat), mở CMD trong thư mục `UngDungWeb`. Viết `&&` liền sau giá trị, không có dấu cách:

```bat
set DIACHI_KHO_B=10.91.229.252&& set DIACHI_KHO_C=10.91.229.121&& node server.js
```

**Nếu thầy hỏi "sao web 3 kho đều chạy trên một máy?":**
> *Web chỉ là giao diện. Dữ liệu của kho B nằm thật trên máy Admin-PC, dữ liệu kho C nằm trên máy GiaBinh. Đăng nhập tài khoản kho nào thì web đọc ghi vào SQL Server của kho đó; thầy nhìn ô "Máy chủ" là thấy đang nối vào máy nào. Ở thực tế mỗi chi nhánh chạy web trên máy của mình (bấm `CHAY_KHO_B.bat` trên máy B), nhân viên đăng nhập bằng tài khoản của chi nhánh mình, code giống hệt.*

Muốn chứng minh tận nơi, nhờ bạn giữ máy Admin-PC mở SSMS trên chính máy đó và chạy `SELECT * FROM KhoB.dbo.PhieuDieuChuyen` sau Màn 5.

**Cách thay thế:** mỗi máy tự chạy web của mình (`CHAY_KHO_B.bat` trên Admin-PC, `CHAY_KHO_C.bat` trên GiaBinh). Máy đó phải cài Node.js và chạy `npm install` trong `UngDungWeb` trước. Nhiều bước hơn nên dễ hỏng hơn.

---

## MỞ ĐẦU (30 giây)

🗣 **Nói:**
> *Thưa thầy, nhóm em làm đề tài quản lý kho vật tư cho công ty có ba chi nhánh: Kho Trung tâm, Kho Miền Bắc và Kho Miền Nam. Mỗi kho là một SQL Server riêng, chạy trên ba máy tính thật của ba bạn, nối với nhau qua mạng riêng ảo ZeroTier. Tồn kho và chứng từ được phân mảnh ngang theo mã kho. Danh mục vật tư được nhân bản từ Kho Trung tâm xuống hai kho con. Nghiệp vụ điều chuyển hàng giữa hai kho chạy bằng giao tác phân tán hai pha qua MS DTC. Em xin demo lần lượt.*

---

## MÀN 1 — Chứng minh có 3 máy thật (1 phút)

🖱 **Bấm:** SSMS, tab Kho A, dán câu sau rồi bấm F5.

```sql
USE KhoA;
SELECT 'KHO_A' AS Site, CAST(SERVERPROPERTY('MachineName') AS NVARCHAR(40)) COLLATE DATABASE_DEFAULT AS MayTinhThat
UNION ALL
SELECT 'KHO_B', May COLLATE DATABASE_DEFAULT
  FROM OPENQUERY([Mignon\KHO_B], 'SELECT CAST(SERVERPROPERTY(''MachineName'') AS NVARCHAR(40)) May')
UNION ALL
SELECT 'KHO_C', May COLLATE DATABASE_DEFAULT
  FROM OPENQUERY([Mignon\KHO_C], 'SELECT CAST(SERVERPROPERTY(''MachineName'') AS NVARCHAR(40)) May');

SELECT name AS TenLinkedServer, data_source AS DiaChiThat FROM sys.servers WHERE is_linked = 1;
```

👀 **Thầy thấy:**
- Bảng 1: `KHO_A Mignon`, `KHO_B Admin-PC`, `KHO_C GiaBinh`.
- Bảng 2: `Mignon\KHO_B → 10.91.229.252,1441`, `Mignon\KHO_C → 10.91.229.121,1442`.

🗣 **Nói:**
> *Câu đầu dùng `OPENQUERY` để gửi lệnh `SERVERPROPERTY('MachineName')` sang chạy ngay tại máy kia, nên mỗi dòng trả về tên máy thật của nơi đó: ba tên khác nhau, tức là ba máy vật lý.*
>
> *Câu thứ hai cho thấy tên Linked Server vẫn là `Mignon\KHO_B`, nhưng địa chỉ thật trỏ vào IP máy Admin-PC. Toàn bộ code chỉ gọi theo tên, không biết dữ liệu nằm ở máy nào. Đó là **trong suốt vị trí**. Lúc tập một mình, nhóm em chỉ đổi địa chỉ về `localhost`, không sửa dòng code nào.*

🔍 **Nếu thầy hỏi "sao không viết thẳng `SERVERPROPERTY` mà phải dùng `OPENQUERY`":**
> *Viết thẳng thì hàm chạy ở máy đang gõ lệnh, cả ba dòng đều ra Mignon. `OPENQUERY` gửi nguyên chuỗi lệnh sang máy đích chạy, chỉ trả kết quả về.*

---

## MÀN 2 — Web trạm và thanh trạng thái 3 máy (1 phút)

🖱 **Bấm:** chuyển sang trình duyệt, tab đã đăng nhập `kho_a`. Chỉ chuột vào thanh trạng thái đầu trang. Rê chuột lên một chip để hiện tooltip. Sau đó bấm lần lượt tab `kho_b` và `kho_c`, chỉ vào ô **"Máy chủ"**: `Admin-PC\KHO_B`, `GiaBinh\KHO_C`.

👀 **Thầy thấy:** "3/3 máy online", ba chip xanh `KHO_A (trạm này)`, `KHO_B`, `KHO_C`, mỗi chip có số mili giây và IP.

🗣 **Nói:**
> *Đây là phần mềm trạm của Kho Trung tâm, viết bằng Node.js, nối vào SQL Server tại chỗ. Thanh này cứ 10 giây tự kiểm tra kết nối tới hai kho kia bằng thủ tục hệ thống `sp_testlinkedserver`. Quá 8 giây không trả lời thì chip chuyển đỏ OFFLINE. Số mili giây là thời gian mạng đi qua ZeroTier.*

🔍 **Bên dưới chạy gì:** trình duyệt gọi `GET /api/ketnoi`. `server.js` chạy:

```sql
SELECT name, data_source FROM sys.servers WHERE is_linked = 1;   -- lấy danh sách 2 Linked Server
EXEC sys.sp_testlinkedserver N'Mignon\KHO_B';                     -- thử từng cái, chạy song song
EXEC sys.sp_testlinkedserver N'Mignon\KHO_C';
```

---

## MÀN 3 — Tổng quan: mảnh dữ liệu của riêng kho A (1 phút)

🖱 **Bấm:** tab **Tổng quan**.

👀 **Thầy thấy:** bảng tồn kho chỉ có dòng `KHO_A` (10 mặt hàng), kèm khung cảnh báo hàng dưới mức tối thiểu. Ở số liệu chuẩn, kho A không thiếu mặt hàng nào nên khung này trống.

🗣 **Nói:**
> *Tab này chỉ đọc **mảnh của kho A**. Bảng `TonKho` được phân mảnh ngang theo `MaKho`: máy A chỉ giữ dòng `KHO_A`, có ràng buộc `CHECK (MaKho = 'KHO_A')` nên không ai ghi nhầm dòng của kho khác vào được. Tên vật tư lấy từ bảng `VatTu` có bản sao ngay tại máy này, nên phép JOIN không phải đi qua mạng.*

🔍 **Bên dưới chạy gì:** `GET /api/tonkho`, chạy hoàn toàn tại chỗ:

```sql
SELECT t.MaVT, v.TenVT, v.DonViTinh, t.SoLuong, v.MucTonToiThieu
FROM dbo.TonKho t JOIN dbo.VatTu v ON v.MaVT = t.MaVT;   -- TonKho: mảnh A · VatTu: bản sao tại chỗ
EXEC dbo.sp_CanhBaoTonToiThieu;                          -- khung cảnh báo
```

---

## MÀN 4 — Tồn kho toàn hệ thống: truy vấn phân tán (1–2 phút)

🖱 **Bấm:** tab **Tồn kho toàn hệ thống**. Chờ bảng tải xong (vài giây).

👀 **Thầy thấy:** một bảng duy nhất gồm 24 dòng của cả 3 kho (10 + 7 + 7). Dòng của kho A được tô màu riêng.

🗣 **Nói:**
> *Bảng này gộp tồn kho từ ba máy. Kho A đọc thẳng bảng tại chỗ, kho B và C đọc qua Linked Server bằng tên bốn phần, rồi nối lại bằng `UNION ALL`. Đây là phép **tái thiết** của phân mảnh ngang: TonKho = TonKho_A ∪ TonKho_B ∪ TonKho_C. Người dùng chỉ thấy một bảng, không cần biết dữ liệu ở máy nào. Đó là **trong suốt phân mảnh**.*

🔍 **Bên dưới chạy gì:** `GET /api/tonkho-toanhethong` gọi `EXEC dbo.sp_TonKhoToanHeThong_Site`. Thủ tục đọc danh sách kho trong bảng `Kho` rồi tự ghép thành câu sau và chạy bằng `sp_executesql`:

```sql
SELECT N'Kho Trung tâm' COLLATE DATABASE_DEFAULT AS TenKho, MaKho COLLATE DATABASE_DEFAULT AS MaKho, MaVT COLLATE DATABASE_DEFAULT AS MaVT, SoLuong
  FROM dbo.TonKho                                    -- kho A: đọc tại chỗ
UNION ALL
SELECT N'Kho Miền Bắc' ..., MaKho COLLATE DATABASE_DEFAULT, MaVT COLLATE DATABASE_DEFAULT, SoLuong
  FROM [Mignon\KHO_B].[KhoB].dbo.TonKho              -- kho B: qua Linked Server
UNION ALL
SELECT N'Kho Miền Nam' ..., MaKho COLLATE DATABASE_DEFAULT, MaVT COLLATE DATABASE_DEFAULT, SoLuong
  FROM [Mignon\KHO_C].[KhoC].dbo.TonKho              -- kho C: qua Linked Server
-- bọc ngoài: JOIN dbo.VatTu (bản sao tại chỗ) để lấy tên vật tư
```

🔍 **Nếu thầy hỏi "`COLLATE DATABASE_DEFAULT` để làm gì":**
> *Ba máy cài SQL Server với bảng mã so sánh chuỗi khác nhau, `Vietnamese_CI_AS` và `SQL_Latin1_General_CP1_CI_AS`. Gộp chuỗi từ hai collation khác nhau thì SQL Server báo lỗi 457. `COLLATE DATABASE_DEFAULT` ép tất cả về collation của CSDL đang chạy. Lỗi này chỉ xuất hiện khi lên ba máy thật, chạy một máy không gặp.*

---

## MÀN 5 — Điều chuyển thành công: giao tác phân tán 2PC (2–3 phút) ⭐

🖱 **Bấm:** tab **Điều chuyển**. Chọn **Kho đích: KHO_B**, **Vật tư: VT009 (Bóng đèn LED 9W)**, **Số lượng: 50**. Bấm nút xanh **Điều chuyển**.

🗣 **Nói trong lúc chờ:**
> *Kho Miền Bắc đang còn 150 bóng đèn, dưới mức tối thiểu 200. Kho Trung tâm điều chuyển sang 50. Nghiệp vụ này phải trừ hàng ở máy A và cộng hàng ở máy B. Hai việc nằm trên hai SQL Server khác nhau nhưng phải thành công cùng nhau hoặc không ai thành công. Nhóm em dùng **giao tác phân tán** do MS DTC điều phối theo giao thức **hai pha**.*

👀 **Thầy thấy:**
- Khung xanh "thành công", mã phiếu **DCA001**.
- Bảng TRƯỚC: `KHO_A 800 · KHO_B 150 · KHO_C 420`.
- Bảng SAU: `KHO_A 750 · KHO_B 200 · KHO_C 420`.

🗣 **Nói:**
> *Kho A từ 800 xuống 750, kho B từ 150 lên 200. Tổng toàn hệ thống không đổi. Phiếu DCA001 được ghi ở **cả hai máy**.*

🔍 **Bên dưới chạy gì:** `POST /api/dieuchuyen` gọi:

```sql
EXEC dbo.sp_DieuChuyenVatTu @MaKhoDich = 'KHO_B', @MaVT = 'VT009', @SoLuong = 50,
     @NguoiLap = N'...', @GayLoiThuNghiem = 0, @MaDC = @ma OUTPUT;
```

Bên trong thủ tục (nói khi thầy hỏi, chỉ theo từng dòng):

```sql
SET XACT_ABORT ON;                                    -- lỗi gì cũng hủy toàn bộ giao tác
BEGIN DISTRIBUTED TRANSACTION;                        -- đăng ký giao tác với MS DTC
  SELECT SoLuong FROM TonKho WITH (UPDLOCK, HOLDLOCK)  -- B1: khóa dòng VT009 ở A, kiểm tra đủ hàng
   WHERE MaKho = 'KHO_A' AND MaVT = 'VT009';
  -- B2: sinh mã phiếu DCA001
  UPDATE TonKho SET SoLuong = SoLuong - 50 ...;        -- B3: trừ kho A (máy Mignon)
  INSERT PhieuDieuChuyen ... 'CHO_DUYET';              -- B4: ghi phiếu ở A
  UPDATE [Mignon\KHO_B].KhoB.dbo.TonKho
     SET SoLuong = SoLuong + 50 ...;                   -- B5: cộng kho B (máy Admin-PC, qua mạng)
  INSERT [Mignon\KHO_B].KhoB.dbo.PhieuDieuChuyen ...;  -- B6: ghi phiếu ở B
  UPDATE PhieuDieuChuyen SET TrangThai = 'HOAN_TAT';   -- B7: chốt phiếu ở A
COMMIT TRANSACTION;                                   -- MS DTC chạy 2 pha trên cả hai máy
```

🗣 **Giải thích 2 pha (30 giây):**
> *Lúc COMMIT, MS DTC chạy pha 1 **Prepare**: hỏi máy A và máy B đã ghi nhật ký xong, sẵn sàng commit chưa. Cả hai trả lời sẵn sàng thì sang pha 2 **Commit**: ra lệnh cả hai cùng commit. Chỉ cần một máy trả lời không hoặc mất kết nối thì cả hai cùng rollback.*

### Chứng minh tận nơi trên máy B (rất nên làm)

🖱 **Bấm:** SSMS, tab **Kho B** (`10.91.229.252,1441`), chạy:

```sql
USE KhoB;
SELECT MaKho, MaVT, SoLuong FROM dbo.TonKho WHERE MaVT = 'VT009';
SELECT MaDC, MaKhoNguon, MaKhoDich, MaVT, SoLuong, TrangThai FROM dbo.PhieuDieuChuyen;
```

👀 **Thầy thấy:** ngay trên máy Admin-PC, VT009 = 200 và có phiếu `DCA001 KHO_A → KHO_B 50 HOAN_TAT`.

🗣 **Nói:**
> *Em đang nối thẳng vào SQL Server của máy Admin-PC, không qua máy A. Dữ liệu đã thật sự được ghi trên máy B.*

---

## MÀN 6 — Không đủ hàng: bị chặn trước khi ghi (1 phút)

🖱 **Bấm:** tab Điều chuyển, đổi số lượng thành **999999**, bấm **Điều chuyển**.

👀 **Thầy thấy:** khung đỏ "Điều chuyển bị từ chối", thông báo không đủ tồn. Bảng TRƯỚC và SAU giống nhau.

🗣 **Nói:**
> *Bước đầu tiên của thủ tục đọc tồn kho kèm khóa `UPDLOCK, HOLDLOCK`, rồi so với số lượng cần chuyển. Không đủ thì báo lỗi ngay, chưa ghi gì vào máy nào. Khóa này còn chống trường hợp hai người cùng chuyển một mặt hàng một lúc: người sau phải chờ người trước xong mới đọc được số tồn mới.*

🔍 **Bên dưới chạy gì:** vẫn `sp_DieuChuyenVatTu`, dừng ở bước B1:

```sql
IF @TonHienTai < @SoLuong
    RAISERROR(N'KHÔNG ĐỦ HÀNG ...', 16, 1);   -- nhảy vào CATCH -> ROLLBACK -> THROW lên web
```

---

## MÀN 7 — LỖI GIỮA CHỪNG: MS DTC quay lui cả hai máy (2–3 phút) ⭐⭐

> Đây là yêu cầu chính của đề tài. Thiếu thời gian thì vẫn phải làm màn này.

🖱 **Bấm:** đổi số lượng về **50**, bấm nút đỏ **Mô phỏng lỗi giữa chừng**.

🗣 **Nói trước khi bấm:**
> *Nút đỏ này bật tham số `@GayLoiThuNghiem = 1`. Thủ tục sẽ chạy tới khi **đã trừ 50 ở kho A và đã ghi phiếu**, nhưng **chưa cộng cho kho B**, rồi cố tình báo lỗi, giống như mất mạng giữa chừng. Nếu không có giao tác hai pha, 50 bóng đèn sẽ biến mất khỏi hệ thống.*

👀 **Thầy thấy:** khung xanh nhạt "Giao tác đã hỏng giữa chừng — đúng như mong đợi". Bảng TRƯỚC và SAU **giống hệt nhau**: `750 · 200 · 420`.

🗣 **Nói:**
> *Hai bảng trước và sau giống hệt nhau. Kho A đã bị trừ 50 bên trong giao tác, nhưng khi lỗi xảy ra, khối `CATCH` gọi `ROLLBACK` và MS DTC quay lui **cả hai máy**. Không có đơn vị hàng nào bị mất, không có phiếu treo. Giao tác hỏng giữa chừng mà dữ liệu vẫn nhất quán.*

🔍 **Bên dưới chạy gì:**

```sql
EXEC dbo.sp_DieuChuyenVatTu @MaKhoDich = 'KHO_B', @MaVT = 'VT009', @SoLuong = 50,
     @GayLoiThuNghiem = 1, @MaDC = @ma OUTPUT;
-- bên trong, ngay sau B4 (đã trừ A, đã ghi phiếu):
IF @GayLoiThuNghiem = 1
    RAISERROR(N'>>> LỖI MÔ PHỎNG: mất kết nối tới kho đích giữa chừng <<<', 16, 1);
-- CATCH:
IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;   -- MS DTC rollback ở cả hai máy
THROW;                                       -- ném lỗi lên web
```

🖱 **Chứng minh thêm (nếu có thời gian):** tab SSMS Kho A chạy:

```sql
SELECT MaDC, TrangThai FROM KhoA.dbo.PhieuDieuChuyen;   -- chỉ có DCA001, không có phiếu thứ hai
```

---

## MÀN 8 — Phân quyền (1 phút)

🖱 **Bấm:** SSMS tab Kho A, chạy **từng khối**:

```sql
USE KhoA;
EXECUTE AS USER = 'nv_kho';                                         -- đóng vai nhân viên kho
SELECT USER_NAME() AS DangLa, COUNT(*) AS SoDong FROM dbo.TonKho;   -- đọc: được
UPDATE dbo.TonKho SET SoLuong = 0 WHERE MaVT = 'VT001';             -- ghi thẳng: lỗi 229
REVERT;                                                             -- trở lại sa, LUÔN chạy dòng này
```

👀 **Thầy thấy:** SELECT ra `nv_kho 10`. UPDATE báo **Msg 229 The UPDATE permission was denied**.

🗣 **Nói:**
> *Web là phần mềm trạm, nối CSDL bằng một tài khoản dịch vụ, nên phân quyền nhóm em đặt ở **tầng cơ sở dữ liệu**: bốn vai trò `NhanVienKho`, `TruongKho`, `BanGiamDoc`, `QuanTriDanhMuc`, cùng sáu trigger. Nhân viên kho được xem tồn kho, nhưng không được sửa thẳng bảng. Muốn thay đổi tồn kho phải gọi thủ tục nhập/xuất, vì trong thủ tục mới có giao tác, khóa và kiểm tra.*

---

## MÀN 9 — Nhân bản danh mục (2 phút, làm nếu thầy hỏi)

🖱 **Bấm:** SSMS tab Kho A:

```sql
USE KhoA;
UPDATE dbo.VatTu SET DonGia = DonGia + 1000 WHERE MaVT = 'VT001';   -- sửa ở trung tâm
SELECT 'A' Site, DonGia FROM dbo.VatTu WHERE MaVT = 'VT001'
UNION ALL SELECT 'B', DonGia FROM [Mignon\KHO_B].KhoB.dbo.VatTu WHERE MaVT = 'VT001'
UNION ALL SELECT 'C', DonGia FROM [Mignon\KHO_C].KhoC.dbo.VatTu WHERE MaVT = 'VT001';
```

Chạy ngay thì A đã tăng, B và C chưa. **Chờ 15–20 giây**, chạy lại câu SELECT: cả ba bằng nhau.

🗣 **Nói:**
> *Danh mục vật tư được đọc ở mọi kho nhưng ít khi sửa, nên nhóm em **nhân bản** thay vì phân mảnh. Kho A là Publisher, dùng **Transactional Replication** kiểu push, một chiều xuống B và C. Log Reader Agent đọc nhật ký giao tác ở A, Distribution Agent đẩy thay đổi xuống, trễ khoảng 15–20 giây.*

🖱 **Tiếp:** tab **Kho B**, thử sửa thẳng bản sao:

```sql
USE KhoB;
UPDATE dbo.VatTu SET DonGia = 1 WHERE MaVT = 'VT001';
```

👀 **Thầy thấy:** lỗi 50000 "BẢNG NHÂN BẢN CHỈ ĐỌC…".

🗣 **Nói:**
> *Ở kho con, trigger `trg_VatTu_ChiSuaTaiTrungTam` chặn sửa trực tiếp, để danh mục chỉ có một nguồn là Kho Trung tâm. Trigger khai báo `NOT FOR REPLICATION` nên không chặn chính tiến trình nhân bản.*

🖱 **Dọn lại giá:** tab Kho A: `UPDATE dbo.VatTu SET DonGia = DonGia - 1000 WHERE MaVT = 'VT001';`

---

## MÀN 10 — Một máy rớt mạng (tùy chọn, làm cuối cùng)

🖱 **Bấm:** nhờ bạn GiaBinh **tắt ZeroTier**. Chờ khoảng 10 giây.

👀 **Thầy thấy:** chip KHO_C chuyển đỏ OFFLINE, thanh còn "2/3 máy online".

🗣 **Nói:**
> *Máy kho C mất kết nối. Kho A vẫn nhập, xuất và điều chuyển sang kho B bình thường, vì các nghiệp vụ đó không cần đến máy C. Chỉ những truy vấn có đụng tới kho C mới báo lỗi. Đây là ưu điểm về tính sẵn sàng của hệ phân tán.*

Nhớ bảo bạn **bật lại ZeroTier** ngay sau đó.

---

## KẾT THÚC (20 giây)

🗣 **Nói:**
> *Tóm lại, hệ thống chạy trên ba máy thật. Tồn kho và chứng từ phân mảnh ngang theo kho, chi tiết chứng từ phân mảnh dẫn xuất theo phiếu, danh mục được nhân bản. Truy vấn toàn hệ thống trong suốt với người dùng. Điều chuyển dùng giao tác phân tán hai pha, hỏng giữa chừng vẫn quay lui an toàn. Em cảm ơn thầy, thầy có câu hỏi gì nhóm em xin trả lời.*

---

## KHI CÓ SỰ CỐ

| Thấy gì | Làm gì | Nói với thầy |
|---|---|---|
| Chip đỏ `Quá 8 giây không phản hồi` | Máy đó tắt, ngủ hoặc rớt ZeroTier. Bảo bạn mở lại, chờ 10 giây. | "Máy kho C vừa mất mạng, thanh trạng thái đã phát hiện." |
| Web báo `Server web trạm đã tắt` | Lỡ đóng cửa sổ đen. Chạy lại `CHAY_3_KHO_MOT_MAY.bat` rồi **đăng nhập lại** từng tab (phiên mất khi tắt web). | |
| Tab `kho_b`/`kho_c` ghi Máy chủ `Mignon\KHO_B`/`Mignon\KHO_C` | Đang nối vào instance tập dượt. Đóng cửa sổ đen, chạy lại `CHAY_3_KHO_MOT_MAY.bat`. | |
| Tab toàn hệ thống quay lâu | Ping tới một máy quá cao. Chờ, hoặc kiểm tra ZeroTier. | |
| Điều chuyển báo `Timeout ... 60000ms` | Mạng chậm. Giao tác đã tự rollback, dữ liệu không lệch. | "Quá thời gian chờ nên giao tác tự hủy, dữ liệu hai bên vẫn khớp." |
| Lỗi MS DTC, `No transaction is active`, 7391, 8501 | Chạy lại `CHAY_BAT_MSDTC.bat` trên cả hai máy liên quan. | |
| Lỗi 457 khi tự gõ `UNION ALL` | Thêm `COLLATE DATABASE_DEFAULT` sau mỗi cột chữ. | "Ba máy khác collation, em ép về cùng một collation." |
| Số liệu không phải 800/150/420 | Chạy `SQL\07b_ResetDeChupLaiAnh.sql` (xóa luôn mọi phiếu DCA, DCB, DCC). | |
| Mạng chết hẳn | Chạy script 13 với `'MOTMAY'`, demo trên ba thể hiện của máy Mignon. | Nói thật là mạng có sự cố. |

**Sau buổi demo:** chạy `SQL\07b_ResetDeChupLaiAnh.sql` để số liệu về mốc chuẩn.

---

# PHỤ LỤC — TẬP DEMO MỘT MÌNH TRÊN 1 MÁY

Dùng khi hai bạn chưa bật máy. Máy Mignon đã cài sẵn đủ 3 thể hiện `KHO_A`, `KHO_B`, `KHO_C`. Ở chế độ một máy, hai Linked Server trỏ về `localhost,1441` và `localhost,1442` thay vì IP máy bạn. **Code, thủ tục, web giữ nguyên**: chỉ đổi địa chỉ Linked Server, đúng tinh thần trong suốt vị trí.

## Bước vào chế độ 1 máy (5 phút)

1. Kiểm tra 3 dịch vụ SQL đang chạy: mở PowerShell gõ `Get-Service 'MSSQL$KHO_*'`, cả 3 dòng phải `Running`.
2. Mở SSMS, nối `Mignon\KHO_A`. Mở file `SQL\13_DoiCheDo_MotMay_BaMay.sql`, kiểm tra dòng 30 là `@CheDo VARCHAR(10) = 'MOTMAY'`, bấm F5. Bảng cuối phải ghi `THONG` cho cả hai Linked Server.
3. Mở `SQL\07b_ResetDeChupLaiAnh.sql`, bấm F5. Phải thấy VT009 `KHO_A 800`, `KHO_B 150`.
4. Bấm đúp `UngDungWeb\CHAY_KHO_A.bat`, mở `http://localhost:3001`, đăng nhập `kho_a` / `123`. Thanh trạng thái phải **3/3 online**, dưới chip ghi `localhost,1441` và `localhost,1442`.
5. Trong SSMS mở thêm 2 tab: nối `localhost,1441` (đóng vai máy Admin-PC) và `localhost,1442` (đóng vai máy GiaBinh).

Sau đó tập lần lượt Màn 1 → Màn 10 như phần trên. Không cần ping, không cần ZeroTier.

## Khác gì so với hôm demo 3 máy

| Màn | Tập 1 máy thấy gì | Hôm demo 3 máy thấy gì |
|---|---|---|
| Chuẩn bị | Không cần ping, ZeroTier, bạn bè | Phải ping dưới 50 ms, cả 3 máy bật DTC |
| 1 — Ba máy thật | Cả 3 dòng đều ra **Mignon**; `data_source` là `localhost,144x` | 3 tên khác nhau: Mignon / Admin-PC / GiaBinh; `data_source` là `10.91.229.x` |
| 2 — Thanh trạng thái | Chip ghi `localhost`, vài ms | Chip ghi IP `10.91.229.x`, vài chục ms |
| 3, 4 — Tồn kho | Giống hệt, chạy nhanh hơn | Giống, chậm hơn vài giây do đi qua mạng |
| 4 — Lỗi 457 | **Không gặp**, vì 3 thể hiện cùng collation | Có thể gặp nếu tự gõ `UNION ALL` quên `COLLATE` |
| 5, 6, 7 — Điều chuyển | Giống hệt: DCA001, 800→750, 150→200, nút đỏ rollback | Giống, chậm hơn 1–2 giây |
| 5 — Chứng minh ở máy B | Dùng tab `localhost,1441` | Dùng tab `10.91.229.252,1441` |
| 8 — Phân quyền | Giống hệt | Giống hệt |
| 9 — Nhân bản | **Phần sửa giá rồi chờ đồng bộ KHÔNG chạy**: bản sao đăng ký cho 2 máy thật, nên `localhost,1441` không nhận. Phần trigger chặn sửa ở kho B vẫn chạy (tab `localhost,1441`). | Chạy đủ, trễ 15–20 giây |
| 10 — Rớt mạng | Giả lập: PowerShell **chạy bằng Administrator** gõ `Stop-Service 'MSSQL$KHO_C'`, chờ 10 giây chip đỏ. Bật lại: `Start-Service 'MSSQL$KHO_C'` | Bạn GiaBinh tắt ZeroTier |

Số liệu ngoài VT009 ở hai thể hiện tập (`localhost,1441/1442`) có thể khác máy thật, ví dụ VT001. Khi tập chỉ dùng VT009 là chuẩn.

## Tập xong, trả về chế độ 3 máy (bắt buộc trước hôm demo)

1. Mở `SQL\13_DoiCheDo_MotMay_BaMay.sql`, sửa dòng 30 thành `'BAMAY'`, F5. Lúc hai máy bạn đang tắt, bảng cuối báo **không thông** là bình thường.
2. Sửa dòng 30 lại thành `'MOTMAY'` rồi lưu file, để file trên GitHub giữ nguyên như cũ. Không chạy lại.
3. Chạy `SQL\07b_ResetDeChupLaiAnh.sql` hôm demo, sau khi hai máy bạn đã bật (mục 0, bước 4).

Kiểm tra đang ở chế độ nào: `SELECT name, data_source FROM sys.servers WHERE is_linked = 1;` Ra `localhost` là 1 máy, ra `10.91.229.x` là 3 máy.
