/* Trang đang được đọc chữ: phần đã đọc sáng lên theo từng dòng, theo đúng tiến độ của bộ nhận dạng. */
/** o: khung chứa một ảnh trang. Trả { toi(phần 0..1), moi() khi đổi sang trang khác } */
export function dongSang(o) {
  const im = o.querySelector('img'), m = document.createElement('i'); m.className = 'man-toi'; o.classList.add('sang'); o.append(m); let moc = null, xong = 0;
  /** Khe trống giữa các dòng, tính trên ảnh nhỏ; dùng để mép sáng luôn nằm giữa hai dòng */
  function timKhe() {
    if (moc || !im.complete || !im.naturalWidth) return; const W = 120, H = Math.round(W * im.naturalHeight / im.naturalWidth), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); moc = []; try { x.drawImage(im, 0, 0, W, H); const d = x.getImageData(0, 0, W, H).data, dam = []; for (let y = 0; y < H; y++) { let n = 0; for (let i = 10; i < W - 10; i++) if (d[(y * W + i) * 4 + 1] < 170) n++; dam.push(n > 1); } for (let y = 1; y < H; y++) if (!dam[y] && dam[y - 1]) moc.push(y / H); } catch (e) { /* không đọc được điểm ảnh thì sáng đều theo tiến độ */ }
  }
  const khop = () => { m.style.left = im.offsetLeft + 'px'; m.style.top = im.offsetTop + 'px'; m.style.width = im.offsetWidth + 'px'; m.style.height = im.offsetHeight + 'px'; };
  const toi = v => { timKhe(); khop(); const g = (moc || []).filter(y => y <= v).pop(); xong = v >= 1 ? 1 : moc && moc.length > 3 ? g || 0 : v; m.style.transform = 'scaleY(' + (1 - xong) + ')'; };
  if (im.complete) toi(0); im.addEventListener('load', () => { moc = null; toi(xong); });
  return { toi, moi: () => { moc = null; xong = 0; toi(0); } };
}
