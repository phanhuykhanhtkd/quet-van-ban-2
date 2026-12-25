/* Xem từng trang PDF để đặt chữ ký hoặc vẽ ô che. Một ngón: thao tác trên lớp phủ; hai ngón: dời khung khi đang phóng to. */
import { CHU, dien } from './chu.js';
import { hinh } from './hinh.js';
import { veTrang } from './doc-pdf.js';
const T = CHU.suaPdf;
/** doi(i): gọi sau khi vẽ xong trang i. Trả { lop: lớp phủ, trang, ve } */
export function khungXem(o, pdf, { i = 0, phong, doi }) {
  o.innerHTML = '<div class="lat"><button class="nut-hinh" data-x="lui" aria-label="' + T.trangTruoc + '">' + hinh('lui', 22, 2) + '</button><span aria-live="polite"></span><button class="nut-hinh sau" data-x="toi" aria-label="' + T.trangSau + '">' + hinh('lui', 22, 2) + '</button>' + (phong ? '<button class="nut-chu" data-x="phong"></button>' : '') + '</div><div class="khung-xem"><div class="to-xem"><canvas></canvas><div class="lop"></div></div></div>';
  const $ = s => o.querySelector(s), to = $('.to-xem'), kx = $('.khung-xem'), lop = $('.lop'); let lon = false, luot = 0, song = true; const K = { lop, get trang() { return i; }, ve, thoi: () => { song = false; }, tiLe: 1.414 };
  async function ve() {
    const l = ++luot, rong = Math.min(1700, (kx.clientWidth || 350) * (lon ? 2.4 : 1) * Math.min(2, devicePixelRatio || 1)); $('.lat span').textContent = dien(CHU.chinhSua.trangTren, { n: i + 1, tong: pdf.numPages }); $('[data-x=lui]').disabled = !i; $('[data-x=toi]').disabled = i === pdf.numPages - 1; if (phong) $('[data-x=phong]').textContent = lon ? T.thuNho : T.phongTo;
    let r; try { r = await veTrang(pdf, i, { rong }); } catch (e) { if (l !== luot || !song) return; throw e; } if (l !== luot || !song) return; K.tiLe = r.H / r.W; to.classList.toggle('lon', lon); to.style.aspectRatio = r.W + '/' + r.H; const cu = to.querySelector('canvas'); r.c.setAttribute('role', 'img'); r.c.setAttribute('aria-label', dien(CHU.sapXep.trang, { n: i + 1 })); cu.replaceWith(r.c); cu.width = cu.height = 1; doi(i); o.dataset.ve = i + 1;
  }
  o.addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (!b) return; const x = b.dataset.x; if (x === 'phong') lon = !lon; else i += x === 'toi' ? 1 : -1; ve(); });
  const ngon = new Map(); lop.addEventListener('pointerdown', e => { ngon.set(e.pointerId, [e.clientX, e.clientY]); K.hai = ngon.size > 1; }, true);
  lop.addEventListener('pointermove', e => { const c = ngon.get(e.pointerId); if (!c) return; if (ngon.size > 1) { kx.scrollLeft -= (e.clientX - c[0]) / ngon.size; kx.scrollTop -= (e.clientY - c[1]) / ngon.size; } ngon.set(e.pointerId, [e.clientX, e.clientY]); }, true);
  for (const k of ['pointerup', 'pointercancel']) lop.addEventListener(k, e => { ngon.delete(e.pointerId); }, true);
  K.td = e => { const r = lop.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height].map(v => Math.max(0, Math.min(1, v))); }; ve(); return K;
}
