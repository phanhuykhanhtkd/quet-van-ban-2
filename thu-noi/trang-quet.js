/* Trang quét giả, để thử nối với app trên iPhone. Không dính gì tới trang quét thật.
 * Bắt tay: 1) trang này báo "sẵn sàng" kèm mã phiên lấy từ địa chỉ; 2) app kiểm cửa sổ, nguồn, mã phiên rồi chào lại;
 * 3) trang này kiểm nguồn của app rồi mới cho bấm Gửi, và chỉ gửi về đúng nguồn đó; 4) app báo đã nhận kèm mã băm để đối chiếu. */
'use strict';
const $ = id => document.getElementById(id), kq = [], ghi = (chu, dat) => { kq.push((dat === undefined ? '· ' : dat ? '✔ ' : '✖ ') + chu); const l = document.createElement('li'); l.textContent = kq[kq.length - 1]; $('ds').append(l); };
const phien = (location.hash.match(/phien=([\w-]{16,64})/) || [])[1] || '', may = /^(127\.0\.0\.1|localhost|192\.168\.\d+\.\d+)$/;
/** App chạy trong khung của Google nên nguồn có dạng n-…-script (tên miền googleusercontent). Viết [t] vì ma-nguon.js của bản 1 coi mọi địa chỉ Apps Script là lộ link; đây chỉ là mẫu tên miền chung. Khi thử trên máy tính thì nhận cùng máy. */
const nguonDung = o => /^https:\/\/[a-z0-9-]+-scrip[t]\.googleusercontent\.com$/.test(o) || may.test(location.hostname) && new URL(o).hostname === location.hostname;
let app = null, tep = null;

/** PDF giả một trang, độn thêm cho nặng khoảng 1,5 MB như một tệp quét thật */
function pdfGia() {
  const dong = ['%PDF-1.4', '1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj', '2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj', '3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj', '4 0 obj<</Length 44>>stream\nBT /F1 24 Tf 100 700 Td (TEP PDF GIA) Tj ET \nendstream endobj', '5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj', '%' + 'x'.repeat(1500000)];
  let s = '', vt = []; dong.forEach((d, i) => { if (i && i < 6) vt.push(s.length); s += d + '\n'; }); const x = s.length;
  s += 'xref\n0 6\n' + '0'.repeat(10) + ' 65535 f \n' + vt.map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer<</Size 6/Root 1 0 R>>\nstartxref\n' + x + '\n%%EOF'; return new TextEncoder().encode(s).buffer;
}
const bam = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(v => v.toString(16).padStart(2, '0')).join('');

addEventListener('message', async e => {
  const d = e.data; if (!d || typeof d !== 'object' || !/^qv2-/.test(d.loai || '')) return;
  if (e.source !== window.opener || !nguonDung(e.origin) || d.phien !== phien) return ghi('Bỏ qua tin lạ từ ' + e.origin, true);
  if (d.loai === 'qv2-chao' && !app) { app = e.origin; clearInterval(goi); ghi('App đã trả lời, đúng nguồn: ' + app, true); $('gui').disabled = false; }
  if (d.loai === 'qv2-da-nhan' && tep && d.maTep === tep.ma) { ghi((d.trung ? 'App nhận ra tệp trùng, không lưu lần hai' : 'App đã nhận đủ ' + d.soByte + ' byte sau ' + (Date.now() - tep.luc) + ' ms, mã băm ' + (d.bam === tep.bam ? 'khớp' : 'KHÔNG khớp')), d.trung || d.bam === tep.bam); $('hai').disabled = false; }
});
async function gui() { const b = pdfGia(); if (!tep) tep = { ma: crypto.randomUUID(), bam: await bam(b) }; tep.luc = Date.now(); window.opener.postMessage({ loai: 'qv2-tep', phien, maTep: tep.ma, ten: 'tep-gia.pdf', buf: b }, app, [b]); }
$('gui').onclick = () => { $('gui').disabled = true; gui().catch(e => ghi('Không gửi được: ' + e.message, false)); }; $('hai').onclick = () => gui().catch(e => ghi('Không gửi được: ' + e.message, false));
$('ve').onclick = () => { window.close(); setTimeout(() => ghi('Trình duyệt không cho tự đóng, phải tự chuyển về app', false), 600); };
$('chia').onclick = async () => { const f = new File([pdfGia()], 'tep-gia.pdf', { type: 'application/pdf' }); if (!navigator.canShare || !navigator.canShare({ files: [f] })) return ghi('Máy này không chia sẻ được tệp', false); try { await navigator.share({ files: [f] }); ghi('Chia sẻ được tệp PDF', true); } catch (e) { ghi(e.name === 'AbortError' ? 'Bảng chia sẻ mở được, đã đóng lại' : 'Chia sẻ lỗi: ' + e.name, e.name === 'AbortError'); } };
$('chep').onclick = () => navigator.clipboard.writeText(kq.join('\n')).then(() => ghi('Đã chép kết quả'), () => ghi('Không chép được, hãy chụp màn hình', false));

ghi('Mở từ ' + (navigator.standalone ? 'biểu tượng ngoài Màn hình chính' : 'trình duyệt')); ghi(phien ? 'Có mã phiên' : 'Thiếu mã phiên, hãy mở từ nút trong app thử', !!phien); ghi(window.opener ? 'Còn liên lạc với cửa sổ app' : 'Mất liên lạc với cửa sổ app, phải dùng cách dự phòng', !!window.opener);
let lan = 0, goi = 0; if (phien && window.opener) { const chao = () => { if (++lan > 40) { clearInterval(goi); return ghi('Chờ 20 giây mà app không trả lời, phải dùng cách dự phòng', false); } window.opener.postMessage({ loai: 'qv2-san-sang', phien }, '*'); }; chao(); goi = setInterval(chao, 500); }   // tin này không chứa dữ liệu nên chưa cần biết nguồn của app
