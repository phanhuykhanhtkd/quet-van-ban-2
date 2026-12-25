/* Ghi PDF 1.4 từ các ảnh JPEG, tên tệp tiếng Việt, gói nhiều ảnh thành một tệp zip. Không dùng thư viện ngoài. Đơn vị: mm. */
import { phongRong, lenhChu } from './lop-chu.js';
const PT = 72 / 25.4, so = v => String(Math.round(v * 100) / 100), HAI = n => String(n).padStart(2, '0');
const byte = s => Uint8Array.from(s, c => c.charCodeAt(0) & 255);
const hex16 = s => { let r = 'FEFF'; for (let i = 0; i < s.length; i++) r += s.charCodeAt(i).toString(16).padStart(4, '0').toUpperCase(); return '<' + r + '>'; };
/** Bề rộng chữ số Times là nửa cỡ chữ */
const CHU_SO = 13, LE_SO = 12;

/** ds: [{ jpeg: Uint8Array, w, h, trang: [rộng, cao], dat: [x, y, rộng, cao], so?: số trang, chu?: [chữ có vị trí] }]. Trả các mảnh để ghép thành Blob */
export function ghiPdf(ds, { ten = '', luc = new Date() } = {}) {
  const phan = [], vt = [0]; let dai = 0, soDt = 4;
  const them = x => { const u = typeof x === 'string' ? byte(x) : x; phan.push(u); dai += u.length; }, dt = (n, nd) => { vt[n] = dai; them(n + ' 0 obj\n'); nd.forEach(them); them('\nendobj\n'); };
  them('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'); const trang = [], cc = ds.some(t => t.chu && t.chu.length); if (cc) { phongRong(5).forEach(([n, nd]) => dt(n, nd)); soDt = 10; }
  for (const t of ds) {
    const anh = ++soDt, nd = ++soDt, tr = ++soDt, [x, y, w, h] = t.dat, [W, H] = t.trang;
    dt(anh, ['<</Type/XObject/Subtype/Image/Width ' + t.w + '/Height ' + t.h + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + t.jpeg.length + '>>\nstream\n', t.jpeg, '\nendstream']);
    let l = 'q ' + so(w * PT) + ' 0 0 ' + so(h * PT) + ' ' + so(x * PT) + ' ' + so((H - y - h) * PT) + ' cm /A Do Q';
    if (t.so) l += '\nBT /F ' + CHU_SO + ' Tf 0 g ' + so(W * PT / 2 - String(t.so).length * CHU_SO / 4) + ' ' + so((H - LE_SO) * PT) + ' Td (' + t.so + ') Tj ET';
    if (t.chu && t.chu.length) l += '\n' + lenhChu(t.chu, t.dat, H);
    dt(nd, ['<</Length ' + l.length + '>>\nstream\n' + l + '\nendstream']);
    dt(tr, ['<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + so(W * PT) + ' ' + so(H * PT) + ']/Resources<</XObject<</A ' + anh + ' 0 R>>/Font<</F 4 0 R' + (cc ? '/U 5 0 R' : '') + '>>>>/Contents ' + nd + ' 0 R>>']); trang.push(tr);
  }
  dt(1, ['<</Type/Catalog/Pages 2 0 R>>']); dt(2, ['<</Type/Pages/Count ' + trang.length + '/Kids[' + trang.map(n => n + ' 0 R').join(' ') + ']>>']);
  dt(3, ['<</Title' + hex16(ten) + '/CreationDate(D:' + luc.getUTCFullYear() + [luc.getUTCMonth() + 1, luc.getUTCDate(), luc.getUTCHours(), luc.getUTCMinutes(), luc.getUTCSeconds()].map(HAI).join('') + 'Z)>>']);
  dt(4, ['<</Type/Font/Subtype/Type1/BaseFont/Times-Roman/Encoding/WinAnsiEncoding>>']);
  const x = dai; let b = 'xref\n0 ' + (soDt + 1) + '\n0000000000 65535 f \n'; for (let i = 1; i <= soDt; i++) b += String(vt[i]).padStart(10, '0') + ' 00000 n \n';
  them(b + 'trailer\n<</Size ' + (soDt + 1) + '/Root 1 0 R/Info 3 0 R>>\nstartxref\n' + x + '\n%%EOF\n'); return phan;
}

/** Tên tệp giữ dấu tiếng Việt, bỏ ký tự Windows và iPhone không nhận, không dài quá 180 byte để còn chỗ cho đuôi tệp */
export function tenTep(ten, duoi) {
  let s = String(ten || '').normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, '').replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').replace(/^[\s.-]+|[\s.-]+$/g, '');
  if (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s)) s += '-1';
  const m = new TextEncoder(); let k = [...s]; while (m.encode(k.join('')).length > 180) k.pop(); s = k.join('').replace(/[\s.-]+$/, '');
  return (s || 'tai-lieu') + '.' + duoi;
}

/* ---------- zip không ép dữ liệu (JPEG vốn đã gọn), tên tệp ghi UTF-8 ---------- */
let bang; const crc = u => { if (!bang) bang = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n; }); let c = -1; for (let i = 0; i < u.length; i++) c = bang[(c ^ u[i]) & 255] ^ c >>> 8; return ~c >>> 0; };
/** ds: [[tên, Uint8Array]] */
export function goiZip(ds, luc = new Date()) {
  const phan = [], muc = []; let dai = 0, gio = luc.getHours() << 11 | luc.getMinutes() << 5 | luc.getSeconds() >> 1, ngay = luc.getFullYear() - 1980 << 9 | luc.getMonth() + 1 << 5 | luc.getDate();
  const khoi = d => { const v = new DataView(new ArrayBuffer(d.reduce((s, x) => s + x[1], 0))); let o = 0; d.forEach(([g, n]) => { n === 4 ? v.setUint32(o, g, true) : v.setUint16(o, g, true); o += n; }); return new Uint8Array(v.buffer); };
  for (const [ten, u] of ds) {
    const t = new TextEncoder().encode(ten), chung = [[20, 2], [0x800, 2], [0, 2], [gio, 2], [ngay, 2], [crc(u), 4], [u.length, 4], [u.length, 4], [t.length, 2], [0, 2]], d = khoi([[0x04034b50, 4], ...chung]);
    muc.push(khoi([[0x02014b50, 4], [20, 2], ...chung, [0, 2], [0, 2], [0, 2], [0, 4], [dai, 4]]), t); phan.push(d, t, u); dai += d.length + t.length + u.length;
  }
  const n = muc.reduce((s, u) => s + u.length, 0); return [...phan, ...muc, khoi([[0x06054b50, 4], [0, 2], [0, 2], [ds.length, 2], [ds.length, 2], [n, 4], [dai, 4], [0, 2]])];
}
/** Dung lượng cho người đọc: 640 KB, 2,1 MB */
export const nang = b => (b < 1e6 ? Math.max(1, Math.round(b / 1000)) + ' KB' : (b / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' MB');
