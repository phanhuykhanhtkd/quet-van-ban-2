/* Đọc tệp PDF bằng pdf.js (Mozilla, chép sẵn trong thu-vien). Chỉ tải khi mở tệp PDF. Dùng để xem trang và dựng trang bị che thành ảnh. */
const TV = new URL('../thu-vien/pdf-doc/', import.meta.url).href; let lib = null, hong = 0;
/* Safari nhớ cả lần tải hỏng, nên lần sau phải gọi địa chỉ hơi khác */
const tai = () => lib || (lib = import('../thu-vien/pdf-doc/pdf.min.js' + (hong ? '?' + hong : '')).then(m => { m.GlobalWorkerOptions.workerSrc = TV + 'pdf.worker.min.js'; return m; }, () => { lib = null; hong++; throw new Error('mang'); }));
export async function moPdf(buf, matKhau) {
  const m = await tai();
  try { return await m.getDocument({ data: new Uint8Array(buf.slice(0)), password: matKhau, isEvalSupported: false, useWasm: false, wasmUrl: TV, enableXfa: false, verbosity: 0 }).promise; }
  catch (e) { throw new Error(e && e.name === 'PasswordException' ? 'khoa' : 'tep'); }
}
/** Vẽ trang i (đếm từ 0) lên canvas mới, bề ngang hoặc tỉ lệ cho trước. Trả { c, W, H }: canvas và khổ trang tính bằng điểm in */
export async function veTrang(pdf, i, { rong, dpi, toiDa = 4000 }) {
  const p = await pdf.getPage(i + 1), v1 = p.getViewport({ scale: 1 }), k = Math.min(rong ? rong / v1.width : dpi / 72, toiDa / Math.max(v1.width, v1.height)), v = p.getViewport({ scale: k }), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(v.width)); c.height = Math.max(1, Math.round(v.height)); await p.render({ canvas: c, viewport: v }).promise; p.cleanup(); return { c, W: v1.width, H: v1.height };
}
export const thanhJpeg = (c, q) => new Promise((ok, loi) => c.toBlob(b => { c.width = c.height = 1; b ? ok(b) : loi(new Error('anh')); }, 'image/jpeg', q));
export const chuTrang = async (pdf, i) => (await (await pdf.getPage(i + 1)).getTextContent()).items.map(x => x.str || '').join('');
