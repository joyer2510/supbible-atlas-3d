// Shared navigation. Each app serves its own copy so account pages never
// execute code from another origin. Static views use only the display flags from the membership service.
;(() => {
  if (customElements.get('sup-menu')) return
  const home = 'https://supbible.onech.org'
  const pass = 'https://pass.onech.org'
  // Refresh on opening. Keep the ordinary replay link usable if the catalog is offline.
  async function loadCourses(panel, base, en) {
    const list = panel.querySelector('[data-courses]')
    try {
      const response = await fetch(base + '/lecture-catalog.json', {
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      })
      if (!response.ok) return
      const data = await response.json()
      if (data.version !== 1 || !Array.isArray(data.courses)) return
      const fragment = document.createDocumentFragment()
      for (const { key, name, lessons } of data.courses) {
        if (
          !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(key) ||
          typeof name !== 'string' ||
          !lessons?.length
        )
          return
        const row = document.createElement('div')
        row.className = 'course'
        const link = document.createElement('a')
        link.href = base + '/live?tab=replay&series=' + key
        link.textContent = en && key === 'israel' ? 'Israel seminar' : name
        if (link.href === location.href)
          link.setAttribute('aria-current', 'page')
        const toggle = document.createElement('button')
        toggle.type = 'button'
        toggle.setAttribute(
          'aria-label',
          link.textContent + (en ? ' lessons' : ' 회차 목록'),
        )
        toggle.setAttribute('aria-expanded', 'false')
        const items = document.createElement('div')
        items.className = 'lessons'
        items.hidden = true
        for (const { number, title } of lessons) {
          if (
            !Number.isInteger(number) ||
            number < 1 ||
            typeof title !== 'string'
          )
            return
          const lesson = document.createElement('a')
          lesson.href =
            base +
            '/live?tab=replay&lecture=' +
            key +
            '-' +
            String(number).padStart(2, '0') +
            '-supbible'
          lesson.textContent =
            (en ? 'Lesson ' + number : number + '강') + ' · ' + title
          if (lesson.href === location.href)
            lesson.setAttribute('aria-current', 'page')
          items.append(lesson)
        }
        toggle.onclick = () => {
          items.hidden = !items.hidden
          toggle.setAttribute('aria-expanded', String(!items.hidden))
        }
        row.append(link, toggle)
        fragment.append(row, items)
      }
      if (list.isConnected) list.replaceChildren(fragment)
    } catch {
      /* All lectures remains available. */
    }
  }
  // A press can trigger an immediate dialog or navigation. Start feedback
  // on contact, without deferring the original click or changing link behavior.
  document.addEventListener(
    'pointerdown',
    (event) => {
      if (event.button || matchMedia('(prefers-reduced-motion:reduce)').matches)
        return
      const item = event
        .composedPath()
        .find(
          (node) => node instanceof Element && node.matches('[data-locked]'),
        )
      if (!item || !item.closest('sup-menu, [data-variant], .primary')) return
      const mark = item.querySelector('.lock') || item
      mark.animate(
        [
          { translate: '0' },
          { translate: '-4px 0' },
          { translate: '3px 0' },
          { translate: '0' },
        ],
        { duration: 220, easing: 'ease-out' },
      )
    },
    { capture: true, passive: true },
  )
  const icon =
    '<span class="bars" aria-hidden="true"><i></i><i></i><i></i></span>'
  const tabernacle = 'https://tab3d.onech.org/'
  // The workspace buttons are slotted by React. Share this set of line icons
  // with them through inherited CSS variables, without external SVG requests.
  const drawings = {
    lectures: 'M3 5h18v14H3z M10 9l5 3-5 3z',
    map: 'M2 5l6-2 8 3 6-2v15l-6 2-8-3-6 2z M8 3v15 M16 6v15',
    theology: 'M12 6q-5-3-10-2v15q5-1 10 2 5-3 10-2V4q-5-1-10 2v15 M5 9l4 1 M15 10l4-1',
    temple: 'M2 11l10-7 10 7 M4 10v10h16V10 M8 20l4-11 4 11 M2 20h20',
    vessels: 'M4 5v4q0 4 8 4 8 0 8-4V5 M8 4v4q0 2 4 2t4-2V4 M12 3v17 M7 21h10',
    zoo: 'M7 14q5-9 10 0c5 6 0 8-3 6q-2-1-4 0c-4 2-8-1-3-6Z M5 9c2 4-1 5-3 2s1-5 3-2 M19 9c-2 4 1 5 3 2s-1-5-3-2 M7 6c1 4 5 3 3-1S6 2 7 6 M17 6c-1 4-5 3-3-1s4-3 3 1',
    garden: 'M5 18C-1 4 15 7 21 3c0 12-4 20-16 15ZM3 21l12-11 M9 15v-4',
    timeline: 'M2 12h20 M6 12V5h4 M12 12v7h4 M18 12V7h3 M4 19h3',
    genealogy: 'M9 3h6v5H9z M12 8v4 M5 16v-4h14v4 M2 16h6v5H2z M16 16h6v5h-6z',
    pilgrimage: 'M12 21S4 14 4 9a8 8 0 0 1 16 0c0 5-8 12-8 12Z M9 9a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
    study: 'M19 13v7H4V5h8 M10 15l1-4 9-9 3 3-9 9z M18 4l3 3',
    note: 'M5 3h14v18H5z M3 7h4 M3 12h4 M3 17h4 M10 8h5 M10 12h4',
    profile: 'M8 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0 M4 21a8 7 0 0 1 16 0',
    lessons: 'M6 3h12 M3 7h18v14H3z M10 11l5 3-5 3z',
    wallet: 'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4Z M15 5v2m0 4v2m0 4v2',
    invite: 'M5 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0 M2 20a7 6 0 0 1 14 0 M19 8v6 M16 11h6',
    lock: 'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 15v2',
  }
  const iconVars = Object.entries(drawings).map(([name, path]) => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"><path d="' + path + '"/></svg>'
    return '--sb-' + name + ':url("data:image/svg+xml,' + encodeURIComponent(svg) + '");'
  }).join('')
  function content(host, en) {
    const local = host.hasAttribute('local')
    const text = (ko, english) => (en ? english : ko)
    const link = (ko, english, path, key, utility, hidden = false, symbol = key) => {
      const passRequired = ['zoo', 'garden', 'study', 'genealogy'].includes(key)
      const known = host.hasAttribute('interactive') || host.hasAttribute('resolved')
      const status = (key && host.getAttribute(key)) || (passRequired && known ? 'locked' : null)
      const locked = status === 'locked' || status === 'wallet'
      if (status === 'wallet') path = pass + '/wallet?target=' + key
      const href = path.startsWith('/') && !local ? home + path : path
      const target = new URL(href, location.origin)
      const current = target.href === location.href ||
        (location.origin === home && key && location.pathname.split('/')[1] === key) ||
        (target.hostname === 'theology.onech.org' && location.origin === target.origin) ||
        (location.hostname === 'joyer2510.github.io' && target.origin === location.origin && location.pathname.startsWith(target.pathname))
      return (
        '<a href="' +
        href +
        '"' +
        (symbol ? ' style="--menu-icon:var(--sb-' + symbol + ')"' : '') +
        (current ? ' aria-current="page"' : '') +
        (locked ? ' data-locked' : '') +
        (hidden ? ' hidden' : '') +
        (utility ? ' class="utility" aria-label="' + text(ko, english) + '" title="' + text(ko, english) + '"' : '') +
        '>' +
        (utility ?? text(ko, english)) +
        (locked ? ' <span class="lock" role="img" aria-label="' + text('잠김', 'Locked') + '">🔒</span>' : '') +
        '</a>'
      )
    }
    const views = host.hasAttribute('workspace')
      ? '<slot name="views"></slot>'
      : link('연대표', 'Timeline', '/timeline', null, null, false, 'timeline') +
        link('계보·관계도', 'Genealogy', '/genealogy', 'genealogy') +
        link('성지답사 코스', 'Field courses', '/pilgrimage', 'pilgrimage') +
        link('자율학습', 'Self-study', '/study', 'study')
    const tools = host.hasAttribute('interactive')
      ? '<slot name="tools"></slot>'
      : link('영어로 전환', 'Switch to Korean', '/map?lang=' + (en ? 'ko' : 'en'), null, en ? '한' : 'EN') +
        link('오류 신고', 'Report error', '/map?panel=feedback', null, '<span class="report-mark" aria-hidden="true">!</span>')
    return (
      '<div class="heading"><a href="' +
      (local ? '/' : home + '/') +
      '"><img width="30" height="30" alt="" src="' +
      (local ? '' : home) +
      '/brand/supbible-mark.svg" referrerpolicy="no-referrer">' +
      text('섭바이블', 'Sup Bible') +
      '</a><div class="header-tools">' +
      tools +
      '<button class="close" type="button" autofocus aria-label="' +
      text('메뉴 닫기', 'Close menu') +
      '">' +
      icon +
      '</button></div></div>' +
      '<nav>' +
      '<button type="button" class="lectures" aria-expanded="false" aria-controls="lecture-links">' +
      text('강의', 'Lectures') +
      '</button><div class="lecture-links" id="lecture-links" hidden>' +
      link('전체 강의', 'All lectures', '/live?tab=replay') +
      '<div data-courses>' +
      link('이스라엘 세미나', 'Israel seminar', '/live?tab=replay&series=israel') +
      '</div></div>' +
      '<div class="primary"><h2>' + text('지도와 전시', 'Maps & exhibits') + '</h2>' +
      link('성서지도', 'Bible map', '/map', null, null, false, 'map') +
      link('신학지도', 'Theology', 'https://theology.onech.org/', null, null, false, 'theology') +
      link('성서 동물원', 'Bible animals', '/home?view=zoo', 'zoo') +
      link('성서 식물원', 'Bible plants', '/home?view=garden', 'garden') +
      '<h2>' + text('가상공간', 'Virtual spaces') + '</h2>' +
      link('성막관', 'Tabernacle', tabernacle, 'temple') +
      link(
        '성막기구',
        'Sacred vessels',
        tabernacle + '?view=vessels',
        'vessels',
      ) +
      '<h2>' + text('학습 도구', 'Study tools') + '</h2>' +
      views +
      (host.hasAttribute('workspace')
        ? '<slot name="note"></slot>'
        : link('노트', 'Notes', '/map?panel=notes', null, null, !host.hasAttribute('admin'), 'note')) +
      '<slot name="workspace-tools"></slot></div>' +
      '<section class="account"><h2>' +
      text('내 정보', 'Account') +
      '</h2><div class="account-links">' +
      link('마이페이지', 'My page', pass + '/mypage', null, null, false, 'profile') +
      link('내 강의', 'My lectures', pass + '/mypage?target=lessons#lessons', null, null, false, 'lessons') +
      link('내 이용권', 'My passes', pass + '/wallet', null, null, false, 'wallet') +
      link(
        '친구 초대',
        'Invite friends',
        pass + '/mypage?target=invite#invite', null, null, false, 'invite',
      ) +
      '</div></section></nav><footer>' +
      link(
        '3D 자료실',
        '3D library',
        'https://joyer2510.github.io/supbible-atlas-3d/',
      ) +
      link('이용 안내', 'Pass guide', pass + '/tickets') +
      link('섭바이블 소개', 'About', '/about') +
      link('공지사항', 'Notices', pass + '/tickets?section=notice') +
      (host.hasAttribute('admin') ? link('관리자 메뉴', 'Admin', pass + '/admin') : '') +
      '</footer>'
    )
  }
  const style = `
    :host{${iconVars}display:inline-flex;flex:none;vertical-align:middle;align-items:center;color:#125c57;line-height:1}
    *{box-sizing:border-box}
    [hidden]{display:none!important}
    button,a{color:inherit;font:inherit;cursor:pointer;border:0;text-decoration:none;background:transparent}
    button,a{touch-action:manipulation;-webkit-tap-highlight-color:transparent}
    button{display:grid;place-items:center;width:44px;height:44px;padding:0;border-radius:6px}
    :host([compact]) button#toggle{width:44px;height:44px}
    @media(hover:hover) and (pointer:fine){button:hover,a:hover{background:#e3eee8;color:#10534e}}
    button:active,a:active{background:#e3eee8;color:#10534e}
    :focus-visible{outline:2px solid #a95621;outline-offset:-2px}
    dialog{padding:0 env(safe-area-inset-right) env(safe-area-inset-bottom) 0;color:#202e2b;background:#fffdf7;border:0;border-radius:0;
      font:500 16px/1.45 Pretendard,"Apple SD Gothic Neo",system-ui,sans-serif;letter-spacing:-.02em;
      text-align:left;white-space:normal;width:calc(424px + env(safe-area-inset-right));max-width:100vw;height:100dvh;max-height:100dvh;
      margin:0 0 0 auto;box-shadow:-8px 0 40px #13272624;overscroll-behavior:contain;overflow-y:auto;scroll-padding-top:74px}
    dialog::backdrop{background:rgb(15 33 32 / 26%)}
    .heading,footer{display:flex;align-items:center;gap:8px;padding:10px 24px}
    .heading{position:sticky;top:0;z-index:1;background:#fffdf7;border-bottom:1px solid #deddd4}
    .heading > a{font-size:19px;font-weight:800;color:#125c57;letter-spacing:-.05em;display:flex;align-items:center;min-height:44px;gap:10px}
    .header-tools{margin-left:auto;display:flex;align-items:center;gap:4px}
    .heading .utility,.heading .close{display:grid;place-items:center;width:44px;height:44px;border:1px solid #deddd4;border-radius:9px;color:#125c57;font-size:14px;font-weight:800;background:#fffdf7}
    .heading .utility:hover,.heading .close:hover{background:#e3eee8}
    .report-mark{display:grid;place-items:center;width:17px;height:17px;border:1.5px solid currentColor;border-radius:50%;line-height:1}
    .heading .close{border-color:transparent}
    .heading .close:focus-visible{outline-color:#146462}
    nav{padding:18px 22px}
    .primary,.account-links{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px 8px}
    h2{display:flex;align-items:center;gap:12px;grid-column:1/-1;font-weight:750;font-size:14px;
      color:#11615c;margin:14px 0 2px;letter-spacing:-.025em}
    h2:after{content:'';height:1px;background:#deddd4;flex:1}
    .account h2{margin:21px 0 9px}
    .lectures,.primary>a,.account-links>a{
      display:flex;align-items:center;gap:var(--sb-gap,8px);padding:6px var(--sb-pad,11px);
      min-height:var(--sb-target,50px);font-weight:650;border-radius:9px;border:1px solid #e5e2d8;
      background:#fcfaf3;line-height:1.4}
    .lectures:before,.primary>a:before,.account-links>a:before{
      content:'';width:var(--sb-size,20px);height:var(--sb-size,20px);flex:none;
      background:#146462;mask:var(--menu-icon) center/contain no-repeat}
    .lectures{--menu-icon:var(--sb-lectures);width:100%;height:auto;padding-inline:14px;
      font-size:1.065em;font-weight:750;color:#fffdf7;background:#146462;border-color:#146462}
    .lectures:before{background:currentColor}
    .lectures::after{content:'';margin:0 4px 0 auto;width:8px;height:8px;border-right:2px solid;
      border-bottom:2px solid;transform:rotate(45deg) translate(-1px,-1px)}
    .lectures[aria-expanded=true]::after{transform:rotate(225deg)}
    .lecture-links{padding:0 6px;margin-top:4px;background:#f3f6f0;border-radius:9px}
    .lecture-links a{display:flex;align-items:center;min-height:44px;padding:5px 8px;border-radius:6px}
    .course{border-top:1px solid #d8e2dc}
    .course button{color:#125c57}
    .account-links>a{background:transparent;border-color:transparent;min-height:44px}
    .primary>a:is(:hover,:active),.account-links>a:is(:hover,:active){color:#10534e;background:#e8f1eb;border-color:#b6d1c5}
    .lectures:is(:hover,:active){background:#104f4d;color:white}
    .primary>a[aria-current],.account-links>a[aria-current]{background:#dceee6;border-color:#78ab9e;color:#10534e}
    .lock{margin-left:auto;flex:none;width:15px;height:15px;font-size:0;background:#89521b;mask:var(--sb-lock) center/contain no-repeat}
    @media(forced-colors:active){.lock,.primary>a:before,.account-links>a:before,.lectures:before{background:ButtonText;forced-color-adjust:none}}
    .bars{width:20px;display:grid;gap:4px}
    .bars i{height:2px;background:currentColor;border-radius:2px}
    .heading i:first-child,[aria-expanded=true] .bars i:first-child{transform:translateY(6px) rotate(45deg)}
    .heading i:nth-child(2),[aria-expanded=true] .bars i:nth-child(2){opacity:0}
    .heading i:last-child,[aria-expanded=true] .bars i:last-child{transform:translateY(-6px) rotate(-45deg)}
    a{min-width:0;word-break:keep-all;overflow-wrap:anywhere}
    .primary a,section a,footer a{touch-action:manipulation}
    footer a{display:flex;align-items:center;min-height:44px;padding:5px 3px;border-radius:5px}
    .course{display:grid;grid-template-columns:minmax(0,1fr) 44px;align-items:center}
    .course button:after{content:'';width:7px;height:7px;border-right:2px solid;border-bottom:2px solid;transform:rotate(45deg) translate(-1px,-1px)}
    .course [aria-expanded=true]:after{transform:rotate(225deg)}
    .course a,.lessons a{overflow-wrap:anywhere;word-break:keep-all}
    .lessons{border-left:2px solid #bdd3cc;margin:0 0 4px 6px}
    .lessons a{font-size:.89em;padding:6px 8px;color:#315953}
    a[aria-current]{color:#10534e;font-weight:800;background:#e4efe9}
    a[aria-current]:not([data-locked]):after{content:"";margin-left:auto;width:6px;height:6px;background:currentColor;border-radius:50%}
    footer{border-top:1px solid #deddd4;flex-wrap:wrap;justify-content:space-between;font-size:14px;color:#425753;
      background:#f8f6ef;gap:0 6px;padding:6px 18px}
    @media(max-width:760px){
      :host{--sb-pad:9px;--sb-gap:7px;--sb-target:48px;--sb-size:19px}
      dialog{width:min(390px,94vw);font-size:15px;box-shadow:0 18px 55px #13272633}
      dialog::backdrop{background:rgb(15 33 32 / 45%)}
      .heading{padding:calc(7px + env(safe-area-inset-top)) 10px 7px 14px}
      .heading > a{font-size:17px;gap:6px}
      nav{padding:14px 14px 12px}
      h2{font-size:13.5px;margin:11px 0 1px}
      .account h2{margin:18px 0 8px}
      footer{padding:6px 12px;font-size:13px}
    }
    @media(max-width:370px){
      :host{--sb-pad:6px;--sb-gap:5px;--sb-size:17px}
      dialog{font-size:14px;width:96vw}
      nav{padding-inline:10px}
      footer{padding-inline:7px;gap:0 2px}
    }
    @media(max-height:730px){
      :host{--sb-target:44px}
      nav{padding-block:8px}
      h2,.account h2{margin:7px 0 4px}
      .primary,.account-links{gap:4px 7px}
      .heading{padding-block:calc(3px + env(safe-area-inset-top)) 3px}
      footer{padding-block:1px}
    }
    @media(max-height:590px){
      nav{padding-block:6px}
      h2,.account h2{margin:4px 0 1px}
      .heading{padding-block:env(safe-area-inset-top) 0}
      footer{padding-block:0}
    }
    @media(prefers-reduced-motion:no-preference){
      :host(:not([instant])) #toggle i{transition:transform .22s cubic-bezier(.23,1,.32,1),opacity .2s ease-out}
      dialog[open]:not([instant]){animation:fade .2s ease-out}
      dialog[open]:not([instant])::backdrop{animation:fade .2s ease-out}
      dialog[open]:not([instant]) .heading i{animation:morph .23s cubic-bezier(.23,1,.32,1)}
      @keyframes fade{from{opacity:0}}
      @keyframes morph{from{transform:none;opacity:1}}
    }
  `
  // These flags only describe how to draw links. Each destination still checks access.
  async function syncLinks(host) {
    if (host.hasAttribute('interactive') || location.hostname === 'joyer2510.github.io') return
    const revision = host.revision = (host.revision || 0) + 1
    try {
      const result = await fetch(pass + '/menu-state', {
        credentials: 'include', cache: 'no-store', referrerPolicy: 'no-referrer',
      })
      if (!result.ok) return
      const state = await result.json()
      if (!host.isConnected || revision !== host.revision || !Array.isArray(state.features)) return
      host.setAttribute('resolved', '')
      host.toggleAttribute('member', state.member)
      host.toggleAttribute('admin', state.admin)
      for (const key of ['zoo', 'garden', 'study', 'genealogy'])
        host.setAttribute(key, state.features.includes(key) ? 'open' : state.member ? 'wallet' : 'locked')
      host.setAttribute('pilgrimage', state.member ? 'open' : 'locked')
      for (const key of ['temple', 'vessels']) host.setAttribute(key, state.temple ? 'open' : 'locked')
    } catch {
      // Keep ordinary navigation available offline.
    }
  }
  class SupMenu extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return
      if (window.self !== window.top) {
        this.style.display = 'none'
        return
      }
      const root = this.attachShadow({ mode: 'open' })
      root.innerHTML =
        '<style>' +
        style +
        '</style><button id="toggle" type="button" aria-haspopup="dialog" aria-controls="panel" aria-expanded="false">' +
        icon +
        '</button><dialog id="panel"></dialog>'
      const toggle = root.querySelector('#toggle')
      const panel = root.querySelector('dialog')
      const label = () =>
        toggle.setAttribute(
          'aria-label',
          this.lang === 'en' ? 'All menus' : '전체 메뉴',
        )
      label()
      syncLinks(this)
      this.refresh = () => {
        label()
        if (!panel.open) return
        // Keep focus and the active lesson disclosure on account refresh.
        const next = document.createElement('template')
        next.innerHTML = content(this, this.lang === 'en')
        const links = next.content.querySelectorAll('.primary > a')
        panel.querySelectorAll('.primary > a').forEach((a, i) => {
          const fresh = links[i]
          if (!fresh) return
          a.setAttribute('href', fresh.getAttribute('href'))
          a.toggleAttribute('data-locked', fresh.hasAttribute('data-locked'))
          if (fresh.hasAttribute('aria-current')) a.setAttribute('aria-current', 'page')
          else a.removeAttribute('aria-current')
          a.hidden = fresh.hidden
          a.replaceChildren(...fresh.childNodes)
        })
        const footer = panel.querySelector('footer')
        if (footer && !footer.isEqualNode(next.content.querySelector('footer')))
          footer.replaceChildren(...next.content.querySelector('footer').childNodes)
      }
      toggle.onclick = (event) => {
        syncLinks(this)
        const en = this.lang === 'en'
        const instant =
          !event.detail || matchMedia('(prefers-reduced-motion:reduce)').matches
        this.toggleAttribute('instant', instant)
        panel.toggleAttribute('instant', instant)
        panel.setAttribute('aria-label', toggle.getAttribute('aria-label'))
        panel.innerHTML = content(this, en)
        const lectureToggle = panel.querySelector('.lectures')
        const lectureLinks = panel.querySelector('#lecture-links')
        lectureToggle.onclick = () => {
          lectureLinks.hidden = !lectureLinks.hidden
          lectureToggle.setAttribute('aria-expanded', String(!lectureLinks.hidden))
        }
        loadCourses(panel, this.hasAttribute('local') ? '' : home, en)
        // WebKit doesn't focus a button on tap. Give the modal a return target.
        toggle.focus({ preventScroll: true })
        panel.showModal()
        panel.scrollTop = 0
        toggle.setAttribute('aria-expanded', 'true')
        if (!instant) {
          const items = [
            ...panel.querySelectorAll('.lectures, .primary > a:not([hidden]), .primary > slot'),
          ].flatMap((el) =>
            el.tagName === 'SLOT'
              ? el
                  .assignedElements()
                  .flatMap((node) =>
                    node.matches('button')
                      ? [node]
                      : [
                          ...node.querySelectorAll(
                            'button:not([data-wallet-shortcut])',
                          ),
                        ],
                  )
              : [el],
          )
          items.push(...panel.querySelectorAll('.account,footer'))
          items.forEach((el, i) =>
            el.animate(
              [
                { opacity: 0, transform: 'translateY(-5px)' },
                { opacity: 1, transform: 'none' },
              ],
              {
                duration: 200,
                delay: Math.min(96, Math.ceil(i / 2) * 11),
                easing: 'cubic-bezier(.23,1,.32,1)',
                fill: 'backwards',
              },
            ),
          )
        }
      }
      panel.onclick = (e) => {
        if (e.target === panel) {
          const b = panel.getBoundingClientRect()
          if (
            e.clientX >= b.left &&
            e.clientX <= b.right &&
            e.clientY >= b.top &&
            e.clientY <= b.bottom
          )
            return
        } else if (
          !e.target.closest(
            '.heading .close,a,[slot="views"] button,[data-close-menu]',
          )
        )
          return
        panel.close()
      }
      panel.onclose = () => {
        if (panel.open) return
        toggle.setAttribute('aria-expanded', 'false')
        panel.replaceChildren()
      }
      root.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && this.querySelector('[role="dialog"]'))
          e.preventDefault()
        if (!e.target.closest('[slot="tools"]')) e.stopPropagation()
      })
    }
    static get observedAttributes() {
      return [
        'lang',
        'temple',
        'vessels',
        'study',
        'genealogy',
        'member',
        'pilgrimage',
        'garden',
        'zoo',
        'admin',
      ]
    }
    attributeChangedCallback(name) {
      if (name === 'lang')
        this.shadowRoot?.querySelector('dialog[open]')?.close()
      this.refresh?.()
    }
  }
  customElements.define('sup-menu', SupMenu)
})()
