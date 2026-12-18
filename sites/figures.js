// Screen-aligned billboards. Project each ground contact with the terrain camera,
// including its height factor, before laying out the geographic labels.
window.atlasFigures = function(host, project, refresh, cast) {
  const inputs = Array.from(document.querySelectorAll('[data-cast]'));
  const note = document.createElement('span');
  note.className = 'castNote';
  note.textContent = '추정 위치 · 인물 크기 과장';
  host.append(note);
  const sprites = cast.map(([group, file, title, anchor, height, facing]) => {
    const el = document.createElement('div');
    el.className = 'billboard';
    const img = new Image();
    img.alt = title + ' (추정 위치)';
    img.onload = () => { if(inputs[group].checked) refresh() };
    img.src = './media/figures/' + file + '.webp';
    el.append(img);
    host.append(el);
    const reverse = facing ? new Image() : null;
    if (reverse) reverse.src = './media/figures/'+file+'-reverse.webp';
    return {group, el, img, anchor, height, facing, reverse, original:img.src};
  });
  for (const input of inputs) input.addEventListener('change', refresh);
  let opened = false;
  return {
    open(params) {
      const fig = params.get('fig') ?? new URLSearchParams(location.search).get('fig');
      if (!opened || fig !== null) inputs.forEach(i => i.checked = fig === '1');
      opened = true;
    },
    layout(busy, W, H, view) {
      note.hidden = !inputs.some(i => i.checked);
      document.querySelector(".figureKey").hidden = note.hidden;
      if (!note.hidden) {
        const x = note.offsetLeft - note.offsetWidth/2;
        busy.push([x, 6, x+note.offsetWidth, note.offsetHeight+8]);
      }
      const contacts = sprites.map(s => project(s.anchor));
      for (const [i, s] of sprites.entries()) {
        let [x,y,z] = contacts[i];
        s.el.hidden = !inputs[s.group].checked || !s.img.naturalWidth ||
          Math.abs(z) >= 1 || x<0 || x>W || y<0 || y>H;
        if (s.el.hidden) continue;
        const h = Math.min(y-3, s.height(view, W<540));
        const w = h*s.img.naturalWidth/s.img.naturalHeight;
        if (h<6) {s.el.hidden=true; continue}

        // A facing pair may swap sides when the camera turns.
        if (s.facing) {
          const [partner, direction] = s.facing;
          const separation = x-contacts[partner][0];
          const next = separation*direction>0 ? s.reverse.src : s.original;
          // At wide angles use the inside foot as the ground contact.
          if (Math.abs(separation)<1.15*w) x+=Math.sign(separation)*w*.24;
          if (s.img.src !== next) s.img.src=next;
        }
        s.el.style.cssText = 'left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px';
        busy.push([x-w/2,y-h,x+w/2,y+2]);
      }
    },
    replace(index,file,title) {
      const {img} = sprites[index];
      img.alt = title+' (추정 위치)';
      img.src = './media/figures/'+file+'.webp';
    }
  };
};
