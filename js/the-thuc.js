/* Nhận các thành phần của văn bản hành chính từ chữ đã đọc, theo vị trí và từ khóa (Phụ lục I, Phần I, Nghị định 30/2020/NĐ-CP).
 * Không đụng DOM. Không bao giờ thêm chữ mà ảnh không có: thành phần nào không thấy thì để trống và đưa vào danh sách thiếu.
 * Vào: [[khối của bo-cuc.js] mỗi trang]. Chữ: { s, k?, dam?, ng? } */
import { CHU } from './chu.js';
const V0 = CHU.vanBan, goc = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D'), khong = s => goc(s).toLowerCase().replace(/\s+/g, ' ').trim();
export const cau = tu => tu.map(t => t.s).join(' ').replace(/\s+/g, ' ').trim();
const HOA = s => { const c = s.replace(/[^\p{L}]/gu, ''); return c.length > 1 && (c.match(/\p{Lu}/gu) || []).length / c.length > 0.85; };
const TEN_LOAI = ['nghi quyet', 'quyet dinh', 'chi thi', 'quy che', 'quy dinh', 'thong cao', 'thong bao', 'huong dan', 'chuong trinh', 'ke hoach', 'phuong an', 'de an', 'du an', 'bao cao', 'bien ban', 'to trinh', 'hop dong', 'cong dien', 'ban ghi nho', 'ban thoa thuan', 'giay uy quyen', 'giay moi', 'giay gioi thieu', 'giay nghi phep', 'phieu gui', 'phieu chuyen', 'phieu bao'];
const CO_QUAN = /^([uh][bd]nd|uy ban|hoi dong|bo |so |cuc |chi cuc|tong cuc|vu |vien |truong |trung tam|phong |ban |doi |to |cong ty|tong cong ty|van phong|benh vien|dang uy|chi bo|cong doan|doan |xi nghiep|nha |bao |dai |thu vien|bao tang)/;
const NGAY = /ng[aàá]y\s*[\d.…_]{0,6}\s*th[aáà]ng\s*[\d.…_]{0,6}\s*n[aăâ]m\s*[\d.…_]{0,6}/i, SO = /^s[oôốồ]\s*[:.]?\s*(?=[\d.…_]|\/|:)/i, VV = /^(v\s*\/\s*v|ve viec)\b/, QUYEN = /^(kt|tm|tl|tuq|q|tuq|thua)\s*\.?\s/;
const loaiTen = s => { const k = khong(s).replace(/[:.]+$/, ''); return HOA(s) && TEN_LOAI.some(t => k === t || k.startsWith(t + ' ') && k.length < t.length + 40) ? k : ''; };
/** Phẳng hóa một trang: dòng nào ở cột nào. c: 0 trái, 1 phải, -1 không chia cột */
const dongTrang = khoi => khoi.flatMap((k, i) => k.cot ? k.cot.flatMap((c, j) => c.map(d => ({ tu: d.tu, can: d.can, c: j, i }))) : k.tu ? [{ tu: k.tu, can: k.can, c: -1, i }] : [{ k, c: -1, i, bang: true }]);
/** Trang quét này là văn bản hành chính loại nào: cong-van | co-ten | khac */
export function nhanLoai(trang) {
  const d = dongTrang(trang[0] || []).filter(x => !x.bang).slice(0, 26), s = d.map(x => cau(x.tu)), k = s.map(khong), qh = k.some(x => /cong hoa xa hoi|doc lap ?- ?tu do/.test(x)), ten = s.some(loaiTen); if (!qh) return 'khac';
  return ten ? 'co-ten' : k.some(x => VV.test(x) || /^kinh gui/.test(x)) ? 'cong-van' : 'khac';
}
const RONG = () => ({ quocHieu: null, tieuNgu: null, chuQuan: [], coQuan: [], so: null, vv: [], diaDanh: '', ngay: null, tenLoai: null, trichYeu: [], kinhGui: [], than: [], noiNhan: [], ky: [], giuLai: [] });
/** Tách văn bản thành thành phần. loai: cong-van | co-ten */
export function tach(trang, loai) {
  /* Trang sau trang có "Nơi nhận" hoặc phần ký là phụ lục hay văn bản kèm: để riêng, nằm sau chữ ký như bản gốc */
  const het1 = trang.findIndex(t => t.some(k => k.cot ? k.cot.some(c => c.some(d => /^noi nhan/.test(khong(cau(d.tu))))) || k.cot.every(c => c.length && HOA(cau(c[0].tu))) && !/cong hoa|doc lap/.test(khong(k.cot.map(c => c.map(d => cau(d.tu)).join(' ')).join(' '))) : k.tu && /^noi nhan/.test(khong(cau(k.tu))))), kem = het1 < 0 ? [] : trang.slice(het1 + 1); if (kem.length) trang = trang.slice(0, het1 + 1);
  const v = RONG(), T1 = trang[0] || [], ds = dongTrang(T1), bo = new Set(); v.loai = loai; v.kem = kem; let het = -1;
  // ---- phần đầu: từ đầu trang tới tên loại, "Kính gửi" hoặc đoạn nội dung đầu tiên
  const laThan = x => x.bang || x.c < 0 && x.can === 'deu' && x.tu.length > 9 || /^kinh gui/.test(khong(cau(x.tu))), dauI = ds.findIndex(laThan), dau = ds.slice(0, dauI < 0 ? ds.length : dauI); let truocSo = [], sauVv = false;
  const iTen = loai === 'co-ten' ? dau.findIndex(x => loaiTen(cau(x.tu))) : -1;
  for (const [n, x] of dau.entries()) {
    let s = cau(x.tu), k = khong(s); if (!s) { bo.add(x); continue; }
    if (iTen >= 0 && n === iTen) { v.tenLoai = x.tu; bo.add(x); sauVv = false; continue; }
    if (iTen >= 0 && n > iTen) { if (x.c < 0 && x.can === 'giua' && v.trichYeu.length < 5 && !/^(can cu|dieu \d)/.test(k) && !(HOA(s) && v.trichYeu.length)) { v.trichYeu.push(x.tu); bo.add(x); continue; } het = x.i; break; }
    if (/cong hoa xa hoi/.test(k) && !v.quocHieu) { const j = x.tu.findIndex((t, i) => /^cong$/.test(khong(t.s)) && x.tu[i + 1] && /^hoa$/.test(khong(x.tu[i + 1].s))); if (j > 0) truocSo.push(x.tu.slice(0, j)); v.quocHieu = x.tu.slice(Math.max(j, 0)); bo.add(x); continue; }
    if (/doc lap/.test(k) && /tu do|hanh phuc/.test(k) && !v.tieuNgu) { const j = x.tu.findIndex(t => /^doc$/.test(khong(t.s))); if (j > 0) truocSo.push(x.tu.slice(0, j)); v.tieuNgu = x.tu.slice(Math.max(j, 0)); bo.add(x); continue; }
    if (!v.ngay && NGAY.test(s) && x.tu.length < 16) { const j = x.tu.findIndex(t => /^ngay$/.test(khong(t.s))); let a = x.tu.slice(0, j); const z = a.findIndex(t => /^so:?$/.test(khong(t.s))); if (z >= 0) { const cat = a.findIndex((t, i) => i > z + 1 && /^\p{Lu}/u.test(t.s) && !/\//.test(t.s)); v.so = a.slice(z, cat < 0 ? a.length : cat); a = cat < 0 ? [] : a.slice(cat); } v.diaDanh = cau(a).replace(/[,.\s…_]+$/, ''); v.ngay = x.tu.slice(j).map((t, i) => i ? t : Object.assign({}, t, { s: t.s.toLowerCase() })); bo.add(x); continue; }
    if (!v.so && SO.test(s)) { v.so = x.tu; bo.add(x); continue; }
    if (VV.test(k)) { v.vv.push(x.tu); bo.add(x); sauVv = x.c === 0 ? 'trai' : 'giua'; continue; }
    if (sauVv && (sauVv === 'trai' ? x.c === 0 : x.c < 0 && x.can === 'giua') && !HOA(s) && v.vv.length < 5) { v.vv.push(x.tu); bo.add(x); continue; }
    if (!v.so && !v.vv.length && x.c !== 1 && HOA(s)) { truocSo.push(x.tu); bo.add(x); continue; }
    if (/^[-–—_=.\s]+$/.test(s)) { bo.add(x); continue; }                                  // vạch kẻ máy đọc thành dấu
  }
  truocSo = truocSo.map(t => t.map((x, i) => i === t.length - 1 ? Object.assign({}, x, { s: x.s.replace(/[.…_,;-]+$/, '') }) : x).filter(x => x.s)).filter(t => t.length);   // vạch kẻ dưới tên cơ quan hay bị đọc thành dấu chấm
  const kq = truocSo.map(t => khong(cau(t))); if (truocSo.length > 1) { let c = truocSo.length - 1; for (let i = truocSo.length - 1; i > 0; i--) if (CO_QUAN.test(kq[i])) { c = i; break; } v.chuQuan = truocSo.slice(0, c); v.coQuan = truocSo.slice(c); } else v.coQuan = truocSo;
  if (v.quocHieu && /cong hoa xa hoi chu nghia viet nam/.test(khong(cau(v.quocHieu)))) v.quocHieu = [{ s: V0.quocHieu }]; if (v.tieuNgu && /doc lap.{0,3}tu do.{0,3}hanh phuc/.test(khong(cau(v.tieuNgu)))) v.tieuNgu = [{ s: V0.tieuNgu }];
  // ---- nội dung: mọi khối còn lại của trang 1 rồi tới các trang sau
  const khoiCon = (khoi, dt) => { const ra = []; let i0 = -1; for (const x of dt) { if (bo.has(x)) continue; if (x.bang) { ra.push(x.k); continue; } const k = khoi[x.i]; if (k.cot) { if (x.i !== i0) { i0 = x.i; const c = [0, 1].map(j => dt.filter(y => y.i === x.i && y.c === j && !bo.has(y)).map(y => ({ tu: y.tu, can: y.can }))); if (c[0].length && c[1].length) ra.push({ cot: c, tl: k.tl }); else c.flat().forEach(d => { ra.push({ can: d.can === 'giua' ? 'giua' : 'trai', tu: d.tu }); if (x.i <= (dauI < 0 ? 1e9 : ds[dauI].i)) v.giuLai.push(cau(d.tu)); }); } continue; } if (dau.includes(x) && !laThan(x) && !(x.i >= het && het >= 0) && iTen < 0) v.giuLai.push(cau(x.tu)); ra.push({ can: x.can, tu: x.tu }); } return ra; };
  let than = [];
  trang.forEach((khoi, t) => {
    let c = t ? khoi.filter((k, i) => !(i < 2 && k.tu && /^[-–\s]*\d{1,3}[-–\s]*$/.test(cau(k.tu)))) : khoiCon(khoi, ds); const a = than[than.length - 1], b = c[0];   // số trang cũ bỏ đi, Word tự đánh lại
    if (a && b && a.tu && b.tu && a.can === 'deu' && b.can === 'deu' && !/[.:;!?]$/.test(cau(a.tu)) && /^\p{Ll}/u.test(b.tu[0].s)) { than[than.length - 1] = { can: 'deu', tu: a.tu.concat(b.tu) }; c = c.slice(1); } than.push(...c);
  });
  // ---- Kính gửi
  const g = than.findIndex(k => k.tu && /^kinh gui/.test(khong(cau(k.tu)))); if (g >= 0 && g < 4) { let e = g + 1; if (/[:]$/.test(cau(than[g].tu))) while (than[e] && than[e].tu && /^[-–+]/.test(cau(than[e].tu)) && e < g + 12) e++; v.kinhGui = than.slice(g, e).map(k => k.tu); than = than.slice(0, g).concat(than.slice(e)); }
  // ---- Nơi nhận và người ký: khối hai cột cuối cùng có "Nơi nhận", hoặc hai người ký của biên bản
  const chuK = k => k.tu ? cau(k.tu) : k.cot ? k.cot.map(c => c.map(d => cau(d.tu)).join('\n')).join('\n') : ''; let n = -1; for (let i = than.length - 1; i >= 0; i--) if (/(^|\n)n[oơ]i nh[aậ]n/i.test(chuK(than[i]))) { n = i; break; }
  const kyTu = ds => { const r = { quyen: [], chucVu: [], ghi: [], ten: null }; for (const tu of ds) { const s = cau(tu), k = khong(s); if (!s) continue; if (/^\(.*\)?$/.test(s) || /^(ky|da ky)\b/.test(k)) r.ghi.push(tu); else if (HOA(s) || QUYEN.test(k) && s.length < 40) (QUYEN.test(k) ? r.quyen : r.chucVu).push(tu); else if (/^\p{Lu}[\p{Ll}.]*( \p{Lu}[\p{Ll}.]*){1,6}$/u.test(s.replace(/^(ThS|TS|BS|CN|KS)\.?\s*/, ''))) r.ten = tu; else r.ghi.push(tu); } return r; };
  const laKy = c => c.length && (HOA(cau(c[0].tu)) || QUYEN.test(khong(cau(c[0].tu))));
  if (n >= 0) {
    const k = than[n], noi = x => { const s = cau(x), m = x.findIndex(t => /^nhan:?$/.test(khong(t.s))); return /^noi nhan/.test(khong(s)) ? m >= 0 && m < x.length - 1 ? x.slice(m + 1) : null : x; };
    if (k.cot) { const t = /n[oơ]i nh[aậ]n/i.test(k.cot[0].map(d => cau(d.tu)).join('\n')) ? 0 : 1; v.noiNhan = k.cot[t].map(d => noi(d.tu)).filter(Boolean); v.coNoiNhan = true; if (k.cot[1 - t].length) v.ky = [kyTu(k.cot[1 - t].map(d => d.tu))]; than.splice(n, 1); let e = n; while (than[e] && than[e].tu && than[e].tu.length < 9 || than[e] && than[e].tu && /^[-–]/.test(cau(than[e].tu)) && than[e].tu.length < 14) { const x = than[e]; if (/^[-–]/.test(cau(x.tu))) v.noiNhan.push(x.tu); else if (v.ky[0] && !v.ky[0].ten) { const r = kyTu([x.tu]); if (!r.ten) break; v.ky[0].ten = r.ten; } else break; than.splice(e, 1); } }
    else { v.coNoiNhan = true; const d = noi(k.tu); let e = n + 1; if (d) v.noiNhan.push(d); while (than[e] && than[e].tu && /^[-–]/.test(cau(than[e].tu))) v.noiNhan.push(than[e++].tu); than.splice(n, e - n); }
  }
  if (!v.ky.length) for (let i = than.length - 1; i >= Math.max(0, than.length - 4); i--) if (than[i].cot && than[i].cot.every(laKy)) { v.ky = than[i].cot.map(c => kyTu(c.map(d => d.tu))); than.splice(i, 1); let t = than[i]; if (t && t.cot && t.cot.every(c => c.length === 1)) { const r = t.cot.map(c => kyTu([c[0].tu])); if (r.every((x, j) => x.ten && !v.ky[j].ten)) { r.forEach((x, j) => { v.ky[j].ten = x.ten; }); than.splice(i, 1); } } break; }
  if (!v.ky.length) { let i = than.length - 1; const c = []; while (i >= 0 && than[i].tu && than[i].can !== 'deu' && than[i].tu.length < 10 && c.length < 6) c.unshift(than[i--].tu); if (c.length && c.some(t => HOA(cau(t))) && than.length > c.length) { const r = kyTu(c); if (r.chucVu.length) { v.ky = [r]; than.splice(i + 1); } } }
  /* câu dài đứng riêng một dòng hay bị tưởng là canh giữa */
  v.than = than.map(k => k.tu && k.can !== 'deu' && k.tu.length > 7 && /[.:;]$/.test(cau(k.tu)) ? { can: 'deu', tu: k.tu } : k); return v;
}
/** Thành phần còn thiếu, theo đúng loại. Trả tên các ô phải hỏi người dùng: so | dia-danh | ngay | ho-ten | ho-ten-2 */
export function thieu(v, dien = {}) {
  const ra = [], bb = v.tenLoai && /^bien ban/.test(khong(cau(v.tenLoai))), can = (k, co) => { if (!co && dien[k] === undefined) ra.push(k); };
  can('so', v.so); if (!bb || v.ngay) { can('dia-danh', v.diaDanh); can('ngay', v.ngay && /\d/.test(cau(v.ngay))); } v.ky.forEach((k, i) => can(i ? 'ho-ten-2' : 'ho-ten', k.ten)); return ra;
}
/** Năm phần để kiểm trên màn hình: có, thiếu gì */
export function namPhan(v, dien) {
  const t = thieu(v, dien), co = (...k) => k.some(x => t.includes(x));
  return [{ k: 'quoc-hieu', ok: !!v.quocHieu && !!v.tieuNgu }, { k: 'co-quan', ok: !co('so') && v.coQuan.length > 0 && (v.loai === 'cong-van' ? v.vv.length > 0 : !!v.tenLoai), thieu: t.filter(x => x === 'so'), so: (v.so ? cau(v.so) : dien.so || '').replace(/^s[ốoô]\s*:?\s*/i, ''), trich: v.loai === 'cong-van' ? v.vv.map(cau).join(' ') : [v.tenLoai ? cau(v.tenLoai) : '', ...v.trichYeu.map(cau)].join(' ').trim() }, { k: 'dia-danh', ok: !co('dia-danh', 'ngay'), thieu: t.filter(x => x === 'dia-danh' || x === 'ngay'), chu: [dien['dia-danh'] || v.diaDanh, dien.ngay || (v.ngay ? cau(v.ngay) : '')].filter(Boolean).join(', ') }, { k: 'noi-dung', ok: v.than.length > 0 }, { k: 'noi-nhan', ok: !co('ho-ten', 'ho-ten-2') && v.ky.length > 0, khongKy: !v.ky.length, thieu: t.filter(x => /^ho-ten/.test(x)) }];
}
/** Trích yếu làm tên tệp gợi ý; không có thì trả rỗng */
export function trichYeu(trang) {
  const cau = tu => tu.map(t => t.k === 1 && t.dung && t.goi ? t.goi[0] : t.s).join(' ').replace(/\s+/g, ' ').trim();   // tên tệp chỉ là gợi ý, chữ lệch dấu thì lấy cụm đúng
  const loai = nhanLoai(trang); if (loai === 'khac') return ''; const v = tach(trang, loai), s = loai === 'cong-van' ? v.vv.map(cau).join(' ').replace(/^(v\s*\/\s*v|về việc)\s*:?\s*/i, '') : [v.tenLoai ? cau(v.tenLoai).toLowerCase() : '', v.trichYeu.map(cau).join(' ').replace(/^(v\s*\/\s*v)\s*:?\s*/i, V0.veViec + ' ').replace(/^\p{Lu}(?=\p{Ll})/u, c => c.toLowerCase())].join(' '); const g = s.replace(/\s+/g, ' ').replace(/[.;,:\s]+$/, '').trim(); return g ? g.replace(/^./, c => c.toUpperCase()).slice(0, 90).trim() : '';
}
