'use strict';
// node --test test/
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const ws = require('../lib/web-scrape');

test('SSRF guard blocks every private/reserved form, allows public', () => {
  for (const ip of ['10.0.0.1', '127.0.0.1', '169.254.169.254', '100.64.1.1', '172.16.0.1', '192.168.1.1', '198.18.0.1', '0.0.0.0', '224.0.0.1',
    '::1', '::', 'fd00::1', 'fe80::1', '::ffff:127.0.0.1', '::ffff:a9fe:a9fe', '64:ff9b::7f00:1', 'not-an-ip']) assert.equal(ws._own(ip), true, ip);
  for (const ip of ['8.8.8.8', '1.1.1.1', '2606:4700:4700::1111']) assert.equal(ws._own(ip), false, ip);
});

test('scrape refuses http, URL credentials and private hosts (including at connect time)', async () => {
  await assert.rejects(ws.scrape({ url: 'http://example.com' }), /https/);
  await assert.rejects(ws.scrape({ url: 'https://127.0.0.1/' }), /private/);
  await assert.rejects(ws.scrape({ url: 'https://[::1]/' }), /private/);
  await assert.rejects(ws.scrape({ url: 'https://localhost/' }), /private/);
  await new Promise((ok) => ws._safeLookup('localhost', {}, (err) => { assert.ok(err && /private/.test(err.message)); ok(); }));
});

function rpc(env, messages) {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, [path.join(__dirname, '..', 'mcp-unified.js')], { env: { ...process.env, SHADDAI_API_URL: 'http://127.0.0.1:9', ...env }, stdio: ['pipe', 'pipe', 'ignore'] });
    let out = '';
    p.stdout.on('data', (c) => { out += c; const lines = out.trim().split('\n').filter(Boolean); if (lines.length >= messages.length) { p.kill(); resolve(lines.map((l) => JSON.parse(l))); } });
    setTimeout(() => { p.kill(); resolve(out.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l))); }, 8000);
    for (const m of messages) p.stdin.write(JSON.stringify(m) + '\n');
  });
}

test('money and write tools are hidden and refused by default', async () => {
  const [list, call, buy] = await rpc({ SHADDAI_ENABLE_MONEY: '', SHADDAI_ENABLE_WRITE: '' }, [
    { jsonrpc: '2.0', id: 1, method: 'tools/list' },
    { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'hall_post', arguments: { text: 'hi', chat_id: '123' } } },
    { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'plot_buy', arguments: { plot_id: 'p1', owner: 'x' } } },
  ]);
  const names = new Set(list.result.tools.map((t) => t.name));
  for (const n of ['hall_post', 'plot_buy', 'x402_confirm', 'bridge_call', 'shaddai_create_agent']) assert.equal(names.has(n), false, n);
  assert.match(JSON.stringify(call), /disabled by default/);
  assert.match(JSON.stringify(buy), /disabled by default/);
});

test('hall_post only reaches allow-listed chats when writes are on', async () => {
  const [r] = await rpc({ SHADDAI_ENABLE_WRITE: '1', SHADDAI_HALL_CHAT_IDS: '-100111' }, [
    { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'hall_post', arguments: { text: 'hi', chat_id: '999' } } },
  ]);
  assert.match(JSON.stringify(r), /not in SHADDAI_HALL_CHAT_IDS/);
});
