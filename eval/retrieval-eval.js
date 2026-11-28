#!/usr/bin/env node
//
// eval/retrieval-eval.js
// ─────────────────────────────────────────────────────────────────────────────
// Retrieval-quality eval harness for the SHADDAI RAG brain — PUBLIC EDITION.
//
// WHAT IT MEASURES
//   The labeled set is derived from `knowledge/routes.json` (15 routes across
//   the 7 agents). Each route's `sources` array is the curated ground truth
//   for "which documents should answer this goal". For every route we build
//   three natural-language query variants (the canonical eval/labeled-set.js):
//
//     • "title"     — the route title verbatim.
//     • "template"  — "How should I <title>? I'm focused on <keywords>."
//     • "keywords"  — the raw `match` keywords (hardest: no sentence shape).
//
//   For each (route × variant) we run the PUBLIC retrieval stack —
//   `ragIndex.searchUser('kb_<agent>', query, 10)` — and score the ranked
//   chunk list against the route's expected sources.
//
// SCOPE — RETRIEVAL STACK ONLY
//   The internal canonical harness also measures a "grounding context"
//   variant, which asks `lib/knowledge.contextFor()` for the full 5-layer
//   grounding block (routes + digests + static KB + tools ledger + learned
//   recall). That layer needs `lib/knowledge`, which the PUBLIC edition
//   deliberately does NOT ship (it would drag in the engine, the localhost
//   server and the KB write path). This harness therefore evaluates the
//   RETRIEVAL STACK ONLY — it does NOT reproduce the grounding-context
//   variant, and its numbers are NOT comparable to that variant's numbers.
//
// METRICS (see eval/metrics.js for the full definitions)
//   recall@1/3/5/10, setCoverage@1/3/5/10, MRR — per agent and overall.
//   Reported in BOTH `strict` matching (exact doc-name equality) and
//   `normalized` matching (DIGEST_/MASTERY_ prefix stripped on both sides).
//
//   NAMING CAVEAT — READ THIS BEFORE TRUSTING THE NUMBERS
//   `knowledge/routes.json` names its sources with a `DIGEST_` prefix
//   (e.g. "DIGEST_pulitzer_writing_process"), but the public corpus stores
//   QUILL's digests BARE ("pulitzer_writing_process"). Strict id-matching
//   therefore scores 0.0% for QUILL even when the right document is
//   retrieved at rank 1. The `normalized` mode strips the prefix and is the
//   ACHIEVABLE CEILING for this corpus. `normalized` is the default; both
//   modes are ALWAYS reported so the gap stays visible.
//
// USAGE
//   node eval/retrieval-eval.js                  # full run + readable report
//   node eval/retrieval-eval.js --agent NEXUS    # scope to one agent
//   node eval/retrieval-eval.js --json           # machine-readable JSON
//   node eval/retrieval-eval.js --label baseline # label this run
//
// EXIT CODES
//   0  harness ran (a LOW SCORE IS A VALID RESULT, not an error)
//   1  harness itself failed
// ─────────────────────────────────────────────────────────────────────────────
'use strict';

const { buildLabeledSet } = require('./labeled-set');
const { scoreCase, aggregate, roundMetrics, CUTOFFS } = require('./metrics');
const ragIndex = require('../rag-index');

const AGENT_IDS = ['SHADDAI', 'NEXUS', 'ZEROX', 'ORACLE', 'TURTLE', 'QUILL', 'PIKADON'];
const TOP_K = 10;

// ── CLI parsing ──────────────────────────────────────────────────────────────
function parseArgs(argv) {
  const out = { agent: null, json: false, label: 'current' };
  const list = argv || [];
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (a === '--agent') out.agent = String(list[++i] || '').toUpperCase().trim() || null;
    else if (a === '--json') out.json = true;
    else if (a === '--label') out.label = String(list[++i] || 'current').replace(/[^a-z0-9_-]/gi, '') || 'current';
  }
  return out;
}

// ── helpers ──────────────────────────────────────────────────────────────────
/** Project an aggregate() result down to the compact, reportable fields. */
function compactMetrics(agg) {
  const out = { n: agg.n, recallAtK: {}, setCoverageAtK: {}, mrr: agg.mrr };
  for (const k of CUTOFFS) {
    out.recallAtK[k] = agg.recallAtK[k];
    out.setCoverageAtK[k] = agg.setCoverageAtK[k];
  }
  return roundMetrics(out);
}

function aggregatePair(rows) {
  return {
    strict: compactMetrics(aggregate(rows.map(r => r.retrieval.strict), CUTOFFS)),
    normalized: compactMetrics(aggregate(rows.map(r => r.retrieval.normalized), CUTOFFS)),
  };
}

// ── main evaluation ──────────────────────────────────────────────────────────
/** Yield to the event loop so a long eval never starves the MCP server. */
function yieldTick() {
  return new Promise(resolve => setImmediate(resolve));
}

/**
 * Run the retrieval eval.
 * @param {{agent?:string|null, label?:string, mode?:string}} [opts]
 * @returns {Promise<{summary:Object, rows:Array}>}
 */
async function runEval(opts) {
  const o = opts || {};
  const set = buildLabeledSet();
  let cases = set.cases || [];
  if (o.agent) {
    const want = String(o.agent).toUpperCase().trim();
    cases = cases.filter(c => String(c.agent).toUpperCase() === want);
    if (!cases.length) throw new Error(`no labeled cases for agent "${o.agent}"`);
  }

  const rows = [];
  for (const c of cases) {
    const kb = 'kb_' + String(c.agent).toLowerCase();
    for (const q of c.queries || []) {
      await yieldTick();
      let hits = [];
      try { hits = ragIndex.searchUser(kb, q.text, TOP_K) || []; } catch (_) { hits = []; }
      rows.push({
        id: c.id,
        agent: c.agent,
        routeId: c.routeId,
        title: c.title,
        queryKind: q.kind,
        query: q.text,
        expectedSources: c.expectedSources,
        hitDocs: hits.map(h => h && h.docName),
        retrieval: {
          strict: scoreCase(c.expectedSources, hits, 'strict'),
          normalized: scoreCase(c.expectedSources, hits, 'normalized'),
        },
      });
    }
  }

  // Per-agent buckets.
  const byAgent = {};
  for (const r of rows) (byAgent[r.agent] = byAgent[r.agent] || []).push(r);

  const per_agent = {};
  for (const [agent, list] of Object.entries(byAgent)) {
    per_agent[agent] = {
      n_cases: new Set(list.map(r => r.routeId)).size,
      n_queries: list.length,
      ...aggregatePair(list),
    };
  }

  const mode = o.mode === 'strict' ? 'strict' : 'normalized';
  const summary = {
    agent: o.agent ? String(o.agent).toUpperCase().trim() : 'ALL',
    label: o.label || 'current',
    generatedAt: new Date().toISOString(),
    scope: 'retrieval-stack-only (no grounding-context variant — the public edition ships no lib/knowledge)',
    n_cases: cases.length,
    n_queries: rows.length,
    mode,
    cutoffs: CUTOFFS,
    metrics: aggregatePair(rows),
    per_agent,
    note:
      'Strict matches the source id exactly. Normalized strips the DIGEST_/MASTERY_ prefix ' +
      'on both sides, which is what this corpus actually stores (QUILL digests are bare). ' +
      'Normalized is the achievable ceiling; both modes are always reported.',
  };

  return { summary, rows };
}

// ── CLI report ───────────────────────────────────────────────────────────────
function fmtPct(x) { return (Math.round((x || 0) * 1000) / 10).toFixed(1) + '%'; }

function fmtMetric(m) {
  return CUTOFFS.map(k => `r@${k} ${fmtPct(m.recallAtK[k])}`).join('  ') +
    `  cov@${CUTOFFS[CUTOFFS.length - 1]} ${fmtPct(m.setCoverageAtK[CUTOFFS[CUTOFFS.length - 1]])}` +
    `  MRR ${(m.mrr || 0).toFixed(3)}`;
}

function buildText(summary) {
  const L = [];
  L.push(`SHADDAI RAG retrieval eval — ${summary.label}`);
  L.push(`Generated: ${summary.generatedAt}`);
  L.push(`Scope: ${summary.agent} · ${summary.n_cases} cases × 3 query variants = ${summary.n_queries} queries`);
  L.push(`Stack: ${summary.scope}`);
  L.push('');
  for (const mode of ['strict', 'normalized']) {
    L.push(`--- ${mode} ---`);
    L.push(`OVERALL  n=${summary.metrics[mode].n}  ${fmtMetric(summary.metrics[mode])}`);
    for (const [agent, v] of Object.entries(summary.per_agent)) {
      L.push(`${agent.padEnd(9)} n=${String(v.n_queries).padStart(2)}  ${fmtMetric(v[mode])}`);
    }
    L.push('');
  }
  L.push(summary.note);
  return L.join('\n');
}

// ── entrypoint ───────────────────────────────────────────────────────────────
async function main() {
  const opts = parseArgs(process.argv.slice(2));
  let out;
  try {
    out = await runEval(opts);
  } catch (e) {
    process.stderr.write('retrieval-eval FAILED: ' + (e && e.stack ? e.stack : String(e)) + '\n');
    process.exit(1);
  }
  if (opts.json) process.stdout.write(JSON.stringify(out.summary, null, 2) + '\n');
  else process.stdout.write(buildText(out.summary) + '\n');
  process.exit(0);
}

if (require.main === module) main();

module.exports = { runEval, parseArgs, compactMetrics, buildText, AGENT_IDS, TOP_K };
