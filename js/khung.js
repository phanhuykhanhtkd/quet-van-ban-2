/* Khung Quét Văn Bản 2: chuyển màn hình theo địa chỉ #/ten/thamso, thanh điều hướng, dòng báo, hộp hỏi.
 * Mỗi màn hình là một tệp trong js/man/, chỉ tải khi cần (tải sẵn lúc máy rảnh). */
import { CHU, dien } from './chu.js';
import { hinh } from './hinh.js';
import { thanhHtml } from './khuon.js';
import * as trangChu from './man/trang-chu.js';
import { S, khoiDong, themAnh, theoDoi, ganThu, chon, cauLoi, boNho } from './du-lieu.js';
import { sanSang } from './may.js';
import { tich, khoaNut, nhip } from './phan-hoi.js';

const $ = id => document.getElementById(id);
/* thanh: mục sáng trên thanh dưới (không có thì ẩn thanh trên điện thoại); rong: trên máy tính dùng cả phần bên phải; cha: màn hình quay về */
const MAN = {
  'trang-chu': { thanh: 'trang-chu' }, 'tai-lieu': { thanh: 'tai-lieu' }, 'cong-cu': { thanh: 'cong-cu' },
  'chup': { rong: true, toi: true, cha: 'trang-chu' }, 'chinh-sua': { rong: true, cha: 'sap-xep' }, 'sap-xep': { cha: 'trang-chu' }, 'them-anh': { cha: 'trang-chu' }, 'xuat-tep': { cha: 'sap-xep' }, 'sua-pdf': { rong: true, cha: 'cong-cu' },
  'chuyen-doi': { cha: 'cong-cu' }, 'nhan-dang': { cha: 'cong-cu' }, 'gui-may-tinh': { cha: 'trang-chu' }, 'doc-qr': { cha: 'cong-cu' }
};
const daTai = { 'trang-chu': Promise.resolve(trangChu) };
const tai = ten => daTai[ten] || (daTai[ten] = import('./man/' + ten + '.js').catch(e => { delete daTai[ten]; throw e; }));

/* ---------- dòng báo, hộp hỏi ---------- */
const oBao = $('bao'); let hBao, lucBao = 0, baoMai = false;
/** Dòng báo nằm trong màn hình, sát trên thanh nút và đẩy nội dung lên; lúc chụp thì nằm trong khung ngắm. Không bao giờ đè nút */
export function datBao() {
  const m = $('cho').querySelector('.man'); if (!m) return; const l = [...m.querySelectorAll(':scope>.lop-tep:not([hidden])>.ruot')].pop() || m, n = l.querySelector('.ngam'), c = [...l.children].filter(e => e.matches('.chan,.bang,.tam') && !e.hidden).pop();
  if (n) { if (oBao.parentNode !== n) n.append(oBao); } else if (c) { if (oBao.nextSibling !== c) c.before(oBao); } else if (l.lastChild !== oBao) l.append(oBao);
}
new MutationObserver(() => { if (!oBao.isConnected) datBao(); }).observe($('cho'), { childList: true, subtree: true });
/** Hiện một dòng báo. nut: { chu, lam, mai, loi } thì có nút bấm và hiện lâu hơn (8 giây; mai: tới khi bấm) */
export function bao(chu, nut) {
  datBao(); clearTimeout(hBao); lucBao = performance.now(); baoMai = !!(nut && nut.mai && !nut.loi); const s = document.createElement('span'); s.textContent = chu; oBao.replaceChildren(s); oBao.classList.toggle('loi', !!(nut && nut.loi));
  if (nut) { const b = document.createElement('button'); b.textContent = nut.chu; b.onclick = () => { thoiBao(); if (nut.lam) nut.lam(); }; oBao.append(b); }
  oBao.classList.add('hien'); if (!nut || !nut.mai) hBao = setTimeout(thoiBao, nut ? 8000 : Math.max(2600, chu.length * 65));
}
export const thoiBao = () => { clearTimeout(hBao); oBao.classList.remove('hien', 'loi'); };
/** Lỗi thì đứng yên tới khi người dùng bấm; lai: việc làm lại khi bấm Thử lại */
export const baoLoi = (e, lai) => bao(cauLoi(e), { chu: typeof lai === 'function' ? CHU.chung.thuLai : CHU.chung.daHieu, lam: typeof lai === 'function' ? lai : null, mai: true, loi: true });
/** Việc nhỏ đã xong: dấu tích ngay tại e, câu chu chỉ để trình đọc màn hình nói */
export function xongNho(e, chu) { thoiBao(); datBao(); oBao.textContent = chu || CHU.chung.xong; tich(e); }
export { cho, khoaNut, tich, nghi, nhip, giam, XOAY } from './phan-hoi.js';
/** Bộ nhớ sắp đầy thì nói trước khi quét, không để tới giữa chừng mới báo */
async function baoDay() { const b = await boNho(); if (b && b.gan) bao(dien(CHU.loi.sapDay, { n: Math.max(1, Math.round((b.tong - b.dung) / 1e6)) }), { chu: CHU.dieuHuong.taiLieu, lam: () => { location.hash = '#/tai-lieu'; } }); }
/** Hỏi một câu. nhap: chữ có sẵn trong ô nhập (không có ô nếu bỏ trống). Trả chữ đã nhập, true, hoặc null khi hủy */
export function hoi(cau, { nut, nhap, than, huy = true, nham, xet } = {}) {
  return new Promise(ok => {
    const h = document.createElement('dialog'); h.className = 'hop'; h.innerHTML = '<form method="dialog"><h2></h2>' + (nhap !== undefined ? '<input type="text" autocomplete="off" enterkeyhint="done">' : '') + (than || '') + (xet ? '<p class="loi-hop" role="alert" hidden></p>' : '') + '<div class="doi">' + (huy ? '<button class="nut phu" value="">' + CHU.chung.huy + '</button>' : '') + '<button class="nut chinh" value="1"' + (nham ? ' autofocus' : '') + '>' + (nut || CHU.chung.xong) + '</button></div></form>';
    h.querySelector('h2').textContent = cau; const i = h.querySelector('input[type=text]'); if (i) { i.value = nhap; i.setAttribute('aria-label', cau); }
    h.querySelector('form').onsubmit = e => { e.preventDefault(); const v = e.submitter ? e.submitter.value : '1'; if (v && xet) { const sai = xet(h), p = h.querySelector('.loi-hop'); p.hidden = !sai; if (sai) { p.textContent = sai; return; } } h.close(v); };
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
/** Quay về như bấm nút mũi tên */
export const veLui = () => { if (vet.length > 1) history.back(); else location.hash = '#/' + (MAN[nay].cha || 'trang-chu'); };

/* ---------- mảnh giao diện dùng lại ---------- */
export const nutLui = () => '<a class="nut-hinh" data-lui href="#/' + (MAN[nay].cha || 'trang-chu') + '" aria-label="' + CHU.chung.quayLai + '">' + hinh('lui', 24, 2) + '</a>';
export const dauMan = chu => '<header class="dau">' + nutLui() + '<h1 tabindex="-1">' + chu + '</h1></header>';
export const sach = s => s.replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');   // tên hồ sơ do người dùng gõ
/* ---------- thêm ảnh có sẵn ---------- */
/** Đợt thêm ảnh đang chạy hoặc vừa xong; màn Thêm ảnh vẽ theo đây */
export const viecThem = { ds: [], het: true, dang: false, toi: '', bao: null, dung() {} };
export async function themTep(ds, { moi, loai = 'cong-van', toi = 'sap-xep' } = {}) {
  const anh = [...ds].filter(f => /^image\//.test(f.type) || /\.(jpe?g|png|heic|webp)$/i.test(f.name)); if (!anh.length) return bao(CHU.loi.chiAnh);
  const v = viecThem; if (v.dang) return bao(CHU.themAnh.dangBan);
  if (moi) chon(null); let dung = false; Object.assign(v, { ds: anh.map(f => ({ tep: f, tt: 'cho', id: '' })), moi: !!moi, toi: toi === 'sap-xep' ? '' : toi, het: false, dang: true, dung: () => { dung = true; } }); const tin = () => { if (v.bao) v.bao(); };
  if (nay === 'them-anh') chuyen(); else location.hash = '#/them-anh'; let loi = null;
  for (const d of v.ds) { if (dung) { d.tt = 'bo'; continue; } d.tt = 'lam'; tin(); const r = themAnh(d.tep, { loai }); try { d.id = (await r.luu).id; await r.xong; d.tt = 'xong'; } catch (e) { d.tt = 'hong'; d.id = ''; loi = e; } d.tep = d.tt === 'xong' ? null : d.tep; tin(); }
  v.het = true; v.dang = false; v.ds.forEach(d => { d.tep = null; }); tin(); if (loi) baoLoi(loi); else baoDay();
}

/* ---------- chuyển màn hình ---------- */
const vet = [], daXongTai = new Set(['trang-chu']); let vuaBam = null, moXong = 0, nay = 'trang-chu', luot = 0, don = null;
const ranh = f => (window.requestIdleCallback || (g => setTimeout(g, 60)))(f);
const nhuong = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });          // nhường một nhịp để việc dài không dồn một cục
/** Màn hình dài thì hiện dần từng khối, mỗi khung hình một khối, để không khối nào làm khựng */
async function hienDan(o, l) {
  const c = o.querySelectorAll('.kieu,.hang-chup'), k = c.length ? [...c] : [...o.querySelectorAll('.cuon>*,.bang>*')].slice(2); if (k.length < 2) return; k.forEach(e => e.classList.add('cho-ve'));
  for (const e of k) { await nhip(); e.classList.remove('cho-ve'); if (l !== luot) { k.forEach(x => x.classList.remove('cho-ve')); return; } }
}
async function chuyen() {
  const dc = location.hash.slice(2) || 'trang-chu', [ten0, ...ts] = dc.split('/'), ten = MAN[ten0] ? ten0 : 'trang-chu', l = ++luot;
  const mo = vuaBam && vuaBam.isConnected && !daXongTai.has(ten) ? khoaNut(vuaBam) : () => {}; vuaBam = null;
  let m; try { m = await tai(ten); daXongTai.add(ten); } catch (e) { mo(); if (l === luot) { bao(CHU.chung.khongMoDuoc, { chu: CHU.chung.thuLai, mai: true, loi: true, lam: () => { location.hash = '#/' + dc; } }); if (vet.length) history.back(); } return; }
  mo();
  if (l !== luot) return;
  if (m.can && !S.san) await sanDL; if (l !== luot) return;          // màn cần dữ liệu thì chờ đọc xong
  if (m.can && !m.can(ts)) return location.replace('#/trang-chu');
  const lui = vet[vet.length - 2] === dc; if (lui) vet.pop(); else if (vet[vet.length - 1] !== dc) vet.push(dc);
  if (don) don(); don = null; nay = ten;
  const c = MAN[ten], san = $('cho').querySelector('[data-san]'); let o = document.createElement('section');
  const lop = () => { for (const k of ['toi', 'rong']) document.body.classList.toggle(k, !!c[k]); document.body.classList.toggle('co-thanh', !!c.thanh); };
  if (san && ten === 'trang-chu') { lop(); o = san; delete o.dataset.san; don = m.ve(o, ts, true) || null; }   // Trang chủ đã có sẵn trong index.html: chỉ gắn việc
  else { o.className = 'man man-' + ten + (vet.length > 1 || lui ? (lui ? ' vao-trai' : ' vao-phai') : ''); don = m.ve(o, ts) || null; hienDan(o, l); await nhuong(); if (l !== luot) return; lop(); if (!baoMai && performance.now() - lucBao > 1500) thoiBao(); $('cho').replaceChildren(o); datBao(); await nhuong(); if (l !== luot) return; }
  veBen(); if (ten === 'chup') baoDay();
  $('thanh').querySelectorAll('a').forEach(a => { if (a.hash === '#/' + (c.thanh || ten) || c.toi && a.className === 'quet') a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  const h = o.querySelector('h1'); document.title = ten === 'trang-chu' ? CHU.chung.tenTrang : h.textContent + ' · ' + CHU.chung.tenTrang;
  if (vet.length > 1 || lui) h.focus({ preventScroll: true });
  document.body.dataset.man = ten;                                   // bài kiểm chờ dấu này
  if (!moXong) { moXong = performance.now(); if (new URLSearchParams(location.search).get('do') === '1') import('./do.js').then(m => m.bangDo(moXong)).catch(() => {}); }   // ?do=1: bảng đo để thử máy
}
/** Đổi địa chỉ mà không thêm bước quay lại */
export const thayCho = d => { if (vet[vet.length - 2] === d) return history.back(); vet.pop(); location.replace('#/' + d); };
addEventListener('hashchange', chuyen);
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#/"]'); if (a) vuaBam = a; });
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
/* Xem trước là bước bắt buộc nên bộ đọc PDF (khoảng 0,45 MB đã nén) phải có sẵn cả khi mất mạng: tải ngầm một lần, sau khi trang đã lưu xong. Máy bật tiết kiệm dữ liệu thì để tới lúc cần */
async function luuXem() { if (navigator.connection && navigator.connection.saveData) return; await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true })); for (const t of ['pdf.min.js', 'pdf.worker.min.js']) { const u = new URL('../thu-vien/pdf-doc/' + t, import.meta.url).href; if (!await caches.match(u)) await (await fetch(u)).arrayBuffer(); } document.body.dataset.sanXem = '1'; }
function luuTrang() {
  if (!('serviceWorker' in navigator) || !isSecureContext) return;
  const lanDau = !navigator.serviceWorker.controller;                  // lần mở đầu tiên thì bản vừa cài không phải là bản mới
  navigator.serviceWorker.register('sw.js').then(r => {
    const moi = w => { if (w && !lanDau) bao(CHU.chung.banMoi, { chu: CHU.chung.capNhat, mai: true, lam: () => { navigator.serviceWorker.addEventListener('controllerchange', () => location.reload()); w.postMessage('doi'); } }); };
    ranh(() => luuXem().catch(() => {})); if (r.waiting) moi(r.waiting); r.addEventListener('updatefound', () => { const w = r.installing; w.addEventListener('statechange', () => { if (w.state === 'installed') moi(w); }); });
  }).catch(() => {});
}
matchMedia('(min-width:1000px)').addEventListener('change', veBen);
