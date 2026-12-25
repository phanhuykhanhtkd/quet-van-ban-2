/* Quyết định câu nhắc và lúc tự chụp. Hàm thuần: nhận kết quả từng khung ngắm và thời gian, không đụng giao diện, nên kiểm được bằng Node.
 * Tự chụp chỉ khi đủ cả bốn điều liên tục 0,6 giây: chắc bốn mép, máy yên, đủ nét, đủ sáng không lóa. */
/* net 0,15: đo trên 8 ảnh thử và 3 trang mẫu, nhòe từ 3 điểm ảnh trở lên luôn ≤ 0,09; hình đọc được luôn ≥ 0,20 */
export const NG = { giu: 600, lech: 0.015, rung: 0.02, mat: 400, toi: 55, loa: 0.012, net: 0.15, giong: 0.8, khung: 4 };
const xa = (a, b, ti) => Math.max(...a.map((p, i) => Math.hypot(p[0] - b[i][0], (p[1] - b[i][1]) * ti)));
const giongNhau = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
export function boNgam() {
  let truoc = null, neo = null, tu = 0, dem = 0, chac = false, matTu = 0, roi = null, nets = [];
  const buong = () => { neo = null; dem = 0; chac = false; };
  return {
    /** m: kết quả 'ngam', thêm nho (giấy nhỏ quá) và ti (cao / rộng khung); t: mili giây.
     * Trả { cau, phu, tien: 0..1 vòng đếm, chup, vien: 'chac' | 'mo' | '' } */
    xet(m, t) {
      const du = m.tin && !m.thieuGoc, ra = { cau: '', phu: '', tien: 0, chup: false, vien: m.tin ? 'chac' : m.tb >= 0.74 ? 'mo' : '' };
      if (m.tin) matTu = 0; else if (!matTu) matTu = t;
      if (roi && matTu && t - matTu >= NG.mat) roi = null;           // tờ vừa chụp đã rời khung
      nets.push(m.net); if (nets.length > 4) nets.shift();
      const di = m.tin && truoc && truoc.tin ? xa(m.goc, truoc.goc, m.ti) : 0, net = Math.max(...nets.filter(n => n < 9), nets.every(n => n >= 9) ? 9 : 0); truoc = m;
      if (m.sang < NG.toi) ra.cau = 'toi';
      else if (m.tin && m.loa > NG.loa) ra.cau = 'loa';
      else if (m.tin && (di > NG.rung || net < NG.net)) ra.cau = 'rung';
      else if (du && m.nho) ra.cau = 'nho';
      else if (!du) ra.cau = 'mep';
      else if (roi && m.van && giongNhau(m.van, roi) > NG.giong) ra.cau = 'daChup';
      else ra.cau = 'tot';
      if (ra.cau === 'tot' && m.bong) ra.phu = m.bong;
      if (ra.cau !== 'tot') { buong(); return ra; }
      if (!neo || xa(m.goc, neo, m.ti) >= NG.lech) { neo = m.goc; tu = t; dem = 0; chac = !!m.chac; }
      dem++; if (m.chac) chac = true;
      ra.tien = Math.min(1, (t - tu) / NG.giu); ra.chup = ra.tien >= 1 && dem >= NG.khung && chac;
      return ra;
    },
    /** Gọi ngay sau mỗi lần chụp, kể cả bấm tay */
    daChup(m) { roi = m && m.van || null; matTu = 0; buong(); },
    datLai() { truoc = null; roi = null; matTu = 0; nets = []; buong(); }
  };
}
