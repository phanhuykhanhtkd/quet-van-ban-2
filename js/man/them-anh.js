/* Màn 11, Đang thêm ảnh: từng trang hiện dần, xong trang nào xem được trang đó. Việc thêm chạy ở khung nên rời màn này vẫn thêm tiếp. */
import { CHU, dien } from '../chu.js';
import { hinh } from '../hinh.js';
import { nutLui, viecThem, thayCho } from '../khung.js';
import { S, urlThu } from '../du-lieu.js';
const T = CHU.themAnh, TT = { cho: T.cho, lam: T.lam, hong: T.hong, bo: T.bo };
export const can = () => !!viecThem.ds.length;
export function ve(o) {
  const v = viecThem; let song = true, url = '', xongCu = -1, anhLam = -1;
  o.innerHTML = '<header class="dau">' + nutLui() + '<span class="gian"></span><button class="nut-chu" data-v="dung">' + CHU.xuatTep.dung + '</button><label class="nut-chu" hidden>' + T.themNua + '<input type="file" class="an" accept="image/*" multiple data-them="tiep"></label></header><div class="tieu-tien"><h1 tabindex="-1"></h1><p aria-live="polite"></p><div class="thanh-tien"><i></i></div></div><div class="cuon luoi-them"></div><div class="chan"></div>';
  const $ = s => o.querySelector(s), luoi = $('.luoi-them'), chan = $('.chan'), so = S.hs && !v.moi ? S.hs.trang.length - v.ds.filter(d => d.id).length : 0;
  luoi.innerHTML = v.ds.map((d, i) => '<figure data-o="' + i + '"><div class="o-them"><span class="vach-to xam"><u></u><u></u><u></u><u></u><u></u></span></div><figcaption>' + dien(CHU.sapXep.trang, { n: so + i + 1 }) + ' <span></span></figcaption></figure>').join('');
  const bo = () => { if (url) URL.revokeObjectURL(url); url = ''; };
  function ve1() {
    if (!song) return; const n = v.ds.length, xong = v.ds.filter(d => d.tt === 'xong').length, hong = v.ds.filter(d => d.tt === 'hong').length, het = v.het; o.dataset.xong = xong; o.dataset.het = het ? 1 : 0;
    v.ds.forEach((d, i) => {
      const f = luoi.children[i]; if (f.dataset.t === d.tt) return; f.dataset.t = d.tt; const k = f.querySelector('.o-them'); f.querySelector('figcaption span').textContent = TT[d.tt] || '';
      if (d.tt === 'lam') { bo(); anhLam = i; url = URL.createObjectURL(d.tep); const a = new Image(); a.alt = ''; a.src = url; a.decode().then(() => { if (song && f.dataset.t === 'lam') { k.replaceChildren(a); k.insertAdjacentHTML('beforeend', '<i class="vet-lam"><u></u></i>'); k.classList.add('co-vet'); } }, () => {}); const r = f.getBoundingClientRect(), c = luoi.getBoundingClientRect(); if (r.bottom > c.bottom) f.scrollIntoView({ block: 'nearest' }); }
      else if (d.tt === 'xong') urlThu(d.id).then(async u => { if (!song || !u) return; const a = new Image(); a.alt = ''; a.src = u; await a.decode().catch(() => {}); if (!song) return; k.classList.remove('co-vet'); k.replaceChildren(a); k.insertAdjacentHTML('beforeend', '<span class="tich-to">' + hinh('tichO', 16, 3.2) + '</span>'); if (i === anhLam) bo(); });
      else if (d.tt === 'hong' || d.tt === 'bo') { k.classList.remove('co-vet'); k.innerHTML = hinh(d.tt === 'hong' ? 'chuY' : 'thung', 28); if (i === anhLam) bo(); }
    });
    const nay = v.ds.findIndex(d => d.tt === 'lam'), h1 = het ? dien(T.daThem, { n: xong }) : T.dangThem, p = !het ? dien(T.dangLam, { n: Math.max(nay, 0) + 1, tong: n }) : hong ? dien(T.coHong, { n: hong }) : xong < n ? T.daDung : T.xongMoTa; if ($('h1').textContent !== h1) $('h1').textContent = h1; if ($('.tieu-tien p').textContent !== p) $('.tieu-tien p').textContent = p;
    const t = $('.thanh-tien'); t.firstChild.style.transform = 'scaleX(' + (xong + hong) / n + ')'; t.classList.toggle('du', het && xong === n); $('[data-v=dung]').hidden = het; $('header label').hidden = !het;
    if (xongCu === xong && o.dataset.chan === String(het)) return; xongCu = xong; o.dataset.chan = het; chan.hidden = !xong && !het; chan.className = 'chan' + (het && xong ? ' hai' : '');
    chan.innerHTML = het ? xong ? '<button class="nut phu" data-di="sap-xep">' + T.sapXep + '</button><button class="nut chinh" data-di="xuat-tep">' + T.xemXuat + '</button>' : '<a class="nut phu to" href="#/trang-chu">' + CHU.xemTep.veNha + '</a>' : '<button class="nut phu to" data-di="xuat-tep">' + dien(T.xemTruoc, { n: xong }) + '</button>';
    if (het && xong && v.toi) { const d = v.toi; v.toi = ''; thayCho(d); }
  }
  o.addEventListener('click', e => { const b = e.target.closest('[data-di]'); if (b) thayCho(b.dataset.di); else if (e.target.closest('[data-v=dung]')) v.dung(); });
  v.bao = ve1; ve1(); return () => { song = false; if (v.bao === ve1) v.bao = null; bo(); };
}
