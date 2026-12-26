/* Xem trước CHÍNH tệp sẽ gửi: mở lại tệp vừa tạo rồi vẽ từng trang. Vuốt ngang sang trang khác, chụm hoặc chạm hai lần để phóng tới 4 lần, kéo để xem góc.
 * Chỉ giữ trang đang xem và hai trang kề, trang xa thì trả bộ nhớ. */
import { CHU, dien } from './chu.js';
import { hinh } from './hinh.js';
const T = CHU.xemTep, MM = 25.4 / 72, the = (t, lop) => { const e = document.createElement(t); if (lop) e.className = lop; return e; };
const laAnh = f => /^image\//.test(f.type), duoi = f => (f.name.match(/\.([a-z0-9]+)$/i) || [])[1].toLowerCase();
/** Khổ giấy đọc được từ tệp: "A4", "A4 ngang", "210 × 330 mm", "nhiều khổ" */
function tenKho(ds) {
  const mot = ([w, h]) => { const [a, b] = [Math.min(w, h) * MM, Math.max(w, h) * MM].map(Math.round), n = w > h * 1.02; for (const [t, x, y] of [['A4', 210, 297], ['A5', 148, 210], ['A3', 297, 420]]) if (Math.abs(a - x) < 2 && Math.abs(b - y) < 2) return n ? dien(T.khoNgang, { kho: t }) : t; return dien(T.khoMm, { a: n ? b : a, b: n ? a : b }); }, k = [...new Set(ds.map(mot))];
  return k.length === 1 ? k[0] : k.every(x => /^A4/.test(x)) ? 'A4' : T.nhieuKho;
}
/** Mở các tệp thành một dãy trang. Trả { n, kho, ve(i, rộng) → phần tử, tiLe(i), trong(i), dong() }; n = 0 khi loại tệp này chưa xem được */
export async function moTep(ds, { mk } = {}) {
  const loai = laAnh(ds[0]) ? 'anh' : duoi(ds[0]);
  if (loai === 'pdf') {
    const D = await import('./doc-pdf.js'), pdf = await D.moPdf(await ds[0].arrayBuffer(), mk), kho = []; for (let i = 0; i < pdf.numPages; i++) { const v = (await pdf.getPage(i + 1)).getViewport({ scale: 1 }); kho.push([v.width, v.height]); }
    return { loai, pdf, n: pdf.numPages, kho: tenKho(kho), khoTrang: kho, tiLe: i => kho[i][1] / kho[i][0], ve: async (i, rong) => (await D.veTrang(pdf, i, { rong, toiDa: 3600 })).c, trong: async i => { const { c } = await D.veTrang(pdf, i, { rong: 90 }), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let k = 0; for (let j = 0; j < d.length; j += 4) if (d[j] + d[j + 1] + d[j + 2] < 600) k++; c.width = c.height = 1; return k < d.length / 4 * 0.0012; }, dong: () => pdf.destroy() };
  }
  if (loai === 'anh') {
    const url = ds.map(() => ''), ti = ds.map(() => 1.414), mo = async i => { url[i] = url[i] || URL.createObjectURL(ds[i]); const a = new Image(); a.src = url[i]; a.alt = ''; await a.decode(); ti[i] = a.naturalHeight / a.naturalWidth; return a; }; await mo(0); return { loai, n: ds.length, kho: '', tiLe: i => ti[i], ve: mo, trong: null, dong: () => url.forEach(u => u && URL.revokeObjectURL(u)) };
  }
  if (['docx', 'xlsx', 'pptx'].includes(loai)) {
    const O = await import('./doc-office.js'), buf = await ds[0].arrayBuffer(), r = loai === 'docx' ? await O.trangDocx(buf) : loai === 'xlsx' ? await O.trangXlsx(buf) : await O.trangPptx(buf); if (!r) return { loai, n: 0, kho: '' , dong() {} };
    if (r.anh) return Object.assign(await moTep(r.anh.map((b, i) => new File([b], i + '.jpg', { type: 'image/jpeg' }))), { loai, kho: '' });
    return { loai, n: r.trang.length, bang: r.bang, W: r.W, H: r.H, trang: r.trang, kho: loai === 'xlsx' ? '' : tenKho([[r.W * .75, r.H * .75]]), tiLe: () => r.H / r.W, ve: async i => { const o = the('div', 'to-co'), t = r.trang[i].cloneNode(true); o.append(t); o.co = rong => { t.style.transform = 'scale(' + rong / r.W + ')'; }; return o; }, trong: null, dong() {} };
  }
  return { loai, n: 0, kho: '', dong() {} };
}

/** Khung lật trang. doi(i): gọi khi sang trang khác */
export function khungLat(o, N0, { i = 0, doi = () => {}, veDau, ngang } = {}) {
  let N = N0, s = 1, x = 0, y = 0, W = 1, H = 1, dx = 0, song = true, hVe = 0; const giu = new Map();
  o.classList.add('khung-lat'); o.innerHTML = '<div class="day-to"></div><button class="nut-lat truoc" data-lat="-1" aria-label="' + T.trangTruoc + '">' + hinh('lui', 24, 2) + '</button><button class="nut-lat ke-tiep" data-lat="1" aria-label="' + T.trangSau + '">' + hinh('lui', 24, 2) + '</button><span class="so-to" aria-live="polite"></span>';
  const day = o.querySelector('.day-to'), so = o.querySelector('.so-to'), [bTruoc, bSau] = o.querySelectorAll('.nut-lat');
  const vua = k => { const t = N.tiLe(k); if (ngang) { const w = Math.min(W - 46, 760); return [w, w * t]; } const le = N.n > 1 ? 60 : 32, w = Math.min(W - le, (H - 28) / t, 900); return [w, w * t]; };
  const kep = () => { const [w, h] = vua(i), mx = Math.max(0, (w * s - W) / 2 + (s > 1 ? 12 : 0)), my = Math.max(0, (h * s - H) / 2 + (s > 1 || ngang ? 12 : 0)); x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y)); };
  const dat = muot => { day.classList.toggle('muot', !!muot); day.style.transform = 'translateX(' + (-i * W + dx) + 'px)'; const t = giu.get(i); if (t) { t.o.classList.toggle('muot', !!muot); t.o.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')'; } o.classList.toggle('dang-phong', s > 1); };
  function o1(k) {
    let t = giu.get(k); if (t) return t; const v = the('div', 'cho-to'), p = the('div', 'to-giay xam'); v.append(p); v.style.left = k * 100 + '%'; day.append(v); t = { v, o: p, rong: 0, w: 0 }; giu.set(k, t); return t;
  }
  const coTo = k => { const t = giu.get(k); if (!t) return; const [w, h] = vua(k); t.o.style.width = w + 'px'; t.o.style.height = h + 'px'; t.w = w; const c = t.o.querySelector('.to-co'); if (c) c.co(w); };
  async function ve1(k, nang) {                                      // vẽ trang k; nang: vẽ lại nét hơn khi đang phóng
    const t = o1(k), Nn = N, rong = Math.round(Math.min(2400, vua(k)[0] * Math.min(2, devicePixelRatio || 1) * (nang ? s : 1))); coTo(k); if (t.dang || t.rong >= rong && t.N === Nn || t.rong && t.N === Nn && Nn.loai !== 'pdf') return; t.dang = true;
    try { const e = await Nn.ve(k, rong); if (!song || Nn !== N || giu.get(k) !== t) { if (e.getContext) e.width = e.height = 1; return; } const cu = t.o.firstChild; t.o.replaceChildren(e); t.o.classList.remove('xam'); if (cu && cu.getContext) cu.width = cu.height = 1; e.setAttribute('role', 'img'); e.setAttribute('aria-label', dien(T.trangSo, { n: k + 1 })); t.rong = rong; t.N = Nn; coTo(k); if (k === i) o.dataset.ve = i + 1; if (veDau) { const f = veDau; veDau = null; f(); } }
    catch (e) { if (song && Nn === N) { t.o.classList.remove('xam'); if (veDau) { const f = veDau; veDau = null; f(); } } } finally { t.dang = false; }
  }
  async function quanh() { const l = i; await ve1(l, s > 1); const t0 = giu.get(l); if (song && l === i && t0 && t0.rong) o.dataset.ve = l + 1; for (const k of [l + 1, l - 1]) if (song && l === i && k >= 0 && k < N.n && !(giu.get(k) && giu.get(k).N === N)) { await new Promise(r => setTimeout(r, 700)); await new Promise(r => window.requestIdleCallback ? requestIdleCallback(r, { timeout: 1500 }) : r()); if (song && l === i) await ve1(k); } for (const [k, t] of giu) if (Math.abs(k - i) > 1) { const c = t.o.firstChild; if (c && c.getContext) c.width = c.height = 1; t.v.remove(); giu.delete(k); } }
  const nhan = () => { so.textContent = i + 1 + '/' + N.n; so.hidden = N.n < 2; bTruoc.hidden = bSau.hidden = N.n < 2; bTruoc.disabled = !i; bSau.disabled = i === N.n - 1; };
  function den(k, muot = true) { k = Math.max(0, Math.min(N.n - 1, k)); const doiTrang = k !== i, cu = giu.get(i); if (doiTrang && cu) cu.o.style.transform = ''; i = k; s = 1; x = dx = 0; y = ngang ? 1e5 : 0; if (ngang) { o1(i); kep(); } o1(i); coTo(i); dat(muot); nhan(); quanh(); if (doiTrang) doi(i); }
  const phong = (k, cx = 0, cy = 0) => { k = Math.max(1, Math.min(4, k)); x = cx - (cx - x) * k / s; y = cy - (cy - y) * k / s; s = k; if (s < 1.05) { s = 1; x = 0; if (!ngang) y = 0; } kep(); clearTimeout(hVe); hVe = setTimeout(() => { if (song && s > 1) ve1(i, true); }, 180); };

  /* ---------- ngón tay ---------- */
  const ngon = new Map(); let g = null, chamTruoc = [0, 0, 0]; const giuaK = e => { const r = o.getBoundingClientRect(); return [e[0] - r.left - W / 2, e[1] - r.top - H / 2]; };
  o.addEventListener('pointerdown', e => { if (e.button || e.target.closest('button')) return; o.setPointerCapture(e.pointerId); ngon.set(e.pointerId, [e.clientX, e.clientY]); batDau(e); });
  function batDau(e) { const p = [...ngon.values()]; if (p.length === 1) g = { a: p[0].slice(), x, y, t: performance.now(), xa: 0 }; else if (p.length === 2) { const m = giuaK([(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2]); g = { d: Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), s, x, y, m, hai: true }; dx = 0; } }
  o.addEventListener('pointermove', e => {
    if (!ngon.has(e.pointerId) || !g) return; ngon.set(e.pointerId, [e.clientX, e.clientY]); const p = [...ngon.values()];
    if (g.hai && p.length > 1) { const m = giuaK([(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2]), k = Math.max(1, Math.min(4, g.s * Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) / g.d)); x = m[0] - (g.m[0] - g.x) * k / g.s; y = m[1] - (g.m[1] - g.y) * k / g.s; s = k; kep(); return dat(); }
    if (g.hai) return; const a = p[0][0] - g.a[0], b = p[0][1] - g.a[1]; g.xa = Math.max(g.xa, Math.hypot(a, b)); if (s > 1) { x = g.x + a; y = g.y + b; kep(); } else if (ngang && (g.doc || g.xa > 6 && !g.nga && Math.abs(b) > Math.abs(a))) { g.doc = true; y = g.y + b; kep(); } else { if (g.xa > 6) g.nga = true; dx = (!i && a > 0 || i === N.n - 1 && a < 0) ? a / 3 : a; } dat();
  });
  const het = e => {
    if (!ngon.delete(e.pointerId) || !g) return; if (g.hai) { phong(s); dat(true); if (ngon.size) batDau(e); else g = null; return; } const G = g, ms = performance.now() - G.t; g = null; if (e.type === 'pointercancel') { dx = 0; return dat(true); }
    if (G.xa < 9 && ms < 350) { dx = 0; const n = performance.now(), hai = n - chamTruoc[0] < 340 && Math.hypot(e.clientX - chamTruoc[1], e.clientY - chamTruoc[2]) < 40; chamTruoc = hai ? [0, 0, 0] : [n, e.clientX, e.clientY]; if (hai) { const c = giuaK([e.clientX, e.clientY]); phong(s > 1 ? 1 : 2.5, c[0], c[1]); } return dat(true); }
    if (s > 1) { phong(s); return; } const q = dx; dx = 0; if (Math.abs(q) > W * .18 || Math.abs(q) > 30 && Math.abs(q) / ms > .4) den(i + (q < 0 ? 1 : -1)); else dat(true);
  };
  o.addEventListener('pointerup', het); o.addEventListener('pointercancel', het);
  o.addEventListener('wheel', e => { if (!e.ctrlKey && s === 1 && !ngang) return; e.preventDefault(); const c = giuaK([e.clientX, e.clientY]); if (e.ctrlKey) phong(s * (e.deltaY < 0 ? 1.15 : .87), c[0], c[1]); else { x -= e.deltaX; y -= e.deltaY; kep(); } dat(); }, { passive: false });
  o.addEventListener('click', e => { const b = e.target.closest('[data-lat]'); if (b) den(i + +b.dataset.lat); });
  o.tabIndex = 0; o.setAttribute('role', 'group'); o.setAttribute('aria-label', T.khungXem); o.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) den(i + k); });
  const doCo = () => { const w = o.clientWidth, h = o.clientHeight; if (!w || w === W && h === H) return; W = w; H = h; for (const k of giu.keys()) coTo(k); kep(); dat(); quanh(); }, r = new ResizeObserver(doCo); r.observe(o); W = o.clientWidth || 390; H = o.clientHeight || 480; i = Math.min(i, N.n - 1); den(i, false);
  /** Khoanh đỏ một vùng trên trang k. tim(tờ) trả các phần tử thuộc vùng đó; kéo trang để vùng nằm trong tầm mắt */
  async function vung(k, tim) {
    if (k !== i) den(k); const t = giu.get(k); for (let n = 0; n < 60 && song && !(t.rong && t.o.querySelector('.to-co')); n++) await new Promise(r => setTimeout(r, 30)); if (!song || giu.get(k) !== t) return; const ds = tim(t.o.querySelector('.to-word')) || []; let v = t.o.querySelector('.khung-vung'); if (!ds.length) { if (v) v.remove(); return; }
    const g0 = t.o.getBoundingClientRect(), r = ds.map(e => e.getBoundingClientRect()).filter(b => b.width && b.height), x0 = Math.min(...r.map(b => b.left)), y0 = Math.min(...r.map(b => b.top)), x1 = Math.max(...r.map(b => b.right)), y1 = Math.max(...r.map(b => b.bottom)); if (!v) { v = the('i', 'khung-vung'); t.o.append(v); }
    const a = (x0 - g0.left) / s - 6, b = (y0 - g0.top) / s - 5, w = (x1 - x0) / s + 12, h = Math.min((y1 - y0) / s + 10, vua(k)[1] - b - 2); Object.assign(v.style, { transform: 'translate(' + a + 'px,' + b + 'px)', width: w + 'px', height: h + 'px' }); if (ngang) { y = vua(k)[1] / 2 - b - Math.min(h, H * .8) / 2; kep(); dat(true); }
  }
  return { o, den, vung, get i() { return i; }, get tiLePhong() { return s; }, /** Đổi sang tệp khác, giữ nguyên trang và chỗ đang phóng */ thay(n) { N = n; const [a, b, c] = [s, x, y]; if (i > N.n - 1) return den(N.n - 1, false); for (const t of giu.values()) t.rong = 0; [s, x, y] = [a, b, c]; nhan(); quanh(); }, thoi() { song = false; clearTimeout(hVe); r.disconnect(); for (const t of giu.values()) { const c = t.o.firstChild; if (c && c.getContext) c.width = c.height = 1; } giu.clear(); } };
}
