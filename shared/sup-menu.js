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
  function content(host, en) {
    const local = host.hasAttribute('local')
    const text = (ko, english) => (en ? english : ko)
    const link = (ko, english, path, key, utility, hidden = false) => {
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
        (current ? ' aria-current="page"' : '') +
        (locked ? ' data-locked' : '') +
        (hidden ? ' hidden' : '') +
        (utility ? ' class="utility" aria-label="' + text(ko, english) + '" title="' + text(ko, english) + '"' : '') +
        '>' +
        (utility ?? text(ko, english)) +
        (locked ? ' <span class="lock">🔒</span>' : '') +
        '</a>'
      )
    }
    const views = host.hasAttribute('workspace')
      ? '<slot name="views"></slot>'
      : link('연대표', 'Timeline', '/timeline') +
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
      '<div class="primary">' +
      link('성서지도', 'Bible map', '/map') +
      link('신학지도', 'Theology', 'https://theology.onech.org/') +
      link('3D 성막관', '3D Tabernacle', tabernacle, 'temple') +
      link(
        '성막기구',
        'Sacred vessels',
        tabernacle + '?view=vessels',
        'vessels',
      ) +
      link('성서 동물원', 'Bible animals', '/home?view=zoo', 'zoo') +
      link('성서 식물원', 'Bible plants', '/home?view=garden', 'garden') +
      '<hr>' +
      views +
      '<hr>' +
      (host.hasAttribute('workspace')
        ? '<slot name="note"></slot>'
        : link('노트', 'Notes', '/map?panel=notes', null, null, !host.hasAttribute('admin'))) +
      '<slot name="workspace-tools"></slot></div>' +
      '<section class="account"><h2>' +
      text('내 정보', 'Account') +
      '</h2><div class="account-links">' +
      link('마이페이지', 'My page', pass + '/mypage') +
      link('내 강의', 'My lectures', pass + '/mypage?target=lessons#lessons') +
      link('내 이용권', 'My passes', pass + '/wallet') +
      link(
        '친구 초대',
        'Invite friends',
        pass + '/mypage?target=invite#invite',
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
    :host{display:inline-flex;flex:none;vertical-align:middle;align-items:center;color:#125c57;line-height:1}
    *{box-sizing:border-box}
    [hidden]{display:none!important}
    button,a{color:inherit;font:inherit;cursor:pointer;border:0;text-decoration:none;background:transparent}
    button{display:grid;place-items:center;width:44px;height:44px;padding:0;border-radius:6px}
    :host([compact]) button#toggle{width:44px;height:44px}
    @media(hover:hover) and (pointer:fine){button:hover,a:hover{background:#e3eee8;color:#10534e}}
    button:active,a:active{background:#e3eee8;color:#10534e}
    :focus-visible{outline:2px solid #a95621;outline-offset:-2px}
    dialog{padding:0 0 env(safe-area-inset-bottom);color:#202e2b;background:#fffdf7;border:0;border-radius:0;
      font:500 16px/1.45 Pretendard,"Apple SD Gothic Neo",system-ui,sans-serif;letter-spacing:-.02em;
      text-align:left;white-space:normal;width:424px;max-width:100vw;height:100dvh;max-height:100dvh;
      margin:0 0 0 auto;box-shadow:-8px 0 40px #13272624;overscroll-behavior:contain;overflow-y:auto;scroll-padding-top:74px}
    dialog::backdrop{background:rgb(15 33 32 / 26%)}
    .heading,footer{display:flex;align-items:center;gap:8px;padding:10px 24px}
    .heading{position:sticky;top:0;z-index:1;background:#fffdf7;border-bottom:1px solid #deddd4}
    .heading > a{font-size:19px;font-weight:800;color:#125c57;letter-spacing:-.05em;display:flex;align-items:center;min-height:40px;gap:10px}
    .header-tools{margin-left:auto;display:flex;align-items:center;gap:4px}
    .heading .utility,.heading .close{display:grid;place-items:center;width:44px;height:44px;border:1px solid #deddd4;border-radius:9px;color:#125c57;font-size:14px;font-weight:800;background:#fffdf7}
    .heading .utility:hover,.heading .close:hover{background:#e3eee8}
    .report-mark{display:grid;place-items:center;width:17px;height:17px;border:1.5px solid currentColor;border-radius:50%;line-height:1}
    .heading .close{border-color:transparent}
    nav{padding:10px 22px 12px}
    .primary,.account-links{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 8px}
    .primary{margin-top:10px}
    .account{margin-top:16px}
    .lectures{display:flex;align-items:center;justify-content:space-between;width:100%;height:auto;min-height:46px;
      padding:8px 12px;background:#e4efe9;border:1px solid #b9d2c7;border-radius:9px;color:#125c57;font-weight:800;font-size:1.06em}
    .lectures::after{content:'';width:8px;height:8px;border-right:2px solid;border-bottom:2px solid;transform:rotate(45deg) translateY(-2px)}
    .lectures[aria-expanded=true]::after{transform:rotate(225deg)}
    .lecture-links{margin-top:6px;padding:4px 8px;border:1px solid #deddd4;border-radius:9px}
    .lecture-links a{display:flex;align-items:center;min-height:44px;padding:5px 6px;border-radius:5px}
    .primary>a,.account-links>a{border:1px solid #e5e2d8;background:#fcfaf3;border-radius:8px;padding-inline:9px}
    .primary>a[aria-current],.account-links>a[aria-current]{background:#e4efe9}
    .primary hr{grid-column:1/-1;width:100%;margin:6px 0;border:0;border-top:1px solid #deddd4}
    .lock{font-size:.75em;margin-left:4px}
    .bars{width:20px;display:grid;gap:4px}
    .bars i{height:2px;background:currentColor;border-radius:2px}
    .heading i:first-child,[aria-expanded=true] .bars i:first-child{transform:translateY(6px) rotate(45deg)}
    .heading i:nth-child(2),[aria-expanded=true] .bars i:nth-child(2){opacity:0}
    .heading i:last-child,[aria-expanded=true] .bars i:last-child{transform:translateY(-6px) rotate(-45deg)}
    a{min-width:0;word-break:keep-all;overflow-wrap:anywhere}
    .primary a,section a,footer a{touch-action:manipulation}
    h2{font-size:14px;color:#146462;border-bottom:2px solid #146462;margin:0 0 5px;padding:0 6px 8px}
    .primary a,section a,footer a{display:flex;align-items:center;min-height:44px;padding:5px 6px;border-radius:5px}
    .course{display:grid;grid-template-columns:minmax(0,1fr) 36px;align-items:center}
    .course button{width:36px;height:44px}
    .course button:after{content:'';width:7px;height:7px;border-right:2px solid;border-bottom:2px solid;transform:rotate(45deg) translate(-1px,-1px)}
    .course [aria-expanded=true]:after{transform:rotate(225deg)}
    .course a,.lessons a{overflow-wrap:anywhere;word-break:keep-all}
    .lessons{border-left:2px solid #bdd3cc;margin:0 0 4px 6px}
    .lessons a{font-size:.89em;padding:6px 8px;color:#315953}
    a[aria-current]{color:#10534e;font-weight:800;background:#e4efe9}
    a[aria-current]:after{content:"";margin-left:auto;width:6px;height:6px;background:currentColor;border-radius:50%}
    footer{border-top:1px solid #deddd4;flex-wrap:wrap;font-size:14px;color:#425753;gap:0 12px}
    @media(max-width:760px){
      dialog{width:min(360px,92vw);font-size:15px;box-shadow:0 18px 55px #13272633}
      dialog::backdrop{background:rgb(15 33 32 / 45%)}
      .heading{padding:calc(7px + env(safe-area-inset-top)) 12px 7px}
      .heading > a{font-size:17px;gap:6px}
      nav{padding:7px 12px 12px}
      h2{font-size:13px;margin-bottom:5px;padding:0 4px 6px}
      footer{padding:6px 12px}
    }
    @media(max-width:360px){dialog{font-size:14px;width:96vw}}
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
        if (footer) footer.replaceChildren(...next.content.querySelector('footer').childNodes)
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
