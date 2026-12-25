/* Trang “Nhận tệp” mở trên máy tính. Phần đã nhận được giữ trong trang này, nên đứt kết nối thì nối lại là nhận tiếp. */
import { CHU, dien } from './chu.js';
import * as N from './noi-may.js';
import { quetQR, veQR, tatQr } from './quet-qr.js';
import { goiZip, nang } from './pdf.js';
const T = CHU.nhanMay, L = CHU.guiMay.loi, o = document.getElementById('nhan'), kho = new Map(), sach = s => s.replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'), nut = (v, chu, lop = 'chinh to') => '<button class="nut ' + lop + '" data-v="' + v + '">' + chu + '</button>';
let pc = null, phien = null, tat = null, luot = 0, dong = 0, url = [], traLoi = null, sang = null;
const buoc = (ten, nd) => { o.dataset.buoc = ten; o.innerHTML = '<h1>' + T.tieuDe + '</h1>' + nd; }, cau = e => L[e.message] || L.chung, phan = () => { const d = [...kho.values()], t = d.reduce((s, x) => s + x.dai, 0); return t ? Math.floor(d.reduce((s, x) => s + (x.tep ? x.dai : x.co), 0) / t * 100) : 0; };
const don = () => { luot++; clearInterval(dong); if (tat) tat(); tat = null; if (pc) pc.close(); pc = null; phien = null; if (traLoi) traLoi(false); traLoi = null; if (sang) sang(); sang = null; };
const veDau = () => buoc('dau', '<p>' + T.moTa + '</p>' + nut('bat', T.batDau) + '<p class="mo-nhat">' + T.canMayAnh + '</p>');
function hong(e) { const k = phan(), con = k > 0 && k < 100; don(); if (con && ['dut', 'khongThay'].includes(e.message)) return batDau(L.dut + ' ' + dien(T.giuPhan, { n: k })); buoc('hong', '<h2>' + T.chuaNhan + '</h2><p role="alert">' + cau(e) + '</p>' + (con ? '<p>' + dien(T.giuPhan, { n: k }) + '</p>' : '') + nut('bat', T.lamLai) + '<p class="mo-nhat">' + T.cachKhac + '</p>'); }
async function batDau(nhac = '') {
  don(); const l = luot, con = () => l === luot; if (!N.hoTro()) return hong(new Error('khongHoTro')); sang = N.giuSang();
  buoc('noi', (nhac ? '<p class="ghi-chu vang">' + nhac + '</p>' : '') + '<div class="hai-cot"><section><h2>' + T.b1 + '</h2><p>' + T.b1MoTa + '</p><div class="qr"><canvas role="img" aria-label="' + T.moTaQr + '"></canvas></div><p class="con-lai"></p></section><section><h2>' + T.b2 + '</h2><p>' + T.b2MoTa + '</p><div class="khung-qr"><video class="guong" playsinline muted aria-label="' + T.khungNgam + '"></video></div><p class="bao-qr" role="status"></p></section></div>');
  const b = o.querySelector('.bao-qr'), cv = o.querySelector('canvas');
  try {
    // mở máy ảnh trước: vừa để đọc mã trả lời, vừa để trình duyệt cho dùng địa chỉ Wi-Fi thật
    const t = await quetQR(o.querySelector('video'), { truoc: true, thu: async chu => {
      if (!con() || !phien) return true; const p = phien; let sdp; try { sdp = await N.docTraLoi(chu, p); } catch (e) { if (e.message === 'maHet') { hong(e); return true; } b.textContent = cau(e); return false; }
      clearInterval(dong); if (tat) tat(); tat = null;
      try {
        buoc('ma', '<h2>' + T.dangNoi + '</h2>'); await pc.setRemoteDescription({ type: 'answer', sdp }); const ma = await N.maSo(pc.localDescription.sdp, sdp, p.biMat); await N.moKenh(kenh); if (!con()) return true; tatQr();
        buoc('ma', '<h2>' + CHU.guiMay.soMa + '</h2><p class="ma-so">' + ma + '</p><p>' + T.soMaMoTa + '</p><div class="hai-nut">' + nut('khac', T.khac, 'phu to') + nut('giong', T.giong) + '</div>'); let dong2 = false; const bam = new Promise(ok => { traLoi = v => { dong2 = v; ok(v); }; });
        const ds = await N.nhanTep(kenh, kho, { choPhep: async d => { const v = await bam; if (v && con()) veNhan(d); return v; }, tien: (x, k) => { if (con()) veTien(x, k); }, xong: x => { if (con()) veTien(x, 1, true); } }); if (con()) veXong(ds); return dong2;
      } catch (e) { if (con()) hong(e); return true; }
    } }); if (!con()) return t(); tat = t;
    phien = N.phienMoi(); pc = new RTCPeerConnection({ iceServers: [] }); N.canhDut(pc); const kenh = pc.createDataChannel('f', { ordered: true }); await pc.setLocalDescription(await pc.createOffer()); await N.gomXong(pc); if (!con()) return;
    await veQR(cv, N.qrMay(pc.localDescription.sdp, phien)); if (!con()) return; o.dataset.san = '1'; const c = o.querySelector('.con-lai'), dem = () => { const s = Math.max(0, Math.round((phien.het - Date.now()) / 1000)); c.textContent = dien(T.conLai, { t: Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') }); if (!s) hong(new Error('maHet')); }; dem(); dong = setInterval(dem, 1000);
  } catch (e) { if (con()) hong(e); }
}
let ds0 = [];
function veNhan(ds) { ds0 = ds; buoc('nhan', '<h2>' + dien(T.dangNhan, { n: ds.length }) + '</h2><div class="the ke">' + ds.map(t => '<div class="tep-gui"><div><strong>' + sach(t.ten) + '</strong><span>' + (t.tep ? CHU.guiMay.daNhan : nang(t.dai)) + '</span></div><div class="thanh-tien"><i></i></div></div>').join('') + '</div><p class="mo-nhat">' + T.dungDong + '</p>'); ds.forEach(t => veTien(t, t.tep ? 1 : t.co / t.dai, !!t.tep)); }
function veTien(t, k, du) { const d = o.querySelectorAll('.tep-gui')[ds0.indexOf(t)]; if (!d) return; d.querySelector('i').style.transform = 'scaleX(' + k + ')'; const s = d.querySelector('span'), v = du ? CHU.guiMay.daNhan : Math.floor(k * 100) + '%'; if (s.textContent !== v) s.textContent = v; d.classList.toggle('du', !!du); }
const tai = f => { const a = document.createElement('a'), u = URL.createObjectURL(f); url.push(u); a.href = u; a.download = f.name; document.body.append(a); a.click(); a.remove(); };
let xongDs = [];
function veXong(ds) {
  xongDs = ds; kho.clear(); const c = pc; pc = null; setTimeout(() => c && c.close(), 1500); clearInterval(dong); if (sang) sang(); sang = null;
  buoc('xong', '<h2>' + dien(T.daNhanDu, { n: ds.length }) + '</h2><p>' + T.daKiem + '</p><div class="the ke">' + ds.map((f, i) => '<div class="tep-gui"><div><strong>' + sach(f.name) + '</strong><button class="nut-chu" data-v="luu" data-i="' + i + '">' + T.luu + '</button></div></div>').join('') + '</div>' + (ds.length > 1 ? nut('tatCa', T.luuTatCa) : '') + nut('nua', T.nhanNua, 'phu to')); if (ds.length === 1) tai(ds[0]);
}
o.addEventListener('click', async e => { const b = e.target.closest('[data-v]'); if (!b) return; const v = b.dataset.v; if (v === 'bat') batDau(); else if (v === 'nua') { url.forEach(u => URL.revokeObjectURL(u)); url = []; xongDs = []; batDau(); } else if (v === 'giong') { b.disabled = true; b.textContent = T.choDienThoai; if (traLoi) traLoi(true); } else if (v === 'khac') { if (traLoi) traLoi(false); traLoi = null; setTimeout(() => hong(new Error('khacMa')), 200); } else if (v === 'luu') tai(xongDs[+b.dataset.i]); else if (v === 'tatCa') tai(new File(goiZip(await Promise.all(xongDs.map(async f => [f.name, new Uint8Array(await f.arrayBuffer())]))), T.tenGoi + '.zip', { type: 'application/zip' })); });
addEventListener('pagehide', don); addEventListener('beforeunload', e => { const k = phan(); if (k > 0 && k < 100) e.preventDefault(); });
document.title = T.tieuDe + ' · ' + CHU.chung.tenTrang; veDau(); document.body.dataset.san = '1';
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
