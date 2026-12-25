/* Luồng chuyển đổi tệp. Bấm Dừng là tắt hẳn luồng này.
 * office: Word, Excel, PowerPoint đời mới → PDF bằng office2pdf (WebAssembly, Apache 2.0), phông thay thế cùng bề rộng chữ: Tinos cho Times New Roman, Liberation Sans cho Arial, Carlito cho Calibri (OFL). ke: tìm bảng có kẻ ô trên ảnh trang. */
'use strict';
const GOC = new URL('../thu-vien/office2pdf/', self.location.href).href, KIEU = ['Regular', 'Bold', 'Italic', 'BoldItalic'], daNap = new Set(); let may = null, nap = false;  // wasm_bindgen khai báo bằng let nên gọi thẳng tên, không qua self
async function lay(f, bao) {
  let r; try { r = await fetch(GOC + f); } catch (e) { throw new Error('mang'); } if (!r.ok) throw new Error('mang');
  const d = r.body.getReader(), m = []; let n = 0; for (;;) { const { done, value } = await d.read(); if (done) break; m.push(value); n += value.length; bao(value.length); } return new Blob(m);
}
const bung = b => new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
/** bo: các bộ phông tệp này cần. Bộ nào nạp rồi thì thôi */
async function mo(bo, tong, bao) {
  let n = 0; const b1 = k => { n += k; bao(Math.min(1, n / tong)); }, goc = may || (may = (async () => {
    const [wasm, dau] = await Promise.all([lay('office2pdf_bg.wasm.gz', b1), lay('DejaVuSansMono.ttf.gz', b1)]);
    if (!nap) { importScripts(GOC + 'office2pdf.js'); nap = true; } await wasm_bindgen({ module_or_path: await bung(wasm) });
    const c = new wasm_bindgen.Office2PdfConverter(); c.dau = new Uint8Array(await bung(dau)); return c;
  })().catch(e => { may = null; throw e; }));
  const [c, tep] = await Promise.all([goc, Promise.all(bo.filter(b => !daNap.has(b)).flatMap(b => KIEU.map(k => lay(b + '-' + k + '.ttf.gz', b1))))]); for (const p of tep) c.registerFont(new Uint8Array(await bung(p))); bo.forEach(b => daNap.add(b));
  if (c.dau) { c.registerFont(c.dau); c.dau = null; c.setLastResortFontFamily('Tinos'); } return c;   // DejaVu có đủ ô vuông, dấu tích; nạp sau cùng nên chỉ dùng khi phông khác thiếu
}
/** Tìm bảng có đường kẻ. px: điểm ảnh RGBA, mm: số điểm ảnh mỗi mi-li-mét. Trả [{ x: [mép cột], y: [mép hàng], o: [{ r, c, rs, cs }] }] */
function timBang(px, w, h, mm) {
  const den = new Uint8Array(w * h); for (let i = 0, k = 0; i < den.length; i++, k += 4) den[i] = px[k] * 77 + px[k + 1] * 150 + px[k + 2] * 29 < 185 * 256 ? 1 : 0;
  const dong = (A, B, at, dai) => {                                   // các đoạn thẳng dài dọc theo trục B
    const ra = []; let mo1 = []; for (let a = 0; a < A; a++) {
      const nay = []; let d = -1, ho = 0; for (let b = 0; b <= B; b++) { if (b < B && at(a, b)) { if (d < 0) d = b; ho = 0; } else if (d >= 0 && (b === B || ++ho > 2)) { const c = b - ho; if (c - d >= dai) nay.push([d, c]); d = -1; ho = 0; } }
      const con = []; for (const [p, q] of nay) { const g = mo1.find(m => a - m.a1 <= 2 && p < m.q + 3 && q > m.p - 3); if (g) { g.a1 = a; g.p = Math.min(g.p, p); g.q = Math.max(g.q, q); con.push(g); } else { const m = { a0: a, a1: a, p, q }; ra.push(m); con.push(m); } } mo1 = mo1.filter(m => a - m.a1 <= 2 && !con.includes(m)).concat([...new Set(con)]);
    } return ra.filter(m => m.a1 - m.a0 < mm * 1.5).map(m => ({ a: (m.a0 + m.a1) / 2, p: m.p, q: m.q }));
  };
  const N = dong(h, w, (y, x) => den[y * w + x], mm * 12), D = dong(w, h, (x, y) => den[y * w + x], mm * 4.5), S = mm * 0.9, cha = N.concat(D).map((_, i) => i), goc = i => cha[i] === i ? i : (cha[i] = goc(cha[i]));
  N.forEach((n, i) => D.forEach((d, j) => { if (d.a > n.p - S && d.a < n.q + S && n.a > d.p - S && n.a < d.q + S) cha[goc(i)] = goc(N.length + j); }));
  const nhom = new Map(); N.forEach((n, i) => { const g = goc(i); if (!nhom.has(g)) nhom.set(g, [[], []]); nhom.get(g)[0].push(n); }); D.forEach((d, j) => { const g = nhom.get(goc(N.length + j)); if (g) g[1].push(d); });
  const gom = ds => { const r = []; ds.map(v => v.a).sort((a, b) => a - b).forEach(v => { if (!r.length || v - r[r.length - 1] > mm * 1.6) r.push(v); }); return r; };
  return [...nhom.values()].map(([n, d]) => {
    const x = gom(d), y = gom(n), R = y.length - 1, C = x.length - 1; if (R < 1 || C < 1 || R * C < 2) return null; const thuoc = Array.from({ length: R }, () => Array(C).fill(-1)), o = [], T = mm * 1.6;
    const coDoc = (r, c) => { const g = (y[r] + y[r + 1]) / 2; return d.some(v => Math.abs(v.a - x[c]) < T && v.p < g && v.q > g); }, coNgang = (r, c) => { const g = (x[c] + x[c + 1]) / 2; return n.some(v => Math.abs(v.a - y[r]) < T && v.p < g && v.q > g); };
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { if (thuoc[r][c] >= 0) continue; let cs = 1, rs = 1; while (c + cs < C && thuoc[r][c + cs] < 0 && !coDoc(r, c + cs)) cs++; mr: while (r + rs < R) { for (let k = 0; k < cs; k++) if (coNgang(r + rs, c + k) || thuoc[r + rs][c + k] >= 0) break mr; rs++; } for (let a = 0; a < rs; a++) for (let b = 0; b < cs; b++) thuoc[r + a][c + b] = o.length; o.push({ r, c, rs, cs }); }
    return o.length < 2 ? null : { x, y, o };
  }).filter(Boolean).sort((a, b) => a.y[0] - b.y[0]);
}
onmessage = async e => {
  const { id, viec, dl } = e.data;
  try {
    if (viec === 'ke') return postMessage({ id, kq: { bang: timBang(dl.px, dl.w, dl.h, dl.mm) } });
    const c = await mo(dl.bo, dl.tong, k => postMessage({ id, tien: k * 0.7 })); postMessage({ id, tien: 0.75 }); let r; try { r = c.convertToPdf(new Uint8Array(dl.buf), dl.loai); } catch (x) { throw new Error('chuyen: ' + x); }
    const pdf = r.pdf, canh = []; for (let i = 0; i < r.warningCount; i++) { const v = r.warningAt(i); canh.push([v.kind, v.element || '', v.from || '']); } postMessage({ id, kq: { buf: pdf.buffer, canh } }, [pdf.buffer]);
  } catch (x) { postMessage({ id, loi: String(x && x.message || x) }); }
};
