/* Hai ô nhập mật khẩu, dùng ở Xuất tệp và Sửa PDF. Mật khẩu không được lưu ở đâu. */
import { CHU } from './chu.js';
import { bao } from './khung.js';
const T = CHU.matKhau;
export const oMatKhau = () => [T.dat, T.lai].map(c => '<label class="o-chu">' + c + '<input type="password" autocomplete="new-password" maxlength="60" enterkeyhint="done"></label>').join('') + '<p class="mo-nhat nho">' + T.nhac + '</p><p class="ghi-chu vang">' + T.nhacWindows + '</p>';
/** Theo cách chuẩn bị mật khẩu của PDF 2.0 (SASLprep): bỏ ký tự ẩn, đổi mọi kiểu dấu cách về một kiểu, gộp dấu. Chữ viết từ phải sang trái có luật ghép riêng nên không nhận. Trả null khi có ký tự mà trình đọc khác có thể từ chối */
export function chuanMatKhau(s) { const m = s.replace(/[\u00AD\u034F\u1806\u180B-\u180D\u200B-\u200D\u2060\uFE00-\uFE0F\uFEFF]/g, '').replace(/\p{Zs}/gu, ' ').normalize('NFKC'); return /[\p{C}\p{Zl}\p{Zp}\u0340\u0341\u2FF0-\u2FFB\uFFFC\uFFFD\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]|[\u{10000}-\u{10FFFF}]/u.test(m) ? null : m; }
/** Trả mật khẩu, hoặc null khi chưa hợp lệ (đã báo cho người dùng) */
export function docMatKhau(o) { const r = xetMatKhau(o); if (!r.sai) return r.mk; bao(r.sai); r.o.focus(); return null; }
/** { mk } hoặc { sai: câu báo, o: ô cần sửa } */
export function xetMatKhau(o) { const [a, b] = o.querySelectorAll('input[type=password]'), mk = chuanMatKhau(a.value), sai = mk === null ? [T.kyTuLa, a] : mk.trim().length < 6 || [...a.value.trim()].length < 6 ? [T.ngan, a] : new TextEncoder().encode(mk).length > 127 ? [T.dai, a] : a.value !== b.value ? [T.khac, b] : null; return sai ? { sai: sai[0], o: sai[1] } : { mk }; }
