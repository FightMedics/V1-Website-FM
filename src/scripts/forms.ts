/**
 * Enquiry forms: the request-cover form (CoverForm.astro) and the course register-interest form
 * (InterestForm.astro). One module enhances both; each form root carries its settings as JSON
 * in `data-enquiry`.
 *
 * Behaviour carried over from the previous site:
 * - Validation runs on submit. A required field must have something other than spaces in it and
 *   pass the browser's own check (so an email field must look like an email address). Every
 *   failing field is marked in one pass and focus moves to the first.
 * - The request is a JSON POST to the records system. Values are sent as typed, with
 *   `utm_source` and `utm_medium` from the page address and the referrer added at the end.
 * - Request cover: the `heard` field is sent as `channel_hint` (null when blank).
 * - Register interest: role and note are folded into `message`; only name, email, type, message
 *   and the honeypot are sent.
 * - Success shows the reference the records system returns. Failure keeps what was typed and
 *   offers the same details as a pre-filled email.
 *
 * Changes from the previous site, all for accessibility: a field's error mark clears as soon as
 * the field is put right, the error text is tied to its field only while it is showing, focus
 * moves to the confirmation on both forms, and the email fallback is a real link whose address
 * is rebuilt from the form as it stands when it is followed.
 */
import { crm, type EnquiryResponse } from '../data/site';

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
type Values = Record<string, string>;

type CoverConfig = {
  kind: 'cover';
  sendingLabel: string;
  status: { idle: string; sending: string; error: string };
  email: { to: string; subject: string; lines: { field: string; prefix: string; always: boolean }[] };
};
type InterestConfig = {
  kind: 'interest';
  sendingLabel: string;
  enquiry: { type: string; messageTemplate: string };
  email: { to: string; subject: string; lineLabels: { name: string; email: string } };
};
type Config = CoverConfig | InterestConfig;

/** POSTs an enquiry and returns the reference. Throws on any failure. */
/** A request the CRM never answers ends in the failure message, as the coaches page already does. */
const TIMEOUT_MS = 20000;

type Arrival = { utm_source: string | null; utm_medium: string | null; referrer: string | null };

/** What the first page of this visit recorded (only present when analytics was accepted; see site.ts). */
function arrival(): Arrival | null {
  try {
    return JSON.parse(sessionStorage.getItem('fm:arrival') || 'null') as Arrival | null;
  } catch {
    return null;
  }
}

/**
 * The page that sent the visitor to this one. Another page of this site is named without its query string,
 * so a campaign tag in an earlier address never travels with an enquiry unless analytics was accepted.
 */
function sentFrom(): string | null {
  if (!document.referrer) return null;
  try {
    const from = new URL(document.referrer);
    return from.origin === window.location.origin ? from.origin + from.pathname : document.referrer;
  } catch {
    return null;
  }
}

async function sendEnquiry(fields: Record<string, unknown>): Promise<string> {
  const query = new URLSearchParams(window.location.search);
  const first = arrival();
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(crm.endpoints.enquiries, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        ...fields,
        utm_source: query.get('utm_source') ?? first?.utm_source ?? null,
        utm_medium: query.get('utm_medium') ?? first?.utm_medium ?? null,
        referrer: first?.referrer ?? sentFrom(),
      }),
    });
    const result = (await response.json().catch(() => ({}))) as EnquiryResponse;
    if (!response.ok || !result.ok) throw new Error(('error' in result && result.error) || 'Request failed');
    return String(result.ref ?? '');
  } finally {
    window.clearTimeout(timer);
  }
}

/** The form's values by field name, as typed. */
function read(form: HTMLFormElement): Values {
  const values: Values = {};
  for (const [name, value] of new FormData(form).entries()) values[name] = typeof value === 'string' ? value : '';
  return values;
}

function isValid(control: Control): boolean {
  return control.value.trim() !== '' && control.checkValidity();
}

/** Marks one field as valid or not, and ties its error text to it while the text is showing. */
function mark(control: Control, valid: boolean): void {
  const field = control.closest('.field');
  const error = field?.querySelector<HTMLElement>('.field__error');
  field?.classList.toggle('invalid', !valid);
  control.setAttribute('aria-invalid', valid ? 'false' : 'true');
  if (!error) return;
  error.hidden = valid;
  if (valid) control.removeAttribute('aria-describedby');
  else control.setAttribute('aria-describedby', error.id);
}

/** Checks every required field, marks each one and focuses the first that fails. */
function validate(form: HTMLFormElement): boolean {
  let allValid = true;
  for (const control of form.querySelectorAll<Control>('[required]')) {
    const valid = isValid(control);
    mark(control, valid);
    if (!valid && allValid) control.focus();
    allValid = allValid && valid;
  }
  return allValid;
}

function clearMarks(form: HTMLFormElement): void {
  for (const control of form.querySelectorAll<Control>('[aria-invalid]')) {
    mark(control, true);
    control.removeAttribute('aria-invalid');
  }
}

/** "Course interest from a paramedic." and, after a blank line, the note if there is one. */
function interestMessage(config: InterestConfig, values: Values): string {
  const opening = config.enquiry.messageTemplate.replace('{role}', (values.role ?? '').toLowerCase());
  return [opening, values.note].filter(Boolean).join('\n\n');
}

/** What is posted, in the key order the records system has always received. */
function payload(config: Config, values: Values): Record<string, unknown> {
  if (config.kind === 'cover') {
    const { heard, ...rest } = values;
    return { ...rest, channel_hint: heard || null };
  }
  return {
    name: values.name,
    email: values.email,
    type: config.enquiry.type,
    message: interestMessage(config, values),
    website: values.website,
  };
}

/** Lines of the pre-filled email. Blank lines are dropped when they are joined. */
function emailLines(config: Config, form: HTMLFormElement, values: Values): string[] {
  if (config.kind === 'interest') {
    const labels = config.email.lineLabels;
    return [`${labels.name}${values.name ?? ''}`, `${labels.email}${values.email ?? ''}`, '', interestMessage(config, values)];
  }
  const lines = config.email.lines.map(({ field, prefix, always }) => {
    let value = values[field] ?? '';
    // A chosen option is written as the visitor read it ("Grappling / BJJ"), not as its code.
    const control = form.elements.namedItem(field);
    if (value && control instanceof HTMLSelectElement) value = control.selectedOptions[0]?.text.trim() ?? value;
    return always || value ? `${prefix}${value}` : '';
  });
  return [...lines, '', values.message ?? ''];
}

function mailto(config: Config, form: HTMLFormElement): string {
  const body = emailLines(config, form, read(form)).filter(Boolean).join('\n');
  return `mailto:${config.email.to}?subject=${encodeURIComponent(config.email.subject)}&body=${encodeURIComponent(body)}`;
}

function enhance(root: HTMLElement): void {
  const form = root.querySelector<HTMLFormElement>('[data-enquiry-form]');
  const button = root.querySelector<HTMLButtonElement>('[data-enquiry-submit]');
  const alertBox = root.querySelector<HTMLElement>('[data-enquiry-alert]');
  const alertTemplate = root.querySelector<HTMLTemplateElement>('[data-enquiry-alert-template]');
  const done = root.querySelector<HTMLElement>('[data-enquiry-done]');
  if (!form || !button || !alertBox || !alertTemplate || !done) return;

  let config: Config;
  try {
    config = JSON.parse(root.dataset.enquiry ?? '') as Config;
  } catch {
    return;
  }

  const status = root.querySelector<HTMLElement>('[data-enquiry-status]');
  const again = root.querySelector<HTMLButtonElement>('[data-enquiry-again]');
  const label = button.textContent ?? '';
  const statusText = config.kind === 'cover' ? config.status : null;
  let sending = false;

  const setStatus = (text: string | undefined) => {
    if (status && text !== undefined) status.textContent = text;
  };
  const setSending = (on: boolean) => {
    sending = on;
    form.setAttribute('aria-busy', on ? 'true' : 'false');
    button.disabled = on;
    button.textContent = on ? config.sendingLabel : label;
  };

  // The browser's own bubbles are replaced by the messages under each field.
  form.noValidate = true;
  root.dataset.enhanced = 'true';

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (sending) return;
    if (!validate(form)) return;

    const values = read(form);
    const body = payload(config, values);
    const buttonHadFocus = document.activeElement === button;
    alertBox.replaceChildren();
    setSending(true);
    setStatus(statusText?.sending);

    try {
      const ref = await sendEnquiry(body);
      form.reset();
      clearMarks(form);
      setSending(false);
      setStatus(statusText?.idle);
      for (const slot of done.querySelectorAll<HTMLElement>('[data-enquiry-ref]')) slot.textContent = ref;
      form.hidden = true;
      done.hidden = false;
      done.focus();
    } catch {
      setSending(false);
      setStatus(statusText?.error);
      alertBox.replaceChildren(alertTemplate.content.cloneNode(true));
      const link = alertBox.querySelector<HTMLAnchorElement>('[data-enquiry-email]');
      if (link) link.href = mailto(config, form);
      // A disabled button drops focus in some browsers: give it back so the keyboard is not lost.
      if (buttonHadFocus || document.activeElement === document.body) button.focus();
      // The message sits under the button, which is often the bottom of the screen: bring it into view.
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      alertBox.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
    }
  });

  // Once a field has been marked, re-check it as it changes so the mark clears when it is put right.
  const recheck = (event: Event) => {
    const control = event.target;
    if (!(control instanceof HTMLInputElement || control instanceof HTMLSelectElement || control instanceof HTMLTextAreaElement)) return;
    if (control.getAttribute('aria-invalid') === 'true' && isValid(control)) mark(control, true);
  };
  form.addEventListener('input', recheck);
  form.addEventListener('change', recheck);

  // "Send it by email instead": the link always carries the form as it stands now.
  alertBox.addEventListener('click', (event) => {
    const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('[data-enquiry-email]');
    if (link) link.href = mailto(config, form);
  });

  // "Send another request": bring the empty form back.
  again?.addEventListener('click', () => {
    done.hidden = true;
    form.hidden = false;
    form.querySelector<Control>('input:not([tabindex="-1"]), select, textarea')?.focus();
  });
}

for (const root of document.querySelectorAll<HTMLElement>('[data-enquiry]')) {
  if (root.dataset.enhanced !== 'true') enhance(root);
}
