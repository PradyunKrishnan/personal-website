// The landing: live facts, the typed paragraph, word hover and the crumbs.
// The name's move into the corner lives in script.js (the opening scroll scene).
;(() => {
  const panel = document.querySelector('[data-kai]')
  if (!panel) return
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const wait = (ms) => new Promise((r) => setTimeout(r, ms))
  const ease = 'cubic-bezier(0.2,0.8,0.2,1)'
  document.documentElement.dataset.bar = 'Quiet'
  window.__nameMode = 'Scatter, then gather'

  // the Amsterdam clock: each digit rolls up when it changes
  const clock = panel.querySelector('[data-kai-clock]')
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
  let shown = ''
  const tick = () => {
    const now = fmt.format(new Date())
    if (now === shown) return
    if (!shown) clock.innerHTML = [...now].map((c) => (c === ':' ? '<span>:</span>' : `<span class="kai-digit"><span>${c}</span></span>`)).join('')
    else [...now].forEach((c, i) => {
      if (c === shown[i] || c === ':') return
      const cell = clock.children[i], old = cell.firstElementChild, next = document.createElement('span')
      next.textContent = c
      if (calm || document.hidden || !old) return cell.replaceChildren(next)
      ;[...cell.children].slice(1).forEach((x) => x.remove())
      cell.append(next)
      const o = { duration: 450, easing: ease, fill: 'both' }
      old.animate({ transform: ['none', 'translateY(-100%)'], opacity: [1, 0] }, o).onfinish = () => old.remove()
      next.animate({ transform: ['translateY(100%)', 'none'], opacity: [0, 1] }, o)
    })
    shown = now
  }
  tick()
  setInterval(tick, 250)

  // under the clock: what I am probably doing at this hour in Amsterdam ([from hour, line])
  const WEEK = [[0, 'Sleeping'], [7, 'Listening to music'], [9, 'Main questing'], [17, 'Side questing'], [19, 'Cooking'], [20, 'Vibe coding'], [23, 'Studying']]
  const REST = [[0, 'Sleeping'], [9, 'Waiting for film'], [12, 'Lost on purpose'], [16, 'Side questing'], [18, 'Cooking'], [20, 'Listening to music'], [22, 'Vibe coding']]
  const line = panel.querySelector('[data-kai-offset]')
  const asWords = (text) => text.split(' ').map((w) => `<span class="kai-word" data-t="${w}">${w}</span>`).join(' ')
  const guess = () => {
    const d = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Amsterdam' }))
    const doing = ([0, 6].includes(d.getDay()) ? REST : WEEK).filter(([from]) => d.getHours() >= from).at(-1)[1]
    line.innerHTML = asWords(`${doing}.`)
  }
  guess()
  setInterval(guess, 60000)

  // phones: the clock sits bottom right, next to "Projects ↓", where it is easier to read
  const when = panel.querySelector('.kai-top p:last-child'), top = panel.querySelector('.kai-top'), down = panel.querySelector('.kai-down')
  const placeClock = (m) => (m.matches ? down.append(when) : top.append(when))
  const phone = matchMedia('(max-width: 759px)')
  placeClock(phone)
  phone.addEventListener('change', placeClock)

  // every word turns bold and blue under the pointer (styles.css reserves the bold width)
  const split = (node) => [...node.childNodes].forEach((n) => {
    if (n.nodeType === 3) {
      const f = document.createDocumentFragment()
      n.textContent.split(/(\s+)/).forEach((part) => {
        if (!part.trim()) return part && f.append(part)
        const w = document.createElement('span')
        w.className = 'kai-word'
        w.dataset.t = part
        w.textContent = part
        f.append(w)
      })
      n.replaceWith(f)
    } else if (n.nodeType === 1 && !n.matches('[data-kai-clock], [data-kai-coords], br, button')) split(n)
  })
  panel.querySelectorAll('.kai-top p:not(.kai-name), .intro-lead, .kai-down a').forEach(split)

  // the cookie notice is an easter egg: three crumbs in the corner
  const egg = document.createElement('div')
  egg.className = 'kai-egg'
  egg.setAttribute('role', 'note')
  egg.innerHTML = '<span class="lab">Crumbs only. This site sets no cookies.</span><span class="crumbs" aria-hidden="true"><i></i><i></i><i></i></span>'
  panel.querySelector('.kai-in').append(egg)

  // the paragraph is typed as a code object, "run ▸" is pressed, and the sentence appears
  const orig = panel.querySelector('.kai-intro .typed'), out = orig.querySelector('[data-typed-out]'), note = document.getElementById('am-note')
  const code = document.createElement('p')
  code.className = 'kai-alt mono'
  code.setAttribute('aria-hidden', 'true')
  orig.after(code)
  orig.hidden = true
  const ITEMS = ['make videos', 'take pictures', 'vibe code', 'read', 'travel', 'hike', 'draw', 'cook', 'run']
  let run = 0
  const mk = (cls, text = '') => { const e = document.createElement('span'); if (cls) e.className = cls; e.textContent = text; code.append(e); return e }
  const caret = () => { code.querySelectorAll('.k-car').forEach((c) => c.remove()); mk('k-car') }
  const typeIn = async (id, cls, text) => { const e = mk(cls); for (const ch of text) { if (id !== run) return; e.textContent += ch; caret(); await wait(14) } }
  const PARTS = [['', '{\n  '], ['k-key', 'also'], ['', ': [']]
    .concat(ITEMS.flatMap((it, i) => [['k-str', `"${it}"`], ['', i < ITEMS.length - 1 ? ((i + 1) % 5 === 0 ? ',\n    ' : ', ') : '']]))
    .concat([['', '],\n  '], ['k-key', 'am'], ['', ': '], ['k-str', '"curious and creative"'], ['', '\n}']])
  const swap = () => {
    code.hidden = true
    orig.hidden = false
    window.__finishTyped && window.__finishTyped()
    orig.querySelectorAll('.typed-item').forEach((x) => x.removeAttribute('data-struck'))
  }
  // the window fades out, the sentence fades in, and the space between them eases to its new height
  const result = async (id) => {
    if (calm || id === undefined) return swap()
    const box = code.parentElement, h0 = box.offsetHeight
    await code.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease-out', fill: 'forwards' }).finished
    if (id !== run) return
    swap()
    code.getAnimations().forEach((a) => a.cancel())
    const h1 = box.offsetHeight
    box.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' })
    orig.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 60, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' })
  }
  const play = async () => {
    const id = ++run
    if (note) orig.after(note)
    out.textContent = ''
    code.textContent = ''
    if (calm) return result()
    await wait(350)
    for (const [cls, text] of PARTS) { if (id !== run) return; await typeIn(id, cls, text) }
    await wait(650)
    if (id !== run) return
    code.querySelectorAll('.k-car').forEach((c) => c.remove())
    const chip = mk('k-tab', 'run ▸')
    chip.style.marginLeft = '1em'
    await wait(500)
    if (id !== run) return
    chip.animate([{ transform: 'scale(1)' }, { transform: 'scale(.88)', background: 'oklch(0.4 0.2 264)', color: '#fff' }, { transform: 'scale(1)' }], { duration: 260 })
    await wait(300)
    if (id === run) result(id)
  }

  // all of it starts once the name has reached the corner; the coordinates count up once
  const coords = panel.querySelector('[data-kai-coords]')
  let opened = false
  const open = () => {
    if (opened) return
    opened = true
    play()
    if (calm) return
    const t0 = performance.now(), place = (t) => `${(52.3676 * t).toFixed(4)}° N, ${(4.9041 * t).toFixed(4)}° E`
    const step = (t) => { const p = Math.min(1, (t - t0) / 1100); coords.textContent = place(1 - Math.pow(1 - p, 4)); if (p < 1) requestAnimationFrame(step) }
    requestAnimationFrame(step)
  }
  const check = () => parseFloat(panel.style.getPropertyValue('--grow')) > 0.9 && open()
  new MutationObserver(check).observe(panel, { attributes: true, attributeFilter: ['style'] })
  check()
})()
