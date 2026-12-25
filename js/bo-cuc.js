/* Từ các chữ có vị trí (máy đọc trên ảnh, hoặc lấy từ PDF) dựng lại đoạn, hai cột, bảng. Không đụng DOM.
 * Chữ: { s, x0, y0, x1, y1, …thông tin kèm theo được giữ nguyên }. Ra danh sách khối:
 * { can: 'giua'|'deu'|'trai', tu: [chữ] }  ·  { cot: [[đoạn], [đoạn]] } hai cột không viền  ·  { bang: [[ô: [chữ]]] } */
const giua = (a, k) => a.slice().sort((x, y) => x - y)[Math.floor(a.length * k)] || 0;
const hop = (ds, d) => Object.assign(d, { x0: Math.min(...ds.map(v => v.x0)), y0: Math.min(...ds.map(v => v.y0)), x1: Math.max(...ds.map(v => v.x1)), y1: Math.max(...ds.map(v => v.y1)) });
/** Quốc hiệu nằm sát tên cơ quan: chỗ hở hẹp nhưng vẫn là hai cột */
const laQh = (tu, i) => i > 0 && /^C[ỘO]NG$/.test(tu[i].s) && tu[i + 1] && /^(H[ÒO]A|HOÀ)$/.test(tu[i + 1].s);
/** Dòng chữ → mảnh: tách ở chỗ hở rộng (hai cột nằm cạnh nhau) */
function manh(dong, cao) {
  const ra = []; for (const d of dong) { let nay = []; const tu = d.slice().sort((a, b) => a.x0 - b.x0); tu.forEach((t, i) => { if (laQh(tu, i) || i && t.x0 - Math.max(...nay.map(v => v.x1)) > cao * 1.9) { ra.push(nay); nay = []; } nay.push(t); }); if (nay.length) ra.push(nay); }
  return ra.map(tu => hop(tu, { tu, qh: tu.length > 1 && laQh([0, ...tu], 1) }));
}
/** Các khe dọc trống xuyên suốt một nhóm mảnh, rộng ít nhất be */
function khe(ds, be) { const s = ds.slice().sort((a, b) => a.x0 - b.x0), ra = []; let x = s[0].x1; for (const m of s) { if (m.x0 - x > be || m.qh && m.x0 > x) ra.push((x + m.x0) / 2); x = Math.max(x, m.x1); } return ra; }
const MUC = /^([-–+•*]|\(?\d{1,2}[.)]|[a-zđ][.)]|[IVX]{1,5}\.|(Điều|Chương|Mục|Phần)$)/;
/** Mảnh xếp dọc → đoạn. L, R: mép trái, phải của vùng chữ */
function doan(ds, L, R, cao, cot, phai) {
  const ra = [], W = R - L; let nay = null, truoc = null;
  const giuaCot = cot && ds.length === 1 ? phai : cot && ds.length > 1 && (() => { const t = ds.map(m => (m.x0 + m.x1) / 2), l = ds.map(m => m.x0), k = a => Math.max(...a) - Math.min(...a); return k(t) < k(l); })();
  for (const m of ds) {
    const a = m.x0 - L, b = R - m.x1, g = cot ? giuaCot : a > W * 0.05 && Math.abs(a - b) < W * 0.045 || a > W * 0.18 && b > W * 0.12 && Math.abs(a - b) < W * 0.1, thut = !g && a > W * 0.03;
    if (!nay || cot || nay.g !== g || g || truoc.x1 < R - W * 0.12 || m.y0 - truoc.y1 > cao * 1.05 || thut && truoc.x0 - L < W * 0.03 || MUC.test(m.tu[0].s)) { nay = { g, can: g ? 'giua' : cot ? 'trai' : 'deu', tu: [] }; ra.push(nay); }
    nay.tu.push(...m.tu); truoc = m;
  }
  return ra.map(d => ({ can: d.can, tu: d.tu }));
}
function bang(ds, ke, cao) {
  const hang = []; for (const m of ds.slice().sort((a, b) => a.y0 + a.y1 - b.y0 - b.y1)) { const y = (m.y0 + m.y1) / 2, h = hang[hang.length - 1]; if (h && y - h.y < cao * 0.6) h.ds.push(m); else hang.push({ y, ds: [m] }); }
  return { bang: hang.map(h => Array.from({ length: ke.length + 1 }, (_, i) => h.ds.filter(m => { const x = (m.x0 + m.x1) / 2; return (i === 0 || x > ke[i - 1]) && (i === ke.length || x < ke[i]); }).sort((a, b) => a.x0 - b.x0).flatMap(m => m.tu))) };
}
/** dong: [[chữ…]] mỗi phần tử là một dòng */
export function boCuc(dong) {
  dong = dong.map(d => d.filter(t => t.s.trim())).filter(d => d.length); if (!dong.length) return [];
  const cao = giua(dong.flat().map(t => t.y1 - t.y0), 0.6), ds = manh(dong, cao).sort((a, b) => a.y0 - b.y0), L = Math.min(...ds.map(m => m.x0)), R = Math.max(...ds.map(m => m.x1)), W = R - L, nhom = [], ra = [];
  for (const m of ds) {                                              // mảnh chồng nhau theo chiều dọc thì cùng nhóm
    const co = (m.y1 - m.y0) * 0.3, g = nhom[nhom.length - 1]; if (g && m.y0 + co < g.day) { g.ds.push(m); g.day = Math.max(g.day, m.y1 - co); } else nhom.push({ ds: [m], day: m.y1 - co });
  }
  let don = []; const xaDon = () => { if (don.length) ra.push(...doan(don, L, R, cao)); don = []; };
  for (let i = 0; i < nhom.length; i++) {
    let v = nhom[i].ds, k = v.length > 1 ? khe(v, cao * 1.2) : []; if (!k.length) { don.push(...v.sort((a, b) => a.y0 - b.y0)); continue; }
    // gom các nhóm nhiều cột kế tiếp có chung khe, và dòng lẻ nằm gọn một bên khe
    const truoc = don[don.length - 1]; if (truoc && truoc.x0 > k[0] && k.length === 1 && v[0].y0 - truoc.y1 < cao * 1.2) { don.pop(); v = [truoc, ...v]; }
    let day = Math.max(...v.map(m => m.y1)), j = i + 1;
    for (; j < nhom.length; j++) {
      const n = nhom[j].ds, x = khe(v.concat(n), cao * 1.2); if (!x.length || x.length < k.length && x.length < 2 && k.length > 1) break; const y = Math.min(...n.map(m => m.y0)); if (y - day > cao * (n.length > 1 ? 5 : 1.6)) break;
      if (n.length === 1 && (n[0].x1 - n[0].x0 > W * 0.6 || n[0].x0 < k[0] && n[0].x1 > k[0] || MUC.test(n[0].tu[0].s) && !/^[-–+]/.test(n[0].tu[0].s) && k.length === 1)) break; v = v.concat(n); k = x; day = Math.max(day, ...n.map(m => m.y1));
    }
    xaDon(); i = j - 1; const hang = v.length / (k.length + 1);
    if (k.length >= 2 && hang > 1.3) ra.push(bang(v, k, cao)); else { const x = k.length > 1 ? k.reduce((a, b) => Math.abs(b - L - W / 2) < Math.abs(a - L - W / 2) ? b : a) : k[0], n = [v.filter(m => (m.x0 + m.x1) / 2 < x), v.filter(m => (m.x0 + m.x1) / 2 >= x)]; ra.push({ tl: +((x - L) / W).toFixed(2), cot: n.map((c, i) => doan(c.sort((a, b) => a.y0 - b.y0), Math.min(...c.map(m => m.x0)), Math.max(...c.map(m => m.x1)), cao, true, !!i)) }); }
  }
  xaDon(); return ra;
}
/** Mọi chữ theo thứ tự đọc */
export const moiChu = khoi => khoi.flatMap(k => k.tu || (k.cot ? k.cot.flat().flatMap(d => d.tu) : k.bang.flat(2)));
/** Thành chữ thuần để sao chép, tìm kiếm */
export const chuThuan = khoi => khoi.map(k => k.bang ? k.bang.map(h => h.map(o => o.map(t => t.s).join(' ')).join('\t')).join('\n') : k.cot ? k.cot.map(c => c.map(d => d.tu.map(t => t.s).join(' ')).join('\n')).join('\n') : k.tu.map(t => t.s).join(' ')).join('\n').normalize('NFC');
