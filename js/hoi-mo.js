/* Trước khi lấy chữ: trang bị lóa hoặc mờ thì máy đọc sai nhiều, nên nhắc chụp lại trước. Dùng ở màn Nhận dạng chữ và Xuất tệp. */
import { CHU, dien } from './chu.js';
import { S } from './du-lieu.js';
import { hoi } from './khung.js';
const T = CHU.nhanDang, coBao = (t, k) => t.phan.some(p => (p.canhBao || []).includes(k));
/** Lý do nên chụp lại: 'loa' | 'mo' | '' */
export const lyDo = t => t && t.phan ? coBao(t, 'loa') ? 'loa' : coBao(t, 'mo') ? 'mo' : '' : '';
export const chupLai = t => { location.hash = '#/chup/1/thay/' + t.id; };
/** Hỏi khi trong ds có trang lóa hoặc mờ. Trả true nếu cứ lấy chữ; false khi người dùng thôi hoặc đi chụp lại */
export async function hoiMo(ds) {
  const xau = ds.filter(lyDo); if (!xau.length) return true; const so = xau.map(t => S.hs.trang.findIndex(x => x.id === t.id) + 1);
  const r = await hoi(dien(T.trangXau, { ds: so.slice(0, 6).join(', ') + (so.length > 6 ? '…' : '') }), { nham: true, than: '<p class="mo-nhat">' + T.nenChupLai + '</p><button class="nut phu to" value="van">' + T.vanLay + '</button>', nut: dien(CHU.xuatTep.chupLai, { n: so[0] }) });
  if (r === true) chupLai(xau[0]); return r === 'van';
}
