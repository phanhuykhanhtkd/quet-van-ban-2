/* Hai ô nhập mật khẩu, dùng ở Xuất tệp và Sửa PDF. Mật khẩu không được lưu ở đâu. */
import { CHU } from './chu.js';
import { bao } from './khung.js';
const T = CHU.matKhau;
export const oMatKhau = () => [T.dat, T.lai].map(c => '<label class="o-chu">' + c + '<input type="password" autocomplete="new-password" maxlength="60" enterkeyhint="done"></label>').join('') + '<p class="mo-nhat nho">' + T.nhac + '</p><p class="ghi-chu vang">' + T.nhacWindows + '</p>';
/** Trả mật khẩu, hoặc null khi chưa hợp lệ (đã báo cho người dùng) */
export function docMatKhau(o) { const [a, b] = o.querySelectorAll('input[type=password]'), sai = a.value.length < 6 ? [T.ngan, a] : a.value !== b.value ? [T.khac, b] : null; if (!sai) return a.value; bao(sai[0]); sai[1].focus(); return null; }
