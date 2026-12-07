// Sitewide: the quiet top bar wording, menus, sentence-case labels, project taglines, film line and the places scene.
;(() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)]

  // top bar: "Jump to…" and "I speak…"
  const jump = document.querySelector('.topbar [aria-controls="contents-menu"]'); if (jump) jump.textContent = 'Jump to…'
  const speak = document.querySelector('.topbar .pill-greeting')
  if (speak && !/I speak/.test(speak.textContent)) { const t = document.createElement('span'); t.className = 'full-speak'; t.textContent = 'I speak…'; speak.append(t) }

  // menu wording
  const names = ['Start', 'Projects', 'Background', 'On film', 'Places']
  $$('#contents-menu a').forEach((a, i) => { if (names[i]) a.textContent = names[i] })
  const lm = document.getElementById('languages-menu')
  const L = [['English', 'en', 'Every day'], ['Nederlands', 'nl', 'Some days'], ['हिन्दी', 'hi', 'At home'], ['ಕನ್ನಡ', 'kn', 'At home'], ['Español', 'es', 'Fluently'], ['Deutsch', 'de', 'Ein bisschen']]
  if (lm) lm.innerHTML = `<ul>${L.map(([n, l, how]) => `<li lang="${l}"><span class="lang-native">${n}</span><span class="lang-name" lang="en">${how}</span></li>`).join('')}</ul><p class="languages-note">The site stays in English.</p>`

  // labels in sentence case: CONTRACTS → Contracts
  $$('.proj-foot > span:first-child, .tile-foot > span:first-child').forEach(s => { const t = s.textContent.trim().toLowerCase(); s.textContent = t.charAt(0).toUpperCase() + t.slice(1) })


  // on phones the map already starts as a globe, so the line under Places says so
  const psub = document.querySelector('.places-sub'); if (psub && innerWidth < 760) psub.textContent = '45 places, and counting. Tap one to turn the globe to it.'

  // film intro: one sentence, with the tip in sentence case
  const fsub = document.querySelector('.film-sub'), fhint = document.querySelector('.film-hint')
  if (fsub && fhint) { fhint.textContent = innerWidth < 760 ? ' Tap a frame to develop it.' : ' Scratch a frame to develop it.'; fsub.append(fhint) }

  // the landing's "Projects ↓" link fades once the Projects heading itself comes into view
  const downLink = document.querySelector('.kai-down'), projHead = document.querySelector('#projects .section-title')
  if (downLink && projHead) addEventListener('scroll', () => downLink.classList.toggle('gone', projHead.getBoundingClientRect().top < innerHeight - 40), { passive: true })

  // projects: one tagline under each name; the second line and the testing note go
  document.querySelectorAll('.proj-desc').forEach(d => { const first = d.innerHTML.split(/<br\s*\/?>/i)[0]; d.innerHTML = first })
  document.querySelectorAll('.proj-check').forEach(c => c.remove())

  // projects: load every demo straight away so a hover can play it at once
  document.querySelectorAll('.proj-win iframe[loading="lazy"]').forEach(f => f.loading = 'eager')

  // places: a full-screen map that, as you scroll, moves to the right, folds into a globe, and the list of places arrives beside it
  const atlas = document.querySelector('.atlas'), fig = atlas && atlas.querySelector('.atlas-map'), list = atlas && atlas.querySelector('.atlas-list')
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const startScene = () => {
    if (!fig || calm || !window.gsap || !window.ScrollTrigger || innerWidth < 760) { window.__atlasScene && window.__atlasScene(1); return }
    document.documentElement.classList.add('full-atlas')
    const groups = [...list.children], ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, clamp = x => Math.max(0, Math.min(1, x))
    let from = null
    const sphere = () => fig.querySelector('.atlas-sphere')
    // the whole flat map fits on screen at the start: as wide as the page allows, never taller than the window
    const measure = () => { fig.style.transform = fig.style.width = fig.style.maxWidth = ''; const r = fig.getBoundingClientRect(), a = atlas.getBoundingClientRect(), pad = Math.max(24, Math.min(innerWidth * 0.05, 72))
      const s = Math.min((innerWidth - 2 * pad) / r.width, (innerHeight - 74 - 40) / r.height)
      from = { s, w: r.width, x: (innerWidth - r.width * s) / 2 - r.left, y: r.top - a.top, h: r.height } }
    // the scene and then the list both play inside one pin, so the globe never moves once it has settled:
    // first the map glides right and folds into a globe, then the list scrolls up beside the still globe
    const SCENE = () => innerHeight * 1.2
    const OVER = () => Math.max(0, list.offsetHeight - (innerHeight - 74 - 32))
    const render = p => { if (!from) measure()
      const total = SCENE() + OVER(), at = p * total, sp = clamp(at / SCENE()), lp = OVER() ? clamp((at - SCENE()) / OVER()) : 0
      const m = ease(clamp((sp - 0.08) / 0.7))
      const vy = (innerHeight - 74 - from.h * from.s) / 2 - from.y
      // the map is made larger through its width, not a scale transform, so the browser redraws the lines sharp at every size
      const sc = 1 + (from.s - 1) * (1 - m)
      fig.style.transform = `translate(${(from.x * (1 - m)).toFixed(2)}px, ${(vy * (1 - m)).toFixed(2)}px)`
      fig.style.maxWidth = 'none'
      fig.style.width = m >= 1 ? '' : `${(from.w * sc).toFixed(2)}px`
      window.__atlasScene && window.__atlasScene(m)
      const sph = sphere(); if (sph) sph.style.opacity = clamp((m - 0.5) * 2) // no outline box around the flat map
      groups.forEach((g, i) => { const q = ease(clamp((sp - 0.55 - i * 0.05) / 0.3)); g.style.opacity = q; g.style.transform = `translateY(${(1 - q) * 12}px)` })
      list.style.transform = `translateY(${-OVER() * lp}px)` }
    gsap.registerPlugin(ScrollTrigger)
    const st = ScrollTrigger.create({ trigger: atlas, start: 'top 74px', end: () => '+=' + (SCENE() + OVER()), pin: true, scrub: 0.8, invalidateOnRefresh: true, onUpdate: s => render(s.progress), onRefresh: () => { measure(); render(0) } })
    // after the scene the globe stays beside the list through position: sticky (top 74px, set in full.css)
    render(0); ScrollTrigger.sort(); ScrollTrigger.refresh()
  }
  // the map draws after its data loads; wait for that before measuring
  const wait = () => window.__atlasScene ? startScene() : setTimeout(wait, 150); wait()
})()

// Coming back from a project page (index.html#projects) the browser would start at the top and the
// landing would play again. Once the page has laid itself out, go straight to the section instead.
;(() => {
  const id = location.hash.slice(1)
  if (!id || !document.querySelector('[data-opening]')) return
  const target = document.getElementById(id)
  if (!target) return
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
  window.__jumping = true
  const go = () => {
    window.ScrollTrigger && ScrollTrigger.refresh()
    const y = target.getBoundingClientRect().top + scrollY - 72
    if (window.__lenis) window.__lenis.scrollTo(y, { immediate: true, force: true })
    else scrollTo(0, y)
  }
  const settle = () => { go(); setTimeout(() => { go(); window.__jumping = false }, 350) }
  if (document.readyState === 'complete') settle()
  else addEventListener('load', settle, { once: true })
})()

// Project pages: the demo sits in a Mac-style window. It plays its short story once when it comes
// into view, then the visitor can click around in it. The green button enlarges the window to fill
// the screen; the green button again, the red one, or Escape brings it back.
;(() => {
  const box = document.querySelector('.work-demo')
  const frame = box && box.querySelector('iframe')
  if (!frame) return
  const name = (document.querySelector('.work-title')?.textContent || '').trim().toLowerCase()
  // embed mode hides the demo's own Play button and progress bar
  if (!/[?&]embed/.test(frame.getAttribute('src'))) frame.setAttribute('src', frame.getAttribute('src').replace('?', '?embed&'))
  const win = document.createElement('div')
  win.className = 'mac'
  win.innerHTML = `<div class="mac-bar"><button type="button" class="mac-dot mac-close" aria-label="Shrink the demo"></button><span class="mac-dot mac-min" aria-hidden="true"></span><button type="button" class="mac-dot mac-zoom" aria-label="Enlarge the demo" aria-pressed="false"></button><b>${name}</b></div>`
  frame.replaceWith(win)
  win.append(frame)
  const zoom = win.querySelector('.mac-zoom')
  const send = (msg) => { try { frame.contentWindow.postMessage(msg, location.origin) } catch {} }
  let keepY = 0
  const set = (big) => {
    if (big === box.classList.contains('is-big')) return
    // hiding the page's overflow can reset its scroll, so put the visitor back where they were
    if (big) keepY = scrollY
    box.classList.toggle('is-big', big)
    document.documentElement.classList.toggle('demo-big', big)
    send({ demo: 'big', v: big })
    zoom.setAttribute('aria-pressed', String(big))
    zoom.setAttribute('aria-label', big ? 'Shrink the demo' : 'Enlarge the demo')
    if (!big) { if (window.__lenis) window.__lenis.scrollTo(keepY, { immediate: true, force: true }); else scrollTo(0, keepY) }
  }
  zoom.addEventListener('click', () => set(!box.classList.contains('is-big')))
  win.querySelector('.mac-close').addEventListener('click', () => set(false))
  addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false) })
  // play the story once, the first time the demo is well in view
  let played = false
  const io = new IntersectionObserver(([e]) => {
    if (played || !e.isIntersecting) return
    played = true
    send({ demo: 'seek', v: 0 }); send({ demo: 'play' })
    io.disconnect()
  }, { threshold: 0.5 })
  frame.addEventListener('load', () => io.observe(win))
})()

// a demo that is not enlarged hands the wheel back: scroll the page as if the pointer were over it
addEventListener('message', (e) => {
  if (e.origin !== location.origin || typeof (e.data || {}).demoWheel !== 'number') return
  const l = window.__lenis
  if (l && !document.documentElement.classList.contains('demo-big')) l.scrollTo(l.targetScroll + e.data.demoWheel)
  else if (!document.documentElement.classList.contains('demo-big')) scrollBy(0, e.data.demoWheel)
})
