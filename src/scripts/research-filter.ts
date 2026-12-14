/**
 * Research index filtering: topic chips, audience chips and a search field.
 * State is read from the query string on load (?topic=, ?audience=, ?q=) and written
 * back with history.replaceState, so a filtered view can be linked to and shared.
 * Without this script every card simply shows.
 */
type State = { topic: string; audience: string; q: string };

const AUDIENCES = ['clinicians', 'promoters', 'fighters', 'coaches'];

/** Lower case, accents removed, so "Muay Thaï" matches "muay thai". */
const fold = (value: string): string =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim();

function init(root: HTMLElement): void {
  // Tells the page's stylesheet that the filter works, so its controls are shown.
  root.setAttribute('data-started', '');
  const cards = [...root.querySelectorAll<HTMLElement>('[data-card]')];
  const chips = [...root.querySelectorAll<HTMLButtonElement>('button[data-filter]')];
  const search = root.querySelector<HTMLInputElement>('[data-search]');
  const form = root.querySelector<HTMLFormElement>('[data-search-form]');
  const count = root.querySelector<HTMLElement>('[data-count]');
  const empty = root.querySelector<HTMLElement>('[data-empty]');
  const emptyText = root.querySelector<HTMLElement>('[data-empty-text]');
  const clearWrap = root.querySelector<HTMLElement>('[data-clear-wrap]');
  const clearButtons = [...root.querySelectorAll<HTMLButtonElement>('[data-clear]')];
  const total = cards.length;

  let topicLabels: Record<string, string> = {};
  try {
    topicLabels = JSON.parse(root.dataset.topics || '{}') as Record<string, string>;
  } catch {
    topicLabels = {};
  }
  const emptyDefault = emptyText?.textContent ?? '';

  // ---- Initial state from the URL (the header's Research menu links here with ?topic=) ----
  const params = new URLSearchParams(window.location.search);
  const state: State = { topic: '', audience: '', q: '' };
  const wantedTopic = params.get('topic') ?? '';
  if (wantedTopic && wantedTopic in topicLabels) state.topic = wantedTopic;
  const wantedAudience = params.get('audience') ?? '';
  if (AUDIENCES.includes(wantedAudience)) state.audience = wantedAudience;
  state.q = (params.get('q') ?? '').slice(0, 80);
  if (search) search.value = state.q;

  const plural = (n: number): string => `${n} ${n === 1 ? 'article' : 'articles'}`;

  /** Keeps the address bar in step with the filters, without adding history entries. */
  function writeUrl(): void {
    // Start from the address as it is, so campaign tags and anything else in it are left alone.
    const next = new URLSearchParams(window.location.search);
    for (const key of ['topic', 'audience', 'q']) next.delete(key);
    if (state.topic) next.set('topic', state.topic);
    if (state.audience) next.set('audience', state.audience);
    if (state.q.trim()) next.set('q', state.q.trim());
    const query = next.toString();
    const url = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`;
    try {
      window.history.replaceState(window.history.state, '', url);
    } catch {
      /* Some embedded browsers refuse replaceState; the filters still work. */
    }
  }

  let announceTimer: number | undefined;
  /** The count is a live region, so typing in the search field only announces once it settles. */
  function announce(text: string, immediate: boolean): void {
    if (!count) return;
    window.clearTimeout(announceTimer);
    if (immediate) count.textContent = text;
    else announceTimer = window.setTimeout(() => (count.textContent = text), 350);
  }

  function apply(immediate = true): void {
    const words = fold(state.q).split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const card of cards) {
      const topicOk = !state.topic || card.dataset.topic === state.topic;
      const audienceOk = !state.audience || (card.dataset.audience ?? '').split(' ').includes(state.audience);
      const haystack = card.dataset.search ?? '';
      const searchOk = words.every((word) => haystack.includes(word));
      const visible = topicOk && audienceOk && searchOk;
      card.hidden = !visible;
      if (visible) shown += 1;
    }

    for (const chip of chips) {
      const key = chip.dataset.filter as 'topic' | 'audience';
      chip.setAttribute('aria-pressed', String((chip.dataset.value ?? '') === state[key]));
    }

    const filtered = Boolean(state.topic || state.audience || words.length);
    announce(filtered ? `${shown} of ${plural(total)}` : plural(total), immediate);
    if (clearWrap) clearWrap.hidden = !filtered;

    if (empty) {
      empty.hidden = shown > 0;
      if (emptyText && shown === 0) {
        // A topic from the menu that has no articles yet gets its own message.
        const onlyTopic = state.topic && !state.audience && !words.length;
        emptyText.textContent = onlyTopic ? `Nothing has been published under ${topicLabels[state.topic]} yet.` : emptyDefault;
      }
    }
    writeUrl();
  }

  // ---- Chips: one choice per group; pressing the active topic again returns to all ----
  for (const chip of chips) {
    chip.addEventListener('click', () => {
      const key = chip.dataset.filter as 'topic' | 'audience';
      const value = chip.dataset.value ?? '';
      state[key] = state[key] === value ? '' : value;
      apply();
    });
  }

  // ---- Search: filter as you type; Enter must not reload the page ----
  search?.addEventListener('input', () => {
    state.q = search.value;
    apply(false);
  });
  search?.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && search.value) {
      event.preventDefault();
      search.value = '';
      state.q = '';
      apply();
    }
  });
  form?.addEventListener('submit', (event) => {
    event.preventDefault();
    apply();
  });

  // ---- Clear everything ----
  for (const button of clearButtons) {
    button.addEventListener('click', () => {
      state.topic = '';
      state.audience = '';
      state.q = '';
      if (search) search.value = '';
      apply();
      // The button that was pressed is about to be hidden, so hand focus to the first chip.
      root.querySelector<HTMLButtonElement>('button[data-filter="topic"][data-value=""]')?.focus();
    });
  }

  apply();

  // A filtered link from the header should land on the results, not on the hero.
  if (state.topic || state.audience || state.q) {
    const chip = chips.find((c) => c.dataset.filter === 'topic' && c.dataset.value === state.topic && state.topic);
    chip?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
}

const root = document.querySelector<HTMLElement>('[data-research-filter]');
if (root) init(root);

export {};
