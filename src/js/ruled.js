// Pictures, code and embeds have odd heights. Nudge whatever follows them back onto a printed line.
const LINE = 32;
const body = document.querySelector('.post .gap');
const shots = document.querySelectorAll('.shot');

// Stretch a block to a whole number of lines
const fill = el => {
  el.style.paddingBottom = '';
  const off = el.getBoundingClientRect().height % LINE;
  if (off > 0.5 && off < LINE - 0.5) el.style.paddingBottom = LINE - off + 'px';
};

function snap() {
  if (body) {
    const top = body.getBoundingClientRect().top;
    for (const el of body.children) {
      el.style.marginTop = '';
      const off = (el.getBoundingClientRect().top - top) % LINE;
      if (off > 0.5 && off < LINE - 0.5) el.style.marginTop = LINE - off + 'px';
    }
    fill(body);
  }
  for (const el of shots) {
    el.style.marginBottom = '';
    if (getComputedStyle(el).float === 'none') el.style.marginBottom = LINE * 2 - (el.offsetHeight % LINE) + 'px';
    fill(el.parentElement);
  }
}

snap();
addEventListener('load', snap);
addEventListener('resize', snap);
if (body) new ResizeObserver(snap).observe(body);
