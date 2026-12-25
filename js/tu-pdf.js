/* Đọc chữ, đoạn, bảng kẻ ô trong PDF để dựng lại thành Word, Excel. Trang chỉ có ảnh quét thì đưa qua máy nhận dạng chữ. */
import { goi } from './may.js';
import { boCuc } from './bo-cuc.js';
import { veTrang, thanhJpeg } from './doc-pdf.js';
const PHONG_CU = /^(?:[A-Z]{6}\+)?(\.?Vn[A-Z]|VNI[- ])/;
/** Chữ của một trang, gom thành từ có vị trí tính bằng điểm in từ góc trên trái */
async function docTu(pdf, i) {
  const p = await pdf.getPage(i + 1), v = p.getViewport({ scale: 1 }); await p.getOperatorList(); const { items } = await p.getTextContent(), kieu = {}, tu = []; let cu = false, xoay = 0;
  const phong = f => { if (!kieu[f]) { let n = ''; try { n = p.commonObjs.get(f).name || ''; } catch (e) { /* phông chưa đọc được tên */ } kieu[f] = { dam: /bold|black|heavy/i.test(n), ng: /italic|oblique/i.test(n) }; if (PHONG_CU.test(n)) cu = true; } return kieu[f]; };
  for (const t of items) {
    if (!t.str || !t.str.trim()) continue; const m = v.transform, [a, b, , , e, f] = t.transform, g = [m[0] * a + m[2] * b, m[1] * a + m[3] * b]; if (Math.abs(g[1]) > Math.abs(g[0]) * 0.1 || g[0] <= 0) { xoay++; continue; }
    const X = m[0] * e + m[2] * f + m[4], Y = m[1] * e + m[3] * f + m[5], co = t.height || Math.hypot(t.transform[2], t.transform[3]), k = phong(t.fontName), n = t.str.length; let q = 0;
    for (const s of t.str.split(/(\s+)/)) { if (s.trim()) tu.push(Object.assign({ s: s.normalize('NFC'), x0: X + t.width * q / n, x1: X + t.width * (q + s.length) / n, y0: Y - co * 0.8, y1: Y + co * 0.2, co: Math.round(co * 2) / 2 }, k.dam && { dam: 1 }, k.ng && { ng: 1 })); q += s.length; }
  }
  const dong = []; for (const t of tu.sort((a, b) => a.y1 - b.y1)) { const d = dong.find(x => Math.abs(x.y - t.y1) < t.co * 0.35); if (d) d.tu.push(t); else dong.push({ y: t.y1, tu: [t] }); }
  const ra = dong.map(d => { const r = []; for (const t of d.tu.sort((a, b) => a.x0 - b.x0)) { const c = r[r.length - 1]; if (c && t.x0 - c.x1 < t.co * 0.12 && c.dam === t.dam && c.ng === t.ng) { c.s = (c.s + t.s).normalize('NFC'); c.x1 = Math.max(c.x1, t.x1); } else r.push(t); } return r; });
  p.cleanup(); return { W: v.width, H: v.height, dong: ra, cu, n: tu.reduce((s, t) => s + t.s.length, 0), xoay };
}
/** Ảnh trang và bảng kẻ ô trên ảnh đó, tọa độ tính bằng điểm in */
async function timBang(pdf, i) {
  const { c, W } = await veTrang(pdf, i, { dpi: 200, toiDa: 3400 }), w = c.width, h = c.height, px = c.getContext('2d').getImageData(0, 0, w, h).data; c.width = c.height = 1; const k = W / w;
  const { bang } = await goi('ke', { px, w, h, mm: w / W * 72 / 25.4 }, [px.buffer], { ten: 'doi' }); return bang.map(b => ({ x: b.x.map(v => v * k), y: b.y.map(v => v * k), o: b.o }));
}
/** Đặt chữ vào ô. Trả khối bảng: { bang: [[chữ…]], gop: [{ r, c, rs, cs }], rong: [phần bề ngang] } và chữ còn lại ngoài bảng */
function vaoO(b, dong) {
  const [X0, X1] = [b.x[0], b.x[b.x.length - 1]], [Y0, Y1] = [b.y[0], b.y[b.y.length - 1]], trong = [], ngoai = []; for (const d of dong) { const t = [], n = []; for (const w of d) { const x = (w.x0 + w.x1) / 2, y = (w.y0 + w.y1) / 2; (x > X0 && x < X1 && y > Y0 && y < Y1 ? t : n).push(w); } if (t.length) trong.push(t); if (n.length) ngoai.push(n); }
  const tim = (ds, v) => { let i = 0; while (i < ds.length - 2 && v > ds[i + 1]) i++; return i; }, bang = Array.from({ length: b.y.length - 1 }, () => Array.from({ length: b.x.length - 1 }, () => [])), chu = {}; b.o.forEach(o => { for (let r = 0; r < o.rs; r++) for (let c = 0; c < o.cs; c++) chu[(o.r + r) + ',' + (o.c + c)] = o; });
  for (const d of trong) for (const w of d) { const o = chu[tim(b.y, (w.y0 + w.y1) / 2) + ',' + tim(b.x, (w.x0 + w.x1) / 2)]; bang[o.r][o.c].push(w); }
  const can = b.o.map(o => { const t = bang[o.r][o.c]; if (!t.length) return 'trai'; const a = Math.min(...t.map(w => w.x0)) - b.x[o.c], z = b.x[o.c + o.cs] - Math.max(...t.map(w => w.x1)); return Math.abs(a - z) < 4 && a > 7 ? 'giua' : z < 9 && a > 14 ? 'phai' : 'trai'; });
  return { khoi: { bang, gop: b.o.map((o, i) => Object.assign({ can: can[i] }, o)), rong: b.x.slice(1).map((v, i) => (v - b.x[i]) / (X1 - X0)) }, ngoai, y: Y0 };
}
/** Một trang PDF → { khoi, bang, cu, quet, day: chữ xuống tới đâu trên trang }. doc: hàm nhận dạng chữ cho trang chỉ có ảnh */
export async function docTrangPdf(pdf, i, { doc }) {
  let t = await docTu(pdf, i), quet = false; const cu = t.cu;
  if (t.n < 12 || cu) {                                              // trang quét, hoặc phông bảng mã cũ đọc ra chữ sai: đọc trên ảnh
    const { c, W, H } = await veTrang(pdf, i, { dpi: 300, toiDa: 3600 }), w = c.width, h = c.height, a = await goi('docAnh', { buf: await (await thanhJpeg(c, 0.92)).arrayBuffer(), mm: w / W * 72 / 25.4 }, [], { ten: 'xuat' }), k = await doc({ buf: a.buf, w: a.w, h: a.h, dau: a.dau }); quet = true;
    t = { W, H, dong: k.dong.map(d => d.map(v => Object.assign({}, v, { x0: v.x0 / a.w * W, x1: v.x1 / a.w * W, y0: v.y0 / a.h * H, y1: v.y1 / a.h * H }))), n: 1 };
  }
  t.dong = t.dong.filter(d => !(d.length === 1 && d[0].s === String(i + 1) && d[0].y1 < t.H * 0.08));   // số trang: Word tự đánh lại
  let con = t.dong; const ds = []; for (const b of t.dong.length ? await timBang(pdf, i) : []) { const r = vaoO(b, con); if (!r.khoi.bang.flat(2).length) continue; con = r.ngoai; ds.push(r); }
  const khoi = []; for (const b of ds) { const tren = con.filter(d => d[0].y1 <= b.y + 2); con = con.filter(d => d[0].y1 > b.y + 2); khoi.push(...boCuc(tren), b.khoi); } khoi.push(...boCuc(con));
  return { khoi, bang: ds.map(b => b.khoi), cu, quet, day: Math.max(0, ...t.dong.flat().map(w => w.y1)) / t.H };
}
const oDau = b => b.bang[0].map(o => o.map(w => w.s).join(' ')).join('|');
/** Bảng kéo sang trang sau, hàng đầu lặp lại y hệt: nối thành một bảng, bỏ hàng lặp. Khác hàng đầu thì để riêng */
export function noiBang(a, b) {
  if (!a || !b || !a.bang || !b.bang || !a.gop || !b.gop || a.bang[0].length !== b.bang[0].length || b.bang.length < 2 || !oDau(a).replace(/\|/g, '') || oDau(a) !== oDau(b) || b.gop.some(g => !g.r && g.rs > 1)) return false;
  const n = a.bang.length - 1; a.bang.push(...b.bang.slice(1)); a.gop.push(...b.gop.filter(g => g.r).map(g => Object.assign({}, g, { r: g.r + n }))); a.lap = 1; return true;
}
/** Nối các trang: trang trước đầy thì chữ chạy tiếp, để Word tự ngắt trang; trang trước còn trống nhiều thì giữ chỗ ngắt */
export function noiTrang(trang) {
  const ra = []; trang.forEach((t, i) => {
    const truoc = trang[i - 1], c = ra[ra.length - 1]; let ks = t.khoi.slice(); if (!i || !c || truoc.day < 0.8) return ra.push(ks); const k = c[c.length - 1], m = ks[0];
    if (noiBang(k, m)) ks = ks.slice(1); else if (k && m && k.tu && m.tu && k.can === 'deu' && m.can === 'deu' && !/[.:;!?]$/.test(k.tu[k.tu.length - 1].s) && /^\p{Ll}/u.test(m.tu[0].s)) { c[c.length - 1] = { can: 'deu', tu: k.tu.concat(m.tu) }; ks = ks.slice(1); } c.push(...ks);
  }); return ra;
}
