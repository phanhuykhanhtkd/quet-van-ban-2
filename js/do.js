/* Bảng đo để thử trên máy thật, chỉ tải khi địa chỉ có ?do=1. Số nằm trong bộ nhớ của trang, không lưu, không gửi đi đâu.
 * Màn chụp ghi sẵn số vào thuộc tính data-may, data-nhip, data-xu-ly, màn xuất tệp ghi data-xuat; tệp này chỉ đọc lại. */
import { CHU, dien } from './chu.js';
import { S } from './du-lieu.js';
import { lapXuat, dongGoi } from './xuat.js';
import { nang } from './gui-tep.js';
const T = CHU.bangDo, so = (v, l = 2) => v.toFixed(l).replace('.', ',');
export function bangDo(mo) {
  const o = document.createElement('aside'); o.id = 'bang-do'; o.setAttribute('aria-label', T.tieuDe);
  o.innerHTML = '<h2>' + T.tieuDe + '</h2><dl>' + [['mo', T.mo], ['may', T.may], ['mep', T.doMep], ['sach', T.sach], ['khung', T.khung], ['xuat', T.xuat], ['dau', T.xuatDau], ['net', T.net], ['sap', T.sap]].map(d => '<dt>' + d[1] + '</dt><dd data-d="' + d[0] + '">' + T.chua + '</dd>').join('') + '</dl><p>' + T.ghiChu + '</p><div><button data-v="lai">' + T.doLai + '</button><button data-v="xuat">' + T.doXuat + '</button><button data-v="gon">' + T.thuGon + '</button></div>';
  document.body.append(o); const d = k => o.querySelector('[data-d=' + k + ']'), ghi = (k, chu) => { if (d(k).textContent !== chu) d(k).textContent = chu; };
  let moc = [], lau = 0, khung = 0;
  /* Trang tự tải lại: khi rời trang bình thường, trình duyệt luôn báo pagehide và dấu được gỡ. Còn dấu lúc mở lên nghĩa là lần trước trang chết đột ngột.
   * Dấu nằm trong phiên của thẻ này, đóng thẻ là hết. */
  const KS = 'qv2-do-song', docS = () => { try { return JSON.parse(sessionStorage.getItem(KS)) || {}; } catch (e) { return {}; } }, ghiS = x => { try { sessionStorage.setItem(KS, JSON.stringify(x)); } catch (e) { /* không có chỗ ghi thì thôi */ } }, tenMan = () => { const h = document.querySelector('#cho h1'); return h ? h.textContent : ''; };
  const s0 = docS(); if (s0.song) { s0.n = (s0.n || 0) + 1; s0.cuoi = { luc: s0.song, man: s0.man, an: s0.an }; } const veSap = () => { const c = s0.cuoi; ghi('sap', c ? dien(c.an ? T.sapNen : T.sapSo, { n: s0.n, gio: new Date(c.luc).toLocaleTimeString('vi-VN'), man: c.man }) : T.sapChua); d('sap').classList.toggle('xau', !!c); };
  let roi = false; const danhDau = () => { if (!roi) ghiS({ n: s0.n, cuoi: s0.cuoi, song: Date.now(), man: tenMan(), an: document.hidden }); }; danhDau(); veSap(); setInterval(danhDau, 1000); document.addEventListener('visibilitychange', danhDau); addEventListener('hashchange', () => setTimeout(danhDau, 100));
  addEventListener('pagehide', () => { roi = true; ghiS({ n: s0.n, cuoi: s0.cuoi }); }); addEventListener('pageshow', () => { roi = false; danhDau(); });

  new MutationObserver(ds => ds.forEach(m => {
    const e = m.target.dataset; if (m.attributeName === 'data-nhip') moc.push(performance.now());
    if (m.attributeName === 'data-may') { const [r, c] = e.may.split('@')[0].split('x'); ghi('may', dien(T.maySo, { rong: r, cao: c })); }
    if (m.attributeName === 'data-xuat') { const [n, ms, san, luong] = e.xuat.split('|'); ghi('xuat', dien(T.xuatSo, { n, giay: so(ms / 1000, 1), san, luong })); }
    if (m.attributeName === 'data-net' && e.net) ghi('net', e.net.split(',').map((net, i) => dien(T.netSo, { n: i + 1, net })).join(', '));
    if (m.attributeName === 'data-xu-ly') { const v = +e.xuLy / 1000; lau = Math.max(lau, v); ghi('sach', dien(T.sachSo, { n: so(v), lau: so(lau) })); }
  })).observe(document.getElementById('cho'), { subtree: true, attributes: true, attributeFilter: ['data-may', 'data-nhip', 'data-xu-ly', 'data-xuat', 'data-net'] });
  // số giữ lại khi rời màn chụp, để chụp màn hình ở đâu cũng đủ
  setInterval(() => {
    const hinh = performance.getEntriesByName('first-contentful-paint')[0]; ghi('mo', dien(T.moSo, { n: so(mo / 1000), hinh: hinh ? so(hinh.startTime / 1000) : T.chua }));
    const n = performance.now(); moc = moc.filter(t => n - t < 3000); if (moc.length > 3) ghi('mep', dien(T.doMepSo, { n: so((moc.length - 1) * 1000 / (moc[moc.length - 1] - moc[0]), 1) }));
  }, 500);

  /* Khựng: khoảng trống giữa hai khung hình liên tiếp. Safari không có longtask nên đo bằng cách này.
   * Bỏ qua lúc trang bị ẩn hoặc vừa hiện lại; bảng hỏi quyền, bảng chọn ảnh của máy có thể bị tính vào, khi đó bấm Đo lại. */
  let truoc = 0; const nhip = t => { if (truoc && !document.hidden && t - truoc > khung) { khung = t - truoc; const h = document.querySelector('#cho h1'); ghi('khung', dien(T.khungSo, { n: Math.round(khung), man: h ? h.textContent : '' })); } truoc = t; requestAnimationFrame(nhip); }; requestAnimationFrame(nhip);
  document.addEventListener('visibilitychange', () => { truoc = 0; });
  /* Xuất lại từ đầu, không dùng trang làm sẵn, theo mục đích đang chọn. Chỉ đo, không tạo tệp tải về */
  let dangDo = false; async function xuatDau() {
    const m = document.querySelector('.man-xuat-tep'), i = document.querySelector('.muc-dich [aria-pressed=true]'); if (dangDo) return; if (!m || !i || !S.hs || +m.dataset.xong < S.hs.trang.length) return ghi('dau', T.chuaDo); dangDo = true; ghi('dau', T.dangDo);
    const M = lapXuat(() => S.hs ? S.hs.trang : [], { nen: false, muc: i.dataset.m }), t0 = performance.now();
    try { const ds = await M.du(() => {}), [f] = await dongGoi(ds, { ten: T.tieuDe }); ghi('dau', dien(T.xuatDauSo, { n: ds.length, giay: so((performance.now() - t0) / 1000, 1), nang: nang(f.size), luong: M.motLuong ? 1 : 2 })); } catch (e) { ghi('dau', CHU.loi.chung); } M.thoi(); dangDo = false;
  }
  o.addEventListener('click', e => { const v = e.target.dataset.v; if (v === 'lai') { khung = lau = 0; moc = []; truoc = 0; ['mep', 'sach', 'khung', 'xuat', 'dau'].forEach(k => ghi(k, T.chua)); } else if (v === 'xuat') xuatDau(); else if (v === 'gon') e.target.textContent = o.classList.toggle('gon') ? T.moRa : T.thuGon; });
}
