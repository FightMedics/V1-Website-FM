/** Header behaviour: drop-down panels, the mobile menu, hide on scroll down, tone over dark bands. */
const nav = document.querySelector<HTMLElement>('[data-nav]');

if (nav) {
  const toggles = [...nav.querySelectorAll<HTMLButtonElement>('[data-nav-toggle]')];
  const panels = [...nav.querySelectorAll<HTMLElement>('[data-nav-panel]')];
  const backdrop = document.querySelector<HTMLElement>('[data-nav-backdrop]');
  const menu = nav.querySelector<HTMLElement>('[data-menu]');
  const burger = nav.querySelector<HTMLButtonElement>('[data-menu-toggle]');
  let closeTimer = 0;
  // The button whose panel was opened by the pointer merely passing over it, if any.
  let hoverOpened: HTMLButtonElement | null = null;

  const closePanels = (focusToggle = false) => {
    const open = toggles.find((t) => t.getAttribute('aria-expanded') === 'true');
    toggles.forEach((t) => t.setAttribute('aria-expanded', 'false'));
    panels.forEach((p) => (p.hidden = true));
    if (backdrop && burger?.getAttribute('aria-expanded') !== 'true') backdrop.hidden = true;
    nav.classList.remove('is-open');
    hoverOpened = null;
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

  const focusable = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')];
  const pillItems = [...nav.querySelectorAll<HTMLElement>('.site-nav__pill .site-nav__link:not(.site-nav__link--plain)')];

  toggles.forEach((toggle) => {
    toggle.addEventListener('click', (e) => {
      const expanded = toggle.getAttribute('aria-expanded') === 'true';
      // A mouse click that follows a hover keeps the panel the hover opened; only the next click closes it.
      // (A click from the keyboard reports detail 0 and always toggles.)
      if (expanded && hoverOpened === toggle && e.detail > 0) {
        hoverOpened = null;
        return;
      }
      if (expanded) closePanels();
      else {
        openPanel(toggle);
        hoverOpened = null;
      }
    });
    // The panels sit after the whole bar in the page, so Tab is steered: from an open menu's button
    // straight into its links, and from its last link on to the next item in the bar.
    toggle.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab' || e.shiftKey || toggle.getAttribute('aria-expanded') !== 'true') return;
      const panel = panels.find((p) => p.id === toggle.getAttribute('aria-controls'));
      const first = panel && focusable(panel)[0];
      if (!first) return;
      e.preventDefault();
      first.focus();
    });
    toggle.addEventListener('pointerenter', () => {
      if (!hoverCapable.matches) return;
      const wasOpen = toggle.getAttribute('aria-expanded') === 'true';
      openPanel(toggle);
      if (!wasOpen) hoverOpened = toggle;
    });
    toggle.addEventListener('pointerleave', () => hoverCapable.matches && scheduleClose());
  });
  panels.forEach((panel) => {
    panel.addEventListener('pointerenter', () => window.clearTimeout(closeTimer));
    panel.addEventListener('pointerleave', () => hoverCapable.matches && scheduleClose());
    panel.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const links = focusable(panel);
      const toggle = toggles.find((t) => t.getAttribute('aria-controls') === panel.id);
      if (!toggle || !links.length) return;
      if (e.shiftKey && document.activeElement === links[0]) {
        e.preventDefault();
        toggle.focus();
      } else if (!e.shiftKey && document.activeElement === links[links.length - 1]) {
        const next = pillItems[pillItems.indexOf(toggle) + 1] ?? nav.querySelector<HTMLElement>('.site-nav__actions a');
        if (!next) return;
        e.preventDefault();
        closePanels();
        next.focus();
      }
    });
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
    if (open) {
      // Always start from the top with the groups closed.
      menu.querySelectorAll<HTMLDetailsElement>('details[open]').forEach((group) => (group.open = false));
    }
    burger.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
    nav.classList.toggle('is-open', open);
    document.documentElement.style.overflow = open ? 'hidden' : '';
    document.documentElement.toggleAttribute('data-menu-open', open);
    // The menu covers the page, so the page behind it is taken out of reach of the keyboard and screen readers.
    for (const el of document.body.children) {
      if (el === nav || el.classList.contains('fm-consent') || el.tagName === 'SCRIPT') continue;
      el.toggleAttribute('inert', open);
    }
    if (open) {
      nav.dataset.hidden = 'false';
      const scroller = menu.querySelector<HTMLElement>('[data-menu-scroll]');
      if (scroller) scroller.scrollTop = 0;
    }
  };
  burger?.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  menu?.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('a')) setMenu(false);
  });
  // Crossing the breakpoint swaps one kind of menu for the other, so whichever was open is closed.
  window.matchMedia('(min-width: 75em)').addEventListener('change', (e) => {
    if (e.matches) {
      // Only an open menu is closed: closing a closed one would take the open state off a panel the pointer is resting on.
      if (burger?.getAttribute('aria-expanded') === 'true') setMenu(false);
      return;
    }
    // The bar's links and their panels are about to go (the window was narrowed or zoomed), so focus that
    // was among them passes to the menu button instead of being dropped.
    const active = document.activeElement;
    const lost = !!active && (pillItems.some((item) => item === active) || panels.some((panel) => panel.contains(active)));
    closePanels();
    if (lost) burger?.focus();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (burger?.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      burger.focus();
    } else closePanels(true);
  });
  // Close a panel when focus leaves the header
  nav.addEventListener('focusout', (e) => {
    if (burger?.getAttribute('aria-expanded') === 'true') return;
    const next = e.relatedTarget as Node | null;
    if (next && !nav.contains(next)) closePanels();
  });
  // A header that has slid away comes back as soon as the keyboard reaches it.
  nav.addEventListener('focusin', () => {
    nav.dataset.hidden = 'false';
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
  // From here the menu buttons work, so the plain links that stand in for them are not needed.
  document.documentElement.setAttribute('data-nav-ready', '');
}

export {};
