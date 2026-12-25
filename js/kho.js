/* Lưu trên máy bằng IndexedDB. Bản 1 và bản 2 cùng tên miền nên tên cơ sở dữ liệu phải khác nhau.
 * ho-so: { id, ten, loai, tao, sua, xoa?, trang: […] }   anh: JPEG gốc   thu: ảnh thu nhỏ đã xử lý */
const TEN = 'quet-van-ban-2', BANG = ['ho-so', 'anh', 'thu'];
let db = null;
const mo = () => db || (db = new Promise((ok, loi) => {
  const r = indexedDB.open(TEN, 1);
  r.onupgradeneeded = () => BANG.forEach(b => r.result.createObjectStore(b));
  r.onsuccess = () => { const d = r.result; d.onversionchange = () => { d.close(); db = null; }; d.onclose = () => { db = null; }; ok(d); };
  r.onerror = () => { db = null; loi(r.error); };
}));
/** Chạy một giao dịch: hoặc ghi trọn, hoặc không ghi gì. Safari đôi khi đánh rơi kết nối sau khi máy ngủ nên thử lại một lần. */
async function gd(bang, che, viec, lan) {
  try {
    const d = await mo();
    return await new Promise((ok, loi) => {
      const t = d.transaction(bang, che, che === 'readwrite' ? { durability: 'strict' } : undefined), o = {}; let sai = null;
      t.oncomplete = () => ok(o.kq); t.onabort = t.onerror = () => loi(sai || t.error || new Error('kho'));
      try { viec(t, o); } catch (e) { sai = e; t.abort(); }
    });
  } catch (e) { if (!lan && (e.name === 'InvalidStateError' || e.name === 'UnknownError')) { db = null; return gd(bang, che, viec, 1); } throw e; }
}
const lay = (b, k) => gd([b], 'readonly', (t, o) => { t.objectStore(b).get(k).onsuccess = e => { o.kq = e.target.result; }; });
export const docAnh = k => lay('anh', k), docThu = k => lay('thu', k);
export const tatCa = () => gd(['ho-so'], 'readonly', (t, o) => { t.objectStore('ho-so').getAll().onsuccess = e => { o.kq = e.target.result; }; });
/** Đọc hồ sơ mới nhất, sửa, ghi lại, kèm ảnh, trong cùng một giao dịch.
 * them: { anh: { khóa: dữ liệu }, thu: {…}, xoaAnh: […], xoaThu: […] }; giuSua: không tính là vừa sửa; moi: hồ sơ dùng khi chưa có; sua trả false thì bỏ, không ghi gì. */
export const suaHoSo = (id, sua, them = {}, moi) => gd(BANG, 'readwrite', (t, o) => {
  const h = t.objectStore('ho-so');
  h.get(id).onsuccess = e => {
    const r = e.target.result || moi; if (!r || sua(r) === false) return;
    if (!them.giuSua) r.sua = Date.now(); h.put(r, id); o.kq = r;
    for (const b of ['anh', 'thu']) { const s = t.objectStore(b); for (const k in them[b] || {}) s.put(them[b][k], k); }
    (them.xoaAnh || []).forEach(k => t.objectStore('anh').delete(k)); (them.xoaThu || []).forEach(k => t.objectStore('thu').delete(k));
  };
});
/** Xóa hẳn một hồ sơ cùng ảnh của nó, trừ ảnh hồ sơ khác còn dùng */
export const xoaHan = id => gd(BANG, 'readwrite', t => {
  const h = t.objectStore('ho-so'); h.getAll().onsuccess = e => {
    const ma = r => [r.trang.flatMap(x => [...x.phan, x.moi].filter(Boolean).map(p => p.anh)), r.trang.map(x => x.id)], cu = e.target.result.find(r => r.id === id); if (!cu) return; const con = e.target.result.filter(r => r.id !== id).map(ma), bo = ma(cu); h.delete(id);
    ['anh', 'thu'].forEach((b, i) => { const giu = new Set(con.flatMap(c => c[i])); bo[i].forEach(k => { if (!giu.has(k)) t.objectStore(b).delete(k); }); });
  };
});
/** Dọn hồ sơ đã xóa hẳn và ảnh không còn trang nào dùng (sót lại khi trang bị đóng giữa chừng) */
export const don = han => gd(BANG, 'readwrite', t => {
  const h = t.objectStore('ho-so');
  h.getAll().onsuccess = e => {
    const con = e.target.result.filter(r => { if (r.xoa && r.xoa < han || !r.trang.length) { h.delete(r.id); return false; } return true; }), anh = new Set(con.flatMap(r => r.trang.flatMap(x => [...x.phan, x.moi].filter(Boolean).map(p => p.anh)))), thu = new Set(con.flatMap(r => r.trang.map(x => x.id)));
    for (const [b, giu] of [['anh', anh], ['thu', thu]]) { const s = t.objectStore(b); s.getAllKeys().onsuccess = v => v.target.result.forEach(k => { if (!giu.has(k)) s.delete(k); }); }
  };
});
