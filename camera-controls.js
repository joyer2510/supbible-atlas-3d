(() => {
  'use strict';

  const storageKey = 'supbible-atlas-3d:drag-direction';
  const libraryRoot = new URL('./', document.currentScript.src);
  const previewRoot = new URL('./previews/', libraryRoot);
  const sitePath = new URL('sites/', libraryRoot).pathname;
  const isSite = location.pathname.startsWith(sitePath);
  const siteName = location.pathname.slice(sitePath.length).replace(/\.html$/, '');

  if (isSite) {
    const insertBackLink = () => {
      const link = document.createElement('a');
      link.className = 'atlas-library-back';
      link.textContent = '← 3D 자료실';
      link.href = libraryRoot.href;
      // The library also opens these pages inside its detail iframe.
      link.target = '_top';
      document.body.prepend(link);
    };
    if (document.body) insertBackLink();
    else document.addEventListener('DOMContentLoaded', insertBackLink, { once: true });
  }

  // These orbit cameras decrease azimuth when their rotate callback receives +x.
  // Capernaum's terrain and house renderers project their depth axes oppositely.
  const nearSidePositive = new Set(['banias', 'hazor', 'lachish', 'jerusalem-second-temple']);
  function nearSideSign(surface) {
    return nearSidePositive.has(siteName) || surface.dataset.stage === 'terrain' ? 1 : -1;
  }

  // Convert a twist in radians to the horizontal units of each legacy viewer.
  function radiansPerPixel() {
    if (siteName === 'magdala') return .012;
    if (siteName === 'hazor' || siteName === 'lachish') return .008;
    return .009;
  }

  function readDirection() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      return [saved?.[0] === true, saved?.[1] === true];
    } catch {
      return [false, false];
    }
  }

  const wheelZoom = new WeakMap();

  function projectionScale(surface) {
    // The DEM shader's first scale component is proportional to pixels/metre.
    if (surface.id === 'terrain') {
      const gl = surface.getContext('webgl2');
      const program = gl?.getParameter(gl.CURRENT_PROGRAM);
      const scale = program && gl.getUniformLocation(program, 'scale');
      if (scale) return () => gl.getUniform(program, scale)?.[0];
    }
    // Hazor and Lachish use a different frame when leaving their overhead preset.
    const stage = surface.parentElement;
    const bar = stage.querySelector('#bar'), distance = stage.querySelector('#scaletext');
    if (bar && distance) return () => parseFloat(bar.style.width) / parseFloat(distance.textContent);
    return null;
  }

  // Several viewers refit their bounding box as it turns. A change in scale
  // can move an off-centre landmark farther than the rotation itself.
  function lockOrbitScale(surface) {
    const zoomBy = wheelZoom.get(surface);
    if (!isSite || !surface || !zoomBy) return null;
    const read = projectionScale(surface);
    if (!read) return null;
    const stage = surface.parentElement;
    let startScale = 0, frame = 0, previous = 0;
    function release() {
      cancelAnimationFrame(frame);
      frame = startScale = previous = 0;
      stage.style.removeProperty('--atlas-fit-correction');
    }
    function settle() {
      const current = read();
      const ratio = startScale / current;
      if (!Number.isFinite(ratio) || Math.abs(1 - ratio) < .0001 || current === previous) {
        release();
        return;
      }
      previous = current;
      // Present the corrected geometry in this paint while the viewer queues
      // its next WebGL draw. Labels and survey lines use the same map origin.
      stage.style.setProperty('--atlas-fit-correction', String(ratio));
      zoomBy(ratio);
      frame = requestAnimationFrame(settle);
    }
    for (const type of ['wheel', 'keydown', 'pointerdown', 'pointercancel']) {
      surface.addEventListener(type, release, { capture: true, passive: true });
    }
    return {
      before() { if (!startScale) startScale = read(); },
      after() { if (!frame && startScale) frame = requestAnimationFrame(settle); },
      release,
    };
  }

  function attach({
    rotate, vertical = true, canRotate = () => true, mount = document.body,
    surface = document.querySelector('canvas, svg#scene'), grabSign, directManipulation = false,
  }) {
    const fit = lockOrbitScale(surface);
    let horizontalSign = 1;
    const touches = new Map();
    if (surface && (isSite || directManipulation === true)) {
      const signs = new Map();
      const threshold = 2 * Math.PI / 180;
      let baseline = null, twistFrame = 0;

      function angle() {
        const [a, b] = touches.values();
        const dx = b.clientX - a.clientX, dy = b.clientY - a.clientY;
        return Math.hypot(dx, dy) > 8 ? Math.atan2(dy, dx) : null;
      }

      function twist() {
        twistFrame = 0;
        const current = angle();
        if (baseline !== null && current !== null && canRotate()) {
          const change = current - baseline;
          const delta = Math.atan2(Math.sin(change), Math.cos(change));
          if (Math.abs(delta) < threshold) return;
          // Clockwise moves the near edge to the left. Pinch owns the zoom.
          const { sign } = touches.values().next().value;
          rotate(-sign * delta / radiansPerPixel(), 0);
        }
        baseline = current;
      }

      // bindNavigation and the legacy page handlers both call drag during pointermove.
      // Capture first so the moving finger keeps its own starting side after a pinch.
      surface.addEventListener('pointerdown', event => {
        if (event.button !== 0) return;
        const rect = surface.getBoundingClientRect();
        const side = event.clientY < rect.top + rect.height / 2 ? -1 : 1;
        const nearSign = typeof grabSign === 'function' ? grabSign(event, rect) : grabSign;
        const sign = nearSign ?? nearSideSign(surface);
        signs.set(event.pointerId, side * sign);
        if (event.pointerType !== 'touch') return;
        touches.set(event.pointerId, { clientX: event.clientX, clientY: event.clientY, sign });
        cancelAnimationFrame(twistFrame);
        twistFrame = 0;
        baseline = touches.size === 2 ? angle() : null;
      }, { capture: true });
      surface.addEventListener('pointermove', event => {
        horizontalSign = signs.get(event.pointerId) ?? 1;
        const touch = touches.get(event.pointerId);
        if (!touch) return;
        touch.clientX = event.clientX;
        touch.clientY = event.clientY;
        // Sample both updates together so a parallel pan doesn't briefly twist.
        if (touches.size === 2 && !twistFrame) twistFrame = requestAnimationFrame(twist);
      }, { capture: true });
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        surface.addEventListener(type, event => {
          if (type === 'lostpointercapture' && event.target !== surface) return;
          signs.delete(event.pointerId);
          if (!touches.has(event.pointerId)) return;
          cancelAnimationFrame(twistFrame);
          if (twistFrame && type === 'pointerup') twist();
          twistFrame = 0;
          touches.delete(event.pointerId);
          baseline = touches.size === 2 ? angle() : null;
        }, { capture: true });
      }
    }

    let direction = readDirection();
    const tools = document.createElement('details');
    tools.className = 'atlas-camera';
    tools.classList.toggle('atlas-camera-horizontal', !vertical);
    tools.classList.toggle('atlas-camera-inline', mount !== document.body);
    tools.innerHTML = `
      <summary aria-label="회전"><span aria-hidden="true">↻</span> <span class="atlas-camera-label">회전</span></summary>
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

    const mapSection = surface?.closest('main > *');
    if (isSite && mount === document.body && mapSection) {
      // Reserve space above the map on phones, even when its controls are open.
      const phone = matchMedia('(max-width: 600px)');
      const placeTools = () => {
        if (phone.matches) mapSection.before(tools);
        else mount.append(tools);
      };
      phone.addEventListener('change', placeTools);
      placeTools();
    } else {
      mount.append(tools);
    }
    refresh();

    return {
      drag(x, y) {
        // Some older canvases forward each touch as a one-finger drag.
        if (touches.size > 1) return;
        const horizontal = Math.abs(x) > Math.abs(y);
        if (horizontal) fit?.before();
        else fit?.release();
        rotate(horizontalSign * (direction[0] ? -x : x), direction[1] ? -y : y);
        if (horizontal) fit?.after();
      },
    };
  }

  function bindWheel(surface, zoomBy, enabled = () => true) {
    wheelZoom.set(surface, zoomBy);
    let distance = 0;
    let frame = 0;

    surface.addEventListener('wheel', event => {
      const mode = event.deltaMode;
      const { deltaX, deltaY } = event;
      if (!enabled() || !deltaY || Math.abs(deltaX) > Math.abs(deltaY)) return;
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

  function bindNavigation(surface, {
    drag, rotate, pan, zoomBy, enabled = () => true, canRotate = enabled,
    moveMode = () => false,
  }) {
    const pointers = new Map();
    const arrows = {
      ArrowLeft: [-22, 0], ArrowRight: [22, 0],
      ArrowUp: [0, 18], ArrowDown: [0, -18],
    };

    surface.addEventListener('pointerdown', event => {
      if (!enabled() || event.button !== 0 || pointers.size >= 2) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (!event.target.closest('[data-pin]')) surface.setPointerCapture(event.pointerId);
    });

    surface.addEventListener('pointermove', event => {
      const previous = pointers.get(event.pointerId);
      if (!enabled() || !previous) return;
      const { clientX: x, clientY: y } = event;
      const dx = x - previous.x, dy = y - previous.y;
      if (!surface.hasPointerCapture(event.pointerId)) {
        // Leave stationary taps on SVG markers available for selecting the site.
        if (Math.hypot(dx, dy) < 4) return;
        surface.setPointerCapture(event.pointerId);
      }
      const other = [...pointers].find(([id]) => id !== event.pointerId)?.[1];
      pointers.set(event.pointerId, { x, y });
      if (other) {
        const before = Math.hypot(previous.x - other.x, previous.y - other.y);
        const after = Math.hypot(x - other.x, y - other.y);
        if (before > 8 && after > 8) zoomBy(after / before);
        pan(dx / 2, dy / 2);
      } else if (event.shiftKey || moveMode() || !canRotate()) {
        pan(dx, dy);
      } else {
        drag(dx, dy);
      }
    });

    for (const type of ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture']) {
      surface.addEventListener(type, event => {
        if (type === 'lostpointercapture' && event.target !== surface) return;
        if (type === 'pointerleave' && surface.hasPointerCapture(event.pointerId)) return;
        pointers.delete(event.pointerId);
      });
    }

    surface.addEventListener('keydown', event => {
      if (!enabled() || event.ctrlKey || event.metaKey || event.altKey) return;
      const step = arrows[event.key];
      if (step) {
        event.preventDefault();
        if (event.shiftKey || moveMode() || !canRotate()) pan(step[0], -step[1]);
        else rotate(...step);
      } else if (event.key === '+' || event.key === '=' || event.key === '-') {
        event.preventDefault();
        zoomBy(event.key === '-' ? 1 / 1.2 : 1.2);
      }
    });

    bindWheel(surface, factor => { if (enabled()) zoomBy(factor); }, enabled);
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

  window.AtlasCamera = Object.freeze({ attach, bindNavigation, bindWheel, showPreview });
})();
