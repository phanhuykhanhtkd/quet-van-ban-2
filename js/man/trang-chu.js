import { CHU, dien } from '../chu.js';
import { khuon } from '../khuon.js';
import { S, conDo, chon, theoDoi, ganThu, luuCaiDat, luc } from '../du-lieu.js';
import { sach, hoi } from '../khung.js';
const T = CHU.trangChu, vach = '<i></i><i></i><i></i><i></i>';
export function ve(o, _, san) {
  if (!san) o.innerHTML = khuon(); const cho = o.querySelector('.cho-do'), gan = o.querySelector('.gan-day');
  function ve1() {
    const [h, ...ds] = conDo();
    cho.innerHTML = h ? '<a class="the-do" href="#/sap-xep" data-hs="' + h.id + '"><span class="to-doi" aria-hidden="true"><i class="sau"></i><img class="truoc" data-thu="' + h.trang[0].id + '" alt=""></span><span class="gian"><strong>' + sach(h.ten) + '</strong><small>' + dien(T.quetDo, { n: h.trang.length }) + '</small></span><span class="vien">' + T.tiepTuc + '</span></a>' : '';
    gan.hidden = !ds.length; gan.lastElementChild.innerHTML = ds.slice(0, 3).map(d => '<a class="dong-gan" href="#/sap-xep" data-hs="' + d.id + '"><span class="to-nho" aria-hidden="true">' + vach + '</span><span class="gian"><strong>' + sach(d.ten) + '</strong><small>' + dien(CHU.taiLieu.phu, { n: d.trang.length, luc: luc(d.sua) }) + '</small></span></a>').join(''); ganThu(cho);
  }
  o.addEventListener('click', e => { const a = e.target.closest('[data-hs]'); if (a) chon(S.ds.find(h => h.id === a.dataset.hs)); else if (e.target.closest('[data-cai]')) caiDat(); });
  if (S.san) ve1(); return theoDoi(ve1);
}
async function caiDat() {
  const C1 = CHU.caiDat, o = (k, chu, phu) => '<label class="chon"><span>' + chu + (phu ? '<small>' + phu + '</small>' : '') + '</span><input type="checkbox" name="' + k + '"' + (S.chep[k] ? ' checked' : '') + '></label>'; let dung = '';
  try { const e = await navigator.storage.estimate(); dung = '<p class="mo-nhat">' + dien(C1.dungLuong, { n: (e.usage / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' MB' }) + '</p>'; } catch (e) { /* trình duyệt cũ */ }
  const doi = e => { if (e.target.closest('.hop') && e.target.name in S.chep) luuCaiDat({ [e.target.name]: e.target.checked }); };
  document.addEventListener('change', doi); await hoi(C1.tieuDe, { than: '<div class="ke">' + o('tuChup', C1.tuChup) + o('netCao', C1.netCao, C1.netCaoMoTa) + '</div>' + dung, huy: false }); document.removeEventListener('change', doi);
}
