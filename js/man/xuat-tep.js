/* Màn Xuất tệp: mở ra là thấy ngay chính tệp sẽ gửi (màn 12). Tệp bắt đầu tạo từ lúc mở màn; đổi mục đích hay tùy chọn thì tệp và hình xem trước đổi theo.
 * Địa chỉ: #/xuat-tep hoặc #/xuat-tep/word */
import { CHU, dien } from '../chu.js';
import { S, baoLoi, hoi, veLui, nghi, thayCho, viecThem } from '../khung.js';
import { CO } from '../co.js';
import { THU } from '../khuon.js';
import { suaHoSo, theoDoi, trangMo, urlThu } from '../du-lieu.js';
import { lapXuat, dongGoi, DU_NET } from '../xuat.js';
import { tat } from '../may.js';
import { nang } from '../gui-tep.js';
import { luongTep, sangMay } from '../luong-tep.js';
import { oMatKhau, xetMatKhau } from '../mat-khau.js';
const T = CHU.xuatTep, X = CHU.xemTep;
export const can = () => S.hs && S.hs.trang.length;
const conDoc = () => S.hs.trang.some(t => t.moi || t.phan.some(p => p.cho));
export function ve(o, [dau]) {
  if (CO.word && dau === 'word') { let bo = () => {}, het = false; import('../xuat-word.js').then(W => W.xuatWord(o, () => !het)).then(f => { bo = f; if (het) f(); }).catch(baoLoi); o.innerHTML = '<h1 class="an-chu" tabindex="-1">' + T.word + '</h1><div class="dang-dung"><div class="to-giay xam co-vet"><i class="vet-lam"><u></u></i></div><p>' + CHU.xemTep.dangTao + '</p></div>'; return () => { het = true; bo(); }; }
  let song = true, daLam = 0; const hs = S.hs.id, may = lapXuat(() => S.hs && S.hs.id === hs ? S.hs.trang : [], { doi: () => { if (song && L) { L.veMuc(); o.dataset.net = (may.net() || []).map(d => d.dpi).join(); o.dataset.xong = may.daXong(); } } }), chon = { loai: 'pdf', danhSo: false, timChu: false, mk: '' }, N1 = () => import('../nhan-chu.js');
  async function lam(tien, con) {
    while (conDoc()) { tien({ buoc: 0, cau: T.choXuLy }); await nghi(120); con(); } const ds0 = S.hs.trang, san0 = may.daXong(), t0 = performance.now(); let chu = null;
    if (chon.timChu && chon.loai === 'pdf') { const N = await N1(); try { chu = await N.docHet(ds0, (n, v) => tien({ buoc: 0, cau: dien(CHU.nhanDang.dangDoc, { n: Math.min(n + 1, ds0.length), tong: ds0.length }), k: (n + v) / ds0.length, n, tong: ds0.length, anh: (ds0[n] || ds0[0]).id })); } finally { N.dongMay(); } con(); }
    const ds = await may.du((n, tong) => tien({ buoc: 0, cau: dien(may.chuyen ? T.dangXuatCham : T.dangXuat, { n: Math.min(n + 1, tong), tong }), k: n / tong, n, tong, anh: (ds0[n] || ds0[tong - 1]).id })); con();
    tien({ buoc: 1, cau: chon.mk ? T.dangKhoa : undefined }); const { moiChu } = chu ? await import('../bo-cuc.js') : {}, ten = S.hs.ten, tep = await dongGoi(chu ? ds.map((d, i) => Object.assign({ chu: moiChu(chu[i].khoi) }, d)) : ds, { ten, loai: chon.loai, danhSo: chon.loai === 'pdf' && chon.danhSo, matKhau: chon.loai === 'pdf' ? chon.mk : '', tenTrang: n => dien(T.trangAnh, { ten, n }) }); con();
    daLam = ds.length; o.dataset.xuat = [ds.length, Math.round(performance.now() - t0), san0, may.motLuong ? 1 : 2].join('|'); return { ten, tep, mk: chon.loai === 'pdf' ? chon.mk : '' };
  }
  /** Độ nét chỉ nhắc khi lưu hồ sơ hoặc in, một lần cho cả hồ sơ, không kể lể từng trang */
  function kiem(kq, N, muc) {
    const net = may.net() || [], it = net.length ? net.reduce((a, b) => b.dpi < a.dpi ? b : a) : null, mo = S.hs.trang.findIndex(trangMo), ra = [];
    if (muc === 'gui') ra.push({ ok: true, chu: dien(X.khongLink, { ten: chon.loai === 'anh' ? CHU.chuyenDoi.anhThuong : T.pdf }) }); else if (it) { const du = it.dpi >= DU_NET, mau = S.hs.trang.every(t => t.loc === 'mau' || t.loc === 'goc'); ra.push(du ? { ok: true, chu: muc === 'in' ? X.inDung : dien(mau ? X.duNetMau : X.duNet, { n: DU_NET }) } : { ok: false, chu: dien(muc === 'in' ? X.netIn : X.netLuu, { net: it.dpi }), trang: it.n - 1, nut: { chu: dien(T.chupLai, { n: it.n }), href: '#/chup/1/thay/' + it.id + '/net' } }); }
    if (mo >= 0) ra.push({ ok: false, chu: dien(X.trangMo, { n: mo + 1 }), trang: mo }); if (chon.mk) ra.push({ ok: true, chu: X.coKhoa }); return ra;
  }
  async function tuyChon() {
    const o1 = (k, chu, bat) => '<label class="chon"><span>' + chu + '</span><input type="checkbox" name="' + k + '"' + (bat ? ' checked' : '') + '></label>', N = await N1(); let thieu = 0, loai = chon.loai; for (const t of S.hs.trang) if (!await N.chuTrang(t)) thieu++; const coBo = await N.daTai(), can = thieu ? dien(T.canDoc, { n: thieu }) + (coBo ? '' : ' ' + dien(CHU.nhanDang.lanDau, { n: nang(N.NANG_TAI) })) : '';
    const LOAI = [['pdf', T.pdf], ['anh', T.anh], ...(CO.word ? [['word', T.word]] : [])], bam = e => { const h = document.querySelector('.hop'); if (!h) return; const b = e.target.closest('[data-t]'); if (b) { loai = b.dataset.t; h.querySelectorAll('[data-t]').forEach(x => x.setAttribute('aria-pressed', x === b)); } const m = h.querySelector('[name=khoa]'), c = h.querySelector('[name=timChu]'); h.querySelector('.chi-pdf').hidden = loai !== 'pdf'; h.querySelector('.o-khoa').hidden = !m.checked; h.querySelector('.can-doc').hidden = !can || !c.checked; }; document.addEventListener('click', bam);
    let moi = null; const r = await hoi(X.tuyChon, { nut: CHU.chung.xong, nham: true, xet: h => { const k = n => h.querySelector('[name=' + n + ']').checked; moi = { loai, danhSo: k('danhSo'), timChu: k('timChu'), mk: '' }; if (loai === 'pdf' && k('khoa')) { const x = xetMatKhau(h.querySelector('.o-khoa')); if (x.sai) { x.o.focus(); return x.sai; } moi.mk = x.mk; } return ''; },
      than: '<div class="doan" role="group" aria-label="' + T.loaiTep + '">' + LOAI.map(l => '<button type="button" data-t="' + l[0] + '" aria-pressed="' + (l[0] === loai) + '">' + l[1] + '</button>').join('') + '</div><div class="chi-pdf"' + (loai === 'pdf' ? '' : ' hidden') + '><div class="ke">' + o1('timChu', T.timChu, chon.timChu) + '<p class="nho mo-nhat can-doc" hidden>' + can + '</p>' + o1('danhSo', T.danhSo, chon.danhSo) + o1('khoa', T.matKhau + THU, !!chon.mk) + '</div><div class="o-khoa"' + (chon.mk ? '' : ' hidden') + '>' + oMatKhau() + '</div></div><p class="mo-nhat nho">' + T.phapLy + '</p>' });
    document.removeEventListener('click', bam); if (r !== true || !moi || !song) return false; if (moi.loai === 'word') { thayCho('xuat-tep/word'); return false; }
    if (moi.loai === 'pdf' && moi.timChu && !chon.timChu) { const ds = []; for (const t of S.hs.trang) if (!await N.chuTrang(t)) ds.push(t); if (ds.length && !await (await import('../hoi-mo.js')).hoiMo(ds) || !song) return false; }
    const doi = JSON.stringify(moi) !== JSON.stringify(chon); Object.assign(chon, moi); return doi;
  }
  /** Trang trắng: xem trên ảnh nhỏ đã có sẵn, khỏi giải nén lại cả tệp. Số trang tệp khác số trang hồ sơ thì trả null để đọc từ chính tệp */
  async function trangTrang(i, n) {
    if (chon.loai !== 'pdf' || S.hs.trang.length !== n) return null; const u = await urlThu(S.hs.trang[i].id); if (!u) return null; const a = new Image(); a.src = u; await a.decode(); const c = document.createElement('canvas'); c.width = 90; c.height = Math.max(1, Math.round(90 * a.naturalHeight / a.naturalWidth)); const x = c.getContext('2d'); x.drawImage(a, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height).data; let k = 0; for (let j = 0; j < d.length; j += 4) if (d[j] + d[j + 1] + d[j + 2] < 600) k++; return k < d.length / 4 * 0.0012;
  }
  const soMuc = m => { const n = may.nang(m); return !n ? T.dangTinh : n.dung ? nang(n.byte) : dien(T.khoang, { n: nang(n.byte) }); };
  let L = null; L = luongTep(o, {
    ten: S.hs.ten, doiTen: async t => { await suaHoSo(h => { h.ten = t; }); return 'lam-lai'; }, lam, buoc: [X.bLamNet, X.bGhep, X.bKiem], dung: async () => { may.dungLai(); tat('pdf'); (await N1()).dongMay(); }, muc: [['luu', T.luuHoSo], ['gui', T.guiZalo], ['in', T.inGiay]].map(([k, chu]) => ({ k, chu, phu: () => soMuc(k) })), mucDau: may.muc, chonMuc: m => may.chon(m), tuyChon, kiem, trong: trangTrang, ghiChu: T.phapLy, lui: () => veLui(),
    tiep: () => [...(CO.guiMay ? [{ chu: T.guiMay, hinh: 'mayTinh', lam: sangMay }] : []), ...(CO.word ? [{ chu: X.themWord, hinh: 'nhanDang', lam: () => { location.hash = '#/xuat-tep/word'; } }] : [])], khac: { chu: X.quetMoi, lam: () => { location.hash = '#/chup/0/moi'; } }
  }); /* Còn ảnh đang thêm dở mà đã mở xem trước: thêm xong thì làm lại tệp cho đủ trang */
  const thoi = theoDoi(() => { if (!S.hs) return; may.tiep(); if (daLam && !conDoc() && !viecThem.dang && o.dataset.tep === 'xem' && !L.dangLam && S.hs.trang.length !== daLam) { daLam = 0; L.lamLai(); } }); return () => { song = false; may.thoi(); thoi(); L.dong(); };
}
