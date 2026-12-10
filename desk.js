// § Projects as a desktop (see desk.css). The screen opens quickly when it comes into view.
// Notes is open; the four project apps are locked until they are signed off,
// and clicking one shows an alert that says so. On phones the same Notes
// window moves into a home screen and opens full screen.
;(() => {
  const root = document.querySelector('[data-dk]')
  if (!root) return
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const clamp = (x) => Math.max(0, Math.min(1, x))
  const ease = (x) => 1 - Math.pow(1 - x, 3)

  // PK: on the home page it glides back to the top
  const mark = document.querySelector('.topbar-mark')
  if (mark) mark.addEventListener('click', (e) => {
    e.preventDefault(); history.replaceState(null, '', location.pathname)
    window.__lenis ? window.__lenis.scrollTo(0, { force: true }) : scrollTo({ top: 0, behavior: 'smooth' })
  })

  // on screens bigger than a laptop the whole desktop grows with the space, text and all
  const box = root.querySelector('.dk-box')
  new ResizeObserver(([e]) => {
    const { width: w, height: h } = e.contentRect
    box.style.setProperty('--s', Math.max(1, Math.min(w / 1280, h / 780)).toFixed(3))
  }).observe(box)

  // the screen opens once, quickly, when it comes into view; the desktop wakes as it reaches full size
  const scr = root.querySelector('.dk-scr')
  const set = (t) => {
    scr.style.setProperty('--open', ease(clamp(t / 0.6)))
    scr.style.setProperty('--on', ease(clamp((t - 0.45) / 0.55)))
  }
  if (still) set(1)
  else {
    set(0)
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      // on the way down, the page settles with Projects at the top and holds still while the desktop opens
      const head = document.getElementById('projects')
      if (head && !window.__jumping && e.boundingClientRect.top > 0) {
        const y = head.getBoundingClientRect().top + scrollY - 72
        const block = (ev) => ev.preventDefault()
        addEventListener('wheel', block, { passive: false })
        addEventListener('touchmove', block, { passive: false })
        if (window.__lenis) { window.__lenis.scrollTo(y, { duration: 0.45, force: true, lock: true }); setTimeout(() => window.__lenis.stop(), 460) }
        else scrollTo({ top: y, behavior: 'smooth' })
        setTimeout(() => {
          removeEventListener('wheel', block)
          removeEventListener('touchmove', block)
          if (window.__lenis) window.__lenis.start()
        }, 1100)
      }
      const t0 = performance.now(), ms = 900
      const tick = (now) => { const t = clamp((now - t0) / ms); set(t); if (t < 1) requestAnimationFrame(tick) }
      requestAnimationFrame(tick)
    }, { threshold: 0.35 })
    io.observe(root.querySelector('.dk-box'))
  }

  // Notes: pick a note; the checklist can be ticked
  const nt = root.querySelector('.nt')
  const items = [...nt.querySelectorAll('[data-note]')]
  const pages = [...nt.querySelectorAll('[data-page]')]
  const body = nt.querySelector('.nt-body')
  items.forEach((b) => b.addEventListener('click', () => {
    const i = +b.dataset.note
    items.forEach((x) => x.classList.toggle('is-on', x === b))
    pages.forEach((p) => p.classList.toggle('is-on', +p.dataset.page === i))
    body.scrollTop = 0
    nt.classList.add('is-reading')
  }))
  nt.querySelectorAll('.nt-ck li').forEach((li) => li.addEventListener('click', () => li.classList.toggle('is-done')))
  nt.querySelector('.nt-back').addEventListener('click', () => nt.classList.remove('is-reading'))

  // locked apps: an alert with the app's icon and a way to get in touch
  const veil = root.querySelector('.dk-veil')
  const alertIc = veil.querySelector('.dk-ic'), alertT = veil.querySelector('#dk-alert-t'), ok = veil.querySelector('.dk-alert-ok')
  let back = null
  const openAlert = (i, from) => {
    const app = root.querySelector(`.dk-app-btn[data-lock="${i}"]`)
    alertIc.style.setProperty('--c', app.style.getPropertyValue('--c'))
    alertIc.innerHTML = app.querySelector('.dk-ic').innerHTML
    alertT.textContent = `“${app.querySelector('.dk-tip').textContent}” can’t be opened yet.`
    veil.classList.add('is-on'); back = from; ok.focus({ preventScroll: true })
  }
  const closeAlert = () => { if (!veil.classList.contains('is-on')) return; veil.classList.remove('is-on'); back?.focus({ preventScroll: true }) }
  document.querySelectorAll('[data-lock]').forEach((b) => b.addEventListener('click', () => openAlert(+b.dataset.lock, b)))
  ok.addEventListener('click', closeAlert)
  veil.querySelector('a').addEventListener('click', closeAlert)
  veil.addEventListener('click', (e) => { if (e.target === veil) closeAlert() })

  // phones: Notes and the alert move into the home screen
  const pl = document.querySelector('[data-pl]')
  const desk = root.querySelector('.dk-in'), dock = root.querySelector('.dk-dock')
  const mq = matchMedia('(max-width: 900px)')
  const place = () => {
    if (!pl) return
    if (mq.matches) { pl.querySelector('.pl-slot').append(nt); pl.querySelector('.pl-scr').append(veil); nt.classList.remove('is-reading') }
    else { desk.insertBefore(nt, dock); desk.append(veil); pl.classList.remove('is-open') }
  }
  mq.addEventListener('change', place); place()
  if (pl) {
    pl.querySelectorAll('[data-open-notes]').forEach((b) => b.addEventListener('click', () => pl.classList.add('is-open')))
    nt.querySelector('.nt-close').addEventListener('click', () => { pl.classList.remove('is-open'); nt.classList.remove('is-reading') })
  }
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeAlert(); pl?.classList.remove('is-open') } })

  // the clocks
  const clocks = document.querySelectorAll('.dk-clock')
  const tick = () => {
    const d = new Date(), t = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    clocks.forEach((c) => { c.textContent = c.hasAttribute('data-short') ? t : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) + '  ' + t })
  }
  tick(); setInterval(tick, 20000)
})()
