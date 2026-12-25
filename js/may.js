/* Gọi việc sang Web Worker. Hai luồng: 'mat' lo khung ngắm, 'tay' lo ảnh cỡ lớn, để khung viền không đứng khi đang xử lý trang. */
const LUONG = {}; let so = 0;
const VE = v => v === 'ngam' || v === 'phangNhanh' ? 'mat' : 'tay';
function luong(ten) {
  if (LUONG[ten]) return LUONG[ten];
  const w = new Worker(new URL('./tho.js', import.meta.url)), cho = new Map(), L = LUONG[ten] = { w, cho };
  w.onmessage = async e => {
    const m = e.data;
    if (m.nho) { try { const kq = await NHO[m.viec](m.dl); w.postMessage({ traNho: m.nho, kq }, kq.px ? [kq.px.buffer] : []); } catch (x) { w.postMessage({ traNho: m.nho, loi: String(x.message || x) }); } return; }
    const c = cho.get(m.id); if (!c) return; cho.delete(m.id); if (m.loi) c.loi(new Error(m.loi)); else c.ok(m.kq);
  };
  w.onerror = e => { e.preventDefault(); w.terminate(); delete LUONG[ten]; cho.forEach(c => c.loi(new Error('luong'))); };   // luồng hỏng thì lần sau dựng lại
  return L;
}
export const goi = (viec, dl, chuyen) => new Promise((ok, loi) => { const L = luong(VE(viec)), id = ++so; L.cho.set(id, { ok, loi }); L.w.postMessage({ id, viec, dl }, chuyen || []); });
/** Dựng sẵn hai luồng để lần bấm Quét đầu tiên không phải chờ */
export const sanSang = () => { luong('mat'); luong('tay'); };
export const tatNgam = () => { const L = LUONG.mat; if (L && !L.cho.size) { L.w.terminate(); delete LUONG.mat; } };

/* Đường dự phòng cho trình duyệt không có OffscreenCanvas trong luồng nền */
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const jpeg = (c, q) => new Promise((ok, loi) => c.toBlob(b => b ? ok(b.arrayBuffer()) : loi(new Error('anh')), 'image/jpeg', q));
const NHO = {
  async moAnh({ blob, canh, maLai }) {
    const u = URL.createObjectURL(blob), i = new Image(); i.src = u; try { await i.decode(); } finally { URL.revokeObjectURL(u); }
    const W = i.naturalWidth, H = i.naturalHeight, ra = { W, H }, c = canvas(1, 1), x = c.getContext('2d', { willReadFrequently: true });
    const ve = d => { const t = Math.min(1, d / Math.max(W, H)); c.width = Math.max(1, Math.round(W * t)); c.height = Math.max(1, Math.round(H * t)); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); };
    if (maLai) { ve(maLai); ra.W = c.width; ra.H = c.height; ra.jpeg = await jpeg(c, 0.9); }
    ve(canh); ra.w = c.width; ra.h = c.height; ra.px = x.getImageData(0, 0, c.width, c.height).data; c.width = c.height = 1; return ra;
  },
  async maHoa({ px, w, h, q }) { const c = canvas(w, h); c.getContext('2d').putImageData(new ImageData(px, w, h), 0, 0); const b = await jpeg(c, q); c.width = c.height = 1; return b; }
};
