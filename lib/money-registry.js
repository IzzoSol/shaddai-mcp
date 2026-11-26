'use strict';
// ─────────────────────────────────────────────────────────────────────────────
// SHARED MONEY REGISTRY — one source of truth for "does this tool move value?"
//
// Used by every call path that can reach a value-moving tool:
//   (a) MCP stdio tools/call            → mcp-unified.js callTool(ctx.origin='stdio')
//   (b) dynamic backend dispatch         → same guard, isBackend=true
//   (c) dashboard MCP gateway routes     → PROPOSAL (Shaddai backend requires this module)
//   (d) workflow steps (workflow_run)    → callTool(ctx.origin='workflow')
//
// Classes:
//   money          moves real value (pay, trade, mint, paid job). Needs explicit
//                  operator money authorization (SHADDAI_ENABLE_MONEY=1). Workflow-
//                  origin money steps additionally need SHADDAI_ENABLE_WORKFLOW_MONEY=1.
//                  Gateway/API auth is NOT money authorization.
//   money_adjacent records / prepares / attributes value (intents, receipts, credits,
//                  billing splits) without moving funds itself. Allowed + audited;
//                  workflow-origin calls bind identity to the threaded ctx.
//   cost           spends metered resources (LLM, paid data, outbound provider calls).
//                  Allowed; existing paywall/quota logic still applies.
//   read           no side effects on value. Allowed.
//
// Unknown tools (not in the registry) whose name/description looks value-moving are
// DENIED until classified. Unknown read-looking tools keep existing behaviour.
// If the registry file fails to load or validate, the guard FAILS CLOSED for
// money / money_adjacent / cost (using the built-in FLOOR below) and for anything
// value-looking; read-looking tools keep working.
//
// Never logs argument values — only argument key names — so no secrets reach the audit log.
// ─────────────────────────────────────────────────────────────────────────────
const fs = require('fs');
const path = require('path');

const CLASSES = Object.freeze(['money', 'money_adjacent', 'cost', 'read']);
const GATED_CLASSES = new Set(['money', 'money_adjacent', 'cost']);
const DEFAULT_FILE = path.join(__dirname, '..', 'data', 'money-registry.json');

// Built-in safety floor. Used ONLY when the registry file cannot be loaded/validated.
// test/money-registry.test.js pins FLOOR ⊆ registry with identical classes so the two
// cannot drift — the JSON file stays the single source of truth.
const FLOOR = Object.freeze({
  shaddai_create_agent: 'money', shaddai_set_spend_policy: 'money', shaddai_revoke_agent: 'money',
  shaddai_get_agent_ledger: 'money_adjacent',
  zerox_virtuals_job: 'money', paybox_pay: 'money', pay_api_call: 'money', execute_trade: 'money',
  mint_nft: 'money', mint_collectible: 'money',
  x402_intent: 'money_adjacent', x402_confirm: 'money_adjacent', forge_complete_work: 'money_adjacent',
  bridge_call: 'money_adjacent', workflow_run: 'money_adjacent', ledger_receipt: 'money_adjacent',
  plot_buy: 'money_adjacent',
  shaddai_orchestrate: 'cost', shaddai_run_agent: 'cost', shaddai_generate_image: 'cost', rag_ask: 'cost',
});

// ── Value-looking heuristic ──────────────────────────────────────────────────
// Name tokens (split on _ - . space and camelCase). Exact-token match on the verb
// family so "moonpay_quote" / "get_mint_address_info" style names are handled by
// the explicit lists, not substring luck.
const VALUE_TOKENS = new Set([
  'pay', 'pays', 'paid', 'payment', 'payments', 'payout', 'payouts', 'paybox',
  'send', 'sends', 'transfer', 'transfers', 'swap', 'swaps', 'trade', 'trades', 'trading',
  'withdraw', 'withdraws', 'withdrawal', 'withdrawals', 'mint', 'mints', 'minting',
  'buy', 'buys', 'sell', 'sells', 'charge', 'charges', 'refund', 'refunds',
  'x402', 'bridge', 'invoice', 'invoices', 'escrow', 'stake', 'stakes', 'staking', 'unstake',
  'deposit', 'deposits', 'purchase', 'purchases', 'checkout', 'bid', 'bids', 'tip', 'tips', 'airdrop', 'airdrops',
  'settle', 'settlement', 'disburse', 'remit', 'bet', 'wager',
]);
const READ_PREFIX = /^(get|fetch|list|search|check|calculate|calc|analyze|analyse|lookup|read|show|describe|status|info|quote|estimate|preview|validate|count|format|detect|explain|summarize|view|find|scan|watch|track|compare|convert)$/;
// Description: a value verb AND a value noun must both appear (word-bounded).
const DESC_VERB = /\b(pay|pays|paying|payout|send|sends|sending|transfer|transfers|transferring|swap|swaps|swapping|trade|trades|trading|withdraw|withdraws|mint|mints|minting|buy|buys|sell|sells|charge|charges|charging|refund|refunds|x402|bridge|bridges|invoice|escrow|stake|staking|deposit|deposits|purchase|purchases|checkout|bid|airdrop|settle|disburse)\b/i;
const DESC_NOUN = /(\$|\b(usdc|usdt|usd|sol|eth|btc|lamports?|wei|tokens?|funds?|money|wallet|wallets|crypto|payments?|sparks|credits|nfts?|escrow|on-?chain|stablecoins?|fiat|balance)\b)/i;

function nameTokens(name) {
  return String(name || '')
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

// Returns { looks: boolean, why: string|null }.
function looksValueMoving(name, description) {
  const toks = nameTokens(name);
  const hit = toks.find((t) => VALUE_TOKENS.has(t));
  if (hit) return { looks: true, why: 'name token "' + hit + '"' };
  const d = String(description || '');
  if (d && !(toks.length && READ_PREFIX.test(toks[0]))) {
    const v = DESC_VERB.exec(d), n = DESC_NOUN.exec(d);
    if (v && n) return { looks: true, why: 'description "' + v[0] + '" + "' + n[0] + '"' };
  }
  return { looks: false, why: null };
}

// ── Load + validate ──────────────────────────────────────────────────────────
// Returns { ok, tools: Map(name → {class, gate, reason}), malformed: Set(name), error }
function validate(raw) {
  const out = { ok: false, tools: new Map(), malformed: new Set(), error: null, version: null };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) { out.error = 'registry is not an object'; return out; }
  if (raw.version !== 1) { out.error = 'unsupported registry version: ' + JSON.stringify(raw.version); return out; }
  if (!raw.tools || typeof raw.tools !== 'object' || Array.isArray(raw.tools)) { out.error = 'registry.tools missing or not an object'; return out; }
  out.version = raw.version;
  for (const [name, e] of Object.entries(raw.tools)) {
    if (!/^[A-Za-z0-9_.:\-]+$/.test(name)) { out.malformed.add(name); continue; }
    if (!e || typeof e !== 'object' || !CLASSES.includes(e.class) || typeof e.reason !== 'string' || !e.reason.trim() ||
        (e.gate !== undefined && e.gate !== 'money_enabled')) {
      out.malformed.add(name);
      continue;
    }
    out.tools.set(name, { class: e.class, gate: e.gate || null, reason: e.reason });
  }
  out.ok = true;
  return out;
}

function loadRegistry(file) {
  const f = file || process.env.SHADDAI_MONEY_REGISTRY_FILE || DEFAULT_FILE;
  let raw;
  try { raw = JSON.parse(fs.readFileSync(f, 'utf8')); }
  catch (e) { return { ok: false, tools: new Map(), malformed: new Set(), error: 'registry load failed: ' + ((e && e.code) || (e && e.name) || 'error'), file: f }; }
  const v = validate(raw);
  v.file = f;
  return v;
}

// ── Classify + decide ────────────────────────────────────────────────────────
// classify → { class: 'money'|'money_adjacent'|'cost'|'read'|'unclassified_value'|'unknown'|'malformed', source, why }
function classify(reg, name, description) {
  if (reg && reg.ok) {
    if (reg.malformed.has(name)) return { class: 'malformed', source: 'registry', why: 'malformed registry entry' };
    const e = reg.tools.get(name);
    if (e) return { class: e.class, gate: e.gate, source: 'registry', why: e.reason };
  } else if (FLOOR[name]) {
    return { class: FLOOR[name], source: 'floor', why: 'registry unavailable; built-in floor' };
  }
  const lv = looksValueMoving(name, description);
  if (lv.looks) return { class: 'unclassified_value', source: 'heuristic', why: lv.why };
  return { class: 'unknown', source: 'heuristic', why: 'not value-looking' };
}

function envOn(v) { const s = String(v || '').toLowerCase(); return s === '1' || s === 'true'; }

// decide({ name, description, origin, isBackend, moneyEnabled, workflowMoneyEnabled }, reg)
// → { allow, class, code, reason, source }
function decide(input, reg) {
  const name = String(input.name || '');
  const origin = input.origin || 'stdio';
  const c = classify(reg, name, input.description);
  const base = { class: c.class, source: c.source };
  const regDown = !(reg && reg.ok);

  if (c.class === 'malformed') return Object.assign(base, { allow: false, code: 'MONEY_REGISTRY_MALFORMED', reason: name + ' has a malformed money-registry entry — denied until fixed (fail closed).' });
  if (c.class === 'unclassified_value') return Object.assign(base, { allow: false, code: 'MONEY_UNCLASSIFIED', reason: name + ' looks value-moving (' + c.why + ') but is not in the money registry — denied until classified.' });
  if (regDown && GATED_CLASSES.has(c.class)) return Object.assign(base, { allow: false, code: 'MONEY_REGISTRY_UNAVAILABLE', reason: 'Money registry failed to load (' + ((reg && reg.error) || 'unknown') + ') — ' + name + ' (' + c.class + ') denied (fail closed).' });

  if (c.class === 'money' || c.gate === 'money_enabled') {
    if (!input.moneyEnabled) return Object.assign(base, { allow: false, code: 'MONEY_DISABLED', reason: 'Money tools are disabled by default (PIKADON). To enable, set SHADDAI_ENABLE_MONEY=1 in the server env. [' + name + ' is class ' + c.class + ']' });
    if (c.class === 'money' && origin === 'workflow' && !input.workflowMoneyEnabled) return Object.assign(base, { allow: false, code: 'MONEY_WORKFLOW_DENIED', reason: name + ' moves money and was reached from a workflow step — set SHADDAI_ENABLE_WORKFLOW_MONEY=1 to allow unattended money steps.' });
  }
  return Object.assign(base, { allow: true, code: 'ALLOW', reason: c.why });
}

// Workflow-origin money/money_adjacent calls bind identity to the threaded ctx
// (never to caller-supplied args). Returns new args; never mutates input.
function bindIdentity(args, ctx, klass) {
  const a = Object.assign({}, args || {});
  if (ctx && ctx.origin === 'workflow' && (klass === 'money' || klass === 'money_adjacent')) {
    a.user_id = ctx.user_id || 'anonymous';
  }
  return a;
}

// ── Audit (append-only JSONL, no secrets: arg KEYS only) ─────────────────────
function auditFile() { return process.env.SHADDAI_MONEY_AUDIT_FILE || path.join(__dirname, '..', 'data', 'money-guard-audit.jsonl'); }
function audit(event) {
  const rec = {
    at: new Date().toISOString(),
    event: event.event,
    tool: String(event.tool || ''),
    class: event.class || null,
    code: event.code || null,
    origin: event.origin || null,
    caller: event.caller ? String(event.caller).slice(0, 80) : null,
    workflow_id: event.workflow_id || null,
    backend: !!event.backend,
    arg_keys: Object.keys(event.args || {}).slice(0, 30),
  };
  try {
    const f = auditFile();
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.appendFileSync(f, JSON.stringify(rec) + '\n');
  } catch (_) { /* audit is best-effort; the decision itself already happened */ }
  try { process.stderr.write('[money-guard] ' + rec.event + ' ' + rec.tool + ' class=' + rec.class + ' code=' + rec.code + ' origin=' + rec.origin + '\n'); } catch (_) {}
  return rec;
}

module.exports = { CLASSES, FLOOR, DEFAULT_FILE, loadRegistry, validate, classify, decide, looksValueMoving, nameTokens, bindIdentity, audit, envOn };
