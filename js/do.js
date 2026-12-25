/* Bảng đo để thử trên máy thật, chỉ tải khi địa chỉ có ?do=1. Số nằm trong bộ nhớ của trang, không lưu, không gửi đi đâu.
 * Màn chụp ghi sẵn số vào thuộc tính data-may, data-nhip, data-xu-ly; tệp này chỉ đọc lại. */
import { CHU, dien } from './chu.js';
const T = CHU.bangDo, so = (v, l = 2) => v.toFixed(l).replace('.', ',');
export function bangDo(mo) {
  const o = document.createElement('aside'); o.id = 'bang-do'; o.setAttribute('aria-label', T.tieuDe);
  o.innerHTML = '<h2>' + T.tieuDe + '</h2><dl>' + [['mo', T.mo], ['may', T.may], ['mep', T.doMep], ['sach', T.sach], ['khung', T.khung]].map(d => '<dt>' + d[1] + '</dt><dd data-d="' + d[0] + '">' + T.chua + '</dd>').join('') + '</dl><p>' + T.ghiChu + '</p><div><button data-v="lai">' + T.doLai + '</button><button data-v="gon">' + T.thuGon + '</button></div>';
  document.body.append(o); const d = k => o.querySelector('[data-d=' + k + ']'), ghi = (k, chu) => { if (d(k).textContent !== chu) d(k).textContent = chu; };
  let moc = [], lau = 0, khung = 0;

  new MutationObserver(ds => ds.forEach(m => {
    const e = m.target.dataset; if (m.attributeName === 'data-nhip') moc.push(performance.now());
    if (m.attributeName === 'data-may') { const [r, c] = e.may.split('@')[0].split('x'); ghi('may', dien(T.maySo, { rong: r, cao: c })); }
    if (m.attributeName === 'data-xu-ly') { const v = +e.xuLy / 1000; lau = Math.max(lau, v); ghi('sach', dien(T.sachSo, { n: so(v), lau: so(lau) })); }
  })).observe(document.getElementById('cho'), { subtree: true, attributes: true, attributeFilter: ['data-may', 'data-nhip', 'data-xu-ly'] });
  // số giữ lại khi rời màn chụp, để chụp màn hình ở đâu cũng đủ
  setInterval(() => {
    const hinh = performance.getEntriesByName('first-contentful-paint')[0]; ghi('mo', dien(T.moSo, { n: so(mo / 1000), hinh: hinh ? so(hinh.startTime / 1000) : T.chua }));
    const n = performance.now(); moc = moc.filter(t => n - t < 3000); if (moc.length > 3) ghi('mep', dien(T.doMepSo, { n: so((moc.length - 1) * 1000 / (moc[moc.length - 1] - moc[0]), 1) }));
  }, 500);

  /* Khựng: khoảng trống giữa hai khung hình liên tiếp. Safari không có longtask nên đo bằng cách này.
   * Bỏ qua lúc trang bị ẩn hoặc vừa hiện lại; bảng hỏi quyền, bảng chọn ảnh của máy có thể bị tính vào, khi đó bấm Đo lại. */
  let truoc = 0; const nhip = t => { if (truoc && !document.hidden && t - truoc > khung) { khung = t - truoc; const h = document.querySelector('#cho h1'); ghi('khung', dien(T.khungSo, { n: Math.round(khung), man: h ? h.textContent : '' })); } truoc = t; requestAnimationFrame(nhip); }; requestAnimationFrame(nhip);
  document.addEventListener('visibilitychange', () => { truoc = 0; });
  o.addEventListener('click', e => { const v = e.target.dataset.v; if (v === 'lai') { khung = lau = 0; moc = []; truoc = 0; ['mep', 'sach', 'khung'].forEach(k => ghi(k, T.chua)); } else if (v === 'gon') e.target.textContent = o.classList.toggle('gon') ? T.moRa : T.thuGon; });
}
