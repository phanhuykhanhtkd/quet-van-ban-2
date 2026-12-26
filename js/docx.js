/* Ghi tệp Word (.docx): A4, Times New Roman 14, chữ đen, không nền. Hai cách: giống bản gốc (taoDocx) và đúng thể thức văn bản hành chính (taoTheThuc).
 * Khối của bo-cuc.js; chữ: { s, dam?, ng?, co? } */
import { goiZip } from './pdf.js';
import { CHU } from './chu.js';
export const KIEU_WORD = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const MM = v => Math.round(v * 1440 / 25.4), CAN = { trai: 'left', giua: 'center', phai: 'right', deu: 'both' };
export const xml = s => String(s).normalize('NFC').replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const DAU_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', GOI = 'http://schemas.openxmlformats.org/package/2006/', LK = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
export const dongGoiXml = tep => goiZip(tep.map(([t, nd]) => [t, typeof nd === 'string' ? new TextEncoder().encode(nd) : nd]));
/** Các dòng quan hệ giữa các phần trong gói Office */
export const lienKet = ds => DAU_XML + '<Relationships xmlns="' + GOI + 'relationships">' + ds.map(([id, loai, dich]) => '<Relationship Id="' + id + '" Type="' + LK + '/' + loai + '" Target="' + dich + '"/>').join('') + '</Relationships>';
function doan(d, { ngat, co, sat } = {}) {
  const c = CAN[d.can] ? d.can : 'deu', gop = [];
  d.tu.forEach((t, i) => { const o = gop[gop.length - 1], kieu = [t.dam ? 1 : 0, t.ng ? 1 : 0, t.co || co || 0].join(); if (o && o.kieu === kieu) o.s += ' ' + t.s; else { if (o) o.s += ' '; gop.push({ kieu, t, s: t.s }); } });
  return '<w:p><w:pPr>' + (ngat ? '<w:pageBreakBefore/>' : '') + (sat ? '<w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/>' : '') + (c === 'deu' ? '<w:ind w:firstLine="' + MM(12.7) + '"/>' : '') + '<w:jc w:val="' + CAN[c] + '"/></w:pPr>' +
    gop.map(({ t, s }) => { const z = t.co || co, k = (t.dam ? '<w:b/>' : '') + (t.ng ? '<w:i/>' : '') + (z ? '<w:sz w:val="' + Math.round(z * 2) + '"/><w:szCs w:val="' + Math.round(z * 2) + '"/>' : ''); return '<w:r>' + (k ? '<w:rPr>' + k + '</w:rPr>' : '') + '<w:t xml:space="preserve">' + xml(s) + '</w:t></w:r>'; }).join('') + '</w:p>';
}
const bang = (hang, rong, vien, RONG = 160) => '<w:tbl><w:tblPr><w:tblW w:w="' + MM(RONG) + '" w:type="dxa"/>' + (vien ? '<w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(v => '<w:' + v + ' w:val="single" w:sz="4" w:space="0" w:color="auto"/>').join('') + '</w:tblBorders>' : '') + '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="' + (vien ? 80 : 0) + '" w:type="dxa"/><w:right w:w="' + (vien ? 80 : 0) + '" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' + rong.map(r => '<w:gridCol w:w="' + MM(RONG * r) + '"/>').join('') + '</w:tblGrid>' + hang.map(h => '<w:tr>' + h.map((o, i) => '<w:tc><w:tcPr><w:tcW w:w="' + MM(RONG * rong[i]) + '" w:type="dxa"/></w:tcPr>' + (o || '<w:p/>') + '</w:tc>').join('') + '</w:tr>').join('') + '</w:tbl>';
/** Bảng có ô gộp, bề rộng cột lấy đúng theo bản gốc */
function bangGop({ bang: B, gop, rong, lap: k0 }, RONG) {
  const o = {}; gop.forEach(g => { for (let r = 0; r < g.rs; r++) o[g.r + r + ',' + g.c] = [g, r]; }); const vien = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(v => '<w:' + v + ' w:val="single" w:sz="4" w:space="0" w:color="auto"/>').join('');
  return '<w:tbl><w:tblPr><w:tblW w:w="' + MM(RONG) + '" w:type="dxa"/><w:tblBorders>' + vien + '</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' + rong.map(r => '<w:gridCol w:w="' + MM(RONG * r) + '"/>').join('') + '</w:tblGrid>' + B.map((h, r) => '<w:tr><w:trPr><w:cantSplit/>' + (k0 && !r ? '<w:tblHeader/>' : '') + '</w:trPr>' + h.map((_, c) => { const x = o[r + ',' + c]; if (!x) return ''; const [g, k] = x, w = rong.slice(c, c + g.cs).reduce((a, b) => a + b, 0); return '<w:tc><w:tcPr><w:tcW w:w="' + MM(RONG * w) + '" w:type="dxa"/>' + (g.cs > 1 ? '<w:gridSpan w:val="' + g.cs + '"/>' : '') + (g.rs > 1 ? '<w:vMerge' + (k ? '' : ' w:val="restart"') + '/>' : '') + '<w:vAlign w:val="center"/></w:tcPr>' + (k ? '<w:p/>' : doan({ can: g.can, tu: B[g.r][g.c] }, { co: 13, sat: true })) + '</w:tc>'; }).join('') + '</w:tr>').join('') + '</w:tbl>';
}
const TRONG = '<w:p><w:pPr><w:spacing w:before="0" w:after="60" w:line="120" w:lineRule="exact"/></w:pPr></w:p>';
function khoi(k, ngat, R = 160) {
  const dau = ngat && !k.tu ? '<w:p><w:pPr><w:pageBreakBefore/><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr></w:p>' : ''; if (k.tu) return doan(k, { ngat });
  if (k.cot) { const qh = /C[ỘO]NG H[ÒO][AÀ]?/i.test(k.cot[1].map(d => d.tu.map(t => t.s).join(' ')).join(' ')), tl = qh ? 0.4 : Math.min(0.65, Math.max(0.35, k.tl || 0.5)); return dau + bang([k.cot.map(c => c.map(d => doan(d, { co: qh ? 12.5 : 13, sat: true })).join(''))], [tl, 1 - tl], false, R) + TRONG; }
  if (k.gop) return dau + bangGop(k, R) + TRONG;
  const n = Math.max(...k.bang.map(h => h.length)), dai = Array.from({ length: n }, (_, i) => Math.min(60, Math.max(4, ...k.bang.map(h => (h[i] || []).map(t => t.s).join(' ').length)))), tong = dai.reduce((a, b) => a + b, 0);
  return dau + bang(k.bang.map(h => Array.from({ length: n }, (_, i) => doan({ can: 'trai', tu: h[i] || [] }, { co: 13, sat: true }))), dai.map(d => d / tong), true, R) + TRONG;
}
/** Trình bày giống bản gốc: giữ thứ tự khối như trên ảnh */
export const taoDocx = (trang, o) => goi(trang.map((t, i) => (t.length ? t : [{ can: 'trai', tu: [] }]).map((k, j) => khoi(k, i > 0 && !j)).join('')).join(''), o);
function goi(than, { le = [20, 20, 20, 30], ngang } = {}) {
  const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"', L = 'application/vnd.openxmlformats-officedocument.wordprocessingml.', FONT = '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/>';
  return dongGoiXml([
    ['[Content_Types].xml', DAU_XML + '<Types xmlns="' + GOI + 'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="' + L + 'document.main+xml"/><Override PartName="/word/styles.xml" ContentType="' + L + 'styles+xml"/><Override PartName="/word/header1.xml" ContentType="' + L + 'header+xml"/></Types>'],
    ['_rels/.rels', lienKet([['rId1', 'officeDocument', 'word/document.xml']])], ['word/_rels/document.xml.rels', lienKet([['rId1', 'styles', 'styles.xml'], ['rId2', 'header', 'header1.xml']])],
    ['word/styles.xml', DAU_XML + '<w:styles ' + W + '><w:docDefaults><w:rPrDefault><w:rPr>' + FONT + '<w:sz w:val="28"/><w:szCs w:val="28"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>'],
    ['word/header1.xml', DAU_XML + '<w:hdr ' + W + '><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>2</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:hdr>'],
    ['word/document.xml', DAU_XML + '<w:document ' + W + ' xmlns:r="' + LK + '"><w:body>' + than + '<w:sectPr><w:headerReference w:type="default" r:id="rId2"/><w:pgSz ' + (ngang ? 'w:w="16838" w:h="11906" w:orient="landscape"' : 'w:w="11906" w:h="16838"') + '/><w:pgMar w:top="' + MM(le[0]) + '" w:right="' + MM(le[1]) + '" w:bottom="' + MM(le[2]) + '" w:left="' + MM(le[3]) + '" w:header="' + MM(10) + '" w:footer="' + MM(10) + '" w:gutter="0"/><w:titlePg/></w:sectPr></w:body></w:document>']
  ]);
}
/* ---------- đúng thể thức, Phụ lục I, Phần I, Nghị định 30/2020/NĐ-CP ---------- */
/** Một đoạn. ds: [{ s, co, dam, ng }] */
const P = (ds, { can = 'center', truoc = 0, sau = 0, dong = 240, thut = 0, trai = 0, giuSau } = {}) => '<w:p><w:pPr>' + (giuSau ? '<w:keepNext/>' : '') + '<w:spacing w:before="' + truoc * 20 + '" w:after="' + sau * 20 + '" w:line="' + dong + '" w:lineRule="auto"/>' + (thut || trai ? '<w:ind' + (trai ? ' w:left="' + MM(trai) + '"' : '') + (thut ? ' w:firstLine="' + MM(thut) + '"' : '') + '/>' : '') + '<w:jc w:val="' + can + '"/>' + (ds.length ? '' : '<w:rPr><w:sz w:val="28"/></w:rPr>') + '</w:pPr>' + ds.filter(r => r.s).map(r => '<w:r><w:rPr>' + (r.dam ? '<w:b/>' : '') + (r.ng ? '<w:i/>' : '') + '<w:sz w:val="' + r.co * 2 + '"/><w:szCs w:val="' + r.co * 2 + '"/></w:rPr><w:t xml:space="preserve">' + xml(r.s) + '</w:t></w:r>').join('') + '</w:p>';
/** Đường kẻ ngang nét liền, cân đối dưới dòng chữ: viền dưới của một đoạn cao 2 pt */
const ke = (rong, dai, sau = 6) => '<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="0" w:color="000000"/></w:pBdr><w:spacing w:before="0" w:after="' + sau * 20 + '" w:line="40" w:lineRule="exact"/><w:ind w:left="' + MM((rong - dai) / 2) + '" w:right="' + MM((rong - dai) / 2) + '"/><w:jc w:val="center"/></w:pPr></w:p>';
const cotKhongVien = (rong, o) => '<w:tbl><w:tblPr><w:tblW w:w="' + MM(rong[0] + rong[1]) + '" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' + rong.map(r => '<w:gridCol w:w="' + MM(r) + '"/>').join('') + '</w:tblGrid><w:tr><w:trPr><w:cantSplit/></w:trPr>' + o.map((x, i) => '<w:tc><w:tcPr><w:tcW w:w="' + MM(rong[i]) + '" w:type="dxa"/></w:tcPr>' + (x || '<w:p/>') + '</w:tc>').join('') + '</w:tr></w:tbl>';
const chuoi = tu => tu.map(t => t.s).join(' ').replace(/\s+/g, ' ').trim();
/** Bề rộng ước lượng của dòng chữ (mm), để kẻ đúng 1/3 đến 1/2 dòng */
const rongChu = (s, co) => [...s].reduce((t, c) => t + (c === ' ' ? .25 : /\p{Lu}/u.test(c) ? .72 : /[ilt.,:;'-]/.test(c) ? .3 : .5), 0) * co * 25.4 / 72;
const TRONG_VB = 165;
/** v: kết quả của the-thuc.js tach(); dien: phần người dùng điền thêm { so, 'dia-danh', ngay, 'ho-ten', 'ho-ten-2' } */
export function taoTheThuc(v, dien = {}) {
  const T = 65, PH = 100, trai = [], phai = [], than = [], noi = (tu, o) => [Object.assign({ s: chuoi(tu) }, o)];
  v.chuQuan.forEach(t => trai.push(P(noi(t, { co: 13 })))); v.coQuan.forEach(t => trai.push(P(noi(t, { co: 13, dam: 1 })))); if (v.coQuan.length) trai.push(ke(T, Math.round(Math.max(10, Math.min(30, Math.min(T, rongChu(chuoi(v.coQuan[v.coQuan.length - 1]), 13)) * .42)))));
  const so = v.so ? chuoi(v.so) : dien.so; if (so) trai.push(P([{ s: so, co: 13 }], { sau: v.vv.length ? 6 : 0 })); if (v.vv.length) trai.push(P(noi(v.vv.flat(), { co: 12 })));
  if (v.quocHieu) phai.push(P(noi(v.quocHieu, { co: 13, dam: 1 }))); if (v.tieuNgu) phai.push(P(noi(v.tieuNgu, { co: 14, dam: 1 })), ke(PH, 62));
  const dia = v.diaDanh || dien['dia-danh'] || '', ngay = v.ngay && /\d/.test(chuoi(v.ngay)) ? chuoi(v.ngay) : dien.ngay || (v.ngay ? chuoi(v.ngay) : ''); if (dia || ngay) phai.push(P([{ s: [dia, ngay].filter(Boolean).join(', '), co: 14, ng: 1 }]));
  if (trai.length || phai.length) than.push(cotKhongVien([T, PH], [trai.join(''), phai.join('')]));
  if (v.tenLoai) { than.push(P(noi(v.tenLoai, { co: 14, dam: 1 }), { truoc: 18, giuSau: 1 })); v.trichYeu.forEach(t => than.push(P(noi(t, { co: 14, dam: 1 }), { giuSau: 1 }))); if (v.trichYeu.length) than.push(ke(TRONG_VB, Math.round(Math.max(20, Math.min(70, Math.min(TRONG_VB, rongChu(chuoi(v.trichYeu[v.trichYeu.length - 1]), 14)) * .42))), 12)); }
  v.kinhGui.forEach((t, i) => than.push(P(noi(t, { co: 14 }), i ? { can: 'left', trai: 45, sau: i === v.kinhGui.length - 1 ? 12 : 0 } : { truoc: 18, sau: v.kinhGui.length > 1 ? 0 : 12 })));
  v.than.forEach((k, i) => {
    if (!k.tu) { than.push(khoi(k, false, TRONG_VB)); return; } const s = chuoi(k.tu); if (!s) return; const c = s.replace(/[^\p{L}]/gu, ''), hoa = c.length > 1 && !/\p{Ll}/u.test(c), kho = !v.kinhGui.length && !i && v.tenLoai && !v.trichYeu.length, dieu = s.match(/^((Điều|Chương|Mục|Phần)\s+[\dIVX]+\s*[.:]?)\s*(.*)$/u);
    if (k.can === 'giua') { than.push(P([{ s, co: 14, dam: hoa || /^(Chương|Mục|Phần)\s/.test(s) ? 1 : 0 }], { truoc: hoa ? 6 : 0, sau: 6, giuSau: hoa })); return; }
    const o = { can: 'both', sau: 6, dong: 276, thut: 12.7, truoc: kho ? 12 : 0 }; if (k.tu.some(t => t.dam || t.ng)) { const r = []; k.tu.forEach(t => { const m = (t.dam ? 1 : 0) + (t.ng ? 2 : 0), a = r[r.length - 1]; if (a && a.m === m) a.s += ' ' + t.s; else { if (a) a.s += ' '; r.push({ s: t.s, m, co: 14, dam: t.dam, ng: t.ng }); } }); than.push(P(r, o)); }
    else if (dieu && dieu[2].length === 4 && /^\u0110/.test(dieu[2])) than.push(P(dieu[3].length < 90 && !/[.;:]$/.test(dieu[3]) ? [{ s, co: 14, dam: 1 }] : [{ s: dieu[1] + ' ', co: 14, dam: 1 }, { s: dieu[3], co: 14 }], o)); else than.push(P([{ s, co: 14, dam: hoa ? 1 : 0, ng: /^Căn cứ\s/.test(s) && v.tenLoai ? 1 : 0 }], o));
  });
  // ---- nơi nhận bên trái, người ký bên phải; biên bản có hai người ký thì nơi nhận nằm dưới
  const nn = v.noiNhan.length || v.coNoiNhan ? P([{ s: CHU.vanBan.noiNhan, co: 12, dam: 1, ng: 1 }], { can: 'left' }) + v.noiNhan.map(t => P([{ s: chuoi(t).replace(/^[-–•*]?\s*/, '- '), co: 11 }], { can: 'left' })).join('') : '';
  const ky = (k, ten) => k.quyen.concat(k.chucVu).map(t => P(noi(t, { co: 14, dam: 1 }))).join('') + k.ghi.map(t => P(noi(t, { co: 14, ng: 1 }))).join('') + P([]).repeat(4) + P(ten ? [{ s: ten, co: 14, dam: 1 }] : []), ten = i => v.ky[i].ten ? chuoi(v.ky[i].ten) : dien[i ? 'ho-ten-2' : 'ho-ten'] || '';
  const cach = '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="160" w:lineRule="exact"/></w:pPr></w:p>', duoi = '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr></w:p>';
  if (v.ky.length > 1) { than.push(cach, cotKhongVien([82.5, 82.5], [ky(v.ky[0], ten(0)), ky(v.ky[1], ten(1))])); if (nn) than.push(cach, nn); } else if (v.ky.length || nn) than.push(cach, cotKhongVien([78, 87], [nn, v.ky.length ? ky(v.ky[0], ten(0)) : ''])); than.push(duoi);
  v.kem.forEach(t => (t.length ? t : [{ can: 'trai', tu: [] }]).forEach((k, i) => than.push(khoi(k, !i, TRONG_VB))));
  return goi(than.join(''), { le: [20, 15, 20, 30] });
}
