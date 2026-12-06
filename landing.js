// The landing: the name in the corner, live facts, the typed paragraph, word hover and the crumbs.
(() => {
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
      const stage = document.querySelector('[data-opening]'), panel = document.querySelector('[data-kai]')
      const wait = ms => new Promise(r => setTimeout(r, ms)), BLUE = 'oklch(0.4 0.2 264)'
      const clock = document.querySelector('[data-kai-clock]'), fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
      let shown = ''
      const tick = () => { const now = fmt.format(new Date()); if (now === shown) return
        if (!shown) clock.innerHTML = [...now].map(c => c === ':' ? '<span>:</span>' : `<span class="kai-digit"><span>${c}</span></span>`).join('')
        else [...now].forEach((c, i) => { if (c === shown[i] || c === ':') return
          const cell = clock.children[i], old = cell.firstElementChild, next = document.createElement('span'); next.textContent = c
          if (calm || document.hidden || !old) { cell.replaceChildren(next); return }
          ;[...cell.children].slice(1).forEach(x => x.remove()); cell.append(next)
          const o = { duration: 450, easing: 'cubic-bezier(0.2,0.8,0.2,1)', fill: 'both' }
          old.animate({ transform: ['none', 'translateY(-100%)'], opacity: [1, 0] }, o).onfinish = () => old.remove()
          next.animate({ transform: ['translateY(100%)', 'none'], opacity: [0, 1] }, o) })
        shown = now }
      tick(); setInterval(tick, 250)
      { const d = new Date(), h = Math.round((new Date(d.toLocaleString('en-US', { timeZone: 'Europe/Amsterdam' })) - new Date(d.toLocaleString('en-US'))) / 36e5 * 2) / 2, n = Math.abs(h)
        document.querySelector('[data-kai-offset]').textContent = h === 0 ? 'Same time as you' : `${n} h ${h > 0 ? 'ahead of' : 'behind'} you` }
      const coords = document.querySelector('[data-kai-coords]')
      let opened = false
      function open() {
        if (opened) return; opened = true
        setTimeout(() => window.__kaiPlay && window.__kaiPlay(), 0)
        if (calm) return
        const t0 = performance.now(), place = t => `${(52.3676 * t).toFixed(4)}° N, ${(4.9041 * t).toFixed(4)}° E`
        const step = t => { const p = Math.min(1, (t - t0) / 1100), e = 1 - Math.pow(1 - p, 4); coords.textContent = place(e); if (p < 1) requestAnimationFrame(step) }
        requestAnimationFrame(step)
      }
      const check = () => { if (parseFloat(panel.style.getPropertyValue('--grow')) > 0.9) open() }
      new MutationObserver(check).observe(panel, { attributes: true, attributeFilter: ['style'] }); check()

      /* ---- mouse effects to try: one at a time, landing screen only ---- */
      const canvas = document.querySelector('[data-kai-trail]'), ctx = canvas.getContext('2d'); document.body.append(canvas)
      let w, h; const size = () => { const d = Math.min(2, devicePixelRatio || 1); w = canvas.clientWidth; h = canvas.clientHeight; canvas.width = w * d; canvas.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0) }
      size(); addEventListener('resize', size)
      let stop = () => {}
      const el = css => { const d = document.createElement('div'); d.className = 'kai-fx'; Object.assign(d.style, css); stage.append(d); return d }
      const pos = e => [e.clientX, e.clientY]
      function follower(make, lag, draw) { const nodes = make(); let x = w / 2, y = h / 2, sx = x, sy = y, on = false, alive = true, px = x, py = y
        nodes.forEach(n => n.style.opacity = 0)
        const f = () => { if (!alive) return; sx += (x - sx) * lag; sy += (y - sy) * lag; draw(nodes, x, y, sx, sy, sx - px, sy - py); px = sx; py = sy; if (Math.abs(x - sx) + Math.abs(y - sy) > 0.2) requestAnimationFrame(f); else on = false }
        const mv = e => { [x, y] = pos(e); nodes.forEach(n => n.style.opacity = 1); if (!on) { on = true; requestAnimationFrame(f) } }
        const lv = () => nodes.forEach(n => n.style.opacity = 0)
        stage.addEventListener('pointermove', mv); stage.addEventListener('pointerleave', lv)
        return () => { alive = false; stage.removeEventListener('pointermove', mv); stage.removeEventListener('pointerleave', lv); nodes.forEach(n => n.remove()) } }
      function painter(onMove, frame) { let on = false, alive = true
        const f = t => { if (!alive) return; ctx.clearRect(0, 0, w, h); const more = frame(t); ctx.globalAlpha = 1; if (more) requestAnimationFrame(f); else on = false }
        const mv = e => { const [x, y] = pos(e); onMove(x, y, performance.now()); if (!on) { on = true; requestAnimationFrame(f) } }
        stage.addEventListener('pointermove', mv)
        return () => { alive = false; stage.removeEventListener('pointermove', mv); ctx.clearRect(0, 0, w, h) } }
      const squares = (cell, life) => () => { const live = new Map(); let last = null
        return painter((x, y, now) => { const from = last && now - last.t < 120 ? last : { x, y }, n = Math.max(1, Math.ceil(Math.hypot(x - from.x, y - from.y) / cell)); for (let i = 1; i <= n; i++) live.set(`${Math.floor((from.x + (x - from.x) * i / n) / cell)},${Math.floor((from.y + (y - from.y) * i / n) / cell)}`, now); last = { x, y, t: now } },
          t => { ctx.fillStyle = BLUE; for (const [k, born] of live) { const age = (t - born) / life; if (age >= 1) { live.delete(k); continue } const [x, y] = k.split(','); ctx.globalAlpha = Math.pow(1 - age, 2) * 0.9; ctx.fillRect(x * cell, y * cell, cell - 1, cell - 1) } return live.size }) }
      /* soft effects: a quiet presence that drifts after the pointer */
      function soft(setup, lag = 0.07) { const g = document.createElement('div'); g.className = 'kai-soft'; document.body.append(g); let x = w / 2, y = h * 0.4, tx = x, ty = y, on = false, alive = true
        const paint = setup(g)
        const f = t => { if (!alive) return; x += (tx - x) * lag; y += (ty - y) * lag; const more = paint(x, y, tx, ty, t); if (more || Math.abs(tx - x) + Math.abs(ty - y) > 0.3) requestAnimationFrame(f); else on = false }
        const mv = e => { [tx, ty] = pos(e); if (!on) { on = true; requestAnimationFrame(f) } }; stage.addEventListener('pointermove', mv)
        return () => { alive = false; stage.removeEventListener('pointermove', mv); g.remove(); ctx.clearRect(0, 0, w, h) } }
      const fall = (d, R) => Math.pow(Math.max(0, 1 - d / R), 2)
      const FX = {
        'None': () => () => {},
        'Soft light': () => soft(g => (x, y) => { g.style.background = `radial-gradient(circle 340px at ${x}px ${y}px, oklch(0.4 0.2 264 / .16), transparent 70%)` }),
        'Soft shadow': () => soft(g => (x, y) => { g.style.background = `radial-gradient(circle 420px at ${x}px ${y}px, oklch(0.22 0 0 / .085), transparent 70%)` }, 0.05),
        'Soft pair': () => soft(g => { let x2 = w / 2, y2 = h / 2; return (x, y, tx, ty) => { x2 += (tx - x2) * 0.025; y2 += (ty - y2) * 0.025
          g.style.background = `radial-gradient(circle 300px at ${x}px ${y}px, oklch(0.4 0.2 264 / .15), transparent 70%), radial-gradient(circle 260px at ${x2}px ${y2}px, oklch(0.58 0.2 27 / .10), transparent 70%)`; return Math.abs(tx - x2) + Math.abs(ty - y2) > 0.3 } }),
        'Soft ring': () => soft(g => (x, y) => { g.style.background = `radial-gradient(circle at ${x}px ${y}px, transparent 120px, oklch(0.4 0.2 264 / .16) 165px, transparent 215px)` }, 0.06),
        'Soft dots': () => soft(() => (x, y) => { ctx.clearRect(0, 0, w, h); ctx.fillStyle = BLUE; const R = 230, G = 14
          for (let gy = Math.floor((y - R) / G) * G; gy < y + R; gy += G) for (let gx = Math.floor((x - R) / G) * G; gx < x + R; gx += G) { const a = fall(Math.hypot(gx - x, gy - y), R); if (a < 0.01) continue; const r = 1 + a * 2.2; ctx.globalAlpha = a * 0.75; ctx.fillRect(gx - r / 2, gy - r / 2, r, r) }
          ctx.globalAlpha = 1 }, 0.09),
        'Soft squares': () => soft(() => (x, y) => { ctx.clearRect(0, 0, w, h); ctx.fillStyle = BLUE; const R = 240, G = 28
          for (let gy = Math.floor((y - R) / G) * G; gy < y + R; gy += G) for (let gx = Math.floor((x - R) / G) * G; gx < x + R; gx += G) { const a = fall(Math.hypot(gx + G / 2 - x, gy + G / 2 - y), R); if (a < 0.01) continue; ctx.globalAlpha = a * 0.2; ctx.fillRect(gx, gy, G - 1, G - 1) }
          ctx.globalAlpha = 1 }, 0.09),
        'Soft lines': () => soft(() => (x, y) => { ctx.clearRect(0, 0, w, h); const R = 220, G = 9
          for (let gy = Math.floor((y - R) / G) * G; gy < y + R; gy += G) { const dy = gy - y, half = Math.sqrt(Math.max(0, R * R - dy * dy)); if (half < 4) continue
            const gr = ctx.createLinearGradient(x - half, 0, x + half, 0), a = (1 - Math.abs(dy) / R) * 0.5; gr.addColorStop(0, 'oklch(0.4 0.2 264 / 0)'); gr.addColorStop(0.5, `oklch(0.4 0.2 264 / ${a})`); gr.addColorStop(1, 'oklch(0.4 0.2 264 / 0)'); ctx.fillStyle = gr; ctx.fillRect(x - half, gy, half * 2, 1) } }, 0.09),
        'Soft grain': () => soft(() => { const seed = Array.from({ length: 900 }, () => [Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random()]); return (x, y) => { ctx.clearRect(0, 0, w, h); ctx.fillStyle = BLUE
          for (const [dx, dy, r] of seed) { const d = Math.hypot(dx, dy); if (d > 1) continue; ctx.globalAlpha = Math.pow(1 - d, 1.5) * 0.55; ctx.fillRect(x + dx * 240, y + dy * 240, 1 + r * 1.6, 1 + r * 1.6) } ctx.globalAlpha = 1 } }, 0.08),
      }
      addEventListener('scroll', () => { const o = stage.getBoundingClientRect().bottom > innerHeight * 0.35 ? 1 : 0; canvas.style.opacity = o; document.querySelectorAll('.kai-soft').forEach(g => g.style.opacity = o) }, { passive: true })
      /* ---- the word under the pointer turns bold and blue ----
         Each word reserves the width of its bold form, so nothing around it shifts. */
      { const split = node => { [...node.childNodes].forEach(n => {
          if (n.nodeType === 3) { const f = document.createDocumentFragment()
            n.textContent.split(/(\s+)/).forEach(part => { if (!part.trim()) { if (part) f.append(part); return }
              const word = document.createElement('span'); word.className = 'kai-word'; word.dataset.t = part; word.textContent = part; f.append(word) })
            n.replaceWith(f) }
          else if (n.nodeType === 1 && !n.matches('[data-kai-clock], [data-kai-coords], br, button')) split(n) }) }
        panel.querySelectorAll('.kai-top p:not(.kai-name), .intro-lead, .kai-down a').forEach(split) }
      /* ---- cookie easter egg options ---- */
      { const egg = document.createElement('div'); egg.className = 'kai-egg'; egg.setAttribute('role', 'note'); panel.querySelector('.kai-in').append(egg)
        const small = (eaten = 0) => { const c = document.createElement('canvas'); c.width = c.height = 44; const x2 = c.getContext('2d'), ink = getComputedStyle(document.documentElement).getPropertyValue('--foreground').trim() || '#222', B = [[10, 1, 3.6], [0.5, 9.5, 3.8], [9, 9, 4.2], [4, 4, 9]]
          for (let y = 0; y < 11; y++) for (let x = 0; x < 11; x++) { if (Math.hypot(x - 5, y - 5) > 5.4 || B.slice(0, eaten).some(([bx, by, br]) => Math.hypot(x - bx, y - by) < br)) continue
            x2.fillStyle = ['3,3', '6,2', '7,6', '4,7', '2,5', '6,8', '8,4'].includes(`${x},${y}`) ? BLUE : ink; x2.fillRect(x * 4, y * 4, 3.4, 3.4) }
          return c }
        const EGGS = {
          'Tiny cookie': () => { let n = 0; const lines = ['No cookies here. Nothing to accept.', 'Except this one.', 'Go on, then.', 'All gone. Still nothing to accept.']
            const draw = () => { egg.innerHTML = `<span class="lab">${lines[n]}</span>`; egg.append(small(n)); egg.classList.toggle('open', n > 0) }
            egg.onclick = () => { n = (n + 1) % 4 === 0 && n === 3 ? 0 : Math.min(3, n + 1); if (egg.dataset.done) { n = 0; delete egg.dataset.done } else if (n === 3) egg.dataset.done = 1; draw() }; draw() },
          'Crumbs': () => { egg.onclick = null; egg.classList.remove('open'); egg.innerHTML = `<span class="lab">Crumbs only. This site sets no cookies.</span><span class="crumbs"><i></i><i></i><i></i></span>` },
          'Struck out': () => { egg.onclick = null; egg.classList.remove('open'); egg.innerHTML = `<span><span class="strike">Cookies</span><span class="after">&nbsp;None.</span></span>` },
          'Counter': () => { let k = 0; const say = ['', 'Still 0.', 'Checked again. 0.', 'Nothing to accept.']; egg.classList.remove('open')
            egg.innerHTML = `<span class="lab" data-s></span><span>Cookies: <span class="kai-digit" data-d><span>0</span></span></span>`
            egg.onclick = () => { k = k % 3 + 1; egg.querySelector('[data-s]').textContent = say[k]; egg.classList.add('open'); const cell = egg.querySelector('[data-d]'), old = cell.firstElementChild, next = document.createElement('span'); next.textContent = '0'; cell.append(next)
              const o = { duration: 450, easing: 'cubic-bezier(0.2,0.8,0.2,1)', fill: 'both' }; old.animate({ transform: ['none', 'translateY(-100%)'], opacity: [1, 0] }, o).onfinish = () => old.remove(); next.animate({ transform: ['translateY(100%)', 'none'], opacity: [0, 1] }, o) } },
          'Bracket note': () => { egg.onclick = null; egg.classList.remove('open'); egg.innerHTML = `<span class="lab">This site sets none. Nothing to accept.</span><span>[cookies]</span>` },
        }
        window.__nameMode = 'Scatter, then gather'
        /* ---- the paragraph is typed as a code object, then hands over to the original ---- */
        const bar = document.getElementById('kai-pick'); bar.querySelector('span').textContent = 'Object, then…'
        const orig = panel.querySelector('.kai-intro .typed'), out = orig.querySelector('[data-typed-out]'), note = document.getElementById('am-note')
        const alt = document.createElement('p'); alt.className = 'kai-alt mono'; alt.setAttribute('aria-hidden', 'true'); orig.after(alt); orig.hidden = true
        const ITEMS = ['make videos', 'take pictures', 'vibe code', 'read', 'travel', 'hike', 'draw', 'cook', 'run']
        const E = 'cubic-bezier(0.2,0.8,0.2,1)'
        let run = 0, choice = 'Run'
        const mk = (cls, text = '') => { const e = document.createElement('span'); if (cls) e.className = cls; e.textContent = text; alt.append(e); return e }
        const caret = () => { alt.querySelectorAll('.k-car').forEach(c => c.remove()); const c = document.createElement('span'); c.className = 'k-car'; alt.append(c) }
        const noCaret = () => alt.querySelectorAll('.k-car').forEach(c => c.remove())
        const typeIn = async (id, cls, text, ms) => { const e = mk(cls); for (const ch of text) { if (id !== run) return; e.textContent += ch; caret(); await wait(ms) } }
        const typeObject = async id => { const parts = [['', '{\n  '], ['k-key', 'also'], ['', ': ['], ...ITEMS.flatMap((it, i) => [['k-str', `"${it}"`], ['', i < ITEMS.length - 1 ? ((i + 1) % 5 === 0 ? ',\n    ' : ', ') : '']]), ['', '],\n  '], ...(window.__kaiSpeaks ? [['k-key', 'speaks'], ['', ': ['], ['k-str', '"English"'], ['', ', '], ['k-str', '"Español"'], ['', ', '], ['k-str', '"ಕನ್ನಡ"'], ['', ', '], ['k-str', '"हिन्दी"'], ['', ', '], ['k-str', '"Nederlands"'], ['', ', '], ['k-str', '"Deutsch"'], ['', '],\n  ']] : []), ['k-key', 'am'], ['', ': '], ['k-str', '"curious and creative"'], ['', '\n}']]
          for (const [cls, text] of parts) { if (id !== run) return; await typeIn(id, cls, text, 14) } }
        const reset = () => { if (note) orig.after(note); out.textContent = ''; out.classList.remove('k-soft'); orig.hidden = true; orig.getAnimations().forEach(a => a.cancel()); alt.getAnimations().forEach(a => a.cancel()); alt.hidden = false; alt.textContent = ''; alt.style.cssText = '' }
        const original = () => { alt.hidden = true; orig.hidden = false; window.__finishTyped && window.__finishTyped(); orig.querySelectorAll('.typed-item').forEach(x => x.removeAttribute('data-struck')) }
        const HAND = {
          'Run': async id => { noCaret(); const chip = mk('k-tab', 'run ▸'); chip.style.marginLeft = '1em'; await wait(500); if (id !== run) return
            chip.animate([{ transform: 'scale(1)' }, { transform: 'scale(.88)', background: 'oklch(0.4 0.2 264)', color: '#fff' }, { transform: 'scale(1)' }], { duration: 260 }); await wait(300); if (id !== run) return
            original(); AFTER[after](id) }, // the result simply appears in place of the code
          'Select and replace': async id => { noCaret(); const spans = [...alt.children]
            for (const sp of spans) { if (id !== run) return; sp.style.background = 'oklch(0.4 0.2 264 / .22)'; await wait(14) }
            await wait(450); if (id !== run) return; original(); orig.animate({ opacity: [0.2, 1] }, { duration: 300 }) },
          'Backspace': async id => { const spans = [...alt.children].filter(x => !x.classList.contains('k-car'))
            for (let i = spans.length - 1; i >= 0; i--) { while (spans[i].textContent) { if (id !== run) return; spans[i].textContent = spans[i].textContent.slice(0, -3); caret(); await wait(9) } spans[i].remove() }
            if (id !== run) return; original(); orig.animate({ clipPath: ['inset(0 100% 0 0)', 'inset(0 0 0 0)'] }, { duration: 1100, easing: 'ease-out' }) },
          'Strip the syntax': async id => { noCaret(); const junk = [...alt.children].filter(x => !x.classList.contains('k-str'))
            junk.forEach(x => x.animate({ opacity: [1, 0] }, { duration: 450, fill: 'forwards' }))
            ;[...alt.querySelectorAll('.k-str')].forEach(x => x.animate({ color: ['oklch(0.22 0 0)', 'oklch(0.22 0 0)'] }, { duration: 450 }))
            await wait(700); if (id !== run) return
            await alt.animate({ opacity: [1, 0] }, { duration: 250, fill: 'forwards' }).finished; if (id !== run) return
            original(); orig.animate({ opacity: [0, 1] }, { duration: 450 }) },
          'Wipe down': async id => { noCaret(); await wait(300)
            await alt.animate({ clipPath: ['inset(0 0 0 0)', 'inset(100% 0 0 0)'] }, { duration: 450, easing: E, fill: 'forwards' }).finished; if (id !== run) return
            original(); orig.animate({ clipPath: ['inset(0 0 100% 0)', 'inset(0 0 0 0)'] }, { duration: 600, easing: E }) },
          'Compile line': async id => { noCaret(); const line = document.createElement('span'); line.style.cssText = 'display:block;height:2px;margin-top:.6em;background:oklch(0.4 0.2 264);transform-origin:left;width:min(100%,34rem)'; alt.append(line)
            await line.animate({ transform: ['scaleX(0)', 'scaleX(1)'] }, { duration: 800, easing: E, fill: 'forwards' }).finished; if (id !== run) return
            await alt.animate({ opacity: [1, 0] }, { duration: 200, fill: 'forwards' }).finished; if (id !== run) return
            original(); orig.animate({ opacity: [0, 1], transform: ['translateY(6px)', 'none'] }, { duration: 450, easing: E }) },
          'Blur across': async id => { noCaret(); await wait(300)
            await alt.animate({ opacity: [1, 0], filter: ['blur(0)', 'blur(10px)'] }, { duration: 420, fill: 'forwards' }).finished; if (id !== run) return
            original(); orig.animate({ opacity: [0, 1], filter: ['blur(10px)', 'blur(0)'] }, { duration: 520 }) },
        }
        /* ---- how the result arrives once Run has been pressed ---- */
        let after = 'Appear'
        const letters = () => { const list = []
          const walk = node => [...node.childNodes].forEach(n => { if (n.nodeType === 3) { const f = document.createDocumentFragment(); for (const ch of n.textContent) { const c = document.createElement('span'); c.className = 'k-c'; c.textContent = ch; f.append(c); list.push(c) } n.replaceWith(f) } else if (n.nodeType === 1 && !n.matches('.am-note, .reveal-note')) walk(n) })
          walk(out); return list }
        const wordsOf = list => { const groups = [[]]; list.forEach(c => { if (!c.textContent.trim()) groups.push([]); groups.at(-1).push(c) }); return groups.filter(g => g.length) }
        const AFTER = {
          'Appear': async () => {},
          'Typed': async id => { const L = letters(), car = document.createElement('span'); car.className = 'k-car'
            for (const c of L) { if (id !== run) return; c.classList.add('on'); c.after(car); await wait(/[.,…]/.test(c.textContent) ? 130 : 17) }
            await wait(900); car.remove() },
          'Typed, slower end': async id => { const L = letters(), car = document.createElement('span'); car.className = 'k-car', big = new Set(orig.querySelectorAll('.typed-end .k-c'))
            for (const c of L) { if (id !== run) return; c.classList.add('on'); c.after(car); await wait(big.has(c) ? 55 : /[.,…]/.test(c.textContent) ? 130 : 14) }
            await wait(900); car.remove() },
          'Word by word': async id => { const W = wordsOf(letters()); out.classList.add('k-soft')
            for (const g of W) { if (id !== run) return; g.forEach(c => c.classList.add('on')); await wait(75) } },
          'Printed': async id => { const W = wordsOf(letters())
            for (const g of W) { if (id !== run) return; g.forEach(c => c.classList.add('on')); await wait(95) } },
          'Letters fade in': async id => { const L = letters(); out.classList.add('k-soft')
            const order = L.map((c, i) => [c, Math.random() * 900 + i * 4]); order.forEach(([c, d]) => setTimeout(() => { if (id === run) c.classList.add('on') }, d))
            // once every letter is in, put the words back as plain text so the dotted underlines draw as one line
            await wait(1500); if (id !== run) return
            const parents = new Set(L.map(c => c.parentNode)); L.forEach(c => c.replaceWith(c.textContent)); parents.forEach(p => p.normalize()); out.classList.remove('k-soft') },
          'Rise': async id => { orig.animate({ opacity: [0, 1], transform: ['translateY(10px)', 'none'] }, { duration: 500, easing: E }) },
          'Line by line': async id => { const tail = [...orig.querySelectorAll('.typed-close, .typed-end')]; tail.forEach(x => x.style.opacity = 0)
            orig.animate({ opacity: [0, 1], transform: ['translateY(10px)', 'none'] }, { duration: 500, easing: E }); await wait(800); if (id !== run) return
            tail.forEach((x, i) => { x.style.opacity = ''; x.animate({ opacity: [0, 1], transform: ['translateY(8px)', 'none'] }, { duration: 500, delay: i * 250, easing: E, fill: 'backwards' }) }) },
          'Blur in': async id => { orig.animate({ opacity: [0, 1], filter: ['blur(12px)', 'blur(0)'] }, { duration: 700, easing: 'ease-out' }) },
          'Wipe': async id => { orig.animate({ clipPath: ['inset(0 100% 0 0)', 'inset(0 0 0 0)'] }, { duration: 1100, easing: 'ease-out' }) },
        }
        const play = async () => { const id = ++run; reset()
          if (calm) return original()
          await wait(350); await typeObject(id); if (id !== run) return; await wait(650); if (id !== run) return; HAND[choice](id) }
        window.__kaiPlay = play
        bar.querySelector('span').textContent = 'After Run'
        Object.keys(AFTER).forEach((name, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.setAttribute('aria-pressed', i === 0)
          b.onclick = () => { after = name; bar.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); play() }; bar.append(b) })
        /* the line under the clock: what I am probably doing at this hour in Amsterdam */
        { const line = document.querySelector('[data-kai-offset]')
          // [from hour, line], weekdays then weekends; each line is three words at most
          const WEEK = [[0, 'Sleeping'], [7, 'Listening to music'], [9, 'Main questing'], [17, 'Side questing'], [19, 'Cooking'], [20, 'Vibe coding'], [23, 'Studying']]
          const REST = [[0, 'Sleeping'], [9, 'Waiting for film'], [12, 'Lost on purpose'], [16, 'Side questing'], [18, 'Cooking'], [20, 'Listening to music'], [22, 'Vibe coding']]
          const guess = () => { const d = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Amsterdam' })), hr = d.getHours(), we = [0, 6].includes(d.getDay())
            const doing = (we ? REST : WEEK).filter(([from]) => hr >= from).at(-1)[1]
            line.innerHTML = `${doing}.`.split(' ').map(w => `<span class="kai-word" data-t="${w}">${w}</span>`).join(' ') }
          guess(); setInterval(guess, 60000) }
        /* ---- top menu options ---- */
        { const bar3 = document.getElementById('kai-pick'); bar3.querySelectorAll('button').forEach(b => b.remove()); bar3.querySelector('span').textContent = 'Top menu'
          const Y = { 'Current': null, 'Quiet': null, 'Name in the bar': 22.5, 'Two links': 22.5, 'After the landing': 22.5 }
          const set = name => { document.documentElement.dataset.bar = name; window.__nameY = innerWidth < 760 ? undefined : (Y[name] ?? undefined)
            bar3.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.textContent === name)); window.ScrollTrigger && ScrollTrigger.refresh() }
          Object.keys(Y).forEach(name => { const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.onclick = () => set(name); bar3.append(b) })
          addEventListener('scroll', () => document.documentElement.toggleAttribute('data-past', stage.getBoundingClientRect().bottom < 90), { passive: true })
          set('Quiet'); bar3.querySelectorAll('button').forEach(b => b.remove()) }
        /* ---- languages: point at a code and the headline says itself in that language ---- */
        { const row = panel.querySelector('[data-kai-langs]'), lead = panel.querySelector('.kai-intro .intro-lead'); lead.classList.add('kai-said')
          const other = lead.cloneNode(false); other.removeAttribute('id'); other.classList.add('kai-said', 'swap'); other.hidden = true; other.setAttribute('aria-hidden', 'true'); lead.after(other)
          const SAY = { EN: null, ES: ['es', 'Soy un abogado que construye,'], KN: ['kn', 'ನಾನು ನಿರ್ಮಿಸುವ ವಕೀಲ,'], HI: ['hi', 'मैं एक वकील हूँ जो बनाता है,'], NL: ['nl', 'Ik ben een jurist die bouwt,'], DE: ['de', 'Ich bin ein Jurist, der baut,'] }
          let pinned = 'EN', timer = 0
          const show = code => { clearTimeout(timer); row.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.textContent === code))
            const from = lead.hidden ? other : lead; from.classList.add('swap')
            timer = setTimeout(() => { const t = SAY[code]; lead.hidden = !!t; other.hidden = !t; if (t) { other.lang = t[0]; other.textContent = t[1] }
              const to = t ? other : lead; to.classList.add('swap'); requestAnimationFrame(() => requestAnimationFrame(() => to.classList.remove('swap'))) }, 160) }
          Object.keys(SAY).forEach(code => { const b = document.createElement('button'); b.type = 'button'; b.textContent = code; b.setAttribute('aria-pressed', code === 'EN')
            b.onpointerenter = () => show(code); b.onfocus = () => show(code); b.onclick = () => { pinned = code; show(code) }; row.append(b) })
          row.onpointerleave = () => show(pinned)
          /* ---- other ways to show the languages ---- */
          const wrap = document.createElement('div'); wrap.className = 'kai-headwrap'; lead.before(wrap); wrap.append(lead, other)
          const hello = document.createElement('p'); hello.className = 'kai-hello'; hello.innerHTML = '<span class="kai-digit"><span>Hello,</span></span>'; hello.hidden = true; wrap.before(hello)
          const tag = document.createElement('div'); tag.className = 'kai-tag'; tag.hidden = true; document.body.append(tag)
          const CODES = Object.keys(SAY), GREET = ['Hello,', 'Hola,', 'ನಮಸ್ಕಾರ,', 'नमस्ते,', 'Hoi,', 'Hallo,']
          let mode = 'Codes', loop = 0, gi = 0, restore = () => {}
          const native = document.createElement('p'); native.className = 'kai-native kai-langs'; native.hidden = true; wrap.after(native)
          ;[['ES', 'Español'], ['KN', 'ಕನ್ನಡ'], ['HI', 'हिन्दी'], ['NL', 'Nederlands'], ['DE', 'Deutsch']].forEach(([code, label]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onpointerenter = () => show(code); b.onfocus = () => show(code); b.onpointerleave = () => show('EN'); native.append(b) })
          const rollHello = () => { gi = (gi + 1) % GREET.length; const cell = hello.firstElementChild, old = cell.firstElementChild, next = document.createElement('span'); next.textContent = GREET[gi]; cell.append(next)
            const o = { duration: 500, easing: 'cubic-bezier(0.2,0.8,0.2,1)', fill: 'both' }; old.animate({ transform: ['none', 'translateY(-100%)'], opacity: [1, 0] }, o).onfinish = () => old.remove(); next.animate({ transform: ['translateY(100%)', 'none'], opacity: [0, 1] }, o) }
          const WAYS = {
            'Codes': () => { row.hidden = false },
            'Rolling hello': () => { hello.hidden = false; loop = setInterval(rollHello, 1900) },
            'Arrives in another language': () => { const pick = CODES[1 + Math.floor(Math.random() * 5)]; show(pick); loop = setTimeout(() => show('EN'), 1700) },
            'Hover the headline': () => { let i = 0; wrap.onpointerenter = () => { i = 0; clearInterval(loop); const step = () => { i = i % 5 + 1; show(CODES[i]) }; step(); loop = setInterval(step, 1300) }; wrap.onpointerleave = () => { clearInterval(loop); show('EN') } },
            'Pointer tag': () => { let i = 0; const step = () => { i = i % 5 + 1; tag.lang = SAY[CODES[i]][0]; tag.textContent = SAY[CODES[i]][1] }
              wrap.onpointerenter = () => { step(); tag.hidden = false; clearInterval(loop); loop = setInterval(step, 1400) }; wrap.onpointermove = e => { tag.style.transform = `translate(${e.clientX + 16}px, ${e.clientY + 18}px)` }; wrap.onpointerleave = () => { tag.hidden = true; clearInterval(loop) } },
            'In the code': () => { window.__kaiSpeaks = true; window.__kaiPlay && window.__kaiPlay() },
            'Native names line': () => { native.hidden = false },
            'Key words roll': () => { const law = lead.querySelector('.reveal'), built = [...lead.querySelectorAll('.kai-word')].at(-1), PAIR = [['abogado', 'construye,'], ['ವಕೀಲ', 'ನಿರ್ಮಿಸುತ್ತಾನೆ,'], ['वकील', 'बनाता है,'], ['jurist', 'bouwt,'], ['Jurist', 'baut,']]; let i = 0
              const put = (a, b2) => [[law, a], [built, b2]].forEach(([el2, t]) => el2.animate({ opacity: [1, 0] }, { duration: 160, fill: 'forwards' }).onfinish = () => { el2.firstChild.textContent = t; el2.dataset.t && (el2.dataset.t = t); el2.animate({ opacity: [0, 1] }, { duration: 220, fill: 'forwards' }) })
              restore = () => { law.firstChild.textContent = 'lawyer'; built.firstChild.textContent = 'builds,'; built.dataset.t = 'builds,' }
              loop = setInterval(() => { put(...PAIR[i]); i = (i + 1) % PAIR.length; setTimeout(() => put('lawyer', 'builds,'), 1500) }, 3200) },
          }
          const bar4 = document.getElementById('kai-pick'); bar4.querySelector('span').textContent = 'Languages'
          const use = name => { clearInterval(loop); clearTimeout(loop); restore(); restore = () => {}; native.hidden = true; wrap.onpointerenter = wrap.onpointerleave = wrap.onpointermove = null; row.hidden = true; hello.hidden = true; tag.hidden = true; window.__kaiSpeaks = false; show('EN'); pinned = 'EN'; mode = name
            bar4.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.textContent === name)); WAYS[name]() }
          Object.keys(WAYS).forEach(name => { const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.onclick = () => use(name); bar4.append(b) })
          // the headline stays in English: no language switching on the landing
          use('Codes'); row.remove(); native.remove()
          /* ---- what the "Hello" in the top bar could be instead ---- */
          const pill = document.querySelector('.topbar .pill-greeting'), mine = document.createElement('span'); pill.append(mine)
          const bar5 = bar4.cloneNode(false); bar5.id = 'kai-pick2'; bar5.style.bottom = '64px'; bar5.innerHTML = '<span>Hello in the bar</span>'; bar4.before(bar5)
          let hl = 0
          const NAMES = ['English', 'Español', 'ಕನ್ನಡ', 'हिन्दी', 'Nederlands', 'Deutsch']
          const HELLO = {
            'Cycling hello': () => { mine.textContent = '' },
            'Six languages': () => { mine.textContent = '6 languages' },
            'Codes': () => { mine.textContent = 'EN ES KN HI NL DE' },
            'Names roll': () => { let i = 0; mine.innerHTML = '<span class="kai-digit"><span>English</span></span>'
              hl = setInterval(() => { i = (i + 1) % NAMES.length; const cell = mine.firstElementChild, old = cell.firstElementChild, next = document.createElement('span'); next.textContent = NAMES[i]; cell.append(next)
                const o = { duration: 500, easing: 'cubic-bezier(0.2,0.8,0.2,1)', fill: 'both' }; old.animate({ transform: ['none', 'translateY(-100%)'], opacity: [1, 0] }, o).onfinish = () => old.remove(); next.animate({ transform: ['translateY(100%)', 'none'], opacity: [0, 1] }, o) }, 1900) },
            'Hello, on hover': () => { let i = 0; mine.textContent = 'Hello'; pill.onpointerenter = () => { hl = setInterval(() => { i = (i + 1) % GREET.length; mine.textContent = GREET[i].replace(',', '') }, 220) }; pill.onpointerleave = () => { clearInterval(hl); i = 0; mine.textContent = 'Hello' } },
            'I speak…': () => { mine.textContent = 'I speak…' },
            'Hidden': () => { mine.textContent = '' },
          }
          const hello2 = name => { clearInterval(hl); pill.onpointerenter = pill.onpointerleave = null; document.documentElement.dataset.hello = name; bar5.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.textContent === name)); HELLO[name]() }
          Object.keys(HELLO).forEach(name => { const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.onclick = () => hello2(name); bar5.append(b) })
          hello2('I speak…'); bar5.remove(); bar4.style.display = 'none' }
        /* ---- proposed menu wording (toggle against today's) ---- */
        { const cm = document.getElementById('contents-menu'), lm = document.getElementById('languages-menu'), oldC = cm.innerHTML, oldL = lm.innerHTML
          const newC = `<li><a href="#intro">Start</a></li><li><a href="#projects">Projects</a></li><li><a href="#experience">Background</a></li><li><a href="#film">On film</a></li><li><a href="#places">Places</a></li>`
          const L = [['English', 'en', 'Every day'], ['Nederlands', 'nl', 'Some days'], ['हिन्दी', 'hi', 'At home'], ['ಕನ್ನಡ', 'kn', 'At home'], ['Español', 'es', 'Fluently'], ['Deutsch', 'de', 'Ein bisschen']]
          const newL = `<ul>${L.map(([n, l, how]) => `<li lang="${l}"><span class="lang-native">${n}</span><span class="lang-name" lang="en">${how}</span></li>`).join('')}</ul><p class="languages-note">The site stays in English.</p>`
          const bar6 = document.getElementById('kai-pick').cloneNode(false); bar6.id = 'kai-pick3'; bar6.style.display = ''; bar6.innerHTML = '<span>Menus</span>'; document.body.append(bar6)
          const put = which => { cm.innerHTML = which === 'Proposed' ? newC : oldC; lm.innerHTML = which === 'Proposed' ? newL : oldL; bar6.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.textContent === which)) }
          ;['Proposed', 'Today'].forEach(n => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.onclick = () => put(n); bar6.append(b) }); put('Proposed') }
        EGGS['Crumbs']() }
      const pick = document.getElementById('kai-pick')
      const choose = name => { stop(); stop = (calm ? FX.None : FX[name])(); }
      
      choose('None')

      // (the old pop-up cookie notice was replaced by the crumbs in the corner)
    })()
