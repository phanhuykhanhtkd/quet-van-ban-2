/* Tài liệu còn ở trang quét bản 1 (cùng tên miền, cơ sở dữ liệu khác). CHỈ ĐỌC: mọi giao dịch đều là 'readonly', không tạo, không ghi, không xóa gì bên đó. */
import { CHU, dien } from './chu.js';
import { chepVao } from './du-lieu.js';
const TEN = 'quet-van-ban', DAU = 'qv2-chep-ban-1';
const mo = () => new Promise(ok => { let r; try { r = indexedDB.open(TEN); } catch (e) { return ok(null); } r.onupgradeneeded = () => r.transaction.abort(); r.onsuccess = () => { const d = r.result; d.onversionchange = () => d.close(); if (['anh', 'thu', 'phien'].every(b => d.objectStoreNames.contains(b))) ok(d); else { d.close(); ok(null); } }; r.onerror = e => { e.preventDefault(); ok(null); }; });   // máy chưa từng mở bản 1: hủy ngay, không để lại gì
const lay = (d, b, k) => new Promise((ok, loi) => { const q = d.transaction(b, 'readonly').objectStore(b).get(k); q.onsuccess = () => ok(q.result); q.onerror = () => loi(q.error); });
const dau = luc => { try { if (luc !== undefined) localStorage.setItem(DAU, luc); return localStorage.getItem(DAU); } catch (e) { return null; } };
/** Có gì để chép không: { n, luc } hoặc null. Đã chép hoặc đã chọn “Để sau” với đúng bản ấy thì thôi nhắc */
export async function conGi() { const d = await mo(); if (!d) return null; try { const p = await lay(d, 'phien', 'dang'), n = p && Array.isArray(p.trang) ? p.trang.length : 0; return n && dau() !== String(p.luc) ? { n, luc: p.luc } : null; } catch (e) { return null; } finally { d.close(); } }
export const thoi = luc => { dau(String(luc)); };
export async function chep(tien) {
  const d = await mo(); if (!d) throw new Error('kho');
  try {
    const p = await lay(d, 'phien', 'dang'), luc = +p.luc || Date.now(), ngay = new Date(luc), HAI = n => String(n).padStart(2, '0'), ten = (p.meta && p.meta.trichYeu || '').trim() || dien(CHU.hoSo.tuBanCu, { ngay: HAI(ngay.getDate()) + '-' + HAI(ngay.getMonth() + 1) + '-' + ngay.getFullYear() });
    const LOC = ['goc', 'mau', 'xam', 'den'];
    const trang = p.trang.map(t => async () => {
      const anh = {}, phan = [], id = 'b1-' + t.id; for (const x of t.phan) { const b = await lay(d, 'anh', x.anh); if (!b) continue; const k = 'b1-' + x.anh; anh[k] = b; phan.push({ anh: k, w: x.w, h: x.h, goc: x.goc.map(g => [g[0], g[1]]), tin: true, xoay: ((x.xoay || 0) + (t.xoay || 0)) % 4, tay: [], canhBao: [...(x.canhBao || [])] }); }
      if (!phan.length) throw new Error('kho'); return { t: { id, kieu: phan.length > 1 ? 'the' : 'a4', loc: LOC.includes(t.loc) ? t.loc : 'mau', trang: 70, dam: 50, phan }, anh, thu: await lay(d, 'thu', t.id) };
    });
    const hs = await chepVao('b1-' + luc.toString(36), ten, luc, trang, tien); thoi(p.luc); return hs;
  } finally { d.close(); }
}
