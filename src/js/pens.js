// The pen cup: highlight, cross out, draw and erase on the page. Marks stay in this browser only.
// Text marks use the CSS Custom Highlight API, so the page's own HTML never changes.
(() => {
  const $ = id => document.getElementById(id);
  const root = document.querySelector('main'), col = document.querySelector('.col');
  const cup = $('cup'), talk = $('talk'), mugsay = $('mugsay'), doodles = $('doodles');
  if (!window.CSS || !CSS.highlights || !window.Highlight) return; // older browsers simply get the page
  document.body.append(cup); // it sits on the page, it is not part of it
  cup.hidden = false;

  const pens = [...cup.querySelectorAll('.pen')];
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const KEY = 'notebook-marks';
  const LINES = {
    blue: { pick: ['Draw anywhere you like.', 'I was just thinking about clouds.'], use: ['Pretty.', 'Is it a boat?', 'I like where this is going.'] },
    yellow: { pick: ['Some words here have stories. Highlight them!'], use: ['Ooh, good bit!', 'Yes! That one!', 'Love it. More!'] },
    red: { pick: ['Finally. What are we cutting?'], use: ['Needed cutting.', 'Better.', 'Wordy. Gone.'] },
    eraser: { pick: ['Sorry in advance.'], use: ['Sorry. Sorry.', 'It was like that when I got here.'] },
  };
  const any = list => list[Math.floor(Math.random() * list.length)];

  /* ---------- text positions: every mark is a start and end in the page's text ---------- */
  const nodes = [];
  let text = '';
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, n => n.parentElement.closest('script,style') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT);
  while (walk.nextNode()) { nodes.push({ node: walk.currentNode, start: text.length }); text += walk.currentNode.data; }
  const place = i => { let k = nodes.length - 1; while (k > 0 && nodes[k].start > i) k--; return [nodes[k].node, Math.min(i - nodes[k].start, nodes[k].node.length)]; };
  const rangeOf = (s, e) => { const r = new Range(); r.setStart(...place(s)); const [n, o] = place(e - 1); r.setEnd(n, o + 1); return r; };
  function offset(node, o) {
    const hit = nodes.find(n => n.node === node);
    if (hit) return hit.start + o;
    const r = new Range(); r.setStart(node, o); // an element boundary: count the text before it
    const next = nodes.find(n => r.comparePoint(n.node, 0) >= 0);
    return next ? next.start : text.length;
  }
  function caret(x, y) {
    const c = document.caretPositionFromPoint?.(x, y), r = c ? null : document.caretRangeFromPoint?.(x, y);
    const node = c ? c.offsetNode : r?.startContainer, o = c ? c.offset : r?.startOffset;
    return node && root.contains(node) ? offset(node, o) : null;
  }

  /* ---------- saved state ---------- */
  let marks = [], strokes = [];
  try {
    const saved = JSON.parse(localStorage[KEY] || '{}');
    strokes = saved.strokes || [];
    for (const m of saved.marks || []) {
      const s = text.slice(m.s, m.e) === m.t ? m.s : text.indexOf(m.t); // the page may have changed since
      if (m.t && s >= 0) marks.push({ pen: m.pen, s, e: s + m.t.length });
    }
  } catch (e) { marks = []; strokes = []; }
  const save = () => { try { localStorage[KEY] = JSON.stringify({ marks: marks.map(m => ({ ...m, t: text.slice(m.s, m.e) })), strokes }); } catch (e) { /* private window */ } };

  /* ---------- hidden margin notes ---------- */
  const secrets = JSON.parse($('secrets').textContent).map(s => ({ ...s, s: text.indexOf(s.find) })).filter(s => s.s >= 0).map(s => ({ ...s, e: s.s + s.find.length }));
  const covered = s => marks.some(m => m.pen === 'yellow' && Math.min(m.e, s.e) - Math.max(m.s, s.s) >= s.find.length * .6);
  const found = () => secrets.filter(s => s.el);

  function layNotes() {
    const top = col.getBoundingClientRect().top, photo = document.querySelector('.me');
    const wide = innerWidth > 1190;
    let free = wide && photo ? Math.ceil((photo.offsetTop + photo.offsetHeight) / 32) * 32 : 0;
    for (const s of found().sort((a, b) => a.s - b.s)) {
      s.el.classList.toggle('slip', !wide);
      if (!wide) { s.el.style.top = ''; continue; }
      const at = Math.max(free, Math.floor((rangeOf(s.s, s.e).getBoundingClientRect().top - top) / 32) * 32);
      s.el.style.top = at + 'px';
      free = at + Math.ceil(s.el.offsetHeight / 32) * 32 + 32;
    }
  }
  function notes(announce) {
    let fresh = null;
    for (const s of secrets) {
      if (covered(s) && !s.el) {
        s.el = document.createElement('p');
        s.el.className = 'margin-note';
        s.el.textContent = s.note;
        col.append(s.el);
        fresh = s;
      } else if (!covered(s) && s.el) { s.el.remove(); s.el = null; }
    }
    layNotes();
    if (!fresh || !announce) return false;
    const n = found().length;
    found().forEach(s => s.el.classList.toggle('now', s === fresh));
    fresh.el.dataset.count = `${n} of ${secrets.length} found`; // shown on small screens, where the note is a slip
    if (n < secrets.length && innerWidth <= 1190) talk.classList.remove('on');
    else if (n < secrets.length) chat(`${n} of ${secrets.length} stories found. Keep looking!`, 5000);
    else {
      setTimeout(() => chat('You found all of them. Now I’m curious about you.', 12000, ['Say hi', () => { location.href = 'https://www.linkedin.com/in/singhkunal2050'; }]), innerWidth > 1190 ? 0 : 6200);
      pens.forEach((p, i) => hop(p, i * 110));
    }
    return true;
  }

  /* ---------- painting ---------- */
  function paint() {
    for (const pen of ['yellow', 'red']) CSS.highlights.set('pen-' + pen, new Highlight(...marks.filter(m => m.pen === pen).map(m => rangeOf(m.s, m.e))));
  }
  const curve = p => p.slice(1).reduce((d, [x, y], i) => d + `Q${p[i][0]} ${p[i][1]} ${(p[i][0] + x) / 2} ${(p[i][1] + y) / 2}`, `M${p[0][0]} ${p[0][1]}`);
  function draw() { // drawings only make sense at the width they were drawn at
    doodles.replaceChildren(...strokes.filter(s => Math.abs(s.w - col.offsetWidth) < 2).map(s => {
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      el.setAttribute('d', curve(s.p)); s.el = null; return el;
    }));
  }
  function mark(pen, s, e) {
    while (s < e && /\s/.test(text[s])) s++;
    while (e > s && /\s/.test(text[e - 1])) e--;
    if (e - s < 2) return;
    for (const m of marks.filter(m => m.pen === pen && m.s <= e && m.e >= s)) { s = Math.min(s, m.s); e = Math.max(e, m.e); }
    marks = marks.filter(m => !(m.pen === pen && m.s >= s && m.e <= e));
    marks.push({ pen, s, e });
    paint(); save();
    if (!notes(true)) chat(any(LINES[pen].use));
  }
  function rub(x, y) {
    const i = caret(x, y), c = col.getBoundingClientRect(), px = x - c.left, py = y - c.top;
    const m = marks.length, k = strokes.length;
    if (i !== null) marks = marks.filter(a => {
      if (i < a.s || i > a.e) return true;
      return ![...rangeOf(a.s, a.e).getClientRects()].some(r => x > r.left - 6 && x < r.right + 6 && y > r.top - 6 && y < r.bottom + 6);
    });
    strokes = strokes.filter(s => Math.abs(s.w - col.offsetWidth) >= 2 || !s.p.some(([a, b]) => Math.hypot(a - px, b - py) < 16));
    if (marks.length === m && strokes.length === k) return;
    paint(); draw(); notes(false); save();
    chat(any(LINES.eraser.use));
  }

  /* ---------- talking ---------- */
  let hush = 0;
  function chat(line, ms = 3200, action) {
    talk.textContent = line;
    if (action) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'u'; b.textContent = action[0]; b.onclick = action[1];
      talk.append(' ', b);
    }
    talk.classList.add('on');
    clearTimeout(hush);
    hush = setTimeout(() => talk.classList.remove('on'), ms);
  }
  function hop(el, delay = 0) {
    if (calm) return;
    el.querySelector('svg').animate([{ transform: 'none' }, { transform: 'translateY(-26px) scaleY(1.04)', offset: .4 }, { transform: 'translateY(0) scaleY(.94)', offset: .8 }, { transform: 'none' }], { duration: 480, delay, easing: 'ease-out' });
  }

  /* ---------- picking a pen up ---------- */
  let held = null, ghost = null;
  function put() {
    if (!held) return;
    const pen = pens.find(p => p.dataset.pen === held);
    pen.classList.remove('out'); pen.setAttribute('aria-pressed', 'false');
    ghost.remove(); ghost = held = null;
    delete document.documentElement.dataset.pen;
    mugsay.textContent = 'borrow one';
    hop(pen);
  }
  function take(pen, e) {
    const same = held === pen.dataset.pen;
    put();
    if (same) return;
    held = pen.dataset.pen;
    pen.classList.add('out'); pen.setAttribute('aria-pressed', 'true');
    document.documentElement.dataset.pen = held;
    ghost = document.createElement('div');
    ghost.className = 'held';
    ghost.append(pen.querySelector('svg').cloneNode(true));
    document.body.append(ghost);
    if (e.clientX) follow(e);
    getSelection().removeAllRanges();
    mugsay.textContent = 'put it back';
    const tap = matchMedia('(hover:none)').matches;
    const clear = held === 'eraser' && (marks.length || strokes.length) ? ['Wipe everything', () => { marks = []; strokes = []; paint(); draw(); notes(false); save(); chat('Good as new.'); }] : null;
    chat(tap && held === 'blue' ? 'Draw with one finger, scroll with two.' : tap && held !== 'eraser' ? 'Tap a sentence. Some have stories!' : any(LINES[held].pick), 5000, clear);
  }
  pens.forEach(p => p.addEventListener('click', e => take(p, e)));
  $('mug').addEventListener('click', () => held ? put() : (chat('Pick one. We don’t bite.'), pens.forEach((p, i) => hop(p, i * 90))));
  addEventListener('keydown', e => { if (e.key === 'Escape') put(); });

  /* ---------- using it ---------- */
  const texty = () => held === 'yellow' || held === 'red';
  let stroke = null, swipe = null, moved = false, pressed = false;
  const usable = e => held && !e.button && !e.target.closest('.cup, header, footer');
  const spot = e => { const c = col.getBoundingClientRect(); return [Math.round(e.clientX - c.left), Math.round(e.clientY - c.top)]; };

  addEventListener('pointerdown', e => {
    moved = false;
    if (!usable(e)) return;
    pressed = true;
    if (held === 'eraser') rub(e.clientX, e.clientY);
    if (texty() && e.pointerType !== 'touch') { const i = caret(e.clientX, e.clientY); swipe = i === null ? null : { from: i, to: i }; }
    if (held === 'blue') {
      stroke = { w: col.offsetWidth, p: [spot(e)] };
      doodles.append(stroke.el = document.createElementNS('http://www.w3.org/2000/svg', 'path'));
    }
  });
  addEventListener('pointermove', e => {
    near(e);
    if (!held) return;
    follow(e);
    if (!pressed) return;
    if (held === 'eraser') rub(e.clientX, e.clientY);
    if (swipe) {
      const i = caret(e.clientX, e.clientY);
      if (i === null || i === swipe.to) return;
      swipe.to = i; moved = true;
      CSS.highlights.set('live-' + held, new Highlight(...(i === swipe.from ? [] : [rangeOf(Math.min(i, swipe.from), Math.max(i, swipe.from))])));
    }
    if (stroke) {
      const p = spot(e), last = stroke.p[stroke.p.length - 1];
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 3) return;
      stroke.p.push(p); moved = true;
      stroke.el.setAttribute('d', curve(stroke.p));
    }
  }, { passive: true });
  function up(e) {
    pressed = false;
    if (swipe) {
      const { from, to } = swipe;
      swipe = null;
      CSS.highlights.delete('live-' + held);
      if (e.type !== 'pointercancel' && from !== to) mark(held, Math.min(from, to), Math.max(from, to));
    }
    if (stroke) {
      const { w, p, el } = stroke;
      stroke = null;
      if (p.length < 3 || e.type === 'pointercancel') { el.remove(); return; }
      strokes.push({ w, p }); strokes = strokes.slice(-150);
      save(); chat(any(LINES.blue.use));
    }
  }
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);

  // The pens do their own selecting, so dragging across a link works too
  addEventListener('mousedown', e => { if (usable(e)) e.preventDefault(); });
  addEventListener('click', e => {
    if (!held || e.target.closest('.cup')) return;
    const finger = e.pointerType === 'touch' && !e.target.closest('header, footer');
    if (moved || finger) e.preventDefault(); // a mark, not a visit to the link
    if (!finger || held === 'blue' || held === 'eraser') return;
    const i = caret(e.clientX, e.clientY), block = e.target.closest('li, p, h1, h2, figcaption');
    if (i === null || !block || !root.contains(block)) return;
    const date = block.querySelector('time'), skip = date ? date.textContent.length : 0;
    const s0 = offset(block, 0) + skip, all = text.slice(s0, s0 + block.textContent.length - skip);
    if (i < s0) return;
    let from = 0;
    for (const part of all.split(/(?<=[.!?])\s+/)) {
      const a = all.indexOf(part, from), b = a + part.length;
      if (i - s0 <= b + 1) { mark(held, s0 + a, s0 + b); break; }
      from = b;
    }
  }, true);
  addEventListener('dragstart', e => held && e.preventDefault());

  /* ---------- being alive ---------- */
  function follow(e) {
    ghost.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
    ghost.classList.toggle('away', e.pointerType === 'touch' || !!e.target.closest?.('.cup'));
    if (held !== 'yellow') return;
    const warm = secrets.some(s => !s.el && [...rangeOf(s.s, s.e).getClientRects()].some(r => Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)) < 46));
    ghost.classList.toggle('warm', warm);
  }
  let nap = 0, looking = false;
  const doze = () => cup.classList.add('asleep');
  function near(e) {
    if (looking) return;
    looking = true;
    requestAnimationFrame(() => {
      looking = false;
      const c = cup.getBoundingClientRect();
      const close = Math.hypot(Math.max(c.left - e.clientX, 0), Math.max(c.top - e.clientY, 0)) < 240;
      if (close || held) { cup.classList.remove('asleep'); clearTimeout(nap); nap = setTimeout(doze, 9000); }
      if (cup.classList.contains('asleep')) return;
      for (const p of pens) {
        const r = p.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - 30, d = Math.hypot(dx, dy) || 1;
        p.style.setProperty('--ex', (dx / d * 2.4).toFixed(1) + 'px');
        p.style.setProperty('--ey', (dy / d * 2.4).toFixed(1) + 'px');
      }
    });
  }
  let was = col.offsetWidth;
  addEventListener('resize', () => { layNotes(); if (col.offsetWidth !== was) { was = col.offsetWidth; draw(); } });
  col.append(doodles);
  paint(); draw(); notes(false);
  addEventListener('load', layNotes);
  document.fonts.ready.then(layNotes);
  nap = setTimeout(doze, 9000);
  setTimeout(() => pens.forEach((p, i) => hop(p, i * 90)), 1200);
})();
