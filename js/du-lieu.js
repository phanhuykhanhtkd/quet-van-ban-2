/* Trạng thái dùng chung: hồ sơ, trang, cài đặt. Mọi thay đổi ghi xuống máy ngay rồi mới báo cho màn hình vẽ lại. */
import { CHU, dien } from './chu.js';
import * as K from './kho.js';
import { goi } from './may.js';

export const S = { ds: [], hs: null, xem: 0, chep: Object.assign({ tuChup: true, netCao: false }, doc('qv2-cai-dat')) };
function doc(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
const ghi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* duyệt riêng tư */ } };
export const luuCaiDat = d => { Object.assign(S.chep, d); ghi('qv2-cai-dat', S.chep); };
const nghe = new Set(); export const theoDoi = f => { nghe.add(f); return () => nghe.delete(f); }; const baoTin = () => nghe.forEach(f => f());
export const ma = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const CA = () => [[0, 0], [1, 0], [1, 1], [0, 1]];
const sap = () => { S.ds.sort((a, b) => b.sua - a.sua); };
export const chon = hs => { S.hs = hs; S.xem = 0; ghi('qv2-hs', { id: hs && hs.id }); };
export const conDo = () => S.ds.filter(h => h.trang.length && !h.xoa);
export const trangMo = t => t.phan.some(p => (p.canhBao || []).some(k => k === 'mo' || k === 'loa' || k === 'toi'));
export const canXem = t => t.phan.some(p => (p.canhBao || []).some(k => k === 'mep' || k === 'goc'));

/** Câu báo lỗi cho người dùng, không hiện mã lỗi trơ trọi */
export const cauLoi = e => e && e.name === 'QuotaExceededError' ? CHU.loi.hetCho : e && e.message === 'tep' ? CHU.loi.tepHong : e && e.message === 'khoa' ? CHU.loi.tepKhoa : e && e.message === 'mangChu' ? CHU.loi.mangChu : e && e.message === 'oNhap' ? CHU.loi.oNhap : e && (e.message === 'mang' || e.message === 'luong' && !navigator.onLine) ? CHU.chung.khongMoDuoc : CHU.loi.chung;

/** Ngày kiểu Việt Nam: hôm nay, hôm qua, 23/12 */
export const luc = t => { const d = new Date(t), n = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return n < 1 ? CHU.taiLieu.homNay : n === 1 ? CHU.taiLieu.homQua : d.getDate() + '/' + (d.getMonth() + 1); };

/* ---------- ảnh thu nhỏ ---------- */
const url = {};
const boUrl = id => { if (url[id]) { const u = url[id]; delete url[id]; u.then(v => v && setTimeout(() => URL.revokeObjectURL(v), 3000)); } };
export const urlThu = id => url[id] || (url[id] = K.docThu(id).then(b => { if (!b) { delete url[id]; return ''; } return URL.createObjectURL(new Blob([b], { type: 'image/jpeg' })); }).catch(() => { delete url[id]; return ''; }));
/** Gắn ảnh cho mọi <img data-thu="mã trang"> trong o */
export function ganThu(o) { o.querySelectorAll('img[data-thu]').forEach(async i => { const id = i.dataset.thu, u = await urlThu(id); if (!u) i.dataset.trong = '1'; else delete i.dataset.trong; if (u && i.dataset.thu === id && i.getAttribute('src') !== u) i.src = u; }); }

/* ---------- đọc lên, sửa ---------- */
export async function nap() {
  const ds = await K.tatCa(), id = (S.hs || doc('qv2-hs')).id; S.ds = ds; sap(); S.hs = conDo().find(h => h.id === id) || null; baoTin();
}
async function sua(id, f, them, moi) {
  const r = await K.suaHoSo(id, f, them, moi); if (!r) return null;
  const i = S.ds.findIndex(h => h.id === id); if (i < 0) S.ds.push(r); else S.ds[i] = r; if (S.hs && S.hs.id === id) S.hs = r; sap(); return r;
}
/** giuSua: việc ghi chú như đánh dấu sao lưu, không tính là vừa sửa */
export const suaHoSo = async (f, hs = S.hs, giuSua) => { const r = await sua(hs.id, f, { giuSua }); baoTin(); return r; };
/** Trang kèm ảnh gốc, để gửi sang luồng xử lý */
export async function trangDu(t) { const phan = []; for (const p of t.phan) phan.push(Object.assign({}, p, { buf: await K.docAnh(p.anh) })); return Object.assign({}, t, { phan }); }

const HAI = n => String(n).padStart(2, '0');
function hoSoMoi(loai) { const d = new Date(), ten = dien(CHU.hoSo.tenMoi, { loai: CHU.hoSo[loai], ngay: HAI(d.getDate()) + '-' + HAI(d.getMonth() + 1) + '-' + d.getFullYear(), gio: d.getHours() + 'h' + HAI(d.getMinutes()) }); return { id: ma(), ten, tenTuDat: ten, loai, tao: +d, trang: [] }; }

/* ---------- thêm trang: lưu ảnh gốc trước, xử lý sau ---------- */
let hang = Promise.resolve(); export const cho = { n: 0 };           // mỗi lúc chỉ xử lý một ảnh
/** o: { loai: cong-van | the | hoa-don, tuMay: ảnh từ máy ảnh trong trang, thay: mã trang cần thay, xem: cần ảnh xem trước }.
 * Trả { luu: xong khi ảnh gốc đã nằm trong máy, xong: xong khi đã xử lý } */
export function themAnh(blob, o) {
  cho.n++;
  const p = { anh: ma(), w: 0, h: 0, goc: CA(), xoay: 0, tay: [], canhBao: [], cho: o.tuMay ? 'may' : 'tep' }, kieu = o.loai === 'cong-van' ? 'a4' : o.loai; let id = ma();
  const luu = (async () => {
    const buf = await blob.arrayBuffer(); let moi = null; if (!S.hs) { moi = hoSoMoi(o.loai); S.hs = moi; }
    const hs = S.hs, r = await sua(hs.id, h => {
      const cu = o.thay && h.trang.find(t => t.id === o.thay), cuoi = h.trang[h.trang.length - 1];
      if (cu) { id = cu.id; p.thay = cu.phan.map(x => x.anh); cu.moi = p; return; }                        // bản cũ còn nguyên tới khi bản mới xử lý xong
      if (kieu === 'the' && cuoi && cuoi.kieu === 'the' && cuoi.phan.length === 1) { id = cuoi.id; cuoi.phan.push(p); return; }
      h.trang.push({ id, kieu, loc: kieu === 'the' ? 'goc' : kieu === 'hoa-don' ? 'xam' : 'mau', trang: 70, dam: kieu === 'hoa-don' ? 65 : 50, phan: [p] });
    }, { anh: { [p.anh]: buf } }, moi);
    if (!r) throw new Error('kho'); if (moi) chon(r); baoTin(); return { hs: r, id, buf };
  })();
  luu.catch(() => { if (S.hs && !S.ds.includes(S.hs)) S.hs = null; });
  const xong = hang.then(async () => { const l = await luu; return xuLy(l.hs.id, l.id, p.anh, l.buf, o.xem); });
  hang = xong.catch(() => {}).then(() => { cho.n--; }); return { luu, xong };
}
async function xuLy(hsId, id, khoa, buf, xem) {
  const hs = S.ds.find(h => h.id === hsId), t = hs && hs.trang.find(x => x.id === id); if (!t) return null;
  const p0 = [t.moi, ...t.phan].find(x => x && x.anh === khoa); if (!p0) return null;
  let kq; try { kq = await goi('nhap', { buf, maLai: p0.cho === 'tep', xem, trang: { kieu: t.kieu, loc: t.loc, trang: t.trang, dam: t.dam } }); }
  catch (e) {                                                        // không đọc được ảnh: bỏ đúng phần đó, giữ nguyên các trang khác
    if (e.message === 'luong') throw e;
    await sua(hsId, h => { const x = h.trang.find(y => y.id === id); if (!x) return false; if (x.moi && x.moi.anh === khoa) delete x.moi; else x.phan = x.phan.filter(y => y.anh !== khoa); if (!x.phan.length) h.trang = h.trang.filter(y => y !== x); }, { xoaAnh: [khoa] }); baoTin(); throw new Error('tep');
  }
  const p = Object.assign(kq.p, { anh: khoa }), them = { anh: kq.jpeg ? { [khoa]: kq.jpeg } : {}, thu: { [id]: kq.thu }, xoaAnh: [] };
  const r = await sua(hsId, h => {
    const x = h.trang.find(y => y.id === id); if (!x) return false;
    if (x.moi && x.moi.anh === khoa) { them.xoaAnh = x.moi.thay; delete x.moi; x.phan = [p]; } else { const i = x.phan.findIndex(y => y.anh === khoa); if (i < 0) return false; x.phan[i] = p; }
  }, them);
  boUrl(id); if (r && t.kieu === 'the') await veThu(id, hsId); baoTin(); return Object.assign(kq, { id, trang: r && r.trang.find(x => x.id === id) });
}
/** Vẽ lại ảnh thu nhỏ sau khi đổi góc, bộ lọc, tẩy vết */
export async function veThu(id, hsId = S.hs && S.hs.id) {
  const tim = () => { const h = S.ds.find(x => x.id === hsId); return h && h.trang.find(x => x.id === id); }, t = tim(); if (!t) return;
  const kq = await goi('thu', { trang: await trangDu(t) }); if (!tim()) return;
  await K.suaHoSo(hsId, h => h.trang.some(x => x.id === id) ? undefined : false, { thu: { [id]: kq.thu }, giuSua: true }); boUrl(id); baoTin();
}
export const veLai = ids => { const h = S.hs && S.hs.id; ids.forEach(id => { hang = hang.then(() => veThu(id, h)).catch(() => {}); }); return hang; };

/** Lúc mở trang: xử lý nốt ảnh đã lưu mà chưa kịp xử lý (trang bị đóng đột ngột) */
export async function lamNot() {
  for (const h of conDo()) for (const t of h.trang) for (const p of [t.moi, ...t.phan]) if (p && p.cho) { const buf = await K.docAnh(p.anh); if (buf) await xuLy(h.id, t.id, p.anh, buf).catch(() => {}); }
}

/* ---------- xóa, hoàn tác, tách ---------- */
/** Bỏ các trang; trả hàm hoàn tác đặt lại đúng chỗ. Ảnh chỉ bị dọn hẳn ở lần mở trang sau. */
export async function xoaTrang(ids) {
  const id = S.hs.id, bo = []; await sua(id, h => { h.trang = h.trang.filter((t, i) => { if (!ids.includes(t.id)) return true; bo.push([i, t]); return false; }); }); baoTin();
  return async () => { await sua(id, h => { bo.forEach(([i, t]) => { if (!h.trang.some(x => x.id === t.id)) h.trang.splice(Math.min(i, h.trang.length), 0, t); }); }); if (!S.hs) chon(S.ds.find(h => h.id === id)); baoTin(); };
}
export async function xoaHoSo(id) { await sua(id, h => { h.xoa = Date.now(); }, { giuSua: true }); if (S.hs && S.hs.id === id) chon(null); baoTin(); return () => khoiPhuc(id); }
export const HAN_XOA = 30, daXoa = () => S.ds.filter(h => h.xoa && h.trang.length).sort((a, b) => b.xoa - a.xoa), conNgay = h => Math.max(1, Math.ceil((h.xoa + HAN_XOA * 864e5 - Date.now()) / 864e5));
export const khoiPhuc = async id => { await sua(id, h => { delete h.xoa; }, { giuSua: true }); baoTin(); };
export async function xoaHan(id) { const h = S.ds.find(x => x.id === id); if (!h || !h.xoa) return; await K.xoaHan(id); S.ds = S.ds.filter(x => x.id !== id); h.trang.forEach(t => boUrl(t.id)); baoTin(); donKhoChu(); }
/** Bỏ chữ nhận dạng của trang không còn trong hồ sơ nào */
const donKhoChu = () => import('./kho-chu.js').then(m => m.donChu(new Set(S.ds.flatMap(h => h.trang.map(t => t.id))))).catch(() => {});
/** Bộ nhớ máy cho trang này: { dung, tong, gan: sắp đầy }; null khi trình duyệt không cho biết */
export async function boNho() { try { const e = await navigator.storage.estimate(); return e.quota ? { dung: e.usage, tong: e.quota, gan: e.quota - e.usage < 15e7 || e.usage / e.quota > 0.9 } : null; } catch (e) { return null; } }
/** Chuyển các trang sang hồ sơ mới: ghi hồ sơ mới trước, bỏ ở hồ sơ cũ sau, nên đứt giữa chừng chỉ thừa chứ không mất */
export async function tachTrang(ids) {
  const cu = S.hs, cho1 = cu.trang.map((t, i) => [i, t]).filter(x => ids.includes(x[1].id)), moi = hoSoMoi(cu.loai); moi.trang = cu.trang.filter(t => ids.includes(t.id)); moi.ten = dien(CHU.hoSo.phanTach, { ten: cu.ten });
  const r = await sua(moi.id, () => {}, {}, moi); await sua(cu.id, h => { h.trang = h.trang.filter(t => !ids.includes(t.id)); }); chon(r); baoTin();
  return { hs: r, lai: async () => { await sua(cu.id, h => { cho1.forEach(([i, t]) => { if (!h.trang.some(x => x.id === t.id)) h.trang.splice(Math.min(i, h.trang.length), 0, t); }); }); await sua(moi.id, h => { h.trang = []; }); chon(S.ds.find(h => h.id === cu.id)); baoTin(); } };   // hồ sơ rỗng được dọn ở lần mở sau
}
/** Chép tài liệu còn ở trang quét cũ sang: từng trang một giao dịch, đứt giữa chừng thì lần sau chép tiếp, không thành hai bản */
export async function chepVao(id, ten, luc, trang, tien) {
  let r = null, n = 0; for (const lay of trang) { const { t, anh, thu } = await lay(); r = await sua(id, h => { if (h.trang.some(x => x.id === t.id)) return; h.trang.push(t); }, { anh, thu: thu ? { [t.id]: thu } : {} }, { id, ten, loai: 'cong-van', tao: luc, trang: [] }); if (!r) throw new Error('kho'); tien(++n); }
  chon(S.ds.find(h => h.id === id)); baoTin(); veLai(S.hs.trang.map(t => t.id)); return S.hs;
}
export async function khoiDong() {
  let mot = !navigator.locks;                                        // hai thẻ cùng mở thì chỉ thẻ đầu được dọn dẹp, làm nốt
  if (!mot) await new Promise(ok => navigator.locks.request('quet-van-ban-2', { ifAvailable: true }, k => { mot = !!k; ok(); return k ? new Promise(() => {}) : null; }).catch(ok));
  if (mot) await K.don(Date.now() - HAN_XOA * 864e5).catch(() => {});
  await nap(); if (mot) hang = hang.then(lamNot).catch(() => {}).then(() => { setTimeout(donKhoChu, 5000); });      // làm nốt ở phía sau, không bắt màn hình chờ
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}
