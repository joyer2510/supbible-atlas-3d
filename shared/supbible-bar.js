(() => {
  const file = document.currentScript.src;
  const siteHome = 'https://supbible.onech.org/';
  const font = document.createElement('link');
  font.rel = 'stylesheet';
  font.href = new URL('./pretendard/pretendardvariable-dynamic-subset.css', file);

  const style = document.createElement('style');
  style.textContent = `
    html body { font-family: Pretendard, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
    html body :is(
      nav button.active, nav button[aria-current], nav a[aria-current], nav button[aria-pressed="true"],
      button.active, button[aria-pressed="true"], button[aria-selected="true"], [role="tab"][aria-selected="true"],
      .tabs button.active, .tabs button[aria-pressed="true"], .tabs button[aria-selected="true"],
      .views button.active, .views button[aria-pressed="true"],
      .controls button.active, .controls button[aria-pressed="true"],
      .tools button.active, .tools button[aria-pressed="true"],
      .era button[aria-pressed="true"], .row button.active, .row button[aria-pressed="true"]
    ) {
      background: #146462 !important; border-color: #146462 !important; color: #fffdf7 !important;
      font-weight: 700;
    }
    html body :is(nav button.active, nav button[aria-current], nav a[aria-current], nav button[aria-pressed="true"]) {
      min-height: 44px; border-radius: .4rem;
    }
    html body :is(button.active, button[aria-pressed="true"], button[aria-selected="true"], [role="tab"][aria-selected="true"]) :is(b, em, span) {
      color: inherit !important;
    }
    html body input:is([type="checkbox"], [type="radio"], [type="range"]) {
      accent-color: #146462;
    }
    .atlas-hint-touch { display: none; }
    @media (max-width: 600px), (hover: none) and (pointer: coarse) {
      .atlas-hint-pc { display: none !important; }
      .atlas-hint-touch { display: inline !important; }
    }
    @media (max-width: 600px) {
      html body :is(button:not(.tag):not(.label), nav a, summary, [role="button"]:not(.tag):not(.label), [role="tab"], select) {
        min-height: 44px;
        box-sizing: border-box;
      }
      html body :is(button:not(.tag):not(.label), [role="button"]:not(.tag):not(.label), [role="tab"]) {
        min-width: 44px;
      }
      html body nav a {
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      html body input[type="range"] { min-height: 44px; }
      html body label:has(> input[type="checkbox"]) {
        min-height: 44px;
        display: inline-flex;
        align-items: center;
      }
      html body footer a {
        display: inline-block;
        padding-block: 4px;
      }
    }
    .supbible-bar { box-sizing: border-box; display: flex; align-items: center; gap: .5rem;
      height: 48px; margin: 0; padding: 0 clamp(6px, 1.35vw, 20px); background: #fffdf7;
      border-bottom: 1px solid rgb(80 68 46 / 22%); color: #25231f; white-space: nowrap;
      font: 700 .95rem/1.4 Pretendard, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
    .supbible-bar a { display: inline-flex; align-items: center; gap: .4rem; min-height: 44px;
      color: inherit; text-decoration: none; }
    .supbible-bar a:nth-of-type(2) { color: #146462; }
    .supbible-bar a:focus-visible { outline: 2px solid #146462; outline-offset: -2px; border-radius: .4rem; }
    .supbible-bar img { width: 2rem; height: 2rem; display: block; }
  `;
  style.textContent += '@media(max-width:360px){.supbible-bar{font-size:14px;gap:5px}}';
  document.head.append(font, style);

  const bar = document.createElement('header');
  bar.className = 'supbible-bar';
  const home = document.createElement('a');
  home.href = siteHome;
  home.setAttribute('aria-label', '섭바이블 첫 화면');
  const logo = document.createElement('img');
  logo.src = `${siteHome}brand/supbible-mark.svg`;
  logo.alt = '';
  home.append(logo, '섭바이블');
  const separator = document.createElement('span');
  separator.setAttribute('aria-hidden', 'true');
  separator.textContent = '›';
  const library = document.createElement('a');
  library.href = new URL('../', file);
  library.textContent = '3D 지형 자료실';
  const script = document.createElement('script');
  script.src = new URL('./sup-menu.js', file);
  document.head.append(script);
  // 화면별 방문 기록(섭바이블과 같은 파일, 익명). 실패해도 화면에는 영향이 없다.
  const stats = document.createElement('script');
  stats.src = 'https://supbible.onech.org/js/screen-stats.js';
  stats.defer = true;
  document.head.append(stats);
  const menu = document.createElement('sup-menu');
  menu.style.marginLeft = 'auto';
  bar.append(home, separator, library, menu);
  document.addEventListener('DOMContentLoaded', () => document.body.prepend(bar), { once: true });
})();
