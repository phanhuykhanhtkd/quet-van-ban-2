/* Mở máy ảnh đọc mã QR, vẽ mã QR lên màn hình. Dùng cho Gửi sang máy tính, trang nhận tệp và Đọc mã QR. */
import { goi, tat } from './may.js';
const QR = { ten: 'qr' }; export const tatQr = () => tat('qr');
export async function veQR(canvas, chu) {
  const { n, o } = await goi('dungQr', { chu }, [], QR), k = Math.max(4, Math.floor(720 / (n + 8))), x = canvas.getContext('2d'); canvas.width = canvas.height = (n + 8) * k; x.fillStyle = '#fff'; x.fillRect(0, 0, canvas.width, canvas.height); x.fillStyle = '#000'; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (o[r * n + c]) x.fillRect((c + 4) * k, (r + 4) * k, k, k);
}
function diem(nguon, w, h, to) { const t = Math.min(1, to / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * t); c.height = Math.round(h * t); const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(nguon, 0, 0, c.width, c.height); const d = { px: x.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height }; c.width = c.height = 1; return d; }
/** Đọc mã QR trong một ảnh có sẵn */
export async function docTuAnh(f) { const u = URL.createObjectURL(f), i = new Image(); try { i.src = u; await i.decode(); for (const to of [1000, 1800, 500]) { const d = Object.assign(diem(i, i.naturalWidth, i.naturalHeight, to), { ky: true }), s = await goi('docQr', d, [d.px.buffer], QR); if (s) return s; } return ''; } finally { URL.revokeObjectURL(u); } }
/** Mở máy ảnh, đọc liên tục. thu(chuỗi) trả true khi đã nhận đúng mã thì dừng. Trả hàm tắt */
export async function quetQR(video, { truoc, thu }) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('khongMayAnh'); let l;
  try { l = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: truoc ? 'user' : 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } }); } catch (e) { throw new Error(e.name === 'NotAllowedError' ? 'camMayAnh' : 'khongMayAnh'); }
  let song = true, h = 0, cuoi = ''; const dung = () => { song = false; clearTimeout(h); l.getTracks().forEach(t => t.stop()); video.srcObject = null; };
  for (let i = 0; i < 100 && !video.isConnected; i++) await new Promise(r => setTimeout(r, 20));     // màn hình đang được dựng: chưa gắn vào trang thì chưa phát được
  video.srcObject = l; try { await video.play(); } catch (e) { dung(); throw new Error('khongMayAnh'); }
  const vong = async () => { if (!song) return; if (video.videoWidth && !document.hidden) { try { const d = diem(video, video.videoWidth, video.videoHeight, 900), s = await goi('docQr', d, [d.px.buffer], QR); if (song && s && s !== cuoi) { cuoi = s; if (await thu(s)) return; } } catch (e) { /* khung hình lỗi: đọc khung sau */ } } if (song) h = setTimeout(vong, 90); };
  vong(); return dung;
}
