/* ============================================================================
   PHẦN MỀM ỨNG DỤNG CHO CÁC TRẠM — máy chủ ứng dụng
   ----------------------------------------------------------------------------
   Đây là tầng giữa (back end) trong mô hình ba tầng đã trình bày ở Chương II:

        Trình duyệt  ──HTTP──>  Node.js  ──TDS──>  SQL Server của site này
                                   │
                                   └── Linked Server ──> hai site còn lại

   Mọi thao tác ghi đều gọi THỦ TỤC đã có sẵn trong cơ sở dữ liệu, không viết
   câu INSERT/UPDATE trực tiếp. Lý do: thủ tục mới là nơi đặt giao tác, khoá và
   kiểm tra tồn kho. Nếu ứng dụng ghi thẳng vào bảng thì toàn bộ lớp bảo vệ đó
   bị đi vòng, và vai trò NhanVienKho cũng không có quyền ghi thẳng.
   ============================================================================ */
const express = require('express');
const sql = require('mssql');
const path = require('path');
const crypto = require('crypto');
const { CAC_SITE, cong } = require('./cauhinh');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'giaodien')));

/* Mỗi kho một bể kết nối, mở khi có người đăng nhập kho đó lần đầu. */
const BE = {};
function layBe(ma) {
  return BE[ma] ??= new sql.ConnectionPool(CAC_SITE[ma].csdl).connect()
    .catch(e => { delete BE[ma]; throw e; });   // nối hỏng thì lần sau thử lại
}

/* shortcut: phiên lưu trong RAM, tắt server là phải đăng nhập lại; đủ cho phòng thực hành. */
const PHIEN = new Map();   // mã phiên -> mã kho

/* --- gọi thủ tục / câu lệnh trên CSDL của kho đang đăng nhập ---------------- */
async function truyVan(yc, cauLenh, thamSo = {}) {
  const req = yc.pool.request();
  for (const [ten, gt] of Object.entries(thamSo)) req.input(ten, gt);
  const kq = await req.query(cauLenh);
  return kq.recordset || [];
}

/* Gói các tuyến lại cho gọn: lỗi nào cũng trả JSON, không để Express in ra
   trang HTML mặc định mà giao diện không đọc được.                          */
function tuyen(fn) {
  return async (req, res) => {
    try {
      res.json(await fn(req));
    } catch (e) {
      // Lỗi do thủ tục tự phát ra bằng RAISERROR là lỗi NGHIỆP VỤ, người dùng
      // cần đọc nguyên văn. Lỗi khác là sự cố kỹ thuật.
      res.status(400).json({ loi: e.message, soHieu: e.number || null });
    }
  };
}

/* ---------------------------- ĐĂNG NHẬP ----------------------------------- */

/* Tài khoản quyết định kho: kho_a vào KHO_A, kho_b vào KHO_B... */
app.post('/api/dangnhap', tuyen(async (req) => {
  const { tenDN, matKhau } = req.body || {};
  const maKho = Object.keys(CAC_SITE).find(ma => CAC_SITE[ma].tenDN === String(tenDN || '').trim().toLowerCase());
  const s = CAC_SITE[maKho];
  if (!s || matKhau !== s.matKhau) throw new Error('Sai tên đăng nhập hoặc mật khẩu.');
  try { await layBe(maKho); }
  catch (e) { throw new Error(`Không nối được CSDL ${maKho} - ${s.ten} (${s.csdl.server}:${s.cong}). Máy của kho này đang tắt, chưa bật SQL Server hoặc rớt ZeroTier. Bật lại rồi đăng nhập lại.`); }
  const ma = crypto.randomUUID();
  PHIEN.set(ma, maKho);
  return { phien: ma, maKho };
}));

/* Mọi /api phía sau đều cần phiên: gắn kho và bể kết nối của kho đó vào yêu cầu. */
app.use('/api', async (req, res, next) => {
  const ma = PHIEN.get(req.get('X-Phien'));
  if (!ma) return res.status(401).json({ loi: 'Chưa đăng nhập hoặc phiên đã hết.' });
  try {
    req.ma = ma; req.site = CAC_SITE[ma]; req.pool = await layBe(ma);
    next();
  } catch (e) { res.status(503).json({ loi: `Không nối được CSDL ${ma}: ${e.message}` }); }
});

app.post('/api/dangxuat', (req, res) => { PHIEN.delete(req.get('X-Phien')); res.json({}); });

/* ---------------------------- TRA CỨU ------------------------------------- */

app.get('/api/site', tuyen(async (req) => {
  const [tt] = await truyVan(req, 'EXEC dbo.sp_ThongTinSite');
  return { ...tt, maSite: req.ma, tenMau: req.site.mau };
}));

/* Trạng thái 3 máy: trạm này + mỗi Linked Server. Gọi sp_testlinkedserver song
   song; máy tắt/rớt ZeroTier thì SQL chờ tới ~20 s mới báo lỗi, nên cắt ở 8 s (lần nối đầu có thể mất ~5 s).   */
async function thuLink(yc, ten) {
  const req = yc.pool.request();
  const t0 = Date.now();
  let hen;
  try {
    await Promise.race([
      req.input('ten', ten).query('EXEC sys.sp_testlinkedserver @ten'),
      new Promise((_, loi) => { hen = setTimeout(() => { req.cancel(); loi(new Error('Quá 8 giây không phản hồi')); }, 8000); }),
    ]);
    return { online: true, ms: Date.now() - t0 };
  } catch (e) {
    return { online: false, ms: Date.now() - t0, loi: e.message.split('\n')[0] };
  } finally { clearTimeout(hen); }
}

app.get('/api/ketnoi', tuyen(async (req) => {
  const links = await truyVan(req, `SELECT name, data_source FROM sys.servers WHERE is_linked = 1 ORDER BY name`);
  const ketQua = await Promise.all(links.map(async l => ({
    site: (l.name.toUpperCase().match(/KHO_[ABC]/) || [l.name])[0],
    linkedServer: l.name, diaChi: l.data_source, ...(await thuLink(req, l.name)),
  })));
  // trạm đang chạy: đã trả lời được câu truy vấn này thì chắc chắn online
  return [{ site: req.ma, linkedServer: '(trạm này)', diaChi: req.site.csdl.server + ':' + req.site.cong, online: true, ms: 0, tramNay: true },
          ...ketQua].sort((a, b) => a.site.localeCompare(b.site));
}));

app.get('/api/tonkho', tuyen((req) =>
  truyVan(req, `SELECT t.MaVT, v.TenVT, v.DonViTinh, t.SoLuong, v.DonGia,
                  CAST(t.SoLuong * v.DonGia AS DECIMAL(18,0)) AS GiaTriTon,
                  v.MucTonToiThieu, t.NgayCapNhat,
                  CASE WHEN t.SoLuong < v.MucTonToiThieu THEN 1 ELSE 0 END AS ThieuHang
           FROM   dbo.TonKho t JOIN dbo.VatTu v ON v.MaVT = t.MaVT
           ORDER BY t.MaVT`)));

app.get('/api/tonkho-toanhethong', tuyen((req) =>
  truyVan(req, 'EXEC dbo.sp_TonKhoToanHeThong_Site')));

app.get('/api/vattu', tuyen((req) =>
  truyVan(req, `SELECT v.MaVT, v.TenVT, v.DonViTinh, v.DonGia, v.MucTonToiThieu,
                  v.MaNCC, n.TenNCC
           FROM dbo.VatTu v LEFT JOIN dbo.NhaCungCap n ON n.MaNCC = v.MaNCC
           ORDER BY v.MaVT`)));

app.get('/api/nhacungcap', tuyen((req) =>
  truyVan(req, 'SELECT MaNCC, TenNCC, DiaChi, DienThoai FROM dbo.NhaCungCap ORDER BY MaNCC')));

app.get('/api/khokhac', tuyen((req) => truyVan(req, 'EXEC dbo.sp_KhoKhac')));

app.get('/api/canhbao', tuyen((req) => truyVan(req, 'EXEC dbo.sp_CanhBaoTonToiThieu')));

app.get('/api/lichsu', tuyen((req) => truyVan(req, 'EXEC dbo.sp_LichSuChungTu @SoDong = 25')));

/* ---------------------------- GHI DỮ LIỆU --------------------------------- */

/* Dựng tham số kiểu bảng cho sp_NhapKho và sp_XuatKho. Kiểu này khai báo ở
   file 04, ứng dụng phải dựng đúng thứ tự cột thì SQL Server mới nhận.       */
function bangChiTiet(chiTiet) {
  const tvp = new sql.Table('dbo.ChiTietVatTu_Type');
  tvp.columns.add('MaVT',    sql.Char(5),        { nullable: false });
  tvp.columns.add('SoLuong', sql.Int,            { nullable: false });
  tvp.columns.add('DonGia',  sql.Decimal(14, 0), { nullable: false });
  for (const d of chiTiet) tvp.rows.add(d.maVT, Number(d.soLuong), Number(d.donGia));
  return tvp;
}

app.post('/api/nhapkho', tuyen(async (req) => {
  const { maNCC, nguoiLap, chiTiet } = req.body;
  if (!chiTiet || !chiTiet.length) throw new Error('Phiếu nhập phải có ít nhất một dòng.');

  const r = req.pool.request();
  r.input('MaNCC', sql.Char(5), maNCC);
  r.input('NguoiLap', sql.NVarChar(50), nguoiLap || 'Ứng dụng trạm');
  r.input('ChiTiet', bangChiTiet(chiTiet));
  r.output('MaPN', sql.Char(7));
  const kq = await r.execute('dbo.sp_NhapKho');
  return { maPhieu: kq.output.MaPN, thongBao: 'Đã nhập kho thành công' };
}));

app.post('/api/xuatkho', tuyen(async (req) => {
  const { nguoiNhan, nguoiLap, chiTiet } = req.body;
  if (!chiTiet || !chiTiet.length) throw new Error('Phiếu xuất phải có ít nhất một dòng.');

  const r = req.pool.request();
  r.input('NguoiNhan', sql.NVarChar(100), nguoiNhan);
  r.input('NguoiLap', sql.NVarChar(50), nguoiLap || 'Ứng dụng trạm');
  r.input('ChiTiet', bangChiTiet(chiTiet));
  r.output('MaPX', sql.Char(7));
  const kq = await r.execute('dbo.sp_XuatKho');
  return { maPhieu: kq.output.MaPX, thongBao: 'Đã xuất kho thành công' };
}));

/* Điều chuyển — nghiệp vụ trọng tâm của đề tài.
   Tham số gayLoi=true bật cờ @GayLoiThuNghiem của thủ tục, khiến giao tác hỏng
   NGAY SAU KHI đã trừ kho nguồn nhưng TRƯỚC KHI cộng cho kho đích. Dùng để
   biểu diễn tính nhất quán: MS DTC phải quay lui cả hai máy chủ.             */
app.post('/api/dieuchuyen', tuyen(async (req) => {
  const { maKhoDich, maVT, soLuong, nguoiLap, ghiChu, gayLoi } = req.body;

  const r = req.pool.request();
  r.input('MaKhoDich', sql.Char(5), maKhoDich);
  r.input('MaVT', sql.Char(5), maVT);
  r.input('SoLuong', sql.Int, Number(soLuong));
  r.input('NguoiLap', sql.NVarChar(50), nguoiLap || 'Ứng dụng trạm');
  r.input('GhiChu', sql.NVarChar(200), ghiChu || null);
  r.input('GayLoiThuNghiem', sql.Bit, gayLoi ? 1 : 0);
  r.output('MaDC', sql.Char(6));
  const kq = await r.execute('dbo.sp_DieuChuyenVatTu');
  return {
    maPhieu: kq.output.MaDC,
    thongBao: `Điều chuyển thành công ${soLuong} đơn vị ${maVT} sang ${maKhoDich}`,
  };
}));

/* Ảnh chụp tồn kho hai site trước/sau khi điều chuyển, để giao diện bày ra
   cạnh nhau cho người xem thấy con số thay đổi.                             */
app.get('/api/anhchup/:maVT', tuyen((req) =>
  truyVan(req, 'EXEC dbo.sp_TonKhoToanHeThong_Site @MaVT = @vt', { vt: req.params.maVT })));

/* ---------------------------- KHỞI ĐỘNG ----------------------------------- */
app.listen(cong, () => {
  console.log('');
  console.log('  ============================================================');
  console.log('   PHẦN MỀM TRẠM — đăng nhập để chọn kho');
  console.log('  ============================================================');
  for (const [ma, s] of Object.entries(CAC_SITE))
    console.log(`   ${ma}  ${s.ten.padEnd(14)} ${s.csdl.server}:${s.cong}  ${s.db}   tài khoản ${s.tenDN} / ${s.matKhau}`);
  console.log('');
  console.log(`   Mở trình duyệt:  http://localhost:${cong}`);
  console.log('   Không nối được kho nào thì màn hình đăng nhập sẽ báo lỗi của kho đó.');
  console.log('');
});
