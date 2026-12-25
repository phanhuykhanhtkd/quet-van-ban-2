import { CHU, dien } from '../chu.js';
import { khuon } from '../khuon.js';
import { S, conDo, chon, theoDoi, ganThu, luuCaiDat, luc, boNho } from '../du-lieu.js';
import { sach, hoi, bao } from '../khung.js';
const T = CHU.trangChu, vach = '<i></i><i></i><i></i><i></i>';
export function ve(o, _, san) {
  if (!san) o.innerHTML = khuon(); const cho = o.querySelector('.cho-do'), gan = o.querySelector('.gan-day');
  function ve1() {
    const [h, ...ds] = conDo();
    cho.innerHTML = h ? '<a class="the-do" href="#/sap-xep" data-hs="' + h.id + '"><span class="to-doi" aria-hidden="true"><i class="sau"></i><img class="truoc" data-thu="' + h.trang[0].id + '" alt=""></span><span class="gian"><strong>' + sach(h.ten) + '</strong><small>' + dien(T.quetDo, { n: h.trang.length }) + '</small></span><span class="vien">' + T.tiepTuc + '</span></a>' : '';
    gan.hidden = !ds.length; gan.lastElementChild.innerHTML = ds.slice(0, 3).map(d => '<a class="dong-gan" href="#/sap-xep" data-hs="' + d.id + '"><span class="to-nho" aria-hidden="true">' + vach + '</span><span class="gian"><strong>' + sach(d.ten) + '</strong><small>' + dien(CHU.taiLieu[(d.saoLuu || 0) >= d.sua ? 'phuDaLuu' : 'phu'], { n: d.trang.length, luc: luc(d.sua) }) + '</small></span></a>').join(''); ganThu(cho);
  }
  o.addEventListener('click', e => { const a = e.target.closest('[data-hs]'); if (a) chon(S.ds.find(h => h.id === a.dataset.hs)); else if (e.target.closest('[data-cai]')) caiDat(); });
  let cu = null, daXem = false;                                      // tài liệu còn ở trang quét cũ: xem sau khi màn đã hiện, không làm chậm lúc mở
  const xemCu = async () => { if (daXem) return; daXem = true; const m = await import('../ban-1.js'), g = await m.conGi(); if (!g || !o.isConnected) return; cu = document.createElement('div'); cu.className = 'nhac cot tu-cu'; cu.innerHTML = '<p><b>' + dien(T.cuDam, { n: g.n }) + '</b> ' + T.cuMoTa + '</p><button data-cu="chep">' + T.cuChep + '</button><button data-cu="thoi">' + T.cuThoi + '</button>'; cho.after(cu);
    cu.addEventListener('click', async e => { const b = e.target.closest('[data-cu]'); if (!b || cu.dataset.ban) return; if (b.dataset.cu === 'thoi') { m.thoi(g.luc); return cu.remove(); } cu.dataset.ban = '1'; try { await m.chep(n => bao(dien(T.cuDang, { n, tong: g.n }))); cu.remove(); bao(dien(T.cuXong, { n: g.n })); location.hash = '#/sap-xep'; } catch (x) { delete cu.dataset.ban; bao(T.cuLoi); } }); };
  /* iPhone mở bằng Safari: nhắc một lần việc thêm vào Màn hình chính, vì Safari có thể dọn dữ liệu của trang lâu không mở */
  const nhacNha = () => { if (navigator.standalone !== false || S.chep.nhacNha || o.querySelector('.nhac-nha')) return; const n = document.createElement('div'); n.className = 'nhac cot nhac-nha'; n.innerHTML = '<p><b>' + T.nhaDam + '</b> ' + T.nhaMoTa + (conDo().length ? ' ' + T.nhaRieng : '') + '</p><button>' + T.nhaDaHieu + '</button>'; n.lastElementChild.onclick = () => { luuCaiDat({ nhacNha: 1 }); n.remove(); }; gan.before(n); };
  const nghe = () => { ve1(); nhacNha(); xemCu().catch(() => {}); }; if (S.san) nghe(); return theoDoi(nghe);
}
async function caiDat() {
  const C1 = CHU.caiDat, o = (k, chu, phu) => '<label class="chon"><span>' + chu + (phu ? '<small>' + phu + '</small>' : '') + '</span><input type="checkbox" name="' + k + '"' + (S.chep[k] ? ' checked' : '') + '></label>'; let dung = '';
  const b = await boNho(), mb = v => v < 1e9 ? Math.round(v / 1e5) / 10 + ' MB' : Math.round(v / 1e8) / 10 + ' GB', vn = v => mb(v).replace('.', ','); if (b) dung = '<p class="' + (b.gan ? 'ghi-chu vang' : 'mo-nhat') + '">' + dien(b.gan ? C1.sapDay : C1.dungLuong, { n: vn(b.dung), tong: vn(b.tong) }) + '</p>';
  const doi = e => { if (e.target.closest('.hop') && e.target.name in S.chep) luuCaiDat({ [e.target.name]: e.target.checked }); };
  document.addEventListener('change', doi); await hoi(C1.tieuDe, { than: '<div class="ke">' + o('tuChup', C1.tuChup) + o('netCao', C1.netCao, C1.netCaoMoTa) + '</div>' + dung, huy: false }); document.removeEventListener('change', doi);
}
