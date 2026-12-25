import { CHU, dien } from '../chu.js';
import { hinh } from '../hinh.js';
const T = CHU.congCu, C = CHU.chuyenDoi;
export function ve(o) {
  const cu = (h, chu) => '<button data-chua>' + hinh(h, 24, 1.7) + chu + '</button>', nhan = (a, b) => ' aria-label="' + dien(C.ten, { tu: a, sang: b }) + '"';
  o.innerHTML = '<div class="cuon"><h1 tabindex="-1">' + T.tieuDe + '</h1><section><h2>' + T.chuyenDoi + '</h2><div class="the bang-doi">' + ['word', 'excel', 'powerpoint', 'anh'].map(k => '<div><span class="v-' + k + '">' + C[k] + '</span><a class="sang" href="#/chuyen-doi/' + k + '/pdf"' + nhan(C[k], C.pdf) + '>' + T.sangPdf + '</a><a href="#/chuyen-doi/pdf/' + k + '"' + nhan(C.pdf, k === 'anh' ? C.anhThuong : C[k]) + '>' + T.tuPdf + '</a></div>').join('') + '</div></section>' +
    '<section><h2>' + T.suaPdf + '</h2><div class="the luoi-9">' + cu('ghep', T.ghep) + cu('tach', T.tach) + '<a href="#/sap-xep">' + hinh('sapXep', 24, 1.7) + T.sapXep + '</a>' + cu('giam', T.giam) + cu('chuKy', T.chuKy) + cu('danhSo', T.danhSo) + cu('che', T.che) + cu('chuChim', T.chuChim) + cu('khoa', T.matKhau) + '</div></section>' +
    '<section><h2>' + T.chuVaMa + '</h2><div class="luoi-2"><a class="o-quet" href="#/nhan-dang">' + hinh('nhanDang', 24, 1.7) + '<span>' + T.nhanDang + '</span></a><button class="o-quet" data-chua>' + hinh('qr', 24, 1.7) + '<span>' + T.docQr + '</span></button></div></section></div>';
}
