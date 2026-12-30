// 인물 단추를 누르면 그 자리로 다가가고, 멀리서는 인물을 알아볼 크기의 표지로 그린다.
// figures.js 다음에 부른다. 공통 figures.js 는 그대로 두고 엘라와 믹마스에서만 쓴다.
window.atlasFocus = (() => {
  'use strict';
  const base = window.atlasFigures, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pressed = () => document.querySelector('#actualSize').getAttribute('aria-pressed') === 'true';
  window.atlasFigures = function(host, project, refresh, camera, land, cast) {
    const figures = base(host, project, refresh, camera, land, cast);
    const els = [...host.querySelectorAll('.billboard')], note = host.querySelector('.castNote');
    const key = document.querySelector('.figureKey');
    return {...figures, layout(busy, W, H) {
      figures.layout(busy, W, H);
      if (note.hidden || pressed()) return;
      const least = (W < 600 ? 84 : 122) * (document.querySelectorAll('[data-cast]:checked').length > 1 ? .74 : 1);
      const small = [];
      els.forEach((el, i) => {
        if (el.hidden) return;
        const h = parseFloat(el.style.height), w = parseFloat(el.style.width);
        if (h >= least) return;
        const group = /army|soldiers/.test(cast[i][1]);
        const k = least * (group ? .92 : cast[i][1] === 'goliath' ? 1.25 : .86) / h;
        el.classList.remove('located');
        small.push({el, i, x: parseFloat(el.style.left), y: parseFloat(el.style.top), w: w * k, h: h * k});
      });
      // 겹치는 두 사람은 발 자리를 벌려 마주 보게 한다.
      for (const s of small) {
        const facing = cast[s.i][6], mate = facing && small.find(o => o.i === facing[0]);
        if (mate && !s.done) {
          const need = (s.w + mate.w) / 2 + 10, gap = Math.abs(s.x - mate.x);
          if (gap < need) {
            const left = s.x <= mate.x ? s : mate, right = left === s ? mate : s, move = (need - gap) / 2;
            left.x -= move; right.x += move;
          }
          s.done = mate.done = true;
        }
      }
      for (const s of small) {
        s.el.style.left = s.x + 'px'; s.el.style.top = s.y + 'px'; s.el.style.width = s.w + 'px'; s.el.style.height = s.h + 'px';
        busy.push([s.x - s.w / 2, s.y - s.h, s.x + s.w / 2, s.y + 2]);
      }
      note.textContent = '추정 위치 · 크게 그린 표지(실제 크기 아님)';
      if (key) key.textContent = note.textContent;
    }};
  };
  // get, set 은 [돈 각, 올려 본 각, 거리, 시야각, x, y, z].
  let frame = 0;
  function fly(get, set, to) {
    cancelAnimationFrame(frame);
    const from = get(), start = performance.now(), time = still ? 0 : 1300;
    to = to.slice();
    to[0] = from[0] + Math.atan2(Math.sin(to[0] - from[0]), Math.cos(to[0] - from[0]));
    const tick = now => {
      const k = time ? Math.min(1, Math.max(0, (now - start) / time)) : 1, e = k * k * (3 - 2 * k);
      set(from.map((v, i) => i === 2 ? v * Math.pow(to[2] / v, e) : v + (to[i] - v) * e));
      if (k < 1) frame = requestAnimationFrame(tick);
    };
    tick(start);
  }
  for (const type of ['pointerdown', 'wheel', 'keydown']) addEventListener(type, () => cancelAnimationFrame(frame), {capture: true, passive: true});
  return {fly};
})();
