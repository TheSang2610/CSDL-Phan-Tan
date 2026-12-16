# ÔN TẬP CÂU TRUY VẤN ĐỂ VẤN ĐÁP

> Đồ án Cơ sở dữ liệu phân tán · Đề tài 2 — Quản lý kho vật tư đa chi nhánh · Nhóm 2
>
> Thầy sẽ hỏi **lần lượt từng bạn**: đưa ra một yêu cầu, bạn phải mở SSMS, tự gõ câu truy vấn, chạy, rồi giải thích. File này có đủ các câu có thể bị hỏi, mỗi câu gồm:
>
> - **Thầy hỏi:** cách thầy có thể ra đề.
> - **Câu SQL:** gõ đúng như vậy.
> - **Đọc từng dòng:** hiểu từng dòng làm gì, để không phải học vẹt.
> - **Kết quả:** chạy xong thấy gì.
> - **Trả lời:** câu nói ngắn sau khi chạy.
>
> Các câu đánh dấu ⭐ **ai cũng phải tự gõ được không nhìn tài liệu**. Mọi câu trong file đã chạy thử trên máy Mignon ngày 14/12.

---

## CÁCH HỌC FILE NÀY

1. Đọc **Phần 0** trước: đó là nền để hiểu mọi câu phía sau.
2. Học nhóm câu ⭐ trước. Mỗi câu: đọc hiểu, che câu SQL lại, tự gõ vào SSMS, chạy, so kết quả.
3. Sau đó học các câu còn lại.
4. Cuối cùng làm **Phần 9 — Tự kiểm tra**: hai bạn đố nhau, một bạn đọc câu hỏi, bạn kia gõ và giải thích.

**Gợi ý chia nhau học sâu** (ai cũng phải thuộc hết câu ⭐, nhưng mỗi bạn nắm chắc thêm một nhóm để đỡ nhau khi thầy hỏi khó):

| Bạn | Nắm chắc nhóm |
|---|---|
| Nguyễn Thế Sang | Phần 5 Giao tác phân tán, Phần 6 Tương tranh |
| Nguyễn Thanh Sang | Phần 2 Phân mảnh |
| Thái Thanh Vũ | Phần 3 Truy vấn phân tán và thống kê |
| Hoàng Gia Bình | Phần 1 Kết nối 3 máy, Phần 4 Nhân bản |
| Nguyễn Minh Khoa | Phần 7 Phân quyền và trigger, Phần 8 Mã lỗi |

Đổi lại cho hợp với nhóm nếu cần.

---

## PHẦN 0 — NỀN TẢNG PHẢI NHỚ

### 0.1. Ba site

| Site | Máy | Thể hiện | CSDL | Tên gọi trong SQL (Linked Server) |
|---|---|---|---|---|
| KHO_A Kho Trung tâm | Mignon | `Mignon\KHO_A` | `KhoA` | (tại chỗ, không cần tên) |
| KHO_B Kho Miền Bắc | Admin-PC | `Admin-PC\KHO_B` | `KhoB` | `[Mignon\KHO_B]` |
| KHO_C Kho Miền Nam | GiaBinh | `GiaBinh\KHO_C` | `KhoC` | `[Mignon\KHO_C]` |

**Hầu hết các câu chạy ở tab Kho A**, nên đầu mỗi lần gõ luôn có `USE KhoA;`.

### 0.2. Dữ liệu được chia thế nào

| Bảng | Cách chia | Nghĩa là |
|---|---|---|
| `VatTu`, `NhaCungCap`, `Kho` | **Nhân bản** | Ba máy có ba bản giống hệt nhau. Chỉ sửa ở A. |
| `TonKho`, `PhieuNhap`, `PhieuXuat` | **Phân mảnh ngang nguyên thủy** theo `MaKho` | Máy A chỉ có dòng `KHO_A`, máy B chỉ có dòng `KHO_B`... |
| `ChiTietNhap`, `ChiTietXuat` | **Phân mảnh ngang dẫn xuất** | Không có cột `MaKho`, đi theo phiếu cha. |
| `PhieuDieuChuyen` | Ghi ở **cả kho nguồn và kho đích** | Trong một giao tác phân tán. |

Các cột chính:
- `TonKho(MaKho, MaVT, SoLuong, NgayCapNhat, RowVer)`
- `VatTu(MaVT, TenVT, DonViTinh, DonGia, MaNCC, MucTonToiThieu)`
- `Kho(MaKho, TenKho, DiaChi, ServerName)`
- `PhieuNhap(MaPN, MaKho, MaNCC, NgayNhap, NguoiLap, TrangThai)` · `ChiTietNhap(MaPN, MaVT, SoLuong, DonGia)`
- `PhieuXuat(MaPX, MaKho, NgayXuat, NguoiNhan, NguoiLap, TrangThai)` · `ChiTietXuat(MaPX, MaVT, SoLuong, DonGia)`
- `PhieuDieuChuyen(MaDC, MaKhoNguon, MaKhoDich, MaVT, SoLuong, NgayLap, TrangThai, GhiChu)`

### 0.3. Bốn mẫu câu để đọc dữ liệu máy khác

Nắm 4 mẫu này là viết được gần hết các câu phía sau.

```sql
-- Mẫu 1: TÊN 4 PHẦN  [LinkedServer].[CSDL].[schema].[bảng]
SELECT * FROM [Mignon\KHO_B].KhoB.dbo.TonKho;

-- Mẫu 2: OPENQUERY - gửi nguyên câu lệnh sang máy kia chạy, chỉ nhận kết quả về
SELECT * FROM OPENQUERY([Mignon\KHO_B], 'SELECT * FROM KhoB.dbo.TonKho');

-- Mẫu 3: UNION ALL - gộp dữ liệu nhiều máy thành một bảng
SELECT ... FROM dbo.TonKho
UNION ALL SELECT ... FROM [Mignon\KHO_B].KhoB.dbo.TonKho
UNION ALL SELECT ... FROM [Mignon\KHO_C].KhoC.dbo.TonKho;

-- Mẫu 4: VIEW đã làm sẵn - gộp 3 máy giùm mình
SELECT * FROM dbo.v_TonKho_ToanHeThong;   -- MaKho, MaVT, SoLuong, NgayCapNhat của cả 3 kho
SELECT * FROM dbo.v_TonKho_ChiTiet;       -- như trên + TenKho, TenVT, DonGia, GiaTriTon, MucTonToiThieu
```

> ⚠️ **Quy tắc COLLATE:** ba máy cài SQL Server khác collation. Khi tự gõ `UNION ALL` có **cột chữ** (MaKho, MaVT, TenVT...) lấy từ nhiều máy, phải thêm `COLLATE DATABASE_DEFAULT` sau cột chữ, nếu không sẽ bị **lỗi 457**. Cột số (SoLuong, COUNT, SUM) không cần. Hai view ở Mẫu 4 đã có sẵn COLLATE bên trong.

### 0.4. Số liệu chuẩn để so

Sau khi chạy `SQL\07b_ResetDeChupLaiAnh.sql`:
- `TonKho` có **10 dòng ở A, 7 ở B, 7 ở C**, tổng 24.
- Vật tư **VT009 (Bóng đèn LED 9W)**: **A 800 · B 150 · C 420**, mức tối thiểu 200.
- `VatTu` có **10 dòng** ở cả 3 máy.
- Không có phiếu điều chuyển nào.

---

## PHẦN 1 — KẾT NỐI 3 MÁY VÀ LINKED SERVER

### Câu 1 ⭐ — Chứng minh hệ thống chạy trên 3 máy vật lý

**Thầy hỏi:** "Làm sao chứng minh đây là 3 máy thật chứ không phải 3 instance trên 1 máy?"

```sql
USE KhoA;
SELECT 'KHO_A' AS Site, CAST(SERVERPROPERTY('MachineName') AS NVARCHAR(40)) COLLATE DATABASE_DEFAULT AS MayTinhThat
UNION ALL
SELECT 'KHO_B', May COLLATE DATABASE_DEFAULT
  FROM OPENQUERY([Mignon\KHO_B], 'SELECT CAST(SERVERPROPERTY(''MachineName'') AS NVARCHAR(40)) May')
UNION ALL
SELECT 'KHO_C', May COLLATE DATABASE_DEFAULT
  FROM OPENQUERY([Mignon\KHO_C], 'SELECT CAST(SERVERPROPERTY(''MachineName'') AS NVARCHAR(40)) May');
```

**Đọc từng dòng:**
- `SERVERPROPERTY('MachineName')`: hàm trả về tên máy tính Windows đang chạy SQL Server.
- Dòng 1 chạy tại máy A, nên ra tên máy A.
- `OPENQUERY([Mignon\KHO_B], '...')`: gửi chuỗi lệnh trong nháy đơn sang máy B, **hàm chạy tại máy B**, trả tên máy B về.
- `''MachineName''`: hai dấu nháy đơn liền nhau, vì chuỗi lệnh đã nằm trong nháy đơn.
- `CAST(... AS NVARCHAR(40))` và `COLLATE DATABASE_DEFAULT`: ép cùng kiểu, cùng collation để `UNION ALL` không lỗi.

**Kết quả:** `KHO_A Mignon` · `KHO_B Admin-PC` · `KHO_C GiaBinh`.

**Trả lời:** "Ba tên máy khác nhau, tức là ba máy vật lý. Phải dùng `OPENQUERY` vì nếu gọi thẳng `SERVERPROPERTY` thì hàm chạy ở máy đang gõ, cả ba dòng đều ra Mignon."

### Câu 2 ⭐ — Linked Server trỏ đi đâu

**Thầy hỏi:** "Tên là `Mignon\KHO_B` mà sao dữ liệu lại ở máy Admin-PC?" / "Cho xem danh sách Linked Server."

```sql
SELECT name AS TenGoi, data_source AS DiaChiThat, is_rpc_out_enabled AS ChoGoiThuTucTuXa,
       is_remote_proc_transaction_promotion_enabled AS NangLenGiaoTacPhanTan
FROM sys.servers
WHERE is_linked = 1;
```

**Đọc từng dòng:**
- `sys.servers`: bảng hệ thống chứa các server mà máy này biết.
- `is_linked = 1`: chỉ lấy Linked Server (bỏ dòng của chính máy này).
- `data_source`: địa chỉ thật mà tên gọi trỏ tới.
- Hai cột cuối là hai tùy chọn bắt buộc cho giao tác phân tán: được gọi thủ tục từ xa (`rpc out`) và được nâng giao tác lên phân tán.

**Kết quả:** `Mignon\KHO_B → 10.91.229.252,1441` · `Mignon\KHO_C → 10.91.229.121,1442`, hai cột cuối đều là 1.

**Trả lời:** "`Mignon\KHO_B` chỉ là **tên gọi**. Bên trong nó trỏ tới IP ZeroTier của máy Admin-PC, cổng 1441. Code chỉ dùng tên gọi, nên đổi máy chỉ cần đổi địa chỉ, không sửa code. Đó là **trong suốt vị trí**."

### Câu 3 — Kiểm tra một Linked Server có kết nối được không

**Thầy hỏi:** "Làm sao biết máy B đang online?"

```sql
EXEC sys.sp_testlinkedserver N'Mignon\KHO_B';
```

**Kết quả:** chạy xong không báo gì là **thông**. Máy B tắt thì báo lỗi (thường là 53 hoặc 7303).

**Trả lời:** "Thanh trạng thái trên web cũng gọi đúng thủ tục này mỗi 10 giây."

### Câu 4 — Dữ liệu có thật sự đi qua mạng TCP không

```sql
SELECT net_transport, local_net_address, local_tcp_port
FROM sys.dm_exec_connections
WHERE session_id = @@SPID;
```

**Đọc từng dòng:** `sys.dm_exec_connections` là danh sách các kết nối đang mở. `@@SPID` là mã phiên của chính cửa sổ đang gõ.

**Kết quả:**
- Nối SSMS bằng `Mignon\KHO_A` ngay trên máy Mignon thì ra `Shared memory`: kết nối nội bộ, không qua mạng.
- Muốn chứng minh TCP: mở cửa sổ mới, nối bằng `10.91.229.18,1440` rồi chạy lại. Kết quả `TCP | 10.91.229.18 | 1440`.
- Hoặc chạy ở tab Kho B (`10.91.229.252,1441`), ra `TCP` cổng `1441`.

### Câu 5 — Máy này tự biết mình là kho nào

```sql
SELECT dbo.fn_MaKhoHienTai() AS KhoNay, DB_NAME() AS CSDL, @@SERVERNAME AS MayChu;
```

**Kết quả:** `KHO_A | KhoA | Mignon\KHO_A`.

**Trả lời:** "Hàm `fn_MaKhoHienTai` lấy chữ cái cuối của tên CSDL: `KhoB` thành `KHO_B`. Nhờ vậy cùng một bộ thủ tục cài lên cả ba máy mà máy nào cũng tự biết mình là kho nào."

---

## PHẦN 2 — PHÂN MẢNH

### Câu 6 ⭐ — Mỗi site chỉ giữ mảnh của mình

**Thầy hỏi:** "Cho xem mảnh dữ liệu của kho A." / "Phân mảnh theo tiêu chí gì?"

```sql
USE KhoA;
SELECT MaKho, COUNT(*) AS SoDong, SUM(SoLuong) AS TongSoLuong
FROM dbo.TonKho
GROUP BY MaKho;
```

**Kết quả:** chỉ **một dòng** `KHO_A | 10 | ...`.

**Trả lời:** "Bảng `TonKho` ở máy A chỉ chứa dòng của kho A. Tiêu chí phân mảnh là `MaKho`, vì phần lớn nghiệp vụ nhập, xuất, tra cứu chỉ đụng dữ liệu của chính kho đó, nên chạy tại chỗ, không tốn mạng."

### Câu 7 ⭐ — Xem mảnh của kho khác từ máy A

**Thầy hỏi:** "Đứng ở máy A, cho xem tồn kho của kho B."

```sql
SELECT MaKho, MaVT, SoLuong
FROM [Mignon\KHO_B].KhoB.dbo.TonKho;
```

**Đọc từng dòng:** tên 4 phần: `[Mignon\KHO_B]` là Linked Server, `KhoB` là CSDL, `dbo` là schema, `TonKho` là bảng.

**Kết quả:** 7 dòng, cột MaKho toàn `KHO_B`.

### Câu 8 ⭐ — Gộp 3 mảnh thành bảng toàn cục (tái thiết)

**Thầy hỏi:** "Viết câu lấy tồn kho của cả 3 kho." / "Chứng minh tính tái thiết."

```sql
-- Cách 1: tự gộp bằng UNION ALL (chỉ cột số thì không cần COLLATE)
SELECT 'KHO_A' AS Site, COUNT(*) AS SoDong, SUM(SoLuong) AS Tong FROM dbo.TonKho
UNION ALL
SELECT 'KHO_B', COUNT(*), SUM(SoLuong) FROM [Mignon\KHO_B].KhoB.dbo.TonKho
UNION ALL
SELECT 'KHO_C', COUNT(*), SUM(SoLuong) FROM [Mignon\KHO_C].KhoC.dbo.TonKho;

-- Cách 2: dùng view đã gộp sẵn
SELECT * FROM dbo.v_TonKho_ToanHeThong ORDER BY MaKho, MaVT;
```

**Kết quả:** Cách 1: `10 + 7 + 7`. Cách 2: 24 dòng.

**Trả lời:** "Phép tái thiết của phân mảnh ngang là phép hợp: TonKho = TonKho_A ∪ TonKho_B ∪ TonKho_C. View `v_TonKho_ToanHeThong` làm đúng phép hợp đó, người dùng truy vấn như một bảng duy nhất. Đó là **trong suốt phân mảnh**."

### Câu 9 — Chứng minh tính tách rời (không dòng nào nằm ở hai mảnh)

```sql
SELECT MaKho, MaVT, COUNT(*) AS SoLan
FROM dbo.v_TonKho_ToanHeThong
GROUP BY MaKho, MaVT
HAVING COUNT(*) > 1;
```

**Đọc từng dòng:** gom theo cặp (MaKho, MaVT), `HAVING COUNT(*) > 1` chỉ giữ cặp xuất hiện từ hai lần trở lên.

**Kết quả:** **không có dòng nào**.

**Trả lời:** "Ba tính chất của phân mảnh: **đầy đủ** (mọi dòng đều nằm ở một mảnh), **tách rời** (không dòng nào nằm hai mảnh, câu này ra rỗng), **tái thiết** (UNION ALL dựng lại được bảng gốc, câu 8)."

### Câu 10 ⭐ — Cố ghi sai mảnh thì bị chặn

**Thầy hỏi:** "Nếu ở máy A ai đó thêm tồn kho của kho B thì sao?"

```sql
INSERT INTO dbo.TonKho (MaKho, MaVT, SoLuong) VALUES ('KHO_B', 'VT001', 1);
```

**Kết quả:** **Msg 547**: vi phạm ràng buộc `CK_TonKho_Manh`. Không ghi gì.

**Trả lời:** "Bảng `TonKho` ở máy A có `CONSTRAINT CK_TonKho_Manh CHECK (MaKho = 'KHO_A')`. Đây chính là **định nghĩa mảnh** viết bằng SQL. Ngoài ra còn trigger `trg_TonKho_BaoVeManh` chặn đổi `MaKho`."

Muốn xem định nghĩa ràng buộc:

```sql
SELECT name, definition FROM sys.check_constraints WHERE parent_object_id = OBJECT_ID('dbo.TonKho');
```

### Câu 11 — Phân mảnh dẫn xuất

**Thầy hỏi:** "Bảng chi tiết phiếu nhập không có `MaKho`, vậy phân mảnh thế nào?"

```sql
SELECT p.MaKho, c.MaPN, c.MaVT, c.SoLuong, c.DonGia
FROM dbo.ChiTietNhap c
JOIN dbo.PhieuNhap p ON p.MaPN = c.MaPN;
```

**Kết quả:** mọi dòng chi tiết đều thuộc phiếu có `MaKho = 'KHO_A'`.

**Trả lời:** "Chi tiết đi theo phiếu cha: ChiTietNhap_A = ChiTietNhap ⋉ PhieuNhap_A (nửa nối). Phiếu ở mảnh nào thì chi tiết ở mảnh đó. Trigger `trg_ChiTietNhap_BaoVeManhDanXuat` chặn thêm chi tiết của phiếu không có trong mảnh."

---

## PHẦN 3 — TRUY VẤN PHÂN TÁN VÀ THỐNG KÊ

> Các câu dưới dùng view `v_TonKho_ChiTiet`, đã gộp 3 máy và nối với danh mục. Nếu thầy bắt viết không dùng view, xem câu 18.

### Câu 12 ⭐ — Một vật tư đang nằm ở những kho nào, còn bao nhiêu

**Thầy hỏi:** "Bóng đèn LED VT009 còn bao nhiêu ở mỗi kho? Tổng toàn công ty?"

```sql
SELECT MaKho, TenKho, TenVT, SoLuong, MucTonToiThieu
FROM dbo.v_TonKho_ChiTiet
WHERE MaVT = 'VT009'
ORDER BY MaKho;

SELECT SUM(SoLuong) AS TongToanHeThong, COUNT(*) AS SoKhoDangGiu
FROM dbo.v_TonKho_ToanHeThong
WHERE MaVT = 'VT009';
```

**Kết quả:** `KHO_A 800 · KHO_B 150 · KHO_C 420`; tổng **1370**, 3 kho.

**Trả lời:** "Một câu SELECT, nhưng SQL Server phải mở kết nối qua hai Linked Server, lấy dữ liệu ở máy B và C, gộp với dữ liệu tại chỗ rồi mới tính. Người dùng không thấy điều đó. Đây là **truy vấn phân tán**."

### Câu 13 ⭐ — Thống kê theo từng kho

**Thầy hỏi:** "Mỗi kho có bao nhiêu mặt hàng, tổng số lượng, tổng giá trị?"

```sql
SELECT MaKho, TenKho,
       COUNT(*)        AS SoMatHang,
       SUM(SoLuong)    AS TongSoLuong,
       SUM(GiaTriTon)  AS TongGiaTri
FROM dbo.v_TonKho_ChiTiet
GROUP BY MaKho, TenKho
ORDER BY MaKho;
```

**Kết quả:** 3 dòng KHO_A, KHO_B, KHO_C; số mặt hàng 10 / 7 / 7.

### Câu 14 — Thống kê theo từng vật tư, chia cột theo kho

**Thầy hỏi:** "Mỗi vật tư toàn công ty có bao nhiêu, ở từng kho bao nhiêu?"

```sql
SELECT MaVT, TenVT,
       SUM(SoLuong) AS TongToanHeThong,
       SUM(CASE WHEN MaKho = 'KHO_A' THEN SoLuong END) AS Tai_A,
       SUM(CASE WHEN MaKho = 'KHO_B' THEN SoLuong END) AS Tai_B,
       SUM(CASE WHEN MaKho = 'KHO_C' THEN SoLuong END) AS Tai_C
FROM dbo.v_TonKho_ChiTiet
GROUP BY MaVT, TenVT
ORDER BY TongToanHeThong DESC;
```

**Đọc từng dòng:** `SUM(CASE WHEN MaKho='KHO_A' THEN SoLuong END)`: chỉ cộng số lượng của kho A, dòng khác cho NULL nên không được cộng. Đây là cách xoay dòng thành cột. Ô NULL nghĩa là kho đó không có mặt hàng này.

**Kết quả:** 10 dòng, VT003 (gạch) nhiều nhất.

### Câu 15 — Top 5 mặt hàng chiếm nhiều vốn nhất

```sql
SELECT TOP 5 MaVT, TenVT, SUM(SoLuong) AS TongSoLuong, SUM(GiaTriTon) AS TongGiaTri
FROM dbo.v_TonKho_ChiTiet
GROUP BY MaVT, TenVT
ORDER BY SUM(GiaTriTon) DESC;
```

**Đọc từng dòng:** `GiaTriTon = SoLuong * DonGia`, view đã tính sẵn. `TOP 5` + `ORDER BY ... DESC` lấy 5 dòng lớn nhất.

### Câu 16 ⭐ — Mặt hàng dưới mức tối thiểu ở toàn hệ thống

**Thầy hỏi:** "Kho nào đang thiếu hàng, thiếu bao nhiêu?"

```sql
SELECT MaKho, MaVT, TenVT, SoLuong, MucTonToiThieu,
       MucTonToiThieu - SoLuong AS CanBoSung
FROM dbo.v_TonKho_ChiTiet
WHERE SoLuong < MucTonToiThieu
ORDER BY MaKho, MaVT;
```

**Kết quả:** các dòng thiếu đều ở KHO_B, trong đó có `VT009 150 < 200, cần bù 50`.

**Trả lời:** "Đây là lý do nghiệp vụ của màn điều chuyển: kho B thiếu 50 bóng đèn, kho A đang dư nên chuyển sang. Bản đầy đủ có gợi ý kho cấp bù nằm ở file 09, PHẦN 4."

Chỉ xem thiếu hàng **tại kho mình** (không qua mạng): `EXEC dbo.sp_CanhBaoTonToiThieu;`

### Câu 17 — Thống kê số chứng từ ở cả 3 site

```sql
SELECT 'KHO_A' AS Site,
       (SELECT COUNT(*) FROM KhoA.dbo.PhieuNhap) AS SoPhieuNhap,
       (SELECT COUNT(*) FROM KhoA.dbo.PhieuXuat) AS SoPhieuXuat
UNION ALL
SELECT 'KHO_B',
       (SELECT COUNT(*) FROM [Mignon\KHO_B].KhoB.dbo.PhieuNhap),
       (SELECT COUNT(*) FROM [Mignon\KHO_B].KhoB.dbo.PhieuXuat)
UNION ALL
SELECT 'KHO_C',
       (SELECT COUNT(*) FROM [Mignon\KHO_C].KhoC.dbo.PhieuNhap),
       (SELECT COUNT(*) FROM [Mignon\KHO_C].KhoC.dbo.PhieuXuat);
```

### Câu 18 ⭐ — Tồn kho toàn hệ thống KHÔNG dùng view (có tên vật tư)

**Thầy hỏi:** "Không dùng view, tự viết câu gộp tồn kho 3 kho kèm tên vật tư."

```sql
SELECT t.MaKho, t.MaVT, v.TenVT, t.SoLuong
FROM (
    SELECT MaKho COLLATE DATABASE_DEFAULT AS MaKho, MaVT COLLATE DATABASE_DEFAULT AS MaVT, SoLuong
      FROM dbo.TonKho
    UNION ALL
    SELECT MaKho COLLATE DATABASE_DEFAULT, MaVT COLLATE DATABASE_DEFAULT, SoLuong
      FROM [Mignon\KHO_B].KhoB.dbo.TonKho
    UNION ALL
    SELECT MaKho COLLATE DATABASE_DEFAULT, MaVT COLLATE DATABASE_DEFAULT, SoLuong
      FROM [Mignon\KHO_C].KhoC.dbo.TonKho
) t
JOIN dbo.VatTu v ON v.MaVT = t.MaVT
ORDER BY t.MaVT, t.MaKho;
```

**Đọc từng dòng:**
- Bên trong ngoặc: gộp 3 mảnh. Cột chữ phải có `COLLATE DATABASE_DEFAULT` (quy tắc ở 0.3).
- `JOIN dbo.VatTu`: lấy tên vật tư từ **bản sao tại máy A**, không phải qua mạng lần nữa. Đó là lợi ích của nhân bản danh mục.

**Kết quả:** 24 dòng.

Thủ tục web đang dùng làm đúng việc này, nhưng tự đọc danh sách kho từ bảng `Kho`:

```sql
EXEC dbo.sp_TonKhoToanHeThong_Site;                 -- tất cả
EXEC dbo.sp_TonKhoToanHeThong_Site @MaVT = 'VT009';  -- một vật tư
```

### Câu 19 — Tên 4 phần khác OPENQUERY thế nào

**Thầy hỏi:** "Có mấy cách viết truy vấn tới máy khác? Khác nhau chỗ nào?"

```sql
-- Cách 1: tên 4 phần - SQL Server máy A tự lập kế hoạch, có thể kéo dữ liệu về rồi mới lọc
SELECT COUNT(*) AS SoDong, SUM(SoLuong) AS Tong FROM [Mignon\KHO_B].KhoB.dbo.TonKho;

-- Cách 2: OPENQUERY - gửi nguyên câu sang máy B, máy B tự tính, chỉ trả về 1 dòng kết quả
SELECT * FROM OPENQUERY([Mignon\KHO_B], 'SELECT COUNT(*) SoDong, SUM(SoLuong) Tong FROM KhoB.dbo.TonKho');
```

**Kết quả:** hai câu ra cùng số: `7 | tổng`.

**Trả lời:** "Tên 4 phần dễ viết, dùng được trong JOIN, UPDATE, giao tác. `OPENQUERY` đẩy toàn bộ việc tính toán sang máy đích, chỉ trả về kết quả, nên ít dữ liệu qua mạng hơn khi lọc hoặc gom nhóm. Nhưng câu lệnh bên trong là chuỗi cố định, khó truyền tham số."

---

## PHẦN 4 — NHÂN BẢN (REPLICATION)

### Câu 20 ⭐ — Ba bản sao danh mục có giống nhau không

**Thầy hỏi:** "Chứng minh danh mục ở 3 máy đang đồng bộ."

```sql
SELECT 'A' AS Site, COUNT(*) AS SoVatTu, CHECKSUM_AGG(BINARY_CHECKSUM(MaVT, TenVT, DonGia)) AS VanTay FROM dbo.VatTu
UNION ALL
SELECT 'B', COUNT(*), CHECKSUM_AGG(BINARY_CHECKSUM(MaVT, TenVT, DonGia)) FROM [Mignon\KHO_B].KhoB.dbo.VatTu
UNION ALL
SELECT 'C', COUNT(*), CHECKSUM_AGG(BINARY_CHECKSUM(MaVT, TenVT, DonGia)) FROM [Mignon\KHO_C].KhoC.dbo.VatTu;
```

**Đọc từng dòng:** `BINARY_CHECKSUM(...)` tính một con số "vân tay" cho mỗi dòng. `CHECKSUM_AGG` gộp vân tay của cả bảng. Chỉ cần một ô khác nhau là vân tay đổi.

> ⚠️ Phải dùng `BINARY_CHECKSUM`, **không dùng `CHECKSUM`**. `CHECKSUM` tính chuỗi theo collation, mà máy GiaBinh dùng `Vietnamese_CI_AS`, nên máy C ra số khác dù dữ liệu giống hệt (đã thử trên 3 máy thật ngày 16/12). `BINARY_CHECKSUM` tính trên dữ liệu thô nên không bị ảnh hưởng.

**Kết quả:** 3 dòng cùng `10` vật tư và **cùng một số vân tay**.

**Trả lời:** "Ba vân tay bằng nhau nên ba bản sao giống hệt nhau."

### Câu 21 ⭐ — Sửa ở trung tâm, xem nó chạy xuống kho con

```sql
UPDATE dbo.VatTu SET DonGia = DonGia + 1000 WHERE MaVT = 'VT001';

SELECT 'A' AS Site, DonGia FROM dbo.VatTu WHERE MaVT = 'VT001'
UNION ALL SELECT 'B', DonGia FROM [Mignon\KHO_B].KhoB.dbo.VatTu WHERE MaVT = 'VT001'
UNION ALL SELECT 'C', DonGia FROM [Mignon\KHO_C].KhoC.dbo.VatTu WHERE MaVT = 'VT001';
-- chạy ngay: A đã tăng, B và C chưa. Chờ 15-20 giây chạy lại: cả 3 bằng nhau.

UPDATE dbo.VatTu SET DonGia = DonGia - 1000 WHERE MaVT = 'VT001';   -- trả lại giá cũ
```

**Trả lời:** "Kho A là Publisher kiêm Distributor. Publication `PUB_DanhMuc` gồm 3 bảng `VatTu`, `NhaCungCap`, `Kho`. Kiểu **Transactional Replication**, push, một chiều. Log Reader Agent đọc nhật ký giao tác ở A, đưa vào CSDL `distribution`; Distribution Agent đẩy xuống B và C. Trễ khoảng 15–20 giây."

### Câu 22 — Xem publication và ai đang nhận bản sao

```sql
EXEC sp_helpsubscription;     -- chạy ở KhoA: subscriber là ADMIN-PC\KHO_B, GIABINH\KHO_C
SELECT name, description FROM dbo.syspublications;   -- PUB_DanhMuc
```

### Câu 23 ⭐ — Sửa trực tiếp bản sao ở kho con bị chặn · chạy ở **tab Kho B**

```sql
USE KhoB;
UPDATE dbo.VatTu SET DonGia = 1 WHERE MaVT = 'VT001';
```

**Kết quả:** lỗi **50000** "BẢNG NHÂN BẢN CHỈ ĐỌC…".

**Trả lời:** "Trigger `trg_VatTu_ChiSuaTaiTrungTam` ở B và C chặn sửa danh mục, để chỉ có một nguồn sửa là Kho Trung tâm. Trigger có `NOT FOR REPLICATION` nên không chặn tiến trình nhân bản."

---

## PHẦN 5 — GIAO TÁC CỤC BỘ VÀ GIAO TÁC PHÂN TÁN

### Câu 24 — Nhập kho (giao tác cục bộ)

**Thầy hỏi:** "Nhập 10 bao xi măng VT001 vào kho A bằng thủ tục."

```sql
DECLARE @ct dbo.ChiTietVatTu_Type, @pn CHAR(7);
INSERT INTO @ct (MaVT, SoLuong, DonGia) VALUES ('VT001', 10, 95000);
EXEC dbo.sp_NhapKho @MaNCC = 'NCC01', @NguoiLap = N'Demo', @ChiTiet = @ct, @MaPN = @pn OUTPUT;
SELECT @pn AS MaPhieu;
SELECT * FROM dbo.ChiTietNhap WHERE MaPN = @pn;
SELECT SoLuong FROM dbo.TonKho WHERE MaVT = 'VT001';   -- tăng thêm 10
```

**Đọc từng dòng:**
- `dbo.ChiTietVatTu_Type`: **kiểu bảng** tự định nghĩa, để truyền nhiều dòng chi tiết vào thủ tục một lần.
- `@pn ... OUTPUT`: thủ tục trả mã phiếu mới ra biến này, ví dụ `PNA0005`.
- Bên trong: `BEGIN TRANSACTION` → ghi `PhieuNhap` → ghi `ChiTietNhap` → `MERGE TonKho` (có thì cộng, chưa có thì thêm) → `COMMIT`.

**Trả lời:** "Đây là giao tác **cục bộ** vì chỉ đụng mảnh của kho A, không cần MS DTC."

> Muốn thử mà không đổi dữ liệu: thêm `BEGIN TRAN;` ở đầu và `ROLLBACK;` ở cuối.

### Câu 25 — Xuất quá tồn bị từ chối

```sql
DECLARE @ct dbo.ChiTietVatTu_Type, @px CHAR(7);
INSERT INTO @ct (MaVT, SoLuong, DonGia) VALUES ('VT001', 999999, 95000);
EXEC dbo.sp_XuatKho @NguoiNhan = N'Thử', @NguoiLap = N'Demo', @ChiTiet = @ct, @MaPX = @px OUTPUT;
```

**Kết quả:** lỗi 50000 "KHÔNG ĐỦ TỒN KHO tại KHO_A: VT001 (còn ..., cần 999999)".

**Trả lời:** "Thủ tục đọc tồn kèm khóa `UPDLOCK, HOLDLOCK` rồi mới so. Không đủ thì báo lỗi, giao tác hủy, tồn giữ nguyên."

### Câu 26 ⭐⭐ — Điều chuyển thành công (giao tác phân tán 2PC)

**Thầy hỏi:** "Chuyển 50 VT009 từ kho A sang kho B bằng SQL, rồi chứng minh cả hai máy đều đã ghi."

```sql
-- trước
SELECT MaKho, SoLuong FROM dbo.v_TonKho_ToanHeThong WHERE MaVT = 'VT009';

-- điều chuyển
DECLARE @dc CHAR(6);
EXEC dbo.sp_DieuChuyenVatTu @MaKhoDich = 'KHO_B', @MaVT = 'VT009', @SoLuong = 50,
     @NguoiLap = N'Demo', @MaDC = @dc OUTPUT;
SELECT @dc AS MaPhieu;

-- sau
SELECT MaKho, SoLuong FROM dbo.v_TonKho_ToanHeThong WHERE MaVT = 'VT009';

-- phiếu có ở cả hai máy
SELECT 'Máy A' AS NoiLuu, MaDC, MaKhoNguon, MaKhoDich, SoLuong, TrangThai
  FROM dbo.PhieuDieuChuyen WHERE MaDC = @dc
UNION ALL
SELECT 'Máy B', MaDC COLLATE DATABASE_DEFAULT, MaKhoNguon COLLATE DATABASE_DEFAULT,
       MaKhoDich COLLATE DATABASE_DEFAULT, SoLuong, TrangThai COLLATE DATABASE_DEFAULT
  FROM [Mignon\KHO_B].KhoB.dbo.PhieuDieuChuyen WHERE MaDC = @dc;
```

**Kết quả:**
- Trước `800 / 150 / 420`, sau `750 / 200 / 420`.
- Mã phiếu `DCA001`.
- Phiếu `DCA001 KHO_A → KHO_B 50 HOAN_TAT` có ở **máy A và máy B**.

**Bên trong thủ tục, phải nói được 7 bước:**

| Bước | Làm gì | Ở máy |
|---|---|---|
| Mở | `SET XACT_ABORT ON;` `BEGIN DISTRIBUTED TRANSACTION;` | A |
| B1 | Đọc tồn VT009 `WITH (UPDLOCK, HOLDLOCK)`, kiểm tra đủ 50 | A |
| B2 | Sinh mã phiếu `DCA001` (chữ thứ 3 là kho nguồn nên các site không trùng mã) | A |
| B3 | `UPDATE TonKho SET SoLuong = SoLuong - 50` | A |
| B4 | `INSERT PhieuDieuChuyen ... 'CHO_DUYET'` | A |
| B5 | `UPDATE [Mignon\KHO_B].KhoB.dbo.TonKho SET SoLuong = SoLuong + 50` | **B, qua mạng** |
| B6 | `INSERT [Mignon\KHO_B].KhoB.dbo.PhieuDieuChuyen ... 'HOAN_TAT'` | **B, qua mạng** |
| B7 | Đổi phiếu ở A thành `'HOAN_TAT'` | A |
| Chốt | `COMMIT` → MS DTC chạy **2 pha** | A và B |
| Lỗi | `CATCH`: `IF XACT_STATE() <> 0 ROLLBACK;` `THROW;` | A và B cùng quay lui |

**Trả lời về 2PC:** "Pha 1 **Prepare**: MS DTC hỏi máy A và máy B đã sẵn sàng commit chưa. Pha 2 **Commit**: cả hai sẵn sàng thì cùng commit; một máy không sẵn sàng hoặc mất kết nối thì cả hai cùng rollback. Nên không bao giờ có chuyện kho A đã trừ mà kho B chưa cộng."

Xem mã thủ tục khi thầy hỏi: `EXEC sp_helptext 'dbo.sp_DieuChuyenVatTu';`

### Câu 27 ⭐⭐ — Lỗi giữa chừng thì rollback cả hai máy

**Thầy hỏi:** "Nếu đang chuyển mà mất mạng giữa chừng thì sao? Chứng minh đi."

```sql
SELECT MaKho, SoLuong FROM dbo.v_TonKho_ToanHeThong WHERE MaVT = 'VT009';   -- trước

DECLARE @dc3 CHAR(6);
EXEC dbo.sp_DieuChuyenVatTu @MaKhoDich = 'KHO_B', @MaVT = 'VT009', @SoLuong = 50,
     @GayLoiThuNghiem = 1, @MaDC = @dc3 OUTPUT;                               -- báo lỗi

SELECT MaKho, SoLuong FROM dbo.v_TonKho_ToanHeThong WHERE MaVT = 'VT009';   -- sau: y hệt trước
```

**Kết quả:** lỗi 50000 "LỖI MÔ PHỎNG: mất kết nối tới kho đích giữa chừng", kèm dòng "THẤT BẠI - ĐÃ ROLLBACK TOÀN BỘ". Tồn kho trước và sau **giống hệt**.

**Trả lời:** "`@GayLoiThuNghiem = 1` làm thủ tục báo lỗi **sau bước B4**, tức là kho A đã bị trừ và phiếu đã ghi, nhưng kho B chưa được cộng. Nhờ `XACT_ABORT ON` và giao tác phân tán, MS DTC quay lui toàn bộ: kho A được trả lại, phiếu bị xóa. Không mất đơn vị hàng nào."

### Câu 28 — Không đủ hàng khi điều chuyển

```sql
DECLARE @dc2 CHAR(6);
EXEC dbo.sp_DieuChuyenVatTu @MaKhoDich = 'KHO_B', @MaVT = 'VT009', @SoLuong = 999999, @MaDC = @dc2 OUTPUT;
```

**Kết quả:** lỗi "KHÔNG ĐỦ HÀNG: kho KHO_A chỉ còn ..., cần chuyển 999999". Bị chặn ở bước B1, chưa ghi gì.

> **Học xong Phần 5 nhớ chạy `SQL\07b_ResetDeChupLaiAnh.sql`** để số liệu về 800 / 150 và xóa phiếu điều chuyển.

---

## PHẦN 6 — TƯƠNG TRANH (KHÓA)

Các kịch bản đầy đủ nằm trong `SQL\08_TuongTranh_Concurrency.sql`, chạy ở **tab Kho B với hai cửa sổ**. Mỗi kịch bản: chạy PHẦN 0 để đưa tồn VT001 về 250, F5 cửa sổ trái, trong vòng 15 giây F5 cửa sổ phải. Hai phiên cùng xuất 100.

| Kịch bản | Cơ chế | Cửa sổ 2 thấy gì | Tồn cuối |
|---|---|---|---|
| C1 Mất cập nhật | Đọc không khóa, chờ 15 giây, ghi `@Ton - 100` | chạy ngay | **150** (đúng ra phải 50): mất 100 đơn vị |
| C2 Khóa bi quan | `WITH (UPDLOCK, HOLDLOCK)` khi đọc | **đứng chờ** tới khi phiên 1 xong | **50**, đúng |
| C3 Khóa lạc quan | Đọc kèm `RowVer`, ghi `WHERE RowVer = @Ver` | chạy ngay | phiên ghi sau bị từ chối vì `@@ROWCOUNT = 0` |
| C4 Deadlock | Hai phiên khóa VT001, VT002 theo thứ tự ngược nhau | một phiên nhận **Msg 1205** | tổng hai dòng không đổi |

### Câu 29 — Đang bị khóa thì xem ai giữ khóa

Chạy ở cửa sổ thứ ba trong lúc cửa sổ 2 đang chờ (kịch bản C2):

```sql
SELECT request_session_id, resource_type, request_mode, request_status
FROM sys.dm_tran_locks
WHERE resource_database_id = DB_ID('KhoB');

SELECT session_id, blocking_session_id, wait_type, wait_time
FROM sys.dm_exec_requests
WHERE blocking_session_id <> 0;
```

**Đọc:** `request_mode = U` là khóa cập nhật (UPDLOCK). `request_status = WAIT` là đang chờ. `blocking_session_id` là phiên đang chặn.

**Trả lời:**
- "**Bi quan** khóa ngay khi đọc, người sau phải chờ. **Lạc quan** không khóa, tới lúc ghi mới kiểm tra cột `ROWVERSION`, nếu dòng đã bị người khác đổi thì từ chối."
- "**Deadlock** là hai phiên chờ nhau vòng tròn. SQL Server tự phát hiện, hủy một phiên bằng lỗi 1205; ứng dụng thử lại."

---

## PHẦN 7 — PHÂN QUYỀN VÀ TRIGGER

### Câu 30 ⭐ — Đóng vai nhân viên kho

**Thầy hỏi:** "Chứng minh nhân viên kho không sửa được tồn kho."

```sql
EXECUTE AS USER = 'nv_kho';
SELECT USER_NAME() AS DangLa, COUNT(*) AS SoDong FROM dbo.TonKho;   -- đọc: được
UPDATE dbo.TonKho SET SoLuong = 0 WHERE MaVT = 'VT001';             -- ghi thẳng: lỗi 229
REVERT;                                                             -- LUÔN chạy để trở lại sa
```

**Kết quả:** SELECT ra `nv_kho | 10`. UPDATE báo **Msg 229**: không có quyền UPDATE.

**Trả lời:** "`EXECUTE AS USER` cho phiên làm việc tạm mang quyền của user `nv_kho`. Nhân viên kho được SELECT, được EXECUTE thủ tục nhập/xuất, nhưng bị `DENY INSERT/UPDATE/DELETE` trên bảng."

### Câu 31 — Xem một vai trò có những quyền gì

```sql
SELECT pr.name AS VaiTro, pe.permission_name AS Quyen, pe.state_desc AS KieuCap,
       OBJECT_NAME(pe.major_id) AS DoiTuong
FROM sys.database_permissions pe
JOIN sys.database_principals pr ON pr.principal_id = pe.grantee_principal_id
WHERE pr.name = 'NhanVienKho'
ORDER BY KieuCap, DoiTuong;
```

**Kết quả:** DENY UPDATE/INSERT/DELETE trên `TonKho`, `PhieuNhap`, `PhieuXuat`, `VatTu`, `NhaCungCap`; GRANT SELECT các bảng; GRANT EXECUTE `sp_NhapKho`, `sp_XuatKho`, `sp_TraCuuTonKho`, `sp_CanhBaoTonToiThieu`.

### Câu 32 — Ai thuộc vai trò nào

```sql
SELECT r.name AS VaiTro, m.name AS ThanhVien
FROM sys.database_role_members rm
JOIN sys.database_principals r ON r.principal_id = rm.role_principal_id
JOIN sys.database_principals m ON m.principal_id = rm.member_principal_id
WHERE r.name IN ('NhanVienKho', 'TruongKho', 'BanGiamDoc', 'QuanTriDanhMuc');
```

**Kết quả:** `nv_kho → NhanVienKho`, `truong_kho → TruongKho`, `giam_doc → BanGiamDoc`, `qt_danhmuc → QuanTriDanhMuc`. Vai trò `TruongKho` cũng là thành viên của `NhanVienKho`, tức là kế thừa quyền của nhân viên và có thêm quyền điều chuyển.

| Vai trò | Được | Bị chặn |
|---|---|---|
| `NhanVienKho` | Xem; chạy nhập/xuất | Sửa thẳng bảng |
| `TruongKho` | Như nhân viên + điều chuyển + xem nhật ký | |
| `BanGiamDoc` | Chỉ xem | Ghi tồn kho |
| `QuanTriDanhMuc` | Sửa danh mục (ở KHO_A) | |

### Câu 33 — Danh sách trigger

```sql
SELECT name AS TenTrigger, OBJECT_NAME(parent_id) AS TrenBang, is_not_for_replication
FROM sys.triggers
WHERE parent_class = 1;
```

**Kết quả:** 6 trigger:
- `trg_TonKho_BaoVeManh`: không cho dòng kho khác vào mảnh, không cho đổi `MaKho`.
- `trg_ChiTietNhap_BaoVeManhDanXuat`, `trg_ChiTietXuat_BaoVeManhDanXuat`: chi tiết phải thuộc phiếu có trong mảnh.
- `trg_VatTu_ChiSuaTaiTrungTam`, `trg_NhaCungCap_ChiSuaTaiTrungTam`: bản sao ở B, C chỉ đọc.
- `trg_PhieuNhap_CamXoa`: không cho xóa phiếu nhập đã hoàn tất.

**Trả lời:** "Trigger chặn được cả tài khoản `sa`, khác với phân quyền chỉ chặn user thường."

---

## PHẦN 8 — MÃ LỖI HAY GẶP

| Mã | Nghĩa | Gặp khi |
|---|---|---|
| **547** | Vi phạm CHECK hoặc khóa ngoại | Ghi sai mảnh (câu 10) |
| **229** | Không có quyền | `EXECUTE AS nv_kho` rồi UPDATE (câu 30) |
| **50000** | Lỗi tự ném bằng `RAISERROR`/`THROW` | Trigger bản sao chỉ đọc, không đủ hàng, lỗi mô phỏng |
| **457** | Xung đột collation | `UNION ALL` cột chữ giữa các máy mà quên `COLLATE DATABASE_DEFAULT` |
| **1205** | Bị chọn làm nạn nhân deadlock | File 08 kịch bản C4 |
| **7391 / 8501** | MS DTC chưa cấu hình đúng | Giao tác phân tán khi chưa chạy `CHAY_BAT_MSDTC.bat` |
| **7303 / 53** | Không nối được Linked Server | Máy kia tắt hoặc rớt ZeroTier |

---

## PHẦN 9 — TỰ KIỂM TRA

Hai bạn đố nhau. Người hỏi đọc câu bên trái; người trả lời phải gõ được câu SQL và nói được ý chính. Số trong ngoặc là câu đáp án trong file này.

| # | Thầy hỏi | Ý chính phải nói |
|---|---|---|
| 1 | Chứng minh 3 máy thật (1) | OPENQUERY chạy hàm tại máy đích, ra 3 tên máy |
| 2 | Linked Server trỏ đi đâu (2) | Tên gọi ≠ địa chỉ thật, trong suốt vị trí |
| 3 | Mảnh của kho A (6) | Chỉ có `KHO_A`, tiêu chí `MaKho` |
| 4 | Xem tồn kho B từ máy A (7) | Tên 4 phần |
| 5 | Gộp 3 kho (8) | UNION ALL, tái thiết, 10 + 7 + 7 |
| 6 | Tính tách rời (9) | GROUP BY ... HAVING COUNT(*) > 1 ra rỗng |
| 7 | Ghi sai mảnh (10) | Lỗi 547, `CK_TonKho_Manh` |
| 8 | Phân mảnh dẫn xuất (11) | Nửa nối theo phiếu cha |
| 9 | VT009 ở mỗi kho, tổng (12) | 800 / 150 / 420, tổng 1370 |
| 10 | Thống kê theo kho (13) | GROUP BY MaKho trên view |
| 11 | Thiếu hàng toàn hệ thống (16) | `SoLuong < MucTonToiThieu` |
| 12 | Gộp 3 kho không dùng view (18) | COLLATE DATABASE_DEFAULT + JOIN VatTu tại chỗ |
| 13 | 4 phần khác OPENQUERY (19) | Ai tính toán, bao nhiêu dữ liệu đi qua mạng |
| 14 | Danh mục đồng bộ chưa (20) | CHECKSUM_AGG ba bản bằng nhau |
| 15 | Replication loại gì (21) | Transactional, push, một chiều, 15–20 giây |
| 16 | Sửa danh mục ở kho B (23) | Lỗi 50000, trigger chỉ đọc |
| 17 | Nhập kho bằng thủ tục (24) | Kiểu bảng, giao tác cục bộ, MERGE |
| 18 | Điều chuyển 50 VT009 (26) | DISTRIBUTED TRANSACTION, 7 bước, 2PC |
| 19 | Lỗi giữa chừng (27) | `@GayLoiThuNghiem = 1`, rollback cả hai máy |
| 20 | `XACT_ABORT` để làm gì | Lỗi nào cũng hủy cả giao tác; bắt buộc khi sửa dữ liệu từ xa |
| 21 | Bi quan khác lạc quan (29) | Khóa khi đọc so với kiểm tra `RowVer` khi ghi |
| 22 | Deadlock (29) | Chờ vòng tròn, lỗi 1205, thử lại |
| 23 | Nhân viên kho sửa tồn được không (30) | `EXECUTE AS`, lỗi 229, `REVERT` |
| 24 | Có những trigger gì (33) | 6 trigger, chặn cả `sa` |
| 25 | Vì sao nhân bản danh mục mà không phân mảnh | Đọc nhiều, sửa ít, mọi kho đều cần, JOIN tại chỗ |
| 26 | Có phân mảnh dọc không | Không; bảng ít cột, không có nhóm cột tách theo tần suất truy cập |
| 27 | Thêm kho thứ 4 phải sửa gì | Thêm 1 dòng bảng `Kho` + 1 Linked Server; thủ tục `_Site` tự gộp thêm |
| 28 | Một máy tắt thì sao | Kho khác vẫn chạy nghiệp vụ tại chỗ; chỉ truy vấn đụng máy tắt mới lỗi |
| 29 | Vì sao MS DTC để No Authentication | Ba máy không chung domain; môi trường thật phải vào domain |
| 30 | Web có đăng nhập không | Không; web là phần mềm trạm, phân quyền nằm ở tầng CSDL |
