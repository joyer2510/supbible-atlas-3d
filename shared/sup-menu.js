// Shared navigation. Each app serves its own copy so account pages never
// execute code from another origin. No account data is requested here.
(() => {
  if (customElements.get('sup-menu')) return
  const home = 'https://supbible.onech.org'
  const pass = 'https://pass.onech.org'
  const sections = [
    ['성경 탐구', 'Explore', [
      ['성서지도', 'Bible map', '/map'],
      ['연대표', 'Timeline', '/timeline'],
      ['자율학습', 'Self-study', '/study'],
      ['계보·관계도', 'Genealogy', '/genealogy'],
    ]],
    ['성경 체험', 'Discover', [
      ['성서 동물원', 'Bible zoo', '/home?view=zoo'],
      ['성서 식물원', 'Bible garden', '/home?view=garden'],
      ['3D 성막관', 'Tabernacle', 'https://tab3d.onech.org/'],
      ['3D 자료실', '3D library', 'https://joyer2510.github.io/supbible-atlas-3d/'],
    ]],
    ['강의와 연구', 'Lectures & study', [
      ['이스라엘 세미나', 'Israel seminar', '/live?tab=replay'],
      ['현장 강의 참여', 'Join live', '/live'],
      ['내 강의', 'My lectures', pass + '/mypage?target=lessons#lessons'],
      ['신학지도', 'Theology', 'https://theology.onech.org/'],
    ]],
    ['내 정보', 'Account', [
      ['마이페이지', 'My page', pass + '/mypage'],
      ['내 이용권', 'My passes', pass + '/wallet'],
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
    dialog{padding:0;color:#202e2b;background:#fffdf7;border:0;border-radius:14px;
      font:500 16px/1.45 Pretendard,"Apple SD Gothic Neo",system-ui,sans-serif;letter-spacing:-.02em;
      text-align:left;white-space:normal;width:min(920px,94vw);max-width:none;max-height:90dvh;
      margin:auto;box-shadow:0 18px 55px #13272633;overscroll-behavior:contain}
    dialog::backdrop{background:rgb(15 33 32 / 45%)}
    .heading,footer{display:flex;align-items:center;gap:8px;padding:10px 24px}
    .heading{position:sticky;top:0;z-index:1;background:#fffdf7;border-bottom:1px solid #deddd4}
    .heading a{font-size:19px;font-weight:800;color:#125c57;letter-spacing:-.05em;display:flex;align-items:center;min-height:40px;gap:10px}
    .heading button{margin-left:auto}
    nav{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px;padding:24px}
    h2{font-size:14px;color:#146462;border-bottom:2px solid #146462;margin:0 0 5px;padding:0 6px 8px}
    section a,footer a{display:flex;align-items:center;min-height:42px;padding:5px 6px;border-radius:5px}
    a[aria-current]{color:#10534e;font-weight:800;background:#e4efe9}
    a[aria-current]:after{content:"";margin-left:auto;width:6px;height:6px;background:currentColor;border-radius:50%}
    footer{border-top:1px solid #deddd4;flex-wrap:wrap;font-size:14px;color:#425753;gap:0 12px}
    @media(max-width:760px){
      dialog{margin:0 0 0 auto;width:min(360px,92vw);height:100dvh;max-height:100dvh;border-radius:0;
        padding-bottom:env(safe-area-inset-bottom);font-size:15px}
      .heading{padding:calc(7px + env(safe-area-inset-top)) 16px 7px}
      nav{grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 12px;padding:17px 14px}
      h2{font-size:13px;margin-bottom:3px;padding:0 4px 6px}
      section a{padding-inline:4px;min-height:42px}
      footer{padding:6px 12px}
    }
    @media(max-width:760px) and (prefers-reduced-motion:no-preference){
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
          (index === 0 && this.hasAttribute('workspace') ? link(rows[0])+'<slot name="views"></slot>' : rows.map(link).join('')) + '</section>'
        ).join('')
        panel.setAttribute('aria-label',toggle.getAttribute('aria-label'))
        panel.innerHTML = '<div class="heading"><a href="'+(this.hasAttribute('local')?'/':home+'/')+'"><img width="30" height="30" alt="" src="https://supbible.onech.org/brand/supbible-mark.svg" referrerpolicy="no-referrer">'+(en?'Sup Bible':'섭바이블')+'</a><button type="button" autofocus aria-label="'+(en?'Close menu':'메뉴 닫기')+'"><svg width="22" height="22" aria-hidden="true"><path d="M4 4l14 14M4 18L18 4" stroke="currentColor" stroke-width="2"/></svg></button></div><nav>'+links+'</nav><slot name="tools"></slot><footer>'+
          link(['섭바이블 소개','About','/about'])+link(['공지사항','Notices',pass+'/tickets?section=notice'])+
          (this.hasAttribute('admin')?link(['관리자 메뉴','Admin',pass+'/admin']):'')+'</footer>'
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
