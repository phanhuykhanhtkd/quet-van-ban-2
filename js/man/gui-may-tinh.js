/* Màn Gửi sang máy tính trên điện thoại: quét mã máy tính, máy tính quét lại, so mã số rồi gửi. */
import { CHU, dien } from '../chu.js';
import { S, dauMan, sach, bao } from '../khung.js';
import { choGui, chiaSe, nang } from '../gui-tep.js';
import { xemMot } from '../luong-tep.js';
import * as N from '../noi-may.js';
import { quetQR, veQR, tatQr } from '../quet-qr.js';
const T = CHU.guiMay; export const DIA_CHI = new URL('../../nhan.html', import.meta.url).href;
export function ve(o) {
  let ds = choGui.ds, tep = null, pc = null, tat = null, luot = 0, song = true, huy = null, sang = null, dangGui = false; choGui.ds = [];
  o.innerHTML = dauMan(T.tieuDe) + '<ol class="buoc" aria-label="' + T.cacBuoc + '">' + [T.buoc1, T.buoc2, T.buoc3].map(b => '<li>' + b + '</li>').join('') + '</ol><div class="cuon"></div><div class="chan"></div>';
  const than = o.querySelector('.cuon'), chan = o.querySelector('.chan'), nut = (v, chu, lop) => '<button class="nut ' + lop + '" data-v="' + v + '">' + chu + '</button>', buoc = (n, ten, nd, ch) => { o.dataset.buoc = ten; o.querySelectorAll('.buoc li').forEach((l, i) => { l.className = i <= n ? 'qua' : ''; if (i === n) l.setAttribute('aria-current', 'step'); else l.removeAttribute('aria-current'); }); than.className = 'cuon'; than.innerHTML = nd; than.scrollTop = 0; chan.innerHTML = ch; chan.hidden = !ch; };
  const don = () => { luot++; if (huy) huy.abort(); huy = null; if (tat) tat(); tat = null; if (pc) pc.close(); pc = null; if (sang) sang(); sang = null; dangGui = false; }, tong = () => ds.reduce((s, f) => s + f.size, 0), cau = e => T.loi[e.message] || T.loi.chung;
  const khac = () => '<div class="ghi-chu"><h3>' + T.loiKhac + '</h3><p>' + T.loiKhacMoTa + '</p>' + (ds.length ? '<button class="nut-chu" data-v="chia">' + T.chiaSe + '</button>' : '') + '</div>';
  function veDau() {
    don(); if (!ds.length) return buoc(0, 'chon', '<p>' + T.chuaCo + '</p><label class="nut chinh to">' + T.chonTep + '<input type="file" class="an" multiple data-tep accept=".pdf,.docx,.xlsx,.pptx,.jpg,.jpeg,.png,.zip,image/jpeg,image/png"></label>' + (S.hs ? '<a class="nut phu to" href="#/xuat-tep">' + T.tuHoSo + '</a>' : '') + khac(), '');
    buoc(0, 'dau', '<h2>' + dien(T.sanGui, { n: ds.length, nang: nang(tong()) }) + '</h2><div class="the ke">' + ds.map((f, i) => '<button class="dong-tiep" data-xem-tep="' + i + '"><span class="gian"><strong>' + sach(f.name) + '</strong><small>' + nang(f.size) + '</small></span><b>' + CHU.xemTep.xem + '</b></button>').join('') + '</div><ol class="viec-may"><li>' + T.moTrang + '<b class="dia-chi">' + DIA_CHI.replace(/^https?:\/\//, '') + '</b></li><li>' + T.moTrang2 + '</li><li>' + T.moTrang3 + '</li></ol>' + khac(), nut('quet', T.quet, 'chinh to'));
  }
  function hong(e) {
    if (!song) return; const con = tep && tep.some(t => t.phan > 0 && !t.xong) || tep && tep.some(t => t.xong) && !tep.every(t => t.xong), k = tep ? Math.floor(tep.reduce((s, t) => s + t.dai * (t.xong ? 1 : t.phan || 0), 0) / tep.reduce((s, t) => s + t.dai, 0) * 100) : 0; if (e.message === 'huy' && pc) { const c = pc; pc = null; setTimeout(() => c.close(), 3000); } don();   // chờ một chút để máy tính nhận được tin dừng
    buoc(con ? 2 : 0, 'hong', '<h2>' + (con ? dien(T.dangDo, { n: k }) : T.chuaGui) + '</h2><p role="alert">' + (e.message === 'huy' ? T.loi.huy : cau(e)) + '</p>' + (con ? '<p>' + T.guiTiepMoTa + '</p>' : '') + khac(), nut('quet', con ? T.guiTiep : T.lamLai, 'chinh to'));
  }
  async function quet() {
    don(); const l = luot, con = () => song && l === luot; if (!N.hoTro()) return hong(new Error('khongHoTro')); sang = N.giuSang();
    buoc(0, 'quet', '<h2>' + T.duaMay + '</h2><div class="khung-qr"><video playsinline muted aria-label="' + T.khungNgam + '"></video><i></i></div><p class="bao-qr" role="status"></p>', nut('thoi', CHU.chung.huy, 'phu to')); const b = than.querySelector('.bao-qr');
    try {
      if (!tep) tep = await N.sapGui(ds); if (!con()) return;
      const t = await quetQR(than.querySelector('video'), { thu: async chu => {
        if (!con()) return true; let m; try { m = N.docMay(chu); } catch (e) { b.textContent = cau(e); return false; }
        try {
          b.textContent = T.dangChuanBi; pc = new RTCPeerConnection({ iceServers: [] }); N.canhDut(pc); const coKenh = new Promise(ok => { pc.ondatachannel = e => ok(e.channel); });
          await pc.setRemoteDescription({ type: 'offer', sdp: m.sdp }); await pc.setLocalDescription(await pc.createAnswer()); await N.gomXong(pc);   // giữ máy ảnh mở tới đây để có địa chỉ Wi-Fi thật
          const nay = pc.localDescription.sdp, tl = await N.qrTraLoi(nay, m.biMat), ma = await N.maSo(m.sdp, nay, m.biMat); if (!con()) return true; if (tat) tat(); tat = null;
          buoc(1, 'tra-loi', '<div class="qr"><canvas role="img" aria-label="' + T.moTaQr + '"></canvas></div><h2>' + T.duaMa + '</h2><p>' + T.noiThang + '</p>', nut('thoi', CHU.chung.huy, 'phu to')); than.classList.add('cho-quet'); await veQR(than.querySelector('canvas'), tl); tatQr();
          let h = 0; const k = await Promise.race([coKenh, new Promise((_, x) => { h = setTimeout(() => x(new Error('khongThay')), 120000); pc.addEventListener('connectionstatechange', () => { if (pc && pc.connectionState === 'failed') x(new Error('khongThay')); }); })]); clearTimeout(h); await N.moKenh(k); if (!con()) return true;
          k.addEventListener('close', () => { if (con() && !dangGui) hong(new Error('tuChoi')); });
          buoc(2, 'ma', '<h2>' + T.soMa + '</h2><p class="ma-so">' + ma + '</p><p>' + T.soMaMoTa + '</p>', nut('dung', T.giong, 'chinh to') + nut('thoi', T.khac, 'phu')); chan.querySelector('[data-v=dung]').onclick = () => gui(k, con); return true;
        } catch (e) { if (con()) hong(e); return true; }
      } }); if (!con() || o.dataset.buoc !== 'quet') t(); else tat = t;
    } catch (e) { if (con()) hong(e); }
  }
  async function gui(k, con) {
    if (dangGui) return; dangGui = true; huy = new AbortController();
    buoc(2, 'gui', '<h2 aria-live="polite">' + T.choMay + '</h2><div class="the ke">' + tep.map(t => '<div class="tep-gui"><div><strong>' + sach(t.ten) + '</strong><span>' + T.dangCho + '</span></div><div class="thanh-tien"><i></i></div></div>').join('') + '</div><p class="giu-sang">' + T.giuSang + '</p>', nut('dungGui', T.dungGui, 'phu to')); const d = than.querySelectorAll('.tep-gui'), h2 = than.querySelector('h2');
    try {
      await N.guiTep(k, tep, (i, p, du) => { if (!con()) return; tep[i].phan = p; const c = dien(T.dangGui, { n: tep.length }); if (h2.textContent !== c) h2.textContent = c; const s = d[i].querySelector('span'), v = du ? T.daNhan : p < 1 ? Math.floor(p * 100) + '%' : T.dangKiem; if (s.textContent !== v) s.textContent = v; d[i].querySelector('i').style.transform = 'scaleX(' + p + ')'; d[i].classList.toggle('du', du); }, huy.signal);
      if (!con()) return; o.dataset.buoc = 'xong'; h2.textContent = dien(T.daNhanDu, { n: tep.length }); than.querySelector('.giu-sang').remove(); chan.innerHTML = nut('khac', T.guiKhac, 'phu to'); const c = pc; pc = null; setTimeout(() => c && c.close(), 1500); if (sang) sang(); sang = null;
    } catch (e) { if (con()) hong(e); }
  }
  o.addEventListener('click', e => { const x = e.target.closest('[data-xem-tep]'); if (x) return xemMot(o, ds[x.dataset.xemTep], x); const v = e.target.closest('[data-v]'); if (!v) return; const k = v.dataset.v; if (k === 'quet') quet(); else if (k === 'thoi') veDau(); else if (k === 'dungGui') { if (huy) huy.abort(); } else if (k === 'khac') { ds = []; tep = null; veDau(); } else if (k === 'chia') chiaSe(ds); });
  const nhan = f => { const hop = f.filter(N.nhanDuoc); if (!hop.length) return bao(T.loi.loaiLa); if (hop.reduce((s, x) => s + x.size, 0) > N.TOI_DA || hop.length > N.SO_TEP) return bao(T.loi.lon); ds = hop; tep = null; veDau(); }; nhanMoi = f => { if (['chon', 'dau'].includes(o.dataset.buoc)) nhan(f); };
  o.addEventListener('change', e => { if (e.target.matches('[data-tep]')) { const f = [...e.target.files]; e.target.value = ''; if (f.length) nhan(f); } });
  veDau(); return () => { song = false; nhanMoi = null; don(); tatQr(); };
}
let nhanMoi = null; export const nhanTep = f => nhanMoi && nhanMoi(f);
