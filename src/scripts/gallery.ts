/**
 * /gallery/: loads the photos from the records system, builds the grid and runs the photo viewer.
 *
 * Carried over from the previous site:
 *  - one request to GET /api/public/events-covered; anything but a 2xx answer is an error;
 *  - every photo of every event, in the order returned (helpers in data/gallery.ts);
 *  - three states in place of the grid: loading, no photos yet, could not load;
 *  - the "Photos" figure shows the count once loaded and stays a placeholder otherwise;
 *  - the first six images load straight away, the rest as they come near the viewport;
 *  - a viewer over the page with previous and next (wrapping at both ends), a counter and a caption.
 *
 * The viewer is a modal <dialog>: the browser keeps focus inside it, makes the page behind inert
 * and closes it on Escape. Focus goes to Close on opening and back to the opening tile on closing.
 */
import { galleryPhotoText, toGalleryPhotos, type GalleryPhoto } from '../data/gallery';
import type { EventsCoveredResponse } from '../data/site';

/** How many images are fetched immediately. */
const EAGER = 6;

const fill = (pattern: string, values: Record<string, string | number>): string =>
  pattern.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));

/** A request that hangs ends in the error state after this long. */
const TIMEOUT_MS = 20000;

async function loadPhotos(endpoint: string): Promise<GalleryPhoto[]> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(endpoint, { signal: controller.signal });
    if (!response.ok) throw new Error(String(response.status));
    const body = (await response.json()) as EventsCoveredResponse | null;
    const events = body && Array.isArray(body.events) ? body.events : [];
    return toGalleryPhotos(events).filter((photo) => typeof photo.src === 'string' && photo.src !== '');
  } finally {
    window.clearTimeout(timer);
  }
}

function init(root: HTMLElement): void {
  // Tells the page's stylesheet that this script is in charge, so the plain fallback line stays away.
  root.setAttribute('data-started', '');
  const endpoint = root.dataset.endpoint;
  const count = root.querySelector<HTMLElement>('[data-gallery-count]');
  const status = root.querySelector<HTMLElement>('[data-gallery-status]');
  const ghosts = root.querySelector<HTMLElement>('[data-gallery-ghosts]');
  const grid = root.querySelector<HTMLElement>('[data-gallery-grid]');
  const note = root.querySelector<HTMLElement>('[data-gallery-note]');
  const tileTemplate = root.querySelector<HTMLTemplateElement>('template[data-gallery-tile]');
  const emptyTemplate = root.querySelector<HTMLTemplateElement>('template[data-gallery-empty]');
  const errorTemplate = root.querySelector<HTMLTemplateElement>('template[data-gallery-error]');
  if (!endpoint) return;

  let photos: GalleryPhoto[] = [];
  const tiles: HTMLButtonElement[] = [];

  /** Puts a message where the grid would be. Replacing the content makes screen readers announce it. */
  const showMessage = (template: HTMLTemplateElement | null): void => {
    ghosts?.remove();
    if (grid) grid.hidden = true;
    if (note) note.hidden = true;
    if (status && template) status.replaceChildren(template.content.cloneNode(true));
  };

  /* ---------------- Viewer ---------------- */
  const viewer = root.querySelector<HTMLDialogElement>('[data-gallery-viewer]');
  const viewerImg = viewer?.querySelector<HTMLImageElement>('[data-viewer-img]') ?? null;
  const viewerTag = viewer?.querySelector<HTMLElement>('[data-viewer-tag]') ?? null;
  const viewerCaption = viewer?.querySelector<HTMLElement>('[data-viewer-caption]') ?? null;
  const viewerCount = viewer?.querySelector<HTMLElement>('[data-viewer-count]') ?? null;
  const closeButton = viewer?.querySelector<HTMLButtonElement>('[data-viewer-close]') ?? null;
  const prevButton = viewer?.querySelector<HTMLButtonElement>('[data-viewer-prev]') ?? null;
  const nextButton = viewer?.querySelector<HTMLButtonElement>('[data-viewer-next]') ?? null;

  let current = 0;
  let opener: HTMLElement | null = null;

  const preload = (index: number): void => {
    const photo = photos[(index + photos.length) % photos.length];
    if (photo) new Image().src = photo.src;
  };

  const show = (index: number): void => {
    if (!viewer || !viewerImg || photos.length === 0) return;
    current = (index + photos.length) % photos.length;
    const photo = photos[current];
    // Clear the old picture first so it is never shown under the new caption.
    viewerImg.removeAttribute('src');
    viewerImg.alt = photo.alt;
    viewerImg.src = photo.src;
    if (viewerTag) viewerTag.textContent = photo.tag ?? '';
    if (viewerCaption) viewerCaption.textContent = photo.caption;
    if (viewerCount) viewerCount.textContent = fill(galleryPhotoText.counter, { n: current + 1, total: photos.length });
    const single = photos.length < 2;
    if (prevButton) prevButton.hidden = single;
    if (nextButton) nextButton.hidden = single;
    if (!single) {
      preload(current + 1);
      preload(current - 1);
    }
  };

  const open = (index: number, from: HTMLElement): void => {
    if (!viewer || typeof viewer.showModal !== 'function') return;
    opener = from;
    show(index);
    document.documentElement.style.overflow = 'hidden';
    viewer.showModal();
    closeButton?.focus();
  };

  if (viewer) {
    closeButton?.addEventListener('click', () => viewer.close());
    prevButton?.addEventListener('click', () => show(current - 1));
    nextButton?.addEventListener('click', () => show(current + 1));

    viewer.addEventListener('keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        show(current - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        show(current + 1);
      }
    });

    // A click on the dark surround closes the viewer; a click on the photo, caption or a button does not.
    viewer.addEventListener('click', (event) => {
      const target = event.target as HTMLElement;
      if (target === viewer || target.hasAttribute('data-viewer-backdrop')) viewer.close();
    });

    // Swipe left or right on a touch screen.
    let startX = 0;
    let startY = 0;
    viewer.addEventListener(
      'touchstart',
      (event) => {
        startX = event.changedTouches[0].clientX;
        startY = event.changedTouches[0].clientY;
      },
      { passive: true },
    );
    viewer.addEventListener(
      'touchend',
      (event) => {
        const dx = event.changedTouches[0].clientX - startX;
        const dy = event.changedTouches[0].clientY - startY;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) show(current + (dx < 0 ? 1 : -1));
      },
      { passive: true },
    );

    // Runs however the dialog was closed: the Close button, Escape or the surround.
    viewer.addEventListener('close', () => {
      document.documentElement.style.overflow = '';
      viewerImg?.removeAttribute('src');
      const back = tiles[current] ?? opener;
      opener = null;
      back?.focus();
    });
  }

  /* ---------------- Grid ---------------- */
  const showGrid = (): void => {
    if (!grid || !tileTemplate) return;
    const total = photos.length;
    const items = document.createDocumentFragment();

    photos.forEach((photo, index) => {
      const item = tileTemplate.content.cloneNode(true) as DocumentFragment;
      const button = item.querySelector<HTMLButtonElement>('[data-gallery-open]');
      const img = item.querySelector<HTMLImageElement>('img');
      const tag = item.querySelector<HTMLElement>('[data-gallery-tag]');
      if (!button || !img) return;

      button.setAttribute('aria-label', fill(galleryPhotoText.openLabel, { n: index + 1, total, alt: photo.alt }));
      button.addEventListener('click', () => open(index, button));
      img.loading = index < EAGER ? 'eager' : 'lazy';
      img.alt = photo.alt;
      img.addEventListener('error', () => button.classList.add('is-broken'), { once: true });
      img.src = photo.src;
      if (tag) tag.textContent = photo.tag ?? '';
      tiles.push(button);
      items.appendChild(item);
    });

    grid.replaceChildren(items);
    ghosts?.remove();
    grid.hidden = false;
    if (note) note.hidden = false;
    if (status) {
      const done = document.createElement('p');
      done.className = 'sr-only';
      done.textContent = total === 1 ? '1 photo loaded' : `${total} photos loaded`;
      status.replaceChildren(done);
    }
  };

  loadPhotos(endpoint)
    .then((loaded) => {
      photos = loaded;
      if (count) count.textContent = String(photos.length);
      if (photos.length === 0) showMessage(emptyTemplate);
      else showGrid();
    })
    .catch(() => {
      if (count) count.textContent = count.dataset.placeholder ?? count.textContent;
      showMessage(errorTemplate);
    });
}

document.querySelectorAll<HTMLElement>('[data-gallery]').forEach(init);
