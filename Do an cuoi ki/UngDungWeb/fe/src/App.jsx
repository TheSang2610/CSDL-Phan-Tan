/* Phần mềm trạm: đăng nhập tài khoản kho nào thì làm việc với CSDL của kho đó. */
import { useEffect, useState } from 'react';
import { goi, guiJson, layPhien, datPhien } from './api.js';
import { Bao } from './ChungCu.jsx';
import { TongQuan, ToanHeThong, NhapKho, XuatKho, DieuChuyen, DanhMuc, LichSu } from './CacMuc.jsx';

export default function App() {
  const [phien, setPhien] = useState(layPhien);

  useEffect(() => {
    const het = () => setPhien(null);
    window.addEventListener('hetphien', het);
    return () => window.removeEventListener('hetphien', het);
  }, []);

  const dangXuat = async () => {
    try { await goi('/api/dangxuat', { method: 'POST' }); } catch { /* phiên đã hết cũng được */ }
    datPhien(null);
    setPhien(null);
  };

  if (!phien) return <DangNhap xong={(p) => { datPhien(p); setPhien(p); }} />;
  return <Tram key={phien} dangXuat={dangXuat} />;   // key: đổi phiên là dựng lại sạch toàn bộ trạm
}

/* ------------------------------ đăng nhập --------------------------------- */
function DangNhap({ xong }) {
  const [tenDN, setTenDN] = useState('');
  const [matKhau, setMatKhau] = useState('');
  const [kq, setKq] = useState(null);

  useEffect(() => {
    document.title = 'Đăng nhập — Phần mềm trạm';
    document.documentElement.style.removeProperty('--mau-site');
  }, []);

  const gui = async (e) => {
    e.preventDefault();
    setKq({ loai: 'tin', tieuDe: 'Đang nối CSDL của kho…' });
    try {
      xong((await guiJson('/api/dangnhap', { tenDN, matKhau })).phien);
    } catch (err) {
      setKq({ loai: 'loi', tieuDe: 'Không đăng nhập được', noi: err.message });
    }
  };

  return (
    <div id="manDangNhap">
      <form id="formDangNhap" className="the" onSubmit={gui}>
        <h2>Đăng nhập phần mềm trạm</h2>
        <label>Tên đăng nhập
          <input value={tenDN} onChange={e => setTenDN(e.target.value)} autoComplete="username" autoFocus required />
        </label>
        <label>Mật khẩu
          <input type="password" value={matKhau} onChange={e => setMatKhau(e.target.value)} autoComplete="current-password" required />
        </label>
        <button type="submit" className="nut chinh" disabled={kq?.loai === 'tin'}>Đăng nhập</button>
        {kq && <Bao loai={kq.loai} tieuDe={kq.tieuDe}>{kq.noi}</Bao>}
        <p className="ghichu">Tài khoản thử: kho_a / kho_b / kho_c, mật khẩu 123. Mỗi tab giữ phiên riêng.</p>
      </form>
    </div>
  );
}

/* ------------------------------ trạm làm việc ----------------------------- */
const CAC_TAB = [
  ['tongquan', 'Tổng quan'], ['toanhethong', 'Tồn kho toàn hệ thống'], ['nhap', 'Nhập kho'],
  ['xuat', 'Xuất kho'], ['dieuchuyen', 'Điều chuyển'], ['danhmuc', 'Danh mục'], ['lichsu', 'Lịch sử'],
];

function Tram({ dangXuat }) {
  const [duLieu, setDuLieu] = useState(null);   // { site, vt, ncc, khoKhac }
  const [loi, setLoi] = useState('');
  const [tab, setTab] = useState('tongquan');
  const [lamMoi, setLamMoi] = useState(0);
  const xong = () => setLamMoi(n => n + 1);   // ghi xong thì tải lại tồn kho

  useEffect(() => {
    Promise.all([goi('/api/site'), goi('/api/vattu'), goi('/api/nhacungcap'), goi('/api/khokhac')])
      .then(([site, vt, ncc, khoKhac]) => {
        document.documentElement.style.setProperty('--mau-site', site.tenMau);
        document.title = `${site.MaKho} — Phần mềm trạm`;
        setDuLieu({ site, vt, ncc, khoKhac });
      })
      .catch(e => setLoi(e.message));
  }, []);

  if (loi) return (
    <div style={{ padding: 40 }}>
      <h2 style={{ color: '#b42318' }}>Không nối được cơ sở dữ liệu</h2>
      <p>{loi}</p>
      <p>Xem thông báo trong cửa sổ dòng lệnh đang chạy máy chủ ứng dụng.</p>
      <button className="nut" onClick={dangXuat}>Đăng nhập kho khác</button>
    </div>
  );
  if (!duLieu) return <div style={{ padding: 40 }}><Bao loai="tin" tieuDe="Đang nối cơ sở dữ liệu…" /></div>;

  const { site, vt, ncc, khoKhac } = duLieu;
  // Mọi mục đều dựng sẵn và chỉ ẩn/hiện, nên chuyển tab không mất dữ liệu đang gõ.
  const muc = (id, noiDung) => <section className={'muc' + (tab === id ? ' hien' : '')}>{noiDung}</section>;

  return (
    <>
      <header id="dinh">
        <div className="vach">
          <div>
            <div className="nhan">TRẠM ĐANG LÀM VIỆC</div>
            <h1>{site.TenKho}  ·  {site.MaKho}</h1>
            <div className="phu">{site.DiaChi}</div>
          </div>
          <div className="thongso">
            <div><span>Máy chủ</span><b>{site.MayChu}</b></div>
            <div><span>Cơ sở dữ liệu</span><b>{site.CSDL}</b></div>
            <div><span>Giao thức</span><b>{site.GiaoThuc}{site.Cong ? ' : ' + site.Cong : ''}</b></div>
            <div><span>Dòng tồn kho</span><b>{site.SoDongTonKho}</b></div>
          </div>
          <button type="button" className="nut doikho" onClick={dangXuat}>Đăng xuất / đổi kho</button>
        </div>
        <KetNoi />
      </header>

      <nav id="thanhTab">
        {CAC_TAB.map(([id, ten]) => (
          <button key={id} className={'tab' + (tab === id ? ' hoatdong' : '')} data-muc={id} onClick={() => setTab(id)}>{ten}</button>
        ))}
      </nav>

      <main>
        {muc('tongquan', <TongQuan lamMoi={lamMoi} />)}
        {muc('toanhethong', <ToanHeThong hien={tab === 'toanhethong'} maKho={site.MaKho} />)}
        {muc('nhap', <NhapKho vt={vt} ncc={ncc} xong={xong} />)}
        {muc('xuat', <XuatKho vt={vt} xong={xong} />)}
        {muc('dieuchuyen', <DieuChuyen vt={vt} khoKhac={khoKhac} maKho={site.MaKho} xong={xong} />)}
        {muc('danhmuc', <DanhMuc vt={vt} ncc={ncc} maKho={site.MaKho} />)}
        {muc('lichsu', <LichSu hien={tab === 'lichsu'} />)}
      </main>

      <footer>Đồ án môn học Cơ sở dữ liệu phân tán — Quản lý kho vật tư đa chi nhánh · Nhóm 2</footer>
    </>
  );
}

/* ------------------- trạng thái kết nối 3 máy (10 s/lần) ------------------- */
function KetNoi() {
  const [kq, setKq] = useState(null);   // { ds, luc } | { loi }

  useEffect(() => {
    const tai = () => goi('/api/ketnoi')
      .then(ds => setKq({ ds, luc: new Date().toLocaleTimeString('vi-VN') }))
      .catch(e => setKq({ loi: e instanceof TypeError
        // fetch hỏng = server.js đã tắt; lỗi khác = SQL tại chỗ báo lỗi
        ? 'Server web đã tắt (cửa sổ đen của file .bat) — chưa kiểm tra được 3 kho. Chạy lại file .bat, trang tự hồi phục sau 10 giây'
        : 'Không kiểm tra được kết nối: ' + e.message }));
    tai();
    const hen = setInterval(tai, 10000);
    return () => clearInterval(hen);
  }, []);

  return (
    <div className="ketnoi" title="Tự kiểm tra lại mỗi 10 giây bằng sp_testlinkedserver">
      {!kq && 'Đang kiểm tra kết nối 3 máy…'}
      {kq?.loi && <span className="may off"><i />{kq.loi}</span>}
      {kq?.ds && <>
        <b>{kq.ds.filter(x => x.online).length}/{kq.ds.length} máy online</b>
        {kq.ds.map(x => (
          <span key={x.site} className={'may ' + (x.online ? 'on' : 'off')} title={`${x.linkedServer} → ${x.diaChi}${x.loi ? '\n' + x.loi : ''}`}>
            <i />{x.site}{x.tramNay ? ' (trạm này)' : ''} · {x.online ? `ONLINE ${x.ms} ms` : 'OFFLINE'}
            <small>{x.diaChi}</small>
          </span>
        ))}
        <small>cập nhật {kq.luc}</small>
      </>}
    </div>
  );
}
