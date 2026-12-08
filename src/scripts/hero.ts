/**
 * Drives the 3D cage scene on the home page: maps scroll position to story progress,
 * times the captions against it, and passes pointer movement to the camera.
 * The scene and its timings are the original site's, ported in src/hero/.
 */
import { MEDIA, captionOpacity, clamp01, finalPanelOpacity, openPanelOpacity, pointerToAim, scrollHintVisible } from '../hero/story.js';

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

if (root && canvas) {
  const reduced = window.matchMedia(MEDIA.reduced).matches;
  const coarse = window.matchMedia(MEDIA.coarse).matches;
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
  // "Still" means the card shows one frame and the story is set out as text underneath it.
  let still = reduced;
  let paused = false;

  /** What the still frame shows (the moving scene keeps the label the original canvas carried). */
  const STILL_LABEL = 'Two fighters face each other in a three-dimensional octagon cage';

  if (reduced) {
    root.setAttribute('data-static', '');
    canvas.setAttribute('aria-label', STILL_LABEL);
  }

  /** Fall back to the still layout when the scene cannot start, and undo anything the story had set. */
  const goStatic = () => {
    still = true;
    root.setAttribute('data-static', '');
    document.documentElement.removeAttribute('data-stage-active');
    for (const el of [open, final, ...captions.map((caption) => caption.el)]) {
      if (!el) continue;
      el.style.opacity = '';
      el.style.transform = '';
      el.removeAttribute('inert');
    }
    if (pauseButton) pauseButton.hidden = true;
  };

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
    // "Active" while the pinned card fills the screen, so the back-to-top button stays out of its corner.
    const box = root.getBoundingClientRect();
    document.documentElement.toggleAttribute('data-stage-active', p > 0 && box.bottom > window.innerHeight * 0.6);
    if (final) {
      const o = finalPanelOpacity(p);
      final.style.opacity = String(o);
      final.toggleAttribute('inert', o <= 0.5);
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

  import('../hero/cage-scene.js')
    .then(({ CageScene }) => {
      try {
        scene = new CageScene(canvas, { reduced, coarse }) as Scene;
      } catch (error) {
        root.dataset.state = 'unsupported';
        goStatic();
        console.warn('3D scene unavailable:', error);
        return;
      }
      scene.onReady = () => {
        root.dataset.state = 'ready';
        // Now that something is moving, offer a way to stop it.
        if (pauseButton && !still) {
          pauseButton.hidden = false;
          root.setAttribute('data-can-pause', '');
        }
      };
      scene.onError = () => {
        root.dataset.state = 'ready';
      };
      scene.story(progress());
      scene.start();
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
          if (reduced || paused) scene?.render(performance.now());
        }).observe(canvas);
      }

      // Pointer position nudges the camera (desktop only, as on the original).
      if (!reduced && !coarse) {
        let frame = 0;
        canvas.addEventListener('pointermove', (event) => {
          if (frame) return;
          frame = requestAnimationFrame(() => {
            frame = 0;
            const [x, y] = pointerToAim(event.clientX, event.clientY, canvas.getBoundingClientRect());
            scene?.aim(x, y);
          });
        });
      }
    })
    .catch((error) => {
      root.dataset.state = 'unsupported';
      goStatic();
      console.warn('3D scene failed to load:', error);
    });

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
}
