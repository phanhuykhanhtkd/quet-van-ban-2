/* Màn Chuyển đổi tệp: chọn tệp, nói trước loại nào chỉ gần đúng, chuyển ngay trên máy, so số trang, xem lại, chia sẻ. Luôn tạo tệp mới. */
import { CHU, dien } from '../chu.js';
import { dauMan, sach, bao, baoLoi, khoaNut, nhip } from '../khung.js';
import { nang } from '../gui-tep.js';
import { luongTep } from '../luong-tep.js';
const T = CHU.chuyenDoi, X1 = CHU.xemTep, LOAI = ['pdf', 'word', 'excel', 'powerpoint', 'anh'], GOI = { word: 'docx', excel: 'xlsx', powerpoint: 'pptx' }, DUOI = { word: /\.(docx?|dotx|rtf)$/i, excel: /\.xlsx?$/i, powerpoint: /\.pptx?$/i, pdf: /\.pdf$/i, anh: /\.(jpe?g|png|heic|webp)$/i };
const LUU_Y = { 'word-pdf': T.luuYWord, 'excel-pdf': T.luuYExcel, 'powerpoint-pdf': T.luuYPowerPoint, 'pdf-word': T.luuYTuWord, 'pdf-excel': T.luuYTuExcel, 'pdf-powerpoint': T.luuYTuPowerPoint }, NHAN = { 'excel-pdf': T.ganDung, 'powerpoint-pdf': T.ganDung, 'pdf-word': T.ganDung, 'pdf-excel': CHU.chung.thuNghiem };
const may = () => import('../doi-tep.js'); let nhan = null; export const nhanTep = ds => nhan && nhan(ds);
export function ve(o, [a, b]) {
  if (!LOAI.includes(a) || !LOAI.includes(b) || (a === 'pdf') === (b === 'pdf')) { a = 'word'; b = 'pdf'; }
  const viec = a + '-' + b, tuAnh = a === 'anh', office = !!GOI[a], tu = tuAnh ? T.anhThuong : T[a], sang = b === 'anh' ? T.anhThuong : T[b], ly = LUU_Y[viec]; let song = true, tep = null, luot = 0, Lop = null;
  o.innerHTML = dauMan(dien(T.ten, { tu: T[a], sang }) + (NHAN[viec] ? ' <em class="thu">' + NHAN[viec] + '</em>' : '')) + '<div class="cuon"></div><div class="chan"></div>';
  const cuon = o.querySelector('.cuon'), chan = o.querySelector('.chan'), nut = (v, chu, lop = 'chinh to') => '<button class="nut ' + lop + '" data-v="' + v + '">' + chu + '</button>', buoc = (t, nd, ch) => { o.dataset.buoc = t; cuon.innerHTML = nd; cuon.scrollTop = 0; chan.innerHTML = ch; chan.hidden = !ch; };
  const nhac = () => ly ? '<p class="ghi-chu vang"><b>' + T.luuY + '</b> ' + ly + '</p>' : '', cauLoi = (c, them) => { const e = new Error('cau'); e.cau = dien(c, them || {}); return e; };
  const ACC = tuAnh ? 'image/*' : a === 'pdf' ? 'application/pdf,.pdf' : '.' + GOI[a] + ',.' + GOI[a].slice(0, 3);
  function veChon() { tep = null; buoc('chon', '<div class="gioi-thieu"><span class="huy v-' + a + '" aria-hidden="true">' + T[a] + '</span><p>' + (tuAnh ? T.moAnhPdf : office ? a === 'word' ? T.moOffice : T.moGan : b === 'anh' ? T.moPdfAnh : T.moPdf) + '</p><p class="mo-nhat">' + CHU.suaPdf.tepMoi + '</p></div><label class="nut chinh to">' + (tuAnh ? T.chonAnh : dien(T.chon, { ten: tu })) + '<input type="file" class="an" accept="' + ACC + '"' + (tuAnh ? ' multiple' : '') + ' data-tep></label>' + nhac(), ''); }
  const baoRieng = e => { if (e.message === 'cau') bao(e.cau); else if (e.message === 'dung') bao(X1.daDung); else if (e.message === 'khongBang') bao(T.khongBang); else if (e.message === 'khongChu') bao(T.khongChu); else if (['tep', 'mang'].includes(e.message) || e.name === 'QuotaExceededError') baoLoi(e); else { console.warn(e); bao(T.loi); } };
  async function nhanDs(ds) {
    if (Lop) return; const l = ++luot, hop = ds.filter(f => DUOI[a].test(f.name) || (tuAnh ? /^image\// : a === 'pdf' ? /^application\/pdf$/ : /^$/).test(f.type)); if (!hop.length) return bao(dien(T.saiLoai, { ten: tu }));
    const f = hop[0], t = { ten: f.name.normalize('NFC').replace(/\.[^.]+$/, ''), files: hop, nang: (tuAnh ? hop : [f]).reduce((s, x) => s + x.size, 0), n: 0 };
    const mo = khoaNut(cuon.querySelector('label.nut'), 0);
    try {
      await nhip();
      const D = await may(); if (t.nang > D.TOI_DA) throw cauLoi(T.quaLon, { n: nang(t.nang) }); if (!tuAnh) t.buf = await f.arrayBuffer();
      if (office) { const g = await (await import('../doc-goi.js')).xemGoi(t.buf); if (g.sai === 'doi-cu') throw cauLoi(T.doiCu, { ten: tu, duoi: GOI[a].toUpperCase() }); if (g.sai === 'khoa') throw cauLoi(T.khoa); if (g.sai) throw new Error('tep'); if (g.loai !== GOI[a]) throw cauLoi(T.saiLoai, { ten: tu }); if (g.cu) throw cauLoi(T.maCu, { ten: sach(g.cu).slice(0, 24) }); t.loai = g.loai; t.bo = g.bo; t.n = g.trang; }
      else if (a === 'pdf') { try { t.pdf = await (await import('../doc-pdf.js')).moPdf(t.buf); } catch (e) { throw e.message === 'khoa' ? cauLoi(T.khoa) : e; } t.n = t.pdf.numPages; } else t.n = hop.length;
      if (t.n > D.TRANG) throw cauLoi(T.quaDai, { n: t.n }); if (!song || l !== luot) return; t.lanDau = office ? await D.canTai(t.bo) : 0; tep = t; if (song) veSan();
    } catch (e) { if (song) baoRieng(e); } finally { mo(); }
  }
  const the = () => '<div class="the tep"><span class="huy v-' + a + '" aria-hidden="true">' + T[a] + '</span><span class="gian"><strong>' + sach(tep.ten) + '</strong><small>' + (tuAnh ? dien(T.nhieuAnh, { n: tep.n }) + ', ' + nang(tep.nang) : tep.n ? dien(T.tepNang, { n: tep.n, nang: nang(tep.nang) }) : nang(tep.nang)) + '</small></span>' + '<button class="nut-chu" data-v="chon">' + T.doiTep + '</button>' + '</div>';
  function veSan() { o.dataset.buoc = 'san'; buoc('san', the() + nhac() + (tep.lanDau ? '<p class="ghi-chu"><b>' + dien(T.lanDau, { n: nang(tep.lanDau) }) + '</b> ' + T.nenWifi + '</p>' : ''), tep.lanDau ? nut('chay', dien(T.dongY, { n: nang(tep.lanDau) })) + nut('chon', T.deSau, 'phu') : nut('chay', dien(T.batDau, { sang }))); }
  /** Vẽ lại sau khi dừng hoặc lỗi: phần nào đã tải xong thì không hỏi tải nữa */
  async function veLai() { const t = tep, l = luot; veSan(); if (!office) return; const n = await (await may()).canTai(t.bo); if (song && l === luot && tep === t && o.dataset.buoc === 'san' && n !== t.lanDau) { t.lanDau = n; veSan(); } }
  /** Ba bước thật: tải bộ chuyển (chỉ tệp Office), dựng trang, mở lại chính tệp vừa tạo để kiểm */
  function chay() {
    const BUOC = office ? [T.bTai, T.bDung, X1.bKiem] : [T.bLam, X1.bKiem], t = tep, files = tuAnh ? URL.createObjectURL(t.files[0]) : ''; Lop = luongTep(o, {
      ten: t.ten, nut: chan.querySelector('[data-v=chay]'), doiTen: () => {}, buoc: BUOC, phuLam: T.giuTrang, toiDaKiem: 3, tuAnh, dung: async () => (await may()).dungDoi(), cauXong: kq => kq.khop ? dien(T.khop, { tu }) : '',
      lam: async (tien, con) => { tien({ buoc: 0, anh: files }); const D = await may(), r = await D.doi(a, b, t, (cau, k) => tien({ buoc: office ? cau === T.dangTai ? 0 : cau === T.dangDung ? 1 : 2 : 0, cau, k: k || undefined }), con), n = r.bang || r.n; con(); return Object.assign(r, { kiem: r.canh.map(c => ({ ok: false, chu: c })).concat(r.khop ? [{ ok: true, chu: dien(T.khop, { tu }) }] : [], r.bang ? [{ ok: true, chu: dien(T.ketQuaBang, { n }) }] : []) }); },
      loi: baoRieng, khac: { chu: T.tepKhac, lam: dong => { dong(); veChon(); } }, saoDong: () => { Lop = null; if (files) URL.revokeObjectURL(files); if (song) veLai().catch(baoLoi); }
    });
  }
  o.addEventListener('click', async e => {
    const v = e.target.closest('[data-v]'); if (!v) return; const k = v.dataset.v;
    if (k === 'chay') chay(); else if (k === 'chon') { luot++; veChon(); }
  });
  o.addEventListener('change', e => { const i = e.target; if (!i.matches('[data-tep]')) return; const ds = [...i.files]; i.value = ''; if (ds.length) nhanDs(ds); });
  nhan = nhanDs; veChon(); return () => { song = false; nhan = null; if (Lop) { may().then(D => D.dungDoi()); Lop.dong(); } };
}
