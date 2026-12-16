/* ============================================================================
   CẤU HÌNH PHẦN MỀM TRẠM
   ----------------------------------------------------------------------------
   Một bản phần mềm phục vụ cả ba kho: đăng nhập bằng tài khoản của kho nào
   thì mọi thao tác đi vào CSDL của kho đó (kho_a / kho_b / kho_c,
   mật khẩu 123). Mỗi tab trình duyệt giữ phiên riêng, nên mở 3 tab đăng nhập
   3 kho khác nhau cùng lúc được.

        node server.js                     ->  http://localhost:3000

   Ba file CHAY_KHO_A/B/C.bat vẫn dùng được: SITE chỉ còn quyết định cổng
   (3001/3002/3003) và địa chỉ DIACHI áp cho kho nào.

   ----------------------------------------------------------------------------
   KHI BA SITE NẰM TRÊN BA MÁY THẬT

   Đặt địa chỉ IP ảo ZeroTier của từng kho, ví dụ:

        set DIACHI_KHO_B=10.91.229.252&& set DIACHI_KHO_C=10.91.229.121&& node server.js

   Không đặt thì mặc định 'localhost' - đúng cho trường hợp ba thể hiện nằm
   chung một máy.
   ============================================================================ */

const SITE = (process.env.SITE || '').trim().toUpperCase();   // tuỳ chọn; CMD giữ dấu cách trước &&

/* Mỗi kho một tài khoản đăng nhập. Đăng nhập kho nào thì phần mềm nối vào CSDL của kho đó.
   shortcut: mật khẩu để thẳng trong code cho phòng thực hành; triển khai thật phải băm và lưu trong CSDL. */
const CAC_SITE = {
  KHO_A: { db: 'KhoA', cong: 1440, ten: 'Kho Trung tâm',  mau: '#1f6feb', tenDN: 'kho_a', matKhau: '123' },
  KHO_B: { db: 'KhoB', cong: 1441, ten: 'Kho Miền Bắc',   mau: '#1a7f37', tenDN: 'kho_b', matKhau: '123' },
  KHO_C: { db: 'KhoC', cong: 1442, ten: 'Kho Miền Nam',   mau: '#9a6700', tenDN: 'kho_c', matKhau: '123' },
};

if (SITE && !CAC_SITE[SITE]) {
  console.error(`\n  SITE='${SITE}' không hợp lệ. Chỉ nhận KHO_A, KHO_B hoặc KHO_C.\n`);
  process.exit(1);
}

/* Địa chỉ SQL Server của từng kho: DIACHI_KHO_B=10.91.229.252 ...
   Biến DIACHI cũ vẫn dùng được, áp cho kho đặt ở SITE. Không đặt thì 'localhost'. */
for (const [ma, s] of Object.entries(CAC_SITE)) {
  s.csdl = {
    server: (process.env['DIACHI_' + ma] || (ma === SITE && process.env.DIACHI) || 'localhost').trim(),
    port: s.cong,
    database: s.db,
    user: process.env.TAIKHOAN || 'sa',
    password: process.env.MATKHAU || '123',
    options: {
      // Lab không có chứng chỉ do CA cấp nên phải chấp nhận chứng chỉ tự ký.
      // Môi trường thật thì dùng chứng chỉ hợp lệ và bỏ dòng trustServerCertificate.
      encrypt: false,
      trustServerCertificate: true,
      enableArithAbort: true,
      // Cột thời gian lưu giờ máy (SYSDATETIME). Mặc định mssql coi là UTC nên trình duyệt cộng thêm 7 tiếng.
      useUTC: false,
    },
    pool: { max: 10, min: 0, idleTimeoutMillis: 30000 },
    requestTimeout: 60000,   // giao tác phân tán qua mạng ảo có thể chậm
    connectionTimeout: 8000, // máy kho tắt thì báo lỗi sau 8 s thay vì 15 s; lần nối đầu qua ZeroTier mất ~5 s
  };
}

module.exports = {
  CAC_SITE,
  cong: Number(process.env.PORT) || (SITE ? 3000 + SITE.charCodeAt(4) - 64 : 3000),
};
