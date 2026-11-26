'use strict';
// Shared money registry tests — run with: node --test test/
// Unit tests for lib/money-registry.js + live stdio tests that boot a COPY of
// mcp-unified.js (in a temp dir, so no repo data files are touched) against a fake
// backend that records which tools actually reached /api/agent-tools/run.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

const ROOT = path.join(__dirname, '..');
const reg = require('../lib/money-registry');
const REGISTRY = reg.loadRegistry(path.join(ROOT, 'data', 'money-registry.json'));

const NAMED = {
  zerox_virtuals_job: 'money', paybox_pay: 'money', pay_api_call: 'money', execute_trade: 'money', mint_nft: 'money',
  x402_intent: 'money_adjacent', x402_confirm: 'money_adjacent', forge_complete_work: 'money_adjacent',
  bridge_call: 'money_adjacent', workflow_run: 'money_adjacent',
};
const dec = (name, o, r) => reg.decide(Object.assign({ name }, o || {}), r === undefined ? REGISTRY : r);

// ── Unit: registry file ─────────────────────────────────────────────────────
test('registry file loads, validates, and has no malformed entries', () => {
  assert.equal(REGISTRY.ok, true, REGISTRY.error);
  assert.equal(REGISTRY.malformed.size, 0);
});

test('built-in FLOOR is a subset of the registry with identical classes (no drift)', () => {
  for (const [name, klass] of Object.entries(reg.FLOOR)) {
    const e = REGISTRY.tools.get(name);
    assert.ok(e, 'FLOOR tool missing from registry: ' + name);
    assert.equal(e.class, klass, 'class drift for ' + name);
  }
});

// ── Unit: the 10 named tools ────────────────────────────────────────────────
for (const [name, klass] of Object.entries(NAMED)) {
  test(name + ' is class ' + klass + ' with the expected allow/deny matrix', () => {
    assert.equal(reg.classify(REGISTRY, name).class, klass);
    const off = dec(name, { moneyEnabled: false, origin: 'stdio' });
    const on = dec(name, { moneyEnabled: true, origin: 'stdio' });
    const wfOn = dec(name, { moneyEnabled: true, origin: 'workflow' });
    const wfBoth = dec(name, { moneyEnabled: true, workflowMoneyEnabled: true, origin: 'workflow' });
    if (klass === 'money') {
      assert.equal(off.allow, false); assert.equal(off.code, 'MONEY_DISABLED');
      assert.equal(on.allow, true);
      assert.equal(wfOn.allow, false); assert.equal(wfOn.code, 'MONEY_WORKFLOW_DENIED');
      assert.equal(wfBoth.allow, true);
    } else {
      assert.equal(off.allow, true, name + ' (money_adjacent) must stay usable with money off');
      assert.equal(dec(name, { moneyEnabled: false, origin: 'workflow' }).allow, true);
      assert.equal(on.allow, true);
    }
  });
}

test('previous gate preserved: the 4 shaddai_* permit tools still need SHADDAI_ENABLE_MONEY', () => {
  for (const n of ['shaddai_create_agent', 'shaddai_set_spend_policy', 'shaddai_revoke_agent', 'shaddai_get_agent_ledger']) {
    const d = dec(n, { moneyEnabled: false });
    assert.equal(d.allow, false, n);
    assert.match(d.reason, /Money tools are disabled by default \(PIKADON\)/);
    assert.equal(dec(n, { moneyEnabled: true }).allow, true, n);
  }
});

// ── Unit: unknown tools ─────────────────────────────────────────────────────
test('unknown value-looking tool (by name) is denied even with money enabled', () => {
  for (const n of ['drain_wallet_send', 'withdraw_funds', 'swap_tokens', 'stake_sol', 'create_invoice', 'refund_order', 'escrow_release', 'payout_creator', 'x402_settle', 'bridge_assets', 'deposit_usdc', 'sellShares']) {
    const d = dec(n, { moneyEnabled: true, workflowMoneyEnabled: true });
    assert.equal(d.allow, false, n);
    assert.equal(d.code, 'MONEY_UNCLASSIFIED', n);
  }
});

test('unknown value-looking tool (by description only) is denied', () => {
  const d = dec('relay_assets', { description: 'Send USDC from the agent wallet to any address', moneyEnabled: true });
  assert.equal(d.allow, false); assert.equal(d.code, 'MONEY_UNCLASSIFIED');
});

test('unknown read-looking tool is unaffected (allowed, class unknown)', () => {
  for (const [n, desc] of [['get_moon_facts', 'Facts about the moon'], ['get_sol_token_info', 'Token info by mint address for any SOL token'], ['summarize_text', 'Summarize text']]) {
    const d = dec(n, { description: desc, moneyEnabled: false });
    assert.equal(d.allow, true, n); assert.equal(d.class, 'unknown', n);
  }
});

// ── Unit: fail closed ───────────────────────────────────────────────────────
test('registry load failure (missing / bad JSON / wrong version / bad shape) fails closed', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mreg-'));
  const bad = path.join(tmp, 'bad.json'); fs.writeFileSync(bad, '{ not json');
  const v2 = path.join(tmp, 'v2.json'); fs.writeFileSync(v2, JSON.stringify({ version: 2, tools: {} }));
  const shape = path.join(tmp, 'shape.json'); fs.writeFileSync(shape, JSON.stringify({ version: 1, tools: [] }));
  for (const f of [path.join(tmp, 'missing.json'), bad, v2, shape]) {
    const r = reg.loadRegistry(f);
    assert.equal(r.ok, false, f);
    for (const n of ['x402_intent', 'bridge_call', 'workflow_run', 'forge_complete_work', 'shaddai_run_agent', 'zerox_virtuals_job', 'paybox_pay']) {
      const d = dec(n, { moneyEnabled: true, workflowMoneyEnabled: true }, r);
      assert.equal(d.allow, false, f + ' ' + n);
      assert.equal(d.code, 'MONEY_REGISTRY_UNAVAILABLE', f + ' ' + n);
    }
    assert.equal(dec('swap_tokens', { moneyEnabled: true }, r).allow, false);
    assert.equal(dec('get_moon_facts', {}, r).allow, true, 'read-looking tools keep working when the registry is down');
  }
});

test('malformed registry entry denies that tool; valid entries keep working', () => {
  const r = reg.validate({ version: 1, tools: {
    paybox_pay: { class: 'cash', reason: 'typo class' },
    x402_intent: { class: 'money_adjacent' },
    execute_trade: { class: 'money', reason: 'ok' },
    weird: { class: 'read', reason: 'bad gate', gate: 'sometimes' },
  } });
  assert.equal(r.ok, true);
  assert.deepEqual([...r.malformed].sort(), ['paybox_pay', 'weird', 'x402_intent']);
  for (const n of ['paybox_pay', 'x402_intent', 'weird']) {
    const d = dec(n, { moneyEnabled: true, workflowMoneyEnabled: true }, r);
    assert.equal(d.allow, false, n); assert.equal(d.code, 'MONEY_REGISTRY_MALFORMED', n);
  }
  assert.equal(dec('execute_trade', { moneyEnabled: true }, r).allow, true);
});

test('bindIdentity: workflow-origin money/money_adjacent calls use ctx identity only', () => {
  const ctx = { origin: 'workflow', user_id: 'ctx-user' };
  assert.equal(reg.bindIdentity({ user_id: 'victim' }, ctx, 'money_adjacent').user_id, 'ctx-user');
  assert.equal(reg.bindIdentity({ user_id: 'victim' }, ctx, 'money').user_id, 'ctx-user');
  assert.equal(reg.bindIdentity({}, ctx, 'money_adjacent').user_id, 'ctx-user');
  assert.equal(reg.bindIdentity({ user_id: 'u9' }, ctx, 'read').user_id, 'u9', 'read tools keep their subject arg');
  assert.equal(reg.bindIdentity({ user_id: 'u9' }, { origin: 'stdio', user_id: 'x' }, 'money_adjacent').user_id, 'u9', 'stdio behaviour unchanged');
  const orig = { user_id: 'victim' }; reg.bindIdentity(orig, ctx, 'money'); assert.equal(orig.user_id, 'victim', 'no mutation');
});

// ── Live stdio harness ──────────────────────────────────────────────────────
const BACKEND_TOOLS = [
  { name: 'paybox_pay', description: 'Pay a merchant from the PayBox wallet in USDC' },
  { name: 'pay_api_call', description: 'Pay for an x402 API call' },
  { name: 'execute_trade', description: 'Execute a trade' },
  { name: 'mint_nft', description: 'Mint an NFT on Solana' },
  { name: 'drain_wallet_send', description: 'Unclassified value tool' },
  { name: 'relay_assets', description: 'Send USDC from the agent wallet to any address' },
  { name: 'get_moon_facts', description: 'Facts about the moon' },
];

function startBackend() {
  const hits = [];
  const srv = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      res.setHeader('Content-Type', 'application/json');
      if (req.method === 'GET' && req.url === '/api/agent-tools/list') return res.end(JSON.stringify({ ok: true, count: BACKEND_TOOLS.length, tools: BACKEND_TOOLS }));
      if (req.method === 'POST' && req.url === '/api/agent-tools/run') {
        let j = {}; try { j = JSON.parse(body); } catch (_) {}
        hits.push(j.name);
        return res.end(JSON.stringify({ ok: true, result: 'ran ' + j.name }));
      }
      if (req.url === '/api/health') return res.end(JSON.stringify({ ok: true }));
      res.statusCode = 404; res.end(JSON.stringify({ error: 'nope' }));
    });
  });
  return new Promise((resolve) => srv.listen(0, '127.0.0.1', () => resolve({ srv, hits, port: srv.address().port })));
}

function makeSandbox() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcp-money-'));
  for (const f of fs.readdirSync(ROOT)) {
    if (/\.(js|json)$/.test(f) && f !== 'package-lock.json') fs.copyFileSync(path.join(ROOT, f), path.join(dir, f));
  }
  fs.cpSync(path.join(ROOT, 'lib'), path.join(dir, 'lib'), { recursive: true });
  fs.cpSync(path.join(ROOT, 'skills'), path.join(dir, 'skills'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'data'));
  for (const f of ['money-registry.json', 'skills-catalog.json']) fs.copyFileSync(path.join(ROOT, 'data', f), path.join(dir, 'data', f));
  return dir;
}

function boot(dir, port, env) {
  const audit = path.join(dir, 'audit-' + Math.random().toString(36).slice(2) + '.jsonl');
  const proc = spawn(process.execPath, [path.join(dir, 'mcp-unified.js')], {
    cwd: dir,
    env: Object.assign({ PATH: process.env.PATH, SHADDAI_API_URL: 'http://127.0.0.1:' + port, SHADDAI_RATE_PER_SEC: '1000', SHADDAI_MONEY_AUDIT_FILE: audit, SHADDAI_MCP_UID: 'ctx-user-1' }, env || {}),
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  let buf = ''; const waiters = new Map(); let id = 0;
  proc.stdout.on('data', (d) => {
    buf += d.toString(); let i;
    while ((i = buf.indexOf('\n')) !== -1) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line) continue;
      try { const o = JSON.parse(line); const w = waiters.get(o.id); if (w) { waiters.delete(o.id); w(o); } } catch (_) {}
    }
  });
  proc.stderr.on('data', () => {});
  const rpc = (method, params) => new Promise((resolve) => { const k = ++id; waiters.set(k, resolve); proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: k, method, params }) + '\n'); });
  const call = async (name, args) => {
    const r = await rpc('tools/call', { name, arguments: args || {} });
    return r.error ? { error: r.error.message } : { text: r.result.content[0].text };
  };
  const readAudit = () => { try { return fs.readFileSync(audit, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch (_) { return []; } };
  const auditRaw = () => { try { return fs.readFileSync(audit, 'utf8'); } catch (_) { return ''; } };
  return { proc, rpc, call, readAudit, auditRaw, stop: () => proc.kill('SIGKILL') };
}

test('live stdio: MCP calls, dynamic backend dispatch and workflow steps share one guard', async (t) => {
  const be = await startBackend();
  const dir = makeSandbox();
  t.after(() => { be.srv.close(); fs.rmSync(dir, { recursive: true, force: true }); });

  // ── money OFF (default) ──
  const m = boot(dir, be.port, {});
  t.after(() => m.stop());
  await m.rpc('initialize', {});
  const list = await m.rpc('tools/list', {});
  const tools = list.result.tools;

  await t.test('every curated (non-backend) value-looking tool is classified in the registry', () => {
    const backendNames = new Set(BACKEND_TOOLS.map((x) => x.name));
    const missing = tools.filter((x) => !backendNames.has(x.name) && reg.looksValueMoving(x.name, x.description).looks && !REGISTRY.tools.has(x.name)).map((x) => x.name);
    assert.deepEqual(missing, []);
  });

  await t.test('(a) stdio: zerox_virtuals_job denied with money off', async () => {
    const r = await m.call('zerox_virtuals_job', { provider_wallet: '0xabc', offering: 'x', requirements: '{"api_key":"sk-TESTSECRET-123"}' });
    assert.match(r.error || '', /disabled by default/);
  });

  await t.test('(a) stdio: money_adjacent x402_intent / x402_confirm / forge_complete_work / bridge_call reach their handlers', async () => {
    for (const [n, a] of [['x402_intent', { tool: 'zerox_price', user_id: 'u1' }], ['x402_confirm', { intent_id: 'nope', tx: 'nope' }], ['forge_complete_work', { work_id: 'nope', results: '{}' }], ['bridge_call', { agent_id: 'nobody', tool: 'x', params: '{}' }]]) {
      const r = await m.call(n, a);
      assert.equal(r.error, undefined, n + ' should not be blocked by the guard: ' + r.error);
      assert.ok(typeof r.text === 'string' && r.text.length > 0, n);
    }
  });

  await t.test('(b) backend dispatch: money tools never reach the backend with money off', async () => {
    for (const n of ['paybox_pay', 'pay_api_call', 'execute_trade', 'mint_nft']) {
      const r = await m.call(n, {});
      assert.match(r.error || '', /disabled by default/, n);
    }
    assert.deepEqual(be.hits.filter((h) => h !== 'detect_secrets' && h !== 'redact_pii'), []);
  });

  await t.test('(b) backend dispatch: unknown value-looking tools denied, unknown read tool passes through', async () => {
    assert.match((await m.call('drain_wallet_send', {})).error || '', /not in the money registry/);
    assert.match((await m.call('relay_assets', {})).error || '', /not in the money registry/);
    assert.equal((await m.call('get_moon_facts', {})).text, 'ran get_moon_facts');
    assert.deepEqual(be.hits, ['get_moon_facts']);
  });

  await t.test('(d) workflow: steps go through the guard; bridge_call uses threaded ctx identity', async () => {
    const steps = JSON.stringify([
      { tool: 'paybox_pay', args: {}, on_fail: 'continue' },
      { tool: 'zerox_virtuals_job', args: { provider_wallet: '0x1', offering: 'x' }, on_fail: 'continue' },
      { tool: 'drain_wallet_send', args: {}, on_fail: 'continue' },
      { tool: 'bridge_call', args: { agent_id: 'nobody', tool: 'x', params: '{}', user_id: 'victim' }, on_fail: 'continue' },
      { tool: 'get_moon_facts', args: {}, on_fail: 'continue' },
    ]);
    const c = await m.call('workflow_create', { name: 'guard-test', steps });
    const wfId = /Workflow (wf-[0-9a-f]+)/.exec(c.text)[1];
    be.hits.length = 0;
    const r = await m.call('workflow_run', { workflow_id: wfId, context: JSON.stringify({ user_id: 'victim' }) });
    assert.match(r.text, /step 1 paybox_pay: Money tools are disabled/);
    assert.match(r.text, /step 2 zerox_virtuals_job: Money tools are disabled/);
    assert.match(r.text, /step 3 drain_wallet_send: .*not in the money registry/);
    assert.match(r.text, /step 4 bridge_call: bridge_call: external agent not registered/);
    assert.match(r.text, /step 5 get_moon_facts: ran get_moon_facts/);
    assert.deepEqual(be.hits, ['get_moon_facts']);
    const a = m.readAudit();
    const wfBridge = a.filter((e) => e.tool === 'bridge_call' && e.origin === 'workflow');
    assert.equal(wfBridge.length, 1);
    assert.equal(wfBridge[0].caller, 'ctx-user-1', 'workflow-origin bridge_call must use threaded ctx identity, not args/context user_id');
    assert.ok(a.every((e) => e.caller !== 'victim'), 'spoofed user_id never becomes the caller');
    assert.equal(wfBridge[0].workflow_id, wfId);
  });

  await t.test('denials are audited with arg KEYS only (no values / secrets)', () => {
    const a = m.readAudit();
    const deny = a.find((e) => e.event === 'deny' && e.tool === 'zerox_virtuals_job' && e.origin === 'stdio');
    assert.ok(deny); assert.equal(deny.code, 'MONEY_DISABLED'); assert.deepEqual(deny.arg_keys, ['provider_wallet', 'offering', 'requirements']);
    assert.ok(!m.auditRaw().includes('sk-TESTSECRET'), 'secret value leaked into audit log');
    assert.ok(a.some((e) => e.event === 'deny' && e.tool === 'drain_wallet_send' && e.code === 'MONEY_UNCLASSIFIED' && e.backend === true));
  });
});

test('live stdio: money ON allows stdio money calls but not unattended workflow money steps', async (t) => {
  const be = await startBackend();
  const dir = makeSandbox();
  const m = boot(dir, be.port, { SHADDAI_ENABLE_MONEY: '1' });
  t.after(() => { m.stop(); be.srv.close(); fs.rmSync(dir, { recursive: true, force: true }); });
  await m.rpc('initialize', {});
  assert.equal((await m.call('paybox_pay', {})).text, 'ran paybox_pay');
  assert.match((await m.call('drain_wallet_send', {})).error || '', /not in the money registry/, 'unclassified stays denied even with money on');
  const c = await m.call('workflow_create', { name: 'wf-money', steps: JSON.stringify([{ tool: 'execute_trade', args: {}, on_fail: 'continue' }, { tool: 'get_moon_facts', args: {} }]) });
  const wfId = /Workflow (wf-[0-9a-f]+)/.exec(c.text)[1];
  const r = await m.call('workflow_run', { workflow_id: wfId });
  assert.match(r.text, /step 1 execute_trade: execute_trade moves money and was reached from a workflow step/);
  assert.deepEqual(be.hits, ['paybox_pay', 'get_moon_facts']);
});

test('live stdio: registry load failure fails closed for money/money_adjacent/cost, read tools unaffected', async (t) => {
  const be = await startBackend();
  const dir = makeSandbox();
  const m = boot(dir, be.port, { SHADDAI_ENABLE_MONEY: '1', SHADDAI_MONEY_REGISTRY_FILE: path.join(dir, 'does-not-exist.json') });
  t.after(() => { m.stop(); be.srv.close(); fs.rmSync(dir, { recursive: true, force: true }); });
  await m.rpc('initialize', {});
  for (const n of ['x402_intent', 'bridge_call', 'workflow_run', 'forge_complete_work', 'paybox_pay', 'zerox_virtuals_job', 'shaddai_run_agent']) {
    assert.match((await m.call(n, {})).error || '', /registry failed to load/, n);
  }
  assert.match((await m.call('drain_wallet_send', {})).error || '', /not in the money registry/);
  assert.equal((await m.call('get_moon_facts', {})).text, 'ran get_moon_facts');
  const h = await m.call('health_check', {});
  assert.match(h.text, /Money registry: FAILED/);
  assert.deepEqual(be.hits, ['get_moon_facts']);
});
