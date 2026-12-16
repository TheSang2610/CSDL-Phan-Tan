/* Các mục (tab) của phần mềm trạm. Mọi thao tác ghi đều gọi thủ tục trong CSDL qua server.js. */
import { useEffect, useState } from 'react';
import { goi, guiJson, so, ngay } from './api.js';
import { Bao, Bang } from './ChungCu.jsx';

/* ------------------------------- tổng quan -------------------------------- */
export function TongQuan({ lamMoi }) {
  const [ds, setDs] = useState(null);
  const [cb, setCb] = useState([]);
  const [loi, setLoi] = useState('');

  useEffect(() => {
    Promise.all([goi('/api/tonkho'), goi('/api/canhbao')])
      .then(([a, b]) => { setDs(a); setCb(b); setLoi(''); })
      .catch(e => setLoi(e.message));
  }, [lamMoi]);

  return (
    <>
      <h2>Tồn kho tại trạm này</h2>
      <p className="dan">Đây là <b>mảnh dữ liệu</b> của riêng kho này. Ràng buộc kiểm tra
        ở tầng cơ sở dữ liệu không cho phép một dòng của kho khác lọt vào đây.</p>
      {loi && <Bao loai="loi" tieuDe="Không tải được tồn kho">{loi}</Bao>}
      {cb.length
        ? <Bao loai="loi" tieuDe={`${cb.length} vật tư đang dưới mức tồn tối thiểu`}>
            {cb.map(x => `${x.MaVT} ${x.TenVT}: còn ${so(x.TonHienCo)}, cần ${so(x.MucTonToiThieu)} (thiếu ${so(x.ThieuHut)})`).join(' · ')}
          </Bao>
        : ds && <Bao loai="ok" tieuDe="Mọi vật tư đều trên mức tồn tối thiểu" />}
      {ds && <Bang cot={[
        { ten: 'Mã', khoa: 'MaVT' },
        { ten: 'Tên vật tư', khoa: 'TenVT' },
        { ten: 'ĐVT', khoa: 'DonViTinh' },
        { ten: 'Tồn', so: true, hien: d => so(d.SoLuong) },
        { ten: 'Tối thiểu', so: true, hien: d => so(d.MucTonToiThieu) },
        { ten: 'Đơn giá', so: true, hien: d => so(d.DonGia) },
        { ten: 'Giá trị tồn', so: true, hien: d => so(d.GiaTriTon) },
        { ten: 'Cập nhật', hien: d => ngay(d.NgayCapNhat) },
      ]} dong={ds} lopDong={d => d.ThieuHang ? 'thieu' : ''} />}
    </>
  );
}

/* --------------------------- toàn hệ thống -------------------------------- */
export function ToanHeThong({ hien, maKho }) {
  const [kq, setKq] = useState(null);   // { ds } | { loi }
  const tai = () => {
    setKq(null);
    goi('/api/tonkho-toanhethong').then(ds => setKq({ ds })).catch(e => setKq({ loi: e.message }));
  };
  useEffect(() => { if (hien) tai(); }, [hien]);

  const tong = kq?.ds ? kq.ds.reduce((a, b) => a + Number(b.GiaTriTon || 0), 0) : 0;
  return (
    <>
      <h2>Tồn kho toàn hệ thống</h2>
      <p className="dan">Dữ liệu gộp từ <b>cả ba site</b>. Site tại chỗ đọc thẳng, hai site
        kia đi qua Linked Server. Người dùng nhìn thấy một bảng duy nhất mà không cần
        biết dữ liệu nằm ở máy nào — đó là <b>trong suốt phân mảnh</b>.</p>
      <button className="nut" onClick={tai}>Tải lại</button>
      {!kq && <Bao loai="tin" tieuDe="Đang gộp dữ liệu ba site…" />}
      {kq?.loi && <Bao loai="loi" tieuDe="Không gộp được dữ liệu ba site">
        {kq.loi}<br />Kiểm tra Linked Server và xem hai site kia có đang chạy không.</Bao>}
      {kq?.ds && <>
        <Bang cot={[
          { ten: 'Kho', khoa: 'TenKho' },
          { ten: 'Mã kho', khoa: 'MaKho' },
          { ten: 'Mã VT', khoa: 'MaVT' },
          { ten: 'Tên vật tư', khoa: 'TenVT' },
          { ten: 'Tồn', so: true, hien: d => so(d.SoLuong) },
          { ten: 'Tối thiểu', so: true, hien: d => so(d.MucTonToiThieu) },
          { ten: 'Giá trị tồn', so: true, hien: d => so(d.GiaTriTon) },
          { ten: 'Tình trạng', hien: d => d.ThieuHang
              ? <span className="the-nho the-do">Thiếu hàng</span>
              : <span className="the-nho the-xanh">Đủ</span> },
        ]} dong={kq.ds} lopDong={d => d.MaKho === maKho ? 'site-nay' : ''} />
        <p className="ghichu">{kq.ds.length} dòng từ ba site · tổng giá trị tồn <b>{so(tong)}</b> đồng
          · dòng nền xanh là dữ liệu của chính trạm này.</p>
      </>}
    </>
  );
}

/* ------------------------- dòng chi tiết phiếu ---------------------------- */
let soDong = 0;
const dongMoi = (vt) => ({ id: ++soDong, maVT: vt[0]?.MaVT || '', soLuong: 10, donGia: vt[0]?.DonGia || 0 });

function DongChiTiet({ vt, dong, setDong, coDonGia }) {
  const sua = (id, thayDoi) => setDong(dong.map(d => d.id === id ? { ...d, ...thayDoi } : d));
  return (
    <>
      {dong.map(d => (
        <div className="dong-ct" key={d.id}>
          <label>Vật tư
            {/* đổi vật tư thì đơn giá nhảy theo danh mục, đỡ phải gõ tay */}
            <select value={d.maVT} onChange={e => sua(d.id, { maVT: e.target.value,
              donGia: vt.find(v => v.MaVT === e.target.value)?.DonGia ?? 0 })}>
              {vt.map(v => <option key={v.MaVT} value={v.MaVT}>{v.MaVT} — {v.TenVT}</option>)}
            </select>
          </label>
          <label>Số lượng<input type="number" min="1" value={d.soLuong} onChange={e => sua(d.id, { soLuong: e.target.value })} /></label>
          <label>Đơn giá<input type="number" min="0" value={d.donGia} readOnly={!coDonGia}
            onChange={e => sua(d.id, { donGia: e.target.value })} /></label>
          <button type="button" className="xoa" title="Xoá dòng" onClick={() => setDong(dong.filter(x => x.id !== d.id))}>✕</button>
        </div>
      ))}
      <button type="button" className="nut phu-nut" onClick={() => setDong([...dong, dongMoi(vt)])}>+ Thêm dòng</button>
    </>
  );
}

const chiTiet = (dong) => dong.map(({ maVT, soLuong, donGia }) => ({ maVT, soLuong, donGia }));

/* ------------------------------- nhập kho --------------------------------- */
export function NhapKho({ vt, ncc, xong }) {
  const [maNCC, setMaNCC] = useState(ncc[0]?.MaNCC || '');
  const [nguoiLap, setNguoiLap] = useState('Nhân viên kho');
  const [dong, setDong] = useState(() => [dongMoi(vt)]);
  const [kq, setKq] = useState(null);

  const gui = async (e) => {
    e.preventDefault();
    setKq({ loai: 'tin', tieuDe: 'Đang ghi phiếu nhập…' });
    try {
      const r = await guiJson('/api/nhapkho', { maNCC, nguoiLap, chiTiet: chiTiet(dong) });
      setKq({ loai: 'ok', tieuDe: r.thongBao, noi: <>Mã phiếu <code>{r.maPhieu}</code> — tồn kho đã được cộng thêm.</> });
      xong();
    } catch (err) {
      setKq({ loai: 'loi', tieuDe: 'Không ghi được phiếu nhập', noi: err.message });
    }
  };

  return (
    <>
      <h2>Nhập kho</h2>
      <p className="dan">Phiếu nhập được ghi vào mảnh của <b>chính kho này</b>, tồn kho tự
        cộng thêm. Toàn bộ nằm trong một giao tác cục bộ.</p>
      <form className="the" onSubmit={gui}>
        <div className="hang">
          <label>Nhà cung cấp
            <select value={maNCC} onChange={e => setMaNCC(e.target.value)} required>
              {ncc.map(n => <option key={n.MaNCC} value={n.MaNCC}>{n.MaNCC} — {n.TenNCC}</option>)}
            </select>
          </label>
          <label>Người lập phiếu<input value={nguoiLap} onChange={e => setNguoiLap(e.target.value)} required /></label>
        </div>
        <DongChiTiet vt={vt} dong={dong} setDong={setDong} coDonGia />
        <button type="submit" className="nut chinh">Ghi phiếu nhập</button>
      </form>
      {kq && <Bao loai={kq.loai} tieuDe={kq.tieuDe}>{kq.noi}</Bao>}
    </>
  );
}

/* ------------------------------- xuất kho --------------------------------- */
export function XuatKho({ vt, xong }) {
  const [nguoiNhan, setNguoiNhan] = useState('Công trình Nguyễn Văn Cừ');
  const [nguoiLap, setNguoiLap] = useState('Nhân viên kho');
  const [dong, setDong] = useState(() => [dongMoi(vt)]);
  const [kq, setKq] = useState(null);

  const gui = async (e) => {
    e.preventDefault();
    setKq({ loai: 'tin', tieuDe: 'Đang ghi phiếu xuất…' });
    try {
      const r = await guiJson('/api/xuatkho', { nguoiNhan, nguoiLap, chiTiet: chiTiet(dong) });
      setKq({ loai: 'ok', tieuDe: r.thongBao, noi: <>Mã phiếu <code>{r.maPhieu}</code> — tồn kho đã được trừ.</> });
      xong();
    } catch (err) {
      setKq({ loai: 'loi', tieuDe: 'Phiếu xuất bị từ chối',
        noi: <>{err.message}<br />Tồn kho giữ nguyên, giao tác đã được quay lui hoàn toàn.</> });
    }
  };

  return (
    <>
      <h2>Xuất kho</h2>
      <p className="dan">Thủ tục kiểm tra tồn kho trước khi trừ. Xuất quá số đang có sẽ bị
        <b> từ chối và quay lui</b>, không để tồn kho âm.</p>
      <form className="the" onSubmit={gui}>
        <div className="hang">
          <label>Người nhận<input value={nguoiNhan} onChange={e => setNguoiNhan(e.target.value)} required /></label>
          <label>Người lập phiếu<input value={nguoiLap} onChange={e => setNguoiLap(e.target.value)} required /></label>
        </div>
        <DongChiTiet vt={vt} dong={dong} setDong={setDong} coDonGia={false} />
        <button type="submit" className="nut chinh">Ghi phiếu xuất</button>
      </form>
      {kq && <Bao loai={kq.loai} tieuDe={kq.tieuDe}>{kq.noi}</Bao>}
    </>
  );
}

/* ------------------------------ điều chuyển ------------------------------- */
function AnhChup({ nhan, ds, loi, maKho }) {
  if (loi) return <p className="ghichu">{nhan}: không chụp được tồn 3 kho ({loi})</p>;
  return (
    <>
      <h3 style={{ fontSize: 15, margin: '16px 0 6px' }}>{nhan}</h3>
      <Bang cot={[
        { ten: 'Kho', khoa: 'TenKho' },
        { ten: 'Mã kho', khoa: 'MaKho' },
        { ten: 'Vật tư', khoa: 'MaVT' },
        { ten: 'Tồn', so: true, hien: d => so(d.SoLuong) },
      ]} dong={ds} lopDong={d => d.MaKho === maKho ? 'site-nay' : ''} />
    </>
  );
}

export function DieuChuyen({ vt, khoKhac, maKho, xong }) {
  const [khoDich, setKhoDich] = useState(khoKhac[0]?.MaKho || '');
  const [maVT, setMaVT] = useState(vt[0]?.MaVT || '');
  const [soLuong, setSoLuong] = useState(50);
  const [ghiChu, setGhiChu] = useState('Bổ sung do dưới mức tồn tối thiểu');
  const [kq, setKq] = useState(null);
  const [anh, setAnh] = useState([]);
  const [dangChay, setDangChay] = useState(false);

  // Chụp tồn đi qua cả 3 máy: 1 máy rớt mạng thì vẫn phải chạy giao tác A↔đích
  const chup = (nhan) => goi('/api/anhchup/' + maVT)
    .then(ds => ({ nhan, ds })).catch(e => ({ nhan, loi: e.message }));

  const chuyen = async (gayLoi) => {
    setDangChay(true);
    setKq(null);
    const truoc = await chup('Tồn kho TRƯỚC khi điều chuyển');
    setAnh([truoc]);
    setKq({ loai: 'tin', tieuDe: gayLoi ? 'Đang chạy giao tác sẽ hỏng giữa chừng…' : 'Đang chạy giao tác phân tán…' });
    try {
      const r = await guiJson('/api/dieuchuyen', { maKhoDich: khoDich, maVT, soLuong, ghiChu, gayLoi });
      setKq({ loai: 'ok', tieuDe: r.thongBao, noi: <>Phiếu <code>{r.maPhieu}</code> được ghi ở <b>cả hai site</b>.
        Tổng số hàng toàn hệ thống không đổi — rời kho nguồn bao nhiêu thì tới kho đích bấy nhiêu.</> });
    } catch (err) {
      setKq({
        loai: gayLoi ? 'tin' : 'loi',
        tieuDe: gayLoi ? 'Giao tác đã hỏng giữa chừng — đúng như mong đợi' : 'Điều chuyển bị từ chối',
        noi: <><code>{err.message}</code><br /><br />{gayLoi
          ? <>Kho nguồn đã bị trừ và phiếu đã được ghi trước khi lỗi xảy ra, nhưng <b>MS DTC đã quay lui
              cả hai máy chủ</b>. Hai bảng dưới chứng minh điều đó: tồn kho trước và sau y hệt nhau,
              không một đơn vị hàng nào bị mất.</>
          // bị chặn ngay ở bước kiểm tra tồn (UPDLOCK), chưa trừ gì cả
          : <>Giao tác bị hủy ngay ở bước kiểm tra, chưa ghi gì vào hai máy chủ. Hai bảng dưới cho thấy
              tồn kho giữ nguyên.</>}</>,
      });
    }
    setAnh([truoc, await chup('Tồn kho SAU khi điều chuyển')]);
    setDangChay(false);
    xong();
  };

  return (
    <>
      <h2>Điều chuyển vật tư sang kho khác</h2>
      <p className="dan">Nghiệp vụ <b>đụng tới hai cơ sở dữ liệu trên hai máy chủ</b>. Thủ tục
        mở giao tác phân tán, MS DTC làm trọng tài hai pha: chỉ khi cả hai site đều
        báo sẵn sàng thì dữ liệu mới được ghi thật.</p>
      <form className="the" onSubmit={e => { e.preventDefault(); chuyen(false); }}>
        <div className="hang">
          <label>Kho đích
            <select value={khoDich} onChange={e => setKhoDich(e.target.value)} required>
              {khoKhac.map(k => <option key={k.MaKho} value={k.MaKho}>{k.TenKho} ({k.MaKho})</option>)}
            </select>
          </label>
          <label>Vật tư
            <select value={maVT} onChange={e => setMaVT(e.target.value)} required>
              {vt.map(v => <option key={v.MaVT} value={v.MaVT}>{v.MaVT} — {v.TenVT}</option>)}
            </select>
          </label>
          <label>Số lượng<input type="number" min="1" value={soLuong} onChange={e => setSoLuong(e.target.value)} required /></label>
        </div>
        <label>Lý do điều chuyển<input value={ghiChu} onChange={e => setGhiChu(e.target.value)} /></label>
        <div className="hang nut-hang">
          <button type="submit" className="nut chinh" disabled={dangChay}>Điều chuyển</button>
          <button type="button" className="nut nguy" disabled={dangChay} onClick={() => chuyen(true)}>
            Mô phỏng lỗi giữa chừng
          </button>
        </div>
        <p className="ghichu">Nút màu đỏ cố tình cho giao tác hỏng <b>sau khi kho nguồn đã bị
          trừ</b> nhưng trước khi kho đích được cộng. Dùng để chứng minh dữ liệu vẫn
          nhất quán khi sự cố xảy ra giữa chừng.</p>
      </form>
      {kq && <Bao loai={kq.loai} tieuDe={kq.tieuDe}>{kq.noi}</Bao>}
      {anh.map(a => <AnhChup key={a.nhan} {...a} maKho={maKho} />)}
    </>
  );
}

/* ------------------------------ danh mục ---------------------------------- */
export function DanhMuc({ vt, ncc, maKho }) {
  return (
    <>
      <h2>Danh mục vật tư</h2>
      <p className="dan">{maKho === 'KHO_A'
        ? <>Trạm này là <b>Publisher</b>. Danh mục sửa ở đây sẽ được nhân bản xuống hai
            kho còn lại sau khoảng 15–20 giây.</>
        : <>Trạm này là <b>Subscriber</b>. Danh mục ở đây là <b>bản sao chỉ đọc</b> —
            trigger sẽ chặn nếu cố sửa. Muốn đổi thì phải sửa tại Kho Trung tâm.</>}</p>
      <Bang cot={[
        { ten: 'Mã', khoa: 'MaVT' },
        { ten: 'Tên vật tư', khoa: 'TenVT' },
        { ten: 'ĐVT', khoa: 'DonViTinh' },
        { ten: 'Đơn giá', so: true, hien: d => so(d.DonGia) },
        { ten: 'Tồn tối thiểu', so: true, hien: d => so(d.MucTonToiThieu) },
        { ten: 'Nhà cung cấp', khoa: 'TenNCC' },
      ]} dong={vt} />
      <h2 style={{ marginTop: 28 }}>Nhà cung cấp</h2>
      <Bang cot={[
        { ten: 'Mã', khoa: 'MaNCC' },
        { ten: 'Tên nhà cung cấp', khoa: 'TenNCC' },
        { ten: 'Địa chỉ', khoa: 'DiaChi' },
        { ten: 'Điện thoại', khoa: 'DienThoai' },
      ]} dong={ncc} />
    </>
  );
}

/* -------------------------------- lịch sử --------------------------------- */
export function LichSu({ hien }) {
  const [kq, setKq] = useState(null);
  const tai = () => goi('/api/lichsu').then(ds => setKq({ ds })).catch(e => setKq({ loi: e.message }));
  useEffect(() => { if (hien) tai(); }, [hien]);

  return (
    <>
      <h2>Chứng từ gần đây tại trạm này</h2>
      <button className="nut" onClick={tai}>Tải lại</button>
      {kq?.loi && <Bao loai="loi" tieuDe="Không tải được lịch sử">{kq.loi}</Bao>}
      {kq?.ds && <Bang cot={[
        { ten: 'Loại', khoa: 'Loai' },
        { ten: 'Mã chứng từ', khoa: 'MaChungTu' },
        { ten: 'Thời điểm', hien: d => ngay(d.ThoiDiem) },
        { ten: 'Số lượng', so: true, hien: d => so(d.SoLuong || 0) },
        { ten: 'Người lập', khoa: 'NguoiLap' },
        { ten: 'Trạng thái', khoa: 'TrangThai' },
        { ten: 'Ghi chú', khoa: 'GhiChu' },
      ]} dong={kq.ds} />}
    </>
  );
}
