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
  let scene: Scene | null = null;
  let lastRail = '';

  if (reduced) root.setAttribute('data-static', '');

  /** Story progress, 0 to 1, across the pinned section (exactly the original mapping, offset to this section). */
  const progress = () => {
    if (reduced) return 0;
    const rect = root.getBoundingClientRect();
    const range = rect.height - window.innerHeight;
    return range > 0 ? clamp01(-rect.top / range) : 0;
  };

  const paint = (p: number) => {
    scene?.story(p);
    if (reduced) return;
    // The opening panel shares its corner with the captions here, so it clears before the first one arrives.
    if (open) {
      const o = Math.min(openPanelOpacity(p), 1 - clamp01((p - 0.04) / 0.05));
      open.style.opacity = String(o);
      open.style.transform = `translate3d(0, ${((1 - o) * -1.5).toFixed(3)}rem, 0)`;
    }
    document.documentElement.toggleAttribute('data-stage-active', p > 0 && p < 1);
    if (final) {
      const o = finalPanelOpacity(p);
      final.style.opacity = String(o);
      final.style.pointerEvents = o > 0.5 ? 'auto' : 'none';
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
        console.warn('3D scene unavailable:', error);
        return;
      }
      scene.onReady = () => {
        root.dataset.state = 'ready';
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
          if (reduced) scene?.render(performance.now());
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
      console.warn('3D scene failed to load:', error);
    });
}
