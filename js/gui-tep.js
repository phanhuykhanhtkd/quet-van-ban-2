/* Đưa TỆP ra khỏi trang: bảng chia sẻ của máy hoặc lưu vào Tệp. Không tạo đường link nào. */
import { CHU } from './chu.js';
import { bao } from './khung.js';
const T = CHU.guiTep;
export { nang } from './pdf.js';
/** Tệp chờ gửi sang máy tính, màn trước đặt vào rồi mở màn Gửi */
export const choGui = { ds: [] };
export const chiaSeDuoc = ds => { try { return !!navigator.canShare && navigator.canShare({ files: ds }); } catch (e) { return false; } };
/** Kết quả thật của bảng chia sẻ: xong | huy | cham (máy đòi chạm lại) | khong (máy không chia sẻ được) */
export async function chiaSeKq(ds) { if (!chiaSeDuoc(ds)) return 'khong'; try { await navigator.share({ files: ds }); return 'xong'; } catch (e) { return e.name === 'AbortError' ? 'huy' : e.name === 'NotAllowedError' ? 'cham' : 'khong'; } }
/** Trả false khi máy đòi chạm lại (bảng chia sẻ chỉ mở được ngay sau một lần chạm) */
export async function chiaSe(ds) { const k = await chiaSeKq(ds); if (k === 'khong') bao(T.khongChiaSe); return k !== 'cham'; }
export function luuTep(f) {
  const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); bao(T.daLuu);
}
