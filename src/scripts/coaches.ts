/**
 * /coaches/: the suspension minimums, the return-to-training stages and the head injury
 * advice come from the records system (GET /api/public/standard), so the numbers on the page
 * always match what the doctors apply. Nothing here is written by hand.
 *
 * The page provides three containers:
 *
 *   [data-standard="minimums"]  a status line ([data-standard-status]) and a hidden table
 *                               wrapper ([data-standard-table]) with an empty <tbody>
 *   [data-standard="stages"]    a status line and a hidden <ol data-standard-list>
 *   [data-standard="advice"]    a hidden block with [data-standard-title] and
 *                               [data-standard-body]
 *
 * States, as on the previous site:
 *   loading  "Loading the current minimums…" and "Loading the stages…"
 *   ready    the table (when there are rows), the stages (when there are any) and the advice
 *            block (when it has paragraphs); an empty list shows nothing in its place
 *   error    one line in place of the table; nothing in place of the stages or the advice
 *
 * Text from the response is only ever written with textContent.
 */
import { backToTraining, beforeTheyReturn, headInjuryAdvice, minimumTimeOut, suspensions } from '../data/coaches';
import { crm, type StandardResponse, type SuspensionMinimum } from '../data/site';

/** The previous site waited for ever. A request that hangs now ends in the error line. */
const TIMEOUT_MS = 15000;

type Parts = {
  minimums: HTMLElement | null;
  stages: HTMLElement | null;
  advice: HTMLElement | null;
};

const find = <T extends HTMLElement>(scope: ParentNode | null, selector: string): T | null =>
  scope ? scope.querySelector<T>(selector) : null;

/** Shows a status line with the given text, or hides it when there is nothing to say. */
function setStatus(block: HTMLElement | null, text: string | null): void {
  const status = find<HTMLElement>(block, '[data-standard-status]');
  if (!status) return;
  status.textContent = text ?? '';
  status.hidden = !text;
}

function setState(block: HTMLElement | null, state: 'loading' | 'ready' | 'empty' | 'error'): void {
  if (!block) return;
  block.dataset.state = state;
  if (state === 'loading') block.setAttribute('aria-busy', 'true');
  else block.removeAttribute('aria-busy');
}

const isRow = (value: unknown): value is SuspensionMinimum => typeof value === 'object' && value !== null;

/** A 200 response missing either list is treated as an empty one. */
function normalise(body: unknown): StandardResponse {
  const data = (typeof body === 'object' && body !== null ? body : {}) as Partial<StandardResponse>;
  return {
    suspensions: Array.isArray(data.suspensions) ? data.suspensions.filter(isRow) : [],
    stages: Array.isArray(data.stages) ? data.stages.filter((stage) => typeof stage === 'string' && stage.trim() !== '') : [],
    head_injury_advice: data.head_injury_advice ?? null,
  };
}

function cell(tag: 'th' | 'td', text: string, label: string, className?: string): HTMLTableCellElement {
  const el = document.createElement(tag);
  el.textContent = text;
  el.dataset.label = label;
  // Roles are set explicitly because the table is laid out as cards on small screens.
  if (tag === 'th') el.scope = 'row';
  el.setAttribute('role', tag === 'th' ? 'rowheader' : 'cell');
  if (className) el.className = className;
  return el;
}

function renderMinimums(block: HTMLElement | null, rows: readonly SuspensionMinimum[]): void {
  if (!block) return;
  const wrap = find<HTMLElement>(block, '[data-standard-table]');
  const body = find<HTMLTableSectionElement>(block, 'tbody');
  if (!wrap || !body) return;

  const [what, timeOut, before] = suspensions.table.columns;
  body.replaceChildren(
    ...rows.map((row) => {
      const tr = document.createElement('tr');
      tr.setAttribute('role', 'row');
      tr.append(
        cell('th', String(row.label ?? ''), what),
        cell('td', minimumTimeOut(row), timeOut, 'coach-table__time'),
        cell('td', beforeTheyReturn(row), before),
      );
      return tr;
    }),
  );
  wrap.hidden = rows.length === 0;
  setStatus(block, suspensions.states.empty);
  setState(block, rows.length ? 'ready' : 'empty');
}

function renderStages(block: HTMLElement | null, stages: readonly string[]): void {
  if (!block) return;
  const list = find<HTMLOListElement>(block, '[data-standard-list]');
  if (!list) return;

  list.replaceChildren(
    ...stages.map((stage, i) => {
      const li = document.createElement('li');
      const num = document.createElement('span');
      num.className = 'coach-stage__num';
      num.setAttribute('aria-hidden', 'true');
      num.textContent = String(i + 1);
      const text = document.createElement('span');
      text.className = 'coach-stage__text';
      text.textContent = stage;
      li.className = 'coach-stage';
      li.append(num, text);
      return li;
    }),
  );
  list.hidden = stages.length === 0;
  setStatus(block, backToTraining.states.empty);
  setState(block, stages.length ? 'ready' : 'empty');
}

function renderAdvice(block: HTMLElement | null, advice: StandardResponse['head_injury_advice']): void {
  if (!block) return;
  const paragraphs = Array.isArray(advice?.paragraphs)
    ? advice.paragraphs.filter((text) => typeof text === 'string' && text.trim() !== '')
    : [];
  const title = find<HTMLElement>(block, '[data-standard-title]');
  const body = find<HTMLElement>(block, '[data-standard-body]');
  if (!paragraphs.length || !body) {
    block.hidden = true;
    return;
  }
  if (title) {
    title.textContent = (typeof advice?.title === 'string' && advice.title.trim()) || headInjuryAdvice.fallbackHeading;
  }
  body.replaceChildren(
    ...paragraphs.map((text) => {
      const p = document.createElement('p');
      p.textContent = text;
      return p;
    }),
  );
  block.hidden = false;
}

function showLoading({ minimums, stages }: Parts): void {
  setStatus(minimums, suspensions.states.loading);
  setState(minimums, 'loading');
  setStatus(stages, backToTraining.states.loading);
  setState(stages, 'loading');
}

function showError({ minimums, stages, advice }: Parts): void {
  const table = find<HTMLElement>(minimums, '[data-standard-table]');
  if (table) table.hidden = true;
  setStatus(minimums, suspensions.states.error);
  setState(minimums, 'error');

  const list = find<HTMLElement>(stages, '[data-standard-list]');
  if (list) list.hidden = true;
  setStatus(stages, backToTraining.states.error);
  setState(stages, 'error');

  if (advice) advice.hidden = true;
}

function showReady(parts: Parts, data: StandardResponse): void {
  renderMinimums(parts.minimums, data.suspensions);
  renderStages(parts.stages, data.stages);
  renderAdvice(parts.advice, data.head_injury_advice);
}

export async function loadStandard(root: ParentNode = document): Promise<void> {
  const parts: Parts = {
    minimums: find(root, '[data-standard="minimums"]'),
    stages: find(root, '[data-standard="stages"]'),
    advice: find(root, '[data-standard="advice"]'),
  };
  if (!parts.minimums && !parts.stages && !parts.advice) return;

  showLoading(parts);

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(crm.endpoints.standard, { signal: controller.signal });
    if (!response.ok) throw new Error(String(response.status));
    const data = normalise(await response.json());
    showReady(parts, data);
  } catch {
    showError(parts);
  } finally {
    window.clearTimeout(timer);
  }
}

void loadStandard();
