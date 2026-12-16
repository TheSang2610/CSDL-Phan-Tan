/* Phiên để trong sessionStorage: mỗi tab một phiên, nên 3 tab đăng nhập 3 kho khác nhau được. */
export const layPhien = () => sessionStorage.getItem('phien');
export const datPhien = (p) => (p ? sessionStorage.setItem('phien', p) : sessionStorage.removeItem('phien'));

export async function goi(duongDan, tuyChon = {}) {
  const r = await fetch(duongDan, {
    ...tuyChon,
    headers: { ...tuyChon.headers, 'X-Phien': layPhien() || '' },
  });
  // server.js bản cũ (chưa có đăng nhập) trả trang HTML báo lỗi thay vì JSON
  const d = await r.json().catch(() => {
    throw new Error(`Máy chủ web không trả lời đúng (HTTP ${r.status}). Có thể đang chạy bản cũ: đóng hết cửa sổ đen rồi bấm lại CHAY_3_KHO_MOT_MAY.bat.`);
  });
  if (r.status === 401 && duongDan !== '/api/dangnhap') {
    datPhien(null);
    window.dispatchEvent(new Event('hetphien'));   // App chuyển về màn đăng nhập
  }
  if (!r.ok) throw new Error(d.loi || 'Lỗi không rõ');
  return d;
}

export const guiJson = (duongDan, than) => goi(duongDan, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(than),
});

export const so = (n) => Number(n).toLocaleString('vi-VN');
export const ngay = (v) => v ? new Date(v).toLocaleString('vi-VN', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
}) : '';
