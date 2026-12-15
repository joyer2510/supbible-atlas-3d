(() => {
  'use strict';

  const storageKey = 'supbible-atlas-3d:drag-direction';
  const previewRoot = new URL('./previews/', document.currentScript.src);

  function readDirection() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      return [saved?.[0] === true, saved?.[1] === true];
    } catch {
      return [false, false];
    }
  }

  function attach({ rotate, vertical = true, canRotate = () => true, mount = document.body }) {
    let direction = readDirection();
    const tools = document.createElement('details');
    tools.className = 'atlas-camera';
    tools.classList.toggle('atlas-camera-horizontal', !vertical);
    tools.classList.toggle('atlas-camera-inline', mount !== document.body);
    tools.innerHTML = `
      <summary>↻ <span>회전</span></summary>
      <div class="atlas-camera-panel">
        <div class="atlas-camera-arrows" role="group" aria-label="3D 회전">
          <button type="button" data-x="0" data-y="18" aria-label="위쪽으로 회전" title="위쪽으로 회전">↑</button>
          <button type="button" data-x="-22" data-y="0" aria-label="왼쪽으로 회전" title="왼쪽으로 회전">←</button>
          <button type="button" data-x="0" data-y="-18" aria-label="아래쪽으로 회전" title="아래쪽으로 회전">↓</button>
          <button type="button" data-x="22" data-y="0" aria-label="오른쪽으로 회전" title="오른쪽으로 회전">→</button>
        </div>
        <p class="atlas-camera-fixed" hidden>이 보기에서는 회전할 수 없습니다.</p>
        <fieldset>
          <legend>드래그 방향</legend>
          <label><input type="checkbox"> 좌우 반전</label>
          <label><input type="checkbox"> 상하 반전</label>
        </fieldset>
      </div>`;
    const summary = tools.querySelector('summary');
    const axes = [...tools.querySelectorAll('input')];
    const arrows = [...tools.querySelectorAll('button')];
    const fixedNote = tools.querySelector('.atlas-camera-fixed');

    if (!vertical) {
      axes[1].closest('label').hidden = true;
      for (const button of arrows) {
        if (Number(button.dataset.y)) button.hidden = true;
      }
    }

    const refresh = () => {
      axes.forEach((input, i) => { input.checked = direction[i]; });
      const enabled = canRotate();
      fixedNote.hidden = enabled;
      for (const button of arrows) button.disabled = !enabled;
    };

    axes.forEach((input, i) => {
      input.addEventListener('change', () => {
        direction[i] = input.checked;
        try {
          localStorage.setItem(storageKey, JSON.stringify(direction));
        } catch {
          // The choice still applies within this scene when storage is unavailable.
        }
      });
    });

    for (const button of arrows) {
      button.addEventListener('click', () => {
        if (canRotate()) rotate(Number(button.dataset.x), Number(button.dataset.y));
      });
    }

    tools.addEventListener('toggle', refresh);
    tools.addEventListener('keydown', event => {
      if (event.key === 'Escape' && tools.open) {
        event.stopPropagation();
        tools.open = false;
        summary.focus();
      }
    });
    document.addEventListener('pointerdown', event => {
      if (tools.open && !tools.contains(event.target)) tools.open = false;
    });
    window.addEventListener('storage', event => {
      if (event.key === storageKey || event.key === null) {
        direction = readDirection();
        refresh();
      }
    });

    mount.append(tools);
    refresh();

    return {
      drag(x, y) {
        rotate(direction[0] ? -x : x, direction[1] ? -y : y);
      },
    };
  }

  function bindWheel(surface, zoomBy) {
    let distance = 0;
    let frame = 0;

    surface.addEventListener('wheel', event => {
      const mode = event.deltaMode;
      const { deltaX, deltaY } = event;
      if (!deltaY || Math.abs(deltaX) > Math.abs(deltaY)) return;
      event.preventDefault();

      const pixelsPerUnit = mode === 1 ? 16 : mode === 2 ? surface.clientHeight : 1;
      distance += Math.max(-180, Math.min(180, deltaY * pixelsPerUnit));
      if (frame) return;

      frame = requestAnimationFrame(() => {
        const factor = Math.exp(-Math.max(-240, Math.min(240, distance)) * .0016);
        distance = 0;
        frame = 0;
        if (factor !== 1) zoomBy(factor);
      });
    }, { passive: false });
  }

  function showPreview(stage, links) {
    const name = location.pathname.split('/').at(-1) || 'index.html';
    const figure = document.createElement('figure');
    figure.className = 'atlas-static-preview';
    const image = document.createElement('img');
    image.alt = document.title + ' 첫 장면';
    const caption = document.createElement('figcaption');
    caption.textContent = '3D 첫 장면 · 정적 미리보기';
    const full = document.createElement('a');
    full.textContent = '크게 보기';
    full.href = new URL(name.replace(/\.html$/, '') + '.webp', previewRoot).href;
    full.target = '_blank';
    full.rel = 'noopener';
    caption.append(full);
    figure.append(image, caption);

    image.addEventListener('load', () => {
      stage.before(figure);
      if (links) {
        links.classList.add('atlas-static-links');
        figure.after(links);
      }
      stage.classList.add('atlas-hidden-webgl');
    }, { once: true });
    image.src = full.href;
  }

  window.AtlasCamera = Object.freeze({ attach, bindWheel, showPreview });
})();
