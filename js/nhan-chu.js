/* Máy đọc chữ tiếng Việt ngay trên máy này (Tesseract, tệp kèm trong thu-vien). Chỉ tải khi bấm lần đầu. Không tự sửa chữ nào, chỉ đánh dấu chỗ cần xem. */
import { goi } from './may.js';
import { S, trangDu, suaHoSo } from './du-lieu.js';
import { boCuc } from './bo-cuc.js';
import { soCum, gonGoi, tachChu } from './cum-tu.js';
import { docChu, ghiChu } from './kho-chu.js';
const GOC = new URL('../thu-vien/tesseract/', import.meta.url).href, DPI = 300, NGUONG = 80, TAY = 45, LAI = 24;
export const NANG_TAI = 3e6;                                         // đo: 2,95 MB khi tải qua mạng (nén)
/** Bộ nhận dạng đã nằm trên máy này chưa (đã tải ở lần trước) */
export const daTai = async () => { try { return !!await caches.match(GOC + 'vie.traineddata.gz'); } catch (e) { return false; } };
let may = null, bao = null, dang = 0;
const napTep = src => new Promise((ok, loi) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); loi(new Error('mangChu')); }; document.head.append(s); });
async function moMay() {
  if (may) return may; const l = dang; if (!window.Tesseract) await napTep(GOC + 'tesseract.min.js'); let m;
  try { m = await window.Tesseract.createWorker('vie', 1, { workerPath: GOC + 'worker.min.js', corePath: GOC + 'tesseract-core-simd-lstm.wasm.js', langPath: GOC.replace(/\/$/, ''), workerBlobURL: false, cacheMethod: 'none', gzip: true, logger: x => bao && x.status === 'recognizing text' && bao(x.progress), errorHandler: () => {} }); }
  catch (e) { throw new Error('mangChu'); }
  if (l !== dang) { m.terminate(); throw new Error('dung'); } return (may = m);
}
/** Tắt máy đọc, trả bộ nhớ. Bấm Dừng cũng gọi hàm này nên việc dở dừng ngay */
export function dongMay() { dang++; const m = may; may = null; if (m) m.terminate().catch(() => {}); if (bo) { bo(new Error('dung')); bo = null; } }
let bo = null; const coDung = v => new Promise((ok, loi) => { bo = loi; v.then(ok, loi); });

/** Số hiệu, ngày tháng, số tiền, dãy số: luôn phải so lại với ảnh */
export const laSo = t => /\d/.test(t) && /\d{2,}|\d[.,/-]|\/[A-ZĐ]|^\D{0,2}\d+\D{0,2}$/.test(t);
const khongDau = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
const loi = s => s.replace(/[.,;:)!?”]+$/, ''), boThanh = s => s.normalize('NFD').replace(/[\u0300\u0301\u0303\u0309]/g, '').normalize('NFC');
/** Hai chữ chỉ khác nhau dấu hỏi, sắc hoặc ngã trên cùng một chữ có mũ, móc: máy hay lẫn mà vẫn báo chắc chắn */
const deLan = (a, b) => { const d = s => s.normalize('NFD').match(/[\u0302\u0306\u031b]?[\u0301\u0303\u0309]/); a = d(a); b = d(b); return !!a && !!b && a[0].length > 1; };
export const khoaTrang = t => JSON.stringify([t.kieu, t.phan.map(p => [p.anh, p.goc, p.xoay, p.tay])]);
/** Bản chữ đã lấy của trang; null khi chưa lấy hoặc trang đã chỉnh lại góc */
export async function chuTrang(t) { const c = await docChu(t.id); return c && c.khoa === khoaTrang(t) ? c : null; }

async function nhanAnh(buf, w, h, tien) {
  const m = await moMay(); bao = tien; await m.setParameters({ tessedit_pageseg_mode: '3', preserve_interword_spaces: '1', user_defined_dpi: '300' });
  const { data } = await m.recognize(new Blob([buf], { type: 'image/jpeg' }), {}, { blocks: true, text: false }); bao = null; const dong = []; let tay = 0;
  for (const b of data.blocks || []) for (const p of b.paragraphs) for (const l of p.lines) {
    const tu = l.words.filter(v => v.text.trim()).map(v => ({ s: v.text.normalize('NFC').trim(), tin: v.confidence, x0: v.bbox.x0, y0: v.bbox.y0, x1: v.bbox.x1, y1: v.bbox.y1 })); if (!tu.length) continue;
    const dai = tu.reduce((s, t) => s + t.s.length, 0), tin = tu.reduce((s, t) => s + t.tin * t.s.length, 0) / dai; if (tin < TAY || !tu.some(t => /[\p{L}\d]/u.test(t.s))) { if (dai > 3) tay++; continue; } dong.push(tu);   // chữ viết tay, hình vẽ: không đưa kết quả đoán bừa
  }
  return { m, dong, tay };
}
/** Đọc lại riêng từng chữ chưa chắc ở cỡ lớn hơn để có gợi ý thứ hai; không tự thay chữ */
async function docLai(m, buf, tu) {
  if (!tu.length) return; const anh = await createImageBitmap(new Blob([buf], { type: 'image/jpeg' })), c = document.createElement('canvas'), x = c.getContext('2d'); await m.setParameters({ tessedit_pageseg_mode: '8' });
  for (const t of tu) {
    const d = Math.round((t.y1 - t.y0) * 0.25), X = Math.max(0, t.x0 - d), Y = Math.max(0, t.y0 - d), W = Math.min(anh.width - X, t.x1 - t.x0 + 2 * d), H = Math.min(anh.height - Y, t.y1 - t.y0 + 2 * d), k = Math.min(3, 90 / H);
    c.width = Math.round(W * k) + 20; c.height = Math.round(H * k) + 20; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(anh, X, Y, W, H, 10, 10, W * k, H * k);
    const { data } = await m.recognize(await new Promise(r => c.toBlob(r, 'image/png')), {}, { text: true, blocks: false }), s = (data.text || '').normalize('NFC').trim(); if (s && !/\s/.test(s) && s !== t.s && s.length <= t.s.length + 2) t.lai = s;
  }
  anh.close(); c.width = c.height = 1;
}
/** buf: ảnh JPEG của trang. Trả { khoi, dau, tay, w, h }. Vị trí chữ tính theo phần của bề ngang, bề cao */
async function docTho({ buf, w, h }, tien) {
  const { m, dong, tay } = await nhanAnh(buf, w, h, v => tien(v * 0.85)), tat = dong.flat();
  tat.forEach((t, i) => { const giuaCau = i && !/[.:;!?]$/.test(tat[i - 1].s) && /^\p{Lu}\p{Ll}/u.test(t.s); t.k = laSo(t.s) && !/^\d{1,2}[.)]$/.test(t.s) ? 2 : t.tin < NGUONG || giuaCau && t.tin < 88 ? 1 : 0; });
  const nhom = new Map(); tat.forEach(t => { const s = loi(t.s).toLowerCase(), k = boThanh(s); if (/\p{L}{2}/u.test(s)) { const g = nhom.get(k) || new Map(); g.set(s, (g.get(s) || []).concat(t)); nhom.set(k, g); } });
  nhom.forEach(g => { if (g.size < 2) return; const ds = [...g.keys()], n = [...g.values()].flat(); if (n.length > 8 || !ds.some((a, i) => ds.some((b, j) => j > i && deLan(a, b)))) return; n.forEach(t => { if (!t.k) t.k = 1; const s = loi(t.s); t.khac = ds.filter(x => x !== s.toLowerCase()).map(x => (/^\p{Lu}/u.test(s) ? s === s.toUpperCase() ? x.toUpperCase() : x[0].toUpperCase() + x.slice(1) : x) + t.s.slice(s.length)); }); });
  await docLai(m, buf, tat.filter(t => t.k === 1).sort((a, b) => a.tin - b.tin).slice(0, LAI)); tien(1);
  const chac = new Map(); tat.forEach(t => { if (!t.k && /\p{L}{2}/u.test(t.s)) { const s = loi(t.s); chac.set(khongDau(s), s); } });
  tat.forEach(t => { if (t.k !== 1) return; const s = loi(t.s), g = chac.get(khongDau(s)), duoi = t.s.slice(s.length), goi = [t.lai, ...(t.khac || []), g && g !== s && g.toLowerCase() !== s.toLowerCase() ? g + duoi : ''].filter(x => x && x !== t.s); if (goi.length) t.goi = [...new Set(goi)].slice(0, 2); });
  return { dong, tay, tat };
}
/** Chỉ lấy các dòng chữ có vị trí theo điểm ảnh, chưa dựng đoạn (dùng cho tệp PDF quét) */
export const docDong = (a, tien = () => {}) => coDung(docTho(a, tien));
/** So từng đoạn với cụm từ hành chính; chữ máy kém chắc mà khớp đúng cụm thì thôi hỏi, chữ lệch dấu thì tô vàng kèm gợi ý */
function xetCum(khoi) {
  const doan = khoi.flatMap(k => k.tu ? [k.tu] : k.cot ? k.cot.flat().map(d => d.tu) : k.bang.flat());
  for (const tu of doan) { soCum(tu); for (const t of tu) { if (t.k !== 1) continue; const s = tachChu(t.s).loi.toLowerCase(); if (t.dung === s && t.tin >= 50) { t.k = 0; continue; } if (t.goi) { t.goi = gonGoi(t.s, t.goi); if (!t.goi.length) delete t.goi; } } }
}
export async function docAnhChu(a, tien = () => {}) {
  const { w, h, dau = 0 } = a, { dong, tay, tat } = await coDung(docTho(a, tien)), lam = v => +v.toFixed(4), khoi = boCuc(dong); xetCum(khoi); const gon = t => { const r = { s: t.s, b: [lam(t.x0 / w), lam(t.y0 / h), lam(t.x1 / w), lam(t.y1 / h)] }; if (t.k) r.k = t.k; if (t.goi && t.k) r.goi = t.goi; if (t.k && t.dung) r.dung = t.dung; return r; }, ds = d => ({ can: d.can, tu: d.tu.map(gon) });
  return { khoi: khoi.map(k => k.tu ? ds(k) : k.cot ? { tl: k.tl, cot: k.cot.map(c => c.map(ds)) } : { bang: k.bang.map(r => r.map(o => o.map(gon))) }), dau, tay, w, h, tin: tat.length ? tat.reduce((s, t) => s + t.tin, 0) / tat.length : 0 };
}
/** Hồ sơ còn mang tên máy tự đặt (loại và ngày) thì lấy trích yếu ở trang đầu làm tên; người dùng đã đổi tên thì thôi */
async function datTen(t, c) { const h = S.hs; if (!h || !h.trang[0] || h.trang[0].id !== t.id || !h.tenTuDat || h.ten !== h.tenTuDat) return; const s = (await import('./the-thuc.js')).trichYeu([c.khoi]); if (s) await suaHoSo(x => { x.ten = x.tenTuDat = s; }, h, true); }
/** Đọc một trang của hồ sơ rồi lưu lại */
export async function docTrang(t, tien) {
  const l = dang, a = await goi('doc', { trang: await trangDu(t), dpi: DPI }); if (l !== dang) throw new Error('dung');
  const c = Object.assign(await docAnhChu(a, tien), { khoa: khoaTrang(t) }); await ghiChu(t.id, c); await datTen(t, c).catch(() => {}); return c;
}
/** Bảo đảm mọi trang đều có chữ. tien(số trang xong, phần trang đang đọc). Trả danh sách bản chữ theo thứ tự trang */
export async function docHet(ds, tien) { const ra = []; for (const t of ds) { tien(ra.length, 0); ra.push(await chuTrang(t) || await docTrang(t, v => tien(ra.length, v))); } tien(ds.length, 0); return ra; }
