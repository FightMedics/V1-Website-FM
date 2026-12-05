/** Header behaviour: drop-down panels, the mobile menu, hide on scroll down, tone over dark bands. */
const nav = document.querySelector<HTMLElement>('[data-nav]');

if (nav) {
  const toggles = [...nav.querySelectorAll<HTMLButtonElement>('[data-nav-toggle]')];
  const panels = [...nav.querySelectorAll<HTMLElement>('[data-nav-panel]')];
  const backdrop = document.querySelector<HTMLElement>('[data-nav-backdrop]');
  const menu = nav.querySelector<HTMLElement>('[data-menu]');
  const burger = nav.querySelector<HTMLButtonElement>('[data-menu-toggle]');
  let closeTimer = 0;

  const closePanels = (focusToggle = false) => {
    const open = toggles.find((t) => t.getAttribute('aria-expanded') === 'true');
    toggles.forEach((t) => t.setAttribute('aria-expanded', 'false'));
    panels.forEach((p) => (p.hidden = true));
    if (backdrop && burger?.getAttribute('aria-expanded') !== 'true') backdrop.hidden = true;
    nav.classList.remove('is-open');
    if (focusToggle) open?.focus();
  };

  const openPanel = (toggle: HTMLButtonElement) => {
    window.clearTimeout(closeTimer);
    const id = toggle.getAttribute('aria-controls');
    toggles.forEach((t) => t.setAttribute('aria-expanded', String(t === toggle)));
    panels.forEach((p) => (p.hidden = p.id !== id));
    if (backdrop) backdrop.hidden = false;
    nav.classList.add('is-open');
  };

  const hoverCapable = window.matchMedia('(hover: hover) and (pointer: fine)');
  const scheduleClose = () => {
    window.clearTimeout(closeTimer);
    closeTimer = window.setTimeout(() => closePanels(), 180);
  };

  toggles.forEach((toggle) => {
    toggle.addEventListener('click', () => {
      if (toggle.getAttribute('aria-expanded') === 'true') closePanels();
      else openPanel(toggle);
    });
    toggle.addEventListener('pointerenter', () => hoverCapable.matches && openPanel(toggle));
    toggle.addEventListener('pointerleave', () => hoverCapable.matches && scheduleClose());
  });
  panels.forEach((panel) => {
    panel.addEventListener('pointerenter', () => window.clearTimeout(closeTimer));
    panel.addEventListener('pointerleave', () => hoverCapable.matches && scheduleClose());
  });
  nav.querySelectorAll<HTMLElement>('.site-nav__pill a.site-nav__link').forEach((link) => {
    link.addEventListener('pointerenter', () => hoverCapable.matches && closePanels());
  });
  backdrop?.addEventListener('click', () => {
    closePanels();
    setMenu(false);
  });

  // Mobile menu
  const setMenu = (open: boolean) => {
    if (!menu || !burger) return;
    burger.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
    nav.classList.toggle('is-open', open);
    document.documentElement.style.overflow = open ? 'hidden' : '';
    if (open) nav.dataset.hidden = 'false';
  };
  burger?.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  menu?.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('a')) setMenu(false);
  });
  window.matchMedia('(min-width: 68em)').addEventListener('change', (e) => e.matches && setMenu(false));

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (burger?.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      burger.focus();
    } else closePanels(true);
  });
  // Close a panel when focus leaves the header
  nav.addEventListener('focusout', (e) => {
    const next = e.relatedTarget as Node | null;
    if (next && !nav.contains(next)) closePanels();
  });

  // Hide while scrolling down, return when scrolling up. Light logo over dark bands.
  let lastY = window.scrollY;
  let ticking = false;
  const darkBands = () => [...document.querySelectorAll<HTMLElement>('[data-nav-light]')];
  const update = () => {
    ticking = false;
    const y = window.scrollY;
    const delta = y - lastY;
    const busy = nav.classList.contains('is-open') || nav.contains(document.activeElement);
    if (y < 120 || busy) nav.dataset.hidden = 'false';
    else if (delta > 6) nav.dataset.hidden = 'true';
    else if (delta < -6) nav.dataset.hidden = 'false';
    if (Math.abs(delta) > 6) lastY = y;
    const probe = 44;
    const overDark = darkBands().some((el) => {
      const r = el.getBoundingClientRect();
      return r.top <= probe && r.bottom > probe;
    });
    nav.classList.toggle('is-over-dark', overDark);
  };
  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true },
  );
  window.addEventListener('resize', update);
  update();
}
