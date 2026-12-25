/* Khung Quét Văn Bản 2: chuyển màn hình theo địa chỉ #/ten/thamso, thanh điều hướng, dòng báo, hộp hỏi.
 * Mỗi màn hình là một tệp trong js/man/, chỉ tải khi cần (tải sẵn lúc máy rảnh). */
import { CHU, dien } from './chu.js';
import { hinh } from './hinh.js';
import { thanhHtml } from './khuon.js';
import * as trangChu from './man/trang-chu.js';
import { S, khoiDong, themAnh, theoDoi, ganThu, chon, cauLoi, boNho } from './du-lieu.js';
import { sanSang } from './may.js';

const $ = id => document.getElementById(id);
/* thanh: mục sáng trên thanh dưới (không có thì ẩn thanh trên điện thoại); rong: trên máy tính dùng cả phần bên phải; cha: màn hình quay về */
const MAN = {
  'trang-chu': { thanh: 'trang-chu' }, 'tai-lieu': { thanh: 'tai-lieu' }, 'cong-cu': { thanh: 'cong-cu' },
  'chup': { rong: true, toi: true, cha: 'trang-chu' }, 'chinh-sua': { rong: true, cha: 'sap-xep' }, 'sap-xep': { cha: 'trang-chu' }, 'xuat-tep': { cha: 'sap-xep' }, 'sua-pdf': { rong: true, cha: 'cong-cu' },
  'chuyen-doi': { cha: 'cong-cu' }, 'nhan-dang': { cha: 'cong-cu' }, 'gui-may-tinh': { cha: 'trang-chu' }, 'doc-qr': { cha: 'cong-cu' }
};
const daTai = { 'trang-chu': Promise.resolve(trangChu) };
const tai = ten => daTai[ten] || (daTai[ten] = import('./man/' + ten + '.js').catch(e => { delete daTai[ten]; throw e; }));

/* ---------- dòng báo, hộp hỏi ---------- */
let hBao;
/** Hiện một dòng báo. nut: { chu, lam } thì có nút bấm và hiện lâu hơn (8 giây) */
export function bao(chu, nut) {
  const o = $('bao'); o.textContent = chu; o.classList.toggle('co-nut', !!nut);
  if (nut) { const b = document.createElement('button'); b.textContent = nut.chu; b.onclick = () => { o.classList.remove('hien'); nut.lam(); }; o.append(b); }
  o.classList.add('hien'); clearTimeout(hBao); if (!nut || !nut.mai) hBao = setTimeout(() => o.classList.remove('hien'), nut ? 8000 : Math.max(2600, chu.length * 65));
}
export const baoLoi = e => bao(cauLoi(e));
/** Bộ nhớ sắp đầy thì nói trước khi quét, không để tới giữa chừng mới báo */
async function baoDay() { const b = await boNho(); if (b && b.gan) bao(dien(CHU.loi.sapDay, { n: Math.max(1, Math.round((b.tong - b.dung) / 1e6)) }), { chu: CHU.dieuHuong.taiLieu, lam: () => { location.hash = '#/tai-lieu'; } }); }
/** Hỏi một câu. nhap: chữ có sẵn trong ô nhập (không có ô nếu bỏ trống). Trả chữ đã nhập, true, hoặc null khi hủy */
export function hoi(cau, { nut, nhap, than, huy = true, nham } = {}) {
  return new Promise(ok => {
    const h = document.createElement('dialog'); h.className = 'hop'; h.innerHTML = '<form method="dialog"><h2></h2>' + (nhap !== undefined ? '<input type="text" autocomplete="off" enterkeyhint="done">' : '') + (than || '') + '<div class="doi">' + (huy ? '<button class="nut phu" value="">' + CHU.chung.huy + '</button>' : '') + '<button class="nut chinh" value="1"' + (nham ? ' autofocus' : '') + '>' + (nut || CHU.chung.xong) + '</button></div></form>';
    h.querySelector('h2').textContent = cau; const i = h.querySelector('input[type=text]'); if (i) { i.value = nhap; i.setAttribute('aria-label', cau); }
    h.querySelector('form').onsubmit = e => { e.preventDefault(); h.close(e.submitter ? e.submitter.value : '1'); };
    h.onclick = e => { if (e.target === h) h.close(''); };
    h.onclose = () => { h.remove(); ok(h.returnValue ? (i ? i.value.trim() || null : h.returnValue === '1' || h.returnValue) : null); }; document.body.append(h); h.showModal(); if (i) i.select();
  });
}

/* ---------- cột phải trên máy tính: trang đang xem ---------- */
export function veBen() {
  if (!matchMedia('(min-width:1000px)').matches) return; const t = S.hs && (S.hs.trang[S.xem] || S.hs.trang[0]);
  $('ben').innerHTML = (t ? '<h2>' + CHU.chung.dangXem + '</h2><img data-thu="' + t.id + '" alt="' + dien(CHU.sapXep.trang, { n: S.hs.trang.indexOf(t) + 1 }) + '">' : '') + '<p>' + CHU.chung.nhacKeoTha + '</p>'; ganThu($('ben'));
}
export { S };

/* ---------- mảnh giao diện dùng lại ---------- */
export const nutLui = () => '<a class="nut-hinh" data-lui href="#/' + (MAN[nay].cha || 'trang-chu') + '" aria-label="' + CHU.chung.quayLai + '">' + hinh('lui', 24, 2) + '</a>';
export const dauMan = chu => '<header class="dau">' + nutLui() + '<h1 tabindex="-1">' + chu + '</h1></header>';
export const sach = s => s.replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');   // tên hồ sơ do người dùng gõ
/* ---------- thêm ảnh có sẵn ---------- */
export async function themTep(ds, { moi, loai = 'cong-van', toi = 'sap-xep' } = {}) {
  const anh = [...ds].filter(f => /^image\//.test(f.type) || /\.(jpe?g|png|heic|webp)$/i.test(f.name)); if (!anh.length) return bao(CHU.loi.chiAnh);
  if (moi) chon(null); let n = 0, loi = null;
  for (const f of anh) { bao(dien(CHU.trangChu.dangThem, { n: ++n, tong: anh.length })); try { await themAnh(f, { loai }).xong; } catch (e) { loi = e; } }
  if (loi) baoLoi(loi); else { $('bao').classList.remove('hien'); baoDay(); } if (S.hs && S.hs.trang.length) { if (nay === 'sap-xep') return; if (toi === 'sap-xep') location.hash = '#/sap-xep'; else thayCho(toi); }
}

/* ---------- chuyển màn hình ---------- */
const vet = []; let moXong = 0, nay = 'trang-chu', luot = 0, don = null;
const ranh = f => (window.requestIdleCallback || (g => setTimeout(g, 60)))(f), nhip = () => new Promise(r => requestAnimationFrame(() => setTimeout(r)));
const nhuong = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });          // nhường một nhịp để việc dài không dồn một cục
/** Màn hình dài thì hiện dần từng khối, mỗi khung hình một khối, để không khối nào làm khựng */
async function hienDan(o, l) {
  const c = o.querySelectorAll('.kieu,.hang-chup'), k = c.length ? [...c] : [...o.querySelectorAll('.cuon>*,.bang>*')].slice(2); if (k.length < 2) return; k.forEach(e => e.classList.add('cho-ve'));
  for (const e of k) { await nhip(); e.classList.remove('cho-ve'); if (l !== luot) { k.forEach(x => x.classList.remove('cho-ve')); return; } }
}
async function chuyen() {
  const dc = location.hash.slice(2) || 'trang-chu', [ten0, ...ts] = dc.split('/'), ten = MAN[ten0] ? ten0 : 'trang-chu', l = ++luot;
  let m; try { m = await tai(ten); } catch (e) { if (l === luot) { bao(CHU.chung.khongMoDuoc); if (vet.length) history.back(); } return; }
  if (l !== luot) return;
  if (m.can && !S.san) await sanDL; if (l !== luot) return;          // màn cần dữ liệu thì chờ đọc xong
  if (m.can && !m.can(ts)) return location.replace('#/trang-chu');
  const lui = vet[vet.length - 2] === dc; if (lui) vet.pop(); else if (vet[vet.length - 1] !== dc) vet.push(dc);
  if (don) don(); don = null; nay = ten;
  const c = MAN[ten], san = $('cho').querySelector('[data-san]'); let o = document.createElement('section');
  const lop = () => { for (const k of ['toi', 'rong']) document.body.classList.toggle(k, !!c[k]); document.body.classList.toggle('co-thanh', !!c.thanh); };
  if (san && ten === 'trang-chu') { lop(); o = san; delete o.dataset.san; don = m.ve(o, ts, true) || null; }   // Trang chủ đã có sẵn trong index.html: chỉ gắn việc
  else { o.className = 'man man-' + ten + (vet.length > 1 || lui ? (lui ? ' vao-trai' : ' vao-phai') : ''); don = m.ve(o, ts) || null; hienDan(o, l); await nhuong(); if (l !== luot) return; lop(); $('cho').replaceChildren(o); await nhuong(); if (l !== luot) return; }
  veBen(); if (ten === 'chup') baoDay();
  $('thanh').querySelectorAll('a').forEach(a => { if (a.hash === '#/' + (c.thanh || ten) || c.toi && a.className === 'quet') a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  const h = o.querySelector('h1'); document.title = ten === 'trang-chu' ? CHU.chung.tenTrang : h.textContent + ' · ' + CHU.chung.tenTrang;
  if (vet.length > 1 || lui) h.focus({ preventScroll: true });
  document.body.dataset.man = ten;                                   // bài kiểm chờ dấu này
  if (!moXong) { moXong = performance.now(); if (new URLSearchParams(location.search).get('do') === '1') import('./do.js').then(m => m.bangDo(moXong)).catch(() => {}); }   // ?do=1: bảng đo để thử máy
}
/** Đổi địa chỉ mà không thêm bước quay lại */
export const thayCho = d => { vet.pop(); location.replace('#/' + d); };
addEventListener('hashchange', chuyen);
document.addEventListener('click', e => {
  const a = e.target.closest('[data-lui]'); if (!a) return;
  if (vet.length > 1) { e.preventDefault(); history.back(); }        // có đường đi thì về đúng chỗ vừa rời
});
document.addEventListener('change', e => { const i = e.target; if (!i.matches('input[type=file][data-them]')) return; const ds = [...i.files]; i.value = ''; if (ds.length) themTep(ds, { moi: i.dataset.them === 'moi' }); });

/* ---------- kéo thả trên máy tính ---------- */
let sau = 0; const coTep = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
addEventListener('dragenter', e => { if (coTep(e)) { sau++; document.body.dataset.tha = CHU.chung.thaTep; } });
addEventListener('dragleave', e => { if (coTep(e) && --sau <= 0) { sau = 0; delete document.body.dataset.tha; } });
addEventListener('dragover', e => { if (coTep(e)) e.preventDefault(); });
addEventListener('drop', e => { if (!coTep(e)) return; e.preventDefault(); sau = 0; delete document.body.dataset.tha; const ds = e.dataTransfer.files; tai(nay).then(m => m.nhanTep ? m.nhanTep([...ds]) : themTep(ds, { moi: nay !== 'sap-xep' })); });

/* ---------- khởi động ---------- */
let mo; const sanDL = new Promise(ok => { mo = ok; });
if (!$('thanh').children.length) $('thanh').innerHTML = thanhHtml();
theoDoi(() => veBen()); chuyen();
khoiDong().catch(() => bao(CHU.loi.khongLuu)).then(() => { S.san = true; mo(); document.body.dataset.kho = '1'; });
/* Lúc máy rảnh: tải sẵn từng màn, dựng sẵn luồng xử lý ảnh, rồi mới lưu trang để mở được khi mất mạng */
const canLam = Object.keys(MAN).filter(t => t !== 'trang-chu');
async function sanMan() { const t = canLam.shift(); if (t) { await tai(t).catch(() => {}); return ranh(sanMan); } sanSang(); document.body.dataset.san = '1'; ranh(luuTrang); }
ranh(sanMan);
function luuTrang() {
  if (!('serviceWorker' in navigator) || !isSecureContext) return;
  const lanDau = !navigator.serviceWorker.controller;                  // lần mở đầu tiên thì bản vừa cài không phải là bản mới
  navigator.serviceWorker.register('sw.js').then(r => {
    const moi = w => { if (w && !lanDau) bao(CHU.chung.banMoi, { chu: CHU.chung.capNhat, mai: true, lam: () => { navigator.serviceWorker.addEventListener('controllerchange', () => location.reload()); w.postMessage('doi'); } }); };
    if (r.waiting) moi(r.waiting); r.addEventListener('updatefound', () => { const w = r.installing; w.addEventListener('statechange', () => { if (w.state === 'installed') moi(w); }); });
  }).catch(() => {});
}
matchMedia('(min-width:1000px)').addEventListener('change', veBen);
