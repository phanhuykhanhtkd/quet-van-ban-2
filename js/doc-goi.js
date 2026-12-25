/* Xem nhanh bên trong tệp Office: loại tệp, tệp đời cũ, có mật khẩu, phông bảng mã cũ, số trang ghi trong tệp. Không đổi gì trong tệp. */
const OLE = [0xD0, 0xCF, 0x11, 0xE0];
async function docZip(buf) {
  const v = new DataView(buf), u = new Uint8Array(buf); let k = buf.byteLength - 22; const san = Math.max(0, k - 65536); while (k >= san && v.getUint32(k, true) !== 0x06054b50) k--; if (k < san) throw new Error('tep');
  const muc = new Map(); let p = v.getUint32(k + 16, true); const td = new TextDecoder(); for (let i = v.getUint16(k + 10, true); i > 0; i--) { if (v.getUint32(p, true) !== 0x02014b50) throw new Error('tep'); const n = v.getUint16(p + 28, true); muc.set(td.decode(u.subarray(p + 46, p + 46 + n)), { cach: v.getUint16(p + 10, true), nen: v.getUint32(p + 20, true), that: v.getUint32(p + 24, true), vt: v.getUint32(p + 42, true) }); p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true); }
  const doc = async ten => { const m = muc.get(ten); if (!m || m.that > 3e7) return ''; const d = m.vt + 30 + v.getUint16(m.vt + 26, true) + v.getUint16(m.vt + 28, true), b = u.subarray(d, d + m.nen); return m.cach ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : td.decode(b); };
  return { ten: [...muc.keys()], doc };
}
/** Trả { loai: docx|xlsx|pptx, trang: số trang ghi trong tệp hoặc 0, cu: tên phông bảng mã cũ, bo: các bộ phông thay thế cần nạp } hoặc { sai: 'doi-cu'|'khoa'|'tep' } */
export async function xemGoi(buf) {
  const d = new Uint8Array(buf, 0, Math.min(8, buf.byteLength)); if (OLE.every((b, i) => d[i] === b)) { const s = new TextDecoder('utf-16le').decode(buf.slice(0, Math.min(buf.byteLength & ~1, 4e6))); return { sai: /EncryptedPackage/.test(s) ? 'khoa' : 'doi-cu' }; }
  let z; try { z = await docZip(buf); } catch (e) { return { sai: 'tep' }; } const co = t => z.ten.some(x => x.startsWith(t)), loai = co('word/document') ? 'docx' : co('xl/workbook') ? 'xlsx' : co('ppt/presentation') ? 'pptx' : ''; if (!loai) return { sai: 'tep' };
  const app = await z.doc('docProps/app.xml'), so = t => +(app.match(new RegExp('<' + t + '>(\\d+)<')) || [])[1] || 0; let cu = '', chuDe = loai === 'pptx'; const ten = new Set(), cdTen = new Set();
  for (const t of z.ten) { if (cu || !/^(word\/(document|styles|fontTable|theme\/theme1)|xl\/styles|ppt\/slides\/slide\d+|ppt\/theme\/theme1)\.xml$/.test(t)) continue; let x; const m = (x = await z.doc(t)).match(/(?:ascii|hAnsi|cs|name|val|typeface)="(\.Vn[^"]*|VNI[- ][^"]*)"/i); if (m) cu = m[1]; if (/fontTable/.test(t)) continue; if (/asciiTheme=/.test(x)) chuDe = true; if (/theme\d/.test(t)) { for (const k of x.matchAll(/<a:latin typeface="([^"]+)"/g)) cdTen.add(k[1]); } else for (const k of x.matchAll(loai === 'docx' ? /w:ascii="([^"]+)"/g : loai === 'xlsx' ? /<name val="([^"]+)"/g : /typeface="([^"+][^"]*)"/g)) ten.add(k[1]); }
  if (chuDe) cdTen.forEach(t => ten.add(t)); const co1 = r => [...ten].some(t => r.test(t));
  return { loai, cu, bo: ['Tinos', ...(co1(/^(calibri|aptos|carlito)/i) ? ['Carlito'] : []), ...(co1(/^(?!times|tinos|calibri|aptos|carlito|cambria|symbol|wingdings|webdings|courier|georgia|garamond|palatino|book )/i) ? ['LiberationSans'] : [])], trang: loai === 'pptx' ? z.ten.filter(t => /^ppt\/slides\/slide\d+\.xml$/.test(t)).length : loai === 'docx' ? so('Pages') : 0 };
}
