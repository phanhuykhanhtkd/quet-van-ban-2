import { CHU, dien } from '../chu.js';
import { dauMan } from '../khung.js';
const T = CHU.chuyenDoi, LOAI = ['pdf', 'word', 'excel', 'powerpoint', 'anh'];
const LUU_Y = { 'word-pdf': [T.canXem, T.canXemWord], 'excel-pdf': [T.luuY, T.luuYExcel], 'powerpoint-pdf': [T.luuY, T.luuYPowerPoint], 'pdf-word': [T.luuY, T.luuYTuWord], 'pdf-excel': [T.luuY, T.luuYTuExcel], 'pdf-powerpoint': [T.luuY, T.luuYTuPowerPoint] };
export function ve(o, [a, b]) {
  if (!LOAI.includes(a) || !LOAI.includes(b) || (a === 'pdf') === (b === 'pdf')) { a = 'word'; b = 'pdf'; }
  const tu = T[a], sang = b === 'anh' ? T.anhThuong : T[b], gt = { tu: a === 'anh' ? T.anhThuong : tu, sang }, ly = LUU_Y[a + '-' + b]; let noi = 0, nhip = 0;
  o.innerHTML = dauMan(dien(T.ten, { tu, sang })) + '<div class="cuon"><div class="the tep"><span class="huy v-' + a + '" aria-hidden="true">' + tu + '</span><span class="gian"><strong>' + CHU.mau.keHoach + '</strong><small>' + dien(T.tepNang, { n: 6, nang: '84 KB' }) + '</small></span><button class="nut-chu" data-chua>' + T.doiTep + '</button></div><div class="than-doi"></div></div><div class="chan"></div>';
  const than = o.querySelector('.than-doi'), chan = o.querySelector('.chan'), dung = () => clearInterval(nhip);
  function chon() {
    dung(); const muc = (i, ten, mo) => '<label class="noi"><input type="radio" name="noi" value="' + i + '"' + (i === noi ? ' checked' : '') + '><span><strong>' + ten + '</strong><small>' + mo + '</small></span></label>';
    than.innerHTML = '<fieldset><legend>' + T.oDau + '</legend>' + muc(0, T.trenMay, T.trenMayMoTa) + muc(1, T.drive, T.driveMoTa) + '</fieldset><p class="ghi-chu"><b>' + (noi ? T.canMang : T.lanDau) + '</b> ' + (noi ? T.canMangMoTa : T.lanDauMoTa) + '</p>';
    chan.innerHTML = '<button class="nut chinh to" data-v="chay">' + dien(T.batDau, gt) + '</button>';
  }
  function chay() {
    than.innerHTML = '<div class="the tien"><div><span aria-live="polite"></span><b></b></div><div class="thanh-tien"><i></i></div><p>' + T.trongLucCho + '</p></div>'; chan.innerHTML = '<button class="nut phu to" data-v="chon">' + T.dung + '</button>';
    let pt = 4; const s = than.querySelector('span'), so = than.querySelector('b'), th = than.querySelector('i'); dung();
    const ve1 = () => { const chu = pt < 30 ? dien(T.dangDoc, gt) : pt < 80 ? T.dangDung : T.dangKiem; if (s.textContent !== chu) s.textContent = chu; so.textContent = pt + '%'; th.style.transform = 'scaleX(' + pt / 100 + ')'; };
    ve1(); nhip = setInterval(() => { pt = Math.min(100, pt + 8); if (pt >= 100) xong(); else ve1(); }, 160);
  }
  function xong() {
    dung(); than.innerHTML = '<div class="ket-qua"><img src="anh/nho-2.webp" alt="' + T.anhKetQua + '"><div><h2>' + T.daXong + '</h2><p>' + dien(T.ketQua, { sang: T[b], n: 6, nang: '210 KB', tu: gt.tu }) + '</p><p class="mo-nhat">' + T.luot + '</p><button class="nut phu nho" data-chua>' + T.xemTrang + '</button></div></div>' + (ly ? '<p class="ghi-chu vang"><b>' + ly[0] + '</b> ' + ly[1] + '</p>' : '');
    chan.innerHTML = '<button class="nut chinh to" data-chua>' + dien(T.chiaSe, gt) + '</button><button class="nut phu" data-v="chon">' + T.tepKhac + '</button>';
  }
  o.addEventListener('click', e => { const v = e.target.closest('[data-v]'); if (v) (v.dataset.v === 'chay' ? chay : chon)(); });
  o.addEventListener('change', e => { if (e.target.name === 'noi') { noi = +e.target.value; chon(); than.querySelectorAll('input')[noi].focus(); } });
  chon(); return dung;
}
