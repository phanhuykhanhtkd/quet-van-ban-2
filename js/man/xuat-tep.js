import { CHU, dien } from '../chu.js';
import { S, dauMan, sach } from '../khung.js';
import { ganThu, suaHoSo } from '../du-lieu.js';
const T = CHU.xuatTep, LOAI = [T.pdf, T.anh, T.word], MUC = [[T.luuHoSo, T.luuHoSoMoTa], [T.guiZalo, T.guiZaloMoTa], [T.inGiay, T.inGiayMoTa]];
export const can = () => S.hs && S.hs.trang.length;
export function ve(o) {
  const chon = (chu, bat) => '<label class="chon">' + chu + '<input type="checkbox"' + (bat ? ' checked' : '') + '></label>';
  o.innerHTML = dauMan(T.tieuDe) + '<div class="cuon"><div class="hang-ten"><img data-thu="' + S.hs.trang[0].id + '" alt="' + T.anhDau + '"><label>' + T.tenTep + '<input type="text" value="' + sach(S.hs.ten) + '" autocomplete="off" enterkeyhint="done"></label></div>' +
    '<div class="doan" role="group" aria-label="' + T.loaiTep + '">' + LOAI.map((t, i) => '<button data-t="' + i + '">' + t + '</button>').join('') + '</div>' +
    '<fieldset><legend>' + T.deLamGi + '</legend><div class="the ke">' + MUC.map((m, i) => '<label class="muc"><input type="radio" name="muc"' + (i ? '' : ' checked') + '><span class="gian"><strong>' + m[0] + '</strong><small>' + m[1] + '</small></span></label>').join('') + '</div></fieldset>' +
    '<div class="the ke">' + chon(T.timChu, true) + chon(T.danhSo) + chon(T.matKhau) + '</div></div>' +
    '<div class="chan"><button class="nut chinh to" data-chua></button><div class="doi"><button class="nut phu" data-chua>' + T.luuTep + '</button><a class="nut phu" href="#/gui-may-tinh">' + T.guiMay + '</a></div></div>';
  const dat = i => { o.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.t === i)); o.querySelector('.nut.chinh').textContent = dien(T.chiaSe, { ten: i === 1 ? CHU.chuyenDoi.anhThuong : LOAI[i] }); };
  o.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) dat(+b.dataset.t); }); dat(0); ganThu(o);
  o.querySelector('.hang-ten input').addEventListener('change', e => { const v = e.target.value.trim(); if (v) suaHoSo(h => { h.ten = v; }); else e.target.value = S.hs.ten; });
}
