/* Phản hồi chung cho mọi nút và mọi việc: chạm là thấy ngay, nút đang bận thì khóa và có vòng quay, việc nhỏ xong thì hiện dấu tích tại chỗ.
 * Mọi màn hình dùng chung mảnh này, không viết riêng từng nơi. */
import { CHU } from './chu.js';
import { hinh } from './hinh.js';
const CHAM = 'a[href],button,label.nut,label.o-quet,label.muc,label.chon,label.them,[role=checkbox]', KHONG = '.tay-goc,.ky,[data-cho],:disabled';

/* ---------- chạm: thu còn 97%, đậm thêm một bậc; chạm nhanh tới đâu cũng giữ đủ lâu để mắt kịp thấy ---------- */
let nay = null, luc = 0; const nha = () => { const e = nay; if (!e) return; nay = null; setTimeout(() => e.classList.remove('nhan'), Math.max(0, 90 - (performance.now() - luc))); };
addEventListener('pointerdown', e => { if (e.button) return; nha(); const b = e.target.closest && e.target.closest(CHAM); if (!b || b.matches(KHONG)) return; nay = b; luc = performance.now(); b.classList.add('nhan'); }, { capture: true, passive: true });
for (const k of ['pointerup', 'pointercancel', 'dragstart', 'blur']) addEventListener(k, nha, true);

/* ---------- chờ: dưới 0,3 giây không hiện gì; quá 0,3 giây thì vòng quay ngay trong nút ---------- */
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-cho]'); if (b) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
export const XOAY = '<i class="xoay" aria-hidden="true"></i>';
/** Khóa nút cho tới khi việc xong. ms: chờ bao lâu mới hiện vòng quay; mở tệp thì chắc chắn lâu nên hiện sớm. Trả hàm mở khóa */
export function khoaNut(b, ms = 240) {
  if (!b) return () => {}; b.dataset.cho = '1'; b.setAttribute('aria-busy', 'true'); let cu = null;
  const hien = () => { if (!b.isConnected) return; cu = [...b.childNodes]; const gon = b.offsetWidth < 90; b.style.minWidth = b.offsetWidth + 'px'; b.innerHTML = XOAY + (gon ? '' : '<span>' + CHU.chung.dangLam + '</span>'); b.classList.add('dang-cho'); }, h = ms ? setTimeout(hien, ms) : (hien(), 0);
  return () => { clearTimeout(h); delete b.dataset.cho; b.removeAttribute('aria-busy'); if (cu) { b.replaceChildren(...cu); b.classList.remove('dang-cho'); b.style.minWidth = ''; } };
}
/** Chạy một việc gắn với nút b; bấm lại khi chưa xong thì bỏ qua */
export async function cho(b, lam) { if (b && b.dataset.cho) return; const mo = khoaNut(b); try { return await lam(); } finally { mo(); } }

/* ---------- xong việc nhỏ: dấu tích tại chỗ ---------- */
export function tich(e) {
  if (!e || !e.isConnected) return; const r = e.getBoundingClientRect(), t = document.createElement('i'); t.className = 'tich-nho'; t.setAttribute('aria-hidden', 'true'); t.innerHTML = hinh('tichO', 16, 3.4);
  t.style.left = Math.min(innerWidth - 30, Math.max(4, r.right - 18)) + 'px'; t.style.top = Math.max(4, r.top - 8) + 'px'; document.body.append(t); setTimeout(() => t.remove(), 1100);
}
/** Chờ màn hình vẽ xong khung hình này rồi mới làm việc nặng, để cú chạm luôn thấy ngay */
export const nhip = () => new Promise(r => requestAnimationFrame(() => setTimeout(r)));
export const nghi = ms => new Promise(r => setTimeout(r, ms));
export const giam = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
