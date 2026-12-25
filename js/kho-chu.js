/* Chữ đã nhận dạng của từng trang. Cơ sở dữ liệu riêng để kho hồ sơ không phải đổi phiên bản (muốn quay về bản trước vẫn mở được hồ sơ). */
let db = null;
const mo = () => db || (db = new Promise((ok, loi) => { const r = indexedDB.open('quet-van-ban-2-chu', 1); r.onupgradeneeded = () => r.result.createObjectStore('chu'); r.onsuccess = () => { const d = r.result; d.onversionchange = d.onclose = () => { d.close(); db = null; }; ok(d); }; r.onerror = () => { db = null; loi(r.error); }; }));
async function gd(che, f, lan) { try { const d = await mo(); return await new Promise((ok, loi) => { const t = d.transaction('chu', che), o = {}; t.oncomplete = () => ok(o.kq); t.onabort = t.onerror = () => loi(t.error || new Error('kho')); f(t.objectStore('chu'), o); }); } catch (e) { if (!lan && (e.name === 'InvalidStateError' || e.name === 'UnknownError')) { db = null; return gd(che, f, 1); } throw e; } }
export const docChu = id => gd('readonly', (s, o) => { s.get(id).onsuccess = e => { o.kq = e.target.result; }; });
export const ghiChu = (id, c) => gd('readwrite', s => { s.put(c, id); });
/** Map mã trang → bản chữ, để tìm kiếm */
export const moiTrang = () => gd('readonly', (s, o) => { const m = o.kq = new Map(); s.openCursor().onsuccess = e => { const c = e.target.result; if (c) { m.set(c.key, c.value); c.continue(); } }; });
/** Bỏ chữ của trang không còn trong hồ sơ nào (kể cả hồ sơ đang nằm ở Đã xóa gần đây) */
export const donChu = giu => gd('readwrite', s => { s.getAllKeys().onsuccess = e => e.target.result.forEach(k => { if (!giu.has(k)) s.delete(k); }); });
