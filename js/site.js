// The floating menu: one highlight that slides to the section you are in.
const nav = document.querySelector('.menu');
if (nav) {
  const track = nav.querySelector('.menu-track'), glow = nav.querySelector('.menu-glow');
  const links = [...track.querySelectorAll(':scope > ul a')];
  const smooth = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
  let current = -1, held = 0;
  const show = (i, instant) => {
    const a = links[i]; if (!a) return;
    const left = a.offsetLeft, right = track.scrollWidth - left - a.offsetWidth;
    if (instant) glow.style.transition = 'none';
    glow.classList.toggle('back', i < current);
    glow.style.setProperty('--l', left + 'px'); glow.style.setProperty('--r', right + 'px');
    if (instant) { glow.offsetWidth; glow.style.transition = ''; }
    if (i !== current || instant) track.scrollTo({ left: left - (track.clientWidth - a.offsetWidth) / 2, behavior: instant ? 'auto' : smooth() });
    if (i !== current) { links.forEach((l, j) => (j === i ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current'))); current = i; }
  };
  const fixed = links.findIndex((a) => a.hasAttribute('aria-current'));
  const targets = links.map((a) => (a.getAttribute('href').startsWith('#') ? document.getElementById(a.hash.slice(1)) : null));
  const spy = () => {
    if (performance.now() < held) return;
    if (!targets.some(Boolean)) return;
    let best = 0;
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) best = links.length - 1;
    else targets.forEach((t, i) => { if (t && t.getBoundingClientRect().top <= innerHeight * 0.4) best = i; });
    show(best);
  };
  let queued = false;
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; spy(); }); } }, { passive: true });
  addEventListener('scrollend', () => { held = 0; spy(); });
  for (const n of ['wheel', 'touchmove']) addEventListener(n, () => { held = 0; }, { passive: true });
  links.forEach((a, i) => a.addEventListener('click', () => { if (targets[i]) { held = performance.now() + 1500; show(i); } }));
  links.forEach((a, i) => a.addEventListener('keydown', (e) => {
    const to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -1;
    if (links[to]) { e.preventDefault(); links[to].focus(); }
  }));
  const edges = () => { track.classList.toggle('more-l', track.scrollLeft > 4); track.classList.toggle('more-r', track.scrollLeft + track.clientWidth < track.scrollWidth - 4); };
  track.addEventListener('scroll', edges, { passive: true });
  const place = () => { show(current < 0 ? Math.max(fixed, 0) : current, true); edges(); };
  nav.classList.add('on'); place(); spy(); document.fonts.ready.then(place); addEventListener('resize', place);
}
