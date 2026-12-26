/* Màn chỉnh một trang: bộ lọc, thanh trượt, chỉnh góc, xoay, tẩy vết. Chỉ lưu thông số; ảnh gốc giữ nguyên. */
import { CHU, dien } from '../chu.js';
import { hinh } from '../hinh.js';
import { nutLui, bao, hoi, baoLoi, xongNho, khoaNut } from '../khung.js';
import { S, trangDu, suaHoSo, veLai } from '../du-lieu.js';
import { docAnh } from '../kho.js';
import { goi } from '../may.js';
const T = CHU.chinhSua, LOC = [[T.giuMau, 'mau'], [T.xam, 'xam'], [T.denTrang, 'den'], [T.anhGoc, 'goc']], CAO = 1200;
export const can = ([n]) => S.hs && S.hs.trang[(parseInt(n, 10) || 1) - 1];
export function ve(o, [n]) {
  const so = (parseInt(n, 10) || 1) - 1, id = S.hs.trang[so].id, tim = () => S.hs && S.hs.trang.find(t => t.id === id), t0 = tim(); S.xem = so;
  let l = { loc: t0.loc, trang: t0.trang, dam: t0.dam }, goc = false, che = '', phan = 0, song = true, luotMo = 0, dang = false, them = false, url = '', nhe = false, hNet = 0;
  const keo = (k, chu, gt) => '<label class="keo"><span>' + chu + '</span><input type="range" min="0" max="100" value="' + gt + '" data-r="' + k + '"><output>' + gt + '</output></label>', cu = (v, h, chu) => '<button data-v="' + v + '">' + hinh(h, 24, 1.7) + chu + '</button>';
  o.innerHTML = '<header class="dau giua">' + nutLui() + '<h1 tabindex="-1">' + dien(T.trangTren, { n: so + 1, tong: S.hs.trang.length }) + '</h1><a class="nut-chu" href="#/sap-xep" data-xong>' + CHU.chung.xong + '</a></header>' +
    '<div class="xem"><canvas class="ve" role="img" aria-label="' + T.moTaAnh + '"></canvas><p class="cho-anh">' + T.dangMo + '</p><button class="so-goc" aria-pressed="false">' + T.soGoc + '</button></div>' +
    '<div class="bang"><div class="chinh-loc"><div class="bo-loc" role="group" aria-label="' + T.boLoc + '">' + LOC.map((x, i) => '<button data-l="' + x[1] + '"><span><canvas></canvas></span>' + x[0] + '</button>').join('') + '</div>' +
    '<div class="cac-keo">' + keo('trang', T.trangNen, l.trang) + keo('dam', T.damNet, l.dam) + '</div><label class="chon">' + T.tatCaTrang + '<input type="checkbox" data-tat checked></label>' +
    '<div class="cu" role="toolbar" aria-label="' + T.congCu + '">' + cu('goc', 'goc', T.chinhGoc) + cu('xoay', 'xoay', T.xoay) + cu('tay', 'tay', T.tay) + '<a href="#/chup/1/thay/' + id + '">' + hinh('mayAnh', 24, 1.7) + T.chupLai + '</a></div></div><div class="chinh-rieng" hidden></div></div>';
  const $ = s => o.querySelector(s), c = $('.ve'), x = c.getContext('2d'), nutGoc = $('.so-goc'), xem = $('.xem'), rieng = $('.chinh-rieng');

  /* ---------- xem trước ---------- */
  async function mo() {                                              // mở trang trong luồng nền rồi áp bộ lọc
    const luot = ++luotMo, t = tim(); if (!t) return;
    try { await goi('mo', { id, canh: CAO, trang: await trangDu(t) }); if (luot !== luotMo || !song) return; await ve1(); $('.cho-anh').hidden = true; o.dataset.xong = luot; const b = await goi('bonLoc', { id }); if (b.anh && song) o.querySelectorAll('.bo-loc canvas').forEach((k, i) => { k.width = b.w; k.height = b.h; k.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(b.anh[i]), b.w, b.h), 0, 0); }); }
    catch (e) { baoLoi(e); }
  }
  async function ve1() {                                             // chỉ giữ yêu cầu mới nhất: kéo nhanh không bị dồn việc
    veNut(); if (dang) { them = true; return; } dang = true;
    do { them = false; const kq = await goi('loc', Object.assign({ id }, l, goc ? { loc: 'goc' } : {}, { nhe })); if (!song) return; if (kq.buf) { if (c.width !== kq.w || c.height !== kq.h) { c.width = kq.w; c.height = kq.h; c.style.aspectRatio = kq.w + '/' + kq.h; } x.putImageData(new ImageData(new Uint8ClampedArray(kq.buf), kq.w, kq.h), 0, 0); o.dataset.locMs = kq.ms; } } while (them); dang = false; o.dataset.ve = (+(o.dataset.ve || 0)) + 1;
  }
  const veNut = () => { nutGoc.textContent = goc ? T.xemDaXuLy : T.soGoc; nutGoc.setAttribute('aria-pressed', goc); o.querySelectorAll('[data-l]').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === l.loc)); o.querySelectorAll('[data-r]').forEach(i => { i.disabled = l.loc === 'goc'; }); };
  /** Lưu thông số; bật "tất cả các trang" thì áp cho cả hồ sơ (Thẻ và Hóa đơn giữ bộ lọc riêng khi hồ sơ lẫn nhiều loại) */
  async function luuLoc() {
    const tat = $('[data-tat]').checked, doi = []; await suaHoSo(h => { const k = h.trang.find(t => t.id === id); if (!k) return false; h.trang.forEach(t => { if ((t === k || tat && t.kieu === k.kieu) && (t.loc !== l.loc || t.trang !== l.trang || t.dam !== l.dam)) { Object.assign(t, l); doi.push(t.id); } }); }).catch(baoLoi); veLai(doi);
  }
  const luuTrang = async f => { try { await suaHoSo(h => { const t = h.trang.find(y => y.id === id); if (!t) return false; f(t); }); await mo(); veLai([id]); } catch (e) { baoLoi(e); } };

  /* ---------- chỉnh góc ---------- */
  let q = null, anh = null;
  async function moGoc() {
    const t = tim(), p = t.phan[phan] || t.phan[phan = 0]; che = 'goc'; o.classList.add('dang-goc'); q = p.goc.map(v => v.slice());
    rieng.innerHTML = '<p>' + ((p.canhBao || []).includes('mep') ? T.chuaChac : T.keoGoc) + '</p>' + (t.phan.length > 1 ? '<div class="doan hai-mat">' + t.phan.map((_, i) => '<button data-phan="' + i + '" aria-pressed="' + (i === phan) + '">' + dien(T.matThe, { n: i + 1 }) + '</button>').join('') + '</div>' : '') + '<div class="doi"><button class="nut phu" data-v="ca">' + T.caAnh + '</button><button class="nut phu" data-v="do">' + T.doLai + '</button></div><button class="nut chinh to" data-v="ap">' + CHU.chung.xong + '</button>'; vao();
    if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(new Blob([await docAnh(p.anh)], { type: 'image/jpeg' }));
    const k = document.createElement('div'); k.className = 'cat'; k.innerHTML = '<img alt="" draggable="false"><svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true"><path/></svg>' + q.map((_, i) => '<button class="tay-goc" data-g="' + i + '" aria-label="' + dien(T.tenGoc, { n: i + 1 }) + '"></button>').join('') + '<canvas class="kinh" width="396" height="396" hidden></canvas>';
    const cu = xem.querySelector('.cat'); if (cu) cu.remove(); anh = k.querySelector('img'); anh.src = url; await anh.decode().catch(() => {}); if (che !== 'goc' || !song) return; xem.append(k); coCat(); veGoc();
  }
  function coCat() { const k = xem.querySelector('.cat'); if (!k || !anh.naturalWidth) return; const s = getComputedStyle(xem), W = xem.clientWidth - parseFloat(s.paddingLeft) * 2, H = xem.clientHeight - 24, t = Math.min(W / anh.naturalWidth, H / anh.naturalHeight); k.style.width = anh.naturalWidth * t + 'px'; k.style.height = anh.naturalHeight * t + 'px'; }
  function veGoc() { const k = xem.querySelector('.cat'); k.querySelector('path').setAttribute('d', 'M' + q.map(p => p.join(' ')).join('L') + 'Z'); k.querySelectorAll('.tay-goc').forEach((b, i) => { b.style.left = q[i][0] * 100 + '%'; b.style.top = q[i][1] * 100 + '%'; }); }
  function kinh(g) {                                                 // kính lúp phóng 3 lần, đặt lệch lên trên ngón tay
    const e = xem.querySelector('.kinh'), k = e.parentElement.getBoundingClientRect(), y = e.getContext('2d'), tl = anh.naturalWidth / k.width, r = 132 / 3 * tl, X = q[g][0] * anh.naturalWidth, Y = q[g][1] * anh.naturalHeight, px = q[g][0] * k.width, py = q[g][1] * k.height; e.hidden = false;
    e.style.left = Math.min(k.width - 66, Math.max(66, px)) + 'px'; e.style.top = (py + k.top - xem.getBoundingClientRect().top > 154 ? py - 150 : py + 60) + 'px';
    y.fillStyle = '#222'; y.fillRect(0, 0, 396, 396); y.drawImage(anh, X - r / 2, Y - r / 2, r, r, 0, 0, 396, 396); const s = v => [(v[0] * anh.naturalWidth - X) * 396 / r + 198, (v[1] * anh.naturalHeight - Y) * 396 / r + 198];
    y.strokeStyle = '#8DB4FF'; y.lineWidth = 4; y.beginPath(); y.moveTo(...s(q[(g + 3) % 4])); y.lineTo(198, 198); y.lineTo(...s(q[(g + 1) % 4])); y.stroke();
  }
  xem.addEventListener('pointerdown', e => {
    const b = e.target.closest('.tay-goc'); if (b && e.isPrimary) {
      e.preventDefault(); const g = +b.dataset.g, r = b.parentElement.getBoundingClientRect(), dx = e.clientX - r.left - q[g][0] * r.width, dy = e.clientY - r.top - q[g][1] * r.height; b.setPointerCapture(e.pointerId); kinh(g);
      const di = v => { q[g] = [Math.min(1, Math.max(0, (v.clientX - dx - r.left) / r.width)), Math.min(1, Math.max(0, (v.clientY - dy - r.top) / r.height))]; veGoc(); kinh(g); };
      const het = () => { b.removeEventListener('pointermove', di); b.removeEventListener('pointerup', het); b.removeEventListener('pointercancel', het); const k = xem.querySelector('.kinh'); if (k) k.hidden = true; }; b.addEventListener('pointermove', di); b.addEventListener('pointerup', het); b.addEventListener('pointercancel', het);
    } else if (che === 'tay' && e.target.closest('.ve') && e.isPrimary) veTay(e);
  });
  xem.addEventListener('keydown', e => { const b = e.target.closest('.tay-goc'), v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!b || !v) return; e.preventDefault(); const g = +b.dataset.g; q[g] = q[g].map((a, i) => Math.min(1, Math.max(0, a + v[i] * 0.004))); veGoc(); });
  const loi = k => k.every((a, i) => { const b = k[(i + 1) % 4], d = k[(i + 2) % 4]; return (b[0] - a[0]) * (d[1] - b[1]) - (b[1] - a[1]) * (d[0] - b[0]) > 0.002; });

  /* ---------- tẩy vết ---------- */
  let co = 22;
  function moTay() {
    che = 'tay'; o.classList.add('dang-tay'); goc = false; ve1();
    rieng.innerHTML = '<p>' + T.toVet + '</p><label class="keo"><span>' + T.coNet + '</span><input type="range" min="8" max="60" value="' + co + '" data-co><output>' + co + '</output></label><div class="doi"><button class="nut phu" data-v="bo-net">' + T.boNet + '</button><button class="nut chinh" data-v="xong-tay">' + CHU.chung.xong + '</button></div>'; vao();
  }
  function veTay(e) {
    e.preventDefault(); const r = c.getBoundingClientRect(), tl = c.width / r.width, diem = [], R = co / 2; c.setPointerCapture(e.pointerId); x.strokeStyle = 'rgba(217,138,0,.55)'; x.lineWidth = co * tl; x.lineCap = x.lineJoin = 'round';
    const di = v => { const X = (v.clientX - r.left) / r.width, Y = (v.clientY - r.top) / r.height, n = diem.length; if (n && Math.hypot(X - diem[n - 2], Y - diem[n - 1]) < 0.003) return; x.beginPath(); x.moveTo((n ? diem[n - 2] : X) * c.width, (n ? diem[n - 1] : Y) * c.height); x.lineTo(X * c.width + 0.01, Y * c.height); x.stroke(); diem.push(X, Y); }; di(e);
    const het = async v => {
      c.removeEventListener('pointermove', di); c.removeEventListener('pointerup', het); c.removeEventListener('pointercancel', het); if (v.type === 'pointercancel') return ve1();
      try { const kq = await goi('veGoc', { id, d: diem, r: R / r.width }); if (kq.cu) return; const { mau } = await goi('kiemTay', Object.assign({ id }, kq)); if (mau > 0.01 && !await hoi(T.deMuc, { nut: T.vanTay })) return ve1(); await luuTrang(t => { (t.phan[kq.phan].tay = t.phan[kq.phan].tay || []).push(Object.assign(kq.net, { luc: Date.now() })); }); } catch (y) { baoLoi(y); ve1(); }
    };
    c.addEventListener('pointermove', di); c.addEventListener('pointerup', het); c.addEventListener('pointercancel', het);
  }
  function vao() { $('.chinh-loc').hidden = true; rieng.hidden = false; nutGoc.hidden = true; }
  function ra() { che = ''; o.classList.remove('dang-goc', 'dang-tay'); const k = xem.querySelector('.cat'); if (k) k.remove(); $('.chinh-loc').hidden = false; rieng.hidden = true; nutGoc.hidden = false; }

  /* ---------- bấm ---------- */
  o.addEventListener('click', async e => {
    if (e.target.closest('a[data-xong]') && che) { e.preventDefault(); if (che === 'goc') return viec('ap'); return ra(); }
    const b = e.target.closest('button'); if (!b) return; if (b === nutGoc) { goc = !goc; return ve1(); }
    if (b.dataset.l) { l.loc = b.dataset.l; goc = false; if (l.loc === 'den') bao(T.nhacDenTrang); ve1(); return luuLoc(); }
    if (b.dataset.phan) { phan = +b.dataset.phan; return moGoc(); } if (b.dataset.v) viec(b.dataset.v, b);
  });
  async function viec(v, nut) { const mo = v === 'xoay' ? () => {} : khoaNut(nut); try { await lam(v, nut); } finally { mo(); } }                     // xoay liền tay thì lần bấm nào cũng tính
  async function lam(v, nut) {
    if (v === 'goc') moGoc(); else if (v === 'tay') moTay(); else if (v === 'xoay') { await luuTrang(t => { t.phan.forEach(p => { p.xoay = ((p.xoay || 0) + 1) % 4; }); }); xongNho(nut); }
    else if (v === 'ca') { q = [[0, 0], [1, 0], [1, 1], [0, 1]]; veGoc(); }
    else if (v === 'do') { const t = tim(), kq = await goi('doLai', { buf: await docAnh(t.phan[phan].anh) }); if (che !== 'goc') return; if (kq.tin) { q = kq.goc; veGoc(); } else bao(T.doKhongRa); }
    else if (v === 'ap') { if (!loi(q)) return bao(T.gocCheo); const g = q, k = phan; ra(); if (JSON.stringify(g) !== JSON.stringify(tim().phan[k].goc) || (tim().phan[k].canhBao || []).some(y => y === 'mep' || y === 'goc')) await luuTrang(t => { const p = t.phan[k]; p.goc = g; p.canhBao = (p.canhBao || []).filter(y => y !== 'mep' && y !== 'goc'); }); xongNho(o.querySelector('[data-v=goc]')); }
    else if (v === 'bo-net') { const t = tim(); if (!t.phan.some(p => (p.tay || []).length)) return; await luuTrang(k => { const p = k.phan.reduce((a, y) => ((y.tay || []).slice(-1)[0] || { luc: 0 }).luc > ((a.tay || []).slice(-1)[0] || { luc: 0 }).luc ? y : a); p.tay.pop(); }); xongNho(nut); }
    else if (v === 'xong-tay') { ra(); xongNho(o.querySelector('[data-v=tay]')); }
  }
  o.addEventListener('input', e => { const i = e.target; if (i.dataset.r) { i.nextElementSibling.textContent = i.value; l[i.dataset.r] = +i.value; goc = false; nhe = true; clearTimeout(hNet); hNet = setTimeout(() => { nhe = false; ve1(); }, 160); ve1(); } else if ('co' in i.dataset) { co = +i.value; i.nextElementSibling.textContent = co; } });
  o.addEventListener('change', e => { if (e.target.dataset.r) luuLoc(); else if ('tat' in e.target.dataset && e.target.checked) luuLoc(); });
  const r = new ResizeObserver(() => { if (che === 'goc') coCat(); }); r.observe(xem); veNut();
  mo().then(() => { if (song && t0.phan.some(p => (p.canhBao || []).includes('mep'))) bao(T.chuaChac); });
  return () => { song = false; clearTimeout(hNet); r.disconnect(); if (url) URL.revokeObjectURL(url); c.width = c.height = 0; };
}
