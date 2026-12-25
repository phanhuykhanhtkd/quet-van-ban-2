import { CHU, dien } from '../chu.js';
import { hinh } from '../hinh.js';
import { S, conDo, chon, theoDoi, ganThu, suaHoSo, xoaHoSo, luc } from '../du-lieu.js';
import { CO } from '../co.js';
import { sach, hoi, bao } from '../khung.js';
const T = CHU.taiLieu, LOAI = [T.tatCa, T.congVan, T.bienBan, T.hoaDon];
const khongDau = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
const thuoc = (h, i) => !i || khongDau(h.ten).includes(khongDau(LOAI[i])) || i === 1 && h.loai === 'cong-van' && !khongDau(h.ten).includes(khongDau(T.bienBan)) || i === 3 && h.loai === 'hoa-don';
export function ve(o) {
  let loai = 0;
  o.innerHTML = '<div class="cuon"><h1 tabindex="-1">' + T.tieuDe + '</h1><label class="o-tim">' + hinh('tim', 20, 2) + '<input type="search" aria-label="' + T.tim + '" placeholder="' + T.goiY + '" autocomplete="off" enterkeyhint="search"></label>' +
    '<div class="loc" role="group" aria-label="' + T.loc + '">' + LOAI.map((l, i) => '<button data-l="' + i + '">' + l + '</button>').join('') + '</div><div class="nhac cot"><p><b></b> ' + T.chuaSaoLuu + '</p>' + (CO.saoLuu ? '<button data-chua>' + T.saoLuuNgay + '</button>' : '') + '</div><div class="ds"></div></div>';
  const tim = o.querySelector('input'), ds = o.querySelector('.ds'), nhac = o.querySelector('.nhac');
  function ve1() {
    const g = khongDau(tim.value.trim()), tat = conDo(), k = tat.filter(h => thuoc(h, loai) && khongDau(h.ten).includes(g));
    o.querySelectorAll('[data-l]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.l === loai)); nhac.hidden = !tat.length; nhac.querySelector('b').textContent = dien(T.chuaSaoLuuDam, { n: tat.length });
    ds.innerHTML = k.map(h => '<div class="dong"><img data-thu="' + h.trang[0].id + '" alt=""><a href="#/sap-xep" data-hs="' + h.id + '"><strong>' + sach(h.ten) + '</strong><small>' + dien(T.phu, { n: h.trang.length, luc: luc(h.sua) }) + '</small></a><button class="nut-hinh" data-them-viec="' + h.id + '" aria-label="' + sach(dien(T.thaoTac, { ten: h.ten })) + '">' + hinh('baCham', 22) + '</button></div>').join('') || '<p class="rong-ds">' + (tat.length ? T.rong : T.trong) + '</p>'; ganThu(ds);
  }
  tim.addEventListener('input', ve1);
  o.addEventListener('click', async e => {
    const b = e.target.closest('[data-l]'), a = e.target.closest('[data-hs]'), v = e.target.closest('[data-them-viec]');
    if (b) { loai = +b.dataset.l; ve1(); } else if (a) chon(S.ds.find(h => h.id === a.dataset.hs)); else if (v) {
      const h = S.ds.find(x => x.id === v.dataset.themViec); let xoa = false; const nghe = x => { if (x.target.closest('[data-xoa]')) { xoa = true; document.querySelector('.hop').close(''); } };
      document.addEventListener('click', nghe); const ten = await hoi(T.doiTen, { nhap: h.ten, nut: CHU.chung.luu, than: '<button type="button" class="nut do" data-xoa>' + hinh('thung', 20) + CHU.chung.xoa + '</button>' }); document.removeEventListener('click', nghe);
      if (xoa) { const lai = await xoaHoSo(h.id); bao(dien(T.daXoa, { ten: h.ten }), { chu: CHU.chung.hoanTac, lam: lai }); } else if (ten && ten !== h.ten) await suaHoSo(r => { r.ten = ten; }, h);
    }
  });
  ve1(); return theoDoi(ve1);
}
