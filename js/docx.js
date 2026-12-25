/* Ghi tệp Word (.docx): A4, Times New Roman 14, lề trên 20, dưới 20, trái 30, phải 20 mm. Hai cột (quốc hiệu, nơi nhận) nằm trong bảng không viền.
 * trang: [[khối của bo-cuc.js]]; chữ: { s, k?: cần kiểm (tô vàng), dam?, ng?, co? } */
import { goiZip } from './pdf.js';
export const KIEU_WORD = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const MM = v => Math.round(v * 1440 / 25.4), RONG = 160, CAN = { trai: 'left', giua: 'center', phai: 'right', deu: 'both' };
export const xml = s => String(s).normalize('NFC').replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const DAU_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', GOI = 'http://schemas.openxmlformats.org/package/2006/', LK = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
export const dongGoiXml = tep => goiZip(tep.map(([t, nd]) => [t, typeof nd === 'string' ? new TextEncoder().encode(nd) : nd]));
/** Các dòng quan hệ giữa các phần trong gói Office */
export const lienKet = ds => DAU_XML + '<Relationships xmlns="' + GOI + 'relationships">' + ds.map(([id, loai, dich]) => '<Relationship Id="' + id + '" Type="' + LK + '/' + loai + '" Target="' + dich + '"/>').join('') + '</Relationships>';
function doan(d, { ngat, co, sat } = {}) {
  const c = CAN[d.can] ? d.can : 'deu', gop = [];
  d.tu.forEach((t, i) => { const o = gop[gop.length - 1], kieu = [t.k ? 1 : 0, t.dam ? 1 : 0, t.ng ? 1 : 0, t.co || co || 0].join(); if (o && o.kieu === kieu) o.s += ' ' + t.s; else { if (o) o.s += ' '; gop.push({ kieu, t, s: t.s }); } });
  return '<w:p><w:pPr>' + (ngat ? '<w:pageBreakBefore/>' : '') + (sat ? '<w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/>' : '') + (c === 'deu' ? '<w:ind w:firstLine="' + MM(12.7) + '"/>' : '') + '<w:jc w:val="' + CAN[c] + '"/></w:pPr>' +
    gop.map(({ t, s }) => { const z = t.co || co, k = (t.dam ? '<w:b/>' : '') + (t.ng ? '<w:i/>' : '') + (z ? '<w:sz w:val="' + Math.round(z * 2) + '"/><w:szCs w:val="' + Math.round(z * 2) + '"/>' : '') + (t.k ? '<w:highlight w:val="yellow"/>' : ''); return '<w:r>' + (k ? '<w:rPr>' + k + '</w:rPr>' : '') + '<w:t xml:space="preserve">' + xml(s) + '</w:t></w:r>'; }).join('') + '</w:p>';
}
const bang = (hang, rong, vien) => '<w:tbl><w:tblPr><w:tblW w:w="' + MM(RONG) + '" w:type="dxa"/>' + (vien ? '<w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(v => '<w:' + v + ' w:val="single" w:sz="4" w:space="0" w:color="auto"/>').join('') + '</w:tblBorders>' : '') + '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="' + (vien ? 80 : 0) + '" w:type="dxa"/><w:right w:w="' + (vien ? 80 : 0) + '" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' + rong.map(r => '<w:gridCol w:w="' + MM(RONG * r) + '"/>').join('') + '</w:tblGrid>' + hang.map(h => '<w:tr>' + h.map((o, i) => '<w:tc><w:tcPr><w:tcW w:w="' + MM(RONG * rong[i]) + '" w:type="dxa"/></w:tcPr>' + (o || '<w:p/>') + '</w:tc>').join('') + '</w:tr>').join('') + '</w:tbl>';
/** Bảng có ô gộp, bề rộng cột lấy đúng theo bản gốc */
function bangGop({ bang: B, gop, rong, lap: k0 }) {
  const o = {}; gop.forEach(g => { for (let r = 0; r < g.rs; r++) o[g.r + r + ',' + g.c] = [g, r]; }); const vien = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(v => '<w:' + v + ' w:val="single" w:sz="4" w:space="0" w:color="auto"/>').join('');
  return '<w:tbl><w:tblPr><w:tblW w:w="' + MM(RONG) + '" w:type="dxa"/><w:tblBorders>' + vien + '</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' + rong.map(r => '<w:gridCol w:w="' + MM(RONG * r) + '"/>').join('') + '</w:tblGrid>' + B.map((h, r) => '<w:tr><w:trPr><w:cantSplit/>' + (k0 && !r ? '<w:tblHeader/>' : '') + '</w:trPr>' + h.map((_, c) => { const x = o[r + ',' + c]; if (!x) return ''; const [g, k] = x, w = rong.slice(c, c + g.cs).reduce((a, b) => a + b, 0); return '<w:tc><w:tcPr><w:tcW w:w="' + MM(RONG * w) + '" w:type="dxa"/>' + (g.cs > 1 ? '<w:gridSpan w:val="' + g.cs + '"/>' : '') + (g.rs > 1 ? '<w:vMerge' + (k ? '' : ' w:val="restart"') + '/>' : '') + '<w:vAlign w:val="center"/></w:tcPr>' + (k ? '<w:p/>' : doan({ can: g.can, tu: B[g.r][g.c] }, { co: 13, sat: true })) + '</w:tc>'; }).join('') + '</w:tr>').join('') + '</w:tbl>';
}
const TRONG = '<w:p><w:pPr><w:spacing w:before="0" w:after="60" w:line="120" w:lineRule="exact"/></w:pPr></w:p>';
function khoi(k, ngat) {
  const dau = ngat && !k.tu ? '<w:p><w:pPr><w:pageBreakBefore/><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr></w:p>' : ''; if (k.tu) return doan(k, { ngat });
  if (k.cot) { const qh = /C[ỘO]NG H[ÒO][AÀ]?/i.test(k.cot[1].map(d => d.tu.map(t => t.s).join(' ')).join(' ')), tl = qh ? 0.4 : Math.min(0.65, Math.max(0.35, k.tl || 0.5)); return dau + bang([k.cot.map(c => c.map(d => doan(d, { co: qh ? 12.5 : 13, sat: true })).join(''))], [tl, 1 - tl]) + TRONG; }
  if (k.gop) return dau + bangGop(k) + TRONG;
  const n = Math.max(...k.bang.map(h => h.length)), dai = Array.from({ length: n }, (_, i) => Math.min(60, Math.max(4, ...k.bang.map(h => (h[i] || []).map(t => t.s).join(' ').length)))), tong = dai.reduce((a, b) => a + b, 0);
  return dau + bang(k.bang.map(h => Array.from({ length: n }, (_, i) => doan({ can: 'trai', tu: h[i] || [] }, { co: 13, sat: true }))), dai.map(d => d / tong), true) + TRONG;
}
/** ghiChu: dòng nhắc ở đầu tệp, người dùng xóa được */
export function taoDocx(trang, { ghiChu = '', le = [20, 20, 20, 30], ngang } = {}) {
  const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"', L = 'application/vnd.openxmlformats-officedocument.wordprocessingml.', FONT = '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/>';
  const than = (ghiChu ? '<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:i/><w:color w:val="A3211B"/><w:sz w:val="22"/></w:rPr><w:t>' + xml(ghiChu) + '</w:t></w:r></w:p>' : '') + trang.map((t, i) => (t.length ? t : [{ can: 'trai', tu: [] }]).map((k, j) => khoi(k, i > 0 && !j)).join('')).join('');
  return dongGoiXml([
    ['[Content_Types].xml', DAU_XML + '<Types xmlns="' + GOI + 'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="' + L + 'document.main+xml"/><Override PartName="/word/styles.xml" ContentType="' + L + 'styles+xml"/><Override PartName="/word/header1.xml" ContentType="' + L + 'header+xml"/></Types>'],
    ['_rels/.rels', lienKet([['rId1', 'officeDocument', 'word/document.xml']])], ['word/_rels/document.xml.rels', lienKet([['rId1', 'styles', 'styles.xml'], ['rId2', 'header', 'header1.xml']])],
    ['word/styles.xml', DAU_XML + '<w:styles ' + W + '><w:docDefaults><w:rPrDefault><w:rPr>' + FONT + '<w:sz w:val="28"/><w:szCs w:val="28"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>'],
    ['word/header1.xml', DAU_XML + '<w:hdr ' + W + '><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>2</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:hdr>'],
    ['word/document.xml', DAU_XML + '<w:document ' + W + ' xmlns:r="' + LK + '"><w:body>' + than + '<w:sectPr><w:headerReference w:type="default" r:id="rId2"/><w:pgSz ' + (ngang ? 'w:w="16838" w:h="11906" w:orient="landscape"' : 'w:w="11906" w:h="16838"') + '/><w:pgMar w:top="' + MM(le[0]) + '" w:right="' + MM(le[1]) + '" w:bottom="' + MM(le[2]) + '" w:left="' + MM(le[3]) + '" w:header="' + MM(10) + '" w:footer="' + MM(10) + '" w:gutter="0"/><w:titlePg/></w:sectPr></w:body></w:document>']
  ]);
}
