/* Màn Nhận dạng chữ: lấy chữ từng trang, tô vàng chỗ cần so với ảnh, chạm vào thì ảnh gốc phóng tới đúng chỗ. Máy không tự sửa chữ nào. */
import { CHU, dien } from '../chu.js';
import { hinh } from '../hinh.js';
import { S, themTep, nutLui, dauMan, sach, bao, baoLoi, hoi, thayCho } from '../khung.js';
import { trangDu, ganThu, conDo, chon, theoDoi } from '../du-lieu.js';
import { goi, tat } from '../may.js';
import { nang } from '../gui-tep.js';
import { chuTrang, docTrang, dongMay, daTai, NANG_TAI } from '../nhan-chu.js';
import { moiChu, chuThuan } from '../bo-cuc.js';
import { ghiChu } from '../kho-chu.js';
import { lyDo, hoiMo, chupLai } from '../hoi-mo.js';
import { chonHoSo } from '../chon-ho-so.js';
const T = CHU.nhanDang, X = CHU.xuatTep, RONG = 1240;
export const can = () => true;                                        // có hàm này thì khung chờ đọc xong dữ liệu mới vẽ
export function ve(o, [so]) {
  const n = +so; if (!n || !S.hs || !S.hs.trang[n - 1]) return veChon(o);
  const id = S.hs.trang[n - 1].id, ds0 = () => S.hs ? S.hs.trang : [], nayTr = x => ds0().find(y => y.id === x) || {}, tong = ds0().length; let song = true, c = null, tu = [], mo = -1, ti = 1.414, dang = false, url = '', xauVe = null;
  o.innerHTML = '<header class="dau giua">' + nutLui() + '<h1 tabindex="-1">' + dien(T.tieuDe, { n, tong }) + '</h1><button class="nut-chu" data-v="chep">' + T.saoChep + '</button></header><div class="soi" hidden><img decoding="async" alt="' + T.moTaAnh + '"><i aria-hidden="true"></i></div><p class="dem" aria-live="polite" hidden></p><div class="cuon chu-doc"></div><div class="hoi-tu" hidden></div><div class="chan"></div>';
  const $ = s => o.querySelector(s), soi = $('.soi'), anh = $('.soi img'), than = $('.chu-doc'), hoiTu = $('.hoi-tu'), dem = $('.dem'), chan = $('.chan'), chep = $('[data-v=chep]');
  const nut = (v, chu, lop) => '<button class="nut ' + lop + '" data-v="' + v + '">' + chu + '</button>';
  function dich() {                                                  // đưa đúng chữ vào giữa khung soi
    if (soi.hidden || mo < 0 || !tu[mo]) return; const [x0, y0, x1, y1] = tu[mo].b, H = RONG * ti, w = (x1 - x0) * RONG, h = (y1 - y0) * H, k = Math.min(1.6, (soi.clientWidth - 40) / w, 60 / h), x = Math.min(0, Math.max(soi.clientWidth - RONG * k, soi.clientWidth / 2 - (x0 * RONG + w / 2) * k)), y = Math.min(0, Math.max(soi.clientHeight - H * k, soi.clientHeight / 2 - (y0 * H + h / 2) * k));
    anh.style.width = RONG + 'px'; anh.style.height = H + 'px'; anh.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + k + ')'; const v = $('.soi i'); v.style.width = w * k + 12 + 'px'; v.style.height = h * k + 10 + 'px'; v.style.transform = 'translate(' + (x + x0 * RONG * k - 6) + 'px,' + (y + y0 * H * k - 5) + 'px)';
  }
  const lop = (w, i) => (w.k ? 'tu' + (w.k === 2 ? ' so' : '') : w.roi ? 'tu roi' : 'w') + (i === mo ? ' dang' : ''), con = () => tu.filter(w => w.k).length;
  function dat(i) {
    const cu = mo; mo = i; for (const k of [cu, i]) { const e = k >= 0 && than.querySelector('[data-w="' + k + '"]'); if (e) { e.className = lop(tu[k], k); e.textContent = tu[k].s; } }
    const m = con(); dem.textContent = m ? dien(T.con, { n: m }) : T.het; dem.classList.toggle('het', !m); hoiTu.hidden = mo < 0; if (mo < 0) return;
    const w = tu[mo], ds = [...new Set([w.s, ...(w.goi || [])])].slice(0, 3); hoiTu.innerHTML = '<p>' + dien(T.hoi, { chu: sach(w.s) }) + '</p><div>' + ds.map((g, k) => '<button data-g="' + k + '">' + sach(g) + '</button>').join('') + '<button class="go" data-v="go" aria-label="' + T.tuGo + '">' + hinh('but', 22) + '</button></div>'; hoiTu.ds = ds; dich();
  }
  function veChu() {
    tu = moiChu(c.khoi); let i = 0; const mot = w => { const k = i++; return w.k ? '<button class="' + lop(w, k) + '" data-w="' + k + '">' + sach(w.s) + '</button>' : '<span class="' + lop(w, k) + '" data-w="' + k + '">' + sach(w.s) + '</span>'; }, ds = a => a.map(mot).join(' '), p = d => '<p class="can-' + d.can + '">' + ds(d.tu) + '</p>';
    than.innerHTML = tu.length ? c.khoi.map(k => k.tu ? p(k) : k.cot ? '<div class="hai-cot">' + k.cot.map(x => '<div>' + x.map(p).join('') + '</div>').join('') + '</div>' : '<table>' + k.bang.map(h => '<tr>' + h.map(x => '<td>' + ds(x) + '</td>').join('') + '</tr>').join('') + '</table>').join('') + '<p class="nho mo-nhat">' + T.chamChu + (c.tay ? ' ' + dien(T.boQua, { n: c.tay }) : '') + '</p>' : '<p class="rong-ds">' + T.khongDoc + '</p>';
    soi.hidden = dem.hidden = !tu.length; chep.hidden = !tu.length; const k = tu.findIndex(w => w.k); mo = -1; if (tu.length) { dat(k); if (k < 0) { mo = 0; dich(); mo = -1; } }
    chan.className = 'chan' + (tong > 1 && tu.length ? ' hai' : ''); chan.innerHTML = (tong > 1 ? nut('sau', T.trangSau, 'phu') : '') + (tu.length ? '<a class="nut chinh" href="#/xuat-tep/word">' + T.xuatWord + '</a>' : '') + (tong < 2 || !tu.length ? nut('lai', T.docLai, 'phu') : '');
  }
  async function veAnh() {
    if (url) return; const k = await goi('xuat', { trang: await trangDu(nayTr(id)), dpi: 150, q: 0.8 }); if (!song) return; ti = k.h / k.w; url = URL.createObjectURL(new Blob([k.jpeg], { type: 'image/jpeg' })); anh.src = url; await anh.decode().catch(() => {}); dich();
  }
  const luu = () => ghiChu(id, c).catch(baoLoi);
  function sua(s) { const w = tu[mo]; if (s !== w.s) { w.s = s.normalize('NFC'); } delete w.k; delete w.goi; w.roi = 1; luu(); const cu = mo; let k = tu.findIndex((x, i) => i > cu && x.k); if (k < 0) k = tu.findIndex(x => x.k); const e = than.querySelector('[data-w="' + cu + '"]'); dat(k); e.className = lop(w, cu); e.textContent = w.s; const m = k >= 0 && than.querySelector('[data-w="' + k + '"]'); if (m) m.scrollIntoView({ block: 'nearest' }); }
  async function veCho() {
    c = null; xauVe = lyDo(nayTr(id)); soi.hidden = dem.hidden = hoiTu.hidden = chep.hidden = true; let thieu = 0; for (const x of ds0()) if (!await chuTrang(x)) thieu++; const co = await daTai(); if (!song || dang) return;
    than.innerHTML = '<div class="cho-doc"><img data-thu="' + id + '" alt=""><h2>' + T.chuaDoc + '</h2><p>' + T.moTa + '</p></div>' + (xauVe ? '<p class="ghi-chu vang"><b>' + (xauVe === 'loa' ? T.biLoa : T.biMo) + '</b> ' + T.nenChupLai + '</p>' : '') + '<p class="ghi-chu">' + dien(T.lanDau, { n: nang(NANG_TAI) }) + '</p>'; ganThu(than);
    chan.className = 'chan'; chan.innerHTML = (xauVe ? nut('chup', T.chupLai, 'chinh to') + nut('mot', T.vanLay, 'phu') : nut('mot', T.docMot, 'chinh to')) + (thieu > 1 ? nut('het', dien(T.docHet, { n: thieu }), 'phu') : '');
  }
  async function chay(ds) {
    if (dang) return; if (ds0().some(x => x.moi || x.phan.some(p => p.cho))) return bao(X.conCho); dang = true; soi.hidden = dem.hidden = hoiTu.hidden = chep.hidden = true;
    than.innerHTML = '<div class="cho-doc"><img data-thu="' + ds[0].id + '" alt=""></div>'; ganThu(than); chan.className = 'chan'; chan.innerHTML = '<div class="tien-do"><p aria-live="polite">' + T.dangMo + '</p><div class="thanh-tien"><i></i></div></div>' + nut('dung', X.dung, 'phu to'); const p = chan.querySelector('p'), th = chan.querySelector('i');
    try { for (let i = 0; i < ds.length; i++) { const x = ds[i], im = than.querySelector('img'); if (i) { im.dataset.thu = x.id; ganThu(than); } await docTrang(nayTr(x.id), v => { if (!dang) return; const s = dien(T.dangDoc, { n: ds0().findIndex(y => y.id === x.id) + 1, tong }); if (p.textContent !== s) p.textContent = s; th.style.transform = 'scaleX(' + (i + v) / ds.length + ')'; }); if (!song) return; } }
    catch (e) { if (song) e.message === 'dung' ? bao(T.daDung) : baoLoi(e); } finally { dang = false; dongMay(); } if (song) mo1().catch(baoLoi);
  }
  async function mo1() { c = await chuTrang(nayTr(id)); if (!song) return; if (!c) return veCho(); veChu(); if (tu.length) veAnh().catch(baoLoi); }
  o.addEventListener('click', async e => {
    const b = e.target.closest('[data-v],[data-g],[data-w]'); if (!b) return; const v = b.dataset.v;
    if (b.dataset.w) dat(+b.dataset.w); else if (b.dataset.g) sua(hoiTu.ds[b.dataset.g]);
    else if (v === 'go') { const w = tu[mo], s = await hoi(dien(T.hoi, { chu: w.s }), { nhap: w.s, nut: CHU.chung.luu }); if (s && song) sua(s); }
    else if (v === 'chep') { try { await navigator.clipboard.writeText(chuThuan(c.khoi)); bao(T.daSaoChep); } catch (x) { bao(T.khongSaoChep); } }
    else if (v === 'sau') thayCho('nhan-dang/' + (n % tong + 1)); else if (v === 'chup') chupLai(nayTr(id)); else if (v === 'mot') { if (xauVe || await hoiMo([nayTr(id)])) chay([nayTr(id)]); } else if (v === 'dung') { dang = false; dongMay(); tat('xuat'); }
    else if (v === 'het') { const ds = []; for (const x of ds0()) if (!await chuTrang(x)) ds.push(x); if (await hoiMo(ds) && song) chay(ds); }
    else if (v === 'lai') { if (!tu.some(w => w.roi) || await hoi(T.hoiLai, { nut: T.docLai })) if (await hoiMo([nayTr(id)]) && song) chay([nayTr(id)]); }
  });
  const r = new ResizeObserver(dich); r.observe(soi); mo1().catch(baoLoi); const thoi = theoDoi(() => { if (song && !c && !dang && xauVe !== null && lyDo(nayTr(id)) !== xauVe) veCho().catch(baoLoi); }); return () => { song = false; thoi(); r.disconnect(); if (dang) dongMay(); if (url) URL.revokeObjectURL(url); };
}
function veChon(o) {
  o.innerHTML = dauMan(T.ten) + '<div class="cuon"><div class="gioi-thieu">' + hinh('nhanDang', 40, 1.5) + '<p>' + T.moTa + '</p></div><label class="nut chinh to">' + T.chonAnh + '<input class="an" type="file" accept="image/*" multiple data-chon-anh></label>' + (conDo().length ? '<button class="nut phu to" data-v="ho-so">' + CHU.suaPdf.chonHoSo + '</button>' : '') + '<p class="ghi-chu">' + dien(T.lanDau, { n: nang(NANG_TAI) }) + '</p></div>';
  o.addEventListener('click', async e => { if (!e.target.closest('[data-v=ho-so]')) return; const h = await chonHoSo(); if (h) { chon(h); thayCho('nhan-dang/1'); } });
  o.addEventListener('change', e => { const i = e.target, ds = [...i.files]; i.value = ''; if (ds.length) nhanTep(ds); });
}
export const nhanTep = ds => themTep(ds, { moi: true, toi: 'nhan-dang/1' });
