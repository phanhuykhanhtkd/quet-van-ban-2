/* Lớp chữ trong suốt nằm trên ảnh của trang PDF, để tìm và sao chép được. Cách làm và phông rỗng (572 byte) lấy của Tesseract, giấy phép Apache 2.0.
 * Mỗi ký tự ghi thẳng mã Unicode dựng sẵn (NFC) nên sao chép ra không lỗi dấu. */
const PHONG = 'AAEAAAAKAIAAAwAgT1MvMlbeyJQAAAEoAAAAYGNtYXAACgA0AAABkAAAAB5nbHlmFSJBJAAAAbgAAAAYaGVhZAt48WUAAACsAAAANmhoZWEMAgQCAAAA5AAAACRobXR4BAAAAAAAAYgAAAAIbG9jYQAMAAAAAAGwAAAABm1heHAABAAFAAABCAAAACBuYW1l8usW2gAAAdAAAABLcG9zdAABAAEAAAIcAAAAIAABAAAAAQAAsJRxEF8PPPUEBwgAAAAAAM+a/G4AAAAA1MOn8gAAAAAEAAgAAAAAEAACAAAAAAAAAAEAAAgA//8AAAQAAAAAAAQAAAEAAAAAAAAAAAAAAAAAAAACAAEAAAACAAQAAQAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAwAAAZAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAQABAAAAAAAAAAAAAAAAAAAAAAAAAAAAR09PRwBAAAAAAAAB//8AAAABAAGAAAAAAAAAAAAAAAAAAAABAAAAAAAABAAAAAAAAAIAAQAAAAAAFAADAAAAAAAUAAYACgAAAAAAAAAAAAAAAAAMAAAAAQAAAAAEAAgAAAMAADEhESEEAPwACAAAAAADACoAAAADAAAABQAWAAAAAQAAAAAABQALABYAAwABBAkABQAWAAAAVgBlAHIAcwBpAG8AbgAgADEALgAwVmVyc2lvbiAxLjAAAAEAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAA=', BANDO = 'eNrtwgEJAAAAAqD6fzpoh2gaAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgBsA/wAQ';
const nhiPhan = b => Uint8Array.from(atob(b), c => c.charCodeAt(0)), PT = 72 / 25.4, so = v => String(Math.round(v * 100) / 100);
/** Các đối tượng phông; n: số của đối tượng đầu tiên. Trả [[số, [mảnh…]]] */
export function phongRong(n) {
  const f = nhiPhan(PHONG), m = nhiPhan(BANDO), cm = '/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo\n<<\n/Registry (Adobe)\n/Ordering (UCS)\n/Supplement 0\n>> def\n/CMapName /Adobe-Identify-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n1 beginbfrange\n<0000> <FFFF> <0000>\nendbfrange\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend';
  return [[n, ['<</Type/Font/Subtype/Type0/BaseFont/GlyphLessFont/Encoding/Identity-H/DescendantFonts[' + (n + 1) + ' 0 R]/ToUnicode ' + (n + 3) + ' 0 R>>']],
    [n + 1, ['<</Type/Font/Subtype/CIDFontType2/BaseFont/GlyphLessFont/CIDToGIDMap ' + (n + 2) + ' 0 R/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor ' + (n + 4) + ' 0 R/DW 500>>']],
    [n + 2, ['<</Length ' + m.length + '/Filter/FlateDecode>>\nstream\n', m, '\nendstream']], [n + 3, ['<</Length ' + cm.length + '>>\nstream\n' + cm + '\nendstream']],
    [n + 4, ['<</Type/FontDescriptor/FontName/GlyphLessFont/Ascent 1000/Descent -1/CapHeight 1000/Flags 5/FontBBox[0 0 500 1000]/ItalicAngle 0/StemV 80/FontFile2 ' + (n + 5) + ' 0 R>>']],
    [n + 5, ['<</Length ' + f.length + '/Length1 ' + f.length + '>>\nstream\n', f, '\nendstream']]];
}
/** Lệnh ghi chữ của một trang. tu: [{ s, b: [x0, y0, x1, y1] theo phần của ảnh }], dat: chỗ đặt ảnh trên giấy (mm), H: chiều cao giấy (mm) */
export function lenhChu(tu, [X, Y, W, H1], H) {
  const dong = []; for (const t of tu) { const s = t.s.normalize('NFC'); if (!s) continue; const d = dong[dong.length - 1], [x0, y0, x1, y1] = t.b, g = (y0 + y1) / 2; if (d && x0 >= d.x - 0.002 && g > d.y0 && g < d.y1) { d.tu.push([s, x0, x1]); d.x = x1; d.y0 = Math.min(d.y0, y0); d.y1 = Math.max(d.y1, y1); } else dong.push({ tu: [[s, x0, x1]], x: x1, y0, y1 }); }
  let r = 'BT 3 Tr\n'; for (const d of dong) {
    const cao = Math.max(1, (d.y1 - d.y0) * H1 * PT), y = (H - Y - d.y1 * H1) * PT + cao * 0.18, co = cao * 0.92;
    d.tu.forEach(([s, x0, x1], i) => { const sau = d.tu[i + 1], c = sau ? s + ' ' : s, rong = Math.max(0.5, ((sau ? sau[1] : x1) - x0) * W * PT); let h = ''; for (let k = 0; k < c.length; k++) h += c.charCodeAt(k).toString(16).padStart(4, '0'); r += '/U ' + so(co) + ' Tf ' + so(rong / (c.length * 0.5 * co) * 100) + ' Tz 1 0 0 1 ' + so((X + x0 * W) * PT) + ' ' + so(y) + ' Tm <' + h + '> Tj\n'; });
  } return r + 'ET';
}
