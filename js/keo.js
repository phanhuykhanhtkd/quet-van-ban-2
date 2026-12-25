/* Giữ rồi kéo để đổi thứ tự các ô trong một lưới hoặc danh sách. Dùng chung cho Sắp xếp trang và Sửa PDF.
 * luoi: phần tử chứa; o: bộ chọn của ô, mỗi ô có data-id; cuon: phần cuộn được; duoc: có cho kéo lúc này không; xong: nhận thứ tự mã mới (null khi bị hủy) */
export function keoThuTu(luoi, { o, cuon, duoc, xong }) {
  let hen = 0, chan = false, dang = null;
  luoi.addEventListener('pointerdown', e => {
    const a = e.target.closest(o); chan = false; if (!a || !e.isPrimary || e.button || e.target.closest('[data-v]') || !duoc()) return; const X = e.clientX, Y = e.clientY; clearTimeout(hen);
    const bo = () => { clearTimeout(hen); removeEventListener('pointermove', xa); removeEventListener('pointerup', bo); removeEventListener('pointercancel', bo); }, xa = v => { if (Math.hypot(v.clientX - X, v.clientY - Y) > 9) { bo(); if (v.pointerType === 'mouse') bat(a, v, e); } };
    addEventListener('pointermove', xa); addEventListener('pointerup', bo); addEventListener('pointercancel', bo); hen = setTimeout(() => { bo(); bat(a, e, e); }, 320);
  });
  function bat(a, e, e0) {
    const r = a.getBoundingClientRect(), bong = a.cloneNode(true); dang = a.dataset.id; chan = true; let x = e.clientX, y = e.clientY;
    bong.classList.add('bong'); Object.assign(bong.style, { width: r.width + 'px', left: r.left + 'px', top: r.top + 'px' }); document.body.append(bong); a.classList.add('dang-keo');
    const dat = () => {
      bong.style.transform = 'translate(' + (x - e0.clientX) + 'px,' + (y - e0.clientY) + 'px) scale(1.06)'; const k = document.elementsFromPoint(x, y).map(z => z.closest && z.closest(o)).find(z => z && z !== a && luoi.contains(z));
      if (k) { const b = k.getBoundingClientRect(), sauK = a.compareDocumentPosition(k) & 4; if (sauK ? x > b.left + b.width * .3 || y > b.top + b.height * .7 : x < b.left + b.width * .7 || y < b.top + b.height * .3) sauK ? k.after(a) : k.before(a); }
    };
    const tu = setInterval(() => { const b = cuon.getBoundingClientRect(), d = y < b.top + 60 ? -9 : y > b.bottom - 60 ? 9 : 0; if (d) { cuon.scrollTop += d; dat(); } }, 16);
    const di = v => { x = v.clientX; y = v.clientY; dat(); }, chanCuon = v => v.preventDefault();
    const het = v => {
      clearInterval(tu); removeEventListener('pointermove', di); removeEventListener('pointerup', het); removeEventListener('pointercancel', het); document.removeEventListener('touchmove', chanCuon); bong.remove(); a.classList.remove('dang-keo');
      const tt = [...luoi.querySelectorAll(o)].map(z => z.dataset.id); dang = null; xong(v.type === 'pointercancel' ? null : tt);
    };
    addEventListener('pointermove', di); addEventListener('pointerup', het); addEventListener('pointercancel', het); document.addEventListener('touchmove', chanCuon, { passive: false }); dat();
  }
  luoi.addEventListener('contextmenu', e => e.preventDefault());
  return { get dang() { return dang; }, /** Lần bấm vừa rồi có phải là cuối một lượt kéo */ vuaKeo() { const c = chan; chan = false; return c; }, thoi: () => clearTimeout(hen) };
}
