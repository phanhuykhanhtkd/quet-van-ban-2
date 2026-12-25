/* Màn Xuất tệp: PDF hoặc ảnh, theo ba mục đích. Trang được làm sẵn ở luồng nền nên số dung lượng là số thật của hồ sơ này. */
import { CHU, dien } from '../chu.js';
import { S, dauMan, sach, bao, baoLoi } from '../khung.js';
import { CO } from '../co.js';
import { THU } from '../khuon.js';
import { ganThu, suaHoSo, theoDoi } from '../du-lieu.js';
import { lapXuat, dongGoi, motTep, DU_NET } from '../xuat.js';
import { tenTep } from '../pdf.js';
import { tat } from '../may.js';
import { chiaSe, luuTep, nang, choGui } from '../gui-tep.js';
import { oMatKhau, docMatKhau } from '../mat-khau.js';
const T = CHU.xuatTep, LOAI = [['pdf', T.pdf], ['anh', T.anh], ...(CO.word ? [['word', T.word]] : [])], MUC = [['luu', T.luuHoSo, T.luuHoSoMoTa], ['gui', T.guiZalo, T.guiZaloMoTa], ['in', T.inGiay, T.inGiayMoTa]];
export const can = () => S.hs && S.hs.trang.length;
export function ve(o, [dau]) {
  const hs = S.hs.id, may = lapXuat(() => S.hs && S.hs.id === hs ? S.hs.trang : [], { doi: () => song && veSo() }); let song = true, loai = CO.word && dau === 'word' ? 'word' : 'pdf', thieu = -1, coBo = false, dang = false, san = null;
  const chon = (k, chu, bat) => '<label class="chon">' + chu + '<input type="checkbox" name="' + k + '"' + (bat ? ' checked' : '') + '></label>';
  o.innerHTML = dauMan(T.tieuDe) + '<div class="cuon"><div class="hang-ten"><img data-thu="' + S.hs.trang[0].id + '" alt="' + T.anhDau + '"><label>' + T.tenTep + '<input type="text" value="' + sach(S.hs.ten) + '" autocomplete="off" enterkeyhint="done"></label></div>' +
    '<div class="doan" role="group" aria-label="' + T.loaiTep + '">' + LOAI.map(l => '<button data-t="' + l[0] + '">' + l[1] + '</button>').join('') + '</div>' +
    '<fieldset class="khong-word"><legend>' + T.deLamGi + '</legend><div class="the ke">' + MUC.map((m, i) => '<label class="muc"><input type="radio" name="muc" value="' + m[0] + '"' + (i ? '' : ' checked') + '><span class="gian"><strong>' + m[1] + '</strong><small>' + m[2] + '</small></span><b data-nang="' + m[0] + '">' + T.dangTinh + '</b></label>').join('') + '</div></fieldset>' +
    '<div class="do-net khong-word" aria-live="polite"></div>' + (CO.word ? '<div class="chi-word"><p class="ghi-chu">' + T.wordMoTa + '</p><p class="nho mo-nhat can-doc"></p><p class="nho mo-nhat">' + T.wordKhongGiu + '</p></div>' : '') + '<div class="the ke chi-pdf">' + (CO.timChu ? chon('timChu', T.timChu) + '<p class="nho mo-nhat can-doc" hidden></p>' : '') + chon('danhSo', T.danhSo) + chon('khoa', '<span>' + T.matKhau + THU + '</span>') + '<div class="o-khoa" hidden>' + oMatKhau() + '</div></div><p class="mo-nhat nho">' + T.phapLy + '</p></div>' +
    '<div class="chan"></div>';
  const $ = s => o.querySelector(s), chan = $('.chan'), net = $('.do-net'), ten = $('.hang-ten input');
  const nutChia = () => dien(T.chiaSe, { ten: loai === 'anh' ? CHU.chuyenDoi.anhThuong : loai === 'word' ? T.word : T.pdf });
  const mayDoc = () => import('../nhan-chu.js');
  /** Đếm trang chưa lấy chữ để nói trước việc máy phải làm */
  async function demThieu() {
    if (!CO.timChu) return; const N = await mayDoc(); coBo = await N.daTai(); let n = 0; for (const t of S.hs.trang) if (!await N.chuTrang(t)) n++; if (!song) return; const lanDau = thieu < 0; thieu = n; if (lanDau && !n) $('[name=timChu]').checked = true;
    veDoc(N);
  }
  function veDoc(N) { const h = thieu > 0 ? dien(T.canDoc, { n: thieu }) + (coBo ? '' : ' ' + dien(CHU.nhanDang.lanDau, { n: nang(N.NANG_TAI) })) : ''; o.querySelectorAll('.can-doc').forEach(e => { e.textContent = h; e.hidden = !h || !e.closest('.chi-word') && !tick('timChu'); }); }
  function veChan() {
    chan.innerHTML = dang ? '<div class="tien-do"><p aria-live="polite"></p><div class="thanh-tien"><i></i></div></div><button class="nut phu to" data-v="dung">' + T.dung + '</button>'
      : '<button class="nut chinh to" data-v="chia">' + nutChia() + '</button><button class="nut phu" data-v="luu">' + T.luuTep + '</button>' + (CO.guiMay ? '<button class="nut phu" data-v="may">' + T.guiMay + '</button>' : '');
    o.querySelectorAll('.cuon input,.cuon button').forEach(e => { e.disabled = dang; });
  }
  function veSo() {
    for (const [m] of MUC) { const n = may.nang(m), e = $('[data-nang=' + m + ']'), chu = n ? n.dung ? nang(n.byte) : dien(T.khoang, { n: nang(n.byte) }) : T.dangTinh; if (e.textContent !== chu) e.textContent = chu; }
    const ds = may.net(); let h = ''; if (ds && ds.length) {
      const it = Math.min(...ds.map(d => d.dpi)), kem = ds.filter(d => d.dpi < DU_NET), luu = may.muc === 'luu';
      if (luu && !kem.length) h = '<p class="ghi-chu dat">' + dien(T.duNet, { n: it >= DU_NET ? Math.floor(it / 10) * 10 : it }) + '</p>';
      else if (luu) h = '<div class="nhac cot"><p><b>' + T.thieuNet + '</b> ' + kem.slice(0, 6).map(d => dien(T.trangNet, { n: d.n, net: d.dpi })).join(', ') + (kem.length > 6 ? ' ' + dien(T.vaThem, { n: kem.length - 6 }) : '') + '. ' + dien(T.canNet, { n: DU_NET }) + '</p><a class="nut-lien" href="#/chup/1/thay/' + kem[0].id + '/net">' + dien(T.chupLai, kem[0]) + '</a></div>';
      else h = '<p class="mo-nhat nho">' + dien(T.netThapNhat, { n: it }) + '</p>';
    } if (net.dataset.h !== h) { net.dataset.h = h; net.innerHTML = h; }
    o.dataset.net = ds ? ds.map(d => d.dpi).join() : ''; o.dataset.xong = may.daXong();
  }
  const tick = k => { const e = $('[name=' + k + ']'); return !!e && e.checked; };
  /** kieu: chia | luu | may */
  async function xuat(kieu) {
    if (dang) return; if (S.hs.trang.some(t => t.moi || t.phan.some(p => p.cho))) return bao(T.conCho);
    const mk = loai === 'pdf' && tick('khoa') ? docMatKhau($('.o-khoa')) : ''; if (mk === null) return;
    const tuy = { ten: ten.value.trim() || S.hs.ten, loai, danhSo: loai === 'pdf' && tick('danhSo'), matKhau: mk, timChu: loai === 'pdf' && tick('timChu') }, k = JSON.stringify([tuy, may.muc, S.hs.sua]);
    if (!san || san.k !== k) {
      if (loai === 'word' || tuy.timChu) { const N = await mayDoc(), can = []; for (const t of S.hs.trang) if (!await N.chuTrang(t)) can.push(t); if (can.length && !await (await import('../hoi-mo.js')).hoiMo(can) || !song || dang) return; }
      dang = true; veChan(); const p = chan.querySelector('p'), th = chan.querySelector('i'), t0 = performance.now(), san0 = may.daXong();
      try {
        const bao1 = (c, k) => { if (p.textContent !== c) p.textContent = c; th.style.transform = 'scaleX(' + k + ')'; }, doc = async () => { const N = await mayDoc(); try { const r = await N.docHet(S.hs.trang, (n, v) => { if (dang) bao1(dien(CHU.nhanDang.dangDoc, { n: Math.min(n + 1, S.hs.trang.length), tong: S.hs.trang.length }), (n + v) / S.hs.trang.length); }); thieu = 0; veDoc(N); return r; } finally { N.dongMay(); } };
        const { moiChu } = tuy.timChu ? await import('../bo-cuc.js') : {}, chu = loai === 'word' || tuy.timChu ? await doc() : null; if (!dang) throw new Error('dung');
        if (loai === 'word') { const W = await import('../docx.js'); san = { k, tep: [new File(W.taoDocx(chu.map(c => c.khoi), { ghiChu: T.wordGhiChu }), tenTep(tuy.ten, 'docx'), { type: W.KIEU_WORD })], ten: tuy.ten }; }
        else {
        const ds = await may.du((n, tong) => { const c = dien(may.chuyen ? T.dangXuatCham : T.dangXuat, { n: Math.min(n + 1, tong), tong }); if (p.textContent !== c) p.textContent = c; th.style.transform = 'scaleX(' + n / tong + ')'; });
        if (mk) p.textContent = T.dangKhoa; const tep = await dongGoi(chu ? ds.map((d, i) => Object.assign({ chu: moiChu(chu[i].khoi) }, d)) : ds, Object.assign({ tenTrang: n => dien(T.trangAnh, { ten: tuy.ten, n }) }, tuy)); if (!song) return; if (!dang) throw new Error('dung'); san = { k, tep, ten: tuy.ten }; o.dataset.xuat = [ds.length, Math.round(performance.now() - t0), san0, may.motLuong ? 1 : 2].join('|'); } if (!song) return;
      } catch (e) { if (song) { dang = false; veChan(); e.message === 'dung' ? bao(T.daDung) : baoLoi(e); } return; }
      dang = false; veChan();
    }
    if (kieu === 'may') { choGui.ds = san.tep; location.hash = '#/gui-may-tinh'; return; }
    if (kieu === 'luu') return luuTep(await motTep(san.tep, san.ten));
    if (!await chiaSe(san.tep)) bao(dien(T.sanSang, { nut: nutChia() }));
  }
  o.addEventListener('click', e => {
    const b = e.target.closest('[data-t]'), v = e.target.closest('[data-v]'); if (b) { loai = b.dataset.t; veLoai(); veChan(); }
    if (v) { if (v.dataset.v === 'dung') { dang = false; may.dungLai(); mayDoc().then(N => N.dongMay()); tat('pdf'); veChan(); } else xuat(v.dataset.v).catch(baoLoi); }
  });
  o.addEventListener('change', e => {
    const i = e.target; if (i.name === 'muc') may.chon(i.value); else if (i.name === 'timChu') { mayDoc().then(veDoc); } else if (i.name === 'khoa') { $('.o-khoa').hidden = !i.checked; if (i.checked) $('.o-khoa input').focus(); }
    else if (i === ten) { const v = i.value.trim(); if (v) suaHoSo(h => { h.ten = v; }).catch(baoLoi); else i.value = S.hs.ten; }
  });
  const veLoai = () => { o.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === loai)); $('.chi-pdf').hidden = loai !== 'pdf'; o.querySelectorAll('.khong-word').forEach(e => { e.hidden = loai === 'word'; }); if (CO.word) $('.chi-word').hidden = loai !== 'word'; };
  veLoai(); veChan(); ganThu(o); demThieu().catch(() => {}); const thoi = theoDoi(() => { if (S.hs) may.tiep(); }); return () => { song = false; may.thoi(); thoi(); };
}
