/* Luồng đọc và dựng mã QR (jsQR, Apache 2.0; qrcode-generator, MIT). Đọc ở luồng riêng để khung ngắm không khựng. */
'use strict';
importScripts('../thu-vien/qr/jsQR.js', '../thu-vien/qr/qrcode.js');
onmessage = e => {
  const { id, viec, dl } = e.data;
  try {
    if (viec === 'docQr') { const r = self.jsQR(dl.px, dl.w, dl.h, { inversionAttempts: dl.ky ? 'attemptBoth' : 'dontInvert' }); return postMessage({ id, kq: r && r.data || '' }); }
    const q = self.qrcode(0, 'L'); q.addData(dl.chu, 'Byte'); q.make(); const n = q.getModuleCount(), o = new Uint8Array(n * n); for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) o[r * n + c] = q.isDark(r, c) ? 1 : 0; postMessage({ id, kq: { n, o } });
  } catch (x) { postMessage({ id, loi: String(x && x.message || x) }); }
};
