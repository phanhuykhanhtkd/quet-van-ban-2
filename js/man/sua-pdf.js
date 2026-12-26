/* Sửa PDF: #/sua-pdf/<việc>. Ba bước: chọn tệp, chỉnh, nhận tệp mới. Tệp nằm trong bộ nhớ của trang, không gửi đi đâu, tệp gốc không bị đụng tới. */
import { CHU, dien } from '../chu.js';
import { hinh } from '../hinh.js';
import { THU } from '../khuon.js';
import { dauMan, sach, bao, baoLoi, khoaNut, nhip, XOAY } from '../khung.js';
import { conDo } from '../du-lieu.js';
import { goi, goiPdf, tat } from '../may.js';
import { moPdf, veTrang, thanhJpeg, chuTrang } from '../doc-pdf.js';
import { hoSoThanhPdf } from '../xuat.js';
import { tenTep } from '../pdf.js';
import { nang } from '../gui-tep.js';
import { luongTep } from '../luong-tep.js';
import { chonHoSo } from '../chon-ho-so.js';
import { keoThuTu } from '../keo.js';
import { khungXem } from '../xem-pdf.js';
import { oMatKhau, docMatKhau } from '../mat-khau.js';
import { docKy, xoaKy, byteKy, veKy, anhKy } from '../chu-ky.js';
const T = CHU.suaPdf, G = CHU.congCu, X = CHU.xuatTep, Y = CHU.xemTep;
const VIEC = {
  'ghep': { ten: G.ghep, mo: T.moGhep, h: 'ghep', ra: T.tenGhep, nhieu: true }, 'tach': { ten: G.tach, mo: T.moTach, h: 'tach', ra: T.tenTach }, 'sap-xep': { ten: G.sapXep, mo: T.moSapXep, h: 'sapXep', ra: T.tenSapXep },
  'giam': { ten: G.giam, mo: T.moGiam, h: 'giam', ra: T.tenGiam }, 'chu-ky': { ten: G.chuKy, mo: T.moChuKy, h: 'chuKy', ra: T.tenKy }, 'danh-so': { ten: G.danhSo, mo: T.moDanhSo, h: 'danhSo', ra: T.tenDanhSo },
  'che': { ten: G.che, mo: T.moChe, h: 'che', ra: T.tenChe, thu: true }, 'chu-chim': { ten: G.chuChim, mo: T.moChuChim, h: 'chuChim', ra: T.tenChuChim }, 'khoa': { ten: G.matKhau, mo: T.moKhoa, h: 'khoa', ra: T.tenKhoa, thu: true }
};
export const can = ([v]) => !!VIEC[v];
/** "1-3, 5" thành [0, 1, 2, 4]; null khi gõ sai */
export function docTrang(s, n) {
  const ra = []; for (const p of s.split(/[,;]/).map(x => x.trim()).filter(Boolean)) { const m = p.match(/^(\d{1,5})(?:\s*[-–]\s*(\d{1,5}))?$/); if (!m) return null; const a = +m[1], b = +(m[2] || a); if (a < 1 || b > n || a > b) return null; for (let i = a; i <= b; i++) if (!ra.includes(i - 1)) ra.push(i - 1); } return ra.length ? ra : null;
}
export function vietTrang(ds) { const d = [...ds].sort((a, b) => a - b), ra = []; for (let i = 0; i < d.length; i++) { let j = i; while (d[j + 1] === d[j] + 1) j++; ra.push(j > i ? d[i] + 1 + '-' + (d[j] + 1) : String(d[i] + 1)); i = j; } return ra.join(', '); }
let nhan = null; export const nhanTep = ds => nhan && nhan(ds);        // kéo tệp từ máy tính thả vào

export function ve(o, [viec]) {
  const V = VIEC[viec]; let song = true, tep = [], soMa = 0, don = () => {}, huy = null, luot = 0, Lop = null, tienLop = null; const url = [];
  o.innerHTML = dauMan(V.ten + (V.thu ? THU : '')) + '<div class="cuon"></div><div class="chan"></div>'; const cuon = o.querySelector('.cuon'), chan = o.querySelector('.chan'), $ = s => o.querySelector(s);
  const buoc = (b, nd, ch) => { don(); don = () => {}; o.dataset.buoc = b; cuon.innerHTML = nd; cuon.scrollTop = 0; chan.innerHTML = ch || ''; chan.hidden = !ch; };
  const nut = (v, chu, lop = 'chinh to') => '<button class="nut ' + lop + '" data-v="' + v + '">' + chu + '</button>';
  const oTep = (chu, lop) => '<label class="nut ' + lop + '">' + chu + '<input type="file" class="an" accept="application/pdf,.pdf' + (V.nhieu ? ',image/*' : '') + '"' + (V.nhieu ? ' multiple' : '') + ' data-tep></label>';

  /* ---------- 1. chọn tệp ---------- */
  function veChon() { tep = []; buoc('chon', '<div class="gioi-thieu">' + hinh(V.h, 40, 1.5) + '<p>' + V.mo + '</p><p class="mo-nhat">' + T.tepMoi + '</p></div>' + oTep(V.nhieu ? T.chonTepAnh : T.chonTep, 'chinh to') + (conDo().length ? nut('ho-so', T.chonHoSo, 'phu to') : '')); }
  const tien = (chu, k) => { if (tienLop) return tienLop(chu, k); const p = $('.tien-do p'), i = $('.thanh-tien i'); if (!p) return; if (p.textContent !== chu) p.textContent = chu; i.style.transform = 'scaleX(' + (k || 0) + ')'; };
  const dangLam = chu => { buoc('lam', '<div class="xam o-xam"></div><div class="xam o-xam cao"></div>', '<div class="tien-do"><div class="dong-cho">' + XOAY + '<p aria-live="polite">' + chu + '</p></div><div class="thanh-tien"><i></i></div></div>' + nut('dung', X.dung, 'phu to')); };
  /** Chạy một việc dài có nút Dừng. Dừng thật: tắt luồng đang làm. lam(con): con() báo lỗi khi đã bấm Dừng */
  async function chay(chu, lam, veLai) {
    const l = ++luot; let bo = false; const them = []; huy = () => { bo = true; them.forEach(f => f()); tat('pdf'); }; const mo = khoaNut(cuon.querySelector('label.nut') || $('[data-v=ho-so]'), 0), h = setTimeout(() => { if (l === luot && song) dangLam(chu); }, 700); o.dataset.ban = '1';
    const con = () => { if (bo || !song || l !== luot) throw new Error('dung'); };
    try { await nhip(); con(); await lam(con, f => them.push(f)); con(); huy = null; return true; } catch (e) { clearTimeout(h); huy = null; if (!song || l !== luot) return false; veLai(); if (e.message === 'dung') bao(X.daDung); else if (e.message === 'da-bao') { /* đã báo */ } else baoLoi(e); return false; } finally { clearTimeout(h); mo(); delete o.dataset.ban; }
  }
  async function themTep(ds) {
    const nhanDuoc = f => f.type === 'application/pdf' || /\.pdf$/i.test(f.name) || V.nhieu && (/^image\//.test(f.type) || /\.(jpe?g|png|heic|webp)$/i.test(f.name)); const dung = ds.filter(nhanDuoc); if (!dung.length) return bao(V.nhieu ? T.chiPdfAnh : T.chiPdf);
    const cu = tep.slice(); await chay(T.dangMo, async con => { for (const f of V.nhieu ? dung : dung.slice(0, 1)) { con(); await mot(f); } }, () => { tep = cu; tep.length ? veSua() : veChon(); }) && veSua();
  }
  async function mot(f) {
    const ten = f.name.normalize('NFC').replace(/\.[^.]+$/, ''), buf = await f.arrayBuffer(), id = 't' + (++soMa);
    if (/^image\//.test(f.type) || !/\.pdf$/i.test(f.name) && f.type !== 'application/pdf') { let k; try { k = await goi('anhPdf', { buf }); } catch (e) { throw new Error('tep'); } const j = new Uint8Array(k.jpeg); tep.push({ id, ten, jpeg: j, w: k.w, h: k.h, n: 1, nang: j.length, thu: {} }); return; }
    const x = await goiPdf('xem', { buf }), t = { id, ten, buf, n: x.n, nang: buf.byteLength, kySo: x.kySo, thu: {}, pdf: await moPdf(buf) }; if (V.nhieu) tep.push(t); else tep = [t];
  }
  async function themHoSo() {
    const h = await chonHoSo(); if (!h) return; if (h.trang.some(t => t.moi || t.phan.some(p => p.cho))) return bao(X.conCho); const cu = tep.slice();
    await chay(dien(T.dangQuet, { n: 1, tong: h.trang.length }), async (con, khiDung) => { const f = await hoSoThanhPdf(h, (n, tong) => tien(dien(T.dangQuet, { n: Math.min(n + 1, tong), tong }), n / tong), khiDung); con(); await mot(f[0]); tep[tep.length - 1].ten = h.ten; }, () => { tep = cu; tep.length ? veSua() : veChon(); }) && veSua();
  }

  /* ---------- ảnh nhỏ từng trang, chỉ vẽ khi cuộn tới ---------- */
  let hangThu = Promise.resolve();
  const thu = (t, i) => t.thu[i] || (t.thu[i] = hangThu = hangThu.catch(() => {}).then(async () => { if (!song) return ''; const b = t.jpeg ? new Blob([t.jpeg], { type: 'image/jpeg' }) : await thanhJpeg((await veTrang(t.pdf, i, { rong: 240 })).c, 0.8), u = URL.createObjectURL(b); url.push(u); return u; }));
  const mat = 'IntersectionObserver' in window ? new IntersectionObserver(ds => ds.forEach(e => { if (e.isIntersecting) { mat.unobserve(e.target); napThu(e.target); } }), { rootMargin: '300px' }) : null;
  const napThu = async i => { const t = tep.find(x => x.id === i.dataset.t); if (!t) return; try { const u = await thu(t, +i.dataset.i); if (u) i.src = u; } catch (e) { i.dataset.trong = '1'; /* trang hỏng: để trống ô */ } };
  const ganThu = g => g.querySelectorAll('img[data-t]').forEach(i => { const t = tep.find(x => x.id === i.dataset.t); if (t && t.thu[i.dataset.i] || !mat) napThu(i); else mat.observe(i); });
  const anhNho = (t, i) => '<img data-t="' + t.id + '" data-i="' + i + '" alt="" draggable="false">';

  /* ---------- 2. chỉnh ---------- */
  const dauTep = t => '<div class="the tep-chon"><strong>' + sach(t.ten) + '</strong><small>' + dien(T.trangTep, { n: t.n, nang: nang(t.nang) }) + '</small></div>' + canhBaoKy(), canhBaoKy = () => tep.some(t => t.kySo) ? '<p class="ghi-chu vang"><b>' + T.kySoDam + '</b> ' + T.kySo + ' ' + T.tepMoi + '</p>' : '';
  const veSua = () => SUA[viec](tep[0]);
  const SUA = {
    'ghep'() {
      buoc('sua', canhBaoKy() + '<p class="mo-nhat">' + T.keoThuTu + '</p><div class="the ds-tep"></div><div class="cap-nut">' + oTep(T.themTep, 'phu') + (conDo().length ? nut('ho-so', T.themHoSo, 'phu') : '') + '</div>', nut('lam', '')); const g = $('.ds-tep'), lam = $('[data-v=lam]');
      const ve1 = () => {
        g.innerHTML = tep.map((t, i) => '<div class="hang-tep" data-id="' + t.id + '">' + anhNho(t, 0) + '<span class="gian"><strong>' + sach(t.ten) + '</strong><small>' + dien(T.trangTep, { n: t.n, nang: nang(t.nang) }) + '</small></span><button class="nut-hinh" data-v="len" data-k="' + t.id + '"' + (i ? '' : ' disabled') + ' aria-label="' + sach(dien(T.lenTep, { ten: t.ten })) + '">' + hinh('len', 20, 2) + '</button><button class="nut-hinh" data-v="bo" data-k="' + t.id + '" aria-label="' + sach(dien(T.boTep, { ten: t.ten })) + '">' + hinh('dong', 20, 2) + '</button></div>').join('');
        ganThu(g); lam.textContent = dien(T.lamGhep, { n: tep.length }); lam.classList.toggle('mo-nut', tep.length < 2);
      };
      const k = keoThuTu(g, { o: '.hang-tep', cuon, duoc: () => tep.length > 1, xong: tt => { if (tt) tep.sort((a, b) => tt.indexOf(a.id) - tt.indexOf(b.id)); ve1(); } }); don = k.thoi; ve1();
      SUA.bam = (v, id) => { const i = tep.findIndex(t => t.id === id); if (v === 'len' && i > 0) [tep[i - 1], tep[i]] = [tep[i], tep[i - 1]]; if (v === 'bo') { const [x] = tep.splice(i, 1); bao(dien(T.daBo, { ten: x.ten }), { chu: CHU.chung.hoanTac, lam: () => { tep.splice(i, 0, x); veSua(); } }); } tep.length ? ve1() : veChon(); };
      SUA.lam = () => tep.length < 2 ? bao(T.canHai) : tao(() => goiPdf('lap', { tep: tep.map(t => t.jpeg ? { jpeg: t.jpeg, w: t.w, h: t.h } : { buf: t.buf }), ds: tep.flatMap((t, j) => [...Array(t.n).keys()].map(i => ({ t: j, i }))) }, k => tien(T.dangLam, k)));
    },
    'tach'(t) {
      const chon = new Set(); buoc('sua', dauTep(t) + '<label class="o-chu">' + T.cacTrang + '<input type="text" name="trang" inputmode="text" placeholder="' + T.viDu + '" autocomplete="off" enterkeyhint="done"></label><div class="luoi-trang"></div>', nut('lam', '')); const g = $('.luoi-trang'), i1 = $('[name=trang]');
      g.innerHTML = [...Array(t.n).keys()].map(i => '<button class="o-trang" data-p="' + i + '" role="checkbox" aria-label="' + dien(CHU.sapXep.chonTrang, { n: i + 1 }) + '"><span>' + anhNho(t, i) + '<i class="tich"></i></span>' + dien(CHU.sapXep.trang, { n: i + 1 }) + '</button>').join(''); ganThu(g);
      const ve1 = () => { g.querySelectorAll('[data-p]').forEach(b => { const c = chon.has(+b.dataset.p); b.setAttribute('aria-checked', c); b.classList.toggle('duoc-chon', c); b.querySelector('.tich').innerHTML = c ? hinh('tichO', 18, 3) : ''; }); $('[data-v=lam]').textContent = dien(T.lamTach, { n: chon.size }); $('[data-v=lam]').classList.toggle('mo-nut', !chon.size); };
      SUA.trang = i => { if (!chon.delete(i)) chon.add(i); i1.value = vietTrang(chon); ve1(); }; let hopLe = true;
      i1.addEventListener('input', () => { const d = docTrang(i1.value, t.n); hopLe = !!d; chon.clear(); (d || []).forEach(i => chon.add(i)); ve1(); });
      SUA.lam = () => { const ds = docTrang(i1.value, t.n); if (!ds) return bao(dien(T.saiTrang, { n: t.n })); return tao(() => goiPdf('lap', { tep: [{ buf: t.buf }], ds: ds.map(i => ({ t: 0, i })) }), { ds: vietTrang(ds).replace(/, /g, ' ') }); }; ve1();
    },
    'sap-xep'(t) {
      let ds = [...Array(t.n).keys()].map(i => ({ id: 'p' + i, i, xoay: 0 })); const chon = new Set(), S1 = CHU.sapXep; buoc('sua', dauTep(t) + '<p class="mo-nhat">' + T.chonDeSua + '</p><div class="luoi-trang"></div>', '<div class="viec"></div>' + nut('lam', T.lamTepMoi)); const g = $('.luoi-trang'), vc = $('.viec');
      const ve1 = () => {
        g.innerHTML = ds.map((p, k) => '<button class="o-trang' + (chon.has(p.id) ? ' duoc-chon' : '') + '" data-id="' + p.id + '" data-p="' + p.id + '" role="checkbox" aria-checked="' + chon.has(p.id) + '" aria-label="' + dien(S1.chonTrang, { n: k + 1 }) + '"><span class="xoay-' + p.xoay + '">' + anhNho(t, p.i) + '<i class="tich">' + (chon.has(p.id) ? hinh('tichO', 18, 3) : '') + '</i></span>' + dien(S1.trang, { n: k + 1 }) + '</button>').join(''); ganThu(g);
        const n = chon.size, k = n === 1 ? ds.findIndex(p => chon.has(p.id)) : -1, v = (a, h, chu, tat1) => '<button data-v="' + a + '"' + (tat1 ? ' disabled' : '') + '>' + hinh(h, 22, 1.8) + chu + '</button>'; vc.innerHTML = v('len', 'len', S1.len, k < 1) + v('xuong', 'xuong', S1.xuong, k < 0 || k === ds.length - 1) + v('xoay', 'xoay', S1.xoay, !n) + v('xoa', 'thung', CHU.chung.xoa, !n);
      };
      const keo = keoThuTu(g, { o: '.o-trang', cuon, duoc: () => ds.length > 1, xong: tt => { if (tt) ds.sort((a, b) => tt.indexOf(a.id) - tt.indexOf(b.id)); ve1(); } }); don = keo.thoi; ve1();
      SUA.trang = id => { if (keo.vuaKeo()) return; if (!chon.delete(id)) chon.add(id); ve1(); };
      SUA.bam = v => { const k = ds.findIndex(p => chon.has(p.id)), j = k + (v === 'len' ? -1 : 1); if (v === 'len' || v === 'xuong') { if (ds[j]) [ds[k], ds[j]] = [ds[j], ds[k]]; } else if (v === 'xoay') ds.forEach(p => { if (chon.has(p.id)) p.xoay = (p.xoay + 1) % 4; }); else if (v === 'xoa') { if (chon.size === ds.length) return bao(T.conMot); const cu = ds.slice(), n = chon.size; ds = ds.filter(p => !chon.has(p.id)); chon.clear(); bao(dien(S1.daXoaNhieu, { n }), { chu: CHU.chung.hoanTac, lam: () => { ds = cu; ve1(); } }); } ve1(); };
      SUA.lam = () => tao(() => goiPdf('lap', { tep: [{ buf: t.buf }], ds: ds.map(p => ({ t: 0, i: p.i, xoay: p.xoay })) }));
    },
    'giam'(t) {
      const m = (v, ten, mo, c) => '<label class="muc"><input type="radio" name="giam" value="' + v + '"' + (c ? ' checked' : '') + '><span class="gian"><strong>' + ten + '</strong><small>' + mo + '</small></span></label>'; buoc('sua', dauTep(t) + '<p>' + dien(T.dangNang, { n: nang(t.nang) }) + '.</p><fieldset><legend>' + T.muc + '</legend><div class="the ke">' + m('vua', T.giamVua, T.giamVuaMoTa, true) + m('nhieu', T.giamNhieu, T.giamNhieuMoTa) + '</div></fieldset>', nut('lam', G.giam));
      SUA.lam = () => { const nhieu = $('[name=giam]:checked').value === 'nhieu'; return tao(() => goiPdf('giam', Object.assign({ buf: t.buf }, nhieu ? { dpi: 110, q: 0.5 } : { dpi: 150, q: 0.68 }), k => tien(T.dangLam, k)), { truoc: true }); };
    },
    'danh-so'(t) {
      const m = (v, ten, c) => '<label class="muc"><input type="radio" name="vi" value="' + v + '"' + (c ? ' checked' : '') + '><strong>' + ten + '</strong></label>'; buoc('sua', dauTep(t) + '<fieldset><legend>' + T.viTri + '</legend><div class="the ke">' + m('tren', T.leTren, true) + m('duoi', T.leDuoi) + '</div></fieldset><div class="the ke"><label class="chon">' + T.boDau + '<input type="checkbox" name="dau" checked></label></div>', nut('lam', G.danhSo));
      SUA.lam = () => { const duoi = $('[name=vi]:checked').value === 'duoi', boDau = $('[name=dau]').checked; return tao(() => goiPdf('danhSo', { buf: t.buf, duoi, boDau })); };
    },
    'chu-chim'(t) {
      buoc('sua', dauTep(t) + '<label class="o-chu">' + T.chuCan + '<input type="text" name="chim" value="' + T.chuMau + '" maxlength="40" autocomplete="off" enterkeyhint="done"></label><div class="xem-chim"><img alt=""></div>', nut('lam', G.chuChim)); const i = $('[name=chim]'), xem = $('.xem-chim img'); let u = '';
      const ve1 = async () => { const b = await veChuChim(i.value.trim()); if (!song || !b || !xem.isConnected) return; URL.revokeObjectURL(u); xem.src = u = URL.createObjectURL(b); xem.alt = i.value.trim(); }; i.addEventListener('input', ve1); ve1(); don = () => URL.revokeObjectURL(u);
      SUA.lam = () => { const c = i.value.trim(); if (!c) return i.focus(); return tao(async () => goiPdf('chuChim', { buf: t.buf, png: await (await veChuChim(c)).arrayBuffer() })); };
    },
    'khoa'(t) { buoc('sua', dauTep(t) + '<div class="o-khoa">' + oMatKhau() + '</div>', nut('lam', T.lamKhoa)); SUA.lam = () => { const mk = docMatKhau($('.o-khoa')); if (mk !== null) return tao(() => goiPdf('khoa', { buf: t.buf, mk }), { mk }, [{ ok: true, chu: Y.coKhoa }]); }; },
    'che'(t) {
      buoc('sua', dauTep(t) + '<p class="mo-nhat">' + T.keoChe + '</p><div class="cho-xem"></div><div class="hang-o"><span aria-live="polite"></span><button class="nut-chu" data-v="bo-o">' + T.boO + '</button></div><p class="ghi-chu vang"><b>' + T.nhacCheDam + '</b> ' + T.nhacChe + '</p>', nut('lam', T.lamChe)); const o1 = {}, thuTu = []; let dang = null;
      const ve1 = () => { const ds = o1[K.trang] || []; K.lop.innerHTML = ds.map(() => '<i class="o-che"></i>').join('') + (dang ? '<i class="o-che"></i>' : ''); [...ds, ...(dang ? [dang.o] : [])].forEach((q, i) => { const s = K.lop.children[i].style; s.left = q[0] * 100 + '%'; s.top = q[1] * 100 + '%'; s.width = q[2] * 100 + '%'; s.height = q[3] * 100 + '%'; }); const n = Object.values(o1).reduce((s, d) => s + d.length, 0); $('.hang-o span').textContent = n ? dien(T.soO, { n }) : T.chuaVe; $('[data-v=bo-o]').disabled = !n; $('[data-v=lam]').classList.toggle('mo-nut', !n); };
      const K = khungXem($('.cho-xem'), t.pdf, { phong: true, doi: ve1 }); don = K.thoi; K.lop.classList.add('ve-duoc');
      K.lop.addEventListener('pointerdown', e => { if (K.hai) { dang = null; return ve1(); } if (e.button) return; K.lop.setPointerCapture(e.pointerId); const p = K.td(e); dang = { p, x: e.clientX, y: e.clientY, xa: 0, o: [p[0], p[1], 0, 0] }; });
      K.lop.addEventListener('pointermove', e => { if (!dang || K.hai) return; const p = K.td(e); dang.xa = Math.max(dang.xa, Math.hypot(e.clientX - dang.x, e.clientY - dang.y)); dang.o = [Math.min(p[0], dang.p[0]), Math.min(p[1], dang.p[1]), Math.abs(p[0] - dang.p[0]), Math.abs(p[1] - dang.p[1])]; ve1(); });
      K.lop.addEventListener('pointerup', () => { if (!dang) return; const d = dang, ds = o1[K.trang] || (o1[K.trang] = []); dang = null; if (d.xa < 7) { const i = ds.findIndex(q => d.p[0] >= q[0] && d.p[0] <= q[0] + q[2] && d.p[1] >= q[1] && d.p[1] <= q[1] + q[3]); if (i >= 0) { thuTu.splice(thuTu.findIndex(x => x[1] === ds[i]), 1); ds.splice(i, 1); } } else { ds.push(d.o); thuTu.push([K.trang, d.o]); } ve1(); });
      K.lop.addEventListener('pointercancel', () => { dang = null; ve1(); });
      SUA.bam = () => { const x = thuTu.pop(); if (!x) return; const d = o1[x[0]]; d.splice(d.indexOf(x[1]), 1); ve1(); };
      SUA.lam = () => { const che = Object.keys(o1).filter(i => o1[i].length).map(Number); if (!che.length) return bao(T.chuaVe); return tao(con => cheThat(t, che, o1, con), {}, [{ ok: true, chu: T.daKiemChe }]); };
    },
    'chu-ky'(t) {
      const u = docKy(), nhac = '<p class="ghi-chu vang">' + T.khongPhaiKySo + '</p>', oAnh = (chu, lop) => '<label class="nut ' + lop + '">' + chu + '<input type="file" class="an" accept="image/*" data-ky></label>';
      if (!u) { buoc('ky', nhac + '<p>' + T.moChuKy + '</p>' + nut('ve-ky', T.veKy) + oAnh(T.chupKy, 'phu to') + '<p class="mo-nhat">' + T.luuKyMoTa + '</p>'); return; }
      buoc('sua', nhac + dauTep(t) + '<p class="mo-nhat">' + T.keoKy + '</p><div class="cho-xem"></div><label class="keo"><span>' + T.coKy + '</span><input type="range" min="8" max="60" value="28"></label><div class="cap-nut">' + nut('ve-ky', T.doiKy, 'phu') + oAnh(T.chupKy, 'phu') + '</div><button class="nut-chu" data-v="xoa-ky">' + T.xoaKy + '</button>', nut('lam', '')); const co = $('.keo input'), im = new Image(); let q = [0.56, 0.72, 0.28, 0.1], dang = null; im.className = 'ky'; im.alt = T.khongPhaiKySo; im.draggable = false; im.src = u;
      const ve1 = () => { const w = co.value / 100, h = w * (im.naturalHeight / im.naturalWidth || 0.4) / K.tiLe; q = [Math.max(0, Math.min(1 - w, q[0])), Math.max(0, Math.min(1 - h, q[1])), w, h]; Object.assign(im.style, { left: q[0] * 100 + '%', top: q[1] * 100 + '%', width: w * 100 + '%' }); if (!im.isConnected) K.lop.append(im); $('[data-v=lam]').textContent = dien(T.lamKy, { n: K.trang + 1 }); };
      const K = khungXem($('.cho-xem'), t.pdf, { i: t.n - 1, doi: ve1 }); don = K.thoi; im.onload = ve1; co.addEventListener('input', ve1);
      im.addEventListener('pointerdown', e => { e.preventDefault(); im.setPointerCapture(e.pointerId); const p = K.td(e); dang = [p[0] - q[0], p[1] - q[1]]; }); im.addEventListener('pointermove', e => { if (!dang) return; const p = K.td(e); q[0] = p[0] - dang[0]; q[1] = p[1] - dang[1]; ve1(); }); for (const k of ['pointerup', 'pointercancel']) im.addEventListener(k, () => { dang = null; });
      SUA.lam = () => { const trang = K.trang, o2 = q.slice(); return tao(() => goiPdf('chuKy', { buf: t.buf, png: byteKy(u), trang, o: o2 }), {}, [{ ok: true, chu: T.khongPhaiKySo }]); };
    }
  };
  async function veChuChim(chu) {
    if (!chu) return null; await document.fonts.load("700 160px 'Be Vietnam Pro'", chu).catch(() => {}); const c = document.createElement('canvas'), x = c.getContext('2d'), f = "700 160px 'Be Vietnam Pro',sans-serif"; x.font = f; const w = x.measureText(chu).width + 40, h = 230, g = Math.PI / 4.4, W = w * Math.cos(g) + h * Math.sin(g), H = w * Math.sin(g) + h * Math.cos(g), k = Math.min(1, 1500 / Math.max(W, H));
    c.width = Math.ceil(W * k); c.height = Math.ceil(H * k); x.scale(k, k); x.translate(W / 2, H / 2); x.rotate(-g); x.font = f; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(70,70,80,.2)'; x.fillText(chu, 0, 0); return new Promise(ok => c.toBlob(b => { c.width = c.height = 1; ok(b); }, 'image/png'));
  }
  /** Trang có ô che được vẽ lại thành ảnh, ô đen nằm ngay trong điểm ảnh; tệp mới không chứa gì khác của trang đó. Xong thì tự mở lại để kiểm. */
  async function cheThat(t, che, o1, con) {
    const { phai } = await goiPdf('xemChe', { buf: t.buf, che }); con(); const ds = [...che, ...phai].sort((a, b) => a - b), anh = {};
    for (let k = 0; k < ds.length; k++) {
      const i = ds[k]; tien(dien(T.dangChe, { n: k + 1, tong: ds.length }), k / ds.length); const r = await veTrang(t.pdf, i, { dpi: 200 }), x = r.c.getContext('2d'); con(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000';
      for (const [a, b, w, h] of o1[i] || []) { const x0 = Math.floor(a * r.c.width) - 1, y0 = Math.floor(b * r.c.height) - 1; x.fillRect(x0, y0, Math.ceil((a + w) * r.c.width) + 1 - x0, Math.ceil((b + h) * r.c.height) + 1 - y0); }
      anh[i] = { jpeg: new Uint8Array(await (await thanhJpeg(r.c, 0.85)).arrayBuffer()), W: r.W, H: r.H }; con();
    }
    tien(T.dangLam, 1); const kq = await goiPdf('che', { buf: t.buf, anh, che }, k => tien(T.dangLam, k)); con(); const lai = await moPdf(kq.buf); try { if (lai.numPages !== t.n) throw 0; for (const i of ds) if (await chuTrang(lai, i)) throw 0; } catch (e) { bao(T.cheLoi); throw new Error('da-bao'); } finally { lai.destroy(); } return kq;
  }

  /* ---------- 3. tệp mới: xem trước chính tệp vừa tạo rồi mới gửi ---------- */
  /** lam(con) trả { buf }; them: chữ điền vào tên tệp, mk: mật khẩu vừa đặt, truoc: so với tệp gốc; kiem: dòng kiểm tra riêng */
  function tao(lam, them = {}, kiem = []) {
    const ten = dien(V.ra, Object.assign({ ten: tep[0].ten }, them)), goc = tep[0], ds = kiem.slice(); let anh = ''; if (goc.thu[0]) Promise.resolve(goc.thu[0]).then(u => { anh = u; }, () => {});
    Lop = luongTep(o, {
      ten, nut: $('[data-v=lam]'), doiTen: () => {}, buoc: [V.ten, Y.bKiem], truoc: them.truoc ? new File([goc.buf], tenTep(goc.ten, 'pdf'), { type: 'application/pdf' }) : null, toiDaKiem: 3,
      lam: async (tien1, con) => { tienLop = (cau, k) => tien1({ cau, k: k || undefined, anh }); tienLop(T.dangLam); try { const kq = await lam(con); con(); if (kq.giu) throw new Error('giu'); if (them.truoc) { const c = dien(T.truocSau, { truoc: nang(goc.nang), sau: nang(kq.buf.byteLength) }); ds.push({ ok: true, chu: c }); daGiam = c; } return { tep: [new File([kq.buf], tenTep(ten, 'pdf'), { type: 'application/pdf' })], mk: them.mk, kiem: ds }; } finally { tienLop = null; } },
      dung: () => tat('pdf'), loi: e => { if (e.message === 'giu') bao(T.khongGiam); else if (e.message !== 'da-bao') baoLoi(e); }, ghiChu: viec === 'khoa' ? CHU.matKhau.nhacWindows : viec === 'chu-ky' ? T.khongPhaiKySo : '', cauXong: () => daGiam, khac: { chu: T.lamTiep, lam: dong => { dong(); veChon(); } }, saoDong: () => { Lop = null; }
    }); let daGiam = '';
  }

  o.addEventListener('click', async e => {
    const b = e.target.closest('[data-v]'), p = e.target.closest('[data-p]'); if (e.target.closest('.lop-tep')) return; if (p && !b) return SUA.trang(viec === 'tach' ? +p.dataset.p : p.dataset.p); if (!b) return; const v = b.dataset.v;
    try {
      if (v === 'dung') { if (huy) huy(); } else if (v === 'ho-so') await themHoSo(); else if (v === 'lam') await SUA.lam(); 
      else if (v === 've-ky') { if (await veKy()) veSua(); } else if (v === 'xoa-ky') { xoaKy(); veSua(); } else SUA.bam(v, b.dataset.k);
    } catch (x) { baoLoi(x); }
  });
  o.addEventListener('change', async e => { const i = e.target; if (i.type !== 'file') return; const ds = [...i.files]; i.value = ''; if (!ds.length) return; if ('ky' in i.dataset) { if (await anhKy(ds[0])) veSua(); } else themTep(ds); });
  nhan = ds => { if (!Lop && !o.dataset.ban && ['chon', 'sua'].includes(o.dataset.buoc)) themTep(ds); };
  veChon(); return () => { song = false; nhan = null; if (Lop) Lop.dong(); if (huy) huy(); don(); tat('pdf'); if (mat) mat.disconnect(); url.forEach(u => URL.revokeObjectURL(u)); tep.forEach(t => t.pdf && t.pdf.destroy()); };
}
