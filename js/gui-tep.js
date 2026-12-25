/* Đưa TỆP ra khỏi trang: bảng chia sẻ của máy hoặc lưu vào Tệp. Không tạo đường link nào. */
import { CHU } from './chu.js';
import { bao } from './khung.js';
const T = CHU.guiTep;
export const nang = b => (b < 1e6 ? Math.max(1, Math.round(b / 1000)) + ' KB' : (b / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' MB');
export const chiaSeDuoc = ds => { try { return !!navigator.canShare && navigator.canShare({ files: ds }); } catch (e) { return false; } };
/** Trả false khi máy đòi chạm lại (bảng chia sẻ chỉ mở được ngay sau một lần chạm) */
export async function chiaSe(ds) {
  if (!chiaSeDuoc(ds)) { bao(T.khongChiaSe); return true; }
  try { await navigator.share({ files: ds }); return true; } catch (e) { if (e.name === 'AbortError') return true; if (e.name === 'NotAllowedError') return false; bao(T.khongChiaSe); return true; }
}
export function luuTep(f) {
  const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); bao(T.daLuu);
}
