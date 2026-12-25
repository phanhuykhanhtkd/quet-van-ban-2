import { CHU, dien } from '../chu.js';
import { dauMan } from '../khung.js';
const T = CHU.guiMay, TEP = [CHU.mau.tepHoSo, CHU.mau.tepHoaDon];
export function ve(o) {
  let nhip = 0; const dung = () => clearInterval(nhip);
  o.innerHTML = dauMan(T.tieuDe) + '<ol class="buoc" aria-label="' + T.cacBuoc + '">' + [T.buoc1, T.buoc2, T.buoc3].map(b => '<li>' + b + '</li>').join('') + '</ol><div class="cuon"></div><div class="chan"></div>';
  const than = o.querySelector('.cuon'), chan = o.querySelector('.chan'), buoc = n => o.querySelectorAll('.buoc li').forEach((l, i) => { l.className = i <= n ? 'qua' : ''; if (i === n) l.setAttribute('aria-current', 'step'); else l.removeAttribute('aria-current'); });
  function cho() {
    dung(); buoc(1); than.className = 'cuon cho-quet';
    than.innerHTML = '<div class="qr"><img src="anh/qr-mau.png" alt="' + T.moTaQr + '"></div><h2>' + T.duaMa + '</h2><p>' + T.noiThang + '</p><div class="ghi-chu"><h3>' + T.khongMayAnh + '</h3><p>' + T.khongMayAnhMoTa + '</p><button class="nut-chu" data-chua>' + T.luuDrive + '</button></div>';
    chan.innerHTML = '<button class="nut chinh to" data-v="gui">' + T.daQuet + '</button>';
  }
  function gui() {
    buoc(2); than.className = 'cuon'; const n = TEP.length;
    than.innerHTML = '<h2 aria-live="polite">' + dien(T.dangGui, { n }) + '</h2><div class="the ke">' + TEP.map(t => '<div class="tep-gui"><div><strong>' + t + '</strong><span></span></div><div class="thanh-tien"><i></i></div></div>').join('') + '</div><p class="giu-sang">' + T.giuSang + '</p>';
    chan.innerHTML = '<button class="nut phu to" data-v="cho">' + T.dungGui + '</button>';
    let v = 6; const d = than.querySelectorAll('.tep-gui');
    const ve1 = () => { d.forEach((e, i) => { const p = Math.max(0, Math.min(100, v - i * 100)); e.querySelector('span').textContent = p >= 100 ? T.daNhan : p ? p + '%' : T.dangCho; e.querySelector('i').style.transform = 'scaleX(' + p / 100 + ')'; e.classList.toggle('du', p >= 100); }); if (v >= n * 100) { dung(); than.querySelector('h2').textContent = dien(T.daNhanDu, { n }); chan.firstChild.textContent = T.guiKhac; } };
    dung(); ve1(); nhip = setInterval(() => { v = Math.min(n * 100, v + 12); ve1(); }, 170);
  }
  o.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) (b.dataset.v === 'gui' ? gui : cho)(); });
  cho(); return dung;
}
