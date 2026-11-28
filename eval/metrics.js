//
// backend/eval/metrics.js
// ─────────────────────────────────────────────────────────────────────────────
// Deterministic retrieval metrics for the SHADDAI RAG brain eval.
//
// Adapted from the NVIDIA RAG Blueprint evaluation approach
// (`rag-blueprint/references/configure/evaluation.md` +
// `rag-eval/SKILL.md`), which measures recall at top-k cutoffs (1/3/5/10)
// against a labeled set. RAGAS answer-quality metrics are intentionally NOT
// used: they need a paid judge model and this task is Groq-free-tier-only, so
// we score RETRIEVAL deterministically.
//
// Metric definitions
// ──────────────────
// Given a ranked list of retrieved CHUNKS (each with a `docName`) and the
// expected SOURCE SET E for a route:
//
//   rank(s)      1-based position of the first chunk whose document is s.
//                (∞ when s is never retrieved)
//
//   recall@k     1 if ANY expected source appears within the top-k chunks,
//                else 0.  ("did we surface a correct source at all?")
//
//   setCover@k   |{s ∈ E : rank(s) ≤ k}| / |E|.  Strict per-source set
//                coverage — for multi-source routes this is the number that
//                matters (did we get ALL the pieces the route needs?).
//
//   MRR          1 / rank of the FIRST expected source (0 if never found).
//
// Two matching modes:
//   strict      expected id must equal the doc name exactly
//               (e.g. "DIGEST_buffett_advice_success").
//   normalized  the DIGEST_/MASTERY_ prefix is stripped on both sides
//               (e.g. "DIGEST_pulitzer_writing_process" matches the doc
//               "pulitzer_writing_process"). This is the ACHIEVABLE CEILING
//               given the current corpus — the corpus stores QUILL's digests
//               un-prefixed, so strict matching understates what the store can
//               actually return.
//
// Run: node backend/eval/metrics.js   (self-test with synthetic fixtures)
// ─────────────────────────────────────────────────────────────────────────────
'use strict';

const CUTOFFS = [1, 3, 5, 10];

function normalizeSourceId(id) {
  return String(id || '').replace(/^(DIGEST_|MASTERY_)/, '');
}

/**
 * Rank of each expected source within a ranked chunk list.
 * @param {string[]} expectedSources
 * @param {Array<{docName:string}>} rankedHits
 * @param {'strict'|'normalized'} mode
 * @returns {Object<string, number>} source id → 1-based rank (Infinity if absent)
 */
function rankSources(expectedSources, rankedHits, mode = 'strict') {
  const norm = mode === 'normalized';
  const ranks = {};
  const docs = (rankedHits || []).map(h => h && h.docName).filter(Boolean);
  for (const s of expectedSources) {
    let rank = Infinity;
    for (let i = 0; i < docs.length; i++) {
      const ok = norm
        ? normalizeSourceId(docs[i]) === normalizeSourceId(s)
        : docs[i] === s;
      if (ok) { rank = i + 1; break; }
    }
    ranks[s] = rank;
  }
  return ranks;
}

/**
 * Metrics for one (query × expected-source-set) case.
 */
function scoreCase(expectedSources, rankedHits, mode = 'strict') {
  const E = expectedSources || [];
  const ranks = rankSources(E, rankedHits, mode);
  const out = { mode, expected: E.length, ranks, perSource: {}, recallAtK: {}, setCoverageAtK: {}, mrr: 0 };

  if (!E.length) {
    for (const k of CUTOFFS) { out.recallAtK[k] = 0; out.setCoverageAtK[k] = 0; }
    return out;
  }

  let first = Infinity;
  for (const s of E) {
    const r = ranks[s];
    if (r < first) first = r;
    const per = { rank: Number.isFinite(r) ? r : null, retrievedAt: {} };
    for (const k of CUTOFFS) per.retrievedAt[k] = Number.isFinite(r) && r <= k;
    out.perSource[s] = per;
  }
  out.mrr = Number.isFinite(first) ? 1 / first : 0;

  for (const k of CUTOFFS) {
    const covered = E.filter(s => Number.isFinite(ranks[s]) && ranks[s] <= k);
    out.recallAtK[k] = covered.length > 0 ? 1 : 0;
    out.setCoverageAtK[k] = covered.length / E.length;
  }
  return out;
}

/**
 * Aggregate a list of per-case metric objects.
 * @param {Array<Object>} cases
 * @param {string[]} [cutoffs]
 */
function aggregate(cases, cutoffs = CUTOFFS) {
  const n = (cases || []).length;
  const agg = { n, recallAtK: {}, setCoverageAtK: {}, mrr: 0, sumRecallAtK: {}, sumSetCoverageAtK: {} };
  for (const k of cutoffs) { agg.recallAtK[k] = 0; agg.setCoverageAtK[k] = 0; agg.sumRecallAtK[k] = 0; agg.sumSetCoverageAtK[k] = 0; }
  agg.sumMrr = 0;
  for (const c of cases || []) {
    agg.sumMrr += c.mrr || 0;
    for (const k of cutoffs) {
      agg.sumRecallAtK[k] += (c.recallAtK && c.recallAtK[k]) || 0;
      agg.sumSetCoverageAtK[k] += (c.setCoverageAtK && c.setCoverageAtK[k]) || 0;
    }
  }
  if (n) {
    agg.mrr = agg.sumMrr / n;
    for (const k of cutoffs) {
      agg.recallAtK[k] = agg.sumRecallAtK[k] / n;
      agg.setCoverageAtK[k] = agg.sumSetCoverageAtK[k] / n;
    }
  }
  return agg;
}

/** Round every float in a metric object to 4dp so reports stay readable. */
function roundMetrics(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  const out = Array.isArray(obj) ? [] : {};
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === 'number') out[k] = Number.isFinite(v) ? Math.round(v * 10000) / 10000 : v;
    else if (v && typeof v === 'object') out[k] = roundMetrics(v);
    else out[k] = v;
  }
  return out;
}

module.exports = { CUTOFFS, normalizeSourceId, rankSources, scoreCase, aggregate, roundMetrics };

// ── self-test ────────────────────────────────────────────────────────────────
if (require.main === module) {
  const assert = require('assert');
  const hits = [
    { docName: 'DIGEST_a' }, { docName: 'other' },
    { docName: 'DIGEST_b' }, { docName: 'DIGEST_a' },
  ];
  const s = scoreCase(['DIGEST_a', 'DIGEST_b'], hits, 'strict');
  assert.strictEqual(s.recallAtK[1], 1, 'recall@1');
  assert.strictEqual(s.setCoverageAtK[1], 0.5, 'setCoverage@1');
  assert.strictEqual(s.setCoverageAtK[3], 1, 'setCoverage@3');
  assert.strictEqual(s.mrr, 1, 'mrr');
  const sn = scoreCase(['DIGEST_pulitzer'], [{ docName: 'pulitzer' }], 'normalized');
  assert.strictEqual(sn.recallAtK[1], 1, 'normalized match');
  const miss = scoreCase(['nope'], hits, 'strict');
  assert.strictEqual(miss.mrr, 0, 'miss mrr');
  const agg = aggregate([s, miss]);
  assert.strictEqual(agg.n, 2);
  assert.strictEqual(agg.recallAtK[1], 0.5);
  console.log('metrics.js self-test: OK');
}
