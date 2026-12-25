/* Hộp chọn một hồ sơ đã quét */
import { CHU, dien } from './chu.js';
import { hoi, sach } from './khung.js';
import { conDo } from './du-lieu.js';
export async function chonHoSo() {
  const ds = conDo(); let id = ''; const nghe = e => { const b = e.target.closest('[data-chon]'); if (b) { id = b.dataset.chon; document.querySelector('.hop').close(''); } }; document.addEventListener('click', nghe);
  await hoi(CHU.suaPdf.chonHoSo, { nut: CHU.chung.huy, huy: false, than: '<div class="ds-ho-so">' + ds.map(h => '<button type="button" data-chon="' + h.id + '"><strong>' + sach(h.ten) + '</strong><small>' + dien(CHU.suaPdf.trangTep, { n: h.trang.length, nang: CHU.hoSo[h.loai] }) + '</small></button>').join('') + '</div>' }); document.removeEventListener('click', nghe); return ds.find(h => h.id === id) || null;
}
