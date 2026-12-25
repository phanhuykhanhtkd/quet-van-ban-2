/* Chuyển đổi tệp ngay trên máy. Bộ chuyển Word, Excel, PowerPoint và bộ nhận dạng chữ chỉ tải khi bấm chuyển. */
import { CHU, dien } from './chu.js';
import { goi, tat } from './may.js';
import { ghiPdf, tenTep } from './pdf.js';
import { moPdf, veTrang, thanhJpeg } from './doc-pdf.js';
const T = CHU.chuyenDoi, A4 = [210, 297];
export const TOI_DA = 50e6, TRANG = 100, NANG = { may: 11335331, Tinos: 1188466, Carlito: 1152764, LiberationSans: 855595 };   // dung lượng tệp trong thu-vien/office2pdf, kiem-thu/chuyen-doi.js đối chiếu lại
/** Phần còn phải tải cho tệp này, tính bằng byte */
export async function canTai(bo) { const co = async f => { try { return !!await caches.match(new URL('../thu-vien/office2pdf/' + f, import.meta.url).href); } catch (e) { return false; } }; let n = await co('office2pdf_bg.wasm.gz') ? 0 : NANG.may; for (const b of bo) if (!await co(b + '-BoldItalic.ttf.gz')) n += NANG[b]; return n; }
/** Dừng thật: tắt mọi luồng đang làm */
export const dungDoi = async () => { tat('doi'); tat('xuat'); (await import('./nhan-chu.js')).dongMay(); };
const may = async () => (await import('./nhan-chu.js'));
/** tep: { ten, files, buf, loai, pdf, n }; bao(câu, phần đã xong). Trả { tep: [File], n, canh: [câu cần xem], bang } */
export async function doi(tu, sang, tep, bao, con) {
  const ten = tep.ten, f = (d, duoi, kieu) => new File(Array.isArray(d) ? d : [d], tenTep(ten, duoi), { type: kieu }), pdfKieu = 'application/pdf', canh = [];
  if (tu === 'anh') {
    const ds = []; for (const [i, a] of tep.files.entries()) { con(); bao(dien(T.dangTrang, { n: i + 1, tong: tep.files.length }), i / tep.files.length); let k; try { k = await goi('anhPdf', { buf: await a.arrayBuffer() }); } catch (e) { throw new Error('tep'); } const [W, H] = k.w > k.h * 1.1 ? [A4[1], A4[0]] : A4, r = Math.min(W / k.w, H / k.h); ds.push({ jpeg: new Uint8Array(k.jpeg), w: k.w, h: k.h, trang: [W, H], dat: [(W - k.w * r) / 2, (H - k.h * r) / 2, k.w * r, k.h * r] }); }
    return { tep: [f(ghiPdf(ds, { ten }), 'pdf', pdfKieu)], n: ds.length, canh };
  }
  if (sang === 'pdf') {
    bao(T.dangTai, 0); let r; try { r = await goi('office', { buf: tep.buf, loai: tep.loai, bo: tep.bo, tong: tep.lanDau || 1 }, [], { ten: 'doi', tien: k => bao(k < 0.7 ? T.dangTai : T.dangDung, k) }); } catch (e) { throw ['dung', 'mang'].includes(e.message) ? e : new Error('chuyen'); }
    con(); bao(T.dangKiem, 0.95); const kq = f(r.buf, 'pdf', pdfKieu), pdf = await moPdf(await kq.arrayBuffer()), n = pdf.numPages; if (tep.n && tep.n !== n) canh.push(dien(T.lech, { tu: T[tu], truoc: tep.n, sau: n })); return { tep: [kq], n, khop: tep.n === n, canh };
  }
  const pdf = tep.pdf, n = pdf.numPages, moi = i => bao(dien(T.dangTrang, { n: i + 1, tong: n }), i / n);
  if (sang === 'anh') {
    const ds = []; for (let i = 0; i < n; i++) { con(); moi(i); const { c } = await veTrang(pdf, i, { dpi: 200 }); ds.push(new File([await thanhJpeg(c, 0.88)], tenTep(n > 1 ? dien(CHU.xuatTep.trangAnh, { ten, n: i + 1 }) : ten, 'jpg'), { type: 'image/jpeg' })); } return { tep: ds, n, canh };
  }
  const X = await import('./xlsx-pptx.js');
  if (sang === 'powerpoint') {
    const ds = []; for (let i = 0; i < n; i++) { con(); moi(i); const { c, W, H } = await veTrang(pdf, i, { dpi: 170 }); ds.push({ W, H, jpeg: new Uint8Array(await (await thanhJpeg(c, 0.85)).arrayBuffer()) }); } return { tep: [f(X.taoPptx(ds), 'pptx', X.KIEU_PP)], n, canh, dau: ds[0].jpeg };
  }
  const { docTrangPdf, noiTrang, noiBang } = await import('./tu-pdf.js'), trang = []; let quet = 0, cu = false, N = null;
  try {
    for (let i = 0; i < n; i++) { con(); moi(i); const t = await docTrangPdf(pdf, i, { doc: async a => { N = await may(); con(); return N.docDong(a, v => bao(dien(T.dangChu, { n: i + 1, tong: n }), (i + v) / n)); } }); quet += t.quet ? 1 : 0; cu = cu || t.cu; trang.push(t); }
  } finally { if (N) N.dongMay(); tat('doi'); }
  if (cu) canh.push(T.maCuPdf);
  if (sang === 'word') { if (trang.every(t => !t.khoi.length)) throw new Error('khongChu'); const D = await import('./docx.js'); if (quet) canh.push(dien(T.coQuet, { n: quet })); return { tep: [f(D.taoDocx(noiTrang(trang), { ghiChu: quet ? CHU.xuatTep.wordGhiChu : '' }), 'docx', D.KIEU_WORD)], n, canh }; }
  for (let i = n - 1; i > 0; i--) { const t = trang[i - 1].bang; if (noiBang(t[t.length - 1], trang[i].bang[0])) trang[i].bang.shift(); }
  const bang = trang.flatMap((t, i) => t.bang.map((b, j) => ({ ten: dien(T.tenBang, { t: i + 1, b: j + 1 }), bang: b.bang.map(h => h.map(o => o.map(w => w.s).join(' '))), gop: b.gop, rong: b.rong }))); if (!bang.length) throw new Error('khongBang'); if (quet) canh.push(dien(T.coQuetBang, { n: quet }));
  return { tep: [f(X.taoXlsx(bang), 'xlsx', X.KIEU_EXCEL)], n, bang: bang.length, canh };
}
