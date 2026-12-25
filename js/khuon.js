/* Phần không đổi của Trang chủ và thanh điều hướng. Không đụng DOM: v2/kiem-thu/dung.js chép kết quả vào index.html để trang hiện ngay khi vừa tải. */
import { CHU } from './chu.js';
import { hinh } from './hinh.js';
import { CO } from './co.js';
const T = CHU.trangChu, G = CHU.congCu, C = CHU.chuyenDoi, D = CHU.dieuHuong;
/** Nhãn cho công cụ chưa có người thứ hai soát mã: Che thông tin, Mật khẩu */
export const THU = ' <em class="thu">' + CHU.chung.thuNghiem + '</em>';
export function khuon() {
  const quet = (d, h, chu) => '<a class="o-quet" href="#/' + d + '">' + hinh(h, 26, 1.7) + '<span>' + chu + '</span></a>';
  const doi = (d, a, b) => '<a href="#/' + d + '">' + a + hinh('muiTen', 15, 2.2) + b + '</a>', b = (k, chu) => '<b class="m-' + k + '">' + chu + '</b>';
  return '<div class="cuon"><header class="dau-chinh"><div><h1 tabindex="-1">' + T.tieuDe + '</h1><p>' + T.moTa + '</p></div><button class="nut-tron" data-cai aria-label="' + T.caiDat + '">' + hinh('caiDat', 22) + '</button></header><div class="cho-do"></div>' +
    '<section><h2>' + T.quet + '</h2><div class="luoi-2">' + quet('chup/0/moi', 'nhieuTrang', T.congVan) + quet('chup/3/moi', 'hoaDon', T.hoaDon) + quet('chup/2/moi', 'the', T.the) + '<label class="o-quet">' + hinh('anh', 26, 1.7) + '<span>' + T.anhSan + '</span><input type="file" accept="image/*" multiple data-them="moi"></label></div></section>' +
    (CO.chuyenDoi ? '<section><div class="hang-dau"><h2>' + T.chuyenDoi + '</h2><a class="lien-ket" href="#/cong-cu">' + T.tatCa + '</a></div><div class="the luoi-4">' + doi('chuyen-doi/word/pdf', b('word', C.word), b('', C.pdf)) + doi('chuyen-doi/pdf/word', b('', C.pdf), b('word', C.word)) + doi('chuyen-doi/excel/pdf', b('excel', C.excel), b('', C.pdf)) + doi('nhan-dang', b('anh', C.anh), b('', T.chu)) + '</div></section>' :
      '<section><div class="hang-dau"><h2>' + G.suaPdf + '</h2><a class="lien-ket" href="#/cong-cu">' + T.tatCa + '</a></div><div class="luoi-2">' + quet('sua-pdf/ghep', 'ghep', G.ghep) + quet('sua-pdf/giam', 'giam', G.giam) + quet('sua-pdf/tach', 'tach', G.tach) + quet('sua-pdf/che', 'che', G.che + THU) + '</div></section>') +
    '<section class="gan-day" hidden><h2>' + T.ganDay + '</h2><div></div></section><p class="nho-cuoi">' + T.khongMat + '</p></div>';
}
export const thanhHtml = () => {
  const m = (ten, h, chu) => '<a href="#/' + ten + '">' + hinh(h) + '<span>' + chu + '</span></a>';
  return m('trang-chu', 'nha', D.trangChu) + m('tai-lieu', 'thuMuc', D.taiLieu) + '<a class="quet" href="#/chup/0/moi" aria-label="' + D.quet + '">' + hinh('quet', 30, 1.9) + '<span>' + D.quet + '</span></a>' + m('cong-cu', 'o4', D.congCu) + (CO.guiMay ? m('gui-may-tinh', 'mayTinh', D.guiMay) : '');
};
