/* Web Worker sửa tệp PDF. Luôn tạo tệp mới từ dữ liệu nhận được, không đụng tệp gốc.
 * Che thông tin: trang bị che được thay bằng ảnh, các trang còn lại chép sang tệp trống và chỉ mang theo thứ trang đó thật sự dùng. */
'use strict';
importScripts('../thu-vien/pdf-lib/pdf-lib.min.js');
const P = self.PDFLib, { PDFDocument, PDFName, PDFDict, PDFArray, PDFRawStream, PDFString, PDFHexString, PDFNumber, PDFRef, degrees } = P, N = s => PDFName.of(s);
const PT = 72 / 25.4, A4 = [210 * PT, 297 * PT];

async function moTep(buf) {
  try { const d = await PDFDocument.load(buf, { updateMetadata: false }); if (!d.getPageCount()) throw new Error('trong'); d.getPages(); return d; }
  catch (e) { throw new Error(/encrypt/i.test(e.message || '') ? 'khoa' : 'tep'); }
}
const luu = async d => ({ buf: (await d.save({ objectsPerTick: Infinity, addDefaultPage: false, updateFieldAppearances: false })).slice().buffer });
const moi = async () => PDFDocument.create({ updateMetadata: false });
function coByte(u, s) { const b = [...s].map(c => c.charCodeAt(0)); let i = -1; while ((i = u.indexOf(b[0], i + 1)) >= 0) { let k = 1; while (k < b.length && u[i + k] === b[k]) k++; if (k === b.length) return true; } return false; }

/* ---------- chép trang mà không kéo theo nội dung của trang khác ---------- */
const chuCua = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return s; };
const giaiMa = s => chuCua(s instanceof PDFRawStream ? P.decodePDFRawStream(s).decode() : s.getUnencodedContents());
const laLuong = x => x && x.dict instanceof PDFDict;
const quetTen = (s, d) => { for (const m of s.matchAll(/\/([^\s/[\]()<>{}%]+)/g)) d.add(m[1].replace(/#([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))); };
const tenCua = k => k.asString().slice(1).replace(/#([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
const BO = ['Metadata', 'PieceInfo', 'LastModified', 'StructParent', 'StructParents', 'OPI', 'Alternates', 'Ref', 'AF'];

/** Bản chép của Resources, chỉ giữ mục có tên xuất hiện trong nội dung chu. Nhiều máy quét ghi chung một Resources cho mọi trang nên phải tỉa. */
function tia(ctx, res, chu, xem) {
  const ra = ctx.obj({}); if (!(res instanceof PDFDict)) return ra; const dung = new Set(); quetTen(chu, dung);
  const nhom = k => { const d = res.lookup(N(k)); return d instanceof PDFDict ? d.entries().map(([a, b]) => [a, b, ctx.lookup(b)]) : []; }, qua = new Set();
  for (let them = true; them;) {                                      // khung hình không có Resources riêng thì dùng chung với trang
    them = false; for (const g of ['XObject', 'Pattern']) for (const [a, , v] of nhom(g)) if (laLuong(v) && dung.has(tenCua(a)) && !qua.has(v)) { qua.add(v); if ((g === 'Pattern' || v.dict.lookup(N('Subtype')) === N('Form')) && !v.dict.has(N('Resources'))) { quetTen(giaiMa(v), dung); them = true; } }
  }
  for (const g of ['XObject', 'Pattern', 'Shading', 'ExtGState', 'Font', 'ColorSpace', 'Properties']) {
    const d = ctx.obj({}); for (const [a, b, v] of nhom(g)) {
      if (!dung.has(tenCua(a))) continue;
      if (g === 'Font' && v instanceof PDFDict && v.lookup(N('Subtype')) === N('Type3')) throw new Error('phucTap');
      if ((g === 'XObject' || g === 'Pattern') && laLuong(v)) sachKhung(ctx, v, xem);
      if (g === 'ExtGState' && v instanceof PDFDict) { const m = v.lookup(N('SMask')); if (m instanceof PDFDict && laLuong(m.lookup(N('G')))) sachKhung(ctx, m.lookup(N('G')), xem); }
      d.set(a, b);
    }
    if (d.keys().length) ra.set(N(g), d);
  }
  return ra;
}
function sachKhung(ctx, s, xem) {
  if (xem.has(s)) return; xem.add(s); BO.forEach(k => s.dict.delete(N(k)));
  if (s.dict.has(N('Resources'))) s.dict.set(N('Resources'), tia(ctx, s.dict.lookup(N('Resources')), giaiMa(s), xem));
}
/** In hình của ghi chú, ô biểu mẫu thẳng lên trang */
function inGhiChu(ctx, n, res, a, i, xem) {
  const co = a.lookup(N('F')); if (co instanceof PDFNumber && co.asNumber() & 34) return ''; const ap = a.lookup(N('AP')); if (!(ap instanceof PDFDict)) return '';
  let r = ap.get(N('N')), s = ctx.lookup(r); if (s instanceof PDFDict && !laLuong(s)) { const k = a.lookup(N('AS')); if (!(k instanceof PDFName)) return ''; r = s.get(k); s = ctx.lookup(r); } if (!laLuong(s) || !(r instanceof PDFRef)) return '';
  const so = (d, k, md) => { const v = d.lookup(N(k)); return v instanceof PDFArray ? v.asArray().map(x => ctx.lookup(x).asNumber()) : md; }, b = so(s.dict, 'BBox', [0, 0, 1, 1]), m = so(s.dict, 'Matrix', [1, 0, 0, 1, 0, 0]), q = so(a, 'Rect', null); if (!q) return '';
  const X = [], Y = []; for (const [x, y] of [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]]) { X.push(m[0] * x + m[2] * y + m[4]); Y.push(m[1] * x + m[3] * y + m[5]); }
  const x0 = Math.min(...X), y0 = Math.min(...Y), sx = Math.abs(q[2] - q[0]) / (Math.max(...X) - x0 || 1), sy = Math.abs(q[3] - q[1]) / (Math.max(...Y) - y0 || 1), f = v => v.toFixed(4);
  sachKhung(ctx, s, xem); s.dict.set(N('Subtype'), N('Form')); let d = res.lookup(N('XObject')); if (!d) { d = ctx.obj({}); res.set(N('XObject'), d); } const ten = 'QvGhiChu' + i; d.set(N(ten), r);
  return 'q ' + [sx, 0, 0, sy, Math.min(q[0], q[2]) - x0 * sx, Math.min(q[1], q[3]) - y0 * sy].map(f).join(' ') + ' cm /' + ten + ' Do Q\n';
}
const GIU = ['Type', 'Parent', 'MediaBox', 'CropBox', 'BleedBox', 'TrimBox', 'ArtBox', 'Rotate', 'Contents', 'Resources', 'Annots', 'Group', 'UserUnit', 'Tabs'];
/** chat: dùng khi che thông tin, in mọi ghi chú thành hình rồi bỏ hết phần kèm theo; không đọc được nội dung thì báo lỗi để cả trang thành ảnh */
function lamSach(d, i, chat, xem) {
  const ctx = d.context, n = d.getPage(i).node; for (const k of n.keys()) if (!GIU.includes(k.asString().slice(1))) n.delete(k);
  let res = null; const goc = n.Resources();
  try { n.normalize(); const c = n.Contents(); res = tia(ctx, goc, c ? c.asArray().map(r => giaiMa(ctx.lookup(r))).join('\n') : '', xem); } catch (e) { if (chat) throw e; res = goc ? goc.clone(ctx) : ctx.obj({}); if (res.has(N('XObject'))) res.set(N('XObject'), res.lookup(N('XObject')).clone(ctx)); }
  n.set(N('Resources'), res); const g = n.lookup(N('Annots')), con = []; let ve = '';
  if (g instanceof PDFArray) g.asArray().forEach((r, k) => {
    const a = ctx.lookup(r); if (!(a instanceof PDFDict)) return; const loai = a.lookup(N('Subtype')); if (loai === N('Popup')) return;
    if (chat || loai === N('Widget')) { ve += inGhiChu(ctx, n, res, a, k, xem); return; }
    const h = a.lookup(N('A')), lk = h instanceof PDFDict && h.lookup(N('S')) === N('URI'); if (loai === N('Link') && !lk) return;                    // liên kết trỏ sang trang khác sẽ kéo cả trang đó theo
    const m = a.clone(ctx); ['Parent', 'Popup', 'P', 'IRT', 'Dest', 'AA', 'RT', ...BO, ...(lk ? [] : ['A'])].forEach(x => m.delete(N(x))); con.push(ctx.register(m));
  });
  n.delete(N('Annots')); if (con.length) n.set(N('Annots'), ctx.obj(con)); if (ve) { const c = ctx.register(ctx.flateStream('q\n' + ve + 'Q\n')), m = n.lookup(N('Contents')); if (m instanceof PDFArray) n.set(N('Contents'), ctx.obj([...m.asArray(), c])); else n.set(N('Contents'), c); }
}
/** ds: [{ t: thứ tự tệp, i: trang, xoay }]; tep: [{ buf } | { jpeg, w, h }] */
async function lap(tep, ds, tien) {
  const ra = await moi(), mo = {}, trang = new Array(ds.length);
  for (let t = 0; t < tep.length; t++) {
    const viec = ds.map((x, k) => [x, k]).filter(x => x[0].t === t); if (!viec.length) continue;
    if (tep[t].jpeg) { for (const [, k] of viec) trang[k] = tep[t]; continue; }
    const d = mo[t] = await moTep(tep[t].buf), xem = new Set(), khac = [...new Set(viec.map(x => x[0].i))]; khac.forEach(i => lamSach(d, i, false, xem));
    const chep = await ra.copyPages(d, viec.map(x => x[0].i)); viec.forEach(([x, k], j) => { trang[k] = chep[j]; if (x.xoay) chep[j].setRotation(degrees((chep[j].getRotation().angle + x.xoay * 90) % 360)); }); if (tien) tien((t + 1) / tep.length * 0.8);
  }
  for (let k = 0; k < trang.length; k++) {
    const x = trang[k]; if (!x.jpeg) { ra.addPage(x); continue; }
    const [W, H] = x.w > x.h ? [A4[1], A4[0]] : A4, tl = Math.min(W / x.w, H / x.h), p = ra.addPage([W, H]); p.drawImage(await ra.embedJpg(x.jpeg), { x: (W - x.w * tl) / 2, y: (H - x.h * tl) / 2, width: x.w * tl, height: x.h * tl }); if (ds[k].xoay) p.setRotation(degrees(ds[k].xoay * 90));
  }
  return ra;
}

/* ---------- vẽ thêm lên trang, tính theo trang như mắt nhìn (đã xoay) ---------- */
function khung(p) {
  const c = p.getCropBox(), g = ((p.getRotation().angle % 360) + 360) % 360, [W, H] = g % 180 ? [c.height, c.width] : [c.width, c.height];
  const dat = (x, y) => g === 90 ? [c.x + c.width - y, c.y + x] : g === 180 ? [c.x + c.width - x, c.y + c.height - y] : g === 270 ? [c.x + y, c.y + c.height - x] : [c.x + x, c.y + y];
  return { W, H, g, dat };
}
const veAnh = (p, a, x, y, w, h, them = {}) => { const k = khung(p), [X, Y] = k.dat(x, y); p.drawImage(a, Object.assign({ x: X, y: Y, width: w, height: h, rotate: degrees(k.g) }, them)); };

/* ---------- AES-256, bản sửa đổi 6 của chuẩn PDF 2.0, dùng bộ mã hóa có sẵn của trình duyệt ---------- */
const C = self.crypto, noi = (...a) => { const r = new Uint8Array(a.reduce((s, x) => s + x.length, 0)); let o = 0; a.forEach(x => { r.set(x, o); o += x.length; }); return r; }, ngau = n => C.getRandomValues(new Uint8Array(n));
const bam = async (k, u) => new Uint8Array(await C.subtle.digest('SHA-' + k, u)), khoaAes = k => C.subtle.importKey('raw', k, 'AES-CBC', false, ['encrypt']), aes = async (k, iv, u) => new Uint8Array(await C.subtle.encrypt({ name: 'AES-CBC', iv }, k, u));
/** Không đệm: dữ liệu chẵn 16 byte thì khối đệm nằm riêng ở cuối, bỏ đi là xong */
const aesTron = async (k, iv, u) => (await aes(await khoaAes(k), iv, u)).subarray(0, u.length);
async function bam2B(mk, muoi, u) {
  let K = await bam(256, noi(mk, muoi, u)), E = null;
  for (let i = 0; i < 64 || E[E.length - 1] > i - 32; i++) { const m = noi(mk, K, u), k1 = new Uint8Array(m.length * 64); for (let j = 0; j < 64; j++) k1.set(m, j * m.length); E = await aesTron(K.subarray(0, 16), K.subarray(16, 32), k1); let s = 0; for (let j = 0; j < 16; j++) s += E[j]; K = await bam([256, 384, 512][s % 3], E); }
  return K.subarray(0, 32);
}
async function khoaTep(d, mk) {
  const m = new TextEncoder().encode(mk.normalize('NFKC')).subarray(0, 127), chu = ngau(32), khoa = ngau(32), O = new Uint8Array(0), iv0 = new Uint8Array(16), hex = u => PDFHexString.of([...u].map(b => b.toString(16).padStart(2, '0')).join('')), ctx = d.context;
  const a = ngau(16), U = noi(await bam2B(m, a.subarray(0, 8), O), a), UE = await aesTron(await bam2B(m, a.subarray(8), O), iv0, khoa), b = ngau(16), Ow = noi(await bam2B(chu, b.subarray(0, 8), U), b), OE = await aesTron(await bam2B(chu, b.subarray(8), U), iv0, khoa);   // chu: mật khẩu chủ ngẫu nhiên, không ai giữ
  const Perms = await aesTron(khoa, iv0, noi(new Uint8Array([252, 255, 255, 255, 255, 255, 255, 255, 84, 97, 100, 98]), ngau(4))), K = await khoaAes(khoa), ma = async u => { const iv = ngau(16); return noi(iv, await aes(K, iv, u)); };
  const di = async o => {
    if (o instanceof PDFArray) { for (let i = 0; i < o.size(); i++) { const v = o.get(i); if (v instanceof PDFString || v instanceof PDFHexString) o.set(i, hex(await ma(v.asBytes()))); else await di(v); } }
    else if (o instanceof PDFDict) for (const [k, v] of o.entries()) { if (v instanceof PDFString || v instanceof PDFHexString) o.set(k, hex(await ma(v.asBytes()))); else await di(v); }
  };
  for (const [ref, o] of ctx.enumerateIndirectObjects()) {
    if (o instanceof PDFString || o instanceof PDFHexString) ctx.assign(ref, hex(await ma(o.asBytes()))); else if (laLuong(o)) { await di(o.dict); const e = await ma(o instanceof PDFRawStream ? o.contents : o.getContents()); o.dict.delete(N('Length')); ctx.assign(ref, PDFRawStream.of(o.dict, e)); } else await di(o);
  }
  if (!ctx.trailerInfo.ID) { const id = hex(ngau(16)); ctx.trailerInfo.ID = ctx.obj([id, id]); }
  ctx.trailerInfo.Encrypt = ctx.register(ctx.obj({ Filter: 'Standard', V: 5, R: 6, Length: 256, P: -4, U: hex(U), UE: hex(UE), O: hex(Ow), OE: hex(OE), Perms: hex(Perms), EncryptMetadata: true, CF: { StdCF: { CFM: 'AESV3', AuthEvent: 'DocOpen', Length: 32 } }, StmF: 'StdCF', StrF: 'StdCF' }));
  return { buf: (await d.save({ useObjectStreams: false, objectsPerTick: Infinity, addDefaultPage: false, updateFieldAppearances: false })).slice().buffer };
}

/* ---------- giảm dung lượng ---------- */
/** Đọc đầu JPEG: số kênh màu; bỏ phần EXIF, ICC để trình duyệt không tự xoay, tự đổi màu */
function docJpeg(u) {
  if (u[0] !== 0xff || u[1] !== 0xd8) return null; const phan = [u.subarray(0, 2)]; let i = 2, kenh = 0;
  while (i + 4 < u.length && u[i] === 0xff) { const m = u[i + 1], d = u[i + 2] << 8 | u[i + 3]; if (m === 0xda) { phan.push(u.subarray(i)); return { u: noi(...phan), kenh }; } if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) kenh = u[i + 9]; if (m !== 0xe1 && m !== 0xe2) phan.push(u.subarray(i, i + 2 + d)); i += 2 + d; } return null;
}
async function giam(d, { dpi, q }, tien) {
  if (typeof OffscreenCanvas === 'undefined') return; const ctx = d.context, dai = Math.max(...d.getPages().map(p => { const s = p.getSize(); return Math.max(s.width, s.height); })), canh = Math.max(600, Math.min(dai, 1700) / 72 * dpi), ds = ctx.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFRawStream && o.dict.lookup(N('Subtype')) === N('Image'));
  for (let i = 0; i < ds.length; i++) {
    tien(i / ds.length); const [ref, o] = ds[i], g = o.dict; let f = g.lookup(N('Filter')); if (f instanceof PDFArray) f = f.size() === 1 ? f.lookup(0) : null;
    if (f !== N('DCTDecode') || g.has(N('Decode')) || g.has(N('Mask')) || g.has(N('ImageMask')) || o.contents.length < 20000) continue;
    let mau = g.lookup(N('ColorSpace')); if (mau instanceof PDFArray) mau = mau.lookup(0) === N('ICCBased') ? 'icc' + mau.lookup(1).dict.lookup(N('N')).asNumber() : null; else mau = mau && mau.asString(); const j = docJpeg(o.contents);
    if (!j || !(j.kenh === 3 && (mau === '/DeviceRGB' || mau === 'icc3') || j.kenh === 1 && (mau === '/DeviceGray' || mau === 'icc1'))) continue;                         // ảnh bốn màu, ảnh lạ: giữ nguyên
    let b; try { b = await createImageBitmap(new Blob([j.u], { type: 'image/jpeg' })); } catch (e) { continue; }
    const t = Math.min(1, canh / Math.max(b.width, b.height)), c = new OffscreenCanvas(Math.max(1, Math.round(b.width * t)), Math.max(1, Math.round(b.height * t))), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); b.close();
    const w = c.width, h = c.height, n = new Uint8Array(await (await c.convertToBlob({ type: 'image/jpeg', quality: q })).arrayBuffer()); c.width = c.height = 1; if (n.length > o.contents.length * 0.9) continue;
    g.set(N('Width'), PDFNumber.of(w)); g.set(N('Height'), PDFNumber.of(h)); g.set(N('Filter'), N('DCTDecode')); g.delete(N('DecodeParms')); if (j.kenh === 1) g.set(N('ColorSpace'), N('DeviceRGB')); ctx.assign(ref, PDFRawStream.of(g, n));
  }
}

const VIEC = {
  async xem(d) { const p = await moTep(d.buf); return { n: p.getPageCount(), kySo: coByte(new Uint8Array(d.buf), '/ByteRange') }; },
  lap: async (d, tien) => luu(await lap(d.tep, d.ds, tien)),
  async danhSo(d) {
    const p = await moTep(d.buf), f = await p.embedFont(P.StandardFonts.TimesRoman), CO = 13;
    p.getPages().forEach((t, i) => { if (d.boDau && !i) return; const s = String(i + 1), k = khung(t), [x, y] = k.dat((k.W - f.widthOfTextAtSize(s, CO)) / 2, d.duoi ? 10 * PT : k.H - 12 * PT); t.drawText(s, { x, y, size: CO, font: f, rotate: degrees(k.g) }); }); return luu(p);
  },
  /** png: chữ đã vẽ nghiêng sẵn, nền trong suốt */
  async chuChim(d) { const p = await moTep(d.buf), a = await p.embedPng(d.png); for (const t of p.getPages()) { const k = khung(t), w = Math.min(k.W * 0.86, k.H * 0.86 * a.width / a.height), h = w * a.height / a.width; veAnh(t, a, (k.W - w) / 2, (k.H - h) / 2, w, h, { blendMode: P.BlendMode.Multiply }); } return luu(p); },
  /** o: [x, y, rộng, cao] theo tỉ lệ trang, gốc ở góc trên bên trái */
  async chuKy(d) { const p = await moTep(d.buf), a = await p.embedPng(d.png), t = p.getPage(d.trang), k = khung(t), [x, y, w, h] = d.o; veAnh(t, a, x * k.W, (1 - y - h) * k.H, w * k.W, h * k.H); return luu(p); },
  async giam(d, tien) { const p = await moTep(d.buf); await giam(p, d, tien); const r = await luu(p); return r.buf.byteLength < d.buf.byteLength * 0.95 ? r : { giu: true }; },
  /** Những trang không tách riêng được nội dung thì cũng phải thành ảnh: báo trước để trang chính dựng */
  async xemChe(d) { const p = await moTep(d.buf), lop = p.catalog.has(N('OCProperties')), phai = [], xem = new Set(); for (let i = 0; i < p.getPageCount(); i++) if (!d.che.includes(i)) { try { if (lop) throw 0; lamSach(p, i, true, xem); } catch (e) { phai.push(i); } } return { phai }; },
  /** anh: { số trang: { jpeg, W, H (điểm in) } } */
  async che(d, tien) {
    const goc = await moTep(d.buf), n = goc.getPageCount(), con = [...Array(n).keys()].filter(i => !d.anh[i]), xem = new Set(), ra = await moi(); con.forEach(i => lamSach(goc, i, true, xem)); const chep = await ra.copyPages(goc, con);
    for (let i = 0; i < n; i++) { const a = d.anh[i]; if (!a) ra.addPage(chep[con.indexOf(i)]); else ra.addPage([a.W, a.H]).drawImage(await ra.embedJpg(a.jpeg), { x: 0, y: 0, width: a.W, height: a.H }); tien((i + 1) / n); } return luu(ra);
  },
  khoa: async d => khoaTep(await moTep(d.buf), d.mk)
};
let hang = Promise.resolve();
onmessage = e => { const m = e.data; hang = hang.then(async () => { try { const kq = await VIEC[m.viec](m.dl, tien => postMessage({ id: m.id, tien })); postMessage({ id: m.id, kq }, kq.buf ? [kq.buf] : []); } catch (x) { postMessage({ id: m.id, loi: String(x && x.message || x) }); } }); };
