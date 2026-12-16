/* Thành phần dùng chung: hộp thông báo và bảng dữ liệu. */

export function Bao({ loai, tieuDe, children }) {
  return <div className={`bao ${loai}`}><b>{tieuDe}</b>{children}</div>;
}

/* cot: [{ ten, khoa | hien(d), so }]; lopDong(d) trả lớp CSS cho từng dòng */
export function Bang({ cot, dong, lopDong }) {
  if (!dong.length) return <Bao loai="tin" tieuDe="Chưa có dữ liệu" />;
  return (
    <div className="bang-boc">
      <table>
        <thead><tr>{cot.map(c => <th key={c.ten} className={c.so ? 'so' : ''}>{c.ten}</th>)}</tr></thead>
        <tbody>
          {dong.map((d, i) => (
            <tr key={i} className={lopDong ? lopDong(d) : ''}>
              {cot.map(c => <td key={c.ten} className={c.so ? 'so' : ''}>{c.hien ? c.hien(d) : (d[c.khoa] ?? '')}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
