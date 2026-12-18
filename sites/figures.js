// Screen-aligned billboards. Project each ground contact with the terrain camera,
// including its height factor, before laying out the geographic labels.
window.atlasFigures = function(host, project, refresh, camera, land, cast) {
  const inputs = Array.from(document.querySelectorAll('[data-cast]'));
  const note = document.createElement('span');
  note.className = 'castNote';
  const key = document.querySelector('.figureKey');
  const toggle = document.querySelector('#actualSize');
  const chariot = cast[0][1].startsWith('chariot-');
  const factor = Math.round(cast[0][4]/cast[0][5]);
  const detail = cast.some(row => row[1] === 'goliath') ? ' · 골리앗 약 2.9 m(전통 본문 기준)' : '';
  let actual = false;
  function describe() {
    toggle.setAttribute('aria-pressed', String(actual));
    note.textContent = '추정 위치 · ' + (actual ? '실제 크기' :
      (chariot ? '철병거 길이' : '인물 크기') + ' 약 ' + factor + '배 과장');
    key.textContent = note.textContent + (actual ? detail : '') + ' · 점은 위치 표시';
  }
  describe();
  toggle.addEventListener('click', () => {
    actual = !actual;
    if (!inputs.some(i => i.checked)) inputs.forEach(i => i.checked = true);
    describe();
    refresh();
  });
  host.append(note);
  const sprites = cast.map(([group, file, title, anchor, normal, real, facing]) => {
    // Snap once to the rendered triangle, including fractional DEM coordinates.
    const origin = anchor.clone();
    origin.y += 100;
    const ray = new THREE.Raycaster(origin, new THREE.Vector3(0,-1,0));
    const hit = ray.intersectObject(land, false)[0];
    if (hit) anchor.y = hit.point.y;
    const el = document.createElement('div');
    el.className = 'billboard';
    el.dataset.side = /^(philistine-|goliath|saul-|chariot-)/.test(file) ? 'opponent' : 'israel';
    const img = new Image();
    img.alt = title + ' (추정 위치)';
    img.onload = () => { if(inputs[group].checked) refresh() };
    img.src = './media/figures/' + file + '.webp';
    el.append(img);
    host.append(el);
    const reverse = facing ? new Image() : null;
    if (reverse) reverse.src = './media/figures/'+file+'-reverse.webp';
    return {group, el, img, anchor, normal, real, facing, reverse, original:img.src};
  });
  for (const input of inputs) input.addEventListener('change', refresh);
  let opened = false;
  return {
    open(params) {
      const fig = params.get('fig') ?? new URLSearchParams(location.search).get('fig');
      if (!opened || fig !== null) inputs.forEach(i => i.checked = fig === '1');
      opened = true;
    },
    layout(busy, W, H) {
      note.hidden = !inputs.some(i => i.checked);
      key.hidden = note.hidden;
      if (!note.hidden) {
        const x = note.offsetLeft - note.offsetWidth/2;
        busy.push([x, 6, x+note.offsetWidth, note.offsetHeight+8]);
      }
      if (note.hidden) {
        sprites.forEach(s => s.el.hidden = true);
        return;
      }
      const contacts = sprites.map(s => project(s.anchor));
      for (const [i, s] of sprites.entries()) {
        let [x,y,z] = contacts[i];
        s.el.hidden = !inputs[s.group].checked || !s.img.naturalWidth ||
          Math.abs(z) >= 1 || x<0 || x>W || y<0 || y>H;
        if (s.el.hidden) continue;
        // A screen-aligned plane spans H*focal/(2*depth) pixels per metre.
        const depth = -s.anchor.clone().applyMatrix4(land.matrixWorld)
          .applyMatrix4(camera.matrixWorldInverse).z;
        if (depth <= 0) { s.el.hidden = true; continue; }
        const px = (actual ? s.real : s.normal)*H*camera.projectionMatrix.elements[5]/(2*depth);
        const aspect = s.img.naturalWidth/s.img.naturalHeight;
        const h = chariot ? px/aspect : px;
        const w = h*aspect;

        // A facing pair may swap sides when the camera turns.
        if (s.facing) {
          const [partner, direction] = s.facing;
          const separation = x-contacts[partner][0];
          const next = separation*direction>0 ? s.reverse.src : s.original;
          if (s.img.src !== next) s.img.src=next;
        }
        s.el.style.cssText = 'left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px';
        // Only the locator stays constant in CSS pixels, in both scale modes.
        const dot = h < 24;
        s.el.classList.toggle('located', dot);
        // At overview scale, preserve both colours where the pair overlaps.
        if (s.facing) {
          const j = s.facing[0];
          const [u,v] = contacts[j];
          if (dot && i > j && !sprites[j].el.hidden &&
              sprites[j].el.classList.contains('located') && Math.hypot(x-u,y-v)<8) {
            s.el.style.setProperty('--split', Math.atan2(y-v,x-u)+'rad');
          }
        }
        const half = Math.max(w/2, dot ? 5 : 0);
        busy.push([x-half, y-Math.max(h, dot ? 5 : 0), x+half, y+(dot ? 5 : 2)]);
      }
    },
    replace(index,file,title) {
      const {img} = sprites[index];
      img.alt = title+' (추정 위치)';
      img.src = './media/figures/'+file+'.webp';
    }
  };
};
