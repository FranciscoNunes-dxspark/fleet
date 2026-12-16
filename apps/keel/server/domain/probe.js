// The "host ready" probe: a second check on a monitor, beside its health check, that asks one
// anonymous path for an exact answer instead of trusting a status. A host that has fallen back to an older app can still answer 200 with a
// not-found page, so the body is what decides, and a redirect is never followed.
export const PROBE_TIMEOUT_MS = 30_000;
export const PROBE_EVERY_MIN = 5;
export const PROBE_ALERT_AFTER = 2;
export const PROBE_PATH = '/__host/ready';
const BODY_CAP = 4096; // the exact answer is a few bytes; anything longer already fails

/** The probe a monitor may carry, cleaned: null when it has none. Throws a 400 for what can't be right. */
export function cleanProbe(raw, name = 'This monitor') {
  if (!raw || typeof raw !== 'object' || raw.enabled === false) return null;
  const bad = (msg) => Object.assign(new Error(`"${name}": ${msg}`), { status: 400 });
  const expectBody = typeof raw.expectBody === 'string' ? raw.expectBody : '';
  if (!expectBody) throw bad('the probe needs the exact body the host answers with, like ready');
  if (expectBody.length > 200) throw bad('the expected body is too long');
  const path = String(raw.path || PROBE_PATH).trim();
  if (!path.startsWith('/') || path.startsWith('//')) throw bad('the probe path starts with /, like /__host/ready');
  const expectType = typeof raw.expectType === 'string' ? raw.expectType.trim().toLowerCase().slice(0, 100) : '';
  let servedBy = null;
  const s = raw.servedBy;
  if (s && (s.path || s.header || s.value)) {
    const path = String(s.path || '').trim();
    const header = String(s.header || '').trim();
    const value = String(s.value || '').trim();
    if (!path.startsWith('/') || path.startsWith('//') || !/^[\w-]+$/.test(header) || !value) {
      throw bad('the served-by check needs a path starting with /, a header name and the value it must have');
    }
    servedBy = { path, header: header.toLowerCase(), value };
  }
  // What whoever gets the alert does about it; {site} is the first part of the monitor's host name.
  const note = typeof raw.note === 'string' ? raw.note.trim() : '';
  if (note.length > 1000) throw bad('the note is too long (1000 characters at most)');
  const every = Number(raw.everyMin);
  const alertAfter = Number(raw.alertAfter);
  return {
    path, expectBody, ...(expectType ? { expectType } : {}), ...(servedBy ? { servedBy } : {}), ...(note ? { note } : {}),
    everyMin: Number.isFinite(every) ? Math.min(60, Math.max(1, Math.round(every))) : PROBE_EVERY_MIN,
    alertAfter: Number.isFinite(alertAfter) ? Math.min(10, Math.max(1, Math.round(alertAfter))) : PROBE_ALERT_AFTER,
  };
}

/** Pass: status 200, the body exactly as expected (and its content type, when one is set). Null when it passes, else why not. */
export function judgeProbe(probe, { status, body, contentType }) {
  if (status !== 200) return status >= 300 && status < 400 ? `HTTP ${status}: redirected (not followed)` : `HTTP ${status}`;
  if (body !== probe.expectBody) {
    const size = Buffer.byteLength(body);
    const looksHtml = /^\s*</.test(body);
    return `HTTP 200, but the body isn't "${probe.expectBody}" (${size}${body.length >= BODY_CAP ? '+' : ''} bytes${looksHtml ? ', an HTML page' : ''}): the host may have fallen back`;
  }
  // The body is what matters, so it is judged first: the type only tells a right body of the wrong kind.
  if (probe.expectType && !String(contentType || '').toLowerCase().startsWith(probe.expectType)) {
    return `Content type is ${contentType || 'missing'}, not ${probe.expectType}`;
  }
  return null;
}

/** The second signal: which app answered. Null when the header is right, else why not. */
export function judgeServedBy(servedBy, { status, header }) {
  if (header == null) return `${servedBy.path} (HTTP ${status}) sent no ${servedBy.header} header`;
  if (header !== servedBy.value) return `${servedBy.header} is ${header}, not ${servedBy.value}`;
  return null;
}

/** The probe's note for one monitor, with {site} filled in from its URL; '' when it has none. */
export function noteFor(probe, url) {
  if (!probe?.note) return '';
  let site = '';
  try { site = new URL(url).hostname.split('.')[0]; } catch { /* no URL: leave {site} empty */ }
  return probe.note.replaceAll('{site}', site).replace(/\s*\n\s*/g, ' ');
}

/** The probe's address on a monitor's site, and the second signal's. */
export const probeUrl = (probe, url) => new URL(probe.path, url).href;

/** Is a probe due again? Its checks are `everyMin` apart, not every minute (a little slack for the timer). */
export function probeDue(probe, lastAt, now = Date.now()) {
  if (!probe || !lastAt) return true;
  return now - Date.parse(lastAt) >= probe.everyMin * 60_000 - 15_000;
}

/** Read at most BODY_CAP characters of a response, then stop downloading. */
export async function readCapped(res) {
  if (!res.body) return '';
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  try {
    while (text.length < BODY_CAP) {
      const { done, value } = await reader.read();
      if (done) break;
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.cancel().catch(() => {});
  }
  return text.slice(0, BODY_CAP);
}
