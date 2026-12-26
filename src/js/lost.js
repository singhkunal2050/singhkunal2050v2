// 404: draw a line from the X to a place on the page, and go there.
const $ = id => document.getElementById(id);
const map = $('map'), ink = $('ink'), say = $('say'), again = $('again'), wanted = $('wanted');
const places = [...map.querySelectorAll('a')];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const HINT = 'Draw a line from the X to where you want to go.';

/* 1. What were they looking for? Cross it out and suggest the closest page. */
const words = s => s.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 1 && !/^(blogs?|snippets?|html?|the|and|to|in|of|for|with|your|a|\d+)$/.test(w));

function typos(a, b) {
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
    row = next;
  }
  return row[b.length];
}
const alike = (a, b) => {
  if (a === b) return 1;
  if (Math.min(a.length, b.length) >= 4 && (a.startsWith(b) || b.startsWith(a))) return 0.85;
  return Math.max(a.length, b.length) >= 5 && typos(a, b) <= 2 ? 0.7 : 0;
};
function closest(path) {
  const asked = words(path);
  if (!asked.length) return null;
  const pages = JSON.parse($('pages').textContent);
  // One word, like /project: try the main pages before the posts
  const main = asked.length === 1 && pages.find(([url]) => /^\/\w+\/$/.test(url) && alike(asked[0], url.slice(1, -1)));
  if (main) return { url: main[0], title: main[1] };
  let best = null, top = 0.55;
  for (const [url, title] of pages) {
    const has = words(url + ' ' + title);
    const score = asked.reduce((sum, w) => sum + Math.max(0, ...has.map(h => alike(w, h))), 0) / asked.length;
    if (score > top) { top = score; best = { url, title }; }
  }
  return best;
}

let path = location.pathname;
try { path = decodeURIComponent(path); } catch (e) { /* keep it as typed */ }
if (!/^\/404(\.html)?\/?$/.test(path)) {
  const del = document.createElement('del'), ins = document.createElement('ins'), found = closest(path);
  del.textContent = path.length > 44 ? path.slice(0, 43) + '…' : path;
  if (found) {
    const a = document.createElement('a');
    a.href = found.url;
    a.textContent = found.title + '?';
    ins.append(a);
    const spot = $('match');
    spot.href = found.url;
    spot.querySelector('i').textContent = 'this one?';
    spot.dataset.say = 'Found it.';
    spot.querySelector('path').setAttribute('d', 'M15 9c9-1 17 0 25 0 4 4 7 7 10 11 0 12 1 23 0 35-12 1-23 0-35 1-1-16 0-31 0-47zM40 9c0 4-1 8 0 11 4 0 7 1 10 0M26 32c1-7 12-7 12 0 0 5-6 5-6 10M32 47v1');
  } else ins.textContent = 'I never wrote that one.';
  wanted.replaceChildren('You wanted ', del, ' ', ins);
}

/* 2. The pen */
say.textContent = HINT;
let line = null, points = [], from = null, leaving = false, woke = false;

const at = e => { const r = map.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const box = el => { const m = map.getBoundingClientRect(), r = el.getBoundingClientRect(); return { l: r.left - m.left, t: r.top - m.top, r: r.right - m.left, b: r.bottom - m.top }; };
const inside = ([x, y], b, pad = 0) => x > b.l - pad && x < b.r + pad && y > b.t - pad && y < b.b + pad;
const curve = p => p.slice(1).reduce((d, [x, y], i) => d + `Q${p[i][0]} ${p[i][1]} ${(p[i][0] + x) / 2} ${(p[i][1] + y) / 2}`, `M${p[0][0]} ${p[0][1]}`);
const stroke = () => { const el = document.createElementNS('http://www.w3.org/2000/svg', 'path'); ink.append(el); again.hidden = false; return el; };

function leave(place, wait) {
  leaving = true;
  place.classList.add('found');
  say.textContent = place.dataset.say;
  setTimeout(() => { location.href = place.href; }, wait);
}
function wipe() {
  ink.replaceChildren();
  line = null; leaving = woke = false;
  again.hidden = true;
  say.textContent = HINT;
  places.forEach(p => p.classList.remove('found'));
}

map.addEventListener('pointerdown', e => {
  if (leaving || e.button || e.target.closest('a')) return;
  map.setPointerCapture(e.pointerId);
  from = at(e);
  points = [from];
  line = stroke();
});
map.addEventListener('pointermove', e => {
  if (!line || leaving) return;
  for (const step of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) points.push(at(step));
  line.setAttribute('d', curve(points));
  const now = points[points.length - 1];
  const place = places.find(p => inside(now, box(p)) && !inside(from, box(p), 24));
  if (place) { line = null; leave(place, 900); return; }
  if (!woke && inside(now, box($('cat')))) { woke = true; $('cat').classList.add('awake'); say.textContent = 'You woke the cat. Keep going.'; }
});
const lift = () => {
  if (!line || leaving) return;
  if (points.length < 4) { line.remove(); if (!ink.children.length) again.hidden = true; }
  else say.textContent = 'Nice line. It doesn’t go anywhere yet.';
  line = null;
};
map.addEventListener('pointerup', lift);
map.addEventListener('pointercancel', lift);

/* 3. A tap or a key press on a place draws the line for you */
places.forEach(place => place.addEventListener('click', e => {
  if (calm || leaving || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  const a = box($('start')), b = box(place);
  const x1 = (a.l + a.r) / 2, y1 = a.t + 10, x2 = (b.l + b.r) / 2, y2 = (b.t + b.b) / 2;
  const el = stroke();
  el.setAttribute('d', `M${x1} ${y1}C${x1 + 30} ${y1 - 120} ${x2 - 110} ${y2 + 60} ${x2} ${y2}`);
  const length = el.getTotalLength();
  el.animate([{ strokeDasharray: length, strokeDashoffset: length }, { strokeDasharray: length, strokeDashoffset: 0 }], { duration: 550, easing: 'ease-in-out' });
  leave(place, 850);
}));

again.addEventListener('click', wipe);
addEventListener('pageshow', e => e.persisted && wipe());
