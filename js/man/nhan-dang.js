import { CHU, dien } from '../chu.js';
import { hinh } from '../hinh.js';
import { nutLui } from '../khung.js';
const T = CHU.nhanDang, M = CHU.mau;
/* x, y, w, h: khung từ đang kiểm trên dải ảnh rộng 992 */
const TU = [{ doc: M.tu1Doc, goi: [M.tu1Dung, M.tu1Doc], x: 697, y: 57, w: 90 }, { doc: M.tu2Doc, goi: [M.tu2Dung, M.tu2Doc], x: 592, y: 139, w: 102 }];
export function ve(o) {
  const sua = [null, null]; let mo = 0;
  o.innerHTML = '<header class="dau giua">' + nutLui() + '<h1 tabindex="-1">' + dien(T.tieuDe, { n: 1, tong: 4 }) + '</h1><button class="nut-chu" data-chua>' + T.saoChep + '</button></header><div class="soi"><img decoding="async" src="anh/dai-chu.webp" alt="' + T.moTaAnh + '"><i aria-hidden="true"></i></div><p class="dem" aria-live="polite"></p>' +
    '<div class="cuon chu-doc"><p class="tieu">' + M.trichYeu + '</p><p>' + M.doan1a + ' <button class="tu" data-w="0"></button> ' + M.doan1b + '</p><p>' + M.doan2a + ' <button class="tu" data-w="1"></button> ' + M.doan2b + '</p></div><div class="hoi-tu"></div>' +
    '<div class="chan hai"><button class="nut phu" data-chua>' + T.trangSau + '</button><a class="nut chinh" href="#/xuat-tep">' + T.xuatWord + '</a></div>';
  const $ = s => o.querySelector(s), soi = $('.soi'), hoi = $('.hoi-tu'), dem = $('.dem');
  function dich() {                                                  // đưa đúng từ vào giữa khung soi
    const t = TU[mo < 0 ? 1 : mo], x = Math.min(0, Math.max(soi.clientWidth - 992, soi.clientWidth / 2 - t.x - t.w / 2)), y = 56 - t.y; $('.soi img').style.transform = 'translate(' + x + 'px,' + y + 'px)';
    const k = $('.soi i'); k.style.width = t.w + 'px'; k.style.transform = 'translate(' + (x + t.x) + 'px,56px)';
  }
  function ve1() {
    const con = sua.filter(v => v === null).length;
    o.querySelectorAll('.tu').forEach((b, i) => { b.textContent = sua[i] || TU[i].doc; b.className = 'tu' + (sua[i] ? ' roi' : i === mo ? ' dang' : ''); });
    dem.textContent = con ? dien(T.con, { n: con }) : T.het; dem.classList.toggle('het', !con); hoi.hidden = mo < 0;
    if (mo >= 0) hoi.innerHTML = '<p>' + dien(T.hoi, { chu: TU[mo].doc }) + '</p><div>' + TU[mo].goi.map((g, i) => '<button data-g="' + i + '">' + g + '</button>').join('') + '<button class="go" data-chua aria-label="' + T.tuGo + '">' + hinh('but', 22) + '</button></div>';
    dich();
  }
  o.addEventListener('click', e => { const b = e.target.closest('[data-w],[data-g]'); if (!b) return; if (b.dataset.w) mo = +b.dataset.w; else { sua[mo] = TU[mo].goi[b.dataset.g]; mo = sua.indexOf(null); } ve1(); });
  const r = new ResizeObserver(dich); r.observe(soi); ve1(); return () => r.disconnect();
}
