/** Page-wide behaviour: reveal on scroll, sliders, marquees, back to top. */
const root = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- Reveal on scroll ----
const revealEls = [...document.querySelectorAll<HTMLElement>('[data-reveal]')];
document.querySelectorAll<HTMLElement>('[data-reveal-group]').forEach((group) => {
  [...group.children].forEach((child, i) => {
    const el = child as HTMLElement;
    if (!el.hasAttribute('data-reveal')) {
      el.setAttribute('data-reveal', '');
      revealEls.push(el);
    }
    el.style.setProperty('--i', String(Math.min(i, 8)));
  });
});
if (reduceMotion || !('IntersectionObserver' in window)) {
  revealEls.forEach((el) => el.classList.add('is-in'));
} else {
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
  );
  revealEls.forEach((el) => io.observe(el));
}
root.setAttribute('data-ready', '');
// boot.js drops this class if the bundle is slow to arrive; now that it has, put it back.
root.classList.add('js');

// ---- Blocks whose own script never arrives ----
// The home page's 3D stage, the header menus, the enquiry forms, the gallery, the coaches' tables and the
// research filter each have a script of their own, and each marks its block when it starts. A block still
// unmarked is given the plain fallback its stylesheet keeps for visitors without scripting: after a few
// seconds, or as soon as the page has loaded if a script file is known to have failed (boot.js notes that).
// A script that turns up late simply takes over again.
const flagStragglers = () => {
  // The 3D stage marks itself live or static. With neither, the still layout takes over, so the page is
  // not left pinned on "Loading the arena".
  const stage = document.querySelector<HTMLElement>('[data-stage]');
  if (stage && !stage.hasAttribute('data-live') && !stage.hasAttribute('data-static')) {
    const before = stage.getBoundingClientRect();
    root.style.setProperty('overflow-anchor', 'none');
    requestAnimationFrame(() => root.style.removeProperty('overflow-anchor'));
    stage.dataset.state = 'unsupported';
    stage.setAttribute('data-static', '');
    // The card has just become several screens shorter: a reader already past it keeps their place,
    // and one who was inside it is taken back to its start.
    const after = stage.getBoundingClientRect();
    if (before.top < 0 && Math.abs(after.height - before.height) >= 2) {
      if (before.bottom <= 0) window.scrollBy({ top: after.bottom - before.bottom, behavior: 'instant' });
      else stage.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }
  const waiting = '[data-enquiry]:not([data-enhanced]), [data-gallery]:not([data-started]), [data-standard]:not([data-state]), [data-research-filter]:not([data-started])';
  for (const block of document.querySelectorAll<HTMLElement>(waiting)) block.setAttribute('data-dead', '');
  if (!root.hasAttribute('data-nav-ready')) root.setAttribute('data-nav-dead', '');
};
window.setTimeout(flagStragglers, 6000);
// Scripts that come before this one have already run or failed; the rest have by the time the document
// has been parsed, and anything they import by the time the page has loaded.
const afterScripts = () => root.hasAttribute('data-script-error') && flagStragglers();
afterScripts();
document.addEventListener('DOMContentLoaded', afterScripts);
window.addEventListener('load', afterScripts);

// ---- How the visit arrived ----
// The enquiry forms tell the CRM which campaign or site sent the visitor. The forms are on their own
// pages, so the first page's campaign tags and referring site are kept for the tab, and only for
// visitors who have accepted analytics (see /privacy/#cookies).
const ARRIVAL_KEY = 'fm:arrival';
const noteArrival = () => {
  try {
    if (localStorage.getItem('fm:consent') !== 'granted') {
      sessionStorage.removeItem(ARRIVAL_KEY);
      return;
    }
    if (sessionStorage.getItem(ARRIVAL_KEY)) return;
    const query = new URLSearchParams(window.location.search);
    let referrer: string | null = null;
    if (document.referrer && new URL(document.referrer).origin !== window.location.origin) referrer = document.referrer;
    sessionStorage.setItem(ARRIVAL_KEY, JSON.stringify({ utm_source: query.get('utm_source'), utm_medium: query.get('utm_medium'), referrer }));
  } catch {
    /* Storage can be blocked; the forms then send what the form page itself knows. */
  }
};
noteArrival();
document.addEventListener('fm:consent', noteArrival);

// ---- Marquees: clone the track so the loop is seamless ----
document.querySelectorAll<HTMLElement>('[data-marquee]').forEach((marquee) => {
  const track = marquee.querySelector<HTMLElement>('.marquee__track');
  if (!track || reduceMotion) return;
  const copies = Number(marquee.dataset.copies || 2);
  for (let i = 0; i < copies; i++) {
    const clone = track.cloneNode(true) as HTMLElement;
    clone.setAttribute('aria-hidden', 'true');
    clone.querySelectorAll('a, button').forEach((el) => el.setAttribute('tabindex', '-1'));
    marquee.appendChild(clone);
  }
  // A visible control to stop the movement (hover alone is no use on a keyboard or a touch screen).
  const pause = marquee.parentElement?.querySelector<HTMLButtonElement>('[data-marquee-pause]');
  if (pause) {
    pause.hidden = false;
    pause.addEventListener('click', () => {
      const paused = marquee.toggleAttribute('data-paused');
      pause.setAttribute('aria-pressed', String(paused));
    });
  }
});

// ---- Sliders: arrow buttons drive a native scroll-snap list ----
document.querySelectorAll<HTMLElement>('[data-slider]').forEach((slider) => {
  const list = slider.querySelector<HTMLElement>('.slider__list');
  const prev = slider.querySelector<HTMLButtonElement>('[data-slider-prev]');
  const next = slider.querySelector<HTMLButtonElement>('[data-slider-next]');
  if (!list || !prev || !next) return;
  const step = () => {
    const first = list.firstElementChild as HTMLElement | null;
    const gap = parseFloat(getComputedStyle(list).columnGap || '16') || 16;
    return first ? first.getBoundingClientRect().width + gap : list.clientWidth * 0.8;
  };
  // aria-disabled, not disabled: a button that vanished from the tab order mid-press would drop keyboard focus.
  const off = (button: HTMLButtonElement) => button.getAttribute('aria-disabled') === 'true';
  const sync = () => {
    const max = list.scrollWidth - list.clientWidth - 2;
    prev.setAttribute('aria-disabled', String(list.scrollLeft <= 2));
    next.setAttribute('aria-disabled', String(list.scrollLeft >= max));
    const controls = slider.querySelector<HTMLElement>('.slider__controls');
    if (controls) controls.hidden = max <= 2;
  };
  prev.addEventListener('click', () => off(prev) || list.scrollBy({ left: -step(), behavior: reduceMotion ? 'auto' : 'smooth' }));
  next.addEventListener('click', () => off(next) || list.scrollBy({ left: step(), behavior: reduceMotion ? 'auto' : 'smooth' }));
  list.addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true });
  window.addEventListener('resize', sync);
  sync();
});

// ---- Accordions: one open at a time within a group ----
document.querySelectorAll<HTMLElement>('[data-accordion]').forEach((group) => {
  const items = [...group.querySelectorAll<HTMLDetailsElement>('details')];
  items.forEach((item) =>
    item.addEventListener('toggle', () => {
      if (item.open) items.forEach((other) => other !== item && (other.open = false));
    }),
  );
});

// ---- Back to top ----
const toTop = document.querySelector<HTMLElement>('[data-back-to-top]');
if (toTop) {
  const onScroll = () => (toTop.dataset.visible = String(window.scrollY > window.innerHeight * 0.9));
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  toTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    document.querySelector<HTMLElement>('.skip-link')?.focus({ preventScroll: true });
  });
}

// ---- Footer year ----
document.querySelectorAll<HTMLElement>('[data-year]').forEach((el) => (el.textContent = String(new Date().getFullYear())));

// ---- Service worker: keeps the 3D assets and build files for repeat visits ----
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}

export {};
