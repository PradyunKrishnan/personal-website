// § 01 Projects (index only). Each project's frame starts with its demo window
// oversized and blurred inside it, so only a soft wash of the gradient shows,
// and the name huge and white in the middle with the tagline under it. The
// first time the frame is well in view it settles, once: the window pulls back
// to size and sharpens, and the name and tagline move up to the top left above
// the frame, turning black as they leave it. Then the demo plays. Scrolling
// back never reverses it. With reduced motion nothing here runs and the CSS
// shows every project finished.
;(() => {
  const section = document.querySelector('#projects[data-scenes]')
  if (!section || !window.gsap) return
  // the cards are only shown on phones; larger screens get the desktop (desk.js)
  if (matchMedia('(min-width: 901px)').matches) return
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x)
  const lerp = (a, b, t) => a + (b - a) * t
  // cubic-bezier(0.2, 0.8, 0.2, 1)
  const bez = (x) => {
    if (x <= 0) return 0
    if (x >= 1) return 1
    const f = (a, b, t) => 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t
    let lo = 0, hi = 1, t = x
    for (let i = 0; i < 22; i++) { t = (lo + hi) / 2; if (f(0.2, 0.2, t) < x) lo = t; else hi = t }
    return f(0.8, 1, t)
  }
  const ink = (k) => (k >= 1 ? '' : `color-mix(in oklch, #fff ${((1 - k) * 100).toFixed(1)}%, var(--foreground))`)

  section.classList.add('is-scene')
  const scenes = [...section.querySelectorAll('[data-proj]')].map((card) => ({
    card,
    cover: card.querySelector('.proj-cover'),
    win: card.querySelector('.proj-win'),
    name: card.querySelector('.proj-name'),
    desc: card.querySelector('.proj-desc'),
    foot: card.querySelector('.proj-foot'),
    frame: card.querySelector('iframe'),
    q: 0, done: false, going: false, started: false, m: null, seen: 0, playing: false, loaded: false,
  }))

  const send = (s, msg) => { try { s.frame.contentWindow.postMessage(msg, location.origin) } catch {} }
  // after the reveal: play while the frame is on screen, pause while it is away
  const sync = (s) => {
    if (!s.done || !s.loaded || s.manual) return
    const want = s.seen >= 0.25
    if (want === s.playing) return
    if (want && !s.started) { s.started = true; send(s, { demo: 'seek', v: 0 }) }
    send(s, { demo: want ? 'play' : 'pause' })
    s.playing = want
  }
  scenes.forEach((s) => {
    try { s.loaded = s.frame.contentDocument?.readyState === 'complete' && !!s.frame.contentDocument.getElementById('play') } catch {}
    s.frame.addEventListener('load', () => { s.loaded = true; s.playing = false; s.started = false; sync(s) })
  })

  // where the name and tagline start (over the middle of the frame), relative to where they end
  const measure = (s) => {
    const { cover, name, desc } = s
    const keep = [name.style.transform, desc.style.transform, name.style.fontSize, desc.style.fontSize]
    name.style.transform = desc.style.transform = name.style.fontSize = desc.style.fontSize = ''
    // the header keeps its finished height while the name is large, so a large name never pushes the frame down
    const head = name.parentElement
    head.style.height = ''
    const fr = cover.getBoundingClientRect(), nr = name.getBoundingClientRect(), tr = desc.getBoundingClientRect()
    head.style.height = head.offsetHeight + 'px'
    ;[name.style.transform, desc.style.transform, name.style.fontSize, desc.style.fontSize] = keep
    const ns = Math.max(1, Math.min((fr.width * 0.7) / nr.width, (fr.height * 0.34) / nr.height))
    const ts = Math.max(1, Math.min(1.25, (fr.width * 0.88) / tr.width))
    const gap = innerWidth < 760 ? 8 : 14
    const block = nr.height * ns + gap + tr.height * ts
    const top = fr.top + fr.height / 2 - block / 2, cx = fr.left + fr.width / 2
    s.m = {
      ns, ts, ftop: fr.top, nh: nr.height, th: tr.height,
      n: { dx: cx - (nr.width * ns) / 2 - nr.left, dy: top - nr.top, top: nr.top },
      t: { dx: cx - (tr.width * ts) / 2 - tr.left, dy: top + nr.height * ns + gap - tr.top, top: tr.top },
    }
  }

  const render = (s) => {
    if (!s.m) measure(s)
    const { m } = s, q = s.q, r = 1 - q
    // the window: pulls back from 1.6x and sharpens, a touch ahead of the name
    const e = clamp(q * 1.08)
    const z = lerp(1.6, 1, e), bl = 16 * Math.pow(1 - e, 1.1)
    s.win.style.transform = e >= 1 ? '' : `scale(${z.toFixed(4)})`
    s.win.style.filter = bl > 0.15 ? `blur(${bl.toFixed(2)}px) brightness(${lerp(0.72, 1, e).toFixed(3)})` : ''
    s.win.style.opacity = e >= 1 ? '' : lerp(0.35, 1, clamp((e - 0.15) / 0.6)).toFixed(3)
    // the name and tagline: from the middle of the frame up to the top left
    const ns = lerp(m.ns, 1, q), ts = lerp(m.ts, 1, q)
    // the size changes through font-size, not a scale transform, so the letters are drawn sharp at every size
    s.name.style.transform = q >= 1 ? '' : `translate(${(m.n.dx * r).toFixed(2)}px, ${(m.n.dy * r).toFixed(2)}px)`
    // a larger name pushes the tagline down in the page flow, so take that push back out
    s.desc.style.transform = q >= 1 ? '' : `translate(${(m.t.dx * r).toFixed(2)}px, ${(m.t.dy * r - m.nh * (ns - 1)).toFixed(2)}px)`
    s.name.style.fontSize = q >= 1 ? '' : `calc(var(--ne) * ${ns.toFixed(4)})`
    s.desc.style.fontSize = q >= 1 ? '' : `calc(var(--te) * ${ts.toFixed(4)})`
    // white over the frame, black once their middle has passed above its top edge
    const nmid = m.n.top + m.n.dy * r + (m.nh * ns) / 2, tmid = m.t.top + m.t.dy * r + (m.th * ts) / 2
    const nk = q >= 1 ? 1 : clamp((m.ftop - nmid) / 28 + 0.5), tk = q >= 1 ? 1 : clamp((m.ftop - tmid) / 20 + 0.5)
    s.name.style.setProperty('color', ink(nk), nk >= 1 ? '' : 'important')
    s.desc.style.setProperty('color', ink(tk), tk >= 1 ? '' : 'important')
    s.name.style.textShadow = nk < 1 ? `0 2px 28px rgb(0 0 0 / ${(0.22 * (1 - nk)).toFixed(3)})` : ''
    s.desc.style.textShadow = tk < 1 ? `0 1px 16px rgb(0 0 0 / ${(0.25 * (1 - tk)).toFixed(3)})` : ''
    const fo = clamp((q - 0.6) / 0.4)
    s.foot.style.opacity = fo >= 1 ? '' : fo.toFixed(3)
  }

  const reveal = (s, instant) => {
    if (s.done || s.going) return
    s.going = true
    measure(s)
    const end = () => {
      s.q = 1; render(s); s.done = true
      s.name.parentElement.style.height = ''
      ;[s.name, s.desc, s.win].forEach((el) => { el.style.willChange = 'auto'; el.style.transition = '' })
      s.cover.classList.add('is-ready')
      sync(s)
    }
    if (instant) return end()
    const o = { q: 0 }
    gsap.to(o, { q: 1, duration: 1.3, ease: bez, onUpdate: () => { s.q = o.q; render(s) }, onComplete: end })
  }

  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    const s = scenes.find((x) => x.cover === en.target)
    s.seen = en.isIntersecting ? en.intersectionRatio : 0
    if (!s.done) {
      // well in view: settle; already scrolled past (say, back from a project page): just be finished
      if (en.boundingClientRect.bottom < 0) reveal(s, true)
    }
    sync(s)
  }), { threshold: [0, 0.25, 0.6, 1] })

  // the reveal waits until the frame itself is centred on screen: its middle reaches the middle of the window.
  // ScrollTrigger is already kept in step with the smooth scrolling, so it fires at the right moment.
  const centred = () => scenes.forEach((s) => {
    // settle as soon as the whole frame is on screen (or, for a frame taller than the screen, once its top is near the top),
    // and right away if the page opens with it already in view
    if (window.ScrollTrigger) ScrollTrigger.create({
      trigger: s.cover, once: true, onEnter: () => reveal(s),
      start: () => {
        const top = s.cover.getBoundingClientRect().top + scrollY, h = s.cover.offsetHeight, vh = innerHeight
        // whichever comes first: the whole frame in view, or its top near the top of the screen
        return Math.min(top + h - vh * 0.96, top - vh * 0.45)
      },
    })
    else reveal(s, true)
  })
  scenes.forEach((s) => { s.name.style.transition = s.desc.style.transition = 'none'; render(s); io.observe(s.cover) })
  centred()
  // until it has played, the start state follows the layout
  const remeasure = () => scenes.forEach((s) => { if (!s.done && !s.going) { s.m = null; render(s) } })
  addEventListener('resize', remeasure, { passive: true })
  document.fonts?.ready.then(remeasure)
  if (window.ScrollTrigger) { ScrollTrigger.sort(); ScrollTrigger.refresh() }
})()
