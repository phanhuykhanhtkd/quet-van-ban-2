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
const quetTen = (s, d) => { for (const m of s.matchAll(/\/([^\0\t\n\f\r /[\]()<>{}%]+)/g)) d.add(m[1].replace(/#([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))); };
const giaiTen = s => s.slice(1).replace(/#([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))), tenCua = k => giaiTen(k.asString());
/** Đọc đúng từng lệnh vẽ để biết trang gọi tên nào, thuộc nhóm nào. Bỏ qua chú thích, chuỗi chữ, dữ liệu ảnh nằm trong lệnh vẽ */
const LENH = { Do: 'XObject', gs: 'ExtGState', Tf: 'Font', cs: 'ColorSpace', CS: 'ColorSpace', scn: 'Pattern', SCN: 'Pattern', sh: 'Shading', BDC: 'Properties', DP: 'Properties', ID: 'ColorSpace' };
function docLenh(s, dung = {}) {
  const CACH = /[\0\t\n\f\r ]/, HET = /[\0\t\n\f\r ()<>[\]{}/%]/; let i = 0, ten = [];
  while (i < s.length) {
    const c = s[i]; if (CACH.test(c) || '[]{}>)'.includes(c)) { i++; continue; }
    if (c === '%') { while (i < s.length && s[i] !== '\n' && s[i] !== '\r') i++; continue; }
    if (c === '(') { let sau = 1; i++; while (i < s.length && sau) { if (s[i] === '\\') i++; else if (s[i] === '(') sau++; else if (s[i] === ')') sau--; i++; } continue; }
    if (c === '<') { if (s[i + 1] === '<') i += 2; else { const k = s.indexOf('>', i); i = k < 0 ? s.length : k + 1; } continue; }
    let k = i + 1; while (k < s.length && !HET.test(s[k])) k++; const tu = s.slice(i, k); i = k;
    if (c === '/') { ten.push(giaiTen(tu)); continue; } if (/^[-+.\d]/.test(tu) || tu === 'true' || tu === 'false' || tu === 'null') continue;
    const g = LENH[tu]; if (g) ten.forEach(x => (dung[g] || (dung[g] = new Set())).add(x)); ten = [];
    if (tu === 'ID') { dung.anhTrong = true; const R = /[\0\t\n\f\r ]EI(?=[\0\t\n\f\r ]|$)/g; R.lastIndex = i; let m; while ((m = R.exec(s)) && /[^\t\n\r -~]/.test(s.slice(R.lastIndex, R.lastIndex + 15))); i = m ? R.lastIndex : s.length; }
  }
  return dung;
}
const NHOM = ['XObject', 'Pattern', 'Shading', 'ExtGState', 'Font', 'ColorSpace', 'Properties'];
/** Sổ dùng chung khi làm sạch một tệp. chat: đang che thông tin; mat: những thứ trang bị che có vẽ, trang nào cũng vẽ thì trang đó phải thành ảnh */
const soXem = (chat, mat) => ({ chat, mat: mat || new Set(), dau: soDau(mat || []), anhO: new Set(), qua: new Map(), loc: new Set(), oNhap: new Set() });
const BO = ['Metadata', 'PieceInfo', 'LastModified', 'StructParent', 'StructParents', 'OPI', 'Alternates', 'Ref', 'AF'];

/* Hai bản giống hệt nhau nhưng là hai đối tượng riêng (tệp ghép từ nhiều bản sao): so bằng dấu vân tay của dữ liệu đã giải nén. */
const byteCua = s => { if (!(s instanceof PDFRawStream)) return s.getUnencodedContents(); try { return P.decodePDFRawStream(s).decode(); } catch (e) { return s.contents; } };   // ảnh JPEG, fax: so nguyên dữ liệu nén
const laAnh = s => s.dict.lookup(N('Subtype')) === N('Image'), coAnh = s => s.dict.lookup(N('Width')) + 'x' + s.dict.lookup(N('Height'));
const soDauTay = new WeakMap(), dauTay = s => { let v = soDauTay.get(s); if (!v) { const u = byteCua(s); let a = 0x811c9dc5, b = 5381; for (let i = 0; i < u.length; i++) { a = Math.imul(a ^ u[i], 16777619); b = Math.imul(b, 33) + u[i] | 0; } v = u.length + ':' + (a >>> 0) + ':' + (b >>> 0); soDauTay.set(s, v); } return v; };
/** Chỉ đặt khung và gọi tên thứ khác, tự nó không vẽ gì: q Q cm gs, thêm Do khi goi = true */
const khongVe = (s, goi) => { let t; try { t = giaiMa(s); } catch (e) { return false; } if (/[(<%]/.test(t)) return false; return t.replace(/\/[^\0\t\n\f\r /[\]()<>{}%]*/g, ' ').split(/[\0\t\n\f\r ]+/).every(x => !x || /^([-+.\d]+|q|Q|cm|gs)$/.test(x) || goi && x === 'Do'); };
function soDau(mat) { const r = { tay: new Set(), co: new Set() }; for (const s of mat) if (laAnh(s)) { r.co.add(coAnh(s)); r.tay.add(dauTay(s)); } else if (!khongVe(s, true)) r.tay.add(dauTay(s)); return r; }
/** Luồng s có phải thứ trang bị che đã vẽ, hoặc một bản sao của nó */
const cuaMat = (xem, s) => xem.mat.has(s) || xem.dau.tay.size > 0 && (!laAnh(s) || xem.dau.co.has(coAnh(s))) && xem.dau.tay.has(dauTay(s));

/** Bản chép của Resources, chỉ giữ mục được lệnh vẽ trong nội dung chu gọi tới. Nhiều máy quét ghi chung một Resources cho mọi trang nên phải tỉa. */
function tia(ctx, res, chu, xem) {
  const ra = ctx.obj({}); if (!(res instanceof PDFDict)) return ra; const dung = docLenh(chu), co = (g, a) => !!dung[g] && dung[g].has(tenCua(a)); if (xem.chat && dung.anhTrong) throw new Error('phucTap');
  const nhom = k => { const d = res.lookup(N(k)); return d instanceof PDFDict ? d.entries().map(([a, b]) => [a, b, ctx.lookup(b)]) : []; }, qua = new Set();
  for (let them = true; them;) {                                      // khung hình không có Resources riêng thì dùng chung với trang
    them = false; for (const g of ['XObject', 'Pattern']) for (const [a, , v] of nhom(g)) if (laLuong(v) && co(g, a) && !qua.has(v)) { qua.add(v); if ((g === 'Pattern' || v.dict.lookup(N('Subtype')) === N('Form')) && !v.dict.has(N('Resources'))) { docLenh(giaiMa(v), dung); if (xem.chat && dung.anhTrong) throw new Error('phucTap'); them = true; } }
  }
  for (const g of NHOM) {
    if (xem.chat && g === 'Properties') continue;                        // chỉ là nhãn đánh dấu, không vẽ gì
    const d = ctx.obj({}); for (const [a, b, v] of nhom(g)) {
      if (!co(g, a)) continue;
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
  if (cuaMat(xem, s)) throw new Error('chung'); if (xem.qua.has(s)) { if (xem.qua.get(s)) throw new Error('chung'); return; }
  xem.qua.set(s, true); BO.forEach(k => s.dict.delete(N(k))); const rieng = s.dict.has(N('Resources')), d = !rieng && xem.chat && s.dict.lookup(N('Subtype')) !== N('Image') && docLenh(giaiMa(s)); if (d && d.anhTrong) throw new Error('phucTap');
  if (rieng) s.dict.set(N('Resources'), tia(ctx, s.dict.lookup(N('Resources')), giaiMa(s), xem)); xem.qua.set(s, false);
}
/** Mọi khung hình, ảnh, luồng lệnh mà trang bị che có vẽ, kể cả qua ghi chú. Thà gom dư: tên nào xuất hiện cũng tính */
function gomMat(d, ds) {
  const ctx = d.context, mat = new Set(), daQua = new Map(), tuDien = x => x instanceof PDFDict ? x.entries().map(([a, b]) => [tenCua(a), ctx.lookup(b)]) : [];
  const them = (s, cha) => { if (!laLuong(s)) return; mat.add(s); for (const k of ['SMask', 'Mask']) { const m = s.dict.lookup(N(k)); if (laLuong(m)) mat.add(m); } if (laAnh(s)) return;
    const r = s.dict.lookup(N('Resources')) || cha, q = daQua.get(s) || new Set(); if (q.has(r)) return; q.add(r); daQua.set(s, q); theo(r, () => giaiMa(s)); };   // khung hình mượn Resources của trang: mỗi trang một nghĩa, phải xem lại từng lần
  const theo = (res, lay) => {
    if (!(res instanceof PDFDict)) return; let ten = new Set(); try { quetTen(lay(), ten); } catch (e) { ten = null; } const co = a => !ten || ten.has(a);
    for (const g of ['XObject', 'Pattern']) for (const [a, v] of tuDien(res.lookup(N(g)))) if (co(a)) them(v, res);
    for (const [a, v] of tuDien(res.lookup(N('ExtGState')))) if (co(a) && v instanceof PDFDict) { const m = v.lookup(N('SMask')); if (m instanceof PDFDict) them(m.lookup(N('G')), res); }
  };
  const hinhCua = (x, sau) => { if (laLuong(x)) them(x); else if (x instanceof PDFDict && sau < 4) tuDien(x).forEach(([, v]) => hinhCua(v, sau + 1)); };
  for (const i of ds) {
    const n = d.getPage(i).node, c = n.lookup(N('Contents')), L = c instanceof PDFArray ? c.asArray().map(r => ctx.lookup(r)) : c ? [c] : [];
    theo(n.Resources(), () => L.map(giaiMa).join('\n')); for (const s of L) if (!khongVe(s)) mat.add(s);
    const g = n.lookup(N('Annots')); if (g instanceof PDFArray) g.asArray().forEach(r => { const a = ctx.lookup(r); if (a instanceof PDFDict) hinhCua(a.lookup(N('AP')), 0); });
  }
  return mat;
}
/** Chỉ những khóa dưới đây được mang sang tệp mới; khóa lạ, siêu dữ liệu, dữ liệu riêng của phần mềm khác đều bỏ */
const DUOC = new Set(('Type Subtype Name Length Filter DecodeParms FFilter FDecodeParms K Columns Rows BlackIs1 EncodedByteAlign EndOfLine EndOfBlock DamagedRowsBeforeError Predictor Colors EarlyChange ColorTransform JBIG2Globals ' +
  'Width Height ColorSpace BitsPerComponent Intent ImageMask Mask SMask Decode Interpolate SMaskInData Matte FormType BBox Matrix Resources Group S I CS G BC TR N Alternate Range WhitePoint BlackPoint Gamma ' +
  'PatternType PaintType TilingType XStep YStep Shading ExtGState ShadingType Background AntiAlias Coords Domain Function Functions Bounds Encode Extend BitsPerCoordinate BitsPerFlag VerticesPerRow FunctionType Size BitsPerSample Order C0 C1 ' +
  'LW LC LJ ML D RI OP op OPM Font FL SM SA BM CA ca AIS TK BaseFont FirstChar LastChar Widths FontDescriptor Encoding ToUnicode DescendantFonts BaseEncoding Differences CMapName CIDSystemInfo Registry Ordering Supplement WMode UseCMap DW W DW2 W2 CIDToGIDMap ' +
  'FontName FontStretch FontWeight Flags FontBBox ItalicAngle Ascent Descent Leading CapHeight XHeight StemV StemH AvgWidth MaxWidth MissingWidth FontFile FontFile2 FontFile3 CharSet Length1 Length2 Length3').split(' ').map(N));
function locKhoa(ctx, o, xem) {
  const x = ctx.lookup(o); if (!x) return; if (laLuong(x) && cuaMat(xem, x)) throw new Error('chung'); if (xem.loc.has(x)) return; if (x instanceof PDFArray) { xem.loc.add(x); x.asArray().forEach(v => locKhoa(ctx, v, xem)); return; }
  const d = laLuong(x) ? x.dict : x; if (!(d instanceof PDFDict)) return; xem.loc.add(x); if (['Page', 'Pages', 'Catalog'].some(t => d.lookup(N('Type')) === N(t))) throw new Error('phucTap'); if (d.lookup(N('Subtype')) === N('Type3')) throw new Error('phucTap');
  for (const [k, v] of d.entries()) if (!DUOC.has(k)) d.delete(k); else if (k === N('Resources')) locTaiNguyen(ctx, ctx.lookup(v), xem); else locKhoa(ctx, v, xem);
}
function locTaiNguyen(ctx, r, xem) {
  if (!(r instanceof PDFDict) || xem.loc.has(r)) return; xem.loc.add(r);
  for (const [k, v] of r.entries()) { const g = ctx.lookup(v); if (!NHOM.includes(tenCua(k)) || !(g instanceof PDFDict)) { r.delete(k); continue; } g.entries().forEach(([, y]) => locKhoa(ctx, y, xem)); }
}
/** Ô biểu mẫu có giá trị mà chưa có hình: tự dựng hình. Chữ ngoài bảng La-tinh thì phông có sẵn không vẽ được: ghi vào sổ để báo, không để mất lặng lẽ */
async function dungHinhO(d, xem) {
  const ctx = d.context, thieu = new Set(), lay = (a, k) => { for (let i = 0; a instanceof PDFDict && i < 20; i++, a = a.lookup(N('Parent'))) if (a.has(N(k))) return a.lookup(N(k)); };
  const coHinh = a => { const p = a.lookup(N('AP')); return p instanceof PDFDict && !!p.lookup(N('N')); }, bieu = d.catalog.lookup(N('AcroForm')), canLai = bieu instanceof PDFDict && String(bieu.lookup(N('NeedAppearances'))) === 'true', cu = new Map();
  /* Tệp ghi NeedAppearances: hình đang có có thể là giá trị cũ. Chữ trong hình khác giá trị hiện tại thì phải dựng lại */
  const hinhCu = a => { if (!canLai || !['/Tx', '/Ch'].includes(String(lay(a, 'FT')))) return false; const v = lay(a, 'V'), g = x => x.normalize('NFC').replace(/\s/g, ''), s = a.lookup(N('AP')).lookup(N('N')); if (v && !(v instanceof PDFString || v instanceof PDFHexString) || !laLuong(s)) return true; let t = ''; try { t = [...giaiMa(s).matchAll(/\(((?:\\[\s\S]|[^\\()])*)\)/g)].map(m => PDFString.of(m[1]).decodeText()).join(''); } catch (e) { return true; } return g(t) !== g(v ? v.decodeText() : ''); };
  d.getPages().forEach((p, i) => { const g = p.node.lookup(N('Annots')); if (g instanceof PDFArray) g.asArray().forEach(r => { const a = ctx.lookup(r); if (!(a instanceof PDFDict) || a.lookup(N('Subtype')) !== N('Widget') || lay(a, 'FT') === N('Sig')) return; const co = a.lookup(N('F')), v = lay(a, 'V'); if (co instanceof PDFNumber && co.asNumber() & 34) return; if (coHinh(a)) { if (hinhCu(a)) { cu.set(a, a.get(N('AP'))); a.delete(N('AP')); thieu.add([a, i]); } return; } if (v instanceof PDFString || v instanceof PDFHexString ? v.decodeText() : v instanceof PDFArray ? v.size() : v && v !== N('Off')) thieu.add([a, i]); }); });
  if (!thieu.size) return; let ds = []; const f = await d.embedFont(P.StandardFonts.Helvetica); try { ds = d.getForm().getFields(); } catch (e) { /* biểu mẫu hỏng: các ô còn thiếu sẽ được báo */ }
  for (const o of ds) { let ws = []; try { ws = o.acroField.getWidgets(); } catch (e) { continue; } if (ws.some(w => [...thieu].some(x => x[0] === w.dict))) try { if (o.updateAppearances) o.updateAppearances(f); else o.defaultUpdateAppearances(); } catch (e) { /* phông không có chữ này */ } }
  await d.flush(); for (const [a, i] of thieu) if (cu.has(a)) { if (!coHinh(a)) { a.set(N('AP'), cu.get(a)); xem.anhO.add(i); } } else if (!coHinh(a)) xem.oNhap.add(i); else xem.veLai = (xem.veLai || new Set()).add(i);
}
/** Ghi chú không kèm hình mà trình đọc tự vẽ (tô sáng, gạch chân, khung…): khi che thì để cả trang thành ảnh cho khỏi mất */
const TU_VE = ['Highlight', 'Underline', 'StrikeOut', 'Squiggly', 'Ink', 'Line', 'Square', 'Circle', 'Polygon', 'PolyLine', 'FreeText', 'Stamp'].map(N);
/** In hình của ghi chú, ô biểu mẫu thẳng lên trang */
function inGhiChu(ctx, n, res, a, i, xem) {
  const co = a.lookup(N('F')); if (co instanceof PDFNumber && co.asNumber() & 34) return ''; const ap = a.lookup(N('AP')); if (!(ap instanceof PDFDict)) { if (xem.chat && TU_VE.includes(a.lookup(N('Subtype')))) throw new Error('phucTap'); return ''; }
  let r = ap.get(N('N')), s = ctx.lookup(r); if (s instanceof PDFDict && !laLuong(s)) { const k = a.lookup(N('AS')); if (!(k instanceof PDFName)) return ''; r = s.get(k); s = ctx.lookup(r); } if (!laLuong(s) || !(r instanceof PDFRef)) return '';
  const so = (d, k, md) => { const v = d.lookup(N(k)); return v instanceof PDFArray ? v.asArray().map(x => ctx.lookup(x).asNumber()) : md; }, b = so(s.dict, 'BBox', [0, 0, 1, 1]), m = so(s.dict, 'Matrix', [1, 0, 0, 1, 0, 0]), q = so(a, 'Rect', null); if (!q) return '';
  const X = [], Y = []; for (const [x, y] of [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]]) { X.push(m[0] * x + m[2] * y + m[4]); Y.push(m[1] * x + m[3] * y + m[5]); }
  const x0 = Math.min(...X), y0 = Math.min(...Y), sx = Math.abs(q[2] - q[0]) / (Math.max(...X) - x0 || 1), sy = Math.abs(q[3] - q[1]) / (Math.max(...Y) - y0 || 1), f = v => v.toFixed(4);
  sachKhung(ctx, s, xem); s.dict.set(N('Subtype'), N('Form')); let d = res.lookup(N('XObject')); if (!d) { d = ctx.obj({}); res.set(N('XObject'), d); } let ten = 'QvGhiChu' + i; while (d.has(N(ten))) ten += '_'; d.set(N(ten), r);
  return 'q ' + [sx, 0, 0, sy, Math.min(q[0], q[2]) - x0 * sx, Math.min(q[1], q[3]) - y0 * sy].map(f).join(' ') + ' cm /' + ten + ' Do Q\n';
}
const GIU = ['Type', 'Parent', 'MediaBox', 'CropBox', 'BleedBox', 'TrimBox', 'ArtBox', 'Rotate', 'Contents', 'Resources', 'Annots', 'Group', 'UserUnit', 'Tabs'];
/** chat: dùng khi che thông tin, in mọi ghi chú thành hình rồi bỏ hết phần kèm theo; không đọc được nội dung thì báo lỗi để cả trang thành ảnh */
function lamSach(d, i, chat, xem) {
  const ctx = d.context, n = d.getPage(i).node; for (const k of n.keys()) if (!GIU.includes(k.asString().slice(1))) n.delete(k);
  if (xem.oNhap.has(i)) throw new Error('oNhap'); let res = null; const goc = n.Resources();
  if (chat) { const c = n.lookup(N('Contents')), L = c instanceof PDFArray ? c.asArray().map(r => ctx.lookup(r)) : [c]; if (L.some(s => cuaMat(xem, s))) throw new Error('chung'); if (xem.anhO.has(i)) throw new Error('phucTap'); }
  try { n.normalize(); const c = n.Contents(); res = tia(ctx, goc, c ? c.asArray().map(r => giaiMa(ctx.lookup(r))).join('\n') : '', xem); } catch (e) { if (chat) throw e; res = goc ? goc.clone(ctx) : ctx.obj({}); if (res.has(N('XObject'))) res.set(N('XObject'), res.lookup(N('XObject')).clone(ctx)); }
  n.set(N('Resources'), res); const g = n.lookup(N('Annots')), con = []; let ve = '';
  if (g instanceof PDFArray) g.asArray().forEach((r, k) => {
    const a = ctx.lookup(r); if (!(a instanceof PDFDict)) return; const loai = a.lookup(N('Subtype')); if (loai === N('Popup')) return;
    if (chat || loai === N('Widget')) { ve += inGhiChu(ctx, n, res, a, k, xem); return; }
    const h = a.lookup(N('A')), lk = h instanceof PDFDict && h.lookup(N('S')) === N('URI'); if (loai === N('Link') && !lk) return;                    // liên kết trỏ sang trang khác sẽ kéo cả trang đó theo
    const m = a.clone(ctx); ['Parent', 'Popup', 'P', 'IRT', 'Dest', 'AA', 'RT', ...BO, ...(lk ? [] : ['A'])].forEach(x => m.delete(N(x))); con.push(ctx.register(m));
  });
  n.delete(N('Annots')); if (con.length) n.set(N('Annots'), ctx.obj(con)); if (ve) { const c = ctx.register(ctx.flateStream('q\n' + ve + 'Q\n')), m = n.lookup(N('Contents')); if (m instanceof PDFArray) n.set(N('Contents'), ctx.obj([...m.asArray(), c])); else n.set(N('Contents'), c); }
  if (chat) { n.delete(N('Tabs')); locTaiNguyen(ctx, res, xem); locKhoa(ctx, n.get(N('Contents')), xem); if (n.has(N('Group'))) locKhoa(ctx, n.get(N('Group')), xem); }
}
/** ds: [{ t: thứ tự tệp, i: trang, xoay }]; tep: [{ buf } | { jpeg, w, h }] */
async function lap(tep, ds, tien) {
  const ra = await moi(), mo = {}, trang = new Array(ds.length);
  for (let t = 0; t < tep.length; t++) {
    const viec = ds.map((x, k) => [x, k]).filter(x => x[0].t === t); if (!viec.length) continue;
    if (tep[t].jpeg) { for (const [, k] of viec) trang[k] = tep[t]; continue; }
    const d = mo[t] = await moTep(tep[t].buf), xem = soXem(false); await dungHinhO(d, xem); const khac = [...new Set(viec.map(x => x[0].i))]; khac.forEach(i => lamSach(d, i, false, xem));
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
  const m = new TextEncoder().encode(mk.normalize('NFKC')); if (m.length > 127) throw new Error('matKhauDai'); const chu = ngau(32), khoa = ngau(32), O = new Uint8Array(0), iv0 = new Uint8Array(16), hex = u => PDFHexString.of([...u].map(b => b.toString(16).padStart(2, '0')).join('')), ctx = d.context;
  const a = ngau(16), U = noi(await bam2B(m, a.subarray(0, 8), O), a), UE = await aesTron(await bam2B(m, a.subarray(8), O), iv0, khoa), b = ngau(16), Ow = noi(await bam2B(chu, b.subarray(0, 8), U), b), OE = await aesTron(await bam2B(chu, b.subarray(8), U), iv0, khoa);   // chu: mật khẩu chủ ngẫu nhiên, không ai giữ
  const Perms = await aesTron(khoa, iv0, noi(new Uint8Array([252, 255, 255, 255, 255, 255, 255, 255, 84, 97, 100, 98]), ngau(4))), K = await khoaAes(khoa), ma = async u => { const iv = ngau(16); return noi(iv, await aes(K, iv, u)); };
  const di = async o => {
    if (o instanceof PDFArray) { for (let i = 0; i < o.size(); i++) { const v = o.get(i); if (v instanceof PDFString || v instanceof PDFHexString) o.set(i, hex(await ma(v.asBytes()))); else await di(v); } }
    else if (o instanceof PDFDict) for (const [k, v] of o.entries()) { if (v instanceof PDFString || v instanceof PDFHexString) o.set(k, hex(await ma(v.asBytes()))); else await di(v); }
  };
  for (const [ref, o] of ctx.enumerateIndirectObjects()) {
    if (o instanceof PDFString || o instanceof PDFHexString) ctx.assign(ref, hex(await ma(o.asBytes()))); else if (laLuong(o)) { await di(o.dict); const e = await ma(o instanceof PDFRawStream ? o.contents : o.getContents()); o.dict.delete(N('Length')); ctx.assign(ref, PDFRawStream.of(o.dict, e)); } else await di(o);
  }
  if (!d.catalog.has(N('Version')) || !/^\/[2-9]/.test(String(d.catalog.lookup(N('Version'))))) d.catalog.set(N('Extensions'), ctx.obj({ ADBE: { BaseVersion: '1.7', ExtensionLevel: 8 } }));   // PDF 1.7 mức mở rộng 8 là nơi khai báo bản sửa đổi 6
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
  async xemChe(d) { const p = await moTep(d.buf), lop = p.catalog.has(N('OCProperties')), phai = [], xem = soXem(true, gomMat(p, d.che)); await dungHinhO(p, xem); for (let i = 0; i < p.getPageCount(); i++) if (!d.che.includes(i)) { try { if (lop) throw 0; lamSach(p, i, true, xem); } catch (e) { if (xem.oNhap.has(i) || xem.veLai && xem.veLai.has(i)) throw new Error('oNhap'); phai.push(i); } } return { phai }; },
  /** anh: { số trang: { jpeg, W, H (điểm in) } }; che: các trang có ô che */
  async che(d, tien) {
    const goc = await moTep(d.buf), n = goc.getPageCount(), con = [...Array(n).keys()].filter(i => !d.anh[i]), xem = soXem(true, gomMat(goc, d.che)), ra = await moi(); await dungHinhO(goc, xem); con.forEach(i => lamSach(goc, i, true, xem)); const chep = await ra.copyPages(goc, con);
    for (let i = 0; i < n; i++) { const a = d.anh[i]; if (!a) ra.addPage(chep[con.indexOf(i)]); else ra.addPage([a.W, a.H]).drawImage(await ra.embedJpg(a.jpeg), { x: 0, y: 0, width: a.W, height: a.H }); tien((i + 1) / n); } return luu(ra);
  },
  khoa: async d => khoaTep(await moTep(d.buf), d.mk)
};
let hang = Promise.resolve();
onmessage = e => { const m = e.data; hang = hang.then(async () => { try { const kq = await VIEC[m.viec](m.dl, tien => postMessage({ id: m.id, tien })); postMessage({ id: m.id, kq }, kq.buf ? [kq.buf] : []); } catch (x) { postMessage({ id: m.id, loi: String(x && x.message || x) }); } }); };
