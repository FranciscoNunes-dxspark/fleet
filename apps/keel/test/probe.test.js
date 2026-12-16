import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { cleanProbe, judgeProbe, judgeServedBy, probeDue } from '../server/domain/probe.js';
import { evaluateMonitor } from '../server/domain/production.js';
import { createMonitoring } from '../server/monitoring.js';

const probe = cleanProbe({ expectBody: 'ready', expectType: 'text/plain', servedBy: { path: '/Account/Login', header: 'X-FootballISM-Served-By', value: 'net10-host' } });

test('a probe passes on status 200 and the exact body, and on nothing else', () => {
  assert.equal(judgeProbe(probe, { status: 200, body: 'ready', contentType: 'text/plain; charset=utf-8' }), null);
  assert.match(judgeProbe(probe, { status: 200, body: '<html>Not found</html>'.padEnd(29_000, ' '), contentType: 'text/plain' }), /body isn't "ready".*HTML page.*fallen back/);
  assert.match(judgeProbe(probe, { status: 200, body: 'ready\n', contentType: 'text/plain' }), /body isn't/);
  assert.match(judgeProbe(probe, { status: 200, body: 'ready', contentType: 'text/html' }), /Content type/);
  assert.match(judgeProbe(probe, { status: 302, body: '', contentType: '' }), /redirected \(not followed\)/);
  assert.equal(judgeProbe(probe, { status: 503, body: '', contentType: '' }), 'HTTP 503');
});

test('the second signal is a header with an exact value', () => {
  assert.equal(judgeServedBy(probe.servedBy, { status: 200, header: 'net10-host' }), null);
  assert.match(judgeServedBy(probe.servedBy, { status: 200, header: null }), /sent no x-footballism-served-by header/);
  assert.match(judgeServedBy(probe.servedBy, { status: 200, header: 'legacy' }), /is legacy, not net10-host/);
});

test('a probe is cleaned, with every 5 minutes and an alert after 2 by default', () => {
  assert.deepEqual(cleanProbe({ expectBody: 'ready' }), { expectBody: 'ready', everyMin: 5, alertAfter: 2 });
  assert.equal(cleanProbe(null), null);
  assert.throws(() => cleanProbe({ expectBody: '' }), /exact body/);
  assert.throws(() => cleanProbe({ expectBody: 'ready', servedBy: { path: 'x', header: 'h', value: 'v' } }), /served-by/);
});

test('a probe is due every 5 minutes', () => {
  const now = Date.now();
  assert.equal(probeDue(probe, new Date(now - 60_000).toISOString(), now), false);
  assert.equal(probeDue(probe, new Date(now - 5 * 60_000).toISOString(), now), true);
  assert.equal(probeDue(probe, undefined, now), true);
});

test('one failed probe is a warning, two in a row is down, the first pass clears it', () => {
  const m = (consecutiveFailures, ok) => ({ url: 'https://x', probe, latencyWarnMs: 2000, consecutiveFailures, downSince: ok ? null : new Date().toISOString(), last: { ok, ms: 100, error: 'HTTP 200, but the body isn\'t "ready"', at: new Date().toISOString() } });
  assert.equal(evaluateMonitor(m(1, false)).issues[0].code, 'check-failed');
  assert.equal(evaluateMonitor(m(2, false)).issues[0].code, 'down');
  assert.equal(evaluateMonitor(m(0, true)).issues.length, 0);
});

test('the real probe: 200 with the fallback page fails, ready passes, a redirect is not followed', async (t) => {
  let mode = 'ready';
  const server = http.createServer((req, res) => {
    if (req.url === '/Account/Login') { res.writeHead(200, { 'X-FootballISM-Served-By': 'net10-host' }); return res.end('login'); }
    if (mode === 'redirect') { res.writeHead(302, { Location: '/Account/Login' }); return res.end(); }
    res.writeHead(200, { 'content-type': mode === 'ready' ? 'text/plain' : 'text/html' });
    res.end(mode === 'ready' ? 'ready' : '<html>not found</html>'.padEnd(29_000, ' '));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  t.after(() => server.close());
  process.env.MONITOR_ALLOW_PRIVATE = '1';
  t.after(() => { delete process.env.MONITOR_ALLOW_PRIVATE; });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'keel-probe-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const monitoring = createMonitoring({ dataDir: dir, mock: false });
  const url = `http://127.0.0.1:${server.address().port}/__host/ready`;
  const body = { url, probe: { expectBody: 'ready', expectType: 'text/plain', servedBy: { path: '/Account/Login', header: 'X-FootballISM-Served-By', value: 'net10-host' } } };
  assert.equal((await monitoring.test(body)).http.ok, true);
  mode = 'fallback';
  const fallback = (await monitoring.test(body)).http;
  assert.equal(fallback.ok, false);
  assert.match(fallback.error, /fallen back/);
  mode = 'redirect';
  assert.match((await monitoring.test(body)).http.error, /redirected \(not followed\)/);
});

test('the note rides on the down alert, with {site} from the host name', () => {
  const withNote = cleanProbe({ expectBody: 'ready', note: 'az webapp restart -g ISM-WEBAPPS -n {site}\nthen wait 3 min' });
  const m = { url: 'https://petroism.azurewebsites.net/__host/ready', probe: withNote, latencyWarnMs: 2000, consecutiveFailures: 2, downSince: new Date().toISOString(), last: { ok: false, ms: 1, error: 'HTTP 503', at: new Date().toISOString() } };
  assert.match(evaluateMonitor(m).issues[0].text, /HTTP 503\. When it fires: az webapp restart -g ISM-WEBAPPS -n petroism then wait 3 min$/);
  assert.doesNotMatch(evaluateMonitor({ ...m, probe }).issues[0].text, /When it fires/);
  assert.throws(() => cleanProbe({ expectBody: 'ready', note: 'x'.repeat(1001) }), /too long/);
});
