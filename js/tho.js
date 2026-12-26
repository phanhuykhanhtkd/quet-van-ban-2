/* Web Worker xử lý ảnh. Mỗi lúc chỉ mở một ảnh cỡ đầy đủ; xong là đưa canvas về 1×1 để trả bộ nhớ.
 * Trang: { kieu: 'a4' | 'the' | 'hoa-don', loc, trang, dam, phan: [{ buf, w, h, goc, xoay, tay }] }
 * Trình duyệt không có OffscreenCanvas thì nhờ trang chính giải mã, mã hóa JPEG (viec 'nho'). */
'use strict';
importScripts('anh.js');
const A = self.QVAnh;
const CO_OFF = typeof OffscreenCanvas !== 'undefined' && (() => { try { return !!new OffscreenCanvas(1, 1).getContext('2d'); } catch (e) { return false; } })() && !!OffscreenCanvas.prototype.convertToBlob;
const cho = new Map(); let soNho = 0;
const nho = (viec, dl, chuyen) => new Promise((ok, loi) => { const id = 'n' + (++soNho); cho.set(id, { ok, loi }); postMessage({ nho: id, viec, dl }, chuyen || []); });

/** Mở ảnh. canh: cạnh dài của điểm ảnh trả về; maLai: cạnh dài bản JPEG mã hóa lại (bỏ vị trí GPS, thông tin máy) */
async function moAnh(buf, canh, maLai) {
  const blob = new Blob([buf]);
  if (!CO_OFF) return nho('moAnh', { blob, canh, maLai });
  const b = await createImageBitmap(blob), W = b.width, H = b.height, ra = { W, H }, c = new OffscreenCanvas(1, 1), x = c.getContext('2d', { willReadFrequently: true });
  const ve = d => { const t = Math.min(1, d / Math.max(W, H)); c.width = Math.max(1, Math.round(W * t)); c.height = Math.max(1, Math.round(H * t)); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); };
  if (maLai) { ve(maLai); ra.W = c.width; ra.H = c.height; ra.jpeg = await (await c.convertToBlob({ type: 'image/jpeg', quality: 0.9 })).arrayBuffer(); }
  ve(canh); ra.w = c.width; ra.h = c.height; ra.px = x.getImageData(0, 0, c.width, c.height).data;
  b.close(); c.width = c.height = 1; return ra;
}
async function maHoa(px, w, h, q) {
  if (!CO_OFF) return nho('maHoa', { px, w, h, q }, [px.buffer]);
  const c = new OffscreenCanvas(w, h); c.getContext('2d').putImageData(new ImageData(px, w, h), 0, 0);
  const buf = await (await c.convertToBlob({ type: 'image/jpeg', quality: q })).arrayBuffer(); c.width = c.height = 1; return buf;
}

/* ---------- bố trí trên trang giấy (mm) ---------- */
const A4 = [210, 297], THE = [85.6, 54];
function boTri(t) {
  const ti = t.phan.map(p => A.coGiay(A.xoayGoc(p.goc, p.xoay || 0), p.w, p.h).ti);
  if (t.kieu === 'the') {                                            // hai mặt trên một A4, thẻ đúng cỡ thật 85,6 × 54 mm
    return { mm: A4, o: t.phan.map((p, i) => { const d = ti[i] > 1 ? [THE[1], THE[0]] : THE; return [(A4[0] - d[0]) / 2, A4[1] * (i ? 0.72 : 0.28) - d[1] / 2, d[0], d[1]]; }) };
  }
  const k = ti[0];
  if (t.kieu === 'hoa-don') return { mm: [80, 80 * k], o: [[0, 0, 80, 80 * k]] };   // không ép khổ A4
  if (Math.abs(k / 1.4142 - 1) < 0.13) return { mm: A4, o: [[0, 0, 210, 297]] };
  if (Math.abs(k * 1.4142 - 1) < 0.13) return { mm: [297, 210], o: [[0, 0, 297, 210]] };
  return { mm: [210, 210 * k], o: [[0, 0, 210, 210 * k]] };          // giấy khác khổ: giữ đúng tỉ lệ
}
/** Chỗ đặt trên giấy khi xuất, và độ nét THẬT (điểm ảnh/inch) tính từ ảnh gốc, không tính ảnh phóng to.
 * Công văn luôn nằm trên A4: giấy khác khổ thì thu vừa trang, giữ tỉ lệ, chừa trắng. Hóa đơn giữ khổ riêng. */
function giay(t) {
  const b = boTri(t), [w, h] = b.mm, doi = t.kieu === 'a4' && w === 210 && h !== 297, k = doi ? Math.min(1, 297 / h) : 1, dat = doi ? [(210 - w * k) / 2, (297 - h * k) / 2, w * k, h * k] : [0, 0, w, h];
  const dpi = Math.min(...t.phan.map((p, i) => { const c = A.coGiay(A.xoayGoc(p.goc, p.xoay || 0), p.w, p.h); return Math.min(c.rong / (b.o[i][2] * k), c.cao / (b.o[i][3] * k)) * 25.4; }));
  return { trang: doi ? A4 : b.mm, dat, dpi: Math.floor(dpi + 0.5) };
}
/** Nắn phẳng, tẩy vết cả trang ở cỡ cho trước (cạnh dài canh). san: ảnh đã mở sẵn của phần 0 */
async function dungPhang(t, canh, san) {
  const b = boTri(t), k = canh / Math.max(...b.mm), W = Math.round(b.mm[0] * k), H = Math.round(b.mm[1] * k), phan = [];
  for (let i = 0; i < t.phan.length; i++) {
    const p = t.phan[i], q = A.xoayGoc(p.goc, p.xoay || 0), [x, y, mw, mh] = b.o[i].map(v => v * k), w = Math.max(8, Math.round(mw)), h = Math.max(8, Math.round(mh)), co = A.coGiay(q, p.w, p.h);
    const s = san && san[i] || await moAnh(p.buf, Math.max(400, Math.round(Math.max(p.w, p.h) * Math.min(1, 1.5 * Math.max(w / co.rong, h / co.cao)))));
    const px = A.nanPhang(s.px, s.w, s.h, q, w, h);
    phan.push({ px, w, h, x: Math.round(x), y: Math.round(y), nen: p.tay && p.tay.length ? A.tay(px, w, h, A.matNa(p.tay, q, w, h, p.h / p.w)) : A.nenGiay(px, w, h) });
  }
  return { W, H, phan };
}
/** Áp bộ lọc lên bản đã nắn (không làm hỏng bản đã nắn) */
function apLoc(T, l) {
  if (T.phan.length === 1 && T.phan[0].w === T.W && T.phan[0].h === T.H) { const p = T.phan[0]; return A.loc(l.loc !== 'goc' && p.chuan ? new Uint8ClampedArray(p.px.length) : p.px.slice(), p.w, p.h, l.loc, { trang: l.trang, dam: l.dam, nen: p.nen, chuan: p.chuan }); }
  const ra = new Uint8ClampedArray(T.W * T.H * 4).fill(255);
  for (const p of T.phan) { const a = A.loc(p.px.slice(), p.w, p.h, l.loc, { trang: l.trang, dam: l.dam, nen: p.nen, chuan: p.chuan }); for (let y = 0; y < p.h; y++) { const d = y + p.y; if (d >= 0 && d < T.H) ra.set(a.subarray(y * p.w * 4, (y + 1) * p.w * 4), (d * T.W + p.x) * 4); } }
  return ra;
}
/** Thu nhỏ một nửa cho chữ không răng cưa */
function nuaCo(px, W, H) {
  const w = W >> 1, h = H >> 1, n = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * 2 * W + x * 2) * 4, j = i + W * 4, o = (y * w + x) * 4; for (let e = 0; e < 3; e++) n[o + e] = (px[i + e] + px[i + 4 + e] + px[j + e] + px[j + 4 + e]) >> 2; n[o + 3] = 255; }
  return { px: n, w, h };
}
async function anhThu(t, san) { const T = await dungPhang(t, 720, san), n = nuaCo(apLoc(T, t), T.W, T.H); return maHoa(n.px, n.w, n.h, 0.8); }

/** Bản chuẩn hóa thu một nửa, để kéo thanh trượt kịp tay */
function nuaChuan(p) {
  if (p.nua) return p.nua; if (!p.chuan) p.chuan = A.chuan(p.px, p.w, p.h, p.nen);
  const w = p.w >> 1, h = p.h >> 1, q = new Uint16Array(w * h * 4), Q = p.chuan; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4, i = (y * 2 * p.w + x * 2) * 4, j = i + p.w * 4; for (let e = 0; e < 4; e++) q[o + e] = (Q[i + e] + Q[i + 4 + e] + Q[j + e] + Q[j + 4 + e]) >> 2; } return p.nua = { q, w, h };
}

/** Xóa nét đỏ của con dấu (vùng đỏ gần tròn hoặc gần vuông, cạnh 15 đến 60 mm), giữ chữ đen nằm dưới. mm: số điểm ảnh mỗi mi-li-mét. Trả số con dấu */
function boDau(px, w, h, mm) {
  const G = Math.max(2, Math.round(mm * 2)), nw = Math.ceil(w / G), nh = Math.ceil(h / G), dem = new Uint16Array(nw * nh), do1 = (i, n) => px[i] - Math.max(px[i + 1], px[i + 2]) > n; let ra = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (do1((y * w + x) * 4, 45)) dem[(y / G | 0) * nw + (x / G | 0)]++;
  const qua = new Uint8Array(nw * nh), can = G * G * 0.05;
  for (let k = 0; k < qua.length; k++) {
    if (qua[k] || dem[k] < can) continue; const h1 = [k]; qua[k] = 1; let x0 = nw, x1 = 0, y0 = nh, y1 = 0;
    while (h1.length) { const c = h1.pop(), cx = c % nw, cy = c / nw | 0; x0 = Math.min(x0, cx); x1 = Math.max(x1, cx); y0 = Math.min(y0, cy); y1 = Math.max(y1, cy); for (let b = Math.max(0, cy - 2); b <= Math.min(nh - 1, cy + 2); b++) for (let a = Math.max(0, cx - 2); a <= Math.min(nw - 1, cx + 2); a++) { const n = b * nw + a; if (!qua[n] && dem[n] >= can) { qua[n] = 1; h1.push(n); } } }
    const rong = (x1 - x0 + 1) * G / mm, cao = (y1 - y0 + 1) * G / mm; if (rong < 15 || cao < 15 || rong > 60 || cao > 60) continue; ra++;
    for (let y = Math.max(0, (y0 - 1) * G); y < Math.min(h, (y1 + 2) * G); y++) for (let x = Math.max(0, (x0 - 1) * G); x < Math.min(w, (x1 + 2) * G); x++) { const i = (y * w + x) * 4; if (do1(i, 18)) px[i] = px[i + 1] = px[i + 2] = 255; }
  }
  return ra;
}

let truoc = null, MO = null;                                         // khung ngắm trước; trang đang mở để chỉnh
const VIEC = {
  /** Một khung ngắm (ảnh thu nhỏ cạnh dài 480) và một mảnh cỡ thật để đo độ nét */
  ngam(d) {
    if (d.moi) truoc = null;
    const m = truoc = A.ngam(d.px, d.w, d.h, truoc);
    return Object.assign({}, m, { net: d.cat ? A.doNet(d.cat.px, d.cat.w, d.cat.h) : 9 });
  },
  /** Nắn nhanh một khung ngắm để chạy hiệu ứng, không chờ bản đầy đủ */
  phangNhanh(d) { const buf = A.nanPhang(d.px, d.w, d.h, d.goc, d.ow, d.oh).buffer; return { buf, w: d.ow, h: d.oh }; },
  /** Ảnh mới: dò mép, chấm chất lượng, làm ảnh thu nhỏ. d.maLai: ảnh chọn từ máy, mã hóa lại */
  async nhap(d) {
    const s = await moAnh(d.buf, 2000, d.maLai ? 3200 : 0), m = A.doMep(s.px, s.w, s.h), { W, H } = s, cat = !m.tin && A.daCat(s.px, s.w, s.h); let goc = cat ? A.TOAN_KHUNG() : m.goc;
    if (cat || !m.tin && m.tb < 0.6) { const g = A.nghieng(s.px, s.w, s.h); if (g) goc = A.xoayNhe(goc, g, W, H); }     // không thấy mép (ảnh đã cắt sẵn): nắn nghiêng theo dòng chữ
    const c = A.coGiay(goc, s.w, s.h), tl = Math.min(1, 1100 / Math.max(c.rong, c.cao)), w = Math.max(16, Math.round(c.rong * tl)), h = Math.max(16, Math.round(c.cao * tl));
    const diem = A.chamDiem(A.nanPhang(s.px, s.w, s.h, goc, w, h), w, h), as = A.anhSang(s.px, s.w, s.h, goc);
    const p = { w: W, h: H, goc, tin: cat || m.tin && !m.thieuGoc, xoay: 0, tay: [], canhBao: [m.tin || cat ? '' : 'mep', m.tin && m.thieuGoc ? 'goc' : '', diem.mo ? 'mo' : '', diem.toi ? 'toi' : '', as.loa > 0.012 ? 'loa' : ''].filter(Boolean) };
    const t = Object.assign({}, d.trang, { phan: [Object.assign({}, p)] });
    const ra = { p, jpeg: s.jpeg, net: diem.net, sang: diem.sang }; if (t.kieu === 'the') t.kieu = 'a4';          // ảnh nhỏ cả thẻ dựng riêng sau
    ra.thu = await anhThu(t, [s]);
    if (d.xem) { const T = await dungPhang(t, 1100, [s]); ra.xem = await maHoa(apLoc(T, t), T.W, T.H, 0.82); }
    return ra;
  },
  giay: d => ({ ds: d.ds.map(giay) }),
  /** Một trang ở cỡ xuất. Ảnh gốc kém nét hơn mức cần thì giữ đúng độ nét thật, không phóng to */
  async xuat(d) {
    const t = d.trang, g = giay(t), dpi = Math.min(d.dpi, g.dpi), canh = Math.max(8, Math.ceil(Math.max(g.dat[2], g.dat[3]) / 25.4 * dpi - 0.01)), p = t.phan[0]; let px, w, h;
    if (t.phan.length === 1 && t.kieu !== 'the' && t.loc !== 'goc' && !(p.tay && p.tay.length)) {                // đường nhanh: nắn và lọc một lượt
      const k = canh / Math.max(g.dat[2], g.dat[3]), q = A.xoayGoc(p.goc, p.xoay || 0), co = A.coGiay(q, p.w, p.h); w = Math.round(g.dat[2] * k); h = Math.round(g.dat[3] * k);
      const s = await moAnh(p.buf, Math.max(400, Math.round(Math.max(p.w, p.h) * Math.min(1, 1.5 * Math.max(w / co.rong, h / co.cao))))); px = A.phangLoc(s.px, s.w, s.h, q, w, h, t.loc, { trang: t.trang, dam: t.dam });
    } else { const T = await dungPhang(t, canh); px = apLoc(T, t); w = T.W; h = T.H; }
    return { sau: maHoa(px, w, h, d.q).then(jpeg => Object.assign(g, { dung: dpi, jpeg, w, h })) };              // mã hóa JPEG gối đầu với trang sau
  },
  /** Ảnh xám để máy đọc chữ: đã khử bóng, nắn thẳng, bỏ con dấu. Tọa độ chữ tính theo ảnh này trùng khít trang khi xuất */
  async doc(d) {
    const t = Object.assign({}, d.trang, { loc: 'mau', trang: 70, dam: 50 }), g = giay(t), T = await dungPhang(t, Math.round(Math.max(g.dat[2], g.dat[3]) / 25.4 * d.dpi)), px = apLoc(T, t), w = T.W, h = T.H, dau = boDau(px, w, h, w / g.dat[2]);
    for (let i = 0; i < px.length; i += 4) px[i] = px[i + 1] = px[i + 2] = (px[i] * 77 + px[i + 1] * 150 + px[i + 2] * 29) >> 8;
    return { buf: await maHoa(px, w, h, 0.92), w, h, dau, dpi: g.dpi };
  },
  /** Ảnh trang PDF quét sẵn: chỉ bỏ con dấu và đổi sang xám */
  async docAnh(d) { const s = await moAnh(d.buf, 9999), { px, w, h } = s, dau = boDau(px, w, h, d.mm); for (let i = 0; i < px.length; i += 4) px[i] = px[i + 1] = px[i + 2] = (px[i] * 77 + px[i + 1] * 150 + px[i + 2] * 29) >> 8; return { buf: await maHoa(px, w, h, 0.92), w, h, dau }; },
  /** Ảnh chọn từ máy để ghép vào PDF: mã hóa lại nên không còn vị trí, thông tin máy */
  async anhPdf(d) { const s = await moAnh(d.buf, 8, 2480); return { jpeg: s.jpeg, w: s.W, h: s.H }; },
  /** Hình chữ ký tay trên giấy trắng thành nét mực trong suốt. Mực đỏ bị bỏ hẳn: công cụ này không tách con dấu */
  async chuKy(d) {
    const s = await moAnh(d.buf, 1200), { px, w, h } = s, a = A.loc(px.slice(), w, h, 'mau', { trang: 80, dam: 50, nen: A.nenGiay(px, w, h) }); let muc = 0, dau = 0, xanh = 0, x0 = w, y0 = h, x1 = -1, y1 = -1; const al = new Uint8Array(w * h);
    for (let i = 0, k = 0; i < al.length; i++, k += 4) {
      const r = a[k], g = a[k + 1], b = a[k + 2], v = Math.max(0, Math.min(255, (205 - (r * 3 + g * 6 + b) / 10) * 2.2)); if (v < 60) continue;
      if (r - Math.max(g, b) > 45) { dau++; continue; } al[i] = v; muc++; if (b - r > 25) xanh++;
      const x = i % w, y = i / w | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (dau > 150 && dau > muc * 0.04) return { sai: 'dau' }; if (muc < 250 || muc > w * h * 0.35) return { sai: 'trong' };
    const W = x1 - x0 + 1, H = y1 - y0 + 1, ra = new Uint8ClampedArray(W * H * 4), m = xanh > muc * 0.3 ? [24, 52, 150] : [26, 26, 30];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4; ra[o] = m[0]; ra[o + 1] = m[1]; ra[o + 2] = m[2]; ra[o + 3] = al[(y + y0) * w + x + x0]; }
    return { buf: ra.buffer, w: W, h: H };
  },
  async thu(d) { return { thu: await anhThu(d.trang) }; },
  /** Mở một trang để chỉnh: giữ bản đã nắn trong bộ nhớ, kéo thanh trượt chỉ áp lại bộ lọc */
  async mo(d) { MO = null; const T = await dungPhang(d.trang, d.canh); MO = { id: d.id, T, trang: d.trang }; return { w: T.W, h: T.H }; },
  loc(d) {
    if (!MO || MO.id !== d.id) return { cu: true }; for (const p of MO.T.phan) if (d.loc !== 'goc' && !p.chuan) p.chuan = A.chuan(p.px, p.w, p.h, p.nen);
    const p = MO.T.phan[0]; if (d.nhe && d.loc !== 'goc' && MO.T.phan.length === 1 && p.w === MO.T.W) {      // đang kéo thanh trượt: vẽ bản nửa cỡ cho kịp tay
      const n = nuaChuan(p); return { buf: A.loc(new Uint8ClampedArray(n.w * n.h * 4), n.w, n.h, d.loc, { trang: d.trang, dam: d.dam, chuan: n.q }).buffer, w: n.w, h: n.h };
    }
    const a = apLoc(MO.T, d); return { buf: a.buffer, w: MO.T.W, h: MO.T.H };
  },
  /** Bốn ảnh nhỏ của bộ lọc, cắt đúng chỗ nhiều mực màu nhất (dấu, chữ ký) */
  bonLoc(d) {
    if (!MO || MO.id !== d.id) return { cu: true };
    const p = MO.T.phan[0], w = Math.min(p.w, Math.round(p.w * 0.44)), h = Math.min(p.h, Math.round(w * 0.79)), { N, nw, nh, o } = p.nen; let tot = -1, bx = (p.w - w) >> 1, by = Math.min(p.h - h, Math.round(p.h * 0.18));
    const G = 16, m = new Float32Array(Math.ceil(p.w / G) * Math.ceil(p.h / G)), mw = Math.ceil(p.w / G);
    for (let y = 0; y < p.h; y += 2) for (let x = 0; x < p.w; x += 2) { const i = (y * p.w + x) * 4, k = Math.min(nh - 1, y / o | 0) * nw + Math.min(nw - 1, x / o | 0), r = p.px[i] / N[0][k], g = p.px[i + 1] / N[1][k], l = p.px[i + 2] / N[2][k]; if (Math.max(r, g, l) - Math.min(r, g, l) > 0.2) m[(y / G | 0) * mw + (x / G | 0)]++; }
    for (let y = 0; y + h <= p.h; y += G) for (let x = 0; x + w <= p.w; x += G) { let s = 0; for (let b = y / G; b < (y + h) / G - 1; b++) for (let a = x / G; a < (x + w) / G - 1; a++) s += m[b * mw + a]; if (s > tot && s > 60) { tot = s; bx = x; by = y; } }
    const cat = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) cat.set(p.px.subarray(((y + by) * p.w + bx) * 4, ((y + by) * p.w + bx + w) * 4), y * w * 4);
    if (MO.T.phan.length === 1) nuaChuan(p); const nen = A.nenGiay(cat, w, h);   // làm sẵn cho lần kéo đầu tiên
    return { anh: ['mau', 'xam', 'den', 'goc'].map(l => A.loc(cat.slice(), w, h, l, { nen }).buffer), w, h };
  },
  /** Nét tẩy có đè lên mực màu không? */
  kiemTay(d) { if (!MO || MO.id !== d.id) return { mau: 0 }; const p = MO.T.phan[d.phan], g = MO.trang.phan[d.phan]; return { mau: A.mucMau(p.px, p.w, p.h, A.matNa([d.net], A.xoayGoc(g.goc, g.xoay || 0), p.w, p.h, g.h / g.w), p.nen) }; },
  /** Đổi tọa độ chạm trên trang đang mở về ảnh gốc: { phan, d: [x, y…], r } */
  veGoc(d) {
    if (!MO || MO.id !== d.id) return { cu: true }; const T = MO.T, X = d.d[0] * T.W, Y = d.d[1] * T.H; let i = T.phan.findIndex(p => X >= p.x && Y >= p.y && X < p.x + p.w && Y < p.y + p.h); if (i < 0) i = 0;
    const p = T.phan[i], g = MO.trang.phan[i], q = A.xoayGoc(g.goc, g.xoay || 0), m = A.maTran(q), ra = [];
    for (let k = 0; k < d.d.length; k += 2) { const c = A.chieu(m, (d.d[k] * T.W - p.x) / p.w, (d.d[k + 1] * T.H - p.y) / p.h); ra.push(+c[0].toFixed(5), +c[1].toFixed(5)); }
    return { phan: i, net: { r: +(d.r * T.W / p.w * Math.hypot(q[1][0] - q[0][0], (q[1][1] - q[0][1]) * g.h / g.w)).toFixed(5), d: ra } };
  },
  async doLai(d) { const s = await moAnh(d.buf, 2000), m = A.doMep(s.px, s.w, s.h); return { goc: m.goc, tin: m.tin }; }
};

let hang = Promise.resolve();                                         // làm lần lượt: hai lần mở trang chồng nhau sẽ để lại bản cũ
const lam = async m => {
  try {
    const t0 = performance.now(), kq = await VIEC[m.viec](m.dl); if (kq.sau) { kq.sau.then(k => postMessage({ id: m.id, kq: k }, [k.jpeg]), e => postMessage({ id: m.id, loi: String(e && e.message || e) })); return; } kq.ms = Math.round((performance.now() - t0) * 10) / 10;
    postMessage({ id: m.id, kq }, [kq.buf, kq.jpeg, kq.thu, kq.xem, ...(kq.anh || [])].filter(Boolean));
  } catch (err) { postMessage({ id: m.id, loi: String(err && err.message || err) }); }
};
onmessage = e => {
  const m = e.data;
  if (m.traNho) { const c = cho.get(m.traNho); cho.delete(m.traNho); if (m.loi) c.loi(new Error(m.loi)); else c.ok(m.kq); return; }
  hang = hang.then(() => lam(m));
};
