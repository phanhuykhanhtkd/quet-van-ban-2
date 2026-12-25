/* Màn Tài liệu: tìm theo tên và theo chữ đã nhận dạng (không cần gõ dấu), sao lưu, khôi phục tài liệu đã xóa trong 30 ngày. */
import { CHU, dien } from '../chu.js';
import { hinh } from '../hinh.js';
import { S, conDo, chon, theoDoi, ganThu, suaHoSo, xoaHoSo, luc, daXoa, conNgay, khoiPhuc, xoaHan } from '../du-lieu.js';
import { CO } from '../co.js';
import { sach, hoi, bao, baoLoi } from '../khung.js';
import { chiaSeKq, luuTep } from '../gui-tep.js';
const T = CHU.taiLieu, LOAI = [T.tatCa, T.congVan, T.bienBan, T.hoaDon], daLuu = h => (h.saoLuu || 0) >= h.sua;
const khongDau = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
const thuoc = (h, i) => !i || khongDau(h.ten).includes(khongDau(LOAI[i])) || i === 1 && h.loai === 'cong-van' && !khongDau(h.ten).includes(khongDau(T.bienBan)) || i === 3 && h.loai === 'hoa-don';
export function ve(o) {
  let loai = 0, song = true, chu = null, dangDoc = false, moXoa = false, luuDo = null, dungLuu = null;
  o.innerHTML = '<div class="cuon"><h1 tabindex="-1">' + T.tieuDe + '</h1><label class="o-tim">' + hinh('tim', 20, 2) + '<input type="search" aria-label="' + T.tim + '" placeholder="' + T.goiY + '" autocomplete="off" enterkeyhint="search"></label>' +
    '<div class="loc" role="group" aria-label="' + T.loc + '">' + LOAI.map((l, i) => '<button data-l="' + i + '">' + l + '</button>').join('') + '</div><div class="nhac cot"><p role="status"></p><button data-sao></button></div><div class="ds"></div><div class="da-xoa"></div></div>';
  const tim = o.querySelector('input'), ds = o.querySelector('.ds'), nhac = o.querySelector('.nhac'), bo = o.querySelector('.da-xoa');
  /** Chữ của mọi trang, đọc một lần khi bắt đầu tìm: mã trang → { goc, tim } */
  async function docChuTrang() { if (chu || dangDoc) return; dangDoc = true; try { const [K, B] = await Promise.all([import('../kho-chu.js'), import('../bo-cuc.js')]), m = new Map(); for (const [id, c] of await K.moiTrang()) { const goc = B.chuThuan(c.khoi).replace(/\s+/g, ' '); m.set(id, { goc, tim: khongDau(goc) }); } chu = m; if (song) ve1(); } catch (e) { chu = new Map(); } dangDoc = false; }
  /** Chỗ khớp trong nội dung: { n: số trang, doan: đoạn chữ quanh chỗ khớp } */
  function khop(h, g) { if (g.length < 2 || !chu) return null; for (const [i, t] of h.trang.entries()) { const c = chu.get(t.id), v = c ? c.tim.indexOf(g) : -1; if (v < 0) continue; const d = Math.max(0, v - 24), a = d && c.goc.indexOf(' ', d) + 1 || d; return { n: i + 1, truoc: (a ? '…' : '') + c.goc.slice(Math.min(a, v), v), giua: c.goc.slice(v, v + g.length), sau: c.goc.slice(v + g.length, v + g.length + 40) + '…' }; } return null; }
  function veNhac() {
    const n = conDo().filter(h => !daLuu(h)).length; nhac.hidden = !n && !luuDo; if (dungLuu) return; const p = nhac.querySelector('p'), b = nhac.querySelector('button'); b.hidden = !CO.saoLuu;
    if (luuDo) { p.innerHTML = '<b>' + dien(T.saoLuuXong, { n: luuDo.length }) + '</b> ' + T.saoLuuCham; b.textContent = T.saoLuuChia; } else { p.innerHTML = '<b>' + dien(T.chuaSaoLuuDam, { n }) + '</b> ' + T.chuaSaoLuu; b.textContent = T.saoLuuNgay; }
  }
  function ve1() {
    const g = khongDau(tim.value.trim()).replace(/\s+/g, ' '), tat = conDo(), k = tat.filter(h => thuoc(h, loai)).map(h => [h, g && !khongDau(h.ten).includes(g) ? khop(h, g) : 1]).filter(x => x[1]), xoa = daXoa(); veNhac();
    o.querySelectorAll('[data-l]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.l === loai));
    ds.innerHTML = k.map(([h, v]) => '<div class="dong' + (v.n ? ' co-doan' : '') + '"><img data-thu="' + h.trang[0].id + '" alt=""><a href="#/sap-xep" data-hs="' + h.id + '"><strong>' + sach(h.ten) + '</strong><small>' + (v.n ? dien(T.trongTrang, { n: v.n }) + ' ' + sach(v.truoc) + '<mark>' + sach(v.giua) + '</mark>' + sach(v.sau) : dien(daLuu(h) ? T.phuDaLuu : T.phu, { n: h.trang.length, luc: luc(h.sua) })) + '</small></a><button class="nut-hinh" data-them-viec="' + h.id + '" aria-label="' + sach(dien(T.thaoTac, { ten: h.ten })) + '">' + hinh('baCham', 22) + '</button></div>').join('') || '<p class="rong-ds">' + (tat.length ? T.rong : T.trong) + '</p>'; ganThu(ds);
    bo.hidden = !xoa.length; bo.innerHTML = '<button class="nut-chu" data-mo-xoa aria-expanded="' + moXoa + '">' + dien(T.xoaGanDay, { n: xoa.length }) + '</button>' + (moXoa ? '<p class="mo-nhat nho">' + T.xoaMoTa + '</p>' + xoa.map(h => '<div class="dong xoa"><span class="gian"><strong>' + sach(h.ten) + '</strong><small>' + dien(T.conNgay, { n: conNgay(h) }) + '</small></span><button class="nut-chu" data-phuc="' + h.id + '">' + T.khoiPhuc + '</button><button class="nut-hinh" data-han="' + h.id + '" aria-label="' + sach(dien(T.xoaHanTen, { ten: h.ten })) + '">' + hinh('thung', 20) + '</button></div>').join('') : '');
  }
  async function saoLuu() {
    if (dungLuu) { dungLuu(); return; } const L = await import('../sao-luu.js');
    if (!luuDo) {
      let bam = false, dungMay = () => {}; dungLuu = () => { bam = true; dungMay(); }; const p = nhac.querySelector('p'), b = nhac.querySelector('button'); b.textContent = CHU.xuatTep.dung; let r = [];
      try { r = await L.lamTep((n, tong) => { if (bam) throw new Error('dung'); p.textContent = dien(T.dangSaoLuu, { n, tong }); }, f => { dungMay = f; }); } catch (e) { dungLuu = null; if (song) { veNhac(); e.message === 'dung' ? bao(CHU.xuatTep.daDung) : baoLoi(e); } return; }
      dungLuu = null; if (!song) return; if (!r.length) { veNhac(); return bao(CHU.xuatTep.conCho); } luuDo = r; veNhac();
    }
    const cho = luuDo, kq = await chiaSeKq(cho.map(x => x.tep)); if (kq === 'cham' || kq === 'huy') return veNhac();
    if (kq === 'khong') { const X = await import('../xuat.js'); luuTep(await X.motTep(cho.map(x => x.tep), T.tenSaoLuu)); if (!await hoi(T.hoiDaLuu, { nut: T.daCoTep })) return; }   // máy không có bảng chia sẻ: lưu tệp rồi hỏi lại, không tự cho là đã xong
    luuDo = null; await L.danhDau(cho); if (song) bao(dien(T.daSaoLuu, { n: cho.length }));
  }
  tim.addEventListener('input', () => { docChuTrang(); ve1(); }); tim.addEventListener('focus', docChuTrang);
  o.addEventListener('click', async e => {
    const c = s => e.target.closest('[data-' + s + ']'), b = c('l'), a = c('hs'), v = c('them-viec'), phuc = c('phuc'), han = c('han');
    if (b) { loai = +b.dataset.l; ve1(); } else if (a) chon(S.ds.find(h => h.id === a.dataset.hs)); else if (c('sao')) saoLuu().catch(baoLoi); else if (c('mo-xoa')) { moXoa = !moXoa; ve1(); }
    else if (phuc) { await khoiPhuc(phuc.dataset.phuc); bao(T.daKhoiPhuc); } else if (han) { const h = S.ds.find(x => x.id === han.dataset.han); if (h && await hoi(dien(T.hoiXoaHan, { ten: h.ten }), { nut: T.xoaHan })) { await xoaHan(h.id); bao(dien(T.daXoaHan, { ten: h.ten })); } }
    else if (v) {
      const h = S.ds.find(x => x.id === v.dataset.themViec); let xoa = false; const nghe = x => { if (x.target.closest('[data-xoa]')) { xoa = true; document.querySelector('.hop').close(''); } };
      document.addEventListener('click', nghe); const ten = await hoi(T.doiTen, { nhap: h.ten, nut: CHU.chung.luu, than: '<button type="button" class="nut do" data-xoa>' + hinh('thung', 20) + CHU.chung.xoa + '</button>' }); document.removeEventListener('click', nghe);
      if (xoa) { const lai = await xoaHoSo(h.id); bao(dien(T.daXoa, { ten: h.ten }), { chu: CHU.chung.hoanTac, lam: lai }); } else if (ten && ten !== h.ten) await suaHoSo(r => { r.ten = ten; }, h);
    }
  });
  ve1(); const thoi = theoDoi(ve1); return () => { song = false; thoi(); if (dungLuu) dungLuu(); };
}
