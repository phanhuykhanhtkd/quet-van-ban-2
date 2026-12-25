/* Xuất hồ sơ đã quét: làm từng trang ở luồng nền, giữ kết quả để đổi ý không phải làm lại, tính dung lượng từ chính các trang. */
import { trangDu } from './du-lieu.js';
import { goi, goiPdf, tat } from './may.js';
import { ghiPdf, tenTep, goiZip } from './pdf.js';
export const MUC = { luu: { dpi: 200, q: 0.82 }, gui: { dpi: 150, q: 0.65 }, in: { dpi: 300, q: 0.85 } }, DU_NET = 200;
const xongAnh = t => !t.moi && t.phan.every(p => !p.cho), PHU = 640;   // PHU: phần khung của PDF cho mỗi trang, tính bằng byte
const tatHet = () => { tat('xuat'); tat('xuat2'); };
const khoa = t => JSON.stringify([t.id, t.kieu, t.loc, t.trang, t.dam, t.phan.map(p => [p.anh, p.goc, p.xoay, p.tay])]);

/* Một luồng: khi có trang bị lỗi (thường do thiếu bộ nhớ) thì từ đó làm từng trang một, các trang đã xong vẫn giữ.
 * iPhone thiếu bộ nhớ nặng có thể đóng cả trang web, lúc đó không mã nào chạy được: dấu DANG còn sót lại cho biết điều này, lần mở sau dùng một luồng trong 7 ngày. */
const DANG = 'qv2-xuat-dang', MOT = 'qv2-mot-luong', nho = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* trình duyệt chặn lưu */ } return null; };
if (nho(DANG)) { nho(DANG, null); nho(MOT, Date.now()); }
let motLuong = Date.now() - (+nho(MOT) || 0) < 6048e5; const TREO = 45;            // giây; luồng im lâu hơn thế thì coi như đã chết
addEventListener('pagehide', () => nho(DANG, null)); document.addEventListener('visibilitychange', () => { if (document.hidden) nho(DANG, null); });
/** Đếm nhịp thay vì đặt một hẹn giờ dài: máy khóa màn hình thì nhịp cũng dừng, không báo treo nhầm */
const coHan = v => new Promise((ok, loi) => { let n = 0; const h = setInterval(() => { if (++n >= TREO) { clearInterval(h); loi(new Error('treo')); } }, 1000); v.then(x => { clearInterval(h); ok(x); }, e => { clearInterval(h); loi(e); }); });

/** lay: hàm trả danh sách trang hiện tại; doi: gọi mỗi khi có số mới; nen: làm sẵn khi chưa ai bấm */
export function lapXuat(lay, { muc = 'luu', nen = true, doi = () => {} } = {}) {
  const kho = new Map(), dang = new Set(), trat = new Set(), tho = { xuat: 0, xuat2: 0 }, NHAN = navigator.hardwareConcurrency || 2; let dung = !nen, song = true, can = false, bamDung = false, loi = null, net = null, khoaNet = '', dangNet = false;
  const co = (t, m) => kho.get(m + khoa(t));
  /** Vài trang rải đều để ước lượng hai mục đích chưa chọn */
  const mau = ds => ds.length <= 4 ? ds : [0, 1, 2, 3].map(i => ds[Math.round(i * (ds.length - 1) / 3)]);
  function ke() {
    const ds = lay().filter(xongAnh), t = ds.find(x => !co(x, muc) && !dang.has(muc + khoa(x))); if (t) return [t, muc]; if (!nen || can) return null;
    for (const m in MUC) if (m !== muc) { const x = mau(ds).find(y => !co(y, m) && !dang.has(m + khoa(y))); if (x) return [x, m]; } return null;
  }
  async function doNet() {
    const ds = lay().filter(xongAnh), k = ds.map(khoa).join(); if (k === khoaNet || dangNet) return; dangNet = true;
    try { net = (await goi('giay', { ds })).ds; khoaNet = k; } catch (e) { /* bấm Dừng: lượt sau đo lại */ } dangNet = false; doi();
  }
  async function mot(ten) {
    tho[ten]++; let k = '';
    try {
      for (let v; song && !dung && (v = ke());) {
        const [t, m] = v; k = m + khoa(t); dang.add(k);
        try { const du = await trangDu(t); if (dung || !song) return; const kq = await coHan(goi('xuat', Object.assign({ trang: du }, MUC[m]), [], { ten })); kho.set(k, { jpeg: new Uint8Array(kq.jpeg), w: kq.w, h: kq.h, trang: kq.trang, dat: kq.dat, dpi: kq.dpi }); } finally { dang.delete(k); } doi();
      }
    } catch (e) { if (e.message !== 'dung' && song && !dung) { if (trat.has(k)) { loi = e; dung = true; } else { trat.add(k); motLuong = true; tatHet(); } } } finally { if (!--tho[ten] && ten === 'xuat2') tat(ten); doi(); if (k && trat.has(k) && nen && !can) chay(); }
  }
  /** Mỗi luồng hai dòng gối đầu: một trang đang tính, một trang đang mã hóa hoặc đọc từ máy. Người dùng đang chờ thì hai luồng cùng làm; làm sẵn thì một luồng cho đỡ nóng máy */
  function chay() {
    if (!song || dung) return; doNet(); for (const ten of can && NHAN >= 4 && !motLuong ? ['xuat', 'xuat2'] : ['xuat']) while (tho.xuat + tho.xuat2 < (motLuong ? 1 : 4) && tho[ten] < 2 && ke()) { const n = dang.size; mot(ten); if (dang.size === n) break; }
  }
  const M = {
    get muc() { return muc; }, chon(m) { muc = m; if (nen) { dung = false; chay(); } doi(); }, tiep() { if (nen && !loi && !bamDung) chay(); },
    /** Độ nét thật từng trang: [{ n, dpi }] */
    net() { const ds = lay().map((t, i) => [t, i]).filter(x => xongAnh(x[0])); return khoaNet === ds.map(x => khoa(x[0])).join() && net ? ds.map((x, i) => ({ n: x[1] + 1, id: x[0].id, dpi: net[i].dpi })) : null; },
    get motLuong() { return motLuong || NHAN < 4; }, get chuyen() { return motLuong; },
    daXong: () => lay().filter(t => co(t, muc)).length,
    /** Dung lượng: { byte, dung: số thật hay ước lượng }, null khi chưa có trang nào để tính */
    nang(m) {
      const ds = lay(), dem = (d, k) => d.reduce((s, t) => s + co(t, k).jpeg.length, 0), da = ds.filter(t => co(t, m)); if (!da.length) return null; if (da.length === ds.length) return { byte: dem(ds, m) + PHU * ds.length, dung: true };
      const goc = ds.filter(t => co(t, muc)), chung = da.filter(t => co(t, muc)); if (m !== muc && chung.length) return { byte: dem(goc, muc) / goc.length * ds.length * dem(chung, m) / dem(chung, muc) + PHU * ds.length, dung: false };
      return { byte: dem(da, m) / da.length * ds.length + PHU * ds.length, dung: false };
    },
    /** Làm đủ mọi trang của mục đích đang chọn. tien(số trang xong). Bấm Dừng thì báo lỗi 'dung' */
    async du(tien) {
      loi = null; can = true; dung = bamDung = false; trat.clear(); if (!motLuong) nho(DANG, 1);
      try {
        while (true) { if (bamDung) throw new Error('dung'); if (loi) throw loi; const ds = lay(), n = ds.filter(t => co(t, muc)).length; tien(n, ds.length); if (n === ds.length) return ds.map(t => co(t, muc)); chay(); await new Promise(r => setTimeout(r, 25)); }
      } finally { can = false; nho(DANG, null); if (nen && !dung) chay(); }
    },
    dungLai() { bamDung = true; dung = true; tatHet(); },
    thoi() { song = false; bamDung = true; tatHet(); kho.clear(); }
  };
  if (nen) setTimeout(chay, 350); return M;
}
/** Đóng thành tệp. loai: pdf | anh; danhSo: ghi số từ trang 2; matKhau: khóa AES-256 */
export async function dongGoi(ds, { ten, loai = 'pdf', danhSo, matKhau, tenTrang }) {
  if (loai === 'anh') return ds.map((t, i) => new File([t.jpeg], tenTep(ds.length > 1 ? tenTrang(i + 1) : ten, 'jpg'), { type: 'image/jpeg' }));
  let phan = ghiPdf(ds.map((t, i) => Object.assign({ so: danhSo && i ? i + 1 : 0 }, t)), { ten }); if (matKhau) phan = [(await goiPdf('khoa', { buf: await new Blob(phan).arrayBuffer(), mk: matKhau })).buf];
  return [new File(phan, tenTep(ten, 'pdf'), { type: 'application/pdf' })];
}
export async function motTep(ds, ten) { return ds.length < 2 ? ds[0] : new File(goiZip(await Promise.all(ds.map(async f => [f.name, new Uint8Array(await f.arrayBuffer())]))), tenTep(ten, 'zip'), { type: 'application/zip' }); }
/** Cả hồ sơ thành PDF để đưa vào phần Sửa PDF */
export async function hoSoThanhPdf(hs, tien, nhanDung) { const M = lapXuat(() => hs.trang, { nen: false }); nhanDung(M.dungLai); try { return await dongGoi(await M.du(tien), { ten: hs.ten }); } finally { M.thoi(); } }
