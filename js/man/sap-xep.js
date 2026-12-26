import { CHU, dien } from '../chu.js';
import { hinh } from '../hinh.js';
import { S, nutLui, veBen, sach, bao, hoi, baoLoi, xongNho, cho } from '../khung.js';
import { keoThuTu } from '../keo.js';
import { CO } from '../co.js';
import { ganThu, theoDoi, suaHoSo, xoaTrang, tachTrang, trangMo, canXem, veLai, chon as moHoSo } from '../du-lieu.js';
const T = CHU.sapXep, L = CHU.chinhSua;
export const can = () => S.hs && S.hs.trang.length;
export function ve(o) {
  let nhieu = false, song = true; const chon = new Set();
  o.innerHTML = '<header class="dau giua">' + nutLui() + '<button class="nut-chu" data-v="nhieu"></button></header><div class="cuon"><div class="ten-ho-so"><h1 tabindex="-1"></h1><button class="nut-hinh" data-v="ten" aria-label="' + T.doiTen + '">' + hinh('but', 20) + '</button><p></p></div><div class="luoi-trang"></div><div class="nhac" hidden></div></div><div class="chan"></div>';
  const $ = s => o.querySelector(s), luoi = $('.luoi-trang'), nhac = $('.nhac'), chan = $('.chan');
  const tenTrang = (t, i) => dien(t.phan.some(p => p.cho) || t.moi ? T.trangCho : t.kieu === 'the' && t.phan.length < 2 ? T.trangThieu : trangMo(t) ? T.trangMo : canXem(t) ? T.trangGoc : T.trang, { n: i + 1 });
  function veO() {
    const ds = S.hs.trang; $('h1').textContent = S.hs.ten; $('.ten-ho-so p').textContent = dien(T.moTa, { n: ds.length });
    luoi.innerHTML = ds.map((t, i) => '<a href="#/chinh-sua/' + (i + 1) + '" data-i="' + i + '" data-id="' + t.id + '" class="o-trang' + (trangMo(t) || canXem(t) ? ' hoi-mo' : '') + (chon.has(t.id) ? ' duoc-chon' : '') + '"' + (nhieu ? ' role="checkbox" aria-checked="' + chon.has(t.id) + '"' : '') + ' aria-label="' + dien(nhieu ? T.chonTrang : T.moTrang, { n: i + 1 }) + '" draggable="false"><span><img data-thu="' + t.id + '" alt="" draggable="false">' + (nhieu ? '<i class="tich">' + (chon.has(t.id) ? hinh('tichO', 18, 3) : '') + '</i>' : '') + '</span>' + tenTrang(t, i) + '</a>').join('') + (nhieu ? '' : '<a class="them" href="#/chup/' + ({ the: 2, 'hoa-don': 3 }[S.hs.loai] || 0) + '">' + hinh('them', 26, 2) + T.themTrang + '</a>'); ganThu(luoi);
  }
  function veChan() {
    const ds = S.hs.trang, mo = ds.findIndex(trangMo), xem = ds.findIndex(canXem), k = mo >= 0 ? mo : xem; $('[data-v=nhieu]').textContent = nhieu ? T.boChon : T.chonNhieu;
    nhac.hidden = nhieu || k < 0; if (k >= 0) nhac.innerHTML = '<p><b>' + dien(mo >= 0 ? T.nhacMoDam : T.nhacGocDam, { n: k + 1 }) + '</b> ' + (mo >= 0 ? T.nhacMo : T.nhacGoc) + '</p><a href="#/' + (mo >= 0 ? 'chup/1/thay/' + ds[k].id : 'chinh-sua/' + (k + 1)) + '">' + (mo >= 0 ? T.chupLai : T.chinhGoc) + '</a>';
    const v = (viec, h, chu, tat) => '<button data-v="' + viec + '"' + (tat ? ' disabled' : '') + '>' + hinh(h, 22, 1.8) + chu + '</button>', n = chon.size, i = n === 1 ? ds.findIndex(t => chon.has(t.id)) : -1;
    chan.className = 'chan' + (nhieu ? ' viec' : CO.nhanDang ? ' hai' : ''); chan.innerHTML = nhieu ? '<p aria-live="polite">' + dien(T.daChon, { n }) + '</p><div>' + v('len', 'len', T.len, i < 1) + v('xuong', 'xuong', T.xuong, i < 0 || i === ds.length - 1) + v('xoay', 'xoay', T.xoay, !n) + v('loc', 'loc', T.boLoc, !n) + v('tach', 'tach', T.tach, !n || n === ds.length) + v('xoa', 'thung', CHU.chung.xoa, !n) + '</div>' : (CO.nhanDang ? '<a class="nut phu" href="#/nhan-dang/1">' + T.layChu + '</a>' : '') + '<a class="nut chinh" href="#/xuat-tep">' + T.xuatTep + '</a>';
  }
  function ve1() {
    if (keo && keo.dang) return; if (!S.hs || !S.hs.trang.length) { if (song) location.replace('#/trang-chu'); return; }
    chon.forEach(id => { if (!S.hs.trang.some(t => t.id === id)) chon.delete(id); }); veO(); veChan();
  }

  const keo = keoThuTu(luoi, { o: '.o-trang', cuon: $('.cuon'), duoc: () => !nhieu && S.hs.trang.length > 1, xong: async tt => {
    const vt = t => { const i = tt.indexOf(t.id); return i < 0 ? 1e6 : i; };                               // trang vừa thêm lúc đang kéo thì nằm cuối
    if (tt) await suaHoSo(h => { if (tt.join() === h.trang.map(t => t.id).join()) return false; h.trang.sort((m, n) => vt(m) - vt(n)); }).catch(baoLoi); ve1();
  } });

  /* ---------- bấm ---------- */
  const tichTrang = k => k.forEach(id => xongNho(luoi.querySelector('[data-id="' + id + '"]')));
  const ids = () => S.hs.trang.filter(t => chon.has(t.id)).map(t => t.id);
  o.addEventListener('click', async e => {
    const a = e.target.closest('.o-trang'), b = e.target.closest('[data-v]');
    if (a) { if (keo.vuaKeo()) e.preventDefault(); else if (nhieu) { e.preventDefault(); const id = a.dataset.id; if (!chon.delete(id)) chon.add(id); ve1(); const k = luoi.querySelector('[data-id="' + id + '"]'); if (k) k.focus({ preventScroll: true }); } return; }
    if (!b) return; const v = b.dataset.v, k = ids();
    await (['nhieu', 'ten', 'loc'].includes(v) ? f => f() : f => cho(b, f))(async () => { try {
      if (v === 'nhieu') { nhieu = !nhieu; chon.clear(); ve1(); if (k.length) bao(dien(T.daBoChon, { n: k.length }), { chu: CHU.chung.hoanTac, lam: () => { nhieu = true; k.forEach(x => chon.add(x)); ve1(); } }); }
      else if (v === 'ten') { const ten = await hoi(T.doiTen, { nhap: S.hs.ten, nut: CHU.chung.luu }); if (ten && ten !== S.hs.ten) { await suaHoSo(h => { h.ten = ten; }); xongNho(o.querySelector('[data-v=ten]')); } }
      else if (v === 'len' || v === 'xuong') await suaHoSo(h => { const i = h.trang.findIndex(t => t.id === k[0]), j = i + (v === 'len' ? -1 : 1); if (i < 0 || j < 0 || j >= h.trang.length) return false; [h.trang[i], h.trang[j]] = [h.trang[j], h.trang[i]]; });
      else if (v === 'xoay') { await suaHoSo(h => { h.trang.forEach(t => { if (k.includes(t.id)) t.phan.forEach(p => { p.xoay = ((p.xoay || 0) + 1) % 4; }); }); }); await veLai(k); tichTrang(k); }
      else if (v === 'loc') { let l = ''; const nghe = x => { const n = x.target.closest('[data-loc]'); if (n) { l = n.dataset.loc; document.querySelector('.hop').close('1'); } }; document.addEventListener('click', nghe); await hoi(T.boLoc, { nut: CHU.chung.huy, huy: false, than: '<div class="ds-loc">' + [['mau', L.giuMau], ['xam', L.xam], ['den', L.denTrang], ['goc', L.anhGoc]].map(n => '<button type="button" class="nut phu" data-loc="' + n[0] + '">' + n[1] + '</button>').join('') + '</div>' }); document.removeEventListener('click', nghe); if (l) { await suaHoSo(h => { h.trang.forEach(t => { if (k.includes(t.id)) t.loc = l; }); }); await veLai(k); tichTrang(k); if (l === 'den') bao(L.nhacDenTrang); } }
      else if (v === 'tach') { const n = k.length; nhieu = false; chon.clear(); const { lai } = await tachTrang(k); bao(dien(T.daTach, { n }), { chu: CHU.chung.hoanTac, lam: () => lai().catch(baoLoi) }); }
      else if (v === 'xoa') { const n = S.hs.trang.findIndex(t => t.id === k[0]) + 1; chon.clear(); nhieu = false; const hs = S.hs, lai = await xoaTrang(k); bao(dien(k.length > 1 ? T.daXoaNhieu : T.daXoa, { n: k.length > 1 ? k.length : n }), { chu: CHU.chung.hoanTac, lam: () => lai().then(() => { if (!S.hs) moHoSo(S.ds.find(h => h.id === hs.id)); }, baoLoi) }); }
    } catch (x) { baoLoi(x); } });
  });
  // máy tính: rê chuột lên trang nào thì cột phải hiện trang đó
  o.addEventListener('pointerover', e => { const a = e.target.closest('[data-i]'); if (a && e.pointerType === 'mouse' && S.xem !== +a.dataset.i) { S.xem = +a.dataset.i; veBen(); } });
  ve1(); const thoi = theoDoi(ve1); return () => { song = false; thoi(); keo.thoi(); };
}
