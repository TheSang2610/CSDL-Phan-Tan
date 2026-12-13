/* Sinh file thuyết trình tóm tắt (PowerPoint) — chạy: node slide.js */
const pptxgen = require('pptxgenjs');
const path = require('path');

const ANH = path.join(__dirname, '..', 'AnhChup');
const OUT = process.env.SLIDE_OUT || path.join(__dirname, '..', 'ThuyetTrinh_Nhom02_QuanLyKhoVatTu.pptx');

const C = { toi: '1F2A33', toi2: '2E3D49', cam: 'F2A541', xanh: '2A9D8F', do: 'D1495B', nen: 'FFFFFF', xam: 'EEF1F4', chu: '1F2A33', mo: '5B6770' };
const HF = 'Cambria', BF = 'Calibri';

const pres = new pptxgen();
pres.layout = 'LAYOUT_16x9'; // 10 x 5.625 in
pres.title = 'Quản lý kho vật tư đa chi nhánh — Nhóm 2';

// ảnh giữ đúng tỉ lệ, căn giữa trong khung (x,y,w,h)
const KT = {
  '2.2_ThietKe/01_DatabaseDiagram_SSMS.png': [1146, 816],
  '3.6_Publication_Replication/05_BangChungDongBo.png': [1912, 931],
  '3.7_KetQua_GiaoTac/01_T1_DieuChuyen_ThanhCong.png': [576, 339],
  '3.7_KetQua_GiaoTac/03_T3_LoiGiuaChung_Rollback.png': [440, 324],
  '3.7_KetQua_GiaoTac/09_HienThi_TonKhoToanHeThong.png': [580, 667],
  '3.8_UngDungTram/04_TonKhoToanHeThong_3MayThat.png': [1800, 989],
  '3.7_KetQua_GiaoTac/07_C4_Deadlock_1205.png': [1365, 593],
};
function anh(s, f, x, y, w, h) {
  const [pw, ph] = KT[f];
  const k = Math.min(w / pw, h / ph), iw = pw * k, ih = ph * k;
  s.addShape(pres.shapes.RECTANGLE, { x: x + (w - iw) / 2 - 0.04, y: y + (h - ih) / 2 - 0.04, w: iw + 0.08, h: ih + 0.08,
    fill: { color: 'FFFFFF' }, line: { color: 'CBD2D9', width: 0.75 } });
  s.addImage({ path: path.join(ANH, f), x: x + (w - iw) / 2, y: y + (h - ih) / 2, w: iw, h: ih });
}

function tieuDe(s, so, chu) {
  s.background = { color: C.nen };
  s.addShape(pres.shapes.OVAL, { x: 0.5, y: 0.38, w: 0.5, h: 0.5, fill: { color: C.cam } });
  s.addText(String(so), { x: 0.5, y: 0.38, w: 0.5, h: 0.5, align: 'center', valign: 'middle', fontFace: HF, fontSize: 16, bold: true, color: C.toi, margin: 0 });
  s.addText(chu, { x: 1.15, y: 0.3, w: 8.4, h: 0.66, fontFace: HF, fontSize: 26, bold: true, color: C.chu, valign: 'middle', margin: 0 });
}
function the(s, x, y, w, h, dau, noi, mau = C.xam, mauDau = C.toi) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: mau }, line: { color: mau }, rectRadius: 0.08 });
  s.addText(dau, { x: x + 0.15, y: y + 0.1, w: w - 0.3, h: 0.36, fontFace: BF, fontSize: 14, bold: true, color: mauDau, margin: 0, valign: 'top' });
  s.addText(noi, { x: x + 0.15, y: y + 0.48, w: w - 0.3, h: h - 0.56, fontFace: BF, fontSize: 11.5, color: C.chu, margin: 0, valign: 'top', paraSpaceAfter: 3 });
}
const dong = (arr) => arr.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < arr.length - 1 } }));

// 1. BÌA ---------------------------------------------------------------------
{
  const s = pres.addSlide(); s.background = { color: C.toi };
  s.addText('ĐỒ ÁN CUỐI KỲ · CƠ SỞ DỮ LIỆU PHÂN TÁN · ĐỀ TÀI 2', { x: 0.6, y: 0.55, w: 8.8, h: 0.35, fontFace: BF, fontSize: 12, color: C.cam, bold: true, charSpacing: 2, margin: 0 });
  s.addText('Quản lý kho vật tư\nđa chi nhánh', { x: 0.6, y: 1.0, w: 6, h: 1.6, fontFace: HF, fontSize: 40, bold: true, color: 'FFFFFF', margin: 0, valign: 'top' });
  s.addText('Hệ CSDL phân tán trên 3 site SQL Server nối qua ZeroTier', { x: 0.6, y: 2.65, w: 6, h: 0.4, fontFace: BF, fontSize: 15, italic: true, color: 'C9D3DB', margin: 0 });
  const tv = [['Nguyễn Thế Sang', 'N23DVCN050 · Trưởng nhóm'], ['Nguyễn Thanh Sang', 'N23DVCN051'], ['Thái Thanh Vũ', 'N23DVCN064'], ['Hoàng Gia Bình', 'N23DVCN007'], ['Nguyễn Minh Khoa', 'N23DVCN030']];
  s.addText('NHÓM 2', { x: 6.9, y: 1.0, w: 2.6, h: 0.35, fontFace: BF, fontSize: 13, bold: true, color: C.cam, margin: 0 });
  tv.forEach(([t, m], i) => s.addText([{ text: t, options: { bold: true, breakLine: true } }, { text: m, options: { fontSize: 10, color: 'AEB9C2' } }],
    { x: 6.9, y: 1.4 + i * 0.5, w: 2.7, h: 0.48, fontFace: BF, fontSize: 12.5, color: 'FFFFFF', margin: 0, valign: 'top' }));
  s.addText('GVHD: ThS. Phan Nghĩa Hiệp  ·  PTIT TP.HCM  ·  12/2026', { x: 0.6, y: 4.75, w: 8.8, h: 0.35, fontFace: BF, fontSize: 12, color: 'AEB9C2', margin: 0 });
}

// 2. BÀI TOÁN ----------------------------------------------------------------
{
  const s = pres.addSlide(); tieuDe(s, 1, 'Vì sao phải dùng CSDL phân tán?');
  s.addText('89%', { x: 0.5, y: 1.35, w: 3.2, h: 1.2, fontFace: HF, fontSize: 66, bold: true, color: C.xanh, margin: 0 });
  s.addText('nghiệp vụ hằng ngày chỉ đụng dữ liệu của chính kho đó (khảo sát tần suất truy cập)', { x: 0.5, y: 2.55, w: 3.2, h: 0.8, fontFace: BF, fontSize: 13, color: C.mo, margin: 0, valign: 'top' });
  s.addText(dong([
    'Ba kho ở ba nơi: Trung tâm (Hà Nội), Miền Bắc, Miền Nam — mỗi kho cần chạy được cả khi mạng chập chờn.',
    'Dữ liệu tồn kho, phiếu nhập/xuất → để tại chỗ (phân mảnh ngang theo MaKho).',
    'Danh mục vật tư, nhà cung cấp, kho → đọc nhiều, sửa ít → nhân bản về mọi site.',
    'Điều chuyển hàng giữa hai kho phải "được cả hoặc không được gì" → giao tác phân tán 2PC.',
    'Ban giám đốc cần xem tồn kho toàn hệ thống → truy vấn phân tán qua Linked Server.',
  ]), { x: 4.1, y: 1.3, w: 5.4, h: 3.8, fontFace: BF, fontSize: 14, color: C.chu, paraSpaceAfter: 8, valign: 'top', margin: 0 });
}

// 3. KIẾN TRÚC ---------------------------------------------------------------
{
  const s = pres.addSlide(); tieuDe(s, 2, 'Kiến trúc 3 site');
  const site = [['KHO_A · Kho Trung tâm', 'Máy Mignon · 10.91.229.18', 'Publisher + Distributor', 0.5, C.toi],
                ['KHO_B · Kho Miền Bắc', 'Máy Admin-PC · 10.91.229.252', 'Subscriber', 3.6, C.xanh],
                ['KHO_C · Kho Miền Nam', 'Máy GiaBinh · 10.91.229.121', 'Subscriber', 6.7, C.cam]];
  site.forEach(([t, c, v, x, m]) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.35, w: 2.8, h: 1.35, fill: { color: m }, line: { color: m }, rectRadius: 0.1 });
    s.addText([{ text: t, options: { bold: true, fontSize: 15, breakLine: true } }, { text: c, options: { breakLine: true } }, { text: v, options: { italic: true } }],
      { x: x + 0.15, y: 1.42, w: 2.5, h: 1.2, fontFace: BF, fontSize: 12, color: m === C.cam ? C.toi : 'FFFFFF', margin: 0, valign: 'middle' });
  });
  s.addShape(pres.shapes.LINE, { x: 3.3, y: 2.02, w: 0.3, h: 0, line: { color: C.mo, width: 2, beginArrowType: 'triangle', endArrowType: 'triangle' } });
  s.addShape(pres.shapes.LINE, { x: 6.4, y: 2.02, w: 0.3, h: 0, line: { color: C.mo, width: 2, beginArrowType: 'triangle', endArrowType: 'triangle' } });
  the(s, 0.5, 3.0, 2.8, 2.1, 'Mạng', 'ZeroTier: 3 máy vật lý chung một mạng LAN ảo. TCP/IP cố định cổng, mở tường lửa, MS DTC bật cho giao tác phân tán.');
  the(s, 3.6, 3.0, 2.8, 2.1, 'Liên kết', '6 Linked Server (mỗi site 2) — đồ thị hai chiều, bật rpc, rpc out và remote proc transaction promotion.');
  the(s, 6.7, 3.0, 2.8, 2.1, 'Mô hình', 'Lai: ngang hàng giữa các site (truy vấn chéo), client/server cho đồng bộ danh mục (A phát, B và C nhận).');
}

// 4. PHÂN MẢNH ---------------------------------------------------------------
{
  const s = pres.addSlide(); tieuDe(s, 3, 'Phân mảnh ngang: nguyên thủy + dẫn xuất');
  the(s, 0.5, 1.3, 4.3, 1.65, 'Nguyên thủy — theo MaKho', 'TonKho_i = σ MaKho = \'KHO_i\' (TonKho)\nÁp cho TonKho, PhieuNhap, PhieuXuat.\nCưỡng chế bằng CHECK (MaKho = \'KHO_x\').');
  the(s, 0.5, 3.15, 4.3, 1.95, 'Dẫn xuất — nửa nối theo phiếu', 'ChiTietNhap_i = ChiTietNhap ⋉ PhieuNhap_i\nChiTietXuat_i = ChiTietXuat ⋉ PhieuXuat_i\nChi tiết không có cột MaKho nhưng luôn nằm cùng site với phiếu của nó.');
  [['10 + 7 + 7 = 24', 'dòng tồn kho, khớp toàn cục (đầy đủ)'], ['0', 'dòng trùng giữa các mảnh (tách rời)'], ['Lỗi 547', 'ghi dòng kho khác vào sai mảnh bị chặn']].forEach(([a, b], i) => {
    s.addText(a, { x: 5.2, y: 1.3 + i * 1.27, w: 4.3, h: 0.65, fontFace: HF, fontSize: 30, bold: true, color: [C.xanh, C.toi, C.do][i], margin: 0 });
    s.addText(b, { x: 5.2, y: 1.93 + i * 1.27, w: 4.3, h: 0.4, fontFace: BF, fontSize: 13, color: C.mo, margin: 0 });
  });
}

// 5. NHÂN BẢN ----------------------------------------------------------------
{
  const s = pres.addSlide(); tieuDe(s, 4, 'Nhân bản: Transactional Replication');
  s.addText(dong([
    'Publication PUB_DanhMuc tại KHO_A: VatTu, NhaCungCap, Kho.',
    'Push subscription xuống KHO_B và KHO_C.',
    'Sửa ở KHO_A → hai site kia nhận sau 15–20 giây.',
    'Vân tay CHECKSUM_AGG giống nhau ở cả 3 site.',
    'Trigger chặn sửa trực tiếp bản sao ở Subscriber.',
  ]), { x: 0.5, y: 1.3, w: 3.6, h: 3.8, fontFace: BF, fontSize: 14, color: C.chu, paraSpaceAfter: 8, valign: 'top', margin: 0 });
  anh(s, '3.6_Publication_Replication/05_BangChungDongBo.png', 4.3, 1.3, 5.2, 3.8);
}

// 6. GIAO TÁC PHÂN TÁN -------------------------------------------------------
{
  const s = pres.addSlide(); tieuDe(s, 5, 'Giao tác 2PC: chuyển 50 sản phẩm A → B');
  s.addText('sp_DieuChuyenVatTu · BEGIN DISTRIBUTED TRANSACTION · MS DTC', { x: 0.5, y: 1.05, w: 9, h: 0.3, fontFace: 'Courier New', fontSize: 11, color: C.mo, margin: 0 });
  the(s, 0.5, 1.5, 2.9, 1.6, 'T1 · Thành công', 'KHO_A 800 → 750\nKHO_B 150 → 200\nPhiếu DCA001 ghi ở cả hai site.', 'E3F4F1', C.xanh);
  the(s, 0.5, 3.3, 2.9, 1.8, 'T2, T3 · Thất bại', 'T2: không đủ hàng → từ chối.\nT3: lỗi SAU KHI đã trừ kho nguồn → rollback cả hai site, không mất đơn vị nào.', 'FBE6E9', C.do);
  anh(s, '3.7_KetQua_GiaoTac/01_T1_DieuChuyen_ThanhCong.png', 3.65, 1.5, 2.9, 3.6);
  anh(s, '3.7_KetQua_GiaoTac/03_T3_LoiGiuaChung_Rollback.png', 6.7, 1.5, 2.8, 3.6);
}

// 7. TƯƠNG TRANH -------------------------------------------------------------
{
  const s = pres.addSlide(); tieuDe(s, 6, 'Điều khiển tương tranh: 4 kịch bản');
  const k = [['C1 · Lost update', 'Hai phiên cùng xuất, không khóa → mất đúng 100 đơn vị. Đây là lỗi cần chống.', 'FBE6E9', C.do],
             ['C2 · Khóa bi quan', 'UPDLOCK, HOLDLOCK → phiên sau chờ ~13 giây, kết quả đúng.', 'E3F4F1', C.xanh],
             ['C3 · Khóa lạc quan', 'Cột ROWVERSION → phiên thua bị từ chối, không ghi đè.', 'E3F4F1', C.xanh],
             ['C4 · Deadlock', 'SQL Server chọn nạn nhân, Msg 1205; dữ liệu vẫn nhất quán.', 'FDF1DE', '9A6700']];
  k.forEach(([a, b, m, md], i) => the(s, 0.5 + (i % 2) * 2.3, 1.3 + Math.floor(i / 2) * 1.95, 2.15, 1.8, a, b, m, md));
  anh(s, '3.7_KetQua_GiaoTac/07_C4_Deadlock_1205.png', 5.25, 1.3, 4.25, 3.75);
}

// 8. TRUY VẤN PHÂN TÁN -------------------------------------------------------
{
  const s = pres.addSlide(); tieuDe(s, 7, 'Truy vấn phân tán & trong suốt vị trí');
  anh(s, '3.7_KetQua_GiaoTac/09_HienThi_TonKhoToanHeThong.png', 0.5, 1.2, 3.6, 3.95);
  s.addText('v_TonKho_ToanHeThong', { x: 4.4, y: 1.3, w: 5.1, h: 0.4, fontFace: 'Courier New', fontSize: 15, bold: true, color: C.toi, margin: 0 });
  s.addText('Mảnh tại chỗ UNION ALL hai mảnh ở xa qua Linked Server — người dùng thấy một bảng duy nhất.', { x: 4.4, y: 1.75, w: 5.1, h: 0.7, fontFace: BF, fontSize: 13, color: C.mo, margin: 0, valign: 'top' });
  s.addText(dong([
    'Kiểm tra tồn kho toàn hệ thống: 24 dòng từ 3 máy.',
    'Thống kê giá trị tồn, cảnh báo thiếu hàng theo kho.',
    'So sánh truy vấn 4 phần tên với OPENQUERY (đẩy lọc về site xa).',
    'sp_TonKhoToanHeThong: SQL động, lọc theo mã vật tư ở mọi site.',
  ]), { x: 4.4, y: 2.6, w: 5.1, h: 2.5, fontFace: BF, fontSize: 14, color: C.chu, paraSpaceAfter: 8, valign: 'top', margin: 0 });
}

// 9. BẢO VỆ & ỨNG DỤNG -------------------------------------------------------
{
  const s = pres.addSlide(); tieuDe(s, 8, 'Phần mềm trạm chạy trên 3 máy thật');
  anh(s, '3.8_UngDungTram/04_TonKhoToanHeThong_3MayThat.png', 0.5, 1.2, 5.6, 3.95);
  the(s, 6.35, 1.2, 3.15, 1.85, 'Ứng dụng web (Node.js)', 'Mỗi kho một trạm. Mọi thao tác ghi gọi thủ tục có sẵn. Thanh trạng thái báo máy nào online/offline mỗi 10 giây.');
  the(s, 6.35, 3.25, 3.15, 1.9, 'Bảo vệ 3 lớp', 'CHECK ở tầng dữ liệu · 6 trigger (chặn xóa chứng từ đã hoàn tất, chặn sửa bản sao) · 4 vai trò phân quyền.');
}

// 10. KẾT LUẬN ---------------------------------------------------------------
{
  const s = pres.addSlide(); s.background = { color: C.toi };
  s.addText('Kết quả', { x: 0.6, y: 0.45, w: 8.8, h: 0.7, fontFace: HF, fontSize: 32, bold: true, color: 'FFFFFF', margin: 0 });
  const kq = [['Phân mảnh', 'ngang nguyên thủy + dẫn xuất'], ['Replication', 'transactional, 15–20 s'], ['Distributed transaction', '2PC qua MS DTC, rollback sạch'],
              ['Concurrency', '4 kịch bản, cả deadlock'], ['Distributed query', 'view + Linked Server + OPENQUERY'], ['Bonus', 'phần mềm trạm trên 3 máy thật']];
  kq.forEach(([a, b], i) => {
    const x = 0.6 + (i % 3) * 3.0, y = 1.4 + Math.floor(i / 3) * 1.5;
    s.addShape(pres.shapes.OVAL, { x, y: y + 0.05, w: 0.38, h: 0.38, fill: { color: C.cam } });
    s.addText('✓', { x, y: y + 0.05, w: 0.38, h: 0.38, align: 'center', valign: 'middle', fontFace: BF, fontSize: 14, bold: true, color: C.toi, margin: 0 });
    s.addText([{ text: a, options: { bold: true, fontSize: 15, color: 'FFFFFF', breakLine: true } }, { text: b, options: { fontSize: 12, color: 'C9D3DB' } }],
      { x: x + 0.5, y, w: 2.35, h: 1.1, fontFace: BF, margin: 0, valign: 'top' });
  });
  s.addText('Hướng phát triển: đăng nhập theo vai trò trên giao diện · tách Distributor ra máy riêng · tự thử lại khi gặp lỗi 1205.', { x: 0.6, y: 4.65, w: 8.8, h: 0.5, fontFace: BF, fontSize: 12, italic: true, color: C.cam, margin: 0 });
}

pres.writeFile({ fileName: OUT }).then(f => console.log('Da tao: ' + f));
