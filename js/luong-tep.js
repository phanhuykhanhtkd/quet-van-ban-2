/* Mọi thứ rời khỏi trang đều đi qua một luồng: Xem trước (12) → Đang tạo tệp (13, chỉ khi chờ lâu) → bảng chia sẻ của máy → Đã xong (14).
 * Lớp này phủ lên màn đang mở; bấm quay lại thì màn cũ còn nguyên. */
import { dongSang } from './dong-sang.js';
import { CHU, dien } from './chu.js';
import { hinh } from './hinh.js';
import { sach, bao, baoLoi, thoiBao, datBao, hoi, khoaNut, nghi, nhip, xongNho } from './khung.js';
import { urlThu } from './du-lieu.js';
import { chiaSeKq, luuTep, nang, choGui } from './gui-tep.js';
import { moTep, khungLat } from './xem-tep.js';
const T = CHU.xemTep;
/* c: { ten: tên gợi ý, doiTen(ten)?, lam(tien, con) → { tep: [File], mk?, kiem? }, buoc: [tên bước], dung(): dừng thật,
 *      nut: nút vừa bấm (màn cũ đứng yên, lâu hơn 1 giây mới sang màn 13) hoặc bỏ trống (mở ngay màn 12, làm trong lúc xem),
 *      muc: [{ k, chu, phu() }], mucDau, chonMuc(k), tuyChon(): trả true khi phải làm lại, truoc: tệp gốc để so, loi(e): câu báo lỗi,
 *      bang, nutGoc(), truocGui(): cho màn Word; kiem(kq, N) → [{ ok, chu, trang?, nut? }], tiep() → [{ chu, hinh, lam }], khac: { chu, lam }, lui(): việc khi rời luồng, ghiChu, xong(kieu), cauXong(kq), nutGui, chiXem } */
export function luongTep(o, c) {
  const L = document.createElement('section'); L.className = 'lop-tep'; L.innerHTML = '<h1 class="an-chu" tabindex="-1">' + T.tieuDe + '</h1><div class="ruot"></div>'; o.append(L); let ruot = L.querySelector('.ruot'); const $ = s => ruot.querySelector(s), chan0 = new Map(), tep0 = o.dataset.tep;
  let song = true, luot = 0, kq = null, N = null, N2 = null, V = null, ten = c.ten, trang = '', luc13 = 0, cho = '', tt = {}, muc = c.mucDau || c.muc && c.muc[0].k, i = 0, trong = [], dangGoc = false;
  const nut = (x, chu, lop, them = '') => '<button class="nut ' + lop + '" data-x="' + x + '"' + them + '>' + chu + '</button>', boV = () => { if (V) { i = V.i; V.thoi(); V = null; } };
  /** Dựng màn mới ở phía sau, màn cũ đứng yên tới khi màn mới vẽ xong rồi mới đổi. cho: lời hứa báo đã vẽ xong */
  function doiMan(t, html, choVe) {
    const cu = ruot, r = document.createElement('div'); boV(); trang = t; r.className = 'ruot cho-hien'; r.innerHTML = html; L.append(r); ruot = r; const moDau = L.hidden; L.hidden = false; L.classList.toggle('chua-hien', moDau);
    const hien = () => { if (!r.classList.contains('cho-hien') || !song) return; cu.remove(); r.classList.remove('cho-hien'); L.classList.remove('chua-hien'); if (cu.childNodes.length || moDau) r.classList.add('vao-phai'); for (const e of o.children) if (e !== L && e.id !== 'bao') { if (!chan0.has(e)) chan0.set(e, e.inert); e.inert = true; } o.dataset.tep = t; thoiBao(); datBao(); };
    const p = choVe && (cu.childNodes.length || moDau) ? choVe(r) : null; if (p) Promise.race([p, nghi(700)]).then(hien); else hien();
  }
  const tong = () => kq.tep.reduce((s, f) => s + f.size, 0), soTrang = () => dien(N.bang ? T.soBang : N.loai === 'anh' ? T.soAnh : T.soTrang, { n: N.bang || N.n || 1 }), tomTat = () => [N.n ? soTrang() : '', N.kho, nang(tong())].filter(Boolean).join(', '), tenHien = () => kq && kq.tep.length === 1 ? kq.tep[0].name : ten;
  const chuGui = m => typeof c.nutGui === 'function' ? kq || N ? c.nutGui() : m : c.nutGui || m;
  const boN = () => { if (N) N.dong(); if (N2) N2.dong(); N = N2 = null; };

  /* ---------- làm tệp rồi mở lại chính tệp đó ---------- */
  async function lamTep(nutBam) {
    const l = ++luot, con = () => { if (!song || l !== luot) throw new Error('dung'); }, mo = khoaNut(nutBam); let h = 0; tt = { buoc: 0 }; kq = null; if (nutBam) h = setTimeout(() => { if (l === luot && !kq) ve13(); }, 1000); else if (trang !== 'xem') ve12(); else veDang();
    try {
      await nhip(); con(); const r = await c.lam(x => { if (l !== luot || !song) return; if (x.buoc !== undefined && x.buoc !== tt.buoc) tt = { buoc: x.buoc, anh: tt.anh }; Object.assign(tt, x); capNhat(); }, con); con(); tt = { buoc: c.buoc.length - 1, cau: T.dangKiem, anh: tt.anh }; capNhat();
      const n = await moTep(r.tep, { mk: r.mk }); if (r.tep.length > 1 && n.loai !== 'anh') for (const f of r.tep.slice(1)) { con(); (await moTep([f], { mk: r.mk })).dong(); } if (!song || l !== luot) { n.dong(); return; } const n2 = c.truoc ? await moTep([c.truoc]).catch(() => null) : null; const cu = [N, N2]; N = n; N2 = n2; kq = r; if (r.ten) ten = r.ten; trong = []; dangGoc = false; if (trang === 'xem') dienXem(); setTimeout(() => cu.forEach(x => x && x.dong()), 400);
    } catch (e) { clearTimeout(h); mo(); if (!song || l !== luot) return; if (e.message === 'dung') return dungRoi(); return hong(e); }
    clearTimeout(h); if (trang === 'lam') { await nghi(Math.max(0, 600 - (performance.now() - luc13))); if (!song || l !== luot) return; cho ? xong13() : ve12(); } else if (trang !== 'xem') ve12(); mo(); timTrong(l);
  }
  function hong(e) { if (c.nut) { dong(); if (c.loi) c.loi(e); else baoLoi(e); return; } if (trang !== 'xem') ve12(); veHong(e); }
  function veHong(e) { boV(); const s = $('.san-xem'); s.innerHTML = '<div class="hong-tep"><p>' + (e ? '' : T.daDung) + '</p>' + nut('lai', e ? CHU.chung.thuLai : T.taoLai, 'chinh nho') + '</div>'; if (e) { const cau = c.cauLoi && c.cauLoi(e) || e.message === 'mang' && T.canMang; if (cau) s.querySelector('p').textContent = cau; else { s.querySelector('p').textContent = T.chuaTao; baoLoi(e); } } L.dataset.hong = '1'; $('.dau-tep small').textContent = ''; $('.kiem').innerHTML = ''; }
  function dungRoi() { cho = ''; if (c.nut) { dong(); bao(T.daDung); return; } if (trang !== 'xem') ve12(); veHong(null); }
  async function dung() { luot++; try { await c.dung(); } catch (e) { /* luồng đã tắt */ } dungRoi(); }
  /** Dò trang trống ở phía sau, không bắt người dùng chờ */
  async function timTrong(l) { if (!N.trong || N.n > 40) return; await nghi(1600); for (let k = 0; k < (N ? N.n : 0); k++) { await nghi(40); if (!song || l !== luot || !N || trang !== 'xem') return; try { const v = c.trong ? await c.trong(k, N.n) : null; if (v === null ? await N.trong(k) : v) trong.push(k); } catch (e) { return; } } if (trong.length && l === luot && trang === 'xem') veKiem(); L.dataset.do = '1'; }

  /* ---------- 12. xem trước ---------- */
  function ve12() {
    cho = ''; delete L.dataset.hong; doiMan('xem', '<header class="dau-tep"><button class="nut-hinh" data-x="lui" aria-label="' + CHU.chung.quayLai + '">' + hinh('lui', 24, 2) + '</button><button class="ten-tep" data-x="ten"' + (c.doiTen ? '' : ' disabled') + '><strong></strong><small></small></button>' + (c.nutGoc ? '<button class="nut-goc" data-x="tuy"></button>' : c.tuyChon ? '<button class="nut-hinh" data-x="tuy" aria-label="' + T.tuyChon + '">' + hinh('caiDat', 22) + '</button>' : '<span class="nut-hinh"></span>') + '</header><div class="san-xem"></div>' +
      '<div class="tam">' + (c.muc ? '<div class="doan muc-dich" role="group" aria-label="' + T.deLamGi + '">' + c.muc.map(m => '<button data-m="' + m.k + '" aria-pressed="' + (m.k === muc) + '">' + m.chu + '<small></small></button>').join('') + '</div>' : '') + '<div class="kiem" aria-live="polite"></div>' + (c.bang ? '<div class="bang-rieng"></div>' : '') + (c.chiXem ? '' : '<div class="cap-gui">' + nut('luu', CHU.chung.luu, 'phu') + nut('gui', chuGui(T.gui), 'chinh') + '</div>') + '</div>', kq && N.n ? r => new Promise(ok => { dienXem(ok); }) : null); if (!kq) veDang(); else if (!N.n) dienXem(); veMuc();
  }
  /** Đưa tệp vừa làm vào khung xem; hình đang có đứng yên tới khi trang mới vẽ xong */
  function dienXem(veXong = () => {}) {
    const san = $('.san-xem'); veTen(); veKiem(); veMuc(); const lam = san.querySelector('.dang-dung'); if (V && san.contains(V.o)) { if (lam) lam.remove(); V.thay(N); veBang(); return veXong(); }
    if (kq.tep.length > 1 && N.loai !== 'anh') { san.innerHTML = '<div class="ds-ket">' + kq.tep.map((f, k) => '<button class="hang-ket" data-tep-so="' + k + '"><span class="huy v-' + (N.loai === 'pdf' ? 'pdf' : 'word') + '" aria-hidden="true">' + sach(f.name.match(/\.(\w+)$/)[1].toUpperCase()) + '</span><span class="gian"><strong>' + sach(f.name) + '</strong><small>' + nang(f.size) + '</small></span><b>' + T.xem + '</b></button>').join('') + '</div>'; return veXong(); }
    if (!N.n) { san.innerHTML = '<div class="hong-tep"><span class="huy lon v-word" aria-hidden="true">' + sach(N.loai.toUpperCase()) + '</span><p>' + T.khongXem + '</p></div>'; return veXong(); }
    san.innerHTML = '<div class="lat-to"></div>' + (N2 ? '<button class="so-sanh" data-x="so" aria-pressed="false">' + T.soGoc + '</button>' : ''); if (lam) san.append(lam); V = khungLat(san.firstChild, N, { i, ngang: !!(c.bang && c.bang.bat()), veDau: () => { if (lam) lam.remove(); veXong(); } }); veBang();
  }
  /** Bảng riêng của màn Word (15): c.bang = { bat(), ve(ô, { V, lamLai, nut }) } thay cho hai dòng kiểm tra */
  function veBang() { const g = $('.cap-gui [data-x=gui]'); if (g && kq) g.textContent = chuGui(T.gui); const b = $('.bang-rieng'); if (!b) return; const bat = c.bang.bat(); b.hidden = !bat; $('.kiem').hidden = bat && !!kq; if (bat && kq) c.bang.ve(b, { V, nut: $('.cap-gui') }); else $('.cap-gui').hidden = false; }
  const veTen = () => { const b = $('.ten-tep'); if (!b) return; const g = $('.nut-goc'); if (g) g.textContent = c.nutGoc(); b.querySelector('strong').textContent = tenHien(); b.querySelector('small').textContent = kq ? (kq.tep.length > 1 && N.loai !== 'anh' ? dien(T.soTep, { n: kq.tep.length }) + ', ' + nang(tong()) : tomTat()) : ''; };
  /** Phần đang làm vẽ ngay trong khung xem: hình trang đang làm, câu và số thật */
  function veDang() {
    const s = $('.san-xem'); if (!s) return; if (V || s.querySelector('.dang-dung')) { if (!s.querySelector('.dang-dung')) s.insertAdjacentHTML('beforeend', '<div class="dang-dung gon"><p aria-live="polite"></p><div class="thanh-tien"><i></i></div></div>'); } else s.innerHTML = '<div class="dang-dung"><div class="to-giay xam co-vet"><img alt="" hidden><i class="vet-lam"><u></u></i></div><p aria-live="polite"></p><div class="thanh-tien"><i></i></div></div>'; $('.ten-tep small').textContent = T.dangTao; $('.kiem').innerHTML = '<p class="xam dong-xam"></p><p class="xam dong-xam ngan"></p>'; capNhat();
  }
  function kiemTra() {
    const ds = (kq.kiem || []).concat(c.kiem ? c.kiem(kq, N, muc) : []); if (trong.length) ds.push({ ok: false, chu: dien(trong.length > 1 ? T.nhieuTrong : T.trangTrong, { n: trong[0] + 1, ds: trong.slice(0, 4).map(k => k + 1).join(', ') }), trang: trong[0] });
    if (kq.tep.length > 1 && N.loai !== 'anh') ds.push({ ok: true, chu: dien(T.moNhieu, { n: kq.tep.length }) }); else if (N.n && N.pdf) ds.push({ ok: true, chu: dien(T.moDuoc, { n: N.n }) }, { ok: !/\d|nhiều/.test(N.kho.replace(/^A\d/, '')), chu: dien(T.khoGiay, { kho: N.kho }) }); else if (N.n && N.loai === 'anh') ds.push({ ok: true, chu: dien(T.moAnh, { n: N.n }) }); else if (N.n) ds.push({ ok: true, chu: T.docLai });
    return ds.filter(d => !d.ok).concat(ds.filter(d => d.ok)).slice(0, c.toiDaKiem || 2);
  }
  function veKiem() { const k = $('.kiem'); if (!k || !kq) return; k.innerHTML = ''; for (const d of kiemTra()) { const b = document.createElement(d.trang >= 0 ? 'button' : 'p'); b.className = 'dong-kiem' + (d.ok ? '' : ' chu-y'); b.innerHTML = hinh(d.ok ? 'tichO' : 'chuY', 18, 2.6) + '<span></span>'; b.querySelector('span').textContent = d.chu; if (d.trang >= 0) b.dataset.den = d.trang; if (d.nut) { const h = document.createElement('div'); h.className = 'hang-kiem'; const a = document.createElement('a'); a.className = 'nut-lien'; a.href = d.nut.href; a.textContent = d.nut.chu; h.append(b, a); k.append(h); } else k.append(b); } }
  const veMuc = () => { if (c.muc) ruot.querySelectorAll('[data-m]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.m === muc); const m = c.muc.find(x => x.k === b.dataset.m), s = b.querySelector('small'), chu = m.phu ? m.phu() : ''; if (s.textContent !== chu) s.textContent = chu; }); };
  function capNhat() {
    if (trang === 'xem') { const d = $('.dang-dung'); if (!d || kq) return; const p = d.querySelector('p'), cau = tt.cau || c.buoc[tt.buoc]; if (p.textContent !== cau) p.textContent = cau; const t = d.querySelector('.thanh-tien'); t.hidden = tt.k === undefined; t.firstChild.style.transform = 'scaleX(' + (tt.k || 0) + ')'; hinhLam(d.querySelector('img')); }
    else if (trang === 'lam') ve13So();
  }
  /** Đang đọc chữ: ảnh trang sáng dần theo dòng đã đọc, thay cho vệt sáng chạy qua */
  function hinhLam(im) { if (im && tt.sang !== undefined) { const g = im.parentNode; g.classList.remove('co-vet'); if (!g.sangDan) g.sangDan = dongSang(g); g.sangDan.toi(tt.sang); } else if (im && im.parentNode.sangDan) im.parentNode.sangDan.toi(1); napHinh(im); }
  async function napHinh(im) { if (!im || !tt.anh || im.dataset.a === tt.anh) return; im.dataset.a = tt.anh; const u = /^(blob|data):/.test(tt.anh) ? tt.anh : await urlThu(tt.anh); if (u && im.dataset.a === tt.anh && im.isConnected) { im.src = u; im.hidden = false; } }

  /* ---------- 13. đang tạo tệp ---------- */
  function ve13() {
    luc13 = performance.now(); doiMan('lam', '<div class="than-lam"><div class="chong-to" aria-hidden="true"><i></i><i></i><div class="to-giay co-vet"><span class="vach-to"><u></u><u></u><u></u><u></u><u></u></span><img alt="" hidden><i class="vet-lam"><u></u></i></div></div><h2 aria-live="polite"></h2><p class="phu-lam"></p><div class="thanh-tien"><i></i></div><ol class="ds-buoc">' + c.buoc.map(b => '<li><i></i><span>' + b + '</span><b></b></li>').join('') + '</ol></div><div class="chan">' + nut('dung', CHU.xuatTep.dung, 'phu to') + '</div>'); ve13So();
  }
  const xong13 = () => { if (trang !== 'lam') ve13(); else ve13So(); };
  function ve13So() {
    const x = !!kq, h = $('h2'), cau = x ? T.sanSang : tt.cau || c.buoc[tt.buoc]; if (!h) return; if (h.textContent !== cau) h.textContent = cau; $('.phu-lam').textContent = x ? dien(T.daMoThu, { tom: tomTat() }) : c.phuLam || T.gocKhongDoi; const t = $('.thanh-tien'); t.classList.toggle('du', x); t.hidden = !x && tt.k === undefined; t.firstChild.style.transform = 'scaleX(' + (x ? 1 : tt.k || 0) + ')';
    ruot.querySelectorAll('.ds-buoc li').forEach((li, k) => { const z = x || k < tt.buoc, d = !x && k === tt.buoc; if (li.dataset.t !== (z ? 'xong' : d ? 'lam' : '')) { li.dataset.t = z ? 'xong' : d ? 'lam' : ''; li.firstChild.innerHTML = z ? hinh('tichO', 15, 3.2) : ''; li.firstChild.className = d ? 'xoay' : ''; } const so = !d ? '' : tt.tong ? Math.min(tt.n + 1, tt.tong) + '/' + tt.tong : tt.k > 0 ? Math.round(tt.k * 100) + '%' : ''; if (li.lastChild.textContent !== so) li.lastChild.textContent = so; });
    hinhLam($('.chong-to img')); if (x) { $('.co-vet').classList.remove('co-vet'); const k = $('.chan'); k.className = 'chan hai'; k.innerHTML = nut('xem', T.xemTruoc, 'phu') + (cho === 'luu' ? nut('luu', T.luuNgay, 'chinh') : nut('gui', chuGui(T.chonNoi), 'chinh')); o.dataset.tep = 'san'; }
  }

  /* ---------- 14. đã xong ---------- */
  async function ve14(kieu) {
    const tiep = c.tiep ? c.tiep(kq) : [{ chu: CHU.xuatTep.guiMay, hinh: 'mayTinh', lam: sangMay }], f = kq.tep[0], n = kq.tep.length, cx = c.cauXong && c.cauXong(kq);
    doiMan('xong', '<div class="than-xong"><div class="tron-xong"><svg aria-hidden="true" width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.500 4.500L19 7.500" pathLength="1"/></svg></div><h2 tabindex="-1">' + (kieu === 'luu' ? T.daLuu : c.daXong || T.daChuyen) + '</h2><p class="phu-xong">' + (kieu === 'luu' ? T.moTaLuu : c.moTaXong || T.moTaChuyen) + '</p><div class="the the-tep"><span class="hinh-tep"></span><span class="gian"><strong></strong><small></small></span><button class="nut-chu" data-x="lai-xem">' + T.xemLai + '</button></div>' + (cx ? '<p class="ghi-chu dat"></p>' : '') + (c.ghiChu ? '<p class="mo-nhat nho">' + c.ghiChu + '</p>' : '') + (tiep.length ? '<section><h3>' + T.lamTiep + '</h3><div class="the ke">' + tiep.map((t, k) => '<button class="dong-tiep" data-tiep="' + k + '">' + hinh(t.hinh, 22, 1.7) + '<span>' + t.chu + '</span></button>').join('') + '</div></section>' : '') + '</div><div class="chan hai">' + nut('nha', T.veNha, 'phu') + nut('khac', c.khac.chu, 'chinh') + '</div>'); L.tiep = tiep;
    $('.the-tep strong').textContent = n > 1 ? dien(N.loai === 'anh' ? T.soAnh : T.soTep, { n }) : f.name; $('.the-tep small').textContent = (n > 1 && N.loai !== 'anh' ? nang(tong()) : tomTat()) + ', ' + T.conTrenMay; if (cx) $('.ghi-chu.dat').textContent = cx; $('h2').focus({ preventScroll: true }); if (c.xong) c.xong(kieu, kq);
    try { if (N.n) { const e = await N.ve(0, 120), g = $('.hinh-tep'); if (g) { g.append(e); if (e.co) e.co(46); } } } catch (e) { /* hình nhỏ thôi, thiếu cũng được */ }
  }
  async function gui(b) {
    if (!kq) { cho = 'gui'; return ve13(); } if (c.gui) return c.gui(kq, () => ve14('gui')); const r = await chiaSeKq(kq.tep); if (!song) return;
    if (r === 'xong') { await nhip(); if (song) ve14('gui'); } else if (r === 'huy') bao(T.chuaGui); else if (r === 'cham') bao(T.chamLai); else bao(CHU.guiTep.khongChiaSe, { chu: CHU.chung.luu, mai: true, loi: true, lam: luu });
  }
  async function luu() { if (!kq) { cho = 'luu'; return ve13(); } const X = kq.tep.length > 1 ? await import('./xuat.js') : null; luuTep(X ? await X.motTep(kq.tep, ten) : kq.tep[0]); await nhip(); if (song) ve14('luu'); }
  async function doiTen() {
    const t = await hoi(CHU.xuatTep.tenTep, { nhap: ten, nut: CHU.chung.luu }); if (!t || t === ten || !song) return; ten = t; if (await c.doiTen(t) === 'lam-lai') return lamTep(); if (kq) kq.tep = kq.tep.length === 1 ? [new File([kq.tep[0]], (await import('./pdf.js')).tenTep(t, kq.tep[0].name.match(/\.(\w+)$/)[1]), { type: kq.tep[0].type })] : kq.tep; veTen(); xongNho($('.ten-tep'));
  }
  const dong = () => { if (!song) return; song = false; luot++; boV(); boN(); L.remove(); chan0.forEach((v, e) => { e.inert = v; }); if (tep0) o.dataset.tep = tep0; else delete o.dataset.tep; datBao(); if (c.saoDong) c.saoDong(); };
  L.addEventListener('click', async e => {
    const b = e.target.closest('[data-x]'), m = e.target.closest('[data-m]'), d = e.target.closest('[data-den]'), k = e.target.closest('[data-tiep]'), f = e.target.closest('[data-tep-so]');
    if (m && m.dataset.m !== muc) { muc = m.dataset.m; c.chonMuc(muc); veMuc(); return lamTep(); } if (d && V) return V.den(+d.dataset.den); if (k) return L.tiep[k.dataset.tiep].lam(kq); if (f) { const t = kq.tep[f.dataset.tepSo]; return xemMot(o, t, f); } if (!b) return; const x = b.dataset.x;
    if ((x === 'gui' || x === 'luu') && kq && c.truocGui && !await c.truocGui()) return;
    if (x === 'gui') { const mo = khoaNut(kq ? b : null, 100); try { await gui(b); } finally { mo(); } } else if (x === 'luu') await luu().catch(baoLoi); else if (x === 'dung') await dung(); else if (x === 'xem' || x === 'lai-xem') ve12(); else if (x === 'lai') lamTep(); else if (x === 'ten') doiTen(); else if (x === 'so') { dangGoc = !dangGoc; V.thay(dangGoc ? N2 : N); b.setAttribute('aria-pressed', dangGoc); b.textContent = dangGoc ? dien(T.dangXemGoc, { nang: nang(c.truoc.size) }) : T.soGoc; }
    else if (x === 'tuy') { const r = await c.tuyChon(); if (r && song) { if (r === 'moi' && V) { boV(); i = 0; } lamTep(); } } else if (x === 'lui') { if (c.lui) c.lui(dong); else dong(); } else if (x === 'nha') location.hash = '#/trang-chu'; else if (x === 'khac') c.khac.lam(dong);
  });
  if (c.nut) { L.hidden = true; } lamTep(c.nut); return { dong, lamLai: () => lamTep(), veMuc, get dangLam() { return !kq; }, get L() { return L; } };
}
/** Chỉ xem một tệp có sẵn, không gửi */
export const xemMot = (o, f, nut) => luongTep(o, { ten: f.name, nut, chiXem: true, lam: async () => ({ tep: [f] }), buoc: [T.dangMo], dung() {}, khac: { chu: '', lam() {} }, cauLoi: () => T.khongXem });
/** Đưa tệp sang màn Gửi sang máy tính */
export const sangMay = kq => { choGui.ds = kq.tep; location.hash = '#/gui-may-tinh'; };
