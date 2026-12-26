/* Màn chụp: ngắm, nhắc ánh sáng, tự chụp, hiệu ứng. Địa chỉ: #/chup/<kiểu 0..3>[/moi | /thay/<mã trang>] */
import { CHU, dien } from '../chu.js';
import { hinh } from '../hinh.js';
import { bao, baoLoi, thayCho, hoi } from '../khung.js';
import { S, themAnh, theoDoi, urlThu, chon, trangMo, cho, luuCaiDat } from '../du-lieu.js';
import { goi } from '../may.js';
import { boNgam } from '../tu-chup.js';
const T = CHU.chup, KIEU = [T.lienTiep, T.motTrang, T.the, T.hoaDon], LOAI = ['cong-van', 'cong-van', 'the', 'hoa-don'], VONG = 251.4, DAI = 480;
const giam = () => matchMedia('(prefers-reduced-motion:reduce)').matches, nghi = ms => new Promise(r => setTimeout(r, ms));
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
let denBat = false;                                                  // Safari đọc lại trạng thái đèn sai nên tự nhớ

export function ve(o, [k, viec, ma, net]) {
  let kieu = KIEU[k] ? +k : 0, song = true, luong = null, hen = 0, ban = false, moi = true, m0 = null, dich = null, nay = null, dangQuet = false;
  const thay = viec === 'thay' && S.hs ? S.hs.trang.findIndex(t => t.id === ma) : -1, bo = boNgam(); if (viec === 'moi') chon(null); if (thay >= 0) kieu = 1;
  const so = () => S.hs ? S.hs.trang.length : 0;
  o.innerHTML = '<header class="dau"><a class="nut-hinh" data-lui href="#/trang-chu" aria-label="' + T.dong + '">' + hinh('dong', 24, 2) + '</a><h1 tabindex="-1">' + (thay >= 0 ? dien(T.thayTrang, { n: thay + 1 }) : T.tieuDe) + '</h1><button class="nut-hinh nut-den" hidden aria-pressed="false" aria-label="' + T.den + '">' + hinh('den', 22, 1.9) + '</button></header>' +
    '<div class="ngam"><video class="hinh-may" playsinline muted autoplay disablepictureinpicture></video><svg class="vien-giay" aria-hidden="true" preserveAspectRatio="xMidYMid slice" hidden><path class="mo" fill-rule="evenodd"/><path class="khung"/><path class="goc"/></svg><p class="nhac-tren" aria-live="polite" hidden></p><p class="nhac-duoi" hidden></p><i class="chop"></i><i class="loe" hidden></i><div class="dang-quet" hidden></div><div class="xin" hidden></div></div>' +
    '<div class="kieu" role="group" aria-label="' + T.kieu + '"' + (thay >= 0 ? ' hidden' : '') + '>' + KIEU.map((t, i) => '<button data-k="' + i + '">' + t + '</button>').join('') + '</div>' +
    '<div class="hang-chup"><a class="chong" href="#/sap-xep"><i></i><img alt=""><b></b></a><button class="nut-chup" aria-label="' + T.chupTrang + '"><svg aria-hidden="true" width="88" height="88" viewBox="0 0 88 88"><circle cx="44" cy="44" r="40" class="v0"/><circle cx="44" cy="44" r="40" class="v1" transform="rotate(-90 44 44)"/><circle cx="44" cy="44" r="32" class="v2"/></svg></button><a class="nut-xong" href="#/sap-xep">' + CHU.chung.xong + '</a></div>';
  const $ = s => o.querySelector(s), v = $('video'), svg = $('.vien-giay'), tren = $('.nhac-tren'), duoi = $('.nhac-duoi'), vong1 = $('.v1'), chong = $('.chong'), quet = $('.dang-quet'), xin = $('.xin'), den = $('.nut-den');
  const [cNho, xNho] = cv(1, 1), [cCat, xCat] = cv(256, 256);

  /* ---------- chữ, số ---------- */
  const nhac = (e, chu) => { e.hidden = !chu; if (chu && e.textContent !== chu) e.textContent = chu; };
  const veVong = p => { vong1.style.strokeDasharray = VONG * p + ' ' + VONG; vong1.style.opacity = p ? 1 : 0; };
  let anhCuoi = '';
  async function veSo() {
    const n = so(), b = chong.querySelector('b'); if (b.textContent !== String(n)) { if (b.textContent && n && !giam()) b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.45)' }, { transform: 'scale(1)' }], 260); b.textContent = n; } chong.classList.toggle('khong', !n); chong.setAttribute('aria-label', dien(T.xemTrang, { n })); $('.nut-xong').setAttribute('href', n ? '#/sap-xep' : '#/trang-chu');
    const t = n && S.hs.trang[n - 1]; if (!t || t.phan.some(p => p.cho)) return; const u = await urlThu(t.id), i = chong.querySelector('img');
    if (u && song && u !== anhCuoi) { anhCuoi = u; i.src = u; i.classList.remove('vet-nho'); if (!giam()) { void i.offsetWidth; i.classList.add('vet-nho'); } }
  }
  const choSau = () => kieu === 2 && S.hs && so() && S.hs.trang[so() - 1].kieu === 'the' && S.hs.trang[so() - 1].phan.length === 1;
  const veKieu = () => o.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.k === kieu));

  /* ---------- máy ảnh ---------- */
  function hienXin(cau, thuLai) {
    tat(); nhac(tren, ''); nhac(duoi, ''); svg.setAttribute('hidden', ''); xin.hidden = false;
    xin.innerHTML = '<p>' + cau + '</p>' + (thuLai ? '<button class="nut chinh to" data-mo>' + T.moMay + '</button>' : '') + '<label class="nut phu to">' + T.ungDung + '<input type="file" accept="image/*" capture="environment"></label>';
  }
  async function bat() {
    const md = navigator.mediaDevices; if (!md || !md.getUserMedia) return hienXin(T.khongMo, true);
    xin.hidden = true; nhac(tren, T.dangMo); let l;
    try {
      l = await md.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 4032 }, height: { ideal: 3024 }, aspectRatio: { ideal: 4 / 3 } } });
      if (!song || document.hidden) { l.getTracks().forEach(t => t.stop()); return; }
      luong = l; v.srcObject = l; await Promise.race([v.play().then(() => v.videoWidth ? 0 : new Promise(r => { v.onloadeddata = r; })), nghi(7000).then(() => { throw new Error('cham'); })]);
    } catch (e) { if (l) l.getTracks().forEach(t => t.stop()); if (song && !document.hidden) hienXin(e.name === 'NotAllowedError' ? T.chuaPhep : T.khongMo, true); return; }
    if (!song) return tat(); try { localStorage.setItem('qv2-may-anh', '1'); } catch (e) { /* duyệt riêng tư */ }
    const tr = l.getVideoTracks()[0], kn = tr.getCapabilities ? tr.getCapabilities() : {}, cd = tr.getSettings ? tr.getSettings() : {}; tr.onended = () => { if (luong === l) hienXin(T.khongMo, true); };
    den.hidden = !kn.torch; denBat = false; den.setAttribute('aria-pressed', 'false'); o.dataset.may = v.videoWidth + 'x' + v.videoHeight + '@' + Math.round(cd.frameRate || 0);
    moi = true; bo.datLai(); clearTimeout(hen); vongDo(); veKhung(); hoiNet();
  }
  /** Máy ảnh trong trang không đạt 200 điểm ảnh/inch dù giấy đầy khung: hỏi một lần cho kiểu nhiều trang rồi nhớ, không báo ở từng trang */
  async function hoiNet() {
    const net = Math.round(Math.min(v.videoWidth, v.videoHeight) * 0.92 / 8.27 / 5) * 5; o.dataset.netMay = net; let da = true; try { da = !!localStorage.getItem('qv2-net-hoi'); } catch (e) { /* duyệt riêng tư */ } if (kieu || thay >= 0 || net >= 200 || da) return;
    ban = true; const r = await hoi(T.netHoi, { nut: T.netUngDung, huy: false, than: '<p class="mo-nhat">' + dien(T.netMo, { n: net }) + '</p><button class="nut phu to" value="nhanh">' + T.netNhanh + '</button>' }); ban = false; if (r !== true && r !== 'nhanh') return; try { localStorage.setItem('qv2-net-hoi', '1'); } catch (e) { /* duyệt riêng tư */ }
    if (r === true) { luuCaiDat({ netCao: true }); if (song) hienXin(T.ungDung + '.', false); }
  }
  function tat() { clearTimeout(hen); if (luong) { const l = luong; luong = null; l.getTracks().forEach(t => t.stop()); } v.srcObject = null; dich = nay = m0 = null; veVong(0); }

  /* ---------- vòng dò ---------- */
  function khungNho() {
    const t = DAI / Math.max(v.videoWidth, v.videoHeight), w = Math.round(v.videoWidth * t), h = Math.round(v.videoHeight * t); if (cNho.width !== w || cNho.height !== h) { cNho.width = w; cNho.height = h; }
    xNho.drawImage(v, 0, 0, w, h); return { px: xNho.getImageData(0, 0, w, h).data, w, h };
  }
  /** Mảnh 256 × 256 cỡ thật ở giữa tờ giấy, lần lượt ba độ cao, để đo độ nét */
  let luotCat = 0;
  function manhNet() {
    const q = m0 && m0.tin ? m0.goc : [[.2, .2], [.8, .2], [.8, .8], [.2, .8]], t = [.28, .42, .56][luotCat++ % 3], x = i => (q[0][i] + q[1][i]) / 2 * (1 - t) + (q[2][i] + q[3][i]) / 2 * t;
    xCat.drawImage(v, Math.max(0, x(0) * v.videoWidth - 128), Math.max(0, x(1) * v.videoHeight - 128), 256, 256, 0, 0, 256, 256); return { px: xCat.getImageData(0, 0, 256, 256).data, w: 256, h: 256 };
  }
  const rongGiay = q => { const d = (a, b) => Math.hypot((a[0] - b[0]) * v.videoWidth, (a[1] - b[1]) * v.videoHeight); return Math.min((d(q[0], q[1]) + d(q[3], q[2])) / 2, (d(q[0], q[3]) + d(q[1], q[2])) / 2); };
  async function vongDo() {
    if (!song || !luong) return; const t0 = performance.now();
    try {
      if (!ban && !dangQuet && v.videoWidth) {
        const n = khungNho(), c = manhNet(), m = await goi('ngam', { px: n.px, w: n.w, h: n.h, cat: c, moi }, [n.px.buffer, c.px.buffer]); moi = false; if (!song || !luong || ban) { hen = setTimeout(vongDo, 30); return; }
        const ngan = Math.min(v.videoWidth, v.videoHeight), can = Math.min(1654, ngan * 0.6); m0 = m; m.ti = n.h / n.w; m.nho = (kieu === 0 || kieu === 1) && m.tin && rongGiay(m.goc) < can;
        const r = bo.xet(m, performance.now()), tu = S.chep.tuChup;
        dich = r.vien ? m.goc : null; svg.classList.toggle('chua-chac', r.vien === 'mo'); svg.classList.toggle('xong-roi', r.cau === 'daChup');
        nhac(tren, r.cau === 'tot' ? (choSau() ? T.matSau : tu ? T.daThay : T.bamTay) : r.cau === 'mep' && kieu === 2 ? (choSau() ? T.matSau : T.matTruoc) : T[r.cau]); nhac(duoi, r.phu ? (r.phu === 'duoi' ? T.bongDuoi : T.bongTren) : ''); den.classList.toggle('goi-y', r.cau === 'toi' && !denBat);
        veVong(tu ? r.tien : 0); o.dataset.nhip = (+(o.dataset.nhip || 0)) + 1; if (tu && r.chup) await chup();
      }
    } catch (e) { /* khung hình lỗi thì bỏ, thử khung sau */ }
    if (song && luong) hen = setTimeout(vongDo, Math.max(4, 45 - (performance.now() - t0)));
  }
  /* Viền bám giấy, làm mượt giữa hai lần dò */
  const d = q => q.map(p => p.map(x => x.toFixed(1)).join(' ')).join('L');
  function veKhung() {
    if (!song || !luong) return; requestAnimationFrame(veKhung); const W = v.videoWidth, H = v.videoHeight; if (!dich || !W) { if (nay) { nay = null; svg.setAttribute('hidden', ''); } return; }
    if (!nay) { nay = dich.map(p => p.slice()); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.style.setProperty('--n', W / 1500); svg.removeAttribute('hidden'); }
    else { let xa = 0; nay.forEach((p, i) => { for (const e of [0, 1]) { const l = dich[i][e] - p[e]; xa = Math.max(xa, Math.abs(l)); p[e] += l * (giam() ? 1 : 0.35); } }); if (xa < 0.0004) return; }
    const Q = nay.map(p => [p[0] * W, p[1] * H]), dai = W * 0.08, g = (p, n) => { const l = Math.hypot(n[0] - p[0], n[1] - p[1]) || 1; return [p[0] + (n[0] - p[0]) * dai / l, p[1] + (n[1] - p[1]) * dai / l]; };
    const [a, b, c] = svg.children; a.setAttribute('d', 'M' + -W + ' ' + -H + 'H' + 2 * W + 'V' + 2 * H + 'H' + -W + 'ZM' + d(Q) + 'Z'); b.setAttribute('d', 'M' + d(Q) + 'Z'); c.setAttribute('d', Q.map((p, i) => 'M' + d([g(p, Q[(i + 3) % 4]), p, g(p, Q[(i + 1) % 4])])).join(''));
  }

  /* ---------- chụp ---------- */
  function netKhung() {                                              // độ nét tương đối giữa các khung hình liên tiếp
    const c = manhNet(); luotCat += 2; let s = 0; for (let y = 1; y < 255; y += 2) for (let x = 1; x < 255; x += 2) { const i = (y * 256 + x) * 4 + 1; s += Math.abs(4 * c.px[i] - c.px[i - 4] - c.px[i + 4] - c.px[i - 1024] - c.px[i + 1024]); } return s;
  }
  const khungKe = () => new Promise(r => { const h = setTimeout(r, 60); if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(() => { clearTimeout(h); r(); }); });
  async function layAnh() {                                          // ba khung liên tiếp, giữ khung nét nhất; chỉ một canvas cỡ đầy đủ
    const [c, x] = [document.createElement('canvas')].map(c => { c.width = v.videoWidth; c.height = v.videoHeight; return [c, c.getContext('2d')]; })[0]; let tot = -1;
    for (let i = 0; i < 3; i++) { const n = netKhung(); if (n > tot * 1.03) { tot = n; x.drawImage(v, 0, 0); } if (i < 2) await khungKe(); }
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.92)); c.width = c.height = 0; if (!b) throw new Error('kho'); return b;
  }
  async function chup() {
    if (ban || dangQuet || !v.videoWidth) return; ban = true; const t0 = performance.now(), k = kieu, m = m0, nho = khungNho(); veVong(0); bo.daChup(m);
    try {
      const loe = $('.loe'); loe.hidden = false; setTimeout(() => { loe.hidden = true; }, 150); if (!giam()) $('.chop').animate([{ opacity: .35 }, { opacity: 0 }], 150);
      const mot = k === 1, hq = mot ? hieuUngPhang(nho, m) : bay(nho, m), b = await layAnh(), a = themAnh(b, { loai: LOAI[k], tuMay: true, thay: thay >= 0 ? ma : null, xem: mot });
      a.xong.catch(() => {}); await a.luu; veSo(); o.dataset.chup = Math.round(performance.now() - t0);
      if (mot) { const kq = await a.xong; o.dataset.xuLy = Math.round(performance.now() - t0); await (await hq).quet(kq.xem); if (song) thayCho('chinh-sua/' + (S.hs.trang.findIndex(t => t.id === kq.id) + 1)); return; }
      a.xong.then(kq => { o.dataset.xuLy = Math.round(performance.now() - t0); if (song && kq && kq.trang && trangMo(kq.trang)) bao(T.nenXem); }, baoLoi);
      if (cho.n > 1) await a.xong.catch(() => {});                   // máy yếu: đang nợ hai ảnh thì chờ, không dồn bộ nhớ
    } catch (e) { baoLoi(e); dangQuet = false; quet.hidden = true; }
    ban = false;
  }
  /** Tờ giấy đã nắn nhanh từ khung ngắm, để hiệu ứng chạy ngay */
  async function toPhang(n, m, ow) {
    const q = m && m.goc && m.tb >= 0.6 ? m.goc : [[0, 0], [1, 0], [1, 1], [0, 1]], w = Math.hypot((q[1][0] - q[0][0]) * n.w, (q[1][1] - q[0][1]) * n.h), h = Math.hypot((q[3][0] - q[0][0]) * n.w, (q[3][1] - q[0][1]) * n.h), oh = Math.max(20, Math.min(ow * 3, Math.round(ow * h / w)));
    const kq = await goi('phangNhanh', { px: n.px, w: n.w, h: n.h, goc: q, ow, oh }, [n.px.buffer]), [c, x] = cv(ow, oh); x.putImageData(new ImageData(new Uint8ClampedArray(kq.buf), ow, oh), 0, 0); return c;
  }
  async function bay(n, m) {                                         // Liên tiếp, Thẻ, Hóa đơn: trang bay vào góc trái, chụp tiếp được ngay
    if (giam()) return; const i = await toPhang(n, m, 300); if (!song) return; const N = $('.ngam'), b = N.getBoundingClientRect(), c = chong.getBoundingClientRect(), w = Math.min(b.width * .74, b.height * .8 * i.width / i.height), h = w * i.height / i.width; i.className = 'bay'; N.append(i);
    Object.assign(i.style, { width: w + 'px', height: h + 'px', left: (b.width - w) / 2 + 'px', top: (b.height - h) / 2 + 'px' });
    const dx = c.left + c.width / 2 - b.left - b.width / 2, dy = c.top + c.height / 2 - b.top - b.height / 2, a = i.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + 48 / w + ')', opacity: .9 }], { duration: 350, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'forwards' }); a.onfinish = () => i.remove();
  }
  async function hieuUngPhang(n, m) {                                // Một trang: nhấc lên nằm phẳng, rồi vệt sáng kéo theo bản đã sạch
    dangQuet = true; const i = await toPhang(n, m, 560), t0 = performance.now(); quet.innerHTML = '<p aria-live="polite">' + T.dangNan + '</p><div class="to-quet"><img class="sach" alt=""><i><u></u></i></div>'; const to = quet.querySelector('.to-quet'); to.style.aspectRatio = i.width + '/' + i.height; to.prepend(i); quet.hidden = false;
    return { async quet(jpeg) {
      const u = URL.createObjectURL(new Blob([jpeg], { type: 'image/jpeg' })), a = to.querySelector('img'); a.src = u; await a.decode().catch(() => {});
      if (!giam()) { await nghi(Math.max(0, 320 - (performance.now() - t0))); to.classList.add('chay'); await nghi(870); } else { to.classList.add('chay'); await nghi(250); }
      setTimeout(() => URL.revokeObjectURL(u), 4000);
    } };
  }

  /* ---------- bấm ---------- */
  o.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.k) { kieu = +b.dataset.k; veKieu(); bo.datLai(); if (kieu === 2) bao(T.nhacThe); }
    else if (b === den) { try { await luong.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: !denBat }] }); denBat = !denBat; } catch (x) { den.hidden = true; } den.setAttribute('aria-pressed', denBat); }
    else if (b.matches('.nut-chup')) { if (luong) chup(); else { const i = xin.querySelector('input'); if (i && !xin.hidden) i.click(); else bat(); } } else if ('mo' in b.dataset) bat();
  });
  o.addEventListener('change', async e => {                          // ảnh từ ứng dụng Máy ảnh
    const f = e.target.files && e.target.files[0]; if (!f) return; e.target.value = ''; e.stopPropagation(); const r = themAnh(f, { loai: LOAI[kieu], thay: thay >= 0 ? ma : null });
    try { const kq = await r.xong; veSo(); if (!song) return; if (kieu === 1) thayCho('chinh-sua/' + (S.hs.trang.findIndex(t => t.id === kq.id) + 1)); else if (kq.trang && trangMo(kq.trang)) bao(T.nenXem); } catch (x) { baoLoi(x); }
  });
  const an = () => { if (document.hidden) tat(); else if (song && !luong && xin.hidden) bat(); }; document.addEventListener('visibilitychange', an);
  veKieu(); veSo(); veVong(0); const thoi = theoDoi(veSo); let da = false; try { da = !!localStorage.getItem('qv2-may-anh'); } catch (e) { /* duyệt riêng tư */ }
  setTimeout(() => { if (!song) return; if (S.chep.netCao || net) hienXin(T.ungDung + '.', false); else if (da) bat(); else hienXin(T.xinPhep, true); }, 60);      // để màn hình hiện xong đã
  if (kieu === 2) bao(T.nhacThe);
  return () => { song = false; tat(); thoi(); document.removeEventListener('visibilitychange', an); };
}
