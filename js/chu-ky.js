/* Hình chữ ký tay của chính người dùng: vẽ bằng ngón tay hoặc chụp trên giấy trắng. Chỉ lưu trên máy này. Không phải chữ ký số. */
import { CHU } from './chu.js';
import { hoi, bao, baoLoi } from './khung.js';
import { goi } from './may.js';
const T = CHU.suaPdf, KHOA = 'qv2-chu-ky'; let tam = null;
export const docKy = () => { try { return localStorage.getItem(KHOA) || tam; } catch (e) { return tam; } };
const luu = u => { tam = u; try { localStorage.setItem(KHOA, u); } catch (e) { /* duyệt riêng tư: chỉ dùng cho lần này */ } return u; };
export const xoaKy = () => { tam = null; try { localStorage.removeItem(KHOA); } catch (e) { /* không lưu được thì cũng không có gì để xóa */ } };
export const byteKy = u => Uint8Array.from(atob(u.split(',')[1]), c => c.charCodeAt(0));
/** Cắt sát nét, trả ảnh PNG nền trong suốt; null khi khung còn trống */
function catSat(c) {
  const x = c.getContext('2d'), { width: w, height: h } = c, d = x.getImageData(0, 0, w, h).data; let a = w, b = h, e = -1, f = -1, n = 0;
  for (let i = 3, k = 0; i < d.length; i += 4, k++) if (d[i] > 20) { n++; const X = k % w, Y = k / w | 0; if (X < a) a = X; if (X > e) e = X; if (Y < b) b = Y; if (Y > f) f = Y; } if (n < 60) return null;
  const r = document.createElement('canvas'), L = 6; r.width = e - a + 1 + L * 2; r.height = f - b + 1 + L * 2; r.getContext('2d').drawImage(c, L - a, L - b); return r.toDataURL('image/png');
}
export async function veKy() {
  const p = hoi(T.veKyMoTa, { than: '<canvas class="khung-ky" width="900" height="480" aria-label="' + T.veKyMoTa + '"></canvas><button type="button" class="nut-chu" data-lai>' + T.veLai + '</button><p class="mo-nhat nho">' + T.luuKyMoTa + '</p>' }), h = document.querySelector('.hop'), c = h.querySelector('canvas'), x = c.getContext('2d'); let t = null;
  x.strokeStyle = x.fillStyle = '#183496'; x.lineCap = x.lineJoin = 'round'; const td = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * c.width, (e.clientY - r.top) / r.height * c.height]; };
  c.addEventListener('pointerdown', e => { e.preventDefault(); c.setPointerCapture(e.pointerId); t = td(e); x.beginPath(); x.arc(t[0], t[1], 4, 0, 7); x.fill(); });
  c.addEventListener('pointermove', e => { if (!t) return; for (const v of e.getCoalescedEvents ? e.getCoalescedEvents().concat(e) : [e]) { const n = td(v); x.lineWidth = Math.max(5, 10 - Math.hypot(n[0] - t[0], n[1] - t[1]) / 12); x.beginPath(); x.moveTo(t[0], t[1]); x.lineTo(n[0], n[1]); x.stroke(); t = n; } });
  for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, () => { t = null; }); h.querySelector('[data-lai]').onclick = () => x.clearRect(0, 0, c.width, c.height);
  if (!await p) return null; const u = catSat(c); return u ? luu(u) : null;
}
export async function anhKy(tep) {
  try {
    const kq = await goi('chuKy', { buf: await tep.arrayBuffer() }); if (kq.sai) { bao(kq.sai === 'dau' ? T.coDau : T.khongThayKy); return null; }
    const c = document.createElement('canvas'); c.width = kq.w; c.height = kq.h; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(kq.buf), kq.w, kq.h), 0, 0); return luu(c.toDataURL('image/png'));
  } catch (e) { baoLoi(new Error('tep')); return null; }
}
