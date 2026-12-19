// Shared navigation. Each app serves its own copy so account pages never
// execute code from another origin. No account data is requested here.
(() => {
  if (customElements.get('sup-menu')) return
  const home = 'https://supbible.onech.org'
  const pass = 'https://pass.onech.org'
  // Refresh on opening. Keep the ordinary replay link usable if the catalog is offline.
  async function loadCourses(panel, base, en) {
    const list = panel.querySelector('[data-courses]')
    try {
      const response = await fetch(base+'/lecture-catalog.json', {credentials:'omit',referrerPolicy:'no-referrer'})
      if (!response.ok) return
      const data = await response.json()
      if (data.version !== 1 || !Array.isArray(data.courses)) return
      const fragment = document.createDocumentFragment()
      for (const {key,name,lessons} of data.courses) {
        if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(key) || typeof name !== 'string' || !lessons?.length) return
        const row = document.createElement('div')
        row.className = 'course'
        const link = document.createElement('a')
        link.href = base+'/live?tab=replay&series='+key
        link.textContent = en && key === 'israel' ? 'Israel seminar' : name
        if (link.href === location.href) link.setAttribute('aria-current','page')
        const toggle = document.createElement('button')
        toggle.type = 'button'
        toggle.setAttribute('aria-label',link.textContent+(en?' lessons':' 회차 목록'))
        toggle.setAttribute('aria-expanded','false')
        const items = document.createElement('div')
        items.className = 'lessons'
        items.hidden = true
        for (const {number,title} of lessons) {
          if (!Number.isInteger(number) || number < 1 || typeof title !== 'string') return
          const lesson = document.createElement('a')
          lesson.href = base+'/live?tab=replay&lecture='+key+'-'+String(number).padStart(2,'0')+'-supbible'
          lesson.textContent = (en?'Lesson '+number:number+'강')+' · '+title
          if (lesson.href === location.href) lesson.setAttribute('aria-current','page')
          items.append(lesson)
        }
        toggle.onclick = () => {
          items.hidden = !items.hidden
          toggle.setAttribute('aria-expanded',String(!items.hidden))
        }
        row.append(link,toggle)
        fragment.append(row,items)
      }
      if (list.isConnected) list.replaceChildren(fragment)
    } catch { /* All lectures remains available. */ }
  }
  const sections = [
    ['성경 탐구', 'Explore', [
      ['성서지도', 'Bible map', '/map'],
      ['연대표', 'Timeline', '/timeline'],
      ['자율학습', 'Self-study', '/study'],
      ['계보·관계도', 'Genealogy', '/genealogy'],
      ['신학지도', 'Theology', 'https://theology.onech.org/'],
    ]],
    ['성경 체험', 'Discover', [
      ['성서 동물원', 'Bible zoo', '/home?view=zoo'],
      ['성서 식물원', 'Bible garden', '/home?view=garden'],
      ['3D 성막관', 'Tabernacle', 'https://tab3d.onech.org/'],
      ['3D 자료실', '3D library', 'https://joyer2510.github.io/supbible-atlas-3d/'],
    ]],
    ['강의', 'Lectures', [
      ['전체 강의', 'All lectures', '/live?tab=replay'],
      ['현장 강의 참여', 'Join live', '/live'],
    ]],
    ['내 정보', 'Account', [
      ['마이페이지', 'My page', pass + '/mypage'],
      ['내 강의', 'My lectures', pass + '/mypage?target=lessons#lessons'],
      ['내 초대권', 'My invitations', pass + '/wallet'],
      ['친구 초대', 'Invite friends', pass + '/mypage?target=invite#invite'],
      ['이용 안내', 'Pass guide', pass + '/tickets'],
    ]],
  ]
  const style = `
    :host{display:inline-flex;flex:none;vertical-align:middle;align-items:center;color:#125c57;line-height:1}
    *{box-sizing:border-box}
    button,a{color:inherit;font:inherit;cursor:pointer;border:0;text-decoration:none;background:transparent}
    button{display:grid;place-items:center;width:40px;height:40px;padding:0;border-radius:6px}
    :host([compact]) button#toggle{width:34px;height:34px}
    button:hover,a:hover{background:#e3eee8;color:#10534e}
    :focus-visible{outline:2px solid #a95621;outline-offset:-2px}
    dialog{padding:0 0 env(safe-area-inset-bottom);color:#202e2b;background:#fffdf7;border:0;border-radius:0;
      font:500 16px/1.45 Pretendard,"Apple SD Gothic Neo",system-ui,sans-serif;letter-spacing:-.02em;
      text-align:left;white-space:normal;width:424px;max-width:none;height:100dvh;max-height:100dvh;
      margin:0 0 0 auto;box-shadow:-8px 0 40px #13272624;overscroll-behavior:contain;overflow-y:auto}
    dialog::backdrop{background:rgb(15 33 32 / 26%)}
    .heading,footer{display:flex;align-items:center;gap:8px;padding:10px 24px}
    .heading{position:sticky;top:0;z-index:1;background:#fffdf7;border-bottom:1px solid #deddd4}
    .heading a{font-size:19px;font-weight:800;color:#125c57;letter-spacing:-.05em;display:flex;align-items:center;min-height:40px;gap:10px}
    .heading button{margin-left:auto}
    nav{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px 20px;padding:24px}
    h2{font-size:14px;color:#146462;border-bottom:2px solid #146462;margin:0 0 5px;padding:0 6px 8px}
    section a,footer a{display:flex;align-items:center;min-height:44px;padding:5px 6px;border-radius:5px}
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
      .heading{padding:calc(7px + env(safe-area-inset-top)) 16px 7px}
      nav{gap:18px 12px;padding:17px 14px}
      h2{font-size:13px;margin-bottom:3px;padding:0 4px 6px}
      section a{padding-inline:4px;min-height:44px}
      footer{padding:6px 12px}
    }
    @media(prefers-reduced-motion:no-preference){
      dialog[open]{animation:enter .18s ease-out}
      @keyframes enter{from{transform:translateX(100%)}}
    }
  `
  class SupMenu extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return
      if (window.self !== window.top) { this.style.display = 'none'; return }
      const root = this.attachShadow({mode:'open'})
      root.innerHTML = '<style>'+style+'</style><button id="toggle" type="button" aria-haspopup="dialog" aria-controls="panel" aria-expanded="false"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18M3 12h18M3 19h18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><dialog id="panel"></dialog>'
      const toggle = root.querySelector('#toggle')
      const panel = root.querySelector('dialog')
      const english = () => this.getAttribute('lang') === 'en'
      const label = () => toggle.setAttribute('aria-label', english() ? 'All menus' : '전체 메뉴')
      label()
      this.updateLabel = label
      toggle.onclick = () => {
        const en = english()
        const link = ([ko,eng,path]) => {
          const href = path.startsWith('/') && !this.hasAttribute('local') ? home + path : path
          const current = new URL(href,location.origin).href === location.href
          return '<a href="'+href+'"'+(current?' aria-current="page"':'')+'>'+(en?eng:ko)+'</a>'
        }
        const links = sections.map(([title,eng,rows],index) =>
          '<section><h2>'+(en?eng:title)+'</h2>' +
          (index === 0 && this.hasAttribute('workspace') ? link(rows[0])+'<slot name="views"></slot>'+link(rows.at(-1)) : rows.map(row =>
            link(row)+(row[2] === '/live?tab=replay' ? '<div data-courses></div>' : '')).join('')) + '</section>'
        ).join('')
        panel.setAttribute('aria-label',toggle.getAttribute('aria-label'))
        panel.innerHTML = '<div class="heading"><a href="'+(this.hasAttribute('local')?'/':home+'/')+'"><img width="30" height="30" alt="" src="https://supbible.onech.org/brand/supbible-mark.svg" referrerpolicy="no-referrer">'+(en?'Sup Bible':'섭바이블')+'</a><button type="button" autofocus aria-label="'+(en?'Close menu':'메뉴 닫기')+'"><svg width="22" height="22" aria-hidden="true"><path d="M4 4l14 14M4 18L18 4" stroke="currentColor" stroke-width="2"/></svg></button></div><nav>'+links+'</nav><slot name="tools"></slot><footer>'+
          link(['섭바이블 소개','About','/about'])+link(['공지사항','Notices',pass+'/tickets?section=notice'])+
          (this.hasAttribute('admin')?link(['관리자 메뉴','Admin',pass+'/admin']):'')+'</footer>'
        loadCourses(panel,this.hasAttribute('local') ? '' : home,en)
        panel.showModal()
        panel.scrollTop = 0
        toggle.setAttribute('aria-expanded','true')
      }
      panel.onclick = e => {
        if (e.target === panel) {
          const b = panel.getBoundingClientRect()
          if (e.clientX>=b.left && e.clientX<=b.right && e.clientY>=b.top && e.clientY<=b.bottom) return
        } else if (!e.target.closest('.heading button,a,[slot="views"] button,[data-close-menu]')) return
        panel.close()
      }
      panel.onclose = () => {
        toggle.setAttribute('aria-expanded','false')
        panel.replaceChildren()
      }
      root.addEventListener('keydown',e=>{
        if (e.key==='Escape' && this.querySelector('[role="dialog"]')) e.preventDefault()
        if (!e.target.closest('[slot="tools"]')) e.stopPropagation()
      })
    }
    static get observedAttributes(){return ['lang']}
    attributeChangedCallback(){this.updateLabel?.()}
  }
  customElements.define('sup-menu',SupMenu)
})()
