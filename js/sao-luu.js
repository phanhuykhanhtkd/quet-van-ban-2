/* Sao lưu: xuất các tài liệu chưa sao lưu thành PDF rồi đưa ra bảng chia sẻ. Mỗi lượt có giới hạn để máy không hết bộ nhớ. */
import { conDo, suaHoSo } from './du-lieu.js';
import { hoSoThanhPdf } from './xuat.js';
export const daLuu = h => (h.saoLuu || 0) >= h.sua, chuaLuu = () => conDo().filter(h => !daLuu(h));
const xong = h => h.trang.every(t => !t.moi && t.phan.every(p => !p.cho)), TOI_DA = 80e6, SO = 20;
/** Trả [{ id, sua, tep }]. tien(thứ tự tài liệu, tổng); nhanDung nhận hàm dừng */
export async function lamTep(tien, nhanDung) {
  const ds = chuaLuu().filter(xong).slice(0, SO), ra = [], ten = new Set(); let nang = 0;
  for (const [i, h] of ds.entries()) { tien(i + 1, ds.length); const [f] = await hoSoThanhPdf(h, () => {}, nhanDung); let t = f.name, n = 2; while (ten.has(t)) t = f.name.replace(/\.pdf$/, ' (' + n++ + ').pdf'); ten.add(t); ra.push({ id: h.id, sua: h.sua, tep: t === f.name ? f : new File([f], t, { type: f.type }) }); nang += f.size; if (nang > TOI_DA) break; } return ra;
}
/** Chỉ gọi khi bảng chia sẻ đã nhận tệp. Tài liệu vừa sửa trong lúc xuất thì vẫn tính là chưa sao lưu */
export async function danhDau(ds) { for (const d of ds) { const h = conDo().find(x => x.id === d.id); if (h) await suaHoSo(r => { r.saoLuu = d.sua; }, h, true); } }
