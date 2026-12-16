# HỌC ĐỌC LUỒNG VÀ TRẢ LỜI LỆNH SQL KHI DEMO

> Dùng để học trước buổi vấn đáp. Mỗi chức năng trên web được lần từ nút bấm tới
> câu lệnh SQL chạy trên máy nào, kèm câu thầy hay hỏi và lệnh gõ tại chỗ để chứng minh.
> Đọc theo thứ tự: phần 1 → 2 → 3, phần 4 dùng để tra nhanh khi bị hỏi.

---

# 1. BỨC TRANH MỘT TRANG — PHẢI NHỚ THUỘC

| Site | Máy vật lý | IP ZeroTier | Instance thật | Database | Cổng | Đăng nhập web |
|---|---|---|---|---|---|---|
| KHO_A — Kho Trung tâm | Mignon | 10.91.229.18 | `Mignon\KHO_A` | `KhoA` | 1440 | `kho_a` / `123` |
| KHO_B — Kho Miền Bắc | Admin-PC | 10.91.229.252 | `Admin-PC\KHO_B` | `KhoB` | 1441 | `kho_b` / `123` |
| KHO_C — Kho Miền Nam | GiaBinh | 10.91.229.121 | `GiaBinh\KHO_C` | `KhoC` | 1442 | `kho_c` / `123` |

**Hai khái niệm hay bị hỏi vặn nhất:**

1. **Tên gọi khác địa chỉ thật.** Trong mọi câu SQL, máy B được gọi là `[Mignon\KHO_B]`, máy C là `[Mignon\KHO_C]`. Đó là **tên Linked Server**, không phải tên máy. Bên trong, Linked Server trỏ tới IP thật `10.91.229.252,1441`. Vì vậy chạy 1 máy hay 3 máy không phải sửa dòng lệnh nào — đó là **trong suốt vị trí**.

   ```sql
   SELECT name AS TenGoi, data_source AS DiaChiThat FROM sys.servers WHERE is_linked = 1;
   ```

2. **Site nào biết mình là kho nào?** Hàm `dbo.fn_MaKhoHienTai()` lấy chữ cái cuối của tên database: `KhoB` → `KHO_B`. Nhờ vậy **cùng một thủ tục** cài y hệt lên cả ba máy mà mỗi máy tự biết mình là ai.

   ```sql
   SELECT dbo.fn_MaKhoHienTai() AS KhoNay, DB_NAME() AS CSDL, @@SERVERNAME AS MayChu;
   ```

**Dữ liệu được chia thế nào:**

| Loại | Bảng | Ở đâu | Kỹ thuật |
|---|---|---|---|
| Danh mục | `VatTu`, `NhaCungCap`, `Kho` | Gốc ở A, bản sao ở B và C | **Nhân bản** (Transactional Replication) |
| Tồn kho, chứng từ | `TonKho`, `PhieuNhap`, `PhieuXuat` | Mỗi kho giữ dòng của mình | **Phân mảnh ngang nguyên thủy** theo `MaKho` |
| Chi tiết chứng từ | `ChiTietNhap`, `ChiTietXuat` | Đi theo phiếu cha | **Phân mảnh ngang dẫn xuất** (nửa nối theo MaPN/MaPX) |
| Phiếu điều chuyển | `PhieuDieuChuyen` | Ghi ở cả kho nguồn và kho đích | Ghi hai nơi trong **một giao tác phân tán** |

---

# 2. CÁCH ĐỌC MỘT LUỒNG — CÔNG THỨC CHUNG

Mọi nút trên web đi qua đúng 5 chặng. Thầy hỏi "bấm nút này thì chạy lệnh gì" thì đọc theo đúng thứ tự này:

```
 (1) TRÌNH DUYỆT          giaodien/app.js       bấm nút -> goi('/api/...')
          │ HTTP (JSON)
 (2) MÁY CHỦ ỨNG DỤNG     server.js             app.get/app.post('/api/...')
          │                                     -> pool.request().execute('dbo.sp_...')
          │ TDS, cổng 144x (máy của chính trạm này)
 (3) SQL SERVER TẠI CHỖ   thủ tục trong KhoX    đọc/ghi bảng cục bộ
          │ nếu cần dữ liệu kho khác
 (4) LINKED SERVER        [Mignon\KHO_B]...     tên gọi -> IP ZeroTier
          │ qua mạng ảo
 (5) SQL SERVER MÁY KIA   KhoB.dbo.TonKho       trả kết quả / tham gia 2PC
```

Quy tắc quan trọng của code: **web không bao giờ ghi thẳng vào bảng**, mọi thao tác ghi đều gọi thủ tục (`sp_NhapKho`, `sp_XuatKho`, `sp_DieuChuyenVatTu`). Lý do: giao tác, khóa và kiểm tra tồn nằm trong thủ tục; vai trò `NhanVienKho` cũng bị `DENY INSERT/UPDATE/DELETE` trên bảng, chỉ được `EXECUTE` thủ tục.

**Bảng tra: màn hình → API → SQL → kỹ thuật**

| Màn hình web | API (server.js) | Lệnh SQL chạy | Chạy ở máy nào | Kỹ thuật chứng minh |
|---|---|---|---|---|
| Thanh "x/3 máy online" | `GET /api/ketnoi` | `sys.sp_testlinkedserver` cho từng Linked Server | Tại chỗ → thử nối 2 máy kia | Linked Server, mạng ZeroTier |
| Đầu trang (tên kho, máy chủ, giao thức) | `GET /api/site` | `EXEC dbo.sp_ThongTinSite` | Tại chỗ | `net_transport = TCP` |
| Tổng quan | `GET /api/tonkho` | `SELECT ... FROM dbo.TonKho JOIN dbo.VatTu` | **Chỉ tại chỗ** | Phân mảnh (chỉ thấy kho mình) + nhân bản (JOIN danh mục tại chỗ) |
| Tồn kho toàn hệ thống | `GET /api/tonkho-toanhethong` | `EXEC dbo.sp_TonKhoToanHeThong_Site` | Tại chỗ + 2 máy kia | **Truy vấn phân tán**, trong suốt phân mảnh |
| Nhập kho | `POST /api/nhapkho` | `EXEC dbo.sp_NhapKho` | Tại chỗ | Giao tác cục bộ, tham số bảng (TVP), MERGE |
| Xuất kho | `POST /api/xuatkho` | `EXEC dbo.sp_XuatKho` | Tại chỗ | Giao tác cục bộ + khóa `UPDLOCK, HOLDLOCK` |
| Điều chuyển (nút xanh) | `POST /api/dieuchuyen` | `EXEC dbo.sp_DieuChuyenVatTu` | Tại chỗ + máy kho đích | **Giao tác phân tán 2PC** qua MS DTC |
| Điều chuyển (nút đỏ) | như trên, `gayLoi=true` | `... @GayLoiThuNghiem = 1` | như trên | **Rollback 2PC** khi hỏng giữa chừng |
| Bảng trước/sau điều chuyển | `GET /api/anhchup/:maVT` | `sp_TonKhoToanHeThong_Site @MaVT` | Tại chỗ + 2 máy kia | Chứng minh tổng hàng không đổi |
| Danh mục | `GET /api/vattu`, `/api/nhacungcap` | `SELECT` bảng danh mục **cục bộ** | Tại chỗ | Đọc bản sao nhân bản, không qua mạng |
| Lịch sử | `GET /api/lichsu` | `EXEC dbo.sp_LichSuChungTu` | Tại chỗ | Chứng từ thuộc mảnh của kho này |

---

# 3. LUỒNG CHI TIẾT TỪNG CHỨC NĂNG

## 3.1. Tồn kho toàn hệ thống — truy vấn phân tán

**Đường đi:** tab *Tồn kho toàn hệ thống* → `app.js: taiToanHeThong()` → `GET /api/tonkho-toanhethong` → `EXEC dbo.sp_TonKhoToanHeThong_Site` (file `12`).

**Thủ tục làm gì, từng bước:**

1. Mở con trỏ trên bảng **`Kho` cục bộ** — bảng này được nhân bản, nên máy nào cũng biết danh sách 3 kho và cột `ServerName` (tên Linked Server của từng kho).
2. Với mỗi kho, ghép một câu `SELECT`:
   - kho của chính mình → `FROM dbo.TonKho` (đọc thẳng, không qua mạng);
   - kho khác → `FROM [Mignon\KHO_B].[KhoB].dbo.TonKho` (tên 4 phần, qua Linked Server).
3. Nối các câu bằng `UNION ALL` → đây chính là **phép hợp các mảnh** để dựng lại bảng toàn cục.
4. Mỗi cột chữ có `COLLATE DATABASE_DEFAULT` — vì 3 máy cài SQL Server với **collation khác nhau** (`Vietnamese_CI_AS` và `SQL_Latin1_General_CP1_CI_AS`), không ép thì `UNION ALL` báo **lỗi 457**.
5. Bọc ngoài, `JOIN dbo.VatTu` **cục bộ** để lấy tên vật tư — danh mục có bản sao tại chỗ nên phép nối không tốn thêm vòng mạng nào.
6. Chạy bằng `EXEC sp_executesql @SQL` (SQL động, vì tên máy chủ đọc từ bảng chứ không viết cứng).

**Gõ tay tương đương (ở KHO_A):**

```sql
USE KhoA;
SELECT * FROM dbo.v_TonKho_ToanHeThong ORDER BY MaVT, MaKho;         -- view viết cứng (file 09)
EXEC dbo.sp_TonKhoToanHeThong_Site;                                  -- thủ tục web dùng
EXEC dbo.sp_TonKhoToanHeThong_Site @MaVT = 'VT009';                  -- một vật tư, 3 kho
SELECT MaKho, COUNT(*) SoDong, SUM(SoLuong) TongSL
FROM dbo.v_TonKho_ToanHeThong GROUP BY MaKho;                         -- 10 + 7 + 7 = 24 dòng
```

**Nếu thầy hỏi "view với thủ tục khác nhau chỗ nào?":** view `v_TonKho_ToanHeThong` viết cứng `KhoA.dbo.TonKho` nên chỉ chạy được ở máy A. Thủ tục `_Site` đọc danh sách kho từ bảng `Kho` nhân bản, nên chạy được ở **bất kỳ** máy nào, và thêm kho mới chỉ cần thêm một dòng vào bảng `Kho`.

## 3.2. Nhập kho — giao tác cục bộ

**Đường đi:** form *Nhập kho* → `app.js: formNhap.onsubmit` gửi `{maNCC, nguoiLap, chiTiet:[{maVT,soLuong,donGia}]}` → `POST /api/nhapkho` → `server.js` dựng **tham số kiểu bảng** `dbo.ChiTietVatTu_Type` → `EXEC dbo.sp_NhapKho` (file `04`).

**Bên trong `sp_NhapKho`:**

1. `SET XACT_ABORT ON` — lỗi bất kỳ là cả giao tác bị hủy, không để treo nửa chừng.
2. Kiểm tra: có ít nhất một dòng, số lượng > 0, mã vật tư có trong danh mục.
3. `BEGIN TRANSACTION` → sinh mã phiếu `dbo.fn_MaPhieuKeTiep('PN')` → `INSERT PhieuNhap` (MaKho = kho hiện tại) → `INSERT ChiTietNhap` từ tham số bảng.
4. `MERGE TonKho`: vật tư đã có thì cộng dồn, chưa có thì thêm dòng mới.
5. `COMMIT`. Lỗi → `CATCH` → `ROLLBACK` → `THROW` trả lỗi lên web.

**Vì sao là giao tác cục bộ chứ không phân tán?** Chỉ đụng tới mảnh của chính kho này. Đây là 89% nghiệp vụ hằng ngày — lý do chọn phân mảnh theo kho.

```sql
USE KhoA;
DECLARE @ct dbo.ChiTietVatTu_Type, @pn CHAR(7);
INSERT INTO @ct (MaVT, SoLuong, DonGia) VALUES ('VT001', 10, 95000);
EXEC dbo.sp_NhapKho @MaNCC = 'NCC01', @NguoiLap = N'Demo', @ChiTiet = @ct, @MaPN = @pn OUTPUT;
SELECT @pn AS MaPhieu;
SELECT * FROM dbo.ChiTietNhap WHERE MaPN = @pn;
```

## 3.3. Xuất kho — khóa chống mất cập nhật

**Đường đi:** form *Xuất kho* → `POST /api/xuatkho` → `EXEC dbo.sp_XuatKho`.

Khác nhập kho ở **bước kiểm tra tồn có đặt khóa**:

```sql
LEFT JOIN TonKho t WITH (UPDLOCK, HOLDLOCK) ON t.MaKho = @MaKho AND t.MaVT = c.MaVT
WHERE ISNULL(t.SoLuong, 0) < c.SoLuong
```

- `UPDLOCK`: đặt khóa cập nhật ngay lúc **đọc** — phiên khác muốn đọc-để-sửa cùng dòng phải chờ.
- `HOLDLOCK`: giữ khóa tới hết giao tác (như mức SERIALIZABLE cho các dòng này).
- Không có hai gợi ý này thì hai người xuất cùng lúc cùng đọc thấy "đủ hàng" → **lost update** (kịch bản C1 file 08).

Thiếu hàng → `RAISERROR` → web hiện "Phiếu xuất bị từ chối", tồn kho giữ nguyên.

```sql
DECLARE @ct dbo.ChiTietVatTu_Type, @px CHAR(7);
INSERT INTO @ct VALUES ('VT001', 999999, 95000);
EXEC dbo.sp_XuatKho @NguoiNhan = N'Thử', @NguoiLap = N'Demo', @ChiTiet = @ct, @MaPX = @px OUTPUT;
-- -> lỗi "KHÔNG ĐỦ TỒN KHO tại KHO_A: VT001 (còn ..., cần 999999)"
```

## 3.4. Điều chuyển — GIAO TÁC PHÂN TÁN 2PC (trọng tâm đề tài)

**Đường đi:** tab *Điều chuyển* → `app.js: chuyen(gayLoi)`:

1. Gọi `/api/anhchup/VT009` → chụp bảng tồn **TRƯỚC** ở cả 3 kho.
2. `POST /api/dieuchuyen` → `server.js` gọi `EXEC dbo.sp_DieuChuyenVatTu @MaKhoDich, @MaVT, @SoLuong, @GayLoiThuNghiem` (file `07`).
3. Gọi lại `/api/anhchup/VT009` → chụp bảng **SAU**. Người xem so hai bảng.

**Bên trong `sp_DieuChuyenVatTu` — 7 bước, học thuộc:**

| Bước | Làm gì | Chạy ở đâu |
|---|---|---|
| Kiểm tra | Kho nguồn ≠ kho đích, số lượng > 0, tra `Kho.ServerName` của kho đích | Tại chỗ, **trước** khi mở giao tác |
| Mở | `BEGIN DISTRIBUTED TRANSACTION` — đăng ký với **MS DTC** | Tại chỗ |
| B1 | `SELECT SoLuong FROM TonKho WITH (UPDLOCK, HOLDLOCK)` — khóa và kiểm tra đủ hàng | Kho nguồn |
| B2 | Sinh mã phiếu `DCA001`, `DCA002`... (chữ thứ 3 là kho nguồn → không trùng giữa các site) | Kho nguồn |
| B3 | `UPDATE TonKho SET SoLuong = SoLuong - @SoLuong` — **trừ kho nguồn** | Kho nguồn |
| B4 | `INSERT PhieuDieuChuyen ... 'CHO_DUYET'` | Kho nguồn |
| ★ | Nếu `@GayLoiThuNghiem = 1` → `RAISERROR` ngay tại đây (đã trừ hàng, chưa cộng) | — |
| B5 | `UPDATE/INSERT [Mignon\KHO_B].[KhoB].dbo.TonKho` — **cộng kho đích** | **Máy kho đích**, qua Linked Server |
| B6 | `INSERT` phiếu điều chuyển `'HOAN_TAT'` ở kho đích | **Máy kho đích** |
| B7 | Đổi phiếu kho nguồn thành `'HOAN_TAT'` | Kho nguồn |
| Chốt | `COMMIT TRANSACTION` → **MS DTC chạy 2 pha** | Cả hai máy |
| Lỗi | `CATCH` → `IF XACT_STATE() <> 0 ROLLBACK` → `THROW` | Cả hai máy quay lui |

**2PC nói trong 3 câu:**
- **Pha 1 — Prepare:** MS DTC hỏi cả hai máy "ghi nhật ký xong, sẵn sàng commit chưa?". Mỗi máy trả lời Có/Không.
- **Pha 2 — Commit:** tất cả Có → ra lệnh commit đồng loạt. Chỉ một máy Không hoặc mất kết nối → **rollback cả hai**.
- Kết quả: không bao giờ có trạng thái "kho A đã trừ mà kho B chưa cộng".

**Ba kịch bản và con số phải nhớ:**

| | Lệnh | Kết quả |
|---|---|---|
| T1 thành công | `@SoLuong = 50` | A: 800 → 750, B: 150 → 200, phiếu `DCA001` ở **cả hai** máy |
| T2 không đủ hàng | `@SoLuong = 999999` | Bị chặn ở B1, chưa ghi gì |
| T3 lỗi giữa chừng | `@GayLoiThuNghiem = 1` | Đã trừ A ở B3 rồi mới lỗi → DTC rollback → tồn **y nguyên** cả hai máy |

```sql
USE KhoA;
SELECT * FROM dbo.v_TonKho_ToanHeThong WHERE MaVT = 'VT009';            -- trước

DECLARE @dc CHAR(6);
EXEC dbo.sp_DieuChuyenVatTu @MaKhoDich = 'KHO_B', @MaVT = 'VT009', @SoLuong = 50,
     @NguoiLap = N'Demo', @MaDC = @dc OUTPUT;                            -- T1
SELECT @dc AS MaPhieu;
SELECT * FROM dbo.v_TonKho_ToanHeThong WHERE MaVT = 'VT009';            -- sau
SELECT * FROM [Mignon\KHO_B].KhoB.dbo.PhieuDieuChuyen WHERE MaDC = @dc; -- phiếu có ở máy B

DECLARE @dc3 CHAR(6);
EXEC dbo.sp_DieuChuyenVatTu @MaKhoDich = 'KHO_B', @MaVT = 'VT009', @SoLuong = 50,
     @GayLoiThuNghiem = 1, @MaDC = @dc3 OUTPUT;                          -- T3: báo lỗi
SELECT * FROM dbo.v_TonKho_ToanHeThong WHERE MaVT = 'VT009';            -- y như sau T1
```

**Điều kiện để 2PC chạy giữa 3 máy** (thầy hay hỏi "cần cấu hình gì"):
- Dịch vụ **MS DTC** chạy trên cả 3 máy, bật *Network DTC Access*, `AuthenticationLevel = NoAuth` vì 3 máy không chung domain (`BatMSDTC_ChoGiaoTacPhanTan.ps1`).
- Linked Server bật `rpc out` và `remote proc transaction promotion` (file `05`, `11`).
- `SET XACT_ABORT ON` trong thủ tục — bắt buộc khi giao tác phân tán sửa dữ liệu qua Linked Server.

## 3.5. Thanh trạng thái 3 máy

`app.js: taiKetNoi()` chạy mỗi 10 giây → `GET /api/ketnoi` → `server.js` đọc `sys.servers WHERE is_linked = 1`, rồi **song song** chạy `EXEC sys.sp_testlinkedserver @ten` cho từng link. Không phản hồi trong 8 giây → OFFLINE (SQL Server mặc định chờ tới ~20–30 giây mới báo lỗi, nên ứng dụng tự cắt sớm).

```sql
EXEC sys.sp_testlinkedserver N'Mignon\KHO_B';
SELECT * FROM OPENQUERY([Mignon\KHO_B], 'SELECT @@SERVERNAME AS MayChu, HOST_NAME() AS MayTinh');
```

## 3.6. Nhân bản danh mục — Replication

**Không có nút trên web**, vì đồng bộ chạy ngầm bằng SQL Server Agent:

```
 KhoA.VatTu sửa ──► Log Reader Agent đọc nhật ký ──► CSDL distribution (trên máy A)
                                                         │
                                  Distribution Agent (PUSH, chạy ở A) đẩy xuống
                                         ┌───────────────┴───────────────┐
                                  ADMIN-PC\KHO_B                   GIABINH\KHO_C
```

- Publication `PUB_DanhMuc`, 3 article `VatTu`, `NhaCungCap`, `Kho`. Publisher = Distributor = KHO_A. Subscriber kiểu **push**, **một chiều** (B, C chỉ đọc).
- Độ trễ đo được 15–20 giây.
- Ở B và C, trigger `trg_VatTu_ChiSuaTaiTrungTam` chặn sửa trực tiếp. Trigger có `NOT FOR REPLICATION` nên **không chặn** chính tiến trình nhân bản.

```sql
-- ở KHO_A: sửa rồi xem 3 bản
UPDATE dbo.VatTu SET DonGia = DonGia + 1000 WHERE MaVT = 'VT001';
SELECT 'A' Site, DonGia FROM dbo.VatTu WHERE MaVT = 'VT001'
UNION ALL SELECT 'B', DonGia FROM [Mignon\KHO_B].KhoB.dbo.VatTu WHERE MaVT = 'VT001'
UNION ALL SELECT 'C', DonGia FROM [Mignon\KHO_C].KhoC.dbo.VatTu WHERE MaVT = 'VT001';

-- vân tay 3 bản sao phải bằng nhau
SELECT 'A', CHECKSUM_AGG(BINARY_CHECKSUM(*)) FROM dbo.VatTu
UNION ALL SELECT 'B', CHECKSUM_AGG(BINARY_CHECKSUM(*)) FROM [Mignon\KHO_B].KhoB.dbo.VatTu
UNION ALL SELECT 'C', CHECKSUM_AGG(BINARY_CHECKSUM(*)) FROM [Mignon\KHO_C].KhoC.dbo.VatTu;

-- agent có đang đẩy được không
SELECT a.name, h.runstatus, h.comments, h.time
FROM distribution.dbo.MSdistribution_agents a
CROSS APPLY (SELECT TOP 1 * FROM distribution.dbo.MSdistribution_history x
             WHERE x.agent_id = a.id ORDER BY x.time DESC) h;
```

⚠️ Subscriber đang là **hai máy thật** `ADMIN-PC\KHO_B`, `GIABINH\KHO_C`. Lúc tập một mình (chế độ `MOTMAY`) hai instance KHO_B, KHO_C trên máy bạn **không nhận** đồng bộ — đừng hoảng. Hôm demo phải kiểm tra agent trước (xem `HUONG_DAN_NGAY_DEMO.md`, mục *Về Replication trên 3 máy*).

## 3.7. Tương tranh — 4 kịch bản (file 08, chạy ở KHO_B, hai cửa sổ)

Mỗi kịch bản: chạy **PHẦN 0** đưa tồn VT001 về 250, rồi F5 cửa sổ trái, trong 15 giây F5 cửa sổ phải. Hai phiên cùng xuất 100.

| | Cơ chế | Cửa sổ 2 thấy gì | Tồn cuối | Ý nghĩa |
|---|---|---|---|---|
| C1 Lost update | Đọc không khóa, chờ 15 s, ghi `@Ton - 100` | chạy ngay | **150** (đúng phải 50) | Mất 100 đơn vị — lỗi cần chống |
| C2 Khóa bi quan | `WITH (UPDLOCK, HOLDLOCK)` khi đọc | **đứng chờ ~13 s** rồi đọc được 150 | **50** | Đúng, nhưng phiên sau phải chờ |
| C3 Khóa lạc quan | Đọc kèm `RowVer`, ghi `WHERE RowVer = @Ver` | chạy ngay, ghi thành công | 150, phiên 1 `@@ROWCOUNT = 0` → từ chối | Không chờ, phát hiện xung đột lúc ghi |
| C4 Deadlock | Hai phiên khóa VT001, VT002 theo **thứ tự ngược nhau** | một phiên nhận **Msg 1205** | tổng hai dòng vẫn = 500 | SQL Server tự chọn nạn nhân, dữ liệu nhất quán |

Muốn chỉ cho thầy thấy khóa đang tồn tại (trong lúc cửa sổ 2 đang chờ ở C2):

```sql
SELECT request_session_id, resource_type, request_mode, request_status
FROM sys.dm_tran_locks WHERE resource_database_id = DB_ID('KhoB');
SELECT session_id, blocking_session_id, wait_type, wait_time FROM sys.dm_exec_requests
WHERE blocking_session_id <> 0;
```

## 3.8. Phân quyền và trigger (file 10, cả 3 site)

**4 vai trò:**

| Vai trò | Được làm | Bị chặn |
|---|---|---|
| `NhanVienKho` | SELECT các bảng, EXECUTE `sp_NhapKho`, `sp_XuatKho`, tra cứu | `DENY INSERT/UPDATE/DELETE` trên TonKho, PhieuNhap, PhieuXuat, danh mục |
| `TruongKho` | như nhân viên + `sp_DieuChuyenVatTu` + xem nhật ký kiểm toán | |
| `BanGiamDoc` | chỉ đọc tồn kho, danh mục, phiếu điều chuyển, nhật ký | `DENY` ghi TonKho |
| `QuanTriDanhMuc` | sửa VatTu, NhaCungCap (chỉ có ý nghĩa ở KHO_A) | |

**6 trigger** — chặn cả `sa`:
- `trg_TonKho_BaoVeManh`: không cho dòng của kho khác vào mảnh này, không cho đổi `MaKho`.
- `trg_ChiTietNhap_/ChiTietXuat_BaoVeManhDanXuat`: chi tiết phải thuộc phiếu có trong mảnh này (bảo vệ phân mảnh dẫn xuất).
- `trg_VatTu_/NhaCungCap_ChiSuaTaiTrungTam`: ở B, C bản sao chỉ đọc.
- `trg_PhieuNhap_CamXoa`: không xóa chứng từ đã hoàn tất.

```sql
-- ở KHO_A: ghi sai mảnh -> lỗi 547 (CHECK chặn trước cả trigger)
INSERT INTO dbo.TonKho (MaKho, MaVT, SoLuong) VALUES ('KHO_B', 'VT001', 1);

-- ở KHO_B (Admin-PC): sửa bản sao danh mục -> trigger chặn
UPDATE KhoB.dbo.VatTu SET DonGia = 1 WHERE MaVT = 'VT001';

-- thử quyền: đóng vai user mẫu (nv_kho, truong_kho, giam_doc, qt_danhmuc - file 10)
EXECUTE AS USER = 'nv_kho';
SELECT USER_NAME() AS DangLa, COUNT(*) AS SoDong FROM dbo.TonKho;   -- đọc: ĐƯỢC
UPDATE dbo.TonKho SET SoLuong = 0 WHERE MaVT = 'VT001';             -- ghi thẳng: lỗi 229 BỊ CHẶN
REVERT;   -- luôn REVERT để trở về sa
```

---

# 4. THẦY HỎI — TRẢ LỜI NGẮN — LỆNH GÕ

| Câu hỏi | Trả lời ngắn | Lệnh chứng minh |
|---|---|---|
| Làm sao biết đây là 3 máy thật? | OPENQUERY chạy hàm **tại máy đích**, trả 3 tên máy khác nhau | `SELECT * FROM OPENQUERY([Mignon\KHO_B], 'SELECT CAST(SERVERPROPERTY(''MachineName'') AS NVARCHAR(40)) May')` |
| Sao tên là `Mignon\KHO_B` mà lại ở máy Admin-PC? | Đó là tên Linked Server; `data_source` trỏ IP Admin-PC. Trong suốt vị trí | `SELECT name, data_source FROM sys.servers WHERE is_linked=1` |
| Dữ liệu có đi qua mạng thật không? | Kết nối qua IP thì `net_transport = TCP` | `SELECT net_transport, local_net_address, local_tcp_port FROM sys.dm_exec_connections WHERE session_id=@@SPID` |
| Phân mảnh theo tiêu chí gì? | `MaKho`, vì 89% truy cập chỉ dùng dữ liệu kho mình | `SELECT MaKho, COUNT(*) FROM dbo.TonKho GROUP BY MaKho` (mỗi site 1 mã) |
| Chứng minh phân mảnh đúng (đầy đủ, tách rời, tái thiết)? | 10+7+7 = 24 dòng, 0 dòng trùng, UNION ALL dựng lại | file 09 PHẦN 5; hoặc `SELECT MaKho, MaVT, COUNT(*) FROM dbo.v_TonKho_ToanHeThong GROUP BY MaKho, MaVT HAVING COUNT(*)>1` → rỗng |
| Phân mảnh dẫn xuất ở đâu? | `ChiTietNhap ⋉ PhieuNhap`: chi tiết không có MaKho, đi theo phiếu | `SELECT c.* FROM dbo.ChiTietNhap c JOIN dbo.PhieuNhap p ON p.MaPN=c.MaPN` |
| Cái gì chặn ghi sai mảnh? | `CHECK (MaKho='KHO_A')` → lỗi 547, thêm trigger | `INSERT INTO dbo.TonKho (MaKho,MaVT,SoLuong) VALUES ('KHO_B','VT001',1)` |
| Vì sao danh mục nhân bản mà không phân mảnh? | Đọc rất nhiều, ghi rất ít, mọi kho đều cần; JOIN tại chỗ không qua mạng | so 3 bản bằng `CHECKSUM_AGG` (mục 3.6) |
| Replication loại gì, chiều nào? | Transactional, push, một chiều A → B, C | `EXEC sp_helppublication`; `EXEC sp_helpsubscription` (ở KhoA) |
| Giao tác phân tán ở đâu? | `sp_DieuChuyenVatTu`, `BEGIN DISTRIBUTED TRANSACTION`, MS DTC 2PC | mục 3.4 |
| Hỏng giữa chừng thì sao? | DTC rollback cả hai máy, tồn y nguyên | `@GayLoiThuNghiem = 1` |
| `XACT_ABORT` để làm gì? | Lỗi nào cũng hủy toàn bộ giao tác; bắt buộc khi sửa dữ liệu từ xa trong giao tác phân tán | đọc đầu thủ tục: `EXEC sp_helptext 'dbo.sp_DieuChuyenVatTu'` |
| Hai người cùng điều chuyển/ xuất một mặt hàng? | `UPDLOCK, HOLDLOCK` → người sau chờ | file 08 C2 |
| Lạc quan khác bi quan? | Bi quan khóa khi đọc (chờ); lạc quan không khóa, kiểm tra `RowVer` khi ghi (từ chối) | file 08 C3 |
| Deadlock xử lý sao? | SQL Server phát hiện chu trình chờ, hủy một phiên (Msg 1205); ứng dụng thử lại | file 08 C4 |
| Web có đăng nhập / phân quyền không? | Không. Web là **phần mềm trạm** (phần thưởng thêm), nối bằng một tài khoản dịch vụ (`sa`) cố định trong `cauhinh.js` để trình diễn nghiệp vụ phân tán. Phân quyền nằm **ở tầng CSDL**: 4 vai trò + 6 trigger, chứng minh trong SSMS bằng `EXECUTE AS`. Web chỉ gọi thủ tục, không INSERT/UPDATE thẳng, nên triển khai thật chỉ cần thêm đăng nhập rồi ánh xạ mỗi người vào một vai trò, không phải sửa nghiệp vụ | mục 3.8: `EXECUTE AS USER='nv_kho'` … `REVERT` |
| Truy vấn phân tán viết thế nào? | Tên 4 phần `[server].[db].dbo.[bảng]` hoặc `OPENQUERY` | `SELECT * FROM [Mignon\KHO_C].KhoC.dbo.TonKho` |
| 4 phần tên khác OPENQUERY? | 4 phần: máy gọi có thể kéo cả bảng về rồi lọc. OPENQUERY: gửi nguyên câu sang máy đích, lọc ở đó, chỉ trả kết quả | file 09 PHẦN 8 |
| Thêm kho thứ 4 thì sửa gì? | Thêm 1 dòng vào bảng `Kho` + 1 Linked Server; thủ tục `_Site` tự gộp thêm | `SELECT MaKho, ServerName FROM dbo.Kho` |
| Một máy tắt thì sao? | Kho đó vẫn bán tại chỗ; truy vấn toàn hệ thống/ điều chuyển tới nó báo lỗi; thanh web báo OFFLINE | rút ZeroTier máy C, xem web |
| Web có ghi thẳng bảng không? | Không, chỉ gọi thủ tục; giao tác và khóa nằm trong CSDL | mở `server.js`, chỉ `r.execute('dbo.sp_...')` |

---

# 5. TỪ KHÓA — GIẢI THÍCH MỘT DÒNG

| Từ khóa | Nghĩa |
|---|---|
| `BEGIN DISTRIBUTED TRANSACTION` | Mở giao tác do MS DTC điều phối, trải trên nhiều máy chủ |
| `remote proc transaction promotion` | Tùy chọn Linked Server: cho giao tác cục bộ tự nâng lên giao tác phân tán |
| `SET XACT_ABORT ON` | Gặp lỗi là hủy toàn bộ giao tác |
| `XACT_STATE()` | 1 = giao tác còn commit được, -1 = chỉ còn rollback, 0 = không có giao tác |
| `THROW` | Ném lại lỗi lên cho ứng dụng (web hiện thông báo) |
| `UPDLOCK` | Khóa cập nhật lúc đọc, chặn phiên khác đọc-để-sửa |
| `HOLDLOCK` | Giữ khóa tới cuối giao tác |
| `ROWVERSION` (`RowVer`) | Cột tự đổi giá trị mỗi lần dòng bị sửa — dùng cho khóa lạc quan |
| `sp_executesql` | Chạy SQL động có tham số (chống SQL injection, tái dùng kế hoạch) |
| `QUOTENAME()` | Bọc tên trong `[...]` an toàn khi ghép SQL động |
| `COLLATE DATABASE_DEFAULT` | Ép chuỗi về collation của CSDL hiện tại, tránh lỗi 457 khi gộp 3 máy |
| `OPENQUERY` | Gửi nguyên câu lệnh sang máy đích chạy |
| `sp_testlinkedserver` | Thử kết nối tới một Linked Server |
| `NOT FOR REPLICATION` | Trigger/ràng buộc bỏ qua khi thao tác do tiến trình nhân bản thực hiện |
| `MERGE` | Gộp: có thì UPDATE, chưa có thì INSERT trong một lệnh |
| Tham số bảng (TVP) | Truyền nhiều dòng chi tiết vào thủ tục trong một lần gọi |
| Lỗi 547 | Vi phạm CHECK/khóa ngoại |
| Lỗi 1205 | Bị chọn làm nạn nhân deadlock |
| Lỗi 457 | Xung đột collation khi so sánh/gộp chuỗi |
| Lỗi 7391 / 8501 | MS DTC chưa cấu hình đúng giữa các máy |

---

# 6. THỨ TỰ DEMO GỢI Ý TRÊN WEB (KÈM CÂU NÓI)

1. **Thanh trạng thái** — "3/3 máy online, mỗi chấm là một Linked Server được thử bằng `sp_testlinkedserver`."
2. **Tổng quan** — "Đây là mảnh của kho A, chỉ có dòng `KHO_A`; ràng buộc CHECK không cho dòng kho khác vào."
3. **Tồn kho toàn hệ thống** — "24 dòng gộp từ 3 máy bằng `UNION ALL` qua Linked Server; người dùng không cần biết dữ liệu nằm ở máy nào."
4. **Điều chuyển nút xanh** — 50 VT009 sang KHO_B: "800 → 750, 150 → 200, tổng không đổi; phiếu ghi ở cả hai máy trong một giao tác 2PC."
5. **Điều chuyển nút đỏ** — "Đã trừ kho A rồi mới lỗi; MS DTC quay lui cả hai máy; hai bảng trước/sau giống hệt."
6. **Xuất quá tồn** — "Bị chặn ở bước kiểm tra có `UPDLOCK`, tồn giữ nguyên."
7. Chuyển sang **SSMS**, gõ lệnh theo câu hỏi của thầy (phần 4).

Trước khi demo chạy `SQL\07b_ResetDeChupLaiAnh.sql` để số liệu về mốc 800 / 150.
