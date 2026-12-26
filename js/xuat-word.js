/* Xuất Word từ hồ sơ đã quét */
import { CHU, dien } from './chu.js';
import { S, veLui, hoi } from './khung.js';
import { hoiMo, lyDo } from './hoi-mo.js';
import { nang } from './gui-tep.js';
import { hinh } from './hinh.js';
import { suaHoSo } from './du-lieu.js';
import { tenTep } from './pdf.js';
import { luongTep, sangMay } from './luong-tep.js';
const T = CHU.xuatTep, X = CHU.xemTep;
/** Trang chưa lấy chữ mà bị lóa, mờ thì hỏi trước; phải tải bộ nhận dạng lần đầu thì cũng hỏi trước */
async function duocLam(N) {
  const thieu = []; for (const t of S.hs.trang) if (!await N.chuTrang(t)) thieu.push(t); if (!thieu.length) return true;
  if (thieu.some(lyDo)) return hoiMo(thieu); if (await N.daTai()) return true;
  return await hoi(T.hoiDocChu, { nut: CHU.sapXep.layChu, nham: true, than: '<p>' + dien(T.canDoc, { n: thieu.length }) + ' ' + dien(CHU.nhanDang.lanDau, { n: nang(N.NANG_TAI) }) + '</p>' }) === true;
}
const LOAI = [['cong-van', T.loaiCv], ['co-ten', T.loaiTen], ['khac', T.loaiKhac]], O = { so: [T.dienSo, T.viDuSo], 'dia-danh': [T.dienDia, T.viDuDia], ngay: [T.dienNgay, T.viDuNgay], 'ho-ten': [T.dienTen, T.viDuTen], 'ho-ten-2': [T.dienTen2, T.viDuTen] };
/** Đưa chữ người dùng gõ về đúng cách viết: "25/12/2026" thành "ngày 25 tháng 12 năm 2026", số có chữ "Số:" */
const chuan = (k, s) => { s = s.normalize('NFC').replace(/\s+/g, ' ').trim(); if (!s) return ''; if (k === 'so') return /^s[\u1ed0\u1ed1]/i.test(s) ? s : CHU.vanBan.so + ' ' + s; if (k !== 'ngay') return k === 'dia-danh' ? s.replace(/[,.\s]+$/, '') : s; const m = s.match(/^(?:ngày\s*)?(\d{1,2})\s*(?:[/.-]|tháng)\s*(\d{1,2})\s*(?:[/.-]|năm)\s*(\d{4})$/i); return m ? dien(CHU.vanBan.ngayDu, { n: String(+m[1]).padStart(2, '0'), t: +m[2] < 3 ? '0' + +m[2] : +m[2], m: m[3] }) : s; };
export async function xuatWord(o, con) {
  const [N, TT, W, B] = await Promise.all([import('./nhan-chu.js'), import('./the-thuc.js'), import('./docx.js'), import('./bo-cuc.js')]), dc = location.hash; if (!con()) return () => {}; if (!await duocLam(N)) { if (con() && location.hash === dc) veLui(); return () => {}; } if (!con()) return () => {};
  const nho = S.hs.word || {}, c = { loai: nho.loai || '', dung: nho.dung !== false, dien: Object.assign({}, nho.dien) }; let v = null, khoi = [], chon = '', daHoi = false, giuY = ''; const theThuc = () => c.loai !== 'khac' && c.dung, luu = () => suaHoSo(h => { h.word = { loai: c.loai, dung: c.dung, dien: c.dien }; }, S.hs, true);
  const chuaChac = () => khoi.reduce((t, k) => t + B.moiChu(k).filter(x => x.k).length, 0);
  /** Chỗ nằm của từng phần trên trang 1 của tệp Word vừa mở lại */
  const vung = k => to => { const b = to.lastElementChild, t = [...b.querySelectorAll(':scope>table')], d = t[0], cot = d ? [...d.rows[0].cells].map(x => [...x.children]) : [[], []], co = x => x.textContent.trim(), c1 = [...t].reverse().find(x => x.rows.length === 1 && x.rows[0].cells.length === 2); const ngay = cot[1] && cot[1].filter(co).slice(-1)[0], laNgay = ngay && /ngày|\d/.test(ngay.textContent); if (k === 'quoc-hieu') return (cot[1] || []).filter(x => x !== (laNgay ? ngay : null)); if (k === 'co-quan') return (cot[0] || []).concat(v.loai === 'co-ten' ? [...b.children].slice(1, 1 + 1 + v.trichYeu.length).filter(co) : []); if (k === 'dia-danh') return laNgay ? [ngay] : (cot[1] || []).slice(-1); if (k === 'noi-nhan') return c1 && c1 !== d ? [c1] : []; return [...b.children].filter(x => x !== d && x !== c1 && co(x)).slice(v.loai === 'co-ten' ? 1 + v.trichYeu.length : v.kinhGui.length); };
  function veBang(b, { V, nut }) {
    const ds = TT.namPhan(v, c.dien), thieu = TT.thieu(v, c.dien), k0 = chon || (thieu.length ? ds.find(d => d.thieu && d.thieu.length).k : 'quoc-hieu'), hoi1 = (ds.find(d => d.k === k0).thieu || [])[0] || thieu[0]; const TEN = { 'quoc-hieu': [T.pQuoc, T.pQuocMo], 'co-quan': [T.pCoQuan, ''], 'dia-danh': [T.pDia, ''], 'noi-dung': [T.pNoiDung, T.pNoiDungMo], 'noi-nhan': [T.pNhan, T.pNhanMo] };
    const phu = d => d.k === 'co-quan' ? d.ok ? [d.so, d.trich].filter(Boolean).join(', ') : d.thieu.length ? T.khongSo : T.khongCoQuan : d.k === 'dia-danh' ? d.ok ? d.chu || T.deTrong : d.thieu[0] === 'ngay' ? T.khongNgay : T.khongDia : d.k === 'noi-nhan' && !d.ok ? d.khongKy ? T.khongKy : T.khongTen : d.k === 'quoc-hieu' && !d.ok ? T.khongQuoc : TEN[d.k][1], con = ds.filter(d => !d.ok).length;
    b.innerHTML = '<div class="dau-the"><h2>' + T.theThuc + '</h2><b class="' + (con ? 'chu-y' : 'dat') + '">' + (con ? dien(T.conThieu, { n: con }) : T.duPhan) + '</b></div><div class="nam-phan">' + ds.map(d => '<button data-ph="' + d.k + '" class="' + (d.ok ? '' : 'chu-y') + '" aria-pressed="' + (d.k === k0) + '">' + hinh(d.ok ? 'tichO' : 'chuY', 19, 2.4) + '<span><strong>' + TEN[d.k][0] + '</strong><small></small></span></button>').join('') + '</div><p class="nho mo-nhat"></p>' + (hoi1 ? '<form class="dien"><label><span>' + O[hoi1][0] + '</span><input type="text" autocomplete="off" enterkeyhint="done" placeholder="' + O[hoi1][1] + '"></label><button class="nut chinh">' + T.dien + '</button><button type="button" class="nut-chu" data-trong>' + T.boQua + '</button></form>' : '');
    ds.forEach((d, i) => { b.querySelectorAll('.nam-phan small')[i].textContent = phu(d); }); b.querySelector('p').textContent = giuY; nut.hidden = !!hoi1; nut.classList.add('rong-phai'); if (V) V.vung(0, vung(k0));
    b.onclick = e => { const p = e.target.closest('[data-ph]'); if (p) { chon = p.dataset.ph; veBang(b, { V, nut }); } else if (e.target.closest('[data-trong]')) ghi(''); };
    const f = b.querySelector('form'), ghi = s => { c.dien[hoi1] = s; chon = ''; const ph = ds.find(d => (d.thieu || []).includes(hoi1)); luu(); L.lamLai(); if (s && ph) chon = ''; }; if (f) f.onsubmit = e => { e.preventDefault(); const s = chuan(hoi1, f.querySelector('input').value); if (s) ghi(s); else f.querySelector('input').focus(); };
  }
  const L = luongTep(o, { ten: S.hs.ten, doiTen: async t => { await suaHoSo(h => { h.ten = t; }); return 'lam-lai'; }, buoc: [X.bDocChu, X.bTrinhBay, X.bKiem], dung: () => N.dongMay(), lui: () => veLui(), toiDaKiem: 3, nutGui: () => theThuc() ? T.xuatDung : X.gui, nutGoc: () => theThuc() ? v && v.tenLoai ? TT.cau(v.tenLoai).toLowerCase().replace(/^./, x => x.toUpperCase()) : LOAI[0][1] : T.giongGoc,
    lam: async (tien, con1) => {
      const ds = S.hs.trang; let chu; try { chu = await N.docHet(ds, (n, k) => tien({ buoc: 0, cau: dien(CHU.nhanDang.dangDoc, { n: Math.min(n + 1, ds.length), tong: ds.length }), k: (n + k) / ds.length, sang: k, n, tong: ds.length, anh: (ds[n] || ds[0]).id })); } finally { N.dongMay(); } con1(); tien({ buoc: 1 });
      khoi = chu.map(x => x.khoi); if (!c.loai) c.loai = S.hs.loai === 'cong-van' ? TT.nhanLoai(khoi) : 'khac'; v = theThuc() ? TT.tach(khoi, c.loai) : null; giuY = T.khongDau + (v && v.giuLai.length ? ' ' + dien(T.giuDong, { n: v.giuLai.length }) : ''); return { ten: S.hs.ten, tep: [new File(v ? W.taoTheThuc(v, c.dien) : W.taoDocx(khoi), tenTep(S.hs.ten, 'docx'), { type: W.KIEU_WORD })] };
    },
    bang: { bat: () => !!v && theThuc(), ve: veBang }, kiem: () => [{ ok: true, chu: T.giuCach }, { ok: true, chu: T.khongDau }],
    async tuyChon() {
      let loai = c.loai, dung = c.dung; const bam = e => { const h = document.querySelector('.hop'), a = e.target.closest('[data-l]'), b = e.target.closest('[data-d]'); if (!h) return; if (a) loai = a.dataset.l; if (b) dung = b.dataset.d === '1'; h.querySelectorAll('[data-l]').forEach(x => x.setAttribute('aria-pressed', x.dataset.l === loai)); h.querySelectorAll('[data-d]').forEach(x => { x.setAttribute('aria-pressed', (x.dataset.d === '1') === (dung && loai !== 'khac')); x.disabled = loai === 'khac' && x.dataset.d === '1'; }); }; document.addEventListener('click', bam);
      const p = hoi(T.loaiVb, { nham: true, than: '<div class="chon-doc" role="group" aria-label="' + T.loaiVb + '">' + LOAI.map(l => '<button type="button" data-l="' + l[0] + '" aria-pressed="' + (l[0] === loai) + '">' + l[1] + '</button>').join('') + '</div><h3>' + T.cachTrinh + '</h3><div class="doan" role="group" aria-label="' + T.cachTrinh + '">' + [['1', T.dungTheThuc], ['0', T.giongGoc]].map(d => '<button type="button" data-d="' + d[0] + '" aria-pressed="' + ((d[0] === '1') === theThuc()) + '"' + (loai === 'khac' && d[0] === '1' ? ' disabled' : '') + '>' + d[1] + '</button>').join('') + '</div><p class="mo-nhat nho">' + T.canCu + '</p>' }), r = await p; document.removeEventListener('click', bam);
      if (r !== true || loai === c.loai && dung === c.dung) return false; c.loai = loai; c.dung = dung; chon = ''; luu(); return 'moi';
    },
    async truocGui() {
      const n = chuaChac(); if (!n || daHoi) return true; const r = await hoi(dien(T.conCho, { n }), { nut: T.xemLai, nham: true, than: '<p class="mo-nhat">' + T.conChoMo + '</p><button class="nut phu to" value="van">' + T.vanXuat + '</button>' });
      if (r === true) { const i = khoi.findIndex(k => B.moiChu(k).some(x => x.k)); location.hash = '#/nhan-dang/' + (i + 1); return false; } daHoi = r === 'van'; return daHoi;
    },
    khac: { chu: X.quetMoi, lam: () => { location.hash = '#/chup/0/moi'; } }, tiep: () => [{ chu: T.guiMay, hinh: 'mayTinh', lam: sangMay }] });
  return () => L.dong();
}
