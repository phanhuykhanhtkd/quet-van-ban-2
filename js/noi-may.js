/* Nối thẳng điện thoại với máy tính bằng hai mã QR và gửi tệp, theo cách của bản 1. Không qua máy chủ nào: hai máy phải cùng mạng Wi-Fi.
 * WebRTC tự mã hóa. Ba lớp chống kẻ đứng giữa:
 *  1. Mã QR mang vân tay chứng chỉ của máy tính, điện thoại chỉ nối đúng máy đó.
 *  2. Mã trả lời của điện thoại được ký bằng bí mật nằm trong mã QR thứ nhất.
 *  3. Hai máy hiện cùng một mã 6 số để người dùng so bằng mắt.
 * Gửi: chia khúc 16 KB, chờ khi hàng đợi đầy, máy tính tính SHA-256 rồi mới xác nhận. Đứt thì nối lại và gửi tiếp từ chỗ đang dở.
 * Lỗi ném ra là mã ngắn, câu chữ nằm ở CHU.guiMay.loi. */
const KHUC = 16384, DEM = 1048576, HAN = 5 * 60000, CHO_NGUOI = 120000, CHO_MAY = 30000, DAU_MAY = 'QVB2M', DAU_TL = 'QVB2T', mh = new TextEncoder();
export const TOI_DA = 200e6, SO_TEP = 50;
export const LOAI = { pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', zip: 'application/zip' };
const loi = m => new Error(m), duoi = t => (String(t).toLowerCase().match(/\.([a-z]{3,4})$/) || [])[1]; export const nhanDuoc = f => !!LOAI[duoi(f.name)];
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), bam = async b => hex(await crypto.subtle.digest('SHA-256', b));
export const hoTro = () => !!(self.RTCPeerConnection && self.crypto && crypto.subtle);

/* ---------- gói mã QR ---------- */
const sang64 = h => btoa(String.fromCharCode(...h.match(/../g).map(x => parseInt(x, 16)))).replace(/=+$/, ''), tu64 = s => [...atob(s)].map(c => c.charCodeAt(0).toString(16).padStart(2, '0').toUpperCase()), DIA_CHI = /^((\d{1,3}\.){3}\d{1,3}|[0-9a-f:]{2,39}|[0-9a-f-]{36}\.local)$/i;
const vanTay = sdp => { const m = [...sdp.matchAll(/^a=fingerprint:sha-256 ([0-9A-F:]+)/gim)].map(x => x[1].toUpperCase()); if (!m.length || m.some(x => x !== m[0])) throw loi('maHong'); return m[0]; };
function dongGoi(sdp) {
  const lay = r => { const m = sdp.match(r); if (!m) throw loi('khongHoTro'); return m[1]; }, c = [...sdp.matchAll(/^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gim)].map(m => [m[1], +m[2]]).filter(x => DIA_CHI.test(x[0])); c.sort((a, b) => a[0].includes(':') - b[0].includes(':')); if (!c.length) throw loi('khongMang');
  return { u: lay(/^a=ice-ufrag:(\S+)/m), p: lay(/^a=ice-pwd:(\S+)/m), f: sang64(vanTay(sdp).replace(/:/g, '')), c: c.slice(0, 4) };
}
/** Dữ liệu quét được là dữ liệu lạ: kiểm từng trường rồi mới ghép thành mô tả kết nối */
export function moGoi(o, laMay) {
  if (!o || !/^[A-Za-z0-9+/]{4,64}$/.test(o.u) || !/^[A-Za-z0-9+/]{22,128}$/.test(o.p) || !/^[A-Za-z0-9+/]{43}$/.test(o.f) || !Array.isArray(o.c) || !o.c.length || o.c.length > 4 || o.c.some(x => !Array.isArray(x) || typeof x[0] !== 'string' || !DIA_CHI.test(x[0]) || !Number.isInteger(x[1]) || x[1] < 1 || x[1] > 65535)) throw loi('maHong');
  return ['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0', ...o.c.map((x, i) => 'a=candidate:' + (i + 1) + ' 1 udp ' + (2113937151 - i) + ' ' + x[0] + ' ' + x[1] + ' typ host'), 'a=ice-ufrag:' + o.u, 'a=ice-pwd:' + o.p, 'a=fingerprint:sha-256 ' + tu64(o.f).join(':'), 'a=setup:' + (laMay ? 'actpass' : 'active'), 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', ''].join('\r\n');
}
const docJson = s => { try { return JSON.parse(s); } catch (e) { return null; } };
export const phienMoi = () => ({ biMat: hex(crypto.getRandomValues(new Uint8Array(16))), het: Date.now() + HAN, daDung: false });
export const qrMay = (sdp, p) => DAU_MAY + JSON.stringify(Object.assign(dongGoi(sdp), { b: p.biMat, h: Math.floor(p.het / 1000) }));
export function docMay(t) { if (!t.startsWith(DAU_MAY) || t.length > 1500) throw loi('maLa'); const o = docJson(t.slice(5)); if (!o || !/^[0-9a-f]{32}$/.test(o.b) || !Number.isInteger(o.h)) throw loi('maHong'); if (Date.now() / 1000 > o.h + 60) throw loi('maHet'); return { sdp: moGoi(o, true), biMat: o.b }; }   // máy tính mới là nơi chặn chính xác; chừa 1 phút lệch đồng hồ
const khoaKy = bm => crypto.subtle.importKey('raw', mh.encode('qvb2-ky|' + bm), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
export async function qrTraLoi(sdp, bm) { const n = JSON.stringify(dongGoi(sdp)); return DAU_TL + hex(await crypto.subtle.sign('HMAC', await khoaKy(bm), mh.encode(n))) + n; }
export async function docTraLoi(t, p) {
  if (!t.startsWith(DAU_TL) || t.length > 1500) throw loi('traLoiLa'); const k = t.slice(5, 69), n = t.slice(69), b = /^[0-9a-f]{64}$/.test(k) && new Uint8Array(k.match(/../g).map(x => parseInt(x, 16))); if (!b || !await crypto.subtle.verify('HMAC', await khoaKy(p.biMat), b, mh.encode(n))) throw loi('traLoiCu');
  if (p.daDung || Date.now() > p.het) throw loi('maHet'); const s = moGoi(docJson(n), false); p.daDung = true; return s;
}
/** Mã 6 số hai máy phải giống nhau. Thứ tự cố định: máy nhận trước, máy gửi sau */
export async function maSo(nhan, gui, bm) { const h = new DataView(await crypto.subtle.digest('SHA-256', mh.encode('qvb2|' + vanTay(nhan) + '|' + vanTay(gui) + '|' + bm))), s = String(h.getUint32(0) % 1000000).padStart(6, '0'); return s.slice(0, 3) + ' ' + s.slice(3); }

/* ---------- kết nối ---------- */
export const gomXong = pc => pc.iceGatheringState === 'complete' ? Promise.resolve() : new Promise(ok => { const xong = () => { clearTimeout(t); pc.removeEventListener('icegatheringstatechange', xem); ok(); }, xem = () => { if (pc.iceGatheringState === 'complete') xong(); }, t = setTimeout(xong, 3000); pc.addEventListener('icegatheringstatechange', xem); });
export const moKenh = (k, han = CHO_MAY) => k.readyState === 'open' ? Promise.resolve() : new Promise((ok, x) => { const t = setTimeout(() => x(loi('khongThay')), han); k.addEventListener('open', () => { clearTimeout(t); ok(); }, { once: true }); k.addEventListener('close', () => { clearTimeout(t); x(loi('khongThay')); }, { once: true }); });
/** Mất tín hiệu quá 10 giây thì coi như đứt; chập chờn ngắn hơn thì WebRTC tự nối lại */
export function canhDut(pc) { let h = 0; pc.addEventListener('connectionstatechange', () => { clearTimeout(h); if (pc.connectionState === 'failed') pc.close(); else if (pc.connectionState === 'disconnected') h = setTimeout(() => { if (pc.connectionState === 'disconnected') pc.close(); }, 10000); }); }
const dongRoi = k => k.readyState !== 'open';
const choVoi = (k, huy) => new Promise((ok, x) => {
  const het = e => { clearInterval(n); clearTimeout(t); k.removeEventListener('bufferedamountlow', voi); huy.removeEventListener('abort', voi); e ? x(e) : ok(); }, voi = () => het(), t = setTimeout(() => het(loi('dut')), CHO_MAY), n = setInterval(() => { if (dongRoi(k)) het(loi('dut')); else if (k.bufferedAmount <= k.bufferedAmountLowThreshold) voi(); }, 250);
  k.addEventListener('bufferedamountlow', voi); huy.addEventListener('abort', voi);
});
/** Hộp thư: lần lượt lấy từng tin chữ của máy kia */
function hopThu(k) {
  const tin = [], cho = []; const nghe = e => { if (typeof e.data !== 'string') return; const m = docJson(e.data) || {}; cho.length ? cho.shift().ok(m) : tin.push(m); }, dut = () => cho.splice(0).forEach(c => c.x(loi('dut'))); k.addEventListener('message', nghe); k.addEventListener('close', dut); const canh = setInterval(() => { if (dongRoi(k)) dut(); }, 500);
  return { nhan: han => tin.length ? Promise.resolve(tin.shift()) : dongRoi(k) ? Promise.reject(loi('dut')) : new Promise((ok, x) => { const t = setTimeout(() => x(loi('im')), han); cho.push({ ok: v => { clearTimeout(t); ok(v); }, x: v => { clearTimeout(t); x(v); } }); }), bo: () => { clearInterval(canh); k.removeEventListener('message', nghe); k.removeEventListener('close', dut); } };
}
/** Đọc tệp và tính SHA-256 một lần, dùng lại khi nối lại */
export async function sapGui(files) { if (!files.length || files.length > SO_TEP || files.reduce((s, f) => s + f.size, 0) > TOI_DA) throw loi('lon'); const ra = []; for (const f of files) { if (!f.size || !nhanDuoc(f)) throw loi('loaiLa'); const buf = new Uint8Array(await f.arrayBuffer()); ra.push({ ten: f.name, dai: buf.length, bam: await bam(buf), buf, xong: false }); } return ra; }
/** Gửi mọi tệp còn thiếu. tien(thứ tự tệp, phần đã gửi 0..1, đã được xác nhận). Chỉ gọi sau khi người dùng đã so mã số */
export async function guiTep(k, ds, tien, huy) {
  const h = hopThu(k), s = o => { if (dongRoi(k)) throw loi('dut'); k.send(JSON.stringify(o)); }, thoi = () => { if (huy.aborted) { try { s({ k: 'huy' }); } catch (e) { /* đã đứt */ } throw loi('huy'); } };
  try {
    s({ k: 'dau', ds: ds.map(t => ({ ten: t.ten, dai: t.dai, bam: t.bam })) }); const r = await h.nhan(CHO_NGUOI); thoi(); if (r.k !== 'san' || !Array.isArray(r.tu)) throw loi(r.k === 'tuChoi' ? 'tuChoi' : r.k === 'lon' ? 'lon' : 'im'); k.bufferedAmountLowThreshold = DEM / 4;
    for (const [i, t] of ds.entries()) {
      let tu = Number.isInteger(r.tu[i]) && r.tu[i] >= 0 && r.tu[i] <= t.dai ? r.tu[i] : 0;
      for (let lan = 0; ; lan++) {
        s({ k: 'tep', i, tu }); tien(i, tu / t.dai, false);
        for (let v = tu; v < t.dai; v += KHUC) { thoi(); if (dongRoi(k)) throw loi('dut'); if (k.bufferedAmount > DEM) { await choVoi(k, huy); thoi(); if (dongRoi(k)) throw loi('dut'); } k.send(t.buf.subarray(v, v + KHUC)); tien(i, Math.max(0, Math.min(t.dai, v + KHUC) - k.bufferedAmount) / t.dai, false); }
        s({ k: 'het', i }); const x = await h.nhan(CHO_MAY); thoi(); if (x.k === 'du' && x.i === i) { t.xong = true; tien(i, 1, true); break; } if (x.k !== 'sai' || lan) throw loi('hong'); tu = 0;
      }
    }
  } finally { h.bo(); }
}
const tenSach = t => String(t).normalize('NFC').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069\\/:*?"<>|]/g, '-').replace(/^\.+/, '').slice(-150);
/** Nhận tệp. kho: Map giữ phần đã nhận qua các lần nối lại (khóa là SHA-256). choPhep(ds) chờ người dùng bấm “Giống nhau”; tien(tệp, phần), xong(tệp) */
export function nhanTep(k, kho, { choPhep, tien, xong }) {
  k.binaryType = 'arraybuffer';
  return new Promise((ok, x) => {
    let ds = null, san = false, nay = null, het = false, chuoi = Promise.resolve(), hen = 0; const canh = setInterval(() => { if (dongRoi(k)) dut(); }, 500);
    const ket = (f, v) => { if (het) return; het = true; clearInterval(canh); clearTimeout(hen); k.removeEventListener('message', nghe); k.removeEventListener('close', dut); f(v); }, dut = () => ket(x, loi('dut')), s = o => k.send(JSON.stringify(o)), hong = m => { try { s({ k: m === 'lon' ? 'lon' : 'tuChoi' }); } catch (e) { /* đã đứt */ } ket(x, loi(m)); }, giu = () => { clearTimeout(hen); hen = setTimeout(() => ket(x, loi('dut')), san ? CHO_MAY : CHO_NGUOI + 5000); };
    const xuLy = async v => {
      if (het) return; giu();
      if (typeof v !== 'string') { if (!nay || nay.co + v.byteLength > nay.dai) return hong('hong'); nay.buf.set(new Uint8Array(v), nay.co); nay.co += v.byteLength; tien(nay, nay.co / nay.dai); return; }
      const m = docJson(v) || {};
      if (m.k === 'dau' && !ds) {
        if (!Array.isArray(m.ds) || !m.ds.length || m.ds.length > SO_TEP || m.ds.some(t => !t || typeof t.ten !== 'string' || !Number.isSafeInteger(t.dai) || t.dai < 1 || !/^[0-9a-f]{64}$/.test(t.bam) || !LOAI[duoi(t.ten)])) return hong('hong'); if (m.ds.reduce((a, t) => a + t.dai, 0) > TOI_DA) return hong('lon');
        const moi = m.ds.map(t => { const c = kho.get(t.bam); return c && c.dai === t.dai ? c : { ten: tenSach(t.ten), loai: LOAI[duoi(t.ten)], dai: t.dai, bam: t.bam, co: 0, buf: null, tep: null }; }); if (!await choPhep(moi)) return hong('tuChoi'); if (het) return;
        kho.clear(); moi.forEach(t => { if (!t.tep && !t.buf) t.buf = new Uint8Array(t.dai); kho.set(t.bam, t); }); ds = moi; san = true; giu(); s({ k: 'san', tu: ds.map(t => t.tep ? t.dai : t.co) });
      } else if (m.k === 'tep' && san && ds[m.i]) { nay = ds[m.i]; if (nay.tep) return; if (!Number.isInteger(m.tu) || m.tu < 0 || m.tu > nay.co) return hong('hong'); nay.co = m.tu; }
      else if (m.k === 'het' && nay && ds[m.i] === nay) {
        if (!nay.tep) { if (nay.co !== nay.dai || await bam(nay.buf) !== nay.bam) { nay.co = 0; return s({ k: 'sai', i: m.i }); } nay.tep = new File([nay.buf], nay.ten, { type: nay.loai }); nay.buf = null; xong(nay); }
        s({ k: 'du', i: m.i }); nay = null; if (ds.every(t => t.tep)) ket(ok, ds.map(t => t.tep));
      } else if (m.k === 'huy') ket(x, loi('huy')); else hong('hong');
    };
    const nghe = e => { chuoi = chuoi.then(() => xuLy(e.data)).catch(() => dongRoi(k) ? dut() : hong('hong')); }; k.addEventListener('message', nghe); k.addEventListener('close', dut); giu();
  });
}
/** Giữ màn hình sáng khi đang nối. Trả hàm thôi giữ */
export function giuSang() { let k = null, song = true; const xin = async () => { try { if (song && !document.hidden && navigator.wakeLock) { k = await navigator.wakeLock.request('screen'); if (!song) k.release(); } } catch (e) { /* máy đang tiết kiệm pin */ } }; xin(); document.addEventListener('visibilitychange', xin); return () => { song = false; document.removeEventListener('visibilitychange', xin); if (k) k.release().catch(() => {}); }; }
