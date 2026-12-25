/* Màn Chuyển đổi tệp: chọn tệp, nói trước loại nào chỉ gần đúng, chuyển ngay trên máy, so số trang, xem lại, chia sẻ. Luôn tạo tệp mới. */
import { CHU, dien } from '../chu.js';
import { dauMan, sach, bao, baoLoi } from '../khung.js';
import { chiaSe, luuTep, nang, choGui } from '../gui-tep.js';
const T = CHU.chuyenDoi, X = CHU.xuatTep, LOAI = ['pdf', 'word', 'excel', 'powerpoint', 'anh'], GOI = { word: 'docx', excel: 'xlsx', powerpoint: 'pptx' }, DUOI = { word: /\.(docx?|dotx|rtf)$/i, excel: /\.xlsx?$/i, powerpoint: /\.pptx?$/i, pdf: /\.pdf$/i, anh: /\.(jpe?g|png|heic|webp)$/i };
const LUU_Y = { 'word-pdf': T.luuYWord, 'excel-pdf': T.luuYExcel, 'powerpoint-pdf': T.luuYPowerPoint, 'pdf-word': T.luuYTuWord, 'pdf-excel': T.luuYTuExcel, 'pdf-powerpoint': T.luuYTuPowerPoint }, NHAN = { 'excel-pdf': T.ganDung, 'powerpoint-pdf': T.ganDung, 'pdf-word': T.ganDung, 'pdf-excel': CHU.chung.thuNghiem };
const may = () => import('../doi-tep.js'); let nhan = null; export const nhanTep = ds => nhan && nhan(ds);
export function ve(o, [a, b]) {
  if (!LOAI.includes(a) || !LOAI.includes(b) || (a === 'pdf') === (b === 'pdf')) { a = 'word'; b = 'pdf'; }
  const viec = a + '-' + b, tuAnh = a === 'anh', office = !!GOI[a], tu = tuAnh ? T.anhThuong : T[a], sang = b === 'anh' ? T.anhThuong : T[b], ly = LUU_Y[viec]; let song = true, tep = null, kq = null, luot = 0, url = [];
  o.innerHTML = dauMan(dien(T.ten, { tu: T[a], sang }) + (NHAN[viec] ? ' <em class="thu">' + NHAN[viec] + '</em>' : '')) + '<div class="cuon"></div><div class="chan"></div>';
  const cuon = o.querySelector('.cuon'), chan = o.querySelector('.chan'), nut = (v, chu, lop = 'chinh to') => '<button class="nut ' + lop + '" data-v="' + v + '">' + chu + '</button>', buoc = (t, nd, ch) => { o.dataset.buoc = t; cuon.innerHTML = nd; cuon.scrollTop = 0; chan.innerHTML = ch; chan.hidden = !ch; };
  const nhac = () => ly ? '<p class="ghi-chu vang"><b>' + T.luuY + '</b> ' + ly + '</p>' : '', boUrl = () => { url.forEach(u => URL.revokeObjectURL(u)); url = []; }, cauLoi = (c, them) => { const e = new Error('cau'); e.cau = dien(c, them || {}); return e; };
  const ACC = tuAnh ? 'image/*' : a === 'pdf' ? 'application/pdf,.pdf' : '.' + GOI[a] + ',.' + GOI[a].slice(0, 3);
  function veChon() { tep = kq = null; boUrl(); buoc('chon', '<div class="gioi-thieu"><span class="huy v-' + a + '" aria-hidden="true">' + T[a] + '</span><p>' + (tuAnh ? T.moAnhPdf : office ? a === 'word' ? T.moOffice : T.moGan : b === 'anh' ? T.moPdfAnh : T.moPdf) + '</p><p class="mo-nhat">' + CHU.suaPdf.tepMoi + '</p></div><label class="nut chinh to">' + (tuAnh ? T.chonAnh : dien(T.chon, { ten: tu })) + '<input type="file" class="an" accept="' + ACC + '"' + (tuAnh ? ' multiple' : '') + ' data-tep></label>' + nhac(), ''); }
  const baoRieng = e => { if (e.message === 'cau') bao(e.cau); else if (e.message === 'dung') bao(X.daDung); else if (e.message === 'khongBang') bao(T.khongBang); else if (e.message === 'khongChu') bao(T.khongChu); else if (['tep', 'mang'].includes(e.message) || e.name === 'QuotaExceededError') baoLoi(e); else { console.warn(e); bao(T.loi); } };
  async function nhanDs(ds) {
    if (o.dataset.buoc === 'lam') return; const l = ++luot, hop = ds.filter(f => DUOI[a].test(f.name) || (tuAnh ? /^image\// : a === 'pdf' ? /^application\/pdf$/ : /^$/).test(f.type)); if (!hop.length) return bao(dien(T.saiLoai, { ten: tu }));
    const f = hop[0], t = { ten: f.name.normalize('NFC').replace(/\.[^.]+$/, ''), files: hop, nang: (tuAnh ? hop : [f]).reduce((s, x) => s + x.size, 0), n: 0 };
    try {
      const D = await may(); if (t.nang > D.TOI_DA) throw cauLoi(T.quaLon, { n: nang(t.nang) }); if (!tuAnh) t.buf = await f.arrayBuffer();
      if (office) { const g = await (await import('../doc-goi.js')).xemGoi(t.buf); if (g.sai === 'doi-cu') throw cauLoi(T.doiCu, { ten: tu, duoi: GOI[a].toUpperCase() }); if (g.sai === 'khoa') throw cauLoi(T.khoa); if (g.sai) throw new Error('tep'); if (g.loai !== GOI[a]) throw cauLoi(T.saiLoai, { ten: tu }); if (g.cu) throw cauLoi(T.maCu, { ten: sach(g.cu).slice(0, 24) }); t.loai = g.loai; t.bo = g.bo; t.n = g.trang; }
      else if (a === 'pdf') { try { t.pdf = await (await import('../doc-pdf.js')).moPdf(t.buf); } catch (e) { throw e.message === 'khoa' ? cauLoi(T.khoa) : e; } t.n = t.pdf.numPages; } else t.n = hop.length;
      if (t.n > D.TRANG) throw cauLoi(T.quaDai, { n: t.n }); if (!song || l !== luot) return; t.lanDau = office ? await D.canTai(t.bo) : 0; tep = t; if (song) veSan();
    } catch (e) { if (song) baoRieng(e); }
  }
  const the = () => '<div class="the tep"><span class="huy v-' + a + '" aria-hidden="true">' + T[a] + '</span><span class="gian"><strong>' + sach(tep.ten) + '</strong><small>' + (tuAnh ? dien(T.nhieuAnh, { n: tep.n }) + ', ' + nang(tep.nang) : tep.n ? dien(T.tepNang, { n: tep.n, nang: nang(tep.nang) }) : nang(tep.nang)) + '</small></span>' + (o.dataset.buoc === 'lam' ? '' : '<button class="nut-chu" data-v="chon">' + T.doiTep + '</button>') + '</div>';
  function veSan() { o.dataset.buoc = 'san'; buoc('san', the() + nhac() + (tep.lanDau ? '<p class="ghi-chu"><b>' + dien(T.lanDau, { n: nang(tep.lanDau) }) + '</b> ' + T.nenWifi + '</p>' : ''), tep.lanDau ? nut('chay', dien(T.dongY, { n: nang(tep.lanDau) })) + nut('chon', T.deSau, 'phu') : nut('chay', dien(T.batDau, { sang }))); }
  /** Vẽ lại sau khi dừng hoặc lỗi: phần nào đã tải xong thì không hỏi tải nữa */
  async function veLai() { const t = tep, l = luot; veSan(); if (!office) return; const n = await (await may()).canTai(t.bo); if (song && l === luot && tep === t && o.dataset.buoc === 'san' && n !== t.lanDau) { t.lanDau = n; veSan(); } }
  async function chay() {
    if (o.dataset.buoc === 'lam') return; o.dataset.buoc = 'lam'; const l = ++luot, con = () => { if (!song || l !== luot) throw new Error('dung'); };
    buoc('lam', the() + '<div class="the tien"><div><span aria-live="polite"></span><b>0%</b></div><div class="thanh-tien"><i></i></div><p>' + T.giuTrang + '</p></div>', nut('dung', T.dung, 'phu to')); const s = cuon.querySelector('.tien span'), so = cuon.querySelector('.tien b'), th = cuon.querySelector('.tien i');
    try { const D = await may(), r = await D.doi(a, b, tep, (chu, k) => { if (l !== luot) return; if (s.textContent !== chu) s.textContent = chu; so.textContent = Math.round(k * 100) + '%'; th.style.transform = 'scaleX(' + k + ')'; }, con); con(); kq = r; await veXong(); }
    catch (e) { if (!song) return; if (l !== luot && e.message !== 'dung') return; veLai().catch(baoLoi); baoRieng(e); }
  }
  async function anhDau() {                                          // hình trang đầu của tệp vừa tạo, để thấy ngay là đúng tệp
    let bl = null; if (b === 'anh') bl = kq.tep[0]; else if (kq.dau) bl = new Blob([kq.dau], { type: 'image/jpeg' }); else if (b === 'pdf') { const D = await import('../doc-pdf.js'); kq.pdf = await D.moPdf(await kq.tep[0].arrayBuffer()); bl = await D.thanhJpeg((await D.veTrang(kq.pdf, 0, { rong: 300 })).c, 0.85); } if (!bl) return ''; const u = URL.createObjectURL(bl); url.push(u); return u;
  }
  async function veXong() {
    const tong = kq.tep.reduce((s, f) => s + f.size, 0), u = await anhDau(); if (!song) return;
    buoc('xong', '<div class="ket-qua">' + (u ? '<img src="' + u + '" alt="' + T.anhKetQua + '">' : '<span class="huy lon v-' + b + '" aria-hidden="true">' + T[b] + '</span>') + '<div><h2>' + T.daXong + '</h2><p>' + (kq.bang ? dien(T.ketQuaBang, { n: kq.bang, nang: nang(tong) }) : dien(T.ketQua, { sang: b === 'anh' ? T.anh : T[b], n: kq.n, nang: nang(tong) })) + (kq.khop ? ' ' + dien(T.khop, { tu }) : '') + '</p>' + (b === 'pdf' || b === 'anh' ? '<p class="mo-nhat">' + T.luot + '</p>' + nut('xem', T.xemTrang, 'phu nho') : '') + '</div></div>' + kq.canh.map(c => '<p class="ghi-chu vang">' + sach(c) + '</p>').join('') + nhac() + '<div class="cac-trang"></div>',
      nut('chia', dien(T.chiaSe, { sang })) + '<div class="doi">' + nut('luu', X.luuTep, 'phu') + nut('may', X.guiMay, 'phu') + '</div>' + nut('chon', T.tepKhac, 'phu'));
  }
  async function xem(e) {
    const c = cuon.querySelector('.cac-trang'), l = luot; e.remove(); const D = await import('../doc-pdf.js'); for (let i = 0; i < kq.n; i++) { if (!song || l !== luot || !c.isConnected) return; const bl = b === 'anh' ? kq.tep[i] : await D.thanhJpeg((await D.veTrang(kq.pdf, i, { rong: Math.min(1000, cuon.clientWidth * 2) })).c, 0.85), u = URL.createObjectURL(bl); url.push(u); c.insertAdjacentHTML('beforeend', '<img src="' + u + '" alt="' + dien(T.trangSo, { n: i + 1 }) + '">'); if (!i) c.scrollIntoView({ behavior: 'smooth' }); await new Promise(r => setTimeout(r, 0)); }
  }
  o.addEventListener('click', async e => {
    const v = e.target.closest('[data-v]'); if (!v) return; const k = v.dataset.v;
    if (k === 'chay') chay(); else if (k === 'dung') { luot++; (await may()).dungDoi(); veLai().catch(baoLoi); bao(X.daDung); } else if (k === 'chon') { luot++; veChon(); } else if (k === 'xem') xem(v).catch(baoLoi);
    else if (k === 'may') { choGui.ds = kq.tep; location.hash = '#/gui-may-tinh'; } else if (k === 'luu') luuTep(await (await import('../xuat.js')).motTep(kq.tep, tep.ten)); else if (k === 'chia' && !await chiaSe(kq.tep)) bao(dien(X.sanSang, { nut: dien(T.chiaSe, { sang }) }));
  });
  o.addEventListener('change', e => { const i = e.target; if (!i.matches('[data-tep]')) return; const ds = [...i.files]; i.value = ''; if (ds.length) nhanDs(ds); });
  nhan = nhanDs; veChon(); return () => { song = false; nhan = null; if (o.dataset.buoc === 'lam') may().then(D => D.dungDoi()); boUrl(); };
}
