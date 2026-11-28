//
// backend/eval/labeled-set.js
// ─────────────────────────────────────────────────────────────────────────────
// Builds the LABELED EVAL SET for the SHADDAI RAG brain from the knowledge
// routes map (`backend/knowledge/routes.json`).
//
// WHY routes.json: it is the only curated, human-authored mapping in the brain
// from a goal → the exact source documents that should answer it. Each route's
// `sources` array is therefore the ground truth for retrieval. 15 routes across
// 7 agents = 15 labeled cases.
//
// THREE query variants per route (all natural-language, as a user would type):
//   • "title"     — the route title verbatim.
//   • "template"  — a realistic question built from the title + the route's
//                   `match` keywords ("How should I <title>? I'm focused on …").
//   • "keywords"  — the raw `match` keywords. Hardest variant: no sentence
//                   structure, so pure lexical retrieval has the least help.
//
// Run:  node backend/eval/labeled-set.js          → prints a summary
//       node backend/eval/labeled-set.js --json   → prints the full set as JSON
// ─────────────────────────────────────────────────────────────────────────────
'use strict';

const fs = require('fs');
const path = require('path');

const ROUTES_FILE = path.join(__dirname, '..', 'knowledge', 'routes.json');
const RAG_ROOT = path.join(__dirname, '..', 'data', 'rag');

/** Strip the digest/mastery namespace prefix so ids can be compared semantically. */
function normalizeSourceId(id) {
  return String(id || '').replace(/^(DIGEST_|MASTERY_)/, '');
}

/** Load the doc names present in an agent's KB store (read-only). */
function kbDocNames(agent) {
  const file = path.join(RAG_ROOT, 'kb_' + String(agent || '').toLowerCase(), 'docs.json');
  try {
    const docs = JSON.parse(fs.readFileSync(file, 'utf8'));
    return new Set((docs || []).map(d => d && d.name).filter(Boolean));
  } catch (_) { return new Set(); }
}

/** Load the digest names from an agent's digests.json (read-only). */
function kbDigestNames(agent) {
  const file = path.join(RAG_ROOT, 'kb_' + String(agent || '').toLowerCase(), 'digests.json');
  try {
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    return new Set((raw.digests || []).map(d => d && d.name).filter(Boolean));
  } catch (_) { return new Set(); }
}

function templateQuery(route) {
  const title = String(route.title || '').trim();
  const kw = (route.match || []).slice(0, 4);
  const focus = kw.length ? ` I'm focused on ${kw.join(', ')}.` : '';
  return `How should I ${title.toLowerCase()}?${focus}`;
}

function keywordQuery(route) {
  return (route.match || []).join(' ');
}

/**
 * Build the labeled set.
 * @returns {{version:number, generatedAt:string, source:string, agents:string[],
 *            cases:Array}}
 */
function buildLabeledSet() {
  let routesDoc = { routes: {} };
  try { routesDoc = JSON.parse(fs.readFileSync(ROUTES_FILE, 'utf8')); } catch (_) {}
  const routes = routesDoc.routes || {};

  const cases = [];
  for (const agent of Object.keys(routes)) {
    const list = routes[agent] || [];
    const docNames = kbDocNames(agent);
    const digestNames = kbDigestNames(agent);

    for (const route of list) {
      const sources = (route.sources || []).slice();
      const sourceMeta = {};
      for (const s of sources) {
        const exact = docNames.has(s);
        // Does an equivalent doc exist under a different namespace prefix?
        const alias = !exact && [...docNames].some(d => normalizeSourceId(d) === normalizeSourceId(s));
        sourceMeta[s] = {
          existsInKB: exact,
          reachableByAlias: alias,
          isKnownDigest: digestNames.has(s) || digestNames.has(normalizeSourceId(s)),
        };
      }

      cases.push({
        id: `${agent}/${route.id}`,
        agent,
        routeId: route.id,
        title: route.title,
        match: (route.match || []).slice(),
        amplify: (route.amplify || []).slice(),
        expectedSources: sources,
        sourceMeta,
        queries: [
          { kind: 'title', text: String(route.title || '') },
          { kind: 'template', text: templateQuery(route) },
          { kind: 'keywords', text: keywordQuery(route) },
        ],
      });
    }
  }

  return {
    version: 1,
    generatedAt: new Date().toISOString(),
    source: 'backend/knowledge/routes.json',
    note:
      'Ground truth = each route\'s `sources` array (the curated goal → source mapping). ' +
      'Queries are generated from the route title and match keywords.',
    agents: Object.keys(routes),
    cases,
  };
}

module.exports = {
  buildLabeledSet,
  normalizeSourceId,
  kbDocNames,
  kbDigestNames,
  ROUTES_FILE,
};

// ── CLI ───────────────────────────────────────────────────────────────────────
if (require.main === module) {
  const set = buildLabeledSet();
  if (process.argv.includes('--json')) {
    process.stdout.write(JSON.stringify(set, null, 2) + '\n');
  } else {
    const total = set.cases.reduce((n, c) => n + c.queries.length, 0);
    console.log(`Labeled set: ${set.cases.length} routes × ${set.cases[0] ? set.cases[0].queries.length : 0} query variants = ${total} queries`);
    console.log(`Agents: ${set.agents.join(', ')}`);
    console.log('');
    let missing = 0;
    for (const c of set.cases) {
      const bad = c.expectedSources.filter(s => !c.sourceMeta[s].existsInKB);
      const alias = c.expectedSources.filter(s => !c.sourceMeta[s].existsInKB && c.sourceMeta[s].reachableByAlias);
      if (bad.length) missing += bad.length;
      console.log(
        `${c.agent.padEnd(9)} ${c.routeId.padEnd(26)} sources=${String(c.expectedSources.length).padStart(2)}` +
        (bad.length
          ? `  ⚠ ${bad.length} NOT FOUND by exact name${alias.length ? ` (${alias.length} reachable by alias)` : ''}`
          : '  ✓')
      );
      for (const s of bad) console.log(`           missing: ${s}`);
    }
    console.log('');
    console.log(`Total expected source ids not found by exact name: ${missing}`);
  }
}
