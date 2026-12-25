/* Lưu sẵn khung giao diện để lần sau mở ngay, cả khi mất mạng. Tệp trong DS lấy từ bộ nhớ đệm; mọi thứ khác để trình duyệt tự lo.
 * Trang này không có lệnh gửi dữ liệu nào. PHIEN_BAN và DS do v2/kiem-thu/dung.js ghi, đừng sửa tay.
 * Tiền tố qv2- khác qvb- của bản 1, vì hai trang chung tên miền và bản 1 xóa mọi bộ nhớ đệm qvb- lạ. */
'use strict';
const PHIEN_BAN = 'qv2-5d9e263e63';
const DS = ['index.html', 'kieu.css', 'manifest.webmanifest', 'js/anh.js', 'js/chu-ky.js', 'js/chu.js', 'js/co.js', 'js/do.js', 'js/doc-pdf.js', 'js/du-lieu.js', 'js/gui-tep.js', 'js/hinh.js', 'js/keo.js', 'js/kho.js', 'js/khung.js', 'js/khuon.js', 'js/mat-khau.js', 'js/may.js', 'js/pdf.js', 'js/tho-pdf.js', 'js/tho.js', 'js/tu-chup.js', 'js/xem-pdf.js', 'js/xuat.js', 'js/man/chinh-sua.js', 'js/man/chup.js', 'js/man/chuyen-doi.js', 'js/man/cong-cu.js', 'js/man/gui-may-tinh.js', 'js/man/nhan-dang.js', 'js/man/sap-xep.js', 'js/man/sua-pdf.js', 'js/man/tai-lieu.js', 'js/man/trang-chu.js', 'js/man/xuat-tep.js', 'phong/bvp-400.woff2', 'phong/bvp-500.woff2', 'phong/bvp-600.woff2', 'phong/bvp-700.woff2', 'anh/bieu-tuong-180.png', 'anh/bieu-tuong-512.png', 'anh/dai-chu.webp', 'anh/nho-2.webp', 'anh/qr-mau.png'];
/* Thư viện đọc, sửa PDF: không tải sẵn; dùng lần đầu mới tải rồi giữ lại để lần sau chạy cả khi mất mạng */
const TV = ['thu-vien/pdf-doc/pdf.min.js', 'thu-vien/pdf-doc/pdf.worker.min.js', 'thu-vien/pdf-doc/openjpeg_nowasm_fallback.js', 'thu-vien/pdf-lib/pdf-lib.min.js'];
const goc = new URL(self.registration.scope).pathname, ten = u => u.pathname.slice(goc.length) || 'index.html';
self.addEventListener('install', e => e.waitUntil(caches.open(PHIEN_BAN).then(c => c.addAll(DS.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('qv2-') && x !== PHIEN_BAN).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'doi') self.skipWaiting(); });       // chỉ đổi bản khi người dùng bấm Cập nhật
self.onfetch = e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(goc) || !DS.includes(ten(u)) && !TV.includes(ten(u))) return;
  // bộ nhớ đệm bị trình duyệt dọn mất thì tải lại đúng tệp đó rồi trả
  e.respondWith(caches.open(PHIEN_BAN).then(c => c.match(ten(u)).then(r => r || c.add(ten(u)).then(() => c.match(ten(u))))));
};
