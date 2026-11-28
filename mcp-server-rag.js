#!/usr/bin/env node
/**
 * mcp-server-rag.js — SHADDAI RAG + Agents MCP server (PUBLIC EDITION)
 *
 * A self-contained Model Context Protocol (stdio) server that exposes SHADDAI's
 * 7-agent council and its RAG knowledge base (the mastery stores kb_<agent>) to
 * Claude Desktop, Claude Code, Cursor, or any MCP stdio client.
 *
 * This is the REDUCED PUBLIC BUILD: it contains the agents + knowledge only.
 * It does NOT include SHADDAI's proprietary orchestration engine, its 200+ tool
 * suite, billing, or server routes — those stay private. `rag_ask` and
 * `run_agent` are implemented here directly as pure RAG retrieval: they return
 * ranked passages plus an instruction so the connected host model (Claude)
 * synthesizes the grounded answer. No API key, no external LLM call.
 *
 * Tools:
 *   list_agents      → the 7 agents, their role, KB doc count
 *   list_rag_docs    → documents inside one agent's knowledge base
 *   rag_search       → raw TF-IDF chunk hits (score + source doc) for a query
 *   rag_ask          → passages + grounded-answer instruction for the host model
 *   get_route        → an agent's step-by-step playbook for a goal (routes map)
 *   list_digests     → an agent's organized knowledge digests (thesis/chapters/…)
 *   eval_retrieval   → retrieval-quality harness over the labeled route set
 *   run_agent        → routed agent + RAG passages + persona/instruction for the host
 *   nvidia_skills    -> the 48-skill NVIDIA manifest, or one skill's full SKILL.md
 *   skills_search    -> keyword filter over the NVIDIA skill manifest
 *
 * Resources:
 *   kb://<agent>     → an agent's knowledge-base document list (browsable)
 *
 * Progress: tools/call may pass _meta.progressToken; long-running tools
 * (rag_ask, run_agent) then emit notifications/progress as they work.
 *
 * Protocol: MCP 2024-11-05 over newline-delimited JSON-RPC 2.0 on stdio.
 * stdout is RESERVED for JSON-RPC — all logs are redirected to stderr.
 *
 * CLI:
 *   node mcp-server-rag.js                run as stdio MCP server
 *   node mcp-server-rag.js --self-test    spawn self, run handshake + fast tools
 *   node mcp-server-rag.js --self-test-full   ... plus rag_ask + run_agent (slow)
 *   node mcp-server-rag.js --help         show usage
 *   node mcp-server-rag.js --version      show version
 *
 * KEY-FREE: no API keys, no external LLM calls, no localhost server. The
 * package is pure RAG + agents; the host model does the answering. Runs
 * anywhere Node is installed and connects to Claude in one line.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

const VERSION = '2.4.0';

// ── Logging ────────────────────────────────────────────────────────────────────
// stdout must carry ONLY protocol frames — redirect ALL logging to stderr.
const origLog = console.log, origWarn = console.warn, origError = console.error;
console.log   = (...a) => process.stderr.write(a.map(String).join(' ') + '\n');
console.warn  = (...a) => process.stderr.write('[warn] '  + a.map(String).join(' ') + '\n');
console.error = (...a) => process.stderr.write('[error] ' + a.map(String).join(' ') + '\n');

// Load backend/.env so GROQ_API_KEY, etc. are honored.
try { require('dotenv').config({ path: path.join(__dirname, '.env') }); } catch {}

// ── Config ─────────────────────────────────────────────────────────────────────
const BACKEND   = __dirname;
const KB_PREFIX = process.env.SHADDAI_RAG_KB_PREFIX || 'kb_';
const MAX_RAG_CHUNKS = 8;

// Root of the locally installed NVIDIA skill catalog. The manifest in the repo
// is the source of truth for WHICH skills exist; the SKILL.md bodies are read
// from here at call time so the repo stays small.
const nv = require('./nvidia-skills-tools');
const NVIDIA_SKILLS_ROOT = nv.skillsRoot();
const NVIDIA_SKILL_CATEGORIES = nv.NVIDIA_SKILL_CATEGORIES;

const ragIndex = require('./rag-index');
const evalRunner = require('./eval/retrieval-eval');

const STATIC_AGENT_IDS = ['SHADDAI', 'NEXUS', 'ZEROX', 'ORACLE', 'TURTLE', 'QUILL', 'PIKADON'];
const kbOf = (agentId) => KB_PREFIX + String(agentId || 'SHADDAI').toLowerCase();

// ── Agent personas (public edition — brief, self-contained) ────────────────────
const AGENT_META = {
  SHADDAI: { role: 'Orchestrator',  goal: 'Coordinate the council, set strategy, make the final call on anything.' },
  NEXUS:   { role: 'Architect',     goal: 'Design and build backend systems, APIs, and infrastructure that scale.' },
  ZEROX:   { role: 'Markets',       goal: 'Reason about money, pricing, unit economics, and trading signals.' },
  ORACLE:  { role: 'Research',      goal: 'Gather knowledge, connect dots, forecast, and inform decisions.' },
  TURTLE:  { role: 'Creative',      goal: 'Design beautiful UI/UX and craft visual + interactive work.' },
  QUILL:   { role: 'Writing',       goal: 'Write clearly: copy, docs, essays, and guides people actually read.' },
  PIKADON: { role: 'Security',      goal: 'Harden everything: find vulnerabilities, protect PII, keep the rails safe.' },
};

// ── Tool definitions ──────────────────────────────────────────────────────────
const TOOLS = [
  {
    name: 'list_agents',
    description: 'List the 7 SHADDAI agents with their role, goal, and knowledge-base document count.',
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'list_rag_docs',
    description: "List the documents in one agent's RAG knowledge base (the mastery store).",
    inputSchema: {
      type: 'object',
      properties: {
        agent: { type: 'string', enum: STATIC_AGENT_IDS, description: 'Agent id: SHADDAI, NEXUS, ZEROX, ORACLE, TURTLE, QUILL, or PIKADON' },
      },
      required: [],
    },
  },
  {
    name: 'rag_search',
    description: "Search one agent's RAG knowledge base and return raw text chunks ranked by relevance, with scores and source document names.",
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'What to search for' },
        agent: { type: 'string', enum: STATIC_AGENT_IDS, description: 'Agent whose knowledge base to search (default SHADDAI)' },
        limit: { type: 'number', minimum: 1, maximum: MAX_RAG_CHUNKS, description: `Max chunks to return (1-${MAX_RAG_CHUNKS}, default 3)` },
      },
      required: ['query'],
    },
  },
  {
    name: 'rag_ask',
    description: "Answer a question using one agent's RAG knowledge base. Retrieves the most relevant passages and returns them with a grounded-answer instruction for the host model. No API key needed — the connected model (Claude) synthesizes the answer from the passages.",
    inputSchema: {
      type: 'object',
      properties: {
        question: { type: 'string', description: 'The question to answer from the knowledge base' },
        agent: { type: 'string', enum: STATIC_AGENT_IDS, description: 'Agent whose knowledge base to use (default SHADDAI)' },
      },
      required: ['question'],
    },
  },
  {
    name: 'get_route',
    description: "Get an agent's step-by-step playbook for a goal, pulled from the knowledge-routes map (goal → numbered steps citing specific sources). Use when you need HOW to apply the agent's knowledge, not just a synthesized answer. Reads knowledge/routes.json beside the server; returns { agent, query, found, route: { title, match, playbook, sources, amplify } } and found:false when nothing matches.",
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'The goal to match against the agent\'s routes (e.g. "price a new offer")' },
        agent: { type: 'string', enum: STATIC_AGENT_IDS, description: 'Agent whose routes to search (default SHADDAI)' },
      },
      required: ['query'],
    },
  },
  {
    name: 'list_digests',
    description: "List an agent's organized knowledge digests — each a structured breakdown (thesis, timestamped chapters, insights, quotes) of one source, generated by the digestion pipeline. Use to see what organized material exists before asking a question, or to cite a specific source by name. Digest names are returned exactly as stored (this corpus stores them bare, without a DIGEST_ prefix).",
    inputSchema: {
      type: 'object',
      properties: {
        agent: { type: 'string', enum: STATIC_AGENT_IDS, description: 'Agent whose digests to list (default SHADDAI)' },
      },
      required: [],
    },
  },
  {
    name: 'eval_retrieval',
    description: "Retrieval-quality harness for the public knowledge base. Builds a labeled set from knowledge/routes.json (15 routes × 3 query variants = 45 queries), runs each query through the retrieval stack, and reports recall@1/3/5/10, set coverage and MRR per agent and overall, in BOTH 'strict' (exact source-id match) and 'normalized' (DIGEST_/MASTERY_ prefix stripped) matching. Scope: the RETRIEVAL STACK ONLY — it does NOT reproduce the internal 'grounding context' variant, which needs the private lib/knowledge layer. Use 'normalized' as the meaningful number: the public corpus stores source ids bare, so strict understates what the store can return.",
    inputSchema: {
      type: 'object',
      properties: {
        agent: { type: 'string', enum: STATIC_AGENT_IDS, description: 'Scope the run to one agent (default: all 7 agents)' },
        mode: { type: 'string', enum: ['strict', 'normalized'], description: "Primary matching mode reported in the payload (default 'normalized'). Both modes' metrics are always included." },
        label: { type: 'string', description: 'Optional label for this run (default "current")' },
      },
      required: [],
    },
  },
  {
    name: 'run_agent',
    description: 'Run a SHADDAI agent task: routes the goal to the right agent, injects that agent\'s RAG knowledge as passages, and returns a persona + instruction for the host model to complete the work. No API key needed — the connected model (Claude) does the task using the retrieved knowledge.',
    inputSchema: {
      type: 'object',
      properties: {
        goal: { type: 'string', description: 'The task for the agent' },
        agent: { type: 'string', enum: STATIC_AGENT_IDS, description: 'Agent to run. Optional — auto-routed by goal when omitted.' },
      },
      required: ['goal'],
    },
  },
  {
    name: 'nvidia_skills',
    description: 'List the curated NVIDIA skills catalog (48 entries with id, description, category, GPU requirement, and S.A.P. relevance) or fetch one skill\'s full SKILL.md body. Call with no arguments for the whole manifest; call with { skill: "<id>" } for one skill.',
    inputSchema: {
      type: 'object',
      properties: {
        skill: { type: 'string', description: 'Skill id to fetch, e.g. "rag-blueprint". Omit to get the full manifest.' },
        category: { type: 'string', enum: NVIDIA_SKILL_CATEGORIES, description: 'Optional category filter for manifest mode.' },
        limit: { type: 'number', minimum: 1, maximum: 48, description: 'Max manifest entries to return.' },
        part: { type: 'number', minimum: 1, maximum: 8, description: 'Which part of a long SKILL.md body.' },
      },
      required: [],
    },
  },
  {
    name: 'skills_search',
    description: 'Filter the NVIDIA skills catalog by keyword over id, name, description, category, and S.A.P. relevance.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Keywords to match against the skill manifest' },
        category: { type: 'string', enum: NVIDIA_SKILL_CATEGORIES, description: 'Optional category filter' },
        limit: { type: 'number', minimum: 1, maximum: 48, description: 'Max skills to return (default 10)' },
      },
      required: ['query'],
    },
  },
];

// ── Knowledge helpers ─────────────────────────────────────────────────────────
function kbDocs(agentId) {
  try { return ragIndex.listUserDocs(kbOf(agentId)); } catch { return []; }
}

function kbSearch(agentId, query, limit) {
  try {
    return ragIndex.searchUser(kbOf(agentId), query, Math.max(1, Math.min(MAX_RAG_CHUNKS, limit || 3)));
  } catch { return []; }
}

function normalizeAgent(args) {
  const raw = String(args?.agent || '').toUpperCase().trim();
  return raw || 'SHADDAI';
}

function assertAgent(agentId) {
  if (!STATIC_AGENT_IDS.includes(agentId)) {
    throw new TypeError(`Unknown agent "${agentId}". Valid: ${STATIC_AGENT_IDS.join(', ')}`);
  }
}

// ── Knowledge-only design ─────────────────────────────────────────────────────
// This MCP server is a pure RETRIEVAL layer: it ships the 7 SHADDAI agents and
// their mastery knowledge bases and returns ranked passages. The host model
// (Claude itself, when connected via MCP) does the actual synthesis/answer.
// → No API key required from the user. No localhost. No external LLM call.
// rag_ask / run_agent return the retrieved passages PLUS an explicit
// instruction telling the host model how to use them, so the friend just
// wires it into Claude and instantly has a knowledge-grounded 7-agent system.

function progress(cb, current, total, message) {
  if (cb) cb({ progress: current, total, message });
}

// ── Tool implementations ──────────────────────────────────────────────────────
async function listAgents(progressCb) {
  return STATIC_AGENT_IDS.map((id) => {
    const meta = AGENT_META[id] || {};
    let docs = 0;
    try { docs = kbDocs(id).length; } catch {}
    return { id, name: id, role: meta.role, goal: meta.goal, kb: kbOf(id), docs };
  });
}

async function listRagDocs(agentId, progressCb) {
  assertAgent(agentId);
  const docs = kbDocs(agentId);
  return {
    agent: agentId,
    kb: kbOf(agentId),
    count: docs.length,
    docs: docs.map((d) => ({ id: d.id, name: d.name, chars: (d.text || '').length, updated: d.updatedAt || null })),
  };
}

async function ragSearch(agentId, query, limit, progressCb) {
  assertAgent(agentId);
  if (!query || !String(query).trim()) throw new TypeError('query is required');
  const hits = kbSearch(agentId, query, limit);
  return { query, agent: agentId, kb: kbOf(agentId), hits };
}

async function ragAsk(agentId, question, progressCb) {
  assertAgent(agentId);
  if (!question || !String(question).trim()) throw new TypeError('question is required');
  progress(progressCb, 1, 2, 'Retrieving knowledge from the KB…');
  const hits = kbSearch(agentId, question, 6);
  const sources = [...new Set(hits.map((h) => h.docName))];
  if (!hits.length) {
    return {
      agent: agentId,
      kb: kbOf(agentId),
      question,
      sources: [],
      groundedCount: 0,
      passages: [],
      instruction: `No relevant passages were found in ${agentId}'s knowledge base for that question. Answer from your own knowledge and say plainly that the SHADDAI ${agentId} knowledge base had nothing on this.`,
    };
  }
  progress(progressCb, 2, 2, 'Passages ready — host model will answer.');
  const passages = hits.map((h, i) => ({ source: h.docName, score: h.score, text: h.chunkText, index: i + 1 }));
  const meta = AGENT_META[agentId] || {};
  return {
    agent: agentId,
    role: meta.role,
    kb: kbOf(agentId),
    question,
    sources,
    groundedCount: hits.length,
    passages,
    instruction: `You are ${agentId}, the SHADDAI agent who ${meta.goal || 'serves the council'}. Answer the question using ONLY the passages above. Be specific and cite sources as [Source n]. If the passages do not answer the question, say so plainly rather than inventing.`,
  };
}

// ── Routes of use (public edition) ───────────────────────────────────────────
// The knowledge-routes map is a plain JSON file that ships beside this server
// at knowledge/routes.json. It is loaded lazily and defensively: a missing or
// malformed file degrades to an empty route map instead of taking the whole
// MCP server down. There is NO write path — the public edition never writes
// to the knowledge base.
const ROUTES_FILE = path.join(__dirname, 'knowledge', 'routes.json');

let _routesIndex = null;
function routesIndex() {
  if (_routesIndex === null) {
    let doc = null;
    try { doc = JSON.parse(fs.readFileSync(ROUTES_FILE, 'utf8')); } catch { doc = null; }
    if (!doc || typeof doc !== 'object') doc = { routes: {} };
    if (!doc.routes || typeof doc.routes !== 'object') doc.routes = {};
    _routesIndex = doc;
  }
  return _routesIndex;
}

// Match a goal against an agent's routes. Ported verbatim from the canonical
// backend/lib/knowledge.js::matchRoute: lowercase the query, count how many of
// each route's `match` keywords appear as substrings, and return the route
// with the most hits (ties → the first route in file order).
function matchRoute(agent, query) {
  const q = String(query || '').toLowerCase();
  if (!q) return null;
  const list = (routesIndex().routes || {})[String(agent).toUpperCase()] || [];
  let best = null, bestHits = 0;
  for (const r of list) {
    const hits = (r.match || []).filter(k => q.includes(k.toLowerCase())).length;
    if (hits > bestHits) { best = r; bestHits = hits; }
  }
  return best;
}

async function getRoute(agentId, query) {
  assertAgent(agentId);
  if (!query || !String(query).trim()) throw new TypeError('query is required');
  const route = matchRoute(agentId, query);
  if (!route) return { agent: agentId, query, found: false, route: null };
  return {
    agent: agentId,
    query,
    found: true,
    route: {
      title: route.title,
      match: route.match || [],
      playbook: route.playbook || [],
      sources: route.sources || [],
      amplify: route.amplify || [],
    },
  };
}

// ── Organized digests (public edition) ───────────────────────────────────────
// Each agent's digests.json lives next to its docs.json in data/rag/kb_<agent>/.
// The `name` field is returned EXACTLY as stored — the public corpus stores
// digest names bare (no DIGEST_ prefix), and this tool does not normalize or
// re-prefix them. A missing file yields an empty list, never an error.
async function listDigests(agentId) {
  assertAgent(agentId);
  const file = path.join(__dirname, 'data', 'rag', kbOf(agentId), 'digests.json');
  if (!fs.existsSync(file)) return { agent: agentId, count: 0, digests: [] };
  let raw = [];
  try { raw = (JSON.parse(fs.readFileSync(file, 'utf8')).digests || []); } catch { raw = []; }
  const digests = raw.map(d => ({
    name: d.name,
    title: d.title,
    thesis: String(d.thesis || '').slice(0, 240),
    chapters: (d.chapters || []).length,
    insights: (d.chapters || []).reduce((n, c) => n + ((c.insights || []).length), 0),
    quotes: (d.quotes || []).length,
    tsMode: d.tsMode,
  }));
  return { agent: agentId, count: digests.length, digests };
}

// ── Retrieval eval (public edition) ──────────────────────────────────────────
// Deterministic, offline, no LLM: score the retrieval stack against the
// labeled route set. See eval/retrieval-eval.js for the full method.
async function evalRetrieval(args) {
  const a = args || {};
  const agent = a.agent ? String(a.agent).toUpperCase().trim() : null;
  if (agent && !STATIC_AGENT_IDS.includes(agent)) {
    throw new TypeError(`Unknown agent "${agent}". Valid: ${STATIC_AGENT_IDS.join(', ')}`);
  }
  const mode = a.mode === 'strict' ? 'strict' : 'normalized';
  const label = a.label ? String(a.label).slice(0, 64) : 'current';
  const out = await evalRunner.runEval({ agent, label, mode });
  return out.summary;
}

// Lightweight goal router (public build — keyword match, no engine).
const ROUTE_RULES = [
  { id: 'PIKADON', kw: ['secur', 'vulnerab', 'hack', 'pii', 'threat', 'audit', 'exploit', 'malware', 'breach'] },
  { id: 'ZEROX',   kw: ['money', 'price', 'pricing', 'market', 'revenue', 'invest', 'budget', 'business', 'trade', 'profit', 'stripe', 'subscription'] },
  { id: 'ORACLE',  kw: ['research', 'forecast', 'trend', 'study', 'learn', 'predict', 'analy', 'report', 'data'] },
  { id: 'TURTLE',  kw: ['design', 'ui', 'ux', 'art', 'color', 'layout', 'animat', 'visual', 'brand', 'creative', 'aesthetic'] },
  { id: 'QUILL',   kw: ['write', 'essay', 'copy', 'docs', 'document', 'guide', 'email', 'blog', 'post', 'editing', 'grammar', 'prose'] },
  { id: 'NEXUS',   kw: ['code', 'api', 'backend', 'build', 'server', 'database', 'architect', 'infra', 'implement', 'javascript', 'function', 'debug'] },
];
function routeAgent(goal) {
  const g = String(goal || '').toLowerCase();
  let best = null, bestScore = 0;
  for (const rule of ROUTE_RULES) {
    let score = 0;
    for (const kw of rule.kw) if (g.includes(kw)) score++;
    if (score > bestScore) { best = rule.id; bestScore = score; }
  }
  return best || 'SHADDAI';
}

async function runAgent(goal, agentId, progressCb) {
  if (!goal || !String(goal).trim()) throw new TypeError('goal is required');
  const routed = agentId || routeAgent(goal);
  assertAgent(routed);
  progress(progressCb, 1, 2, `Routing to ${routed} and retrieving its knowledge…`);
  const hits = kbSearch(routed, goal, 5);
  const meta = AGENT_META[routed] || {};
  progress(progressCb, 2, 2, 'Knowledge ready — host model completes the task.');
  const passages = hits.map((h, i) => ({ source: h.docName, score: h.score, text: h.chunkText, index: i + 1 }));
  const sources = [...new Set(hits.map((h) => h.docName))];
  return {
    agent: routed,
    role: meta.role,
    goal,
    kb: kbOf(routed),
    sources,
    knowledgeUsed: hits.length,
    passages,
    instruction: `You are ${routed}, the SHADDAI agent who ${meta.goal || 'serves the council'}. Complete the task below thoroughly, drawing on the retrieved passages above where they help. Cite sources as [Source n] when you use one. Deliver finished work, not a summary of intentions.`,
    persona: `${routed} — ${meta.role}: ${meta.goal}`,
  };
}

// -- NVIDIA skills ----------------------------------------------------------------
// The manifest (skills/nvidia-skills.json) is the allow-list: only ids listed
// there can be read from disk. The SKILL.md bodies are NOT stored in the repo;
// they are read from the local skill catalog at call time.
// Shared implementation with the unified server: nvidia-skills-tools.js.

function nvidiaSkills(args) {
  const a = args || {};
  const r = nv.nvidiaSkills({ skill: a.skill ? String(a.skill) : null, category: a.category || null, limit: a.limit || 0, part: a.part || 1 });
  if (!r.ok) throw new TypeError(r.error);
  return { content: [{ type: 'text', text: r.text }] };
}

async function skillsSearch(query, category, limit) {
  const r = nv.skillsSearch({ query, category: category || null, limit: limit || 10 });
  if (!r.ok) throw new TypeError(r.error);
  return { content: [{ type: 'text', text: r.text }] };
}

// ── MCP protocol plumbing (MCP 2024-11-05, stdio, JSON-RPC 2.0) ────────────────
const RESOURCES = STATIC_AGENT_IDS.map((id) => ({
  uri: `kb://${id.toLowerCase()}`,
  name: `${id} knowledge base`,
  mimeType: 'application/json',
  description: `Documents in ${id}'s RAG knowledge base`,
}));

function resourcesList(args, id) {
  return { resources: RESOURCES };
}

function resourcesRead(args, id) {
  const m = /^kb:\/\/([a-z]+)$/.exec(String(args?.uri || ''));
  if (!m) return { isError: true, content: [{ type: 'text', text: `Invalid URI. Expected kb://<agent>, got "${args?.uri}".` }] };
  const agentId = m[1].toUpperCase();
  if (!STATIC_AGENT_IDS.includes(agentId)) {
    return { isError: true, content: [{ type: 'text', text: `Unknown agent "${agentId}". Valid: ${STATIC_AGENT_IDS.join(', ')}` }] };
  }
  const docs = kbDocs(agentId);
  return { content: [{ type: 'text', text: JSON.stringify({ agent: agentId, kb: kbOf(agentId), count: docs.length, docs: docs.map((d) => ({ id: d.id, name: d.name, chars: (d.text || '').length })) }, null, 2) }] };
}

function toolsList() {
  return { tools: TOOLS };
}

function toolsCall(args, id, meta) {
  const name = args?.name;
  const input = args?.arguments || {};
  const progressToken = meta && meta._meta && meta._meta.progressToken;
  const progressCb = progressToken
    ? (p) => notify('notifications/progress', { progressToken, ...p })
    : null;
  const run = async () => {
    switch (name) {
      case 'list_agents': return { content: [{ type: 'text', text: JSON.stringify(await listAgents(progressCb), null, 2) }] };
      case 'list_rag_docs': return { content: [{ type: 'text', text: JSON.stringify(await listRagDocs(normalizeAgent(input), progressCb), null, 2) }] };
      case 'rag_search': return { content: [{ type: 'text', text: JSON.stringify(await ragSearch(normalizeAgent(input), input.query, input.limit || 3, progressCb), null, 2) }] };
      case 'rag_ask': return { content: [{ type: 'text', text: JSON.stringify(await ragAsk(normalizeAgent(input), input.question, progressCb), null, 2) }] };
      case 'get_route': return { content: [{ type: 'text', text: JSON.stringify(await getRoute(normalizeAgent(input), input.query), null, 2) }] };
      case 'list_digests': return { content: [{ type: 'text', text: JSON.stringify(await listDigests(normalizeAgent(input)), null, 2) }] };
      case 'eval_retrieval': return { content: [{ type: 'text', text: JSON.stringify(await evalRetrieval(input), null, 2) }] };
      case 'run_agent': return { content: [{ type: 'text', text: JSON.stringify(await runAgent(input.goal, input.agent ? normalizeAgent(input) : null, progressCb), null, 2) }] };
      case 'nvidia_skills': return nvidiaSkills(input);
      case 'skills_search': return skillsSearch(input.query, input.category, input.limit);
      default: return { isError: true, content: [{ type: 'text', text: `Unknown tool "${name}".` }] };
    }
  };
  return { result: run(), inFlight: true };
}

function notify(method, params) {
  if (process.stdin.isTTY) return; // only send notifications on a real stdio pipe
  process.stdout.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n');
}

// ── CLI / self-test ────────────────────────────────────────────────────────────
const HELP = `SHADDAI RAG + Agents MCP server v${VERSION} (public edition)

Usage:
  node mcp-server-rag.js                 run as stdio MCP server
  node mcp-server-rag.js --self-test     fast self-test (protocol + fast tools)
  node mcp-server-rag.js --self-test-full  self-test + rag_ask & run_agent (slow)
  node mcp-server-rag.js --help          show this help
  node mcp-server-rag.js --version       show version

Key-free: this server needs no API keys, no external LLM, and no localhost.
The connected host model (Claude) synthesizes answers from the retrieved
passages. Optional env (all safe defaults):
  SHADDAI_RAG_KB_PREFIX   (default kb_)
  SHADDAI_NVIDIA_SKILLS_ROOT   (default ~/.agents/skills)

Data shipped beside the server (read-only):
  knowledge/routes.json   routes of use -> get_route
  data/rag/kb_*/digests.json   organized digests -> list_digests
  eval/                   retrieval-quality harness -> eval_retrieval
`;

async function selfTest(full) {
  const results = [];
  const pass = (m) => { results.push(`  [PASS] ${m}`); };
  const fail = (m) => { results.push(`  [FAIL] ${m}`); };

  const rpc = (obj) => new Promise((resolve) => {
    const child = spawn(process.execPath, [__filename], { stdio: ['pipe', 'pipe', 'inherit'] });
    let buf = '';
    child.stdout.on('data', (d) => {
      buf += d.toString();
      const idx = buf.indexOf('\n');
      if (idx !== -1) {
        child.stdin.end();
        try { resolve(JSON.parse(buf.slice(0, idx))); } catch { resolve(null); }
      }
    });
    child.stdin.write(JSON.stringify(obj) + '\n');
    setTimeout(() => { try { child.kill(); } catch {} resolve(null); }, full ? 240000 : 60000);
  });
  const call = async (method, params, meta) => rpc({ jsonrpc: '2.0', id: 1, method, params, meta });

  let r = await call('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'self-test', version: '0' } });
  r ? pass('initialize') : fail('initialize handshake');
  r = await call('tools/list', {});
  if (r && r.result && r.result.tools) {
    pass('tools/list has ' + r.result.tools.length + ' tools');
    // Tool-count assertion tracks the TOOLS table (not a hardcoded number), so
    // adding a tool can never silently break this check.
    (r.result.tools.length === TOOLS.length)
      ? pass('tool count matches TOOLS table (' + TOOLS.length + ')')
      : fail('tool count ' + r.result.tools.length + ' != TOOLS.length ' + TOOLS.length);
    for (const t of TOOLS) (r.result.tools.some((x) => x.name === t.name)) ? pass('  has ' + t.name) : fail('  missing ' + t.name);
  } else fail('tools/list');

  r = await call('resources/list', {});
  if (r && r.result && r.result.resources && r.result.resources.length === 7) pass('resources/list returns 7 KB resources');
  else fail('resources/list');

  r = await call('ping', {});
  r ? pass('ping') : fail('ping');

  r = await call('tools/call', { name: 'list_agents', arguments: {} });
  const agentsOk = r && r.result && !r.result.isError && /SHADDAI/.test(JSON.stringify(r.result));
  agentsOk ? pass('list_agents returns 7 agents') : fail('list_agents');

  r = await call('tools/call', { name: 'rag_search', arguments: { query: 'discipline', agent: 'QUILL' } });
  const searchOk = r && r.result && !r.result.isError && /hits/.test(JSON.stringify(r.result));
  searchOk ? pass('rag_search returns hits') : fail('rag_search');

  r = await call('tools/call', { name: 'list_rag_docs', arguments: { agent: 'NEXUS' } });
  const docsOk = r && r.result && !r.result.isError && /count/.test(JSON.stringify(r.result));
  docsOk ? pass('list_rag_docs returns docs') : fail('list_rag_docs');

  r = await call('tools/call', { name: 'nvidia_skills', arguments: {} });
  const nvidiaOk = r && r.result && !r.result.isError && /rag-blueprint/.test(JSON.stringify(r.result));
  nvidiaOk ? pass('nvidia_skills returns the manifest') : fail('nvidia_skills manifest');

  r = await call('tools/call', { name: 'nvidia_skills', arguments: { skill: 'rag-blueprint' } });
  const nvidiaOneOk = r && r.result && !r.result.isError && /NVIDIA RAG Blueprint/.test(JSON.stringify(r.result));
  nvidiaOneOk ? pass('nvidia_skills returns one skill body') : fail('nvidia_skills one skill');

  r = await call('tools/call', { name: 'skills_search', arguments: { query: 'carbon forecast', category: 'climate' } });
  const skillsSearchOk = r && r.result && !r.result.isError && /earth2studio/.test(JSON.stringify(r.result));
  skillsSearchOk ? pass('skills_search filters the manifest') : fail('skills_search');

  // ── get_route: a realistic goal resolves to a route ────────────────────────
  r = await call('tools/call', { name: 'get_route', arguments: { query: 'price a new offer', agent: 'ZEROX' } });
  const routeOk = r && r.result && !r.result.isError && (() => {
    try {
      const d = JSON.parse(r.result.content[0].text);
      return d.found === true && d.route && d.route.playbook && d.route.playbook.length > 0 && d.route.title;
    } catch { return false; }
  })();
  routeOk ? pass('get_route finds the ZEROX offer-pricing route') : fail('get_route (ZEROX / "price a new offer")');

  // ── get_route: a second agent + a nonsense goal ────────────────────────────
  r = await call('tools/call', { name: 'get_route', arguments: { query: 'write to move people', agent: 'QUILL' } });
  const route2Ok = r && r.result && !r.result.isError && (() => {
    try {
      const d = JSON.parse(r.result.content[0].text);
      return d.found === true && d.route && d.route.sources.length > 0;
    } catch { return false; }
  })();
  route2Ok ? pass('get_route finds the QUILL writing route') : fail('get_route (QUILL / "write to move people")');

  r = await call('tools/call', { name: 'get_route', arguments: { query: 'zzzqqq vwxyz nothing matches this', agent: 'ZEROX' } });
  const routeNoneOk = r && r.result && !r.result.isError && (() => {
    try {
      const d = JSON.parse(r.result.content[0].text);
      return d.found === false && d.route === null;
    } catch { return false; }
  })();
  routeNoneOk ? pass('get_route returns found:false for a nonsense goal') : fail('get_route (nonsense goal)');

  // ── list_digests: every agent must have a non-zero count ───────────────────
  for (const id of STATIC_AGENT_IDS) {
    r = await call('tools/call', { name: 'list_digests', arguments: { agent: id } });
    const dgOk = r && r.result && !r.result.isError && (() => {
      try {
        const d = JSON.parse(r.result.content[0].text);
        return d.count > 0 && Array.isArray(d.digests) && d.digests[0] && d.digests[0].name;
      } catch { return false; }
    })();
    dgOk ? pass('list_digests returns digests for ' + id) : fail('list_digests (' + id + ')');
  }

  // ── eval_retrieval: real metrics, not zeros and not an error ───────────────
  r = await call('tools/call', { name: 'eval_retrieval', arguments: {} });
  const evalOk = r && r.result && !r.result.isError && (() => {
    try {
      const d = JSON.parse(r.result.content[0].text);
      return d.n_queries > 0
        && d.metrics && d.metrics.normalized && d.metrics.strict
        && d.metrics.normalized.recallAtK && d.metrics.normalized.recallAtK[10] > 0
        && d.per_agent && Object.keys(d.per_agent).length === 7;
    } catch { return false; }
  })();
  evalOk ? pass('eval_retrieval returns real metrics for all 7 agents') : fail('eval_retrieval');

  r = await call('tools/call', { name: 'nvidia_skills', arguments: { skill: '../../etc/passwd' } });
  const nvidiaBadOk = r && r.result && r.result.isError;
  nvidiaBadOk ? pass('unknown nvidia skill -> isError') : fail('unknown nvidia skill -> isError');

  r = await call('tools/call', { name: 'definitely_not_a_tool', arguments: {} });
  const isErr = r && r.result && r.result.isError;
  isErr ? pass('unknown tool returns isError') : fail('unknown tool → isError');

  r = await call('definitely_not_a_method', {});
  (r && r.error && r.error.code === -32601) ? pass('unknown method returns -32601') : fail('unknown method → -32601');

  r = await call('tools/call', { name: 'rag_search', arguments: {} });
  (r && r.result && r.result.isError) ? pass('missing required arg → error') : fail('missing arg error');

  if (full) {
    r = await call('tools/call', { name: 'rag_ask', arguments: { question: 'what is discipline', agent: 'QUILL' } }, { _meta: { progressToken: 'pt1' } });
    (r && r.result && !r.result.isError && /passages/.test(JSON.stringify(r.result)) && /instruction/.test(JSON.stringify(r.result)))
      ? pass('rag_ask returns passages + instruction') : fail('rag_ask');

    r = await call('tools/call', { name: 'run_agent', arguments: { goal: 'write a short note on stoic discipline', agent: 'QUILL' } });
    (r && r.result && !r.result.isError && /passages/.test(JSON.stringify(r.result)) && /persona/.test(JSON.stringify(r.result)))
      ? pass('run_agent returns persona + passages') : fail('run_agent');
  }

  const passed = results.filter((x) => x.includes('[PASS]')).length;
  const failed = results.filter((x) => x.includes('[FAIL]')).length;
  process.stderr.write(results.join('\n') + '\n');
  process.stderr.write(`${passed} passed, ${failed} failed\n`);
  process.exit(failed ? 1 : 0);
}

// ── Main loop ──────────────────────────────────────────────────────────────────
function main() {
  if (process.argv.includes('--version')) { console.error(`v${VERSION}`); process.exit(0); }
  if (process.argv.includes('--help')) { process.stderr.write(HELP); process.exit(0); }
  if (process.argv.includes('--self-test-full')) selfTest(true);
  else if (process.argv.includes('--self-test')) selfTest(false);
  else readLoop();
}

function readLoop() {
  const rl = require('readline').createInterface({ input: process.stdin, terminal: false });
  const pending = new Set();

  rl.on('line', (line) => {
    line = line.trim();
    if (!line) return;
    let msg;
    try { msg = JSON.parse(line); } catch { return; }
    if (!msg || msg.jsonrpc !== '2.0' || !msg.method) return;
    const id = msg.id;
    const isRequest = typeof id !== 'undefined';
    const respond = (payload) => { if (isRequest) process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id, ...payload }) + '\n'); };

    switch (msg.method) {
      case 'initialize':
        respond({
          protocolVersion: '2024-11-05',
          capabilities: { tools: {}, resources: {} },
          serverInfo: { name: 'shaddai-mcp', version: VERSION },
        });
        break;
      case 'notifications/initialized':
        break;
      case 'ping':
        respond({ result: {} });
        break;
      case 'tools/list':
        respond({ result: toolsList() });
        break;
      case 'tools/call': {
        const { result, inFlight } = toolsCall(msg.params, id, msg);
        Promise.resolve(result)
          .then((r) => respond({ result: r }))
          .catch((e) => {
            // Tool errors (bad/missing args, no LLM configured, upstream failure)
            // surface as isError tool RESULTS, per the MCP spec — not protocol errors.
            respond({ result: { content: [{ type: 'text', text: `Error: ${(e && e.message) || e}` }], isError: true } });
          });
        if (inFlight) pending.add(id);
        break;
      }
      case 'resources/list':
        respond({ result: resourcesList(msg.params, id) });
        break;
      case 'resources/read':
        try { respond({ result: resourcesRead(msg.params, id) }); }
        catch (e) { respond({ error: { code: -32603, message: String((e && e.message) || e) } }); }
        break;
      default:
        respond({ error: { code: -32601, message: `Method not found: ${msg.method}` } });
    }
  });
}

main();
