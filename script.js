// Email links: the address is never written in the page, so bots that scrape
// HTML for addresses don't find it. It is put together only when someone
// clicks, taps or presses Enter on a contact link.
// It runs first so a later error can't break the Contact links.
;(function mail() {
  const parts = ['moc.liamg', 'nuydarp.nanhsirk'] // reversed: domain, name
  const address = () => `${parts[1].split('').reverse().join('')}@${parts[0].split('').reverse().join('')}`
  // A contact link opens the mail app and also copies the address, with a small note saying so,
  // because many browsers have no mail app set and the click would otherwise seem to do nothing.
  // It must not scroll the page to the footer either, so it stops the smooth-scroll anchor handling.
  let note = null, hide = 0
  const tell = (text) => {
    if (!note) {
      note = document.createElement('div')
      note.className = 'mail-note'
      note.setAttribute('role', 'status')
      document.body.append(note)
    }
    note.textContent = text
    note.classList.add('on')
    clearTimeout(hide)
    hide = setTimeout(() => note.classList.remove('on'), 3200)
  }
  document.querySelectorAll('[data-mail]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault()
      e.stopImmediatePropagation()
      const a = address()
      try { navigator.clipboard?.writeText(a).then(() => tell(`${a} copied. Your mail app should open too.`), () => tell(a)) } catch { tell(a) }
      location.href = `mailto:${a}`
    })
  })
})()

// Theme toggle + interactive halftone portrait. The halftone sampler is
// adapted from cali.so's components/halftone-portrait.tsx (MIT).

;(function themeMenu() {
  // Theme menu in the top bar: Black (default) or Blue
  const menu = document.querySelector('[data-theme-menu]')
  if (!menu) return
  const root = document.documentElement
  const button = menu.querySelector('.theme-pill')
  const pop = menu.querySelector('.theme-pop')
  const items = [...pop.querySelectorAll('[role="menuitemradio"]')]
  const themes = items.map((i) => i.dataset.theme)
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  const current = () => themes.find((t) => root.classList.contains(t)) || 'mono'
  const mark = () => {
    const t = current()
    items.forEach((i) => i.setAttribute('aria-checked', String(i.dataset.theme === t)))
    button.dataset.theme = t
  }
  function apply(theme) {
    if (theme === current()) return
    const swap = () => {
      root.classList.add('theme-switching')
      themes.forEach((t) => root.classList.toggle(t, t === theme && theme !== 'mono'))
      try { localStorage.setItem('site-theme', theme) } catch {}
      mark()
      requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-switching')))
    }
    // the new ink wipes across on a diagonal
    if (document.startViewTransition && !still()) document.startViewTransition(swap)
    else swap()
  }
  const open = (on, focus) => {
    pop.hidden = !on
    button.setAttribute('aria-expanded', String(on))
    menu.classList.toggle('is-open', on)
    if (on && focus) (items.find((i) => i.getAttribute('aria-checked') === 'true') || items[0]).focus()
  }
  button.addEventListener('click', (e) => open(pop.hidden, e.detail === 0))
  items.forEach((i) => i.addEventListener('click', () => {
    apply(i.dataset.theme)
    open(false)
    button.focus()
  }))
  pop.addEventListener('keydown', (e) => {
    const k = items.indexOf(document.activeElement)
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      items[(k + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus()
    }
  })
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !pop.hidden) {
      open(false)
      button.focus()
    }
  })
  addEventListener('pointerdown', (e) => !menu.contains(e.target) && open(false))
  mark()
})()


document.querySelectorAll('[data-year]').forEach((el) => {
  el.textContent = new Date().getFullYear()
})

// Top bar menus (Contents, and the languages I speak): one open at a time,
// closed by a pick, Escape, or a click anywhere else.
;(function menus() {
  const buttons = [...document.querySelectorAll('[data-menu]')]
  const panel = (b) => document.getElementById(b.getAttribute('aria-controls'))
  const set = (button, open) => {
    button.setAttribute('aria-expanded', String(open))
    panel(button).hidden = !open
  }
  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      const open = panel(button).hidden
      buttons.forEach((b) => set(b, false))
      set(button, open)
    })
    panel(button).addEventListener('click', (e) => {
      if (e.target.closest('a')) set(button, false)
    })
  })
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return
    const open = buttons.find((b) => !panel(b).hidden)
    if (open) {
      set(open, false)
      open.focus()
    }
  })
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.menu')) buttons.forEach((b) => set(b, false))
  })
  // touch screens: iOS Safari doesn't always send a click for a tap on plain
  // page content, so close on the touch itself; and close once the visitor
  // scrolls away, so an open panel doesn't ride along over the page
  if (matchMedia('(hover: none)').matches) {
    const closeAll = () => buttons.forEach((b) => !panel(b).hidden && set(b, false))
    document.addEventListener('pointerdown', (e) => {
      if (!e.target.closest('.menu')) closeAll()
    }, { passive: true })
    let openedAt = 0
    buttons.forEach((b) => b.addEventListener('click', () => { openedAt = scrollY }))
    addEventListener('scroll', () => {
      if (Math.abs(scrollY - openedAt) > 24) closeAll()
    }, { passive: true })
  }
})()

// The languages pill says hello in the next language each time the visitor
// scrolls into a different section of the page.
;(function greeting() {
  const button = document.querySelector('[data-greetings]')
  const sections = document.querySelectorAll('main > header[id], main > section[id]')
  if (!button || !sections.length) return
  const word = button.querySelector('[data-greeting]')
  const words = button.dataset.greetings.split('|')
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  let i = 0
  let current = null
  // on a small phone the pill has a fixed width; a word too long for it
  // (ನಮಸ್ಕಾರ) is set a little smaller rather than pushing the bar about
  function fit() {
    word.style.fontSize = ''
    const cs = getComputedStyle(button)
    const room = button.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
    const need = word.scrollWidth
    if (need > room && room > 0) word.style.fontSize = `${Math.floor((room / need) * 100) / 100}em`
  }
  fit()
  matchMedia('(max-width: 420px)').addEventListener('change', fit)
  // each section has its own greeting, so the top of the page always says Hello
  function swap(to) {
    if (to === i) return
    i = to
    const set = (w) => {
      word.replaceChildren(rollText(w))
      fit()
    }
    if (still) return set(words[i])
    word.dataset.out = ''
    setTimeout(() => {
      set(words[i])
      delete word.dataset.out
    }, 220)
  }
  // the current section is the last one whose top has passed 40% of the
  // way down the screen
  function check() {
    const line = innerHeight * 0.4
    let now = sections[0]
    sections.forEach((s) => {
      if (s.getBoundingClientRect().top <= line) now = s
    })
    if (now !== current) {
      swap([...sections].indexOf(now) % words.length)
      current = now
    }
  }
  let queued = false
  addEventListener(
    'scroll',
    () => {
      if (queued) return
      queued = true
      requestAnimationFrame(() => {
        queued = false
        check()
      })
    },
    { passive: true },
  )
  check()
})()

// "lawyer" opens a one-line note beneath it.
// Hovering shows it too; a click keeps it open until clicked again.
document.querySelectorAll('.reveal').forEach((button) => {
  const note = document.getElementById(button.getAttribute('aria-controls'))
  let pinned = false
  const set = (open) => {
    button.setAttribute('aria-expanded', String(open))
    note.toggleAttribute('data-open', open)
  }
  button.addEventListener('click', () => {
    pinned = !pinned
    set(pinned)
  })
  button.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && set(true))
  button.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && !pinned && set(false))
})

// Typed list: each item is written out, then struck through in red, then
// the next begins. Plays once per visit; reduced motion shows the result.
;(function typed() {
  const root = document.querySelector('[data-typed]')
  if (!root) return
  const out = root.querySelector('[data-typed-out]')
  const items = [...root.querySelector('[data-typed-items]').content.children].map((el) =>
    el.textContent.trim(),
  )
  const { lead = '', close = '', end = '' } = root.dataset
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const wait = (ms) => new Promise((r) => setTimeout(r, ms))
  const span = (cls, text = '') => Object.assign(document.createElement('span'), { className: cls, textContent: text })

  // "curious" and "creative" become underlined words; hovering or clicking
  // one shows what drives it, in a line beneath
  // (declared before the reduced-motion branch below, which uses it)
  const NOTES = { curious: 'Curiosity drives me to consume.', creative: 'Creativity drives me to create.' }

  // the finished paragraph in one go; the mock calls this after its code intro
  window.__finishTyped = finish
  if (still) return finish()
  function finish() {
    out.append(lead)
    items.forEach((text, i) => {
      const s = span('typed-item', text)
      s.dataset.struck = ''
      out.append(s)
      if (i === items.length - 2) {
        const a = span('typed-item', 'and')
        a.dataset.struck = ''
        out.append(' ', a, ' ')
      } else out.append(i < items.length - 1 ? ', ' : '.')
    })
    const e = span('typed-end', end)
    out.append(span('typed-close', close + ' '), e)
    words(e)
  }

  function words(e) {
    const note = document.getElementById('am-note')
    if (!note) return
    const text = note.querySelector('span')
    let pinned = null
    const show = (b) => {
      text.textContent = NOTES[b.textContent]
      // sit directly beneath the word it belongs to
      note.style.setProperty('--nx', `${b.offsetLeft}px`)
      note.style.setProperty('--ny', `${b.offsetTop + b.offsetHeight}px`)
      note.toggleAttribute('data-open', true)
      e.querySelectorAll('.reveal').forEach((x) => x.setAttribute('aria-expanded', String(x === b)))
    }
    const hide = () => {
      if (pinned) return show(pinned)
      note.removeAttribute('data-open')
      e.querySelectorAll('.reveal').forEach((x) => x.setAttribute('aria-expanded', 'false'))
    }
    e.textContent = ''
    end.split(/(curious|creative)/).forEach((part) => {
      if (!NOTES[part]) return part && e.append(part)
      const b = Object.assign(document.createElement('button'), { type: 'button', className: 'reveal', textContent: part })
      b.setAttribute('aria-expanded', 'false')
      b.setAttribute('aria-controls', 'am-note')
      b.addEventListener('mouseenter', () => show(b))
      b.addEventListener('mouseleave', hide)
      b.addEventListener('focus', () => show(b))
      b.addEventListener('blur', hide)
      b.addEventListener('click', () => {
        pinned = pinned === b ? null : b
        pinned ? show(b) : hide()
      })
      e.append(b)
    })
    // the line sits right after the full stop
    e.append(note)
  }

  // a quick typewriter rhythm: uneven keystrokes, a short beat after punctuation
  async function type(target, text, fast = false) {
    for (const ch of text) {
      target.textContent += ch
      await wait(/[.,…]/.test(ch) ? (fast ? 110 : 220) : (fast ? 30 : 35) + Math.random() * (fast ? 26 : 45))
    }
  }

  async function run() {
    const caret = span('typed-caret')
    const head = span('')
    out.append(head, caret)
    await type(head, lead, true)
    // write the whole list quickly first…
    const written = []
    for (const [i, text] of items.entries()) {
      const s = span('typed-item')
      out.insertBefore(s, caret)
      await type(s, text, true)
      written.push(s)
      if (i === items.length - 2) {
        // "and" is part of the list, so it gets struck through with the rest
        out.insertBefore(document.createTextNode(' '), caret)
        const a = span('typed-item')
        out.insertBefore(a, caret)
        await type(a, 'and', true)
        written.push(a)
        out.insertBefore(document.createTextNode(' '), caret)
      } else out.insertBefore(document.createTextNode(i < items.length - 1 ? ', ' : '.'), caret)
      await wait(60)
    }
    // …then the red line runs through them all, one after another
    await wait(450)
    for (const s of written) {
      s.dataset.struck = ''
      await wait(150)
    }
    await wait(550)
    const c = span('typed-close')
    out.insertBefore(c, caret)
    await type(c, close)
    await wait(700)
    out.insertBefore(document.createTextNode(' '), caret)
    const e = span('typed-end')
    out.insertBefore(e, caret)
    await type(e, end)
    words(e)
    await wait(1200)
    caret.remove()
  }

  // in this mock the opening starts it, once the name has reached the corner
  window.__startTyped = run
  if (false) new IntersectionObserver(
    (entries, io) => {
      if (!entries[0].isIntersecting) return
      io.disconnect()
      run()
    },
    { threshold: 0.6 },
  ).observe(root)
})()

// The Film Roll. Each roll's photo list becomes strips of five negatives
// (leader first, unexposed frames at the end) that unspool as they scroll
// into view. Scratching a frame wipes the negative off to reveal the print,
// and once most of it is gone the frame develops. Pressing a frame opens
// the viewer: the whole roll, one large frame at a time, still scratchable.
// Developed frames last for this visit only.
;(function filmRoll() {
  const rolls = [...document.querySelectorAll('[data-roll]')]
  if (!rolls.length) return
  // frames per strip: two on phones, so each photo is big enough to see and scratch
  const phoneRoll = matchMedia('(max-width: 759px)').matches
  const PER = phoneRoll ? 2 : 5
  const MASK_W = 300 // each frame's scratch mask, shared by all its views
  const MASK_H = 200
  const DEVELOP_AT = 0.6 // fraction scratched before a frame develops
  const TILTS = [-0.25, 0.3, -0.15, 0.2, -0.3] // deg, per strip
  const NUDGES = [-14, 10, -6, 14, -10] // px, per strip
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const dpr = Math.min(2, devicePixelRatio || 1)
  const hint = document.querySelector('[data-film-hint]')
  // phones: say how to develop a photo with a finger
  if (hint && matchMedia('(hover: none)').matches) hint.textContent = 'Tip: tap a photo, then rub it with your finger to develop it'
  const el = (tag, cls) => Object.assign(document.createElement(tag), cls ? { className: cls } : {})

  // ---- frames, their masks and every view of them ----

  function makeFrame(img) {
    const mask = el('canvas')
    mask.width = MASK_W
    mask.height = MASK_H
    const frame = {
      // the page lists photos as data-src, so none download until needed
      src: img.dataset.src || img.getAttribute('src'),
      caption: img.dataset.caption || '',
      alt: img.getAttribute('alt') || '',
      img: new Image(),
      mask,
      mctx: mask.getContext('2d', { willReadFrequently: true }),
      views: [],
      developed: false,
      strokes: 0,
    }
    frame.img.onload = () => frame.views.forEach(render)
    // the full photo for scratching loads only when its roll nears the screen
    // (see the observer below), not with the page
    return frame
  }

  // draw the photo, then cut away whatever has been scratched
  function render(view) {
    const { frame, canvas } = view
    if (frame.developed || !frame.img.naturalWidth) return
    const w = view.el.clientWidth
    const h = view.el.clientHeight
    if (!w) return
    if (canvas.width !== Math.round(w * dpr)) {
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
    }
    const ctx = canvas.getContext('2d')
    const { naturalWidth: iw, naturalHeight: ih } = frame.img
    const s = Math.max(canvas.width / iw, canvas.height / ih)
    ctx.globalCompositeOperation = 'source-over'
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(frame.img, (canvas.width - iw * s) / 2, (canvas.height - ih * s) / 2, iw * s, ih * s)
    ctx.globalCompositeOperation = 'destination-out'
    ctx.drawImage(frame.mask, 0, 0, canvas.width, canvas.height)
  }

  // a soft round brush, in mask coordinates (0–1 across the frame)
  function stamp(frame, nx, ny) {
    const x = nx * MASK_W
    const y = ny * MASK_H
    const r = MASK_W * 0.085
    const g = frame.mctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, 'rgba(0,0,0,1)')
    g.addColorStop(0.6, 'rgba(0,0,0,0.92)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    frame.mctx.fillStyle = g
    frame.mctx.fillRect(x - r, y - r, r * 2, r * 2)
  }

  function scratched(frame) {
    const data = frame.mctx.getImageData(0, 0, MASK_W, MASK_H).data
    let hit = 0
    let total = 0
    for (let i = 3; i < data.length; i += 16) {
      total++
      if (data[i] > 110) hit++
    }
    return hit / total
  }

  function develop(frame) {
    if (frame.developed) return
    frame.developed = true
    frame.views.forEach((v) => (v.el.dataset.developed = ''))
    frame.roll.refresh()
    viewer.refresh()
  }

  function makeView(frame, { label, number, large } = {}) {
    const view = { frame, el: el('button', 'frame'), canvas: el('canvas') }
    view.el.type = 'button'
    if (label) view.el.setAttribute('aria-label', label)
    const img = el('img')
    img.alt = ''
    img.draggable = false
    img.decoding = 'async'
    if (!large) img.loading = 'lazy'
    img.src = frame.src
    view.canvas.setAttribute('aria-hidden', 'true')
    view.el.append(img, view.canvas)
    if (number) {
      const no = el('span', 'frame-no')
      no.setAttribute('aria-hidden', 'true')
      no.textContent = `→ ${number}A`
      view.el.append(no)
    }
    if (frame.developed) view.el.dataset.developed = ''
    frame.views.push(view)
    view.ro = new ResizeObserver(() => render(view))
    view.ro.observe(view.el)
    return view
  }

  // drag to scratch; a press without dragging (or Enter/Space) calls onPress
  function wire(view, onPress) {
    const { el: node, frame } = view
    let down = null
    let last = null
    let moved = false
    let swallowClick = false
    const at = (e) => {
      const r = node.getBoundingClientRect()
      return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, cx: e.clientX, cy: e.clientY }
    }
    node.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return
      down = last = at(e)
      moved = false
      node.setPointerCapture(e.pointerId)
    })
    node.addEventListener('pointermove', (e) => {
      if (!down || frame.developed) return
      const p = at(e)
      if (!moved) {
        if (Math.hypot(p.cx - down.cx, p.cy - down.cy) < 5) return
        moved = true
        hint?.setAttribute('data-gone', '')
        stamp(frame, down.x, down.y)
      }
      const steps = Math.max(1, Math.ceil((Math.hypot(p.x - last.x, p.y - last.y) * MASK_W) / 6))
      for (let i = 1; i <= steps; i++) stamp(frame, last.x + ((p.x - last.x) * i) / steps, last.y + ((p.y - last.y) * i) / steps)
      last = p
      frame.views.forEach(render)
      if (++frame.strokes % 6 === 0 && scratched(frame) > DEVELOP_AT) develop(frame)
    })
    const up = () => {
      if (!down) return
      down = null
      if (moved) {
        swallowClick = true
        if (scratched(frame) > DEVELOP_AT) develop(frame)
      }
    }
    node.addEventListener('pointerup', up)
    node.addEventListener('pointercancel', () => (down = null))
    node.addEventListener('click', () => {
      if (swallowClick) return (swallowClick = false)
      onPress?.()
    })
  }

  // ---- rolls and strips ----

  const strips = []

  rolls.forEach((root) => {
    const imgs = [...root.querySelectorAll(':scope > img')]
    const title = root.dataset.title || 'Roll'
    const stock = root.dataset.stock || ''
    const roll = { frames: imgs.map(makeFrame), title }
    imgs.forEach((img) => img.remove())
    roll.frames.forEach((f) => (f.roll = roll))

    const head = el('div', 'roll-head')
    const h = el('h3', 'roll-title')
    h.textContent = title
    const meta = el('span', 'roll-meta')
    meta.textContent = [stock, root.dataset.camera, root.dataset.shot].filter(Boolean).join(' · ')
    const all = el('button', 'develop-all')
    all.type = 'button'
    all.textContent = 'Develop all'
    all.setAttribute('aria-label', `Develop every frame of ${title}`)
    all.addEventListener('click', () => roll.frames.forEach((f, i) => setTimeout(() => develop(f), still ? 0 : i * 70)))
    head.append(h, meta, all)
    root.append(head)
    roll.refresh = () => (all.hidden = roll.frames.every((f) => f.developed))
    new IntersectionObserver(
      ([e], io) => {
        if (!e.isIntersecting) return
        io.disconnect()
        roll.frames.forEach((f) => (f.img.src = f.src))
      },
      { rootMargin: '800px 0px' },
    ).observe(root)

    // leader, the photos, then plain film base to the end of the last strip,
    // so the roll ends the way it begins
    const cells = ['leader', ...roll.frames]
    while (cells.length % PER) cells.push('leader')
    for (let s = 0; s < cells.length / PER; s++) {
      const strip = el('div', 'strip')
      const k = strips.length
      // phones: straight strips that run the full width; larger screens keep the loose, hand-laid look
      if (!phoneRoll) {
        strip.style.setProperty('--tilt', `${TILTS[k % TILTS.length]}deg`)
        strip.style.marginLeft = `${NUDGES[k % NUDGES.length]}px`
      }
      const edge = el('span', 'strip-edge')
      edge.setAttribute('aria-hidden', 'true')
      edge.textContent = Array(14).fill(stock.toUpperCase()).join('      ')
      strip.append(edge)
      cells.slice(s * PER, s * PER + PER).forEach((cell) => {
        if (typeof cell === 'string') {
          const blank = el('div', `frame frame-${cell}`)
          blank.setAttribute('aria-hidden', 'true')
          return strip.append(blank)
        }
        const i = roll.frames.indexOf(cell)
        const view = makeView(cell, { number: i + 1, label: `Open frame ${i + 1} of ${title}${cell.alt ? `: ${cell.alt}` : ''}` })
        wire(view, () => viewer.open(roll, i, view.el))
        strip.append(view.el)
      })
      root.append(strip)
      strips.push(strip)
    }
  })

  // ---- unspooling: each strip wipes in from the left as it scrolls up ----

  let queued = false
  function unspool() {
    queued = false
    const vh = innerHeight
    strips.forEach((strip) => {
      const t = still ? 1 : Math.min(1, Math.max(0, (vh * 0.96 - strip.getBoundingClientRect().top) / (vh * 0.42)))
      const eased = t * t * (3 - 2 * t)
      strip.style.setProperty('--unspool', eased.toFixed(3))
    })
  }
  const queue = () => {
    if (!queued) {
      queued = true
      requestAnimationFrame(unspool)
    }
  }
  addEventListener('scroll', queue, { passive: true })
  addEventListener('resize', queue)
  unspool()

  // ---- the viewer ----

  const viewer = (() => {
    const box = document.querySelector('[data-viewer]')
    const stage = box.querySelector('[data-viewer-strip]')
    const count = box.querySelector('[data-viewer-count]')
    const caption = box.querySelector('[data-viewer-caption]')
    const prev = box.querySelector('[data-viewer-prev]')
    const next = box.querySelector('[data-viewer-next]')
    const devBtn = box.querySelector('[data-viewer-develop]')
    const closeBtn = box.querySelector('[data-viewer-close]')
    let roll = null
    let index = 0
    let big = null
    let origin = null
    let closing = false

    // transform that puts the large frame exactly over a small one
    function over(small, large) {
      const s = small.width / large.width
      const dx = small.left + small.width / 2 - (large.left + large.width / 2)
      const dy = small.top + small.height / 2 - (large.top + large.height / 2)
      return `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${s.toFixed(4)})`
    }

    function show() {
      const frame = roll.frames[index]
      if (big) {
        big.ro.disconnect()
        big.frame.views.splice(big.frame.views.indexOf(big), 1)
      }
      stage.textContent = ''
      big = makeView(frame, { large: true, label: `Frame ${index + 1}${frame.alt ? `, ${frame.alt}` : ''}, scratch to develop` })
      big.el.tabIndex = -1
      wire(big, null)
      stage.append(big.el)
      count.textContent = `${index + 1} of ${roll.frames.length}`
      caption.textContent = frame.caption
      prev.disabled = index === 0
      next.disabled = index === roll.frames.length - 1
      refresh()
      requestAnimationFrame(() => render(big))
    }

    function refresh() {
      if (roll) devBtn.hidden = roll.frames[index].developed
    }

    function open(r, i, from) {
      roll = r
      index = i
      origin = from
      box.hidden = false
      show()
      if (!still && from) {
        stage.animate([{ transform: over(from.getBoundingClientRect(), big.el.getBoundingClientRect()) }, { transform: 'none' }], {
          duration: 560,
          easing: 'cubic-bezier(.2,.8,.2,1)',
        })
        box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320 })
      }
      closeBtn.focus({ preventScroll: true })
    }

    // shrinks back into its frame in the strip, if that's on screen
    function close() {
      if (box.hidden || closing) return
      const home = roll.frames[index].views[0]?.el
      const rect = home?.getBoundingClientRect()
      const done = () => {
        box.hidden = true
        closing = false
        box.getAnimations().forEach((a) => a.cancel())
        stage.getAnimations().forEach((a) => a.cancel())
        ;(home || origin)?.focus({ preventScroll: true })
      }
      if (still || !rect || rect.bottom < 0 || rect.top > innerHeight) return done()
      closing = true
      stage.animate([{ transform: 'none' }, { transform: over(rect, big.el.getBoundingClientRect()) }], {
        duration: 420,
        easing: 'cubic-bezier(.5,0,.75,.4)',
        fill: 'forwards',
      })
      box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, fill: 'forwards' }).onfinish = done
    }

    prev.addEventListener('click', () => index > 0 && (index--, show()))
    next.addEventListener('click', () => index < roll.frames.length - 1 && (index++, show()))
    devBtn.addEventListener('click', () => develop(roll.frames[index]))
    closeBtn.addEventListener('click', close)
    box.addEventListener('click', (e) => e.target === box && close())
    document.addEventListener('keydown', (e) => {
      if (box.hidden) return
      if (e.key === 'Escape') close()
      else if (e.key === 'ArrowLeft') prev.click()
      else if (e.key === 'ArrowRight') next.click()
      else if (e.key === 'Tab') {
        // keep focus inside the viewer
        const items = [...box.querySelectorAll('button:not([disabled]):not([hidden])')].filter((b) => b.tabIndex >= 0)
        const first = items[0]
        const last = items[items.length - 1]
        if (e.shiftKey && document.activeElement === first) (e.preventDefault(), last.focus())
        else if (!e.shiftKey && document.activeElement === last) (e.preventDefault(), first.focus())
      }
    })

    return { open, refresh }
  })()
})()

;(function halftone() {
  const wrapper = document.querySelector('[data-halftone]')
  if (!wrapper) return
  const canvas = wrapper.querySelector('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const CELL = 2 // CSS px between dot centers on the full-size (desktop) portrait
  const DOTS = 190 // dots across: smaller portraits use a finer grid, so a phone
  // shows the same detail as the desktop instead of fewer, bigger dots
  const EDGE_FADE = 0.1 // fraction of each edge where dots taper out
  const RADIUS = 110 // pointer influence radius
  const SWELL = 0.45 // extra dot growth right under the pointer
  const PUSH = 7 // how far dots are pushed away from the pointer (CSS px)

  const src = wrapper.dataset.src
  const initials = wrapper.dataset.initials || '?'
  const interactive =
    matchMedia('(hover: hover) and (pointer: fine)').matches &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches

  let cssW = 0
  let cssH = 0
  let cells = []
  let cell = CELL
  let source = null
  let raf = 0
  const pointer = { x: -1e4, y: -1e4 }
  const target = { x: -1e4, y: -1e4 }

  const ink = () => getComputedStyle(document.documentElement).getPropertyValue('--foreground').trim()

  // No photo yet: print the initials as a stand-in so the layout still works.
  function initialsSource() {
    const off = document.createElement('canvas')
    off.width = off.height = 400
    const o = off.getContext('2d')
    const g = o.createRadialGradient(200, 200, 40, 200, 200, 200)
    g.addColorStop(0, '#444')
    g.addColorStop(1, '#fff')
    o.fillStyle = g
    o.fillRect(0, 0, 400, 400)
    o.fillStyle = '#000'
    o.font = '600 190px Geist, system-ui, sans-serif'
    o.textAlign = 'center'
    o.textBaseline = 'middle'
    o.fillText(initials, 200, 214)
    return off
  }

  function build() {
    if (!source || cssW < 4) return
    cell = Math.min(CELL, Math.max(1, cssW / DOTS))
    const cols = Math.max(1, Math.round(cssW / cell))
    const rows = Math.max(1, Math.round(cssH / cell))
    const off = document.createElement('canvas')
    off.width = cols
    off.height = rows
    const o = off.getContext('2d', { willReadFrequently: true })
    const sw = source.naturalWidth || source.width
    const sh = source.naturalHeight || source.height
    // framing, set on the portrait in the HTML: data-zoom below 1 zooms out
    // (the white ground drops out), data-focus-x centres the face, and
    // data-anchor="bottom" keeps the shoulders running off the bottom edge
    const zoom = parseFloat(wrapper.dataset.zoom) || 1
    const focusX = parseFloat(wrapper.dataset.focusX) || 0.5
    const scale = Math.max(cols / sw, rows / sh) * zoom
    o.fillStyle = '#fff'
    o.fillRect(0, 0, cols, rows)
    o.filter = 'contrast(1.15)'
    const dx = cols / 2 - sw * scale * focusX
    const dy = wrapper.dataset.anchor === 'bottom' ? rows - sh * scale : (rows - sh * scale) / 2
    o.drawImage(source, dx, dy, sw * scale, sh * scale)
    const data = o.getImageData(0, 0, cols, rows).data
    const radial = 'radial' in wrapper.dataset

    const lums = new Float32Array(cols * rows)
    for (let i = 0; i < lums.length; i++) {
      const j = i * 4
      lums[i] = (0.2126 * data[j] + 0.7152 * data[j + 1] + 0.0722 * data[j + 2]) / 255
    }
    // sharpen (unsharp mask): shrinking the photo to the dot grid softens
    // edges, so push each dot away from its neighbours' average. This keeps
    // the glasses, eyes and hair crisp.
    const blur = new Float32Array(lums.length)
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let sum = 0
        let n = 0
        for (let a = -1; a <= 1; a++) {
          for (let b = -1; b <= 1; b++) {
            const rr = r + a
            const cc = c + b
            if (rr < 0 || rr >= rows || cc < 0 || cc >= cols) continue
            sum += lums[rr * cols + cc]
            n++
          }
        }
        blur[r * cols + c] = sum / n
      }
    }
    for (let i = 0; i < lums.length; i++) lums[i] = Math.min(1, Math.max(0, lums[i] + 0.9 * (lums[i] - blur[i])))
    // stretch contrast between the 5th and 95th percentile
    const sorted = Float32Array.from(lums).sort()
    const lo = sorted[Math.floor(sorted.length * 0.05)]
    const hi = sorted[Math.floor(sorted.length * 0.95)]
    const range = Math.max(0.05, hi - lo)

    cells = []
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const lum = Math.min(1, Math.max(0, (lums[r * cols + c] - lo) / range))
        // ink ∝ darkness; a white background drops out
        const tone = lum > 0.93 ? 0 : Math.pow(1 - lum, 0.95)
        if (tone < 0.06) continue
        const x = (c + 0.5) * cell
        const y = (r + 0.5) * cell
        const fx = Math.min(x, cssW - x) / (cssW * EDGE_FADE)
        const fy = (cssH - y) / (cssH * EDGE_FADE)
        let edge = Math.min(1, fx, fy)
        // data-radial: dots thin out towards a circle, so the shoulders melt
        // away instead of ending at a hard edge
        if (radial) {
          const d = Math.hypot(x - cssW / 2, y - cssH / 2) / (cssW / 2)
          edge = Math.min(edge, Math.max(0, (0.98 - d) / 0.3))
        }
        if (edge <= 0) continue
        cells.push({ x, y, tone: tone * edge })
      }
    }
  }

  function draw() {
    const dpr = devicePixelRatio || 1
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, cssW, cssH)
    ctx.fillStyle = ink()
    const maxR = cell * 0.52
    ctx.beginPath()
    for (const p of cells) {
      let { x, y } = p
      let r = p.tone * maxR
      const dx = x - pointer.x
      const dy = y - pointer.y
      const d = Math.hypot(dx, dy)
      if (d < RADIUS) {
        const t = 1 - d / RADIUS
        const fall = t * t * (3 - 2 * t)
        r *= 1 + SWELL * fall
        const push = (PUSH * fall) / (d || 1)
        x += dx * push
        y += dy * push
      }
      if (r < 0.3) continue
      ctx.moveTo(x + r, y)
      ctx.arc(x, y, r, 0, Math.PI * 2)
    }
    ctx.fill()
    if (cells.length) wrapper.dataset.ready = ''
  }

  function tick() {
    raf = 0
    const dx = target.x - pointer.x
    const dy = target.y - pointer.y
    pointer.x += dx * 0.16
    pointer.y += dy * 0.16
    draw()
    if (Math.hypot(dx, dy) > 0.5) raf = requestAnimationFrame(tick)
  }
  const wake = () => {
    if (!raf) raf = requestAnimationFrame(tick)
  }

  // layout size, not the on-screen size: the opening scales the portrait
  // with a transform while it grows, and the dots shouldn't be rebuilt for that
  function layout() {
    cssW = canvas.offsetWidth
    cssH = canvas.offsetHeight
    const dpr = devicePixelRatio || 1
    canvas.width = Math.round(cssW * dpr)
    canvas.height = Math.round(cssH * dpr)
    build()
    draw()
  }

  if (interactive) {
    canvas.addEventListener('pointermove', (e) => {
      const rect = canvas.getBoundingClientRect()
      const k = cssW / rect.width
      target.x = (e.clientX - rect.left) * k
      target.y = (e.clientY - rect.top) * k
      // entering from outside: start near the pointer instead of easing
      // in from far away, so the face reacts right away
      if (pointer.x < -1e3) {
        pointer.x = target.x + (target.x < cssW / 2 ? -40 : 40)
        pointer.y = target.y
      }
      wake()
    })
    canvas.addEventListener('pointerleave', () => {
      target.x = target.y = -1e4
      wake()
    })
  }

  // touch screens: the face still moves. A soft "pointer" drifts slowly across
  // it in a loose figure of eight, and a finger on the portrait takes over.
  if (!interactive && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let visible = false
    let finger = 0
    const t0 = performance.now()
    const drift = (now) => {
      if (!visible) return
      if (now - finger > 1600 && cssW) {
        const t = (now - t0) / 1000
        target.x = cssW * (0.5 + 0.28 * Math.sin(t * 0.55))
        target.y = cssH * (0.45 + 0.2 * Math.sin(t * 1.1))
        if (pointer.x < -1e3) {
          pointer.x = target.x
          pointer.y = target.y
        }
        wake()
      }
      requestAnimationFrame(drift)
    }
    new IntersectionObserver(([e]) => {
      const was = visible
      visible = e.isIntersecting
      if (visible && !was) requestAnimationFrame(drift)
    }).observe(canvas)
    const touch = (e) => {
      const t = e.touches[0]
      if (!t) return
      const rect = canvas.getBoundingClientRect()
      const k = cssW / rect.width
      target.x = (t.clientX - rect.left) * k
      target.y = (t.clientY - rect.top) * k
      finger = performance.now()
      wake()
    }
    canvas.addEventListener('touchstart', touch, { passive: true })
    canvas.addEventListener('touchmove', touch, { passive: true })
  }

  new ResizeObserver(layout).observe(canvas)
  // redraw in the new ink when the theme flips
  new MutationObserver(draw).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class'],
  })

  function useSource(s) {
    source = s
    try {
      build()
    } catch {
      // opened straight from disk (file://), the browser blocks reading
      // the photo's pixels; fall back to the initials until it's served
      source = initialsSource()
      build()
    }
    draw()
  }

  // the initials stand-in is drawn in Geist; rebuild once the font is in
  document.fonts?.ready.then(() => {
    if (source && !source.naturalWidth) useSource(initialsSource())
  })

  if (src) {
    const img = new Image()
    img.onload = () => useSource(img)
    img.onerror = () => useSource(initialsSource())
    img.src = src
  } else {
    useSource(initialsSource())
  }
})()

// ── Version one motion: smooth scrolling, rolling tab labels, titles that
// write themselves in, stacking build cards, and the view switch ─────────

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches

// Lenis: subtle smooth scrolling, kept in step with GSAP's ScrollTrigger
;(function smoothScroll() {
  // project pages scroll natively: their live demo sits in an iframe, and plain
  // scrolling (and the browser's swipe-back) feels best there
  if (reducedMotion || !window.Lenis || document.querySelector('.work-page')) return
  const lenis = new Lenis({ lerp: 0.13, wheelMultiplier: 1, anchors: { offset: -80 }, allowNestedScroll: true })
  document.documentElement.classList.add('has-lenis')
  window.__lenis = lenis
  // the landing keeps the slower, softer glide; from Projects on, the scroll catches up faster
  const projects = document.getElementById('projects')
  if (projects) lenis.on('scroll', ({ scroll }) => {
    lenis.options.lerp = scroll < projects.getBoundingClientRect().top + scroll - innerHeight ? 0.13 : 0.28
  })
  if (window.gsap && window.ScrollTrigger) {
    lenis.on('scroll', ScrollTrigger.update)
    gsap.ticker.add((t) => lenis.raf(t * 1000))
    gsap.ticker.lagSmoothing(0)
  } else {
    const loop = (t) => {
      lenis.raf(t)
      requestAnimationFrame(loop)
    }
    requestAnimationFrame(loop)
  }
})()

// Text roll (skiper58): each letter of a tab label rolls up to a second copy
// on hover, starting from the middle of the word. Kannada and Hindi letters
// join into each other, so words in those scripts roll as one piece.
function rollText(text) {
  const parts = /^[\p{Script=Latin}\p{P}\s]+$/u.test(text) ? [...text] : [text]
  const roll = document.createElement('span')
  roll.className = 'roll-text'
  roll.setAttribute('aria-hidden', 'true')
  for (let r = 0; r < 2; r++) {
    const row = document.createElement('span')
    row.className = 'roll-row'
    parts.forEach((ch, i) => {
      const c = document.createElement('span')
      c.className = 'roll-char'
      c.textContent = ch
      c.style.setProperty('--delay', `${Math.round(35 * Math.abs(i - (parts.length - 1) / 2))}ms`)
      row.append(c)
    })
    roll.append(row)
  }
  return roll
}

document.querySelectorAll('.topbar .pill:not(.pill-icon)').forEach((pill) => {
  // the greeting's word changes as you scroll, so it rolls its inner word;
  // Theme rolls its label and leaves the colour dot alone
  const host = pill.querySelector('[data-greeting], .theme-pill-label') || pill
  const text = host.textContent.trim()
  if (!text) return
  pill.setAttribute('aria-label', pill.getAttribute('aria-label') || text)
  host.textContent = ''
  host.append(rollText(text))
})

;(function scrollEffects() {
  if (reducedMotion || !window.gsap || !window.ScrollTrigger) return
  gsap.registerPlugin(ScrollTrigger)

  // section titles write themselves in, letter by letter, as they scroll up (skiper31)
  if (window.SplitText) {
    gsap.registerPlugin(SplitText)
    document.querySelectorAll('[data-reveal-title]').forEach((title) => {
      const split = new SplitText(title, { type: 'words,chars' })
      gsap.fromTo(
        split.chars,
        { opacity: 0.1, y: '0.15em' },
        {
          opacity: 1,
          y: 0,
          ease: 'none',
          stagger: 0.06,
          scrollTrigger: { trigger: title, start: 'top 88%', end: 'top 55%', scrub: true },
        },
      )
    })
  }


})()


// Opening: PRADYUN KRISHNAN starts whole and stacked. Scrolling spreads the
// letters flat across the screen (top and bottom, like a letterbox) while
// the portrait grows between them. The stage is pinned while this plays.
;(function opening() {
  const root = document.querySelector('.opening')
  const stage = root?.querySelector('[data-opening]')
  if (!stage) return
  const words = [...stage.querySelectorAll('.opening-word')].map((w) => w.textContent.trim())
  const portrait = stage.querySelector('.opening-portrait')
  const measure = document.createElement('canvas').getContext('2d')
  const clamp = (x) => Math.max(0, Math.min(1, x))
  const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10)
  const lerp = (a, b, t) => a + (b - a) * t

  const letters = words.flatMap((word, row) =>
    [...word].map((ch, i) => {
      const el = document.createElement('span')
      el.className = 'opening-letter'
      el.setAttribute('aria-hidden', 'true')
      el.textContent = ch
      stage.append(el)
      return { el, row, i, n: word.length }
    }),
  )
  root.classList.add('is-live')

  let geo = null
  function layout() {
    const W = stage.clientWidth
    const H = stage.clientHeight
    const fs = Math.max(44, Math.min(W / 7.2, H / 4.2, 152))
    measure.font = `600 ${fs}px ${getComputedStyle(document.documentElement).getPropertyValue('--font-display')}`
    const widths = words.map((w) => [...w].map((c) => measure.measureText(c).width))
    const S = Math.min(W * (W < 640 ? 0.6 : 0.46), H * 0.5, 380) // portrait diameter
    stage.style.setProperty('--seal-size', `${S}px`)
    geo = { W, H, cx: W / 2, cy: H / 2, fs, widths, S }
    letters.forEach((l) => (l.el.style.fontSize = `${fs}px`))
  }

  function render(p) {
    const { W, cx, cy, fs, widths, S } = geo
    const flatAll = ease(clamp(p / 0.8))
    const grow = ease(clamp((p - 0.5) / 0.45)) // the screen fades in as the last letters land
    portrait.style.setProperty('--grow', Math.max(0.001, grow).toFixed(4))
    portrait.style.opacity = grow < 0.02 ? 0 : 1
    letters.forEach(({ el, row, i, n }, index) => {
      const flat = ease(clamp((p - (index / letters.length) * 0.16) / 0.72))
      const ws = widths[row]
      const total = ws.reduce((a, b) => a + b, 0)
      let before = 0
      for (let j = 0; j < i; j++) before += ws[j]
      // whole and stacked, centred
      const sx = cx - total / 2 + before
      const sy = cy + (row ? fs * 0.02 : -fs * 0.9)
      // spread across the width, above and below the portrait
      // the name shrinks to one small line in the top-left corner
      const k = 15 / fs
      const pad = Math.max(24, Math.min(W * 0.05, 72))
      const lead = row ? widths[0].reduce((a, b) => a + b, 0) * k + 5 : 0
      const fx = pad + lead + before * k - (ws[i] / 2) * (1 - k)
      const fy = (window.__nameY ?? (W < 760 ? 88 : 108)) + 3.75 - 0.6 * fs * (1 - k)
      // several ways for the name to travel; the mock's bar picks one
      const mode = window.__nameMode || 'Flow'
      const N = letters.length, H = geo.H
      const tt = (delay, span) => ease(clamp((p - delay) / span))
      let t = flat, x, y, s, o = 1
      if (mode === 'Together') t = tt(0, 0.85)
      else if (mode === 'Row by row') t = tt(row ? 0.3 : 0, 0.56)
      else if (mode === 'Last letter first') t = tt((1 - index / N) * 0.16, 0.72)
      else if (mode === 'Arc') t = tt((index / N) * 0.1, 0.76)
      else if (mode === 'Shrink, then travel') t = tt(0.32, 0.55)
      x = lerp(sx, fx, t); y = lerp(sy, fy, t); s = lerp(1, k, t)
      if (mode === 'Arc') { const bulge = Math.sin(t * Math.PI); x += bulge * W * 0.1; y -= bulge * H * 0.08 }
      if (mode === 'Shrink, then travel') { const sh = tt(0, 0.4), mid = 0.34
        // first the name shrinks where it stands, towards its own centre, then it glides to the corner
        const hx = cx + (sx + ws[i] / 2 - cx) * lerp(1, mid, sh) - ws[i] / 2, hy = cy + (sy + fs * 0.6 - cy) * lerp(1, mid, sh) - fs * 0.6
        x = lerp(hx, fx, t); y = lerp(hy, fy, t); s = lerp(lerp(1, mid, sh), k, t) }
      if (mode === 'Scatter, then gather') { const out = Math.sin(clamp(p / 0.85) * Math.PI), a = index * 2.399
        x += Math.cos(a) * out * W * 0.12; y += Math.sin(a) * out * H * 0.14 }
      if (mode === 'Spread, then gather') { const lx = 24 + ((W - 48) * (i + 0.5)) / n - ws[i] * 0.3, ly = row ? cy + H * 0.2 : cy - H * 0.2 - fs
        const a1 = tt(0, 0.42), a2 = tt(0.42 + (index / N) * 0.1, 0.42)
        x = lerp(lerp(sx, lx, a1), fx, a2); y = lerp(lerp(sy, ly, a1), fy, a2); s = lerp(lerp(1, 0.62, a1), k, a2) }
      if (mode === 'Fade across') { const gone = tt((index / N) * 0.2, 0.3)
        if (p < 0.55) { x = sx; y = sy - gone * fs * 0.25; s = 1; o = 1 - gone } else { x = fx; y = fy; s = k; o = tt(0.55 + (index / N) * 0.15, 0.2) } }
      if (mode === 'Fall into place') { const d = (index / N) * 0.3, drop = tt(d, 0.5)
        x = lerp(sx, fx, drop); y = lerp(sy, fy, drop) + Math.sin(drop * Math.PI) * H * 0.1; s = lerp(1, k, drop); el.style.rotate = `${Math.sin(drop * Math.PI) * (index % 2 ? 14 : -14)}deg` } else el.style.rotate = ''
      el.style.opacity = o
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s.toFixed(3)})`
    })
  }

  let progress = 0
  const start = () => {
    layout()
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (still || !window.gsap || !window.ScrollTrigger) {
      // no scroll scene: show it already spread
      progress = 1
      render(1)
      return
    }
    gsap.registerPlugin(ScrollTrigger)
    // phones get a shorter, softly smoothed scroll so it doesn't feel heavy
    const small = matchMedia('(max-width: 760px)').matches
    // the scroll drives a small tween, so on phones the name eases after
    // the finger instead of snapping to it
    const state = { p: 0 }
    // the name finishes its move in most of the pin; a short hold, then Projects is one scroll away
    const HOLD = small ? 0.86 : 0.88
    let gated = false
    gsap.to(state, {
      p: 1,
      ease: 'none',
      onUpdate: () => render((progress = clamp(state.p / HOLD))),
      scrollTrigger: {
        trigger: stage,
        start: 'top top',
        end: small ? '+=75%' : '+=125%',
        pin: true,
        anticipatePin: 1,
        scrub: small ? 0.7 : 1,
        onRefresh: () => {
          layout()
          render(progress)
        },
        // A fast flick used to carry straight past the landing. The first time
        // the name lands on the way down, scrolling stops there for a moment.
        onUpdate: (self) => {
          if (self.progress < 0.08) gated = false
          if (gated || window.__jumping || self.direction < 0 || self.progress < HOLD) return
          gated = true
          const y = self.start + (self.end - self.start) * (HOLD + 0.03)
          const block = (e) => e.preventDefault()
          addEventListener('wheel', block, { passive: false })
          addEventListener('touchmove', block, { passive: false })
          if (window.__lenis) { window.__lenis.scrollTo(y, { immediate: true, force: true }); window.__lenis.stop() } else scrollTo(0, y)
          setTimeout(() => {
            removeEventListener('wheel', block)
            removeEventListener('touchmove', block)
            if (window.__lenis) window.__lenis.start()
          }, 500)
        },
      },
    })
    // this pin is made after fonts load, later than the pins below it, so
    // put the triggers back in page order and measure again
    ScrollTrigger.sort()
    ScrollTrigger.refresh()
    render(progress)
  }
  ;(document.fonts?.ready || Promise.resolve()).then(start)
})()

// § 01 Projects: four equal cards. Each is grey and rests on a telling moment
// of its demo (data-rest). Hovering a card colours it in and plays its demo
// from the start; leaving puts it back. Only one demo plays at a time. On touch
// screens the card in the middle of the screen plays.
;(function projects() {
  const cards = [...document.querySelectorAll('[data-proj]')]
  if (!cards.length) return
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  // as scroll scenes (projects.js) the scroll decides when a demo plays, so the hover and mid-screen play stay off
  const scenes = !!document.querySelector('[data-scenes]')
  const hover = matchMedia('(hover: hover)').matches
  const stops = []
  const starts = []
  // while the page scrolls, cards slide under a still pointer. Changing them
  // then (colour, restarting a demo) makes the scroll stutter, so hover
  // changes wait until the scroll has settled, and then follow the pointer
  let scrolling = false
  let settle = 0
  let px = -1
  let py = -1
  addEventListener('pointermove', (e) => ((px = e.clientX), (py = e.clientY)), { passive: true })
  const onScroll = () => {
    scrolling = true
    clearTimeout(settle)
    settle = setTimeout(() => {
      scrolling = false
      if (scenes || !hover || px < 0) return
      const under = document.elementFromPoint(px, py)?.closest('[data-proj]')
      const k = cards.indexOf(under)
      if (k >= 0) starts[k]()
      else stops.forEach((s) => s())
    }, 160)
  }
  addEventListener('scroll', onScroll, { passive: true })
  addEventListener('wheel', onScroll, { passive: true })
  cards.forEach((card, k) => {
    const frame = card.querySelector('iframe')
    const win = card.querySelector('.proj-win')
    const cover = card.querySelector('.proj-cover')
    const rest = +card.dataset.rest || 0
    const ctl = () => {
      try {
        const d = frame.contentDocument
        return { t: d.getElementById('t'), b: d.getElementById('play') }
      } catch {
        return {}
      }
    }
    const playing = (c) => /pause/i.test(c.b?.textContent || '')
    const set = (v, play) => {
      const c = ctl()
      if (!c.t || !c.b) return
      if (playing(c)) c.b.click()
      c.t.value = v
      c.t.dispatchEvent(new Event('input'))
      if (play && !still) c.b.click()
    }
    // the demo is laid out at the width it was designed for (680px, or 420px
    // on phones) so nothing is cropped or squeezed, then shrunk to fit its
    // window. It is never scaled up, which would blur it
    const fit = () => {
      const w = win.clientWidth
      if (!w) return
      const base = Math.max(innerWidth <= 900 ? 420 : 680, w)
      win.style.setProperty('--w', `${base}px`)
      win.style.setProperty('--s', w / base)
    }
    new ResizeObserver(fit).observe(win)
    let live = false
    const start = () => {
      if (live) return
      stops.forEach((s, j) => j !== k && s())
      live = true
      card.classList.add('is-live')
      set(0, true)
    }
    const stop = () => {
      if (!live) return
      live = false
      card.classList.remove('is-live')
      set(rest, false)
    }
    stops[k] = stop
    starts[k] = start
    frame.addEventListener('load', () => (live ? set(0, true) : set(rest, false)))
    if (scenes) {
      // nothing: projects.js drives play and rest
    } else if (hover) {
      // play the moment the pointer is on the card; moving the mouse counts even mid-scroll
      card.addEventListener('pointerenter', () => !scrolling && start())
      card.addEventListener('pointermove', () => start())
      card.addEventListener('pointerleave', () => !scrolling && stop())
      cover.addEventListener('pointermove', (e) => {
        const r = cover.getBoundingClientRect()
        cover.style.setProperty('--mx', `${e.clientX - r.left}px`)
        cover.style.setProperty('--my', `${e.clientY - r.top}px`)
      })
    } else {
      // phones: the card in the middle of the screen lights up and plays, and its soft light follows the scroll
      new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()), {
        rootMargin: '-30% 0px -30% 0px',
      }).observe(cover)
      const follow = () => { const r = cover.getBoundingClientRect(), q = (innerHeight / 2 - r.top) / r.height
        cover.style.setProperty('--mx', `${r.width * 0.5}px`); cover.style.setProperty('--my', `${Math.max(0, Math.min(1, q)) * r.height}px`) }
      addEventListener('scroll', follow, { passive: true }); follow()
    }
  })
  // the cards rise in as they scroll into view
  if (!still && !scenes) {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add('is-in'), io.unobserve(e.target))),
      { threshold: 0.15 },
    )
    cards.forEach((c) => (c.classList.add('will-rise'), io.observe(c)))
  }

  // the "more" panel gets the same soft light
  document.querySelectorAll('.more-panel').forEach((tile) => {
    tile.addEventListener('pointermove', (e) => {
      const r = tile.getBoundingClientRect()
      tile.style.setProperty('--mx', `${e.clientX - r.left}px`)
      tile.style.setProperty('--my', `${e.clientY - r.top}px`)
    })
  })
})()

// Project pages: swiping back (trackpad or touch) returns to the projects on the
// home page. With browser history the browser does this itself; this covers
// pages opened directly, where there is nothing to go back to.
;(function swipeBack() {
  if (!document.querySelector('.work-page')) return
  const home = '../index.html#projects'
  const hasHistory = document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1
  if (hasHistory) return
  let dx = 0
  let timer = 0
  addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
    dx += e.deltaX
    clearTimeout(timer)
    timer = setTimeout(() => (dx = 0), 250)
    if (dx < -140) location.href = home
  }, { passive: true })
  let x0 = null
  let y0 = 0
  addEventListener('touchstart', (e) => {
    const t = e.touches[0]
    x0 = t.clientX < 40 ? t.clientX : null
    y0 = t.clientY
  }, { passive: true })
  addEventListener('touchend', (e) => {
    if (x0 == null) return
    const t = e.changedTouches[0]
    if (t.clientX - x0 > 90 && Math.abs(t.clientY - y0) < 60) location.href = home
    x0 = null
  }, { passive: true })
})()

// Coming back from a project page (back button or swipe) lands on the projects
// again, not the top of the page.
;(function returnToProjects() {
  const section = document.querySelector('#projects')
  if (!section) return
  document.querySelectorAll('a[href^="work/"], [data-href^="work/"]').forEach((el) =>
    el.addEventListener('click', () => {
      try { sessionStorage.setItem('fromProject', '1') } catch {}
    }, true),
  )
  const back = () => {
    let flag = null
    try {
      flag = sessionStorage.getItem('fromProject')
      sessionStorage.removeItem('fromProject')
    } catch {}
    if (!flag) return
    const go = () => {
      window.ScrollTrigger?.refresh()
      const y = section.getBoundingClientRect().top + scrollY - 40
      if (window.__lenis) window.__lenis.scrollTo(y, { immediate: true, force: true })
      else scrollTo(0, y)
    }
    ;(document.fonts?.ready || Promise.resolve()).then(() => setTimeout(go, 60))
  }
  // also covers pages restored from the browser's back-forward cache
  addEventListener('pageshow', back)
})()

// § 03 Experience: the soft light follows the pointer across each row
document.querySelectorAll('.ledger-row').forEach((row) =>
  row.addEventListener('pointermove', (e) => {
    const r = row.getBoundingClientRect()
    row.style.setProperty('--mx', `${e.clientX - r.left}px`)
    row.style.setProperty('--my', `${e.clientY - r.top}px`)
  }),
)

// Top bar menus open on hover with a mouse (Contents, languages, Theme).
// Clicking still works everywhere, and on touch screens it is the only way.
;(function hoverMenus() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return
  const wraps = [...document.querySelectorAll('.topbar .menu, .topbar .theme-menu')]
  const parts = (w) => {
    const button = w.querySelector('[data-menu], .theme-pill')
    return { button, panel: button && document.getElementById(button.getAttribute('aria-controls')) }
  }
  const set = (w, open) => {
    const { button, panel } = parts(w)
    if (!button || !panel) return
    panel.hidden = !open
    button.setAttribute('aria-expanded', String(open))
    w.classList.toggle('is-open', open)
  }
  wraps.forEach((w) => {
    let timer = 0
    w.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return
      clearTimeout(timer)
      wraps.forEach((o) => o !== w && set(o, false))
      set(w, true)
    })
    // with a mouse the menu is already open on hover, so a click keeps it open
    const { button, panel } = parts(w)
    button?.addEventListener('click', (e) => {
      if (e.detail > 0 && panel && !panel.hidden) e.stopImmediatePropagation()
    }, true)
    // a short grace period lets the pointer cross the gap into the menu
    w.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse') return
      timer = setTimeout(() => set(w, false), 220)
    })
  })
})()

// § 02 Background: each entry opens in one Mac window. The menu on the left
// (or the arrow keys) picks the entry; the page itself never stops scrolling.
// The window opens on the paper the first time it comes into view, so the
// book turns in. Every card takes the FORSEE card's height. On phones the
// cards are simply stacked, each drawn as its own small window by CSS.
;(function background() {
  const root = document.querySelector('[data-bgw]')
  if (!root) return
  const body = root.querySelector('.bgw-body')
  const title = root.querySelector('.bgw-title')
  const pages = [...root.querySelectorAll('.bgw-page')]
  const items = [...root.querySelectorAll('.bgw-mi')]
  const groups = [...root.querySelectorAll('.bgw-mbar [data-g]')]
  const groupOf = (k) => root.querySelector(`.bgw-page[data-k="${k}"]`).dataset.title.split(' / ')[1]
  const phone = matchMedia('(max-width: 760px)')
  let cur = -1

  // smaller screens: the entries of the open group as a row of chips
  const chipRow = document.createElement('div')
  chipRow.className = 'bgw-chips'
  const chips = items.map((b) => {
    const c = document.createElement('button')
    c.type = 'button'; c.className = 'bgw-chip'; c.dataset.k = b.dataset.k; c.textContent = b.textContent
    c.addEventListener('click', () => set(pages.findIndex((p) => p.dataset.k === c.dataset.k)))
    return chipRow.appendChild(c)
  })
  root.querySelector('.bgw-mbar').after(chipRow)

  const set = (i) => {
    if (i === cur || i < 0) return
    cur = i
    const page = pages[i], k = page.dataset.k, g = groupOf(k)
    pages.forEach((p) => p.classList.toggle('is-on', p === page))
    items.forEach((b) => { const on = b.dataset.k === k; b.classList.toggle('is-on', on); on ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current') })
    groups.forEach((b) => b.classList.toggle('is-on', b.dataset.g === g))
    chips.forEach((c) => { const on = c.dataset.k === k; c.classList.toggle('is-on', on); c.toggleAttribute('data-g-on', groupOf(c.dataset.k) === g); on ? c.setAttribute('aria-current', 'true') : c.removeAttribute('aria-current') })
    // phones have room for the entry's name only
    title.textContent = phone.matches ? page.dataset.name : page.dataset.title
  }

  // every card is as tall as the FORSEE one, with its text centred
  const fit = () => {
    if (phone.matches) return body.style.removeProperty('--h')
    body.style.removeProperty('--h')
    body.style.setProperty('--h', root.querySelector('.bgw-page[data-k="forsee"]').offsetHeight + 'px')
  }
  fit()
  addEventListener('resize', fit)
  ;(document.fonts?.ready || Promise.resolve()).then(fit)

  // on a phone the card sits under the menu, so a tap brings it into view
  const win = root.querySelector('.bgw-win')
  const reveal = () => {
    if (!phone.matches || win.getBoundingClientRect().top < innerHeight * 0.55) return
    const y = win.getBoundingClientRect().top + scrollY - 80
    window.__lenis ? window.__lenis.scrollTo(y) : scrollTo({ top: y, behavior: 'smooth' })
  }
  items.forEach((b) => b.addEventListener('click', () => { set(pages.findIndex((p) => p.dataset.k === b.dataset.k)); reveal() }))
  groups.forEach((b) => b.addEventListener('click', () => set(pages.findIndex((p) => groupOf(p.dataset.k) === b.dataset.g))))

  // left and right step through the cards while the section is on screen
  document.addEventListener('keydown', (e) => {
    if (cur < 0 || phone.matches || !/^Arrow(Left|Right)$/.test(e.key) || e.metaKey || e.altKey || e.ctrlKey) return
    if (document.querySelector('html.demo-big') || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return
    if (document.querySelector('.film-viewer:not([hidden]), [role="dialog"]:not([hidden])')) return
    const r = root.getBoundingClientRect()
    if (r.bottom < innerHeight * 0.2 || r.top > innerHeight * 0.8) return
    e.preventDefault()
    set((cur + (e.key === 'ArrowRight' ? 1 : pages.length - 1)) % pages.length)
  })

  // shut until it first comes into view, then open on the paper
  const start = pages.findIndex((p) => p.dataset.k === 'ec')
  if (phone.matches || !('IntersectionObserver' in window)) return set(start)
  root.classList.add('is-shut')
  new IntersectionObserver((es, io) => {
    if (!es[0].isIntersecting) return
    io.disconnect()
    root.classList.remove('is-shut')
    set(start)
  }, { threshold: 0.4 }).observe(root)
})()

// § 05 Places: the Atlas. A flat map of the places I've been; hover (or tap)
// a place in the list and the map folds up into a globe turned to it, then
// unfolds again when you move away. Uses d3-geo and topojson (both ISC).
;(function atlas() {
  const root = document.querySelector('[data-atlas]')
  if (!root || !window.d3?.geoPath || !window.topojson) return
  const d3 = window.d3
  const svg = root.querySelector('svg')
  const capName = root.querySelector('.atlas-caption b')
  const capNote = root.querySelector('.atlas-caption span')
  const buttons = [...root.querySelectorAll('.atlas-place')]
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const NS = 'http://www.w3.org/2000/svg'
  const W = 600
  // phones: a flat map at rest that folds into a big globe filling the width;
  // the frame grows taller as it folds so the globe has room
  const phone = matchMedia('(max-width: 760px)').matches
  const H = 330
  const GLOBE = phone ? 288 : 160
  const REST = [0, 0]
  const frameH = (t) => (phone ? H + (600 - H) * (1 - t) : H)
  const sub = root.closest('section')?.querySelector('.places-sub')
  if (phone && sub) sub.textContent = '45 places, and counting. Tap one to fold the map into a globe and find it.'
  const HOME = ['India', 'Netherlands']
  const NOTES = { India: 'Home', Netherlands: 'Home', Argentina: 'Exchange semester', 'United Kingdom': 'England and Scotland' }
  const ALIAS = { 'Bosnia and Herzegovina': 'Bosnia and Herz.', 'North Macedonia': 'Macedonia' }
  // places too small for this map are drawn as small rings
  const POINTS = { Liechtenstein: [9.55, 47.16], Monaco: [7.42, 43.74], Vatican: [12.45, 41.9], 'Hong Kong': [114.17, 22.3], Macao: [113.55, 22.2], Singapore: [103.82, 1.35] }
  const CENTRE = { Netherlands: [5.3, 52.2], India: [78.9, 21.5], France: [2.5, 46.5], Argentina: [-64, -34.5], 'United Kingdom': [-2.5, 54], Chile: [-71, -33] }
  const places = buttons.map((b) => b.dataset.place)

  // two sets of outlines: a light one drawn while the map is moving, the detailed one once it is still
  Promise.all(['data/countries-50m.json', 'data/countries-110m.json'].map((u) => fetch(u).then((r) => r.json())))
    .then(([topo, lite]) => {
      const feats = topojson.feature(topo, topo.objects.countries).features.filter((f) => f.properties.name !== 'Antarctica')
      const liteBy = Object.fromEntries(topojson.feature(lite, lite.objects.countries).features.map((f) => [f.properties.name, f]))
      const byPlace = {}
      places.forEach((p) => {
        const f = feats.find((x) => x.properties.name === (ALIAS[p] || p))
        if (f) byPlace[p] = f
      })
      const placeOf = new Map(Object.entries(byPlace).map(([p, f]) => [f, p]))
      const byName = Object.fromEntries(feats.map((f) => [f.properties.name, f]))
      const centre = (p) => CENTRE[p] || POINTS[p] || ((byPlace[p] || byName[p]) && d3.geoCentroid(byPlace[p] || byName[p]))

      // a projection that blends a globe (0) into a flat map (1)
      const mutate = d3.geoProjectionMutator((a) => (x, y) => {
        const o = d3.geoOrthographicRaw(x, y)
        const e = d3.geoEquirectangularRaw(x, y)
        return [o[0] * (1 - a) + e[0] * a, o[1] * (1 - a) + e[1] * a]
      })
      const proj = mutate(1)
      const path = d3.geoPath(proj)
      const el = (tag, attrs = {}) => {
        const n = document.createElementNS(NS, tag)
        Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v))
        return n
      }
      const sphere = el('path', { class: 'atlas-sphere' })
      const land = el('g', { class: 'atlas-land' })
      const rings = el('g', { class: 'atlas-rings' })
      svg.append(sphere, land, rings)
      const shapes = feats.map((f) => {
        const p = placeOf.get(f)
        const n = el('path', { class: p ? (HOME.includes(p) ? 'is-home' : 'is-visited') : '' })
        n.__f = f
        n.__l = liteBy[f.properties.name] || f
        // a rough circle round the country, to skip it while it is on the far side of the globe
        const b = d3.geoBounds(f)
        n.__c = d3.geoCentroid(f)
        n.__r = Math.max(d3.geoDistance(n.__c, b[0]), d3.geoDistance(n.__c, b[1]), d3.geoDistance(n.__c, [b[0][0], b[1][1]]), d3.geoDistance(n.__c, [b[1][0], b[0][1]]))
        n.__p = p
        land.append(n)
        return n
      })
      const marks = Object.keys(POINTS).filter((p) => places.includes(p)).map((p) => {
        const c = el('circle', { r: 3, class: 'atlas-ring' })
        c.__p = p
        rings.append(c)
        return c
      })

      let t = 1
      let tTo = 1
      let rot = REST.slice()
      let rotTo = REST.slice()
      let active = null
      let raf = 0
      const CLIP_FLAT = 0.5 // above this the map is flat enough that the date-line cut is clean
      // moving: light outlines and a coarser curve, so each frame stays cheap; then the detail comes back
      let fine = 0, gen = 0
      // the detail comes back a few dozen countries per frame, so the switch never stalls a frame
      function refine() {
        const g = ++gen
        proj.precision(0.5)
        let i = 0
        const step = () => {
          if (g !== gen) return
          const end = Math.min(shapes.length, i + 40)
          for (; i < end; i++) { const n = shapes[i]; if (!n.__hid) n.setAttribute('d', path(n.__f) || '') }
          if (i < shapes.length) requestAnimationFrame(step)
        }
        requestAnimationFrame(step)
      }
      function draw(detail) {
        clearTimeout(fine)
        gen++
        fine = setTimeout(refine, 140)
        mutate(t)
        // globe radius 150; the flat map fills the width
        proj.scale(GLOBE + (W / (2 * Math.PI) - GLOBE) * t).translate([W / 2, frameH(t) / 2 + t * (14 * Math.PI / 180) * (W / (2 * Math.PI))]).rotate(rot).clipAngle(t < CLIP_FLAT ? 90 + 89 * t : null).precision(0)
        if (phone) svg.setAttribute('viewBox', `0 0 ${W} ${frameH(t).toFixed(1)}`)
        sphere.setAttribute('d', path({ type: 'Sphere' }))
        const eye = [-rot[0], -rot[1]], back = t < 0.25, edge = ((90 + 89 * t) * Math.PI) / 180 // nearly a globe: what lies past its edge cannot show
        shapes.forEach((n) => {
          if (back && n.__r < 1.2 && d3.geoDistance(n.__c, eye) > edge + n.__r + 0.05) { if (n.__hid !== 1) { n.setAttribute('d', ''); n.__hid = 1 } }
          else { n.__hid = 0; n.setAttribute('d', path(n.__l) || '') }
          n.classList.toggle('is-active', !!active && (n.__p || n.__f.properties.name) === active)
        })
        const view = [-rot[0], -rot[1]]
        marks.forEach((c) => {
          const xy = proj(POINTS[c.__p])
          const front = t > 0.98 || d3.geoDistance(POINTS[c.__p], view) < Math.PI / 2
          c.setAttribute('cx', xy ? xy[0] : -99)
          c.setAttribute('cy', xy ? xy[1] : -99)
          c.style.opacity = front ? 1 : 0
          c.classList.toggle('is-active', c.__p === active)
        })
      }
      function tick() {
        const k = still ? 1 : sceneMode ? 0.055 : 0.085 // a slower, gentler turn
        t += (tTo - t) * k
        rot = rot.map((v, i) => v + (rotTo[i] - v) * k)
        draw()
        const done = Math.abs(tTo - t) < 0.001 && Math.abs(rotTo[0] - rot[0]) < 0.05 && Math.abs(rotTo[1] - rot[1]) < 0.05
        raf = done ? 0 : requestAnimationFrame(tick)
      }
      const go = () => !raf && (raf = requestAnimationFrame(tick))
      // the full-site mock drives the fold from the scroll: 0 = flat map, 1 = globe turned to Amsterdam
      let restT = 1
      let restRot = REST.slice()
      let sceneMode = false
      window.__atlasScene = (e) => {
        sceneMode = true
        restT = 1 - e
        restRot = [-5.3 * e, -52.4 * 0.75 * e]
        if (active) return
        t = tTo = restT
        rot = restRot.slice()
        rotTo = restRot.slice()
        draw()
      }

      function show(p) {
        active = p
        buttons.forEach((b) => b.classList.toggle('is-on', b.dataset.place === p))
        capName.textContent = p || ''
        capNote.textContent = p ? NOTES[p] || (places.includes(p) ? 'Been there' : 'Not yet') : ''
        root.classList.toggle('is-folded', !!p)
        const c = p && centre(p)
        if (c) {
          // fold into a globe and turn the short way round to the place
          let x = -c[0]
          while (x - rot[0] > 180) x -= 360
          while (x - rot[0] < -180) x += 360
          rotTo = [x, -c[1] * 0.75]
          tTo = 0
        } else {
          // with the scroll scene the globe stays turned to the last place instead of swinging back
          if (!sceneMode) rotTo = restRot.slice()
          tTo = restT
        }
        go()
      }

      let pinned = null
      let leaveTimer = 0
      const unfoldSoon = () => {
        clearTimeout(leaveTimer)
        leaveTimer = setTimeout(() => !pinned && show(null), 450)
      }
      buttons.forEach((b) => {
        b.addEventListener('pointerenter', (e) => {
          if (e.pointerType !== 'mouse' || pinned) return
          clearTimeout(leaveTimer)
          // only turn once the pointer rests on a place, so running down the list does not spin the globe
          clearTimeout(b.__intent)
          b.__intent = setTimeout(() => show(b.dataset.place), sceneMode ? 140 : 0)
        })
        b.addEventListener('pointerleave', () => clearTimeout(b.__intent))
        b.addEventListener('focus', () => show(b.dataset.place))
        b.addEventListener('click', () => {
          pinned = pinned === b.dataset.place ? null : b.dataset.place
          show(pinned)
          // on a phone the map sits above a long list: bring it back into view
          // so the tap visibly does something
          const fig = root.querySelector('.atlas-map')
          if (pinned && fig && fig.getBoundingClientRect().bottom < 120) {
            if (window.__lenis) window.__lenis.scrollTo(fig, { offset: -64 })
            else fig.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }
        })
      })
      const list = root.querySelector('.atlas-list')
      const figure = root.querySelector('.atlas-map')
      list.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && unfoldSoon())
      // moving onto the map keeps the globe up, so it can be turned and clicked
      figure.addEventListener('pointerenter', () => clearTimeout(leaveTimer))
      figure.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && !drag && unfoldSoon())

      // drag the globe round; a short press without moving picks a country
      let drag = null
      svg.addEventListener('pointerdown', (e) => {
        if (t > 0.5) return
        drag = { x: e.clientX, y: e.clientY, rot: rot.slice(), moved: false }
        svg.setPointerCapture(e.pointerId)
      })
      svg.addEventListener('pointermove', (e) => {
        if (!drag) return
        const dx = e.clientX - drag.x
        const dy = e.clientY - drag.y
        if (Math.hypot(dx, dy) > 4) drag.moved = true
        if (!drag.moved) return
        const k = 180 / (svg.getBoundingClientRect().width * 0.55)
        rot = rotTo = [drag.rot[0] + dx * k, Math.max(-70, Math.min(70, drag.rot[1] - dy * k))]
        draw()
      })
      let justDragged = false
      const endDrag = () => {
        if (drag?.moved) { pinned = active || pinned; justDragged = true; setTimeout(() => (justDragged = false), 0) }
        drag = null
      }
      svg.addEventListener('pointerup', endDrag)
      svg.addEventListener('pointercancel', endDrag)
      svg.addEventListener('click', (e) => {
        if (drag?.moved || justDragged) return // the end of a drag is not a click on a country
        // the press captured the pointer on the svg, so find what is actually under it
        const under = document.elementFromPoint(e.clientX, e.clientY)
        const target = (under && svg.contains(under) ? under : e.target).closest('path, circle')
        const name = target?.__p || target?.__f?.properties.name
        if (!name) return
        pinned = name
        show(name)
      })
      // Escape, or the button under the globe, lays the map flat again
      const flat = document.createElement('button')
      flat.type = 'button'
      flat.className = 'atlas-flat'
      flat.textContent = 'Back to the map'
      figure.append(flat)
      flat.addEventListener('click', () => {
        pinned = null
        show(null)
      })
      addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && active) {
          pinned = null
          show(null)
        }
      })
      draw()
    })
    .catch(() => root.classList.add('is-offline'))
})()

// ── Cursor: a small square in the accent that follows the mouse ─────
;(function brick() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return
  const root = document.documentElement
  const el = document.createElement('div')
  el.className = 'brick'
  el.setAttribute('aria-hidden', 'true')
  el.append(document.createElement('i'))
  document.body.append(el)
  root.classList.add('has-brick')

  const CLICK = 'a, button, [role="button"], [role="tab"], [role="menuitemradio"], summary, label, select, .reveal, .frame[data-developed], .proj-cover, .tile-cover, .atlas-land path'
  const FIELD = 'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]), textarea, [contenteditable="true"]'
  // over text means the point sits on a run of letters, not just inside
  // a block that has some
  const overText = (px, py) => {
    let node = null
    if (document.caretPositionFromPoint) node = document.caretPositionFromPoint(px, py)?.offsetNode
    else if (document.caretRangeFromPoint) node = document.caretRangeFromPoint(px, py)?.startContainer
    if (!node || node.nodeType !== 3 || !node.textContent.trim()) return false
    const r = document.createRange()
    r.selectNodeContents(node)
    for (const b of r.getClientRects()) if (px >= b.left && px <= b.right && py >= b.top && py <= b.bottom) return true
    return false
  }
  let x = 0, y = 0, queued = false
  let target = null
  const place = () => {
    queued = false
    el.style.transform = `translate3d(${x}px, ${y}px, 0)`
    const link = !!(target && target.closest(CLICK))
    el.classList.toggle('is-link', link)
    el.classList.toggle('is-text', !link && !!target && (!!target.closest(FIELD) || overText(x, y)))
  }

  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return
    x = e.clientX; y = e.clientY
    target = e.target instanceof Element ? e.target : null
    if (!queued) { queued = true; requestAnimationFrame(place) }
    el.classList.add('is-on')
  }, { passive: true })
  // a click that opens another page: the brick waits there in the same
  // spot, so there is never a moment with no cursor at all
  try {
    const was = JSON.parse(sessionStorage.getItem('brick') || 'null')
    if (was) { x = was[0]; y = was[1]; place(); el.classList.add('is-on') }
  } catch {}
  addEventListener('pagehide', () => { try { sessionStorage.setItem('brick', JSON.stringify([x, y])) } catch {} })
  addEventListener('pointerdown', () => el.classList.add('is-down'), { passive: true })
  addEventListener('pointerup', () => el.classList.remove('is-down'), { passive: true })
  // gone when the mouse leaves the window or moves into a live demo,
  // where the demo's own cursor takes over
  document.addEventListener('mouseout', (e) => {
    const to = e.relatedTarget
    if (!to || to.tagName === 'IFRAME') el.classList.remove('is-on')
  })
})()

// § 02 Background (new): tabs pick the list; the small Mac window shows the role you point at,
// or, while scrolling, the one nearest the middle of the screen. The paper turns in as a book.
;(function backgroundRows() {
  const root = document.querySelector('[data-bgr]')
  if (!root) return
  const tabs = [...root.querySelectorAll('.bgr-tabs [role="tab"]')], ind = root.querySelector('.bgr-ind')
  const grps = [...root.querySelectorAll('.bgr-grp')], roles = [...root.querySelectorAll('.bgr-role')]
  const page = root.querySelector('.bgr-page'), ttl = root.querySelector('.bgr-ttl')
  const book = root.querySelector('[data-bgr-book]').innerHTML
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  let cur = null
  const show = (b) => {
    if (!b || b === cur) return
    cur = b
    roles.forEach((x) => x.classList.toggle('is-on', x === b))
    const d = b.dataset
    page.classList.add('swap')
    setTimeout(() => {
      if (cur !== b) return
      ttl.textContent = d.org.toLowerCase()
      const link = d.link ? `<a href="${d.link}" target="_blank" rel="noreferrer">${esc(d.label)}</a>` : ''
      page.classList.toggle('has-book', 'book' in d)
      page.innerHTML = `<div><h3>${esc(d.role)}</h3><p class="bgr-meta">${esc(d.meta)}</p><p class="bgr-line">${esc(d.line)}</p>${link}</div>${'book' in d ? book : ''}`
      void page.offsetWidth
      page.classList.remove('swap')
    }, 140)
  }
  const pick = (i) => {
    grps.forEach((g, j) => (g.hidden = j !== i))
    tabs.forEach((t, j) => t.setAttribute('aria-selected', String(j === i)))
    ind.style.width = tabs[i].offsetWidth + 'px'
    ind.style.transform = `translateX(${tabs[i].offsetLeft}px)`
    show(grps[i].querySelector('.bgr-role'))
  }
  tabs.forEach((t, i) => t.addEventListener('click', () => pick(i)))
  roles.forEach((b) => ['mouseenter', 'focus', 'click'].forEach((ev) => b.addEventListener(ev, () => show(b))))
  const wide = matchMedia('(min-width: 901px)')
  addEventListener('scroll', () => {
    if (!wide.matches) return
    const r = root.getBoundingClientRect()
    if (r.bottom < 0 || r.top > innerHeight) return
    const mid = innerHeight * 0.45
    let best = null, d = 1e9
    for (const b of roles) { if (b.closest('.bgr-grp').hidden) continue; const t = Math.abs(b.getBoundingClientRect().top - mid); if (t < d) { d = t; best = b } }
    show(best)
  }, { passive: true })
  addEventListener('resize', () => pick(Math.max(0, grps.findIndex((g) => !g.hidden))))
  pick(0)
})()
