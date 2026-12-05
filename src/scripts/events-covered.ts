/**
 * Fills "Recent cards we covered" (components/EventsCovered.astro) from the records system.
 *
 * Behaviour carried over from the previous site:
 *  - the section stays hidden unless the request succeeds with at least one event;
 *  - the order the records system returns is kept, and only the first few events are shown;
 *  - each row is a month and year, the event name, and sport, promoter and town joined together;
 *  - the link to the gallery shows only when at least one event has photos.
 */
import type { CoveredEvent, EventsCoveredResponse } from '../data/site';

/** "Oct 2026" from YYYY-MM-DD. Midday keeps the local date from slipping a day. Empty when the date is not valid. */
function monthYear(date: string): string {
  const d = new Date(`${date}T12:00:00`);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
}

function readLabels(json: string | undefined): Record<string, string> {
  try {
    const parsed: unknown = JSON.parse(json || '{}');
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function init(section: HTMLElement): void {
  const list = section.querySelector<HTMLElement>('[data-events-list]');
  const template = section.querySelector<HTMLTemplateElement>('template[data-events-row]');
  const galleryLink = section.querySelector<HTMLElement>('[data-events-gallery]');
  const endpoint = section.dataset.endpoint;
  if (!list || !template || !endpoint) return;

  const limit = Number(section.dataset.limit) || 8;
  const separator = section.dataset.separator ?? ' · ';
  const sports = readLabels(section.dataset.sports);

  const render = (all: readonly CoveredEvent[]): void => {
    const events = all.filter((event) => event && typeof event === 'object');
    const shown = events.slice(0, limit);
    if (shown.length === 0) return;

    const rows = document.createDocumentFragment();
    for (const event of shown) {
      const row = template.content.cloneNode(true) as DocumentFragment;
      const date = row.querySelector<HTMLTimeElement>('[data-events-date]');
      const name = row.querySelector<HTMLElement>('[data-events-name]');
      const meta = row.querySelector<HTMLElement>('[data-events-meta]');

      const when = monthYear(String(event.date ?? ''));
      if (date) {
        if (when) {
          date.dateTime = String(event.date);
          date.textContent = when;
        } else {
          date.remove();
        }
      }
      if (name) name.textContent = event.name ?? '';

      const sport = event.sport ? sports[event.sport] : undefined;
      const parts = [sport, event.promoter, event.venue_city || event.venue].filter(Boolean);
      if (meta) {
        if (parts.length) meta.textContent = parts.join(separator);
        else meta.remove();
      }
      rows.appendChild(row);
    }

    list.replaceChildren(rows);
    // As before, any event with photos counts, including ones beyond the rows shown.
    if (galleryLink) galleryLink.hidden = !events.some((event) => Array.isArray(event.photos) && event.photos.length > 0);
    section.hidden = false;
  };

  const controller = new AbortController();
  window.addEventListener('pagehide', () => controller.abort(), { once: true });

  fetch(endpoint, { signal: controller.signal })
    .then((response): Promise<EventsCoveredResponse> | EventsCoveredResponse => (response.ok ? response.json() : { events: [] }))
    .then((body) => render(body && Array.isArray(body.events) ? body.events : []))
    .catch(() => {
      // Offline, blocked or not JSON: the section simply stays hidden.
    });
}

document.querySelectorAll<HTMLElement>('[data-events-covered]').forEach(init);
