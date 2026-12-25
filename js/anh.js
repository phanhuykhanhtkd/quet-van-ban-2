/* Thuật toán ảnh thuần (không đụng DOM): dò mép giấy, nắn phẳng, bộ lọc, tẩy vết, chấm chất lượng, đo khung ngắm.
 * Chép từ bản 1 (js/anh.js) rồi thêm; bản 1 không bị sửa.
 * Chạy trong Web Worker; nạp được bằng Node để kiểm thử. Tọa độ 4 góc luôn là tỉ lệ 0..1,
 * theo thứ tự trên-trái, trên-phải, dưới-phải, dưới-trái. */
(function (goc) {
  'use strict';
  const kep = (v, a, b) => v < a ? a : v > b ? b : v;
  const TOAN_KHUNG = () => [[0, 0], [1, 0], [1, 1], [0, 1]];

  /** Ảnh xám thu nhỏ (trung bình ô). Kênh xanh dương nặng hơn để giấy trắng tách khỏi bàn gỗ, da tay. */
  function xamNho(px, w, h, canh, heSo, mau) {
    const [kr, kg, kb] = heSo || [0.25, 0.35, 0.4];
    const tl = Math.min(1, canh / Math.max(w, h));
    const nw = Math.max(1, Math.round(w * tl)), nh = Math.max(1, Math.round(h * tl));
    const g = new Float32Array(nw * nh);
    const bx = w / nw, by = h / nh;
    const n = Math.max(1, Math.min(mau || 4, Math.round(bx)));     // số mẫu mỗi chiều trong một ô
    for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
      let s = 0;
      for (let j = 0; j < n; j++) {
        const sy = Math.min(h - 1, ((y + (j + 0.5) / n) * by) | 0) * w;
        for (let i = 0; i < n; i++) {
          const p = (sy + Math.min(w - 1, ((x + (i + 0.5) / n) * bx) | 0)) * 4;
          s += px[p] * kr + px[p + 1] * kg + px[p + 2] * kb;
        }
      }
      g[y * nw + x] = s / (n * n);
    }
    return { g, w: nw, h: nh };
  }

  /** Thu nhỏ tiếp từ ảnh xám đã có, khỏi đọc lại ảnh lớn */
  function thuXam(B, canh) {
    const tl = Math.min(1, canh / Math.max(B.w, B.h)), w = Math.max(1, Math.round(B.w * tl)), h = Math.max(1, Math.round(B.h * tl)), g = new Float32Array(w * h), n = new Uint16Array(w * h);
    for (let y = 0; y < B.h; y++) { const d = Math.min(h - 1, (y * h / B.h) | 0) * w; for (let x = 0; x < B.w; x++) { const i = d + Math.min(w - 1, (x * w / B.w) | 0); g[i] += B.g[y * B.w + x]; n[i]++; } }
    for (let i = 0; i < g.length; i++) g[i] /= n[i] || 1;
    return { g, w, h };
  }

  function lamMin(g, w, h, lan) {
    let a = g;
    for (let l = 0; l < lan; l++) {
      const t = new Float32Array(w * h), b = new Float32Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        t[i] = (a[x ? i - 1 : i] + 2 * a[i] + a[x < w - 1 ? i + 1 : i]) / 4;
      }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        b[i] = (t[y ? i - w : i] + 2 * t[i] + t[y < h - 1 ? i + w : i]) / 4;
      }
      a = b;
    }
    return a;
  }

  const giao = (a, b) => {                                          // đường: [cos, sin, rho]
    const d = a[0] * b[1] - a[1] * b[0];
    if (Math.abs(d) < 0.3) return null;
    return [(a[2] * b[1] - b[2] * a[1]) / d, (a[0] * b[2] - b[0] * a[2]) / d];
  };
  const dienTich = q => Math.abs(q.reduce((s, p, i) => { const n = q[(i + 1) % 4]; return s + p[0] * n[1] - n[0] * p[1]; }, 0)) / 2;
  function loi(q) {
    for (let i = 0; i < 4; i++) {
      const a = q[i], b = q[(i + 1) % 4], c = q[(i + 2) % 4];
      const ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - b[0], vy = c[1] - b[1];
      const s = (ux * vy - uy * vx) / (Math.hypot(ux, uy) * Math.hypot(vx, vy) + 1e-9);
      if (s < 0.6) return false;                                    // góc trong khoảng ~37..143 độ, cùng chiều
    }
    return true;
  }

  /** Dò 4 mép trên ảnh xám nhỏ. dau = 1: giấy sáng hơn nền; -1: giấy tối hơn nền. */
  function doTren(A, dau) {
    const { w, h } = A, g = A.min;
    const gx = new Float32Array(w * h), gy = new Float32Array(w * h);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      gx[i] = dau * ((g[i + 1 - w] + 2 * g[i + 1] + g[i + 1 + w]) - (g[i - 1 - w] + 2 * g[i - 1] + g[i - 1 + w])) / 8;
      gy[i] = dau * ((g[i + w - 1] + 2 * g[i + w] + g[i + w + 1]) - (g[i - w - 1] + 2 * g[i - w] + g[i - w + 1])) / 8;
    }
    const NG = 1.6, SO = 180, cs = [], sn = [];
    for (let t = 0; t < SO; t++) { cs.push(Math.cos(t * Math.PI / 90)); sn.push(Math.sin(t * Math.PI / 90)); }
    const D = Math.ceil(Math.hypot(w, h)), R = 2 * D + 1;
    const bau = new Float32Array(SO * R);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x, m = Math.hypot(gx[i], gy[i]);
      if (m < NG) continue;
      const t0 = Math.round(Math.atan2(gy[i], gx[i]) * 90 / Math.PI), p = Math.min(m, 6);
      for (let d = -3; d <= 3; d++) {
        const t = (t0 + d + 2 * SO) % SO;
        bau[t * R + Math.round(x * cs[t] + y * sn[t]) + D] += p;
      }
    }
    // nhóm theo hướng gradient (chỉ vào trong tờ giấy): trái, trên, phải, dưới
    const bien = [[1, 0, 0], [0, 1, 0], [-1, 0, -(w - 1)], [0, -1, -(h - 1)]];
    const nhom = [];
    for (let k = 0; k < 4; k++) {
      const ds = [], tam = k * 45, lay = [];
      for (let dt = -21; dt <= 21; dt++) {
        const t = (tam + dt + SO) % SO;
        for (let r = 1; r < R - 1; r++) { const v = bau[t * R + r] + 0.5 * (bau[t * R + r - 1] + bau[t * R + r + 1]); if (v > 60) lay.push([v, t, r, dt]); }
      }
      lay.sort((a, b) => b[0] - a[0]);
      for (const c of lay) {
        if (ds.length >= 9) break;
        if (ds.some(o => Math.abs(o.dt - c[3]) <= 4 && Math.abs(o.r - c[2]) <= 6)) continue;
        ds.push({ d: [cs[c[1]], sn[c[1]], c[2] - D], dt: c[3], r: c[2] });
      }
      ds.push({ d: bien[k], vien: true });
      nhom.push(ds);
    }
    const doCanh = (a, b, n) => {
      let co = 0, tong = 0, khac = 0;
      const sang = (x, y) => g[kep(Math.round(y), 0, h - 1) * w + kep(Math.round(x), 0, w - 1)];
      for (let i = 1; i < 36; i++) {
        const t = i / 36, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
        tong++;
        if (dau * (sang(x + n[0] * 5, y + n[1] * 5) - sang(x - n[0] * 5, y - n[1] * 5)) > 3) khac++;
        for (let o = -2; o <= 2; o++) {
          const xx = Math.round(x + n[0] * o), yy = Math.round(y + n[1] * o);
          if (xx < 1 || yy < 1 || xx >= w - 1 || yy >= h - 1) continue;
          const j = yy * w + xx;
          if (gx[j] * n[0] + gy[j] * n[1] > NG) { co++; break; }
        }
      }
      const f = (co + khac) / 2 / tong; return f < 0.75 ? f * 0.65 : f;   // mép thật: liền mạch và hai bên khác độ sáng; hàng chữ thì không
    };
    let tot = null;
    const S = w * h, lech = 0.06 * Math.max(w, h);
    for (const T of nhom[0]) for (const P of nhom[2]) {
      for (const Tr of nhom[1]) {
        const tl = giao(T.d, Tr.d), tr = giao(P.d, Tr.d);
        if (!tl || !tr || tr[0] - tl[0] < 0.12 * w) continue;            // mép trái phải nằm bên trái mép phải
        for (const Du of nhom[3]) {
          const br = giao(P.d, Du.d), bl = giao(T.d, Du.d);
          if (!br || !bl || bl[1] - tl[1] < 0.12 * h || br[1] - tr[1] < 0.12 * h || br[0] - bl[0] < 0.12 * w) continue;
          const q = [tl, tr, br, bl];
          if (q.some(p => p[0] < -lech || p[1] < -lech || p[0] > w - 1 + lech || p[1] > h - 1 + lech)) continue;
          const s = dienTich(q) / S;
          if (s < 0.12 || !loi(q)) continue;
          const vien = [Tr, P, Du, T].map(o => !!o.vien);
          if (vien.filter(Boolean).length > 2) continue;
          // chấm từng cạnh, bỏ sớm khi dù các cạnh còn lại hoàn hảo cũng không vượt được tứ giác tốt nhất
          const ds = [Tr, P, Du, T], c = [1, 1, 1, 1], nen = 0.3 * Math.sqrt(Math.min(1, s)); let bo = false;
          for (let i = 0; i < 4; i++) if (ds[i].vien) c[i] = 0.42;
          for (let i = 0; i < 4 && !bo; i++) {
            if (tot && 0.15 * (c[0] + c[1] + c[2] + c[3]) + 0.25 * Math.min(c[0], c[1], c[2], c[3]) + nen <= tot.diem) bo = true;
            else if (!ds[i].vien) c[i] = doCanh(q[i], q[(i + 1) % 4], ds[i].d);
          }
          if (bo) continue;
          const tb = (c[0] + c[1] + c[2] + c[3]) / 4, it = Math.min(c[0], c[1], c[2], c[3]);
          const diem = 0.6 * tb + 0.25 * it + 0.3 * Math.sqrt(Math.min(1, s));
          if (!tot || diem > tot.diem) tot = { q, diem, tb, it, vien, s, canh: [Tr, P, Du, T].map(o => o.d) };
        }
      }
    }
    return tot;
  }

  /** Tinh chỉnh từng cạnh trên ảnh lớn hơn: tìm chỗ đổi sáng mạnh nhất quanh cạnh rồi khớp đường thẳng. */
  function tinhChinh(B, kq, tl, dau, rong, gan) {
    const { g, w, h } = B, duong = [];
    const lay = (x, y) => {
      x = kep(x, 0, w - 1.01); y = kep(y, 0, h - 1.01);
      const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, i = y0 * w + x0;
      return (g[i] * (1 - fx) + g[i + 1] * fx) * (1 - fy) + (g[i + w] * (1 - fx) + g[i + w + 1] * fx) * fy;
    };
    for (let k = 0; k < 4; k++) {
      const n = kq.canh[k], a = kq.q[k].map(v => v * tl), b = kq.q[(k + 1) % 4].map(v => v * tl);
      if (kq.vien[k]) { duong.push([n[0], n[1], n[2] * tl]); continue; }
      const D = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / D, dy = (b[1] - a[1]) / D;
      const nx = -dy, ny = dx, doi = (nx * n[0] + ny * n[1]) >= 0 ? 1 : -1;
      let ds = [];
      const tam = rong || Math.ceil(2.6 * tl);
      for (let i = 2; i < 46; i++) {
        const t = D * i / 48, x = a[0] + dx * t, y = a[1] + dy * t;
        let m = 3, mo = null;
        for (let o = -tam; o <= tam; o += 0.5) {
          const xx = x + nx * o, yy = y + ny * o;
          if (xx < 2 || yy < 2 || xx > w - 3 || yy > h - 3) continue;
          const v = dau * doi * (lay(xx + nx * 1.5, yy + ny * 1.5) - lay(xx - nx * 1.5, yy - ny * 1.5)) * (gan ? 1 - gan * Math.abs(o) : 1);   // gan: ưu tiên mép ở gần chỗ cũ
          if (v > m) { m = v; mo = o; }
        }
        if (mo !== null) ds.push([t, mo]);
      }
      let A = 0, C = 0, ok = ds.length >= 12;
      for (let l = 0; l < 4 && ok; l++) {
        let s = 0, st = 0, so = 0, stt = 0, sto = 0;
        ds.forEach(p => { s++; st += p[0]; so += p[1]; stt += p[0] * p[0]; sto += p[0] * p[1]; });
        const den = s * stt - st * st;
        if (s < 8 || !den) { ok = false; break; }
        A = (s * sto - st * so) / den; C = (so - A * st) / s;
        const sai = ds.map(p => Math.abs(p[1] - A * p[0] - C)).sort((x, y) => x - y);
        const ng = Math.max(0.8, 2.2 * sai[sai.length >> 1]);
        ds = ds.filter(p => Math.abs(p[1] - A * p[0] - C) <= ng);
      }
      if (!ok) { A = 0; C = 0; }
      const p1 = [a[0] + nx * C, a[1] + ny * C], p2 = [b[0] + nx * (A * D + C), b[1] + ny * (A * D + C)];
      let ex = -(p2[1] - p1[1]), ey = p2[0] - p1[0]; const L = Math.hypot(ex, ey); ex /= L; ey /= L;
      duong.push([ex, ey, ex * p1[0] + ey * p1[1]]);
    }
    const q = [giao(duong[3], duong[0]), giao(duong[1], duong[0]), giao(duong[1], duong[2]), giao(duong[3], duong[2])];
    return q.every(Boolean) && loi(q) ? q : kq.q.map(p => p.map(v => v * tl));
  }

  /* Ngưỡng tin cậy, chỉnh bằng v2/kiem-thu/do-mep.js. tb: độ rõ trung bình bốn cạnh; it: cạnh yếu nhất (0..1). */
  const TIN = { tb: 0.8, it: 0.45 };

  /** Chấm lại bốn cạnh của một tứ giác đã có, cùng cách tính với doTren (dùng khi bám theo tờ giấy) */
  function chamCanh(A, q, dau) {
    const { g, w, h } = A, so = [], cat = (v, m) => kep(Math.round(v), 0, m - 1);
    for (let k = 0; k < 4; k++) {
      const a = q[k], b = q[(k + 1) % 4], D = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / D, ny = (b[0] - a[0]) / D; let co = 0, khac = 0;
      for (let i = 1; i < 36; i++) {
        const x = a[0] + (b[0] - a[0]) * i / 36, y = a[1] + (b[1] - a[1]) * i / 36, v = d => g[cat(y + ny * d, h) * w + cat(x + nx * d, w)];
        if (dau * (v(5) - v(-5)) > 3) khac++;
        for (let o = -2; o <= 2; o++) if (dau * (v(o + 1.5) - v(o - 1.5)) > 4) { co++; break; }
      }
      const f = (co + khac) / 70; so.push(f < 0.75 ? f * 0.65 : f);
    }
    return { tb: (so[0] + so[1] + so[2] + so[3]) / 4, it: Math.min(...so) };
  }

  /** Dò mép giấy. Trả { goc, tin (chắc chắn), thieuGoc, diem, tb, it } */
  function doMep(px, w, h, nhanh) {
    const B = nhanh ? null : xamNho(px, w, h, 1100, null, 2), A = B ? thuXam(B, 300) : xamNho(px, w, h, 300);
    A.min = lamMin(A.g, A.w, A.h, 2);
    let dau = 1, kq = doTren(A, 1);
    if (!kq || kq.tb < 0.72) { const k2 = doTren(A, -1); if (k2 && k2.tb > 0.8 && (!kq || k2.diem > kq.diem + 0.08)) { kq = k2; dau = -1; } }
    if (!kq || kq.tb < 0.6) return { goc: TOAN_KHUNG(), tin: false, thieuGoc: false, diem: kq ? kq.diem : 0, tb: kq ? kq.tb : 0, it: kq ? kq.it : 0 };
    let q = kq.q, W = A.w, H = A.h;
    if (!nhanh) {
      B.g = lamMin(B.g, B.w, B.h, 1);
      q = tinhChinh(B, kq, B.w / A.w, dau); W = B.w; H = B.h;
    } else q = tinhChinh({ g: A.min, w: A.w, h: A.h }, kq, 1, dau, 5);
    const tho = q.map(p => [(p[0] + 0.5) / W, (p[1] + 0.5) / H]);
    const thieuGoc = kq.vien.some(Boolean) || tho.some(p => p[0] < 0.002 || p[1] < 0.002 || p[0] > 0.998 || p[1] > 0.998);
    if (!nhanh) {                                                    // lẹm vào 0,2% để không còn viền bàn ở mép
      const cx = (tho[0][0] + tho[1][0] + tho[2][0] + tho[3][0]) / 4, cy = (tho[0][1] + tho[1][1] + tho[2][1] + tho[3][1]) / 4;
      tho.forEach(p => { p[0] += (cx - p[0]) * 0.004; p[1] += (cy - p[1]) * 0.004; });
    }
    return { goc: tho.map(p => [kep(p[0], 0, 1), kep(p[1], 0, 1)]), tin: kq.tb >= TIN.tb && kq.it >= TIN.it, thieuGoc, diem: kq.diem, tb: kq.tb, it: kq.it, dau };
  }

  /** Xoay kết quả theo chiều kim đồng hồ bằng cách đổi thứ tự góc. */
  const xoayGoc = (q, lan) => { const k = ((lan % 4) + 4) % 4; return [0, 1, 2, 3].map(i => q[(i - k + 4) % 4]); };

  /** Kích thước tờ giấy trong ảnh nguồn (điểm ảnh) và tỉ lệ cao/rộng. */
  function coGiay(q, w, h) {
    const d = (a, b) => Math.hypot((a[0] - b[0]) * w, (a[1] - b[1]) * h);
    const rong = (d(q[0], q[1]) + d(q[3], q[2])) / 2, cao = (d(q[0], q[3]) + d(q[1], q[2])) / 2;
    return { rong, cao, ti: cao / Math.max(1, rong) };
  }

  /** Nắn phẳng 4 góc thành hình chữ nhật ow × oh (nội suy song tuyến). */
  function nanPhang(px, w, h, q, ow, oh) {
    const P = q.map(p => [p[0] * w - 0.5, p[1] * h - 0.5]);
    const [a, b, c, d] = P;
    const sx = a[0] - b[0] + c[0] - d[0], sy = a[1] - b[1] + c[1] - d[1];
    const d1x = b[0] - c[0], d1y = b[1] - c[1], d2x = d[0] - c[0], d2y = d[1] - c[1];
    const den = d1x * d2y - d2x * d1y || 1e-9;
    const G = (sx * d2y - d2x * sy) / den, H = (d1x * sy - sx * d1y) / den;
    const A = b[0] - a[0] + G * b[0], B = d[0] - a[0] + H * d[0], D = b[1] - a[1] + G * b[1], E = d[1] - a[1] + H * d[1];
    const ra = new Uint8ClampedArray(ow * oh * 4), mx = w - 1.001, my = h - 1.001, hang = w * 4;
    let o = 0;
    for (let y = 0; y < oh; y++) {
      const v = (y + 0.5) / oh;
      for (let x = 0; x < ow; x++, o += 4) {
        const u = (x + 0.5) / ow, z = 1 / (G * u + H * v + 1);
        let X = (A * u + B * v + a[0]) * z, Y = (D * u + E * v + a[1]) * z;
        X = X < 0 ? 0 : X > mx ? mx : X; Y = Y < 0 ? 0 : Y > my ? my : Y;
        const x0 = X | 0, y0 = Y | 0, fx = ((X - x0) * 256) | 0, fy = ((Y - y0) * 256) | 0;
        const i = y0 * hang + x0 * 4, j = i + hang;
        const w00 = (256 - fx) * (256 - fy), w10 = fx * (256 - fy), w01 = (256 - fx) * fy, w11 = fx * fy;
        ra[o] = (px[i] * w00 + px[i + 4] * w10 + px[j] * w01 + px[j + 4] * w11) >> 16;
        ra[o + 1] = (px[i + 1] * w00 + px[i + 5] * w10 + px[j + 1] * w01 + px[j + 5] * w11) >> 16;
        ra[o + 2] = (px[i + 2] * w00 + px[i + 6] * w10 + px[j + 2] * w01 + px[j + 6] * w11) >> 16;
        ra[o + 3] = 255;
      }
    }
    return ra;
  }

  /** Bản đồ nền giấy theo ô: màu của phần sáng nhất trong ô, lấp chỗ mực đặc, làm mượt. */
  function nenGiay(px, w, h, mat) {
    const o = Math.max(8, Math.round(Math.max(w, h) / 80)), nw = Math.ceil(w / o), nh = Math.ceil(h / o);
    let N = [new Float32Array(nw * nh), new Float32Array(nw * nh), new Float32Array(nw * nh)];
    const his = new Uint32Array(256), buoc = o > 14 ? 2 : 1;
    for (let by = 0; by < nh; by++) for (let bx = 0; bx < nw; bx++) {
      his.fill(0); let n = 0;
      const y1 = Math.min(h, by * o + o), x1 = Math.min(w, bx * o + o);
      for (let y = by * o; y < y1; y += buoc) for (let x = bx * o; x < x1; x += buoc) {
        if (mat && mat[y * w + x]) continue; const p = (y * w + x) * 4; his[(px[p] * 77 + px[p + 1] * 150 + px[p + 2] * 29) >> 8]++; n++;
      }
      if (n < 6) { N[0][by * nw + bx] = -1; continue; }              // ô bị tẩy kín: lấy theo ô bên cạnh
      let ng = 255, dem = 0; while (ng > 0 && (dem += his[ng]) < n * 0.3) ng--;
      let r = 0, g = 0, b = 0, k = 0;
      for (let y = by * o; y < y1; y += buoc) for (let x = bx * o; x < x1; x += buoc) {
        if (mat && mat[y * w + x]) continue; const p = (y * w + x) * 4;
        if (((px[p] * 77 + px[p + 1] * 150 + px[p + 2] * 29) >> 8) >= ng) { r += px[p]; g += px[p + 1]; b += px[p + 2]; k++; }
      }
      const i = by * nw + bx; N[0][i] = r / k; N[1][i] = g / k; N[2][i] = b / k;
    }
    for (let lan = 0; mat && lan < nw + nh && N[0].includes(-1); lan++) {
      const cu = N.map(a => a.slice());
      for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) if (cu[0][y * nw + x] < 0) {
        let k = 0; const t = [0, 0, 0];
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = x + dx, v = y + dy, j = v * nw + q; if (q >= 0 && v >= 0 && q < nw && v < nh && cu[0][j] >= 0) { k++; for (let e = 0; e < 3; e++) t[e] += cu[e][j]; } }
        if (k) for (let e = 0; e < 3; e++) N[e][y * nw + x] = t[e] / k;
      }
    }
    const loc = (a, f, r) => {                                       // lọc theo hai chiều
      const t = new Float32Array(nw * nh), c = new Float32Array(nw * nh);
      for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) { let v = a[y * nw + x]; for (let k = -r; k <= r; k++) { const q = x + k; if (q >= 0 && q < nw) v = f(v, a[y * nw + q]); } t[y * nw + x] = v; }
      for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) { let v = t[y * nw + x]; for (let k = -r; k <= r; k++) { const q = y + k; if (q >= 0 && q < nh) v = f(v, t[q * nw + x]); } c[y * nw + x] = v; }
      return c;
    };
    N = N.map(a => lamMin(loc(loc(a, Math.max, 2), Math.min, 2), nw, nh, 1));
    return { N, nw, nh, o };
  }

  /** Hệ số nội suy nền theo cột, dùng chung cho bộ lọc và tẩy vết */
  function luoiNen(M, w) {
    const { nw, o } = M, cot = new Int32Array(w), phan = new Float32Array(w);
    for (let x = 0; x < w; x++) { const f = kep((x + 0.5) / o - 0.5, 0, nw - 1); cot[x] = nw < 2 ? 0 : Math.min(nw - 2, f | 0); phan[x] = f - cot[x]; }
    return { cot, phan };
  }

  /** Chia ảnh cho nền giấy: hết bóng, hết ám màu. Trả 4 số mỗi điểm: r, g, b (256 = bằng nền), và mức mực màu 0..256 */
  function chuan(px, w, h, M) {
    const { N, nw, nh, o } = M || nenGiay(px, w, h), { cot, phan } = luoiNen({ nw, o }, w), ra = new Uint16Array(w * h * 4), n0 = N[0], n1 = N[1], n2 = N[2], bx = nw > 1 ? 1 : 0;
    const tran = v => v > 1023 ? 1023 : v;
    for (let y = 0; y < h; y++) {
      const g0 = kep((y + 0.5) / o - 0.5, 0, nh - 1), r0 = nh > 1 ? Math.min(nh - 2, g0 | 0) : 0, fy = g0 - r0, A = r0 * nw, B = nh > 1 ? A + nw : A;
      let p = y * w * 4;
      for (let x = 0; x < w; x++, p += 4) {
        const c = cot[x], f = phan[x], k00 = (1 - f) * (1 - fy), k10 = f * (1 - fy), k01 = (1 - f) * fy, k11 = f * fy, a = A + c, b = B + c;
        const nr = n0[a] * k00 + n0[a + bx] * k10 + n0[b] * k01 + n0[b + bx] * k11, ng = n1[a] * k00 + n1[a + bx] * k10 + n1[b] * k01 + n1[b + bx] * k11, nb = n2[a] * k00 + n2[a + bx] * k10 + n2[b] * k01 + n2[b + bx] * k11;
        const r = tran(px[p] * 256 / (nr > 24 ? nr : 24) | 0), g = tran(px[p + 1] * 256 / (ng > 24 ? ng : 24) | 0), l = tran(px[p + 2] * 256 / (nb > 24 ? nb : 24) | 0);
        const e = (r > g ? (r > l ? r : l) : (g > l ? g : l)) - (r < g ? (r < l ? r : l) : (g < l ? g : l));
        ra[p] = r; ra[p + 1] = g; ra[p + 2] = l; ra[p + 3] = e <= 22 ? 0 : e >= 42 ? 256 : (e - 22) * 12.8;     // giữa hai mức thì hòa dần để nét mảnh không bị viền xám
      }
    }
    return ra;
  }
  /** Bộ lọc tại chỗ. kieu: 'goc' | 'mau' | 'xam' | 'den'.
   * tuy.trang (0..100, vừa 70): trắng nền giấy; tuy.dam (0..100, vừa 50): đậm nét chữ; tuy.nen, tuy.chuan: phần đã tính sẵn (kéo thanh trượt chỉ còn tra bảng).
   * Chỉ tính lại độ sáng từng điểm ảnh đã chụp, không vẽ thêm nét nào. */
  function loc(px, w, h, kieu, tuy) {
    if (kieu === 'goc') return px;
    const { trang = 70, dam = 50, nen } = tuy || {}, Q = tuy && tuy.chuan || chuan(px, w, h, nen);
    // bảng tra: tỉ lệ so với nền giấy (×256) → 0..255; trên điểm trắng (0,86 nền ở mức vừa) coi là giấy
    const thap = 0.2 + (dam - 50) / 100 * 0.32, cao = 0.86 - (trang - 70) / 100 * 0.3, mu = 1.12 + (dam - 50) / 100 * 0.7, nguong = 182 + (dam - 50) * 0.7 - (trang - 70) * 0.5;
    const T = new Uint8Array(1024); for (let i = 0; i < 1024; i++) T[i] = kieu === 'den' ? (i < nguong ? 0 : 255) : Math.round(255 * Math.pow(kep((i / 256 - thap) / (cao - thap), 0, 1), mu));
    const ra = new Uint32Array(px.buffer, px.byteOffset, w * h);
    for (let i = 0, p = 0; i < ra.length; i++, p += 4) {
      const r = Q[p], g = Q[p + 1], l = Q[p + 2], m = Q[p + 3], v = T[(r * 77 + g * 150 + l * 29) >> 8];
      // mực màu giữ nguyên sắc; gần xám thì khử ám màu
      if (m === 0 || kieu !== 'mau') ra[i] = 0xff000000 | v << 16 | v << 8 | v;
      else ra[i] = 0xff000000 | (v + ((T[l] - v) * m >> 8)) << 16 | (v + ((T[g] - v) * m >> 8)) << 8 | (v + ((T[r] - v) * m >> 8));
    }
    return px;
  }

  /** Nắn phẳng và lọc trong một lượt, dùng khi xuất tệp: cùng kết quả với nanPhang + nenGiay + loc nhưng nhanh hơn nhiều.
   * Tính đúng tọa độ mỗi 16 điểm rồi nội suy; đọc ba kênh màu cùng lúc. Không dùng cho trang có tẩy vết hoặc giữ ảnh gốc. */
  function phangLoc(px, w, h, q, ow, oh, kieu, { trang = 70, dam = 50 } = {}) {
    const V = new Uint32Array(px.buffer, px.byteOffset, w * h), m = maTran(q), mx = (w - 1.01) * 65536, my = (h - 1.01) * 65536, O = 16;
    const td = (u, v) => { const z = 1 / (m[6] * u + m[7] * v + 1), X = ((m[0] * u + m[1] * v + m[2]) * z * w - 0.5) * 65536, Y = ((m[3] * u + m[4] * v + m[5]) * z * h - 0.5) * 65536; return [X < 0 ? 0 : X > mx ? mx : X, Y < 0 ? 0 : Y > my ? my : Y]; };
    const nw0 = ow >> 1, nh0 = oh >> 1, nho = new Uint32Array(nw0 * nh0);                            // nền giấy tính trên bản nửa cỡ
    for (let y = 0, o = 0; y < nh0; y++) for (let x = 0; x < nw0; x += O) {
      const e = Math.min(nw0, x + O), a = td((x + 0.5) / nw0, (y + 0.5) / nh0), b = td((e + 0.5) / nw0, (y + 0.5) / nh0), dx = (b[0] - a[0]) / (e - x) | 0, dy = (b[1] - a[1]) / (e - x) | 0; let X = a[0] | 0, Y = a[1] | 0;
      for (let i = x; i < e; i++, X += dx, Y += dy) { const j = (Y >> 16) * w + (X >> 16), p = V[j], r = V[j + w + 1]; nho[o++] = 0xff000000 | ((p & 0xfefefe) >>> 1) + ((r & 0xfefefe) >>> 1); }
    }
    const M = nenGiay(new Uint8ClampedArray(nho.buffer), nw0, nh0), { nw, nh } = M, og = M.o * 2, ng = M.N.map(a => a.map(v => 256 / (v > 24 ? v : 24)));
    const thap = 0.2 + (dam - 50) / 100 * 0.32, cao = 0.86 - (trang - 70) / 100 * 0.3, mu = 1.12 + (dam - 50) / 100 * 0.7, nguong = 182 + (dam - 50) * 0.7 - (trang - 70) * 0.5, T = new Uint8Array(1024);
    for (let i = 0; i < 1024; i++) T[i] = kieu === 'den' ? (i < nguong ? 0 : 255) : Math.round(255 * Math.pow(kep((i / 256 - thap) / (cao - thap), 0, 1), mu));
    const ra = new Uint32Array(ow * oh), mau = kieu === 'mau', imul = Math.imul, hang = ng.map(() => new Float32Array(nw)); let o = 0;
    const cot = (a, x) => { const f = kep((x + 0.5) / og - 0.5, 0, nw - 1), c = nw < 2 ? 0 : Math.min(nw - 2, f | 0); return nw < 2 ? a[0] : a[c] + (a[c + 1] - a[c]) * (f - c); };
    for (let y = 0; y < oh; y++) {
      const gy = kep((y + 0.5) / og - 0.5, 0, nh - 1), r0 = nh > 1 ? Math.min(nh - 2, gy | 0) : 0, fy = gy - r0, A = r0 * nw, B = nh > 1 ? A + nw : A, v = (y + 0.5) / oh;
      for (let e = 0; e < 3; e++) { const s = ng[e], d = hang[e]; for (let x = 0; x < nw; x++) d[x] = s[A + x] + (s[B + x] - s[A + x]) * fy; }
      let a = td(0.5 / ow, v), n0 = cot(hang[0], 0), n1 = cot(hang[1], 0), n2 = cot(hang[2], 0);
      for (let x0 = 0; x0 < ow; x0 += O) {
        const x1 = Math.min(ow, x0 + O), k = 1 / (x1 - x0), b = td((x1 + 0.5) / ow, v), dx = (b[0] - a[0]) * k | 0, dy = (b[1] - a[1]) * k | 0, e0 = cot(hang[0], x1), e1 = cot(hang[1], x1), e2 = cot(hang[2], x1), d0 = (e0 - n0) * k, d1 = (e1 - n1) * k, d2 = (e2 - n2) * k; let X = a[0] | 0, Y = a[1] | 0;
        for (let x = x0; x < x1; x++, X += dx, Y += dy, n0 += d0, n1 += d1, n2 += d2) {
          const i = (Y >> 16) * w + (X >> 16), fx = X >> 12 & 15, fy1 = Y >> 12 & 15, w11 = fx * fy1, w10 = (fx << 4) - w11, w01 = (fy1 << 4) - w11, w00 = 256 - (fx << 4) - w01, p0 = V[i], p1 = V[i + 1], p2 = V[i + w], p3 = V[i + w + 1];
          const rb = imul(p0 & 0xff00ff, w00) + imul(p1 & 0xff00ff, w10) + imul(p2 & 0xff00ff, w01) + imul(p3 & 0xff00ff, w11) >>> 8, gx = (p0 >>> 8 & 255) * w00 + (p1 >>> 8 & 255) * w10 + (p2 >>> 8 & 255) * w01 + (p3 >>> 8 & 255) * w11 >> 8;
          let r = (rb & 255) * n0 | 0, g = gx * n1 | 0, l = (rb >>> 16) * n2 | 0; if (r > 1023) r = 1023; if (g > 1023) g = 1023; if (l > 1023) l = 1023;
          const t = T[r * 77 + g * 150 + l * 29 >> 8]; let c = 0; if (mau) c = (r > g ? (r > l ? r : l) : (g > l ? g : l)) - (r < g ? (r < l ? r : l) : (g < l ? g : l));
          if (c <= 22) ra[o++] = 0xff000000 | t << 16 | t << 8 | t;
          else { const e = c >= 42 ? 256 : (c - 22) * 12.8 | 0; ra[o++] = 0xff000000 | (t + ((T[l] - t) * e >> 8)) << 16 | (t + ((T[g] - t) * e >> 8)) << 8 | (t + ((T[r] - t) * e >> 8)); }
        }
        a = b; n0 = e0; n1 = e1; n2 = e2;
      }
    }
    return new Uint8ClampedArray(ra.buffer);
  }

  /* ---------- tọa độ trang ↔ ảnh gốc ---------- */
  /** Ma trận đưa (u, v) trên trang đã nắn (0..1) về tọa độ ảnh gốc (0..1) */
  function maTran(q) {
    const [a, b, c, d] = q, sx = a[0] - b[0] + c[0] - d[0], sy = a[1] - b[1] + c[1] - d[1], ax = b[0] - c[0], ay = b[1] - c[1], bx = d[0] - c[0], by = d[1] - c[1], den = ax * by - bx * ay || 1e-9;
    const G = (sx * by - bx * sy) / den, H = (ax * sy - sx * ay) / den;
    return [b[0] - a[0] + G * b[0], d[0] - a[0] + H * d[0], a[0], b[1] - a[1] + G * b[1], d[1] - a[1] + H * d[1], a[1], G, H, 1];
  }
  const nghich = m => [m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4], m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5], m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3]];
  const chieu = (m, x, y) => { const z = m[6] * x + m[7] * y + m[8]; return [(m[0] * x + m[1] * y + m[2]) / z, (m[3] * x + m[4] * y + m[5]) / z]; };

  /* ---------- tẩy vết bẩn ---------- */
  /** Mặt nạ các nét tẩy trên trang w × h. Nét lưu theo tọa độ ảnh gốc: { r: bán kính / bề ngang ảnh, d: [x, y, x, y…] }; ti: cao / rộng của ảnh gốc */
  function matNa(net, q, w, h, ti) {
    const m = new Uint8Array(w * h), N = nghich(maTran(q)), tl = w / Math.hypot(q[1][0] - q[0][0], (q[1][1] - q[0][1]) * ti);
    for (const n of net) {
      const R = Math.max(1.5, n.r * tl), R2 = R * R; let t = null;
      for (let i = 0; i < n.d.length; i += 2) {
        const [u, v] = chieu(N, n.d[i], n.d[i + 1]), c = [u * w, v * h], b = t ? Math.max(1, Math.ceil(Math.hypot(c[0] - t[0], c[1] - t[1]) / (R / 2))) : 1;
        for (let k = 1; k <= b; k++) {
          const X = t ? t[0] + (c[0] - t[0]) * k / b : c[0], Y = t ? t[1] + (c[1] - t[1]) * k / b : c[1];
          for (let y = Math.max(0, Math.ceil(Y - R)); y <= Math.min(h - 1, Y + R); y++) for (let x = Math.max(0, Math.ceil(X - R)); x <= Math.min(w - 1, X + R); x++) if ((x - X) ** 2 + (y - Y) ** 2 <= R2) m[y * w + x] = 1;
        }
        t = c;
      }
    }
    return m;
  }
  /** Thay chỗ bị tẩy bằng màu nền giấy ngay cạnh đó. Trả bản đồ nền để bộ lọc dùng lại. */
  function tay(px, w, h, mat) {
    const M = nenGiay(px, w, h, mat), { N, nw, nh, o } = M, { cot, phan } = luoiNen(M, w), bx = nw > 1 ? 1 : 0;
    for (let y = 0; y < h; y++) {
      const g = kep((y + 0.5) / o - 0.5, 0, nh - 1), r0 = nh > 1 ? Math.min(nh - 2, g | 0) : 0, fy = g - r0, A = r0 * nw, B = nh > 1 ? A + nw : A;
      for (let x = 0; x < w; x++) if (mat[y * w + x]) {
        const c = cot[x], f = phan[x], p = (y * w + x) * 4;
        for (let e = 0; e < 3; e++) px[p + e] = (N[e][A + c] * (1 - f) + N[e][A + c + bx] * f) * (1 - fy) + (N[e][B + c] * (1 - f) + N[e][B + c + bx] * f) * fy;
      }
    }
    return M;
  }
  /** Phần mực màu (dấu đỏ, chữ ký xanh) trong vùng mặt nạ, 0..1 */
  function mucMau(px, w, h, mat, M) {
    const { N, nw, nh, o } = M; let n = 0, m = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mat[y * w + x]) {
      const p = (y * w + x) * 4, i = Math.min(nh - 1, (y / o) | 0) * nw + Math.min(nw - 1, (x / o) | 0), r = px[p] / N[0][i], g = px[p + 1] / N[1][i], l = px[p + 2] / N[2][i];
      n++; if (Math.max(r, g, l) - Math.min(r, g, l) > 0.16) m++;
    }
    return n ? m / n : 0;
  }

  /** Cảnh báo chất lượng trên phần giấy đã nắn (ảnh nhỏ): mờ, tối. */
  function chamDiem(px, w, h) {
    const { g, w: W, h: H } = xamNho(px, w, h, 1400, [0.299, 0.587, 0.114]);
    const his = new Uint32Array(256), hl = new Uint32Array(1024); let nl = 0;
    for (let i = 0; i < g.length; i++) his[g[i] | 0]++;
    const pt = f => { let s = 0, i = 0; while (i < 255 && (s += his[i]) < g.length * f) i++; return i; };
    const giay = pt(0.6), dam = pt(0.005), tuong = giay - dam;
    for (let y = 2; y < H - 2; y += 1) for (let x = 2; x < W - 2; x += 2) {
      const i = y * W + x; hl[Math.min(1023, Math.abs(4 * g[i] - g[i - 1] - g[i + 1] - g[i - W] - g[i + W])) | 0]++; nl++;
    }
    let l995 = 0; for (let s = 0; l995 < 1023 && (s += hl[l995]) < nl * 0.995;) l995++;
    const net = tuong > 25 ? l995 / tuong : 9;   // giấy gần trắng trơn: không kết luận mờ
    return { net, sang: giay, mo: net < 0.34, toi: giay < 85 };
  }

  /** Nén 1 bit/điểm (1 = trắng) kèm bộ dự đoán PNG "Up" cho PDF đen trắng. */
  function motBit(px, w, h) {
    const n = (w + 7) >> 3, ra = new Uint8Array((n + 1) * h);
    let truoc = new Uint8Array(n);
    for (let y = 0; y < h; y++) {
      const d = new Uint8Array(n);
      for (let x = 0; x < w; x++) if (px[(y * w + x) * 4] > 127) d[x >> 3] |= 128 >> (x & 7);
      const o = y * (n + 1); ra[o] = 2;
      for (let i = 0; i < n; i++) ra[o + 1 + i] = d[i] - truoc[i];
      truoc = d;
    }
    return ra;
  }

  /** Trang nghiêng bao nhiêu độ theo dòng chữ (-5..5); 0 khi không rõ. Hàng chữ thẳng thì tổng theo hàng lên xuống mạnh nhất. */
  function nghieng(px, w, h) {
    const A = xamNho(px, w, h, 700, [0.299, 0.587, 0.114], 2), { g } = A, W = A.w, H = A.h, d = []; let tb = 0;
    for (let i = 0; i < g.length; i++) tb += g[i]; tb /= g.length;
    for (let y = 4; y < H - 4; y++) for (let x = 4; x < W - 4; x++) if (g[y * W + x] < tb - 40) d.push(x, y);
    if (d.length < 1200) return 0;
    const cham = goc => { const s = Math.sin(goc * Math.PI / 180), c = Math.cos(goc * Math.PI / 180), L = H + W, n = new Float32Array(L * 2); for (let i = 0; i < d.length; i += 2) n[(d[i + 1] * c - d[i] * s + W) | 0]++; let v = 0; for (let i = 1; i < n.length; i++) v += (n[i] - n[i - 1]) ** 2; return v; };
    let tot = 0, dt = cham(0); const goc0 = dt;
    for (let a = -5; a <= 5; a += 0.5) { const v = cham(a); if (v > dt) { dt = v; tot = a; } }
    for (let a = tot - 0.4; a <= tot + 0.41; a += 0.1) { const v = cham(a); if (v > dt) { dt = v; tot = a; } }
    return Math.abs(tot) >= 0.3 && Math.abs(tot) < 4.95 && dt > goc0 * 1.15 ? Math.round(tot * 10) / 10 : 0;
  }
  /** Xoay khung cắt quanh tâm trang đi goc độ (w, h: cỡ ảnh gốc theo điểm ảnh) */
  function xoayNhe(q, goc, w, h) {
    const cx = q.reduce((s, p) => s + p[0], 0) / 4 * w, cy = q.reduce((s, p) => s + p[1], 0) / 4 * h, c = Math.cos(goc * Math.PI / 180), s = Math.sin(goc * Math.PI / 180);
    return q.map(p => { const x = p[0] * w - cx, y = p[1] * h - cy; return [(cx + x * c - y * s) / w, (cy + x * s + y * c) / h]; });
  }

  /* ---------- khung ngắm ---------- */
  /** Độ nét của một mảnh ảnh cỡ thật: nét càng gắt so với độ tương phản thì càng cao; mảnh trắng trơn trả 9 (không kết luận) */
  function doNet(px, w, h) {
    const g = new Float32Array(w * h), his = new Uint32Array(256), hl = new Uint32Array(1024); let nl = 0;
    for (let i = 0, p = 0; i < g.length; i++, p += 4) { g[i] = px[p] * 0.299 + px[p + 1] * 0.587 + px[p + 2] * 0.114; his[g[i] | 0]++; }
    const pt = f => { let s = 0, i = 0; while (i < 255 && (s += his[i]) < g.length * f) i++; return i; }, tuong = pt(0.6) - pt(0.01);
    if (tuong < 30) return 9;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; hl[Math.min(1023, Math.abs(4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w])) | 0]++; nl++; }
    let l = 0; for (let s = 0; l < 1023 && (s += hl[l]) < nl * 0.99;) l++;
    return l / tuong;
  }
  /** Ánh sáng trên mặt giấy: chia trang thành ô 24 × 32, xem ô sáng nhất, tối nhất, chỗ chữ bị lóa mất */
  function anhSang(px, w, h, q) {
    const m = maTran(q), CX = 24, CY = 32, n = 5, o = new Float32Array(CX * CY), muc = new Uint8Array(CX * CY), sg = new Uint8Array(CX * CY);
    for (let y = 0; y < CY; y++) for (let x = 0; x < CX; x++) {
      const ds = [];
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const [X, Y] = chieu(m, 0.03 + 0.94 * (x + (i + 0.5) / n) / CX, 0.03 + 0.94 * (y + (j + 0.5) / n) / CY), p = (kep(Y * h | 0, 0, h - 1) * w + kep(X * w | 0, 0, w - 1)) * 4;
        ds.push(px[p] * 0.299 + px[p + 1] * 0.587 + px[p + 2] * 0.114);
      }
      ds.sort((a, b) => a - b); const k = y * CX + x; o[k] = ds[19]; muc[k] = ds[1] < ds[19] * 0.84 ? 1 : 0; sg[k] = ds[19] >= 249 && ds[0] < ds[19] * 0.975 ? 1 : 0;
    }
    // lóa làm mất chữ: ô cháy trắng chỉ còn nét rất nhạt, trong khi cùng hàng ở hai bên vẫn có chữ đậm
    let loa = 0; const co = (y, a, b) => { for (let x = Math.max(0, a); x <= Math.min(CX - 1, b); x++) if (muc[y * CX + x]) return true; return false; };
    for (let y = 0; y < CY; y++) for (let x = 0; x < CX; x++) if (sg[y * CX + x] && !muc[y * CX + x] && co(y, x - 7, x - 1) && co(y, x + 1, x + 7)) loa++;
    const s = Array.from(o).sort((a, b) => a - b), sang = s[s.length >> 1], vung = [0, 1, 2, 3].map(k => { const v = []; for (let y = 0; y < CY / 2; y++) for (let x = 0; x < CX / 2; x++) v.push(o[(y + (k > 1 ? CY / 2 : 0)) * CX + x + (k & 1 ? CX / 2 : 0)]); return v.sort((a, b) => a - b)[v.length * 0.2 | 0]; });
    const cao = Math.max(...vung), thap = Math.min(...vung);
    return { sang, loa: sang < 248 ? loa / o.length : 0, bong: thap < cao * 0.86 ? (vung.indexOf(thap) > 1 ? 'duoi' : 'tren') : '', tiBong: thap / cao };
  }
  /** Dấu vân tay 32 × 32 của trang, đã bỏ ảnh hưởng ánh sáng; hai trang giống nhau thì giongNhau gần 1 */
  function vanTay(px, w, h, q) {
    const n = 32, m = maTran(q), a = new Float32Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const [X, Y] = chieu(m, 0.04 + 0.92 * (x + (i + 0.5) / 3) / n, 0.04 + 0.92 * (y + (j + 0.5) / 3) / n), p = (kep(Y * h | 0, 0, h - 1) * w + kep(X * w | 0, 0, w - 1)) * 4; s += px[p] + px[p + 1] + px[p + 2]; } a[y * n + x] = s; }
    const b = lamMin(a, n, n, 8), ra = new Float32Array(n * n); let tb = 0, v = 0;
    for (let i = 0; i < ra.length; i++) { ra[i] = a[i] / (b[i] || 1); tb += ra[i]; } tb /= ra.length;
    for (let i = 0; i < ra.length; i++) { ra[i] -= tb; v += ra[i] * ra[i]; } v = Math.sqrt(v) || 1;
    return ra.map(x => x / v);
  }
  const giongNhau = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
  /** Ảnh đã cắt sẵn sát tờ giấy (bản quét cũ, ảnh chụp màn hình): viền ngoài cùng cũng là giấy sáng, ít màu */
  function daCat(px, w, h) {
    let n = 0, s = 0; const xet = (x, y) => { const p = ((y | 0) * w + (x | 0)) * 4, a = Math.max(px[p], px[p + 1], px[p + 2]), b = Math.min(px[p], px[p + 1], px[p + 2]); n++; if (b > 165 && a - b < 34) s++; };
    for (let i = 0; i < 200; i++) for (const d of [2, 6]) { const x = (w - 1) * i / 199, y = (h - 1) * i / 199; xet(x, d); xet(x, h - 1 - d); xet(d, y); xet(w - 1 - d, y); }
    return s / n > 0.95;
  }
  const xa = (a, b, w, h) => Math.max(...a.map((p, i) => Math.hypot(p[0] - b[i][0], (p[1] - b[i][1]) * h / w)));
  /** Một khung ngắm. truoc: kết quả khung trước; còn thấy giấy thì chỉ tìm quanh chỗ cũ (nhanh hơn hẳn), mất dấu thì dò lại từ đầu.
   * Cứ 8 khung lại dò đầy đủ một lần để không bám nhầm sang vật khác. chac: khung này đã được dò đầy đủ xác nhận. */
  function ngam(px, w, h, truoc) {
    let m = null;
    if (truoc && truoc.tin && (truoc.theo || 0) < 8) {
      const A = xamNho(px, w, h, 300); A.g = lamMin(A.g, A.w, A.h, 2);
      const q0 = truoc.goc.map(p => [p[0] * A.w - 0.5, p[1] * A.h - 0.5]), canh = q0.map((a, i) => { const b = q0[(i + 1) % 4], D = Math.hypot(b[0] - a[0], b[1] - a[1]), x = -(b[1] - a[1]) / D, y = (b[0] - a[0]) / D; return [x, y, x * a[0] + y * a[1]]; });
      const q = tinhChinh(A, { q: q0, canh, vien: [false, false, false, false] }, 1, truoc.dau, 8, 0.09), c = chamCanh(A, q, truoc.dau), ti = dienTich(q) / dienTich(q0);
      const goc = q.map(p => [(p[0] + 0.5) / A.w, (p[1] + 0.5) / A.h]);
      if (c.tb >= 0.9 && c.it >= 0.75 && ti > 0.85 && ti < 1.18 && goc.every(p => p[0] > 0.004 && p[1] > 0.004 && p[0] < 0.996 && p[1] < 0.996)) m = Object.assign({ goc, tin: true, chac: false, thieuGoc: false, dau: truoc.dau, theo: (truoc.theo || 0) + 1, diem: truoc.diem }, c);
    }
    if (!m) { m = Object.assign(doMep(px, w, h, true), { theo: 0 }); m.chac = m.tin; m.nhay = !!(truoc && truoc.tin && m.tin && xa(m.goc, truoc.goc, w, h) > 0.03); }
    return Object.assign(m, anhSang(px, w, h, m.goc), { van: m.tin ? vanTay(px, w, h, m.goc) : null });
  }

  const API = { doMep, xoayGoc, coGiay, nanPhang, phangLoc, nenGiay, chuan, daCat, loc, matNa, tay, mucMau, maTran, nghich, chieu, nghieng, xoayNhe, doNet, anhSang, vanTay, giongNhau, ngam, chamDiem, motBit, xamNho, TOAN_KHUNG, TIN };
  goc.QVAnh = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof self !== 'undefined' ? self : globalThis);
