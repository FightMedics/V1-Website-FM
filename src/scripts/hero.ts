/**
 * Drives the 3D cage scene on the home page: maps scroll position to story progress,
 * times the captions against it, and passes pointer movement to the camera.
 * The scene and its timings are the original site's, ported in src/hero/.
 */
import { MEDIA, STAGE_LABEL, STILL_LABEL, captionOpacity, clamp01, finalPanelOpacity, openPanelOpacity, pointerToAim, scrollHintVisible } from '../hero/story.js';

type Scene = {
  story(p: number): void;
  aim(x: number, y: number): void;
  resize(): void;
  render(now: number): void;
  start(): void;
  dispose(): void;
  debug(): unknown;
  reduced: boolean;
  running: boolean;
  kick(): void;
  onReady?: () => void;
  onError?: (error: unknown) => void;
};

const root = document.querySelector<HTMLElement>('[data-stage]');
const canvas = root?.querySelector<HTMLCanvasElement>('canvas');

/** Can this browser draw the scene at all? Asked of a spare canvas, before any of the 3D code is fetched. */
const canDraw = () => {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
};

if (root && canvas) {
  const reducedQuery = window.matchMedia(MEDIA.reduced);
  const reduced = reducedQuery.matches;
  const crampedQuery = window.matchMedia(MEDIA.cramped);
  const coarse = window.matchMedia(MEDIA.coarse).matches;
  const loading = root.querySelector<HTMLElement>('[data-stage-loading]');
  const open = root.querySelector<HTMLElement>('[data-stage-open]');
  const final = root.querySelector<HTMLElement>('[data-stage-final]');
  const hint = root.querySelector<HTMLElement>('[data-stage-hint]');
  const bar = root.querySelector<HTMLElement>('[data-stage-bar]');
  const rail = root.querySelector<HTMLElement>('[data-stage-rail]');
  const railLabels: { from: number; label: string }[] = JSON.parse(rail?.dataset.labels || '[]');
  const captions = [...root.querySelectorAll<HTMLElement>('[data-caption]')].map((el) => ({
    el,
    from: Number(el.dataset.from),
    to: Number(el.dataset.to),
  }));
  const pauseButton = root.querySelector<HTMLButtonElement>('[data-stage-pause]');
  let scene: Scene | null = null;
  let lastRail = '';
  let paused = false;
  // The visitor is already looking at the still layout because this script was slow to arrive
  // (the page's own safety nets put it there). It stays, so nothing moves under them.
  const html = document.documentElement;
  const stalled = root.dataset.state === 'unsupported' || (!html.classList.contains('js') && performance.now() > 4000);
  const supported = !stalled && canDraw();
  // "Still" means the card shows one frame and the story is set out as text underneath it.
  let still = reduced || !supported || crampedQuery.matches;

  type Box = { top: number; bottom: number; height: number };
  const measure = (): Box => {
    const { top, bottom, height } = root.getBoundingClientRect();
    return { top, bottom, height };
  };
  // Where the live stage last stood in the window (kept by paint), for the one case in which the
  // stylesheet has already collapsed it by the time the script hears about it.
  let lastBox: Box | null = null;

  /**
   * Fall back to the still layout when the scene cannot run, and undo anything the story had set.
   * `before` is where the stage stood while it was still several screens tall.
   */
  const goStatic = (before: Box = measure()) => {
    // The browser's own scroll anchoring is held off for a frame, so the correction below is the only one made.
    html.style.setProperty('overflow-anchor', 'none');
    requestAnimationFrame(() => html.style.removeProperty('overflow-anchor'));
    still = true;
    lastBox = null;
    root.removeAttribute('data-live');
    root.removeAttribute('data-approach');
    root.removeAttribute('data-can-pause');
    root.setAttribute('data-static', '');
    canvas.setAttribute('aria-label', STILL_LABEL);
    html.removeAttribute('data-stage-active');
    for (const el of [open, final, ...captions.map((caption) => caption.el)]) {
      if (!el) continue;
      el.style.opacity = '';
      el.style.transform = '';
      el.removeAttribute('inert');
    }
    if (loading) loading.style.opacity = '';
    if (pauseButton) pauseButton.hidden = true;
    // If that made the stage several screens shorter above the reader, a reader who was past it keeps
    // their place, and one who was part-way through the story is taken back to its start.
    const after = measure();
    if (before.top >= 0 || Math.abs(after.height - before.height) < 2) return;
    if (before.bottom <= 0) window.scrollBy({ top: after.bottom - before.bottom, behavior: 'instant' });
    else root.scrollIntoView({ block: 'start', behavior: 'instant' });
  };

  if (!still) {
    // From here the story runs this card, whatever the page-wide safety nets decide later.
    root.setAttribute('data-live', '');
    canvas.setAttribute('aria-label', STAGE_LABEL);
  } else {
    if (!supported) root.dataset.state = 'unsupported';
    goStatic();
  }

  /** Story progress, 0 to 1, across the pinned section (exactly the original mapping, offset to this section). */
  const progress = () => {
    if (still) return 0;
    const rect = root.getBoundingClientRect();
    const range = rect.height - window.innerHeight;
    return range > 0 ? clamp01(-rect.top / range) : 0;
  };

  const paint = (p: number) => {
    scene?.story(p);
    if (still) return;
    // With motion paused the scene draws only when the story moves, one frame at a time.
    if (paused) scene?.render(performance.now());
    // The opening panel shares its corner with the captions here, so it clears before the first one arrives.
    if (open) {
      const o = Math.min(openPanelOpacity(p), 1 - clamp01((p - 0.04) / 0.05));
      open.style.opacity = String(o);
      open.style.transform = `translate3d(0, ${((1 - o) * -1.5).toFixed(3)}rem, 0)`;
    }
    // "Active" while the card fills the screen or is about to, so the back-to-top button and the
    // cookie question keep out of the corners where it puts its own text and controls.
    const box = measure();
    lastBox = box;
    // On a tall, narrow screen the card is already that close before any scrolling, with the page's opening
    // words still above it; there it counts only once it has reached the header.
    const near = window.innerHeight * 0.4;
    const reach = box.top + window.scrollY < near ? 96 : near;
    html.toggleAttribute('data-stage-active', box.top < reach && box.bottom > window.innerHeight * 0.6);
    // Until the card reaches the top of the window its opening words travel up through the corner where the
    // pause button rests, so the button rides above them meanwhile (see HeroStage.astro).
    root.toggleAttribute('data-approach', box.top > 1);
    if (final) {
      const o = finalPanelOpacity(p);
      final.style.opacity = String(o);
      final.toggleAttribute('inert', o <= 0.5);
      // A late "loading" notice does not sit behind the closing panel.
      if (loading) loading.style.opacity = o > 0.05 ? '0' : '';
    }
    for (const caption of captions) caption.el.style.opacity = String(captionOpacity(p, caption));
    if (hint) hint.style.opacity = scrollHintVisible(p) ? '1' : '0';
    if (bar) bar.style.setProperty('--p', p.toFixed(4));
    if (rail) {
      const label = railLabels.reduce((current, item) => (p >= item.from ? item.label : current), railLabels[0]?.label ?? '');
      if (label !== lastRail) {
        rail.textContent = label;
        lastRail = label;
      }
    }
  };

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      paint(progress());
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  paint(progress());

  // A slow connection: the story's words do not wait for ever for the 3D files.
  const SLOW_MS = 6000;
  const GIVE_UP_MS = 30000;
  let slowTimer = 0;
  let giveUpTimer = 0;
  const settled = () => {
    window.clearTimeout(slowTimer);
    window.clearTimeout(giveUpTimer);
    root.removeAttribute('data-slow');
  };

  const loadScene = () => {
    slowTimer = window.setTimeout(() => {
      if (root.dataset.state !== 'loading') return;
      if (!scene) {
        // Not even the scene's own code has arrived: the still picture and the story as text take over,
        // and the 3D files are not fetched at all.
        root.dataset.state = 'unsupported';
        goStatic();
        return;
      }
      // The arena is drawn but the fighters are still on their way: the captions are shown meanwhile.
      root.setAttribute('data-slow', '');
    }, SLOW_MS);
    giveUpTimer = window.setTimeout(() => {
      // A file that never arrives does not leave "Loading the arena" up for good. The story carries on over
      // the arena as it is; the still layout, which has only its one frame to show, takes the picture instead.
      if (root.dataset.state === 'loading') root.dataset.state = still ? 'unsupported' : 'ready';
      root.removeAttribute('data-slow');
    }, GIVE_UP_MS);

    return import('../hero/cage-scene.js')
      .then(({ CageScene }) => {
        // The still layout took over while this was on its way: leave it be.
        if (root.dataset.state === 'unsupported') return;
        try {
          scene = new CageScene(canvas, { reduced: still, coarse }) as Scene;
        } catch (error) {
          settled();
          root.dataset.state = 'unsupported';
          goStatic();
          console.warn('3D scene unavailable:', error);
          return;
        }
        scene.onReady = () => {
          settled();
          // The still picture has already taken over (the files were too slow): it stays.
          if (root.dataset.state === 'unsupported') return;
          root.dataset.state = 'ready';
        };
        scene.onError = () => {
          // The fighters cannot be loaded. An empty cage would contradict every line of the story, so the
          // still picture and the story as text take over.
          settled();
          root.dataset.state = 'unsupported';
          if (scene) {
            scene.reduced = true;
            scene.running = false;
          }
          if (!still) goStatic(lastBox ?? measure());
        };
        scene.story(progress());
        scene.start();
        // The arena moves from this moment, before the fighters have arrived, so the way to stop it is offered now.
        if (pauseButton && !still) {
          pauseButton.hidden = false;
          root.setAttribute('data-can-pause', '');
        }
        // The same debugging hook the original page exposed.
        (window as unknown as Record<string, unknown>).__fm = { story: (p: number) => scene?.story(p), debug: () => scene?.debug(), arena: scene };

        // The card can change size without the window doing so (address bar, layout), so watch the canvas itself.
        if ('ResizeObserver' in window) {
          let first = true;
          new ResizeObserver(() => {
            if (first) {
              first = false;
              return;
            }
            scene?.resize();
            if (still || paused) scene?.render(performance.now());
          }).observe(canvas);
        }

        // Pointer position nudges the camera (desktop only, as on the original).
        if (!still && !coarse) {
          let frame = 0;
          canvas.addEventListener('pointermove', (event) => {
            if (frame || still) return;
            frame = requestAnimationFrame(() => {
              frame = 0;
              const [x, y] = pointerToAim(event.clientX, event.clientY, canvas.getBoundingClientRect());
              scene?.aim(x, y);
            });
          });
        }
      })
      .catch((error) => {
        settled();
        root.dataset.state = 'unsupported';
        goStatic();
        console.warn('3D scene failed to load:', error);
      });
  };

  // Nothing is fetched where the scene could not be drawn, or where the still layout has already taken over.
  if (supported) loadScene();

  pauseButton?.addEventListener('click', () => {
    if (!scene || still) return;
    paused = !paused;
    pauseButton.setAttribute('aria-pressed', String(paused));
    // Paused, the scene behaves as it does under reduced motion: no loop, and the story jumps to the scroll position.
    scene.reduced = paused;
    scene.running = !paused;
    if (paused) scene.render(performance.now());
    else scene.kick();
  });

  // Reduced motion switched on while the story is running, or the window made too small to hold it
  // (zooming in): change to the still layout there and then.
  const toStill = (event: MediaQueryListEvent) => {
    if (!event.matches || still) return;
    goStatic(lastBox ?? measure());
    if (!scene) return;
    scene.reduced = true;
    scene.running = false;
    scene.story(0);
    scene.render(performance.now());
  };
  reducedQuery.addEventListener?.('change', toStill);
  crampedQuery.addEventListener?.('change', toStill);
}
