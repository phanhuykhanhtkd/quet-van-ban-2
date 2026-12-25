import { CHU, dien } from '../chu.js';
import { hinh } from '../hinh.js';
import { CO } from '../co.js';
import { THU } from '../khuon.js';
const T = CHU.congCu, C = CHU.chuyenDoi;
export function ve(o) {
  const cu = (d, h, chu) => '<a href="#/sua-pdf/' + d + '">' + hinh(h, 24, 1.7) + chu + '</a>', nhan = (a, b) => ' aria-label="' + dien(C.ten, { tu: a, sang: b }) + '"';
  o.innerHTML = '<div class="cuon"><h1 tabindex="-1">' + T.tieuDe + '</h1>' + (CO.chuyenDoi ? '<section><h2>' + T.chuyenDoi + '</h2><div class="the bang-doi">' + ['word', 'excel', 'powerpoint', 'anh'].map(k => '<div><span class="v-' + k + '">' + C[k] + '</span><a class="sang" href="#/chuyen-doi/' + k + '/pdf"' + nhan(C[k], C.pdf) + '>' + T.sangPdf + '</a><a href="#/chuyen-doi/pdf/' + k + '"' + nhan(C.pdf, k === 'anh' ? C.anhThuong : C[k]) + '>' + T.tuPdf + '</a></div>').join('') + '</div></section>' : '') +
    '<section><h2>' + T.suaPdf + '</h2><div class="the luoi-9">' + cu('ghep', 'ghep', T.ghep) + cu('tach', 'tach', T.tach) + cu('sap-xep', 'sapXep', T.sapXep) + cu('giam', 'giam', T.giam) + cu('chu-ky', 'chuKy', T.chuKy) + cu('danh-so', 'danhSo', T.danhSo) + cu('che', 'che', T.che + THU) + cu('chu-chim', 'chuChim', T.chuChim) + cu('khoa', 'khoa', T.matKhau + THU) + '</div></section><p class="mo-nhat">' + CHU.suaPdf.tepMoi + '</p>' +
    (CO.nhanDang || CO.docQr ? '<section><h2>' + T.chuVaMa + '</h2><div class="luoi-2">' + (CO.nhanDang ? '<a class="o-quet" href="#/nhan-dang">' + hinh('nhanDang', 24, 1.7) + '<span>' + T.nhanDang + '</span></a>' : '') + (CO.docQr ? '<a class="o-quet" href="#/doc-qr">' + hinh('qr', 24, 1.7) + '<span>' + T.docQr + '</span></a>' : '') + (CO.guiMay ? '<a class="o-quet" href="#/gui-may-tinh">' + hinh('mayTinh', 24, 1.7) + '<span>' + CHU.guiMay.tieuDe + '</span></a>' : '') + '</div></section>' : '') + '</div>';
}
