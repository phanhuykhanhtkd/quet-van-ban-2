/* Đọc mã QR bằng máy ảnh hoặc từ ảnh có sẵn. Luôn hiện nội dung trước, hỏi rồi mới mở; không gửi nội dung đi đâu. */
import { CHU } from '../chu.js';
import { dauMan, sach, bao, xongNho } from '../khung.js';
import { quetQR, docTuAnh, tatQr } from '../quet-qr.js';
const T = CHU.docQr;
export function ve(o) {
  let song = true, tat = null, chu = '', luot = 0; o.innerHTML = dauMan(T.tieuDe) + '<div class="cuon"></div><div class="chan"></div>'; const than = o.querySelector('.cuon'), chan = o.querySelector('.chan'), dung = () => { luot++; if (tat) tat(); tat = null; };
  const chonAnh = lop => '<label class="nut ' + lop + '">' + T.tuAnh + '<input type="file" class="an" accept="image/*" data-tep></label>';
  async function quet() {
    dung(); const l = luot; o.dataset.buoc = 'quet'; than.innerHTML = '<p>' + T.moTa + '</p><div class="khung-qr"><video playsinline muted aria-label="' + T.khungNgam + '"></video><i></i></div><p class="bao-qr" role="status"></p>'; chan.innerHTML = chonAnh('phu to');
    try { const t = await quetQR(than.querySelector('video'), { thu: async s => { if (!song || l !== luot) return true; veKq(s); return true; } }); if (!song || l !== luot) t(); else tat = t; } catch (e) { if (song && l === luot) than.querySelector('.bao-qr').textContent = CHU.guiMay.loi[e.message] || CHU.loi.chung; }
  }
  function veKq(s) {
    dung(); chu = s; o.dataset.buoc = 'xong'; let u = null; try { const x = new URL(s.trim()); if (/^https?:$/.test(x.protocol)) u = x; } catch (e) { /* không phải địa chỉ web */ }
    than.innerHTML = '<h2>' + (u ? T.laDiaChi : T.laChu) + '</h2>' + (u ? '<p class="ma-so nho">' + sach(u.hostname) + '</p>' : '') + '<div class="the noi-dung">' + sach(s) + '</div><p class="ghi-chu' + (u ? ' vang' : '') + '">' + (u ? T.canThan : T.chiTrenMay) + '</p>'; chan.innerHTML = (u ? '<a class="nut chinh to" target="_blank" rel="noopener noreferrer" href="' + sach(u.href) + '">' + T.mo + '</a>' : '') + '<div class="doi"><button class="nut phu" data-v="chep">' + CHU.docQr.chep + '</button><button class="nut phu" data-v="lai">' + T.quetTiep + '</button></div>';
  }
  o.addEventListener('click', async e => { const v = e.target.closest('[data-v]'); if (!v) return; if (v.dataset.v === 'lai') quet(); else try { await navigator.clipboard.writeText(chu); xongNho(v, T.daChep); } catch (x) { bao(CHU.loi.chung); } });
  const nhan = async f => { try { const s = await docTuAnh(f); if (!song) return; s ? veKq(s) : bao(T.khongThay); } catch (e) { bao(CHU.loi.tepHong); } }; nhanAnh = f => nhan(f[0]);
  o.addEventListener('change', e => { if (e.target.matches('[data-tep]')) { const f = e.target.files[0]; e.target.value = ''; if (f) nhan(f); } });
  quet(); return () => { song = false; nhanAnh = null; dung(); tatQr(); };
}
let nhanAnh = null; export const nhanTep = f => nhanAnh && nhanAnh(f);
