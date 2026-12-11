// Copyright 2026 Israel Hicks (IzzoSol)
// SPDX-License-Identifier: Apache-2.0
'use strict';
// Creative tools ported from Shaddai-Frames/skills-shaddai/agent-mcp/server.mjs
// so the main shaddai MCP carries ONE combined tool surface.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const FRAMES_REPO = 'C:\\Users\\Brittany\\Shaddai-Frames';
const STYLES_DIR = path.join(FRAMES_REPO, 'skills-shaddai', '..', 'vendor', 'lemo-opuscar', 'styles');
// vendor may live under the frames repo root
const STYLES_DIR2 = path.join(FRAMES_REPO, 'vendor', 'lemo-opuscar', 'styles');
const STYLES_DIR_FINAL = fs.existsSync(STYLES_DIR2) ? STYLES_DIR2 : STYLES_DIR;
const FORGE = path.join(FRAMES_REPO, 'skills-shaddai', 'binary-forge', 'binary-forge.mjs');
const RECIPES = path.join(FRAMES_REPO, 'skills-shaddai', 'film-styles');
const TURTLE_STORE = 'C:\\Users\\Brittany\\Shaddai-Beta\\backend\\knowledge\\mastery\\TURTLE';
const UI_BRIEF = path.join(FRAMES_REPO, 'agents', 'UI-ENGINEERING-BRIEF.md');
const UI_GUIDE = path.join(FRAMES_REPO, 'agents', 'OPUS-5.5-UI-ENGINEERING.md');
const HANDOFF = path.join(FRAMES_REPO, 'HANDOFF.md');
const PLAYBOOK = path.join(FRAMES_REPO, 'agents', 'PLAYBOOK.md');
const PORTFOLIO = path.join(FRAMES_REPO, 'videos', 'portfolio', 'PORTFOLIO.md');

const PHI = 1.6180339887;
const AGENTS = [
  { name: 'SHADDAI', port: 8000, role: 'Supreme Orchestrator', domains: ['strategy', 'routing', 'final-QA'] },
  { name: 'ZEROX', port: 8001, role: 'Wealth & Revenue', domains: ['pricing', 'billing', 'markets'] },
  { name: 'ORACLE', port: 8002, role: 'Research & Intelligence', domains: ['research', 'trends', 'synthesis'] },
  { name: 'NEXUS', port: 8003, role: 'Technical Architect', domains: ['backend', 'APIs', 'engine'] },
  { name: 'TURTLE', port: 8004, role: 'Creation Master', domains: ['color', 'sacred geometry', 'music', 'brand', 'image prompts'] },
  { name: 'QUILL', port: 8005, role: 'Writer & Scribe', domains: ['docs', 'copy', 'guides'] },
  { name: 'PIKADON', port: 8008, role: 'Security & Compliance', domains: ['audits', 'RBAC', 'secrets'] },
];

function fibonacci(n) {
  const k = Math.min(Math.max(parseInt(n) || 13, 3), 40);
  const seq = [0, 1];
  for (let i = 2; i <= k; i++) seq.push(seq[i - 1] + seq[i - 2]);
  const ratios = [];
  for (let i = 2; i < seq.length; i++) ratios.push(Number((seq[i] / seq[i - 1]).toFixed(6)));
  return JSON.stringify({ sequence: seq, ratios_approaching_phi: ratios, golden_ratio_phi: PHI,
    design_applications: { typography_scale: seq.slice(3, 9), spacing_system: seq.slice(2, 9), layout_columns: [2, 3, 5, 8], spiral_guide: seq.slice(0, 9) } });
}
function goldenRatio(width, height) {
  const w = Number(width) || 1080, h = Number(height) || 1920;
  const actual = Number((w / h).toFixed(6));
  const table = [['golden_ratio_phi', 1.618], ['16_9', 1.7778], ['3_2', 1.5], ['4_3', 1.3333], ['silver_ratio', 1.4142], ['bronze_ratio', 1.7321], ['1_1', 1.0]];
  let best = table[0], bestDiff = Infinity;
  const long = Math.max(w, h), short = Math.min(w, h), ratioLong = long / short;
  for (const row of table) { const d = Math.abs(row[1] - ratioLong); if (d < bestDiff) { bestDiff = d; best = row; } }
  return JSON.stringify({ dimensions: { width: w, height: h }, actual_ratio: actual, golden_ratio: 1.618034,
    is_golden: Math.abs(ratioLong - PHI) < 0.01, closest_sacred_ratio: best[0], closest_value: best[1],
    fibonacci_golden_dimensions: { keep_width: short, golden_height: Number((short * PHI).toFixed(2)), keep_height: long, golden_width: Number((long * PHI).toFixed(2)) },
    rating: bestDiff < 0.03 ? 'Near-golden' : 'Standard' });
}
const MOODS = { sacred: { dominant: '#07070f', support: '#8b5cf6', accent: '#f5c542', extra: ['#f4f4f5', '#2f6f57'] },
  noir: { dominant: '#0a0a10', support: '#14141f', accent: '#e24fd0', extra: ['#26e0e8', '#f4f4f5'] },
  cosmic: { dominant: '#070716', support: '#1e1b4b', accent: '#f5c542', extra: ['#8b5cf6', '#3fe8ff'] },
  serene: { dominant: '#f4f1e8', support: '#cdd8cc', accent: '#7a9e7e', extra: ['#3a5a5c', '#e8dcc8'] },
  luxury: { dominant: '#12100e', support: '#241f1a', accent: '#d4a017', extra: ['#f4ecd8', '#6b5a3c'] },
  playful: { dominant: '#fff4e6', support: '#ffd166', accent: '#ef476f', extra: ['#06d6a0', '#118ab2'] },
  cyber: { dominant: '#0b0a1a', support: '#12122e', accent: '#ff3fd8', extra: ['#00e5ff', '#f5c542'] },
  natural: { dominant: '#f2ead8', support: '#c8b48c', accent: '#5a7d4f', extra: ['#8a6216', '#3a5a5c'] },
  bold: { dominant: '#111114', support: '#e63946', accent: '#f5c542', extra: ['#f4f4f5', '#264653'] },
  minimal: { dominant: '#f7f7f5', support: '#d8d8d4', accent: '#16161d', extra: ['#8a8a86', '#c1272d'] } };
function palette(mood, count) {
  const m = (mood || 'sacred').toLowerCase();
  const set = MOODS[m] || MOODS.sacred;
  const c = Math.min(Math.max(parseInt(count) || 5, 3), 6);
  const full = [set.dominant, set.support, set.accent, ...set.extra];
  return JSON.stringify({ mood: MOODS[m] ? m : 'sacred (fallback)', palette: full.slice(0, c), roles: ['dominant', 'support', 'accent'] });
}
const GEOMETRY = {
  metatron: { name: "Metatron's Cube", nodes: 13, lines: 78, construction: ['1 center node', '6 nodes at radius r', '6 nodes at radius r*sqrt(3)', 'connect every pair'], draw_hint: 'gold on indigo reads well' },
  'flower-of-life': { name: 'Flower of Life', core_circles: 7, completed_circles: 19, draw_hint: 'stroke-only, alpha .1-.15' },
  'sri-yantra': { name: 'Sri Yantra', triangles: 9, draw_hint: 'neon cyan for Shakti, magenta for Shiva' },
  'vesica-piscis': { name: 'Vesica Piscis', construction: ['two circles radius r separated by r'], draw_hint: 'seed of flower-of-life' },
  'fibonacci-spiral': { name: 'Fibonacci Spiral', golden_angle_deg: 137.507764, square_subdivision: [5, 8, 13, 21, 34, 55, 89, 144], draw_hint: 'portrait 1080x1920: golden rect 662x1071' },
  torus: { name: 'Torus', draw_hint: 'squash vertical by ~0.34' },
  tesseract: { name: 'Tesseract (4D Hypercube)', vertices: 16, edges: 32, draw_hint: 'double-rotate slowly' },
};
function geometry(form) {
  const f = (form || '').toLowerCase().replace(/[\s_]+/g, '-');
  if (GEOMETRY[f]) return JSON.stringify(GEOMETRY[f]);
  return JSON.stringify({ available_forms: Object.keys(GEOMETRY) });
}
function readFileBounded(p, cap) {
  if (!fs.existsSync(p)) return 'NOT FOUND: ' + p;
  const txt = fs.readFileSync(p, 'utf8');
  return txt.length > cap ? txt.slice(0, cap) + '\n...[truncated]' : txt;
}
function stylesList() {
  if (!fs.existsSync(STYLES_DIR_FINAL)) return JSON.stringify({ count: 0, error: 'styles dir not found: ' + STYLES_DIR_FINAL });
  const slugs = fs.readdirSync(STYLES_DIR_FINAL).filter((d) => {
    const full = path.join(STYLES_DIR_FINAL, d);
    return fs.statSync(full).isDirectory() && d !== '_template' && fs.existsSync(path.join(full, 'STYLE.md'));
  });
  return JSON.stringify({ count: slugs.length, styles: slugs, source: 'vendor/lemo-opuscar (MIT)' });
}
function stylesGet(slug) {
  const s = String(slug || '').replace(/[^a-z0-9-]/gi, '');
  const dir = path.join(STYLES_DIR_FINAL, s);
  if (!fs.existsSync(dir)) return 'Unknown style. Use styles_list for slugs.';
  const meta = fs.existsSync(path.join(dir, 'style.json')) ? fs.readFileSync(path.join(dir, 'style.json'), 'utf8').slice(0, 2000) : '';
  return '=== style.json ===\n' + meta + '\n=== STYLE.md ===\n' + readFileBounded(path.join(dir, 'STYLE.md'), 12000);
}
function recipeGet(style) {
  const s = String(style || '').toLowerCase();
  const p = path.join(RECIPES, 'RECIPE-' + s + '.md');
  if (!fs.existsSync(p)) {
    const have = fs.existsSync(RECIPES) ? fs.readdirSync(RECIPES).filter((f) => f.startsWith('RECIPE-')) : [];
    return 'No recipe yet for: ' + s + '. Existing: ' + have.join(', ');
  }
  return readFileBounded(p, 12000);
}
function uiStack() {
  const pages = fs.existsSync(TURTLE_STORE) ? fs.readdirSync(TURTLE_STORE).filter((f) => f.startsWith('rag-ui-engineering-')).sort() : [];
  return JSON.stringify({ brief: 'agents/UI-ENGINEERING-BRIEF.md', loop: 'brief → references → tokens → components → every state → screenshot-and-fix → ship', turtle_brain_pages: pages, tools_hint: 'ui_resource with a number/key returns one of the above 1:1' });
}
function uiResource(key) {
  const k = String(key || '').toLowerCase().trim();
  const num = (k.match(/^\d+/) || [null])[0];
  const paths = { '02': 'rag-ui-engineering-02-frontend-design.md', '09': 'rag-ui-engineering-09-mobbin.md', '11': 'rag-ui-engineering-11-google-fonts.md', '12': 'rag-ui-engineering-12-fontshare.md', '13': 'rag-ui-engineering-13-realtimecolors.md', '14': 'rag-ui-engineering-14-webaim.md', '18': 'rag-ui-engineering-18-unsplash.md', '19': 'rag-ui-engineering-19-squoosh.md', '20': 'rag-ui-engineering-20-vercel.md' };
  if (k === 'internal' || ['01','03','04','05','06','07','08','10','15','16','17'].includes(num)) {
    return JSON.stringify({ note: 'captured in the LIVE RAG brain — query with rag_search/rag_ask', number: num });
  }
  if (num && paths[num]) { const p = path.join(TURTLE_STORE, paths[num]); if (fs.existsSync(p)) return readFileBounded(p, 12000); }
  if (num === '02' || k.includes('skill')) { const p = 'C:\\Users\\Brittany\\.agents\\skills\\frontend-design\\SKILL.md'; if (fs.existsSync(p)) return readFileBounded(p, 12000); }
  if (k === 'brief') return readFileBounded(UI_BRIEF, 14000);
  if (k === 'guide') return readFileBounded(UI_GUIDE, 14000);
  return JSON.stringify({ note: 'pass 01..20, or brief, or guide', brief: UI_BRIEF });
}
function forgeRun(args) {
  const mode = String(args.mode || 'img2art');
  if (!['img2art', 'bin2img', 'img2bin'].includes(mode)) return 'ERROR: mode must be img2art | bin2img | img2bin';
  const input = String(args.input || '');
  if (!fs.existsSync(path.resolve(input))) return 'ERROR: input not found: ' + input;
  const out = args.out ? String(args.out) : undefined;
  const cliArgs = [FORGE, mode, input];
  if (out) cliArgs.push(out);
  if (mode === 'img2art') { if (args.cols) cliArgs.push('--cols', String(parseInt(args.cols))); if (args.cell) cliArgs.push('--cell', String(parseInt(args.cell))); if (args.invert) cliArgs.push('--invert'); }
  if (mode === 'bin2img' && args.binMode) cliArgs.push('--mode', args.binMode === 'gray' ? 'gray' : 'rgb');
  const res = spawnSync('node', cliArgs, { encoding: 'utf8', timeout: 300000, cwd: FRAMES_REPO });
  const outPath = out || (String(res.stdout || '').match(/([A-Za-z]:\\[^\r\n]+\.png)/) || [null, null])[1];
  return JSON.stringify({ mode, exitCode: res.status, ok: res.status === 0, outPath, outExists: outPath ? fs.existsSync(outPath) : false, stdout: String(res.stdout || '').split(/\r?\n/).slice(-8).join('\n'), stderr: String(res.stderr || '').split(/\r?\n/).slice(-4).join('\n') });
}

const CREATIVE_TOOLS = [
  { name: 'shaddai_agents', description: 'The 7-agent SHADDAI council: ports, roles, domains, and live known-issues.', inputSchema: { type: 'object', properties: {}, required: [] }, run: () => JSON.stringify({ agents: AGENTS, mcp_note: 'Deterministic creative skills live in the main MCP now.' }) },
  { name: 'turtle_fibonacci', description: "TURTLE's Fibonacci sequence, ratios converging to phi, and design applications.", inputSchema: { type: 'object', properties: { n: { type: 'number', description: 'How many terms (3-40, default 13)' } }, required: [] }, run: (a) => fibonacci(a.n) },
  { name: 'turtle_golden_ratio', description: 'Check width/height against the golden ratio.', inputSchema: { type: 'object', properties: { width: { type: 'number' }, height: { type: 'number' } }, required: ['width', 'height'] }, run: (a) => goldenRatio(a.width, a.height) },
  { name: 'turtle_palette', description: 'Deterministic mood-to-palette map. Moods: sacred, noir, cosmic, serene, luxury, playful, cyber, natural, bold, minimal.', inputSchema: { type: 'object', properties: { mood: { type: 'string', description: 'One of the 10 moods' }, count: { type: 'number', description: '3-6 colors (default 5)' } }, required: ['mood'] }, run: (a) => palette(a.mood, a.count) },
  { name: 'turtle_geometry', description: 'TURTLE sacred-geometry data sheets: metatron, flower-of-life, sri-yantra, vesica-piscis, fibonacci-spiral, torus, tesseract.', inputSchema: { type: 'object', properties: { form: { type: 'string', description: 'Which form; omit to list all' } }, required: [] }, run: (a) => geometry(a.form) },
  { name: 'styles_list', description: 'List the 43 code-native film styles vendored from lemo-opuscar (MIT).', inputSchema: { type: 'object', properties: {}, required: [] }, run: stylesList },
  { name: 'styles_get', description: "Read one film style's full STYLE.md grammar plus style.json.", inputSchema: { type: 'object', properties: { slug: { type: 'string', description: 'Style slug from styles_list' } }, required: ['slug'] }, run: (a) => stylesGet(a.slug) },
  { name: 'styles_director', description: 'The lemo-opuscar DIRECTOR.md — full directing method for style films.', inputSchema: { type: 'object', properties: {}, required: [] }, run: () => readFileBounded(path.join(FRAMES_REPO, 'vendor', 'lemo-opuscar', 'DIRECTOR.md'), 10000) },
  { name: 'styles_technique', description: 'The lemo-opuscar TECHNIQUE.md — build patterns for style films.', inputSchema: { type: 'object', properties: {}, required: [] }, run: () => readFileBounded(path.join(FRAMES_REPO, 'vendor', 'lemo-opuscar', 'TECHNIQUE.md'), 10000) },
  { name: 'recipe_get', description: 'Get a proven SHADDAI film recipe (RECIPE-<style>.md).', inputSchema: { type: 'object', properties: { style: { type: 'string' } }, required: ['style'] }, run: (a) => recipeGet(a.style) },
  { name: 'forge_run', description: 'Run binary-forge: img2art, bin2img, img2bin.', inputSchema: { type: 'object', properties: { mode: { type: 'string', description: 'img2art | bin2img | img2bin' }, input: { type: 'string', description: 'Input file path' }, out: { type: 'string', description: 'Output path' }, cols: { type: 'number' }, cell: { type: 'number' }, invert: { type: 'boolean' }, binMode: { type: 'string' } }, required: ['mode', 'input'] }, run: forgeRun },
  { name: 'ui_stack', description: 'SHADDAI UI-Engineering stack: the saved 20-resource brief + build loop.', inputSchema: { type: 'object', properties: {}, required: [] }, run: uiStack },
  { name: 'ui_resource', description: "Read one UI-engineering resource 1:1: a number 01-20, 'skill', 'brief', or 'guide'.", inputSchema: { type: 'object', properties: { key: { type: 'string', description: '01-20 | skill | brief | guide' } }, required: ['key'] }, run: (a) => uiResource(a.key) },
  { name: 'handoff_read', description: 'Read HANDOFF.md — session state, queue, master prompt.', inputSchema: { type: 'object', properties: {}, required: [] }, run: () => readFileBounded(HANDOFF, 12000) },
  { name: 'playbook_read', description: 'Read agents/PLAYBOOK.md — production lessons.', inputSchema: { type: 'object', properties: {}, required: [] }, run: () => readFileBounded(PLAYBOOK, 14000) },
  { name: 'portfolio_read', description: 'Read the portfolio manifest (PORTFOLIO.md).', inputSchema: { type: 'object', properties: {}, required: [] }, run: () => readFileBounded(PORTFOLIO, 12000) },
];

// -- Extracted skills from cloned repos (batch 1) ------------------------------
function hunyuan3dPlan(prompt, format) { return JSON.stringify({ repo:"Tencent Hunyuan3D-2.1", pattern:"text/image -> 3D model", input:prompt||"", outputFormat:format||"glb", pipeline:["prompt","shape generation","texture synthesis","export glb/obj/fbx"], tip:"Run: python gradio_app.py. Models on HuggingFace." }); }
function firecrawlPlan(url, mode) { return JSON.stringify({ repo:"firecrawl", pattern:"URL -> clean markdown for LLM", input:url||"", mode:mode||"scrape", modes:["scrape","crawl","extract","map","search"], tip:"Self-host or firecrawl.dev API." }); }
function browserUsePlan(task, url) { return JSON.stringify({ repo:"browser-use", pattern:"AI agent controls browser", task:task||"", url:url||"", actions:["navigate","click","type","scroll","extract","screenshot"], tip:"pip install browser-use. Requires Playwright + LLM key." }); }
function crawleePlan(mode, url) { return JSON.stringify({ repo:"crawlee", pattern:"Scalable web crawling (cheerio/playwright/puppeteer)", mode:mode||"cheerio", url:url||"", features:["request queue","session pool","proxy rotation","auto-scaling"], tip:"npm install crawlee. TypeScript/JS." }); }
function crawl4aiPlan(url, mode) { return JSON.stringify({ repo:"crawl4ai", pattern:"LLM-friendly web crawler (markdown, structured extraction)", url:url||"", mode:mode||"scrape", features:["markdown output","structured extraction","screenshot","PDF","chunking for RAG"], tip:"pip install crawl4ai. Async Python." }); }
function autoscraperPlan(url, samples) { return JSON.stringify({ repo:"autoscraper", pattern:"Learn scraping rules from sample data", url:url||"", samples:samples||[], tip:"pip install autoscraper. Great for product listings, search results." }); }
function adaptiveStyleTransferPlan(content, style) { return JSON.stringify({ repo:"CompVis adaptive-style-transfer", pattern:"Real-time HD style transfer (AdaIN)", content:content||"", style:style||"", technique:"Adaptive Instance Normalization", tip:"Requires TensorFlow + GPU." }); }
function handdrawPlan(project) { return JSON.stringify({ repo:"HandDraw", pattern:"JSON DSL -> SVG -> Remotion -> MP4 (free Edge TTS)", project:project||"", pipeline:["write project.json","validate","render","narrate","MP4"], tip:"npm install && npm run build. No API key needed." }); }
function artcrafterPlan(content, stylePrompt) { return JSON.stringify({ repo:"ArtCrafter", pattern:"Text-guided artistic attribute transfer (TVCG 2026)", content:content||"", stylePrompt:stylePrompt||"", technique:"embedding reframing", tip:"Requires PyTorch + GPU. Models on HuggingFace." }); }
const EX1 = [
  { name:"hunyuan3d_plan", description:"Plan 3D model generation from text/image (Tencent Hunyuan3D). Output: glb/obj/fbx.", inputSchema:{type:"object",properties:{prompt:{type:"string"},format:{type:"string"}},required:[]}, run:(a)=>hunyuan3dPlan(a.prompt,a.format) },
  { name:"firecrawl_plan", description:"Plan web scraping with Firecrawl (JS rendering, markdown, structured extraction).", inputSchema:{type:"object",properties:{url:{type:"string"},mode:{type:"string"}},required:[]}, run:(a)=>firecrawlPlan(a.url,a.mode) },
  { name:"browser_use_plan", description:"Plan browser automation (navigate, click, type, scroll, extract, screenshot).", inputSchema:{type:"object",properties:{task:{type:"string"},url:{type:"string"}},required:[]}, run:(a)=>browserUsePlan(a.task,a.url) },
  { name:"crawlee_plan", description:"Plan web crawling with Crawlee (cheerio/playwright/puppeteer).", inputSchema:{type:"object",properties:{mode:{type:"string"},url:{type:"string"}},required:[]}, run:(a)=>crawleePlan(a.mode,a.url) },
  { name:"crawl4ai_plan", description:"Plan LLM-friendly web crawling (markdown, structured extraction, PDF, RAG chunking).", inputSchema:{type:"object",properties:{url:{type:"string"},mode:{type:"string"}},required:[]}, run:(a)=>crawl4aiPlan(a.url,a.mode) },
  { name:"autoscraper_plan", description:"Plan auto-scraping (learn rules from samples, apply to similar pages).", inputSchema:{type:"object",properties:{url:{type:"string"},samples:{type:"array",items:{type:"string"}}},required:[]}, run:(a)=>autoscraperPlan(a.url,a.samples) },
  { name:"adaptive_style_transfer_plan", description:"Plan artistic style transfer (AdaIN, real-time HD).", inputSchema:{type:"object",properties:{content:{type:"string"},style:{type:"string"}},required:[]}, run:(a)=>adaptiveStyleTransferPlan(a.content,a.style) },
  { name:"handdraw_plan", description:"Plan whiteboard animation (JSON DSL -> SVG -> Remotion -> MP4, free Edge TTS).", inputSchema:{type:"object",properties:{project:{type:"string"}},required:[]}, run:(a)=>handdrawPlan(a.project) },
  { name:"artcrafter_plan", description:"Plan artistic attribute transfer (embedding reframing, text-guided).", inputSchema:{type:"object",properties:{content:{type:"string"},stylePrompt:{type:"string"}},required:[]}, run:(a)=>artcrafterPlan(a.content,a.stylePrompt) },
];
for (const t of EX1) { if (!CREATIVE_TOOLS.some(x=>x.name===t.name)) CREATIVE_TOOLS.push(t); }

function realEstateROI(price, rent, expenses) { const p=Number(price)||0, r=Number(rent)||0, e=Number(expenses)||0; const noi=r*12-e*12, cr=p>0?(noi/p*100):0; return JSON.stringify({ price:p, monthlyRent:r, monthlyExpenses:e, annualNOI:noi, capRate:cr.toFixed(2)+"%", monthlyCashFlow:(noi/12).toFixed(2), rule1pct: r>=p*0.01?"PASS":"FAIL" }); }
function mortgageCalc(price, rate, years, down) { const p=Number(price)||0, r=(Number(rate)||0)/100/12, n=(Number(years)||30)*12, dp=Number(down)||0, loan=p-dp; const pay=r>0?loan*(r*Math.pow(1+r,n))/(Math.pow(1+r,n)-1):loan/n; return JSON.stringify({ loanAmount:loan.toFixed(2), monthlyPayment:pay.toFixed(2), totalPaid:(pay*n).toFixed(2), totalInterest:(pay*n-loan).toFixed(2) }); }
function saasMetrics(mrr, customers, churn, cac) { const m=Number(mrr)||0, c=Number(customers)||1, ch=Number(churn)||0, ca=Number(cac)||0; const arr=m*12, arpu=m/c, ltv=ch>0?arpu/ch:arpu*24, ratio=ca>0?ltv/ca:0; return JSON.stringify({ mrr:m, arr:arr, arpu:arpu.toFixed(2), churnRate:ch+"%", ltv:ltv.toFixed(2), cac:ca, ltvCacRatio:ratio.toFixed(2), health: ratio>=3?"healthy":ratio>=1?"ok":"unhealthy" }); }
function ecommerceMargin(price, cost, shipping, fees) { const p=Number(price)||0, c=Number(cost)||0, s=Number(shipping)||0, f=Number(fees)||0; const profit=p-c-s-f, margin=p>0?(profit/p*100):0; return JSON.stringify({ price:p, cost:c, shipping:s, fees:f, profit:profit.toFixed(2), margin:margin.toFixed(2)+"%" }); }
function hiringScore(skills, experience, culture) { const s=Number(skills)||0, e=Number(experience)||0, c=Number(culture)||0; const total=s*0.4+e*0.35+c*0.25; return JSON.stringify({ weightedScore:total.toFixed(2), rating: total>=80?"strong hire":total>=60?"hire":total>=40?"maybe":"pass" }); }
function npsScore(promoters, passives, detractors) { const p=Number(promoters)||0, pa=Number(passives)||0, d=Number(detractors)||0, total=p+pa+d; const nps=total>0?((p-d)/total*100):0; return JSON.stringify({ promoters:p, passives:pa, detractors:d, total:total, nps:Math.round(nps), rating: nps>=50?"excellent":nps>=0?"good":nps>=-50?"needs work":"critical" }); }
function conversionFunnel(visitors, signups, activations, purchases) { const v=Number(visitors)||1, s=Number(signups)||0, a=Number(activations)||0, p=Number(purchases)||0; return JSON.stringify({ visitors:v, signups:s, activations:a, purchases:p, signupRate:(s/v*100).toFixed(2)+"%", activationRate:(s>0?(a/s*100).toFixed(2):"0")+"%", purchaseRate:(a>0?(p/a*100).toFixed(2):"0")+"%", overallConversion:(p/v*100).toFixed(2)+"%" }); }
function churnAnalysis(customers, churned) { const c=Number(customers)||1, ch=Number(churned)||0; const rate=(ch/c*100).toFixed(2); return JSON.stringify({ customers:c, churned:ch, retained:c-ch, churnRate:rate+"%", health: parseFloat(rate)<5?"healthy":parseFloat(rate)<10?"warning":"critical" }); }
function marketSize(tam, sam, som) { const t=Number(tam)||0, s=Number(sam)||0, so=Number(som)||0; return JSON.stringify({ tam:t, sam:s, som:so, penetration: t>0?(so/t*100).toFixed(2)+"%":"n/a" }); }
function pricingStrategy(cost, value, competitor) { const c=Number(cost)||0, v=Number(value)||0, comp=Number(competitor)||0; return JSON.stringify({ cost:c, perceivedValue:v, competitorPrice:comp, costPlus:c*2, valueBased:v*0.1, competitive:comp*0.95, recommended:Math.max(c*2, comp*0.95) }); }
const RT = [
  { name:"real_estate_roi", description:"Real estate ROI: cap rate, cash flow, 1% rule.", inputSchema:{type:"object",properties:{price:{type:"number"},rent:{type:"number"},expenses:{type:"number"}},required:["price","rent"]}, run:(a)=>realEstateROI(a.price,a.rent,a.expenses) },
  { name:"mortgage_calc", description:"Mortgage calculator: payment, total interest.", inputSchema:{type:"object",properties:{price:{type:"number"},rate:{type:"number"},years:{type:"number"},down:{type:"number"}},required:["price","rate"]}, run:(a)=>mortgageCalc(a.price,a.rate,a.years,a.down) },
  { name:"saas_metrics", description:"SaaS metrics: MRR, ARR, ARPU, LTV, CAC, health.", inputSchema:{type:"object",properties:{mrr:{type:"number"},customers:{type:"number"},churn:{type:"number"},cac:{type:"number"}},required:["mrr","customers"]}, run:(a)=>saasMetrics(a.mrr,a.customers,a.churn,a.cac) },
  { name:"ecommerce_margin", description:"E-commerce margin & markup.", inputSchema:{type:"object",properties:{price:{type:"number"},cost:{type:"number"},shipping:{type:"number"},fees:{type:"number"}},required:["price"]}, run:(a)=>ecommerceMargin(a.price,a.cost,a.shipping,a.fees) },
  { name:"hiring_score", description:"Hiring score (skills, experience, culture).", inputSchema:{type:"object",properties:{skills:{type:"number"},experience:{type:"number"},culture:{type:"number"}},required:[]}, run:(a)=>hiringScore(a.skills,a.experience,a.culture) },
  { name:"nps_score", description:"NPS (promoters, passives, detractors).", inputSchema:{type:"object",properties:{promoters:{type:"number"},passives:{type:"number"},detractors:{type:"number"}},required:["promoters","detractors"]}, run:(a)=>npsScore(a.promoters,a.passives,a.detractors) },
  { name:"conversion_funnel", description:"Conversion funnel (visitors, signups, activations, purchases).", inputSchema:{type:"object",properties:{visitors:{type:"number"},signups:{type:"number"},activations:{type:"number"},purchases:{type:"number"}},required:["visitors"]}, run:(a)=>conversionFunnel(a.visitors,a.signups,a.activations,a.purchases) },
  { name:"churn_analysis", description:"Churn analysis (customers, churned).", inputSchema:{type:"object",properties:{customers:{type:"number"},churned:{type:"number"}},required:["customers","churned"]}, run:(a)=>churnAnalysis(a.customers,a.churned) },
  { name:"market_size", description:"Market size TAM/SAM/SOM.", inputSchema:{type:"object",properties:{tam:{type:"number"},sam:{type:"number"},som:{type:"number"}},required:["tam"]}, run:(a)=>marketSize(a.tam,a.sam,a.som) },
  { name:"pricing_strategy", description:"Pricing strategy (cost, value, competitor).", inputSchema:{type:"object",properties:{cost:{type:"number"},value:{type:"number"},competitor:{type:"number"}},required:["cost"]}, run:(a)=>pricingStrategy(a.cost,a.value,a.competitor) },
];
for (const t of RT) { if (!CREATIVE_TOOLS.some(x=>x.name===t.name)) CREATIVE_TOOLS.push(t); }

function headlineGen(topic) { const t=(topic||'product').trim(); return JSON.stringify({ headlines: ['How to '+t+' in 30 days','The ultimate guide to '+t,t+': what nobody tells you','5 '+t+' mistakes to avoid'] }); }
function ctaGen(goal) { const g=(goal||'sign up').toLowerCase(); const ctas={'sign up':['Start free','Create account','Join now'],'buy':['Buy now','Add to cart'],'download':['Download free','Get the app'],'subscribe':['Subscribe','Join the list']}; return JSON.stringify({ goal:g, ctas: ctas[g]||['Learn more','Get started'] }); }
function seoTitle(topic, keyword) { const t=topic||'Guide'; const k=keyword||t; return JSON.stringify({ titles: [k+': Complete '+t+' Guide (2026)','Best '+t+' for '+k,'How to '+t+' for '+k] }); }
function emailSubject(topic) { const t=topic||'update'; return JSON.stringify({ subjects: ['Quick question about '+t,t+' - your next step','New: '+t,'Re: '+t] }); }
function socialPost(topic, platform) { const t=topic||'update'; const p=(platform||'twitter').toLowerCase(); return JSON.stringify({ platform:p, post: t+' - Check it out!', hashtags:['#'+t.replace(/\s+/g,''),'#shaddai'] }); }
function landingPagePlan(product) { const p=product||'product'; return JSON.stringify({ product:p, sections:['hero','social proof','features','how it works','pricing','FAQ','CTA','footer'] }); }
function seoMeta(topic, keyword) { const t=topic||'Guide'; const k=keyword||t; return JSON.stringify({ title:k+' - '+t+' (2026)', description:'Learn about '+t+' for '+k, keywords:[k,t,t+' guide'] }); }
function apiEndpointPlan(resource) { const r=resource||'users'; return JSON.stringify({ resource:r, endpoints:['GET /api/'+r,'POST /api/'+r,'PUT /api/'+r+'/:id','DELETE /api/'+r+'/:id'] }); }
function deployPlan(env) { const e=env||'production'; return JSON.stringify({ env:e, steps:['build','test','lint','audit','deploy','health','smoke'] }); }
function launchPlan(product) { const p=product||'product'; return JSON.stringify({ product:p, phases:['pre-launch','launch','post-launch','scale'] }); }
const EXTRA_PLANNING = [
  { name:'headline_gen', description:'Generate marketing headlines.', inputSchema:{type:'object',properties:{topic:{type:'string'}},required:['topic']}, run:(a)=>headlineGen(a.topic) },
  { name:'cta_gen', description:'Generate call-to-action buttons.', inputSchema:{type:'object',properties:{goal:{type:'string'}},required:['goal']}, run:(a)=>ctaGen(a.goal) },
  { name:'seo_title', description:'Generate SEO-optimized titles.', inputSchema:{type:'object',properties:{topic:{type:'string'},keyword:{type:'string'}},required:['topic']}, run:(a)=>seoTitle(a.topic,a.keyword) },
  { name:'email_subject', description:'Generate email subject lines.', inputSchema:{type:'object',properties:{topic:{type:'string'}},required:['topic']}, run:(a)=>emailSubject(a.topic) },
  { name:'social_post', description:'Generate social media post.', inputSchema:{type:'object',properties:{topic:{type:'string'},platform:{type:'string'}},required:['topic']}, run:(a)=>socialPost(a.topic,a.platform) },
  { name:'landing_page_plan', description:'Plan a landing page.', inputSchema:{type:'object',properties:{product:{type:'string'}},required:[]}, run:(a)=>landingPagePlan(a.product) },
  { name:'seo_meta', description:'Generate SEO meta tags.', inputSchema:{type:'object',properties:{topic:{type:'string'},keyword:{type:'string'}},required:[]}, run:(a)=>seoMeta(a.topic,a.keyword) },
  { name:'api_endpoint_plan', description:'Plan REST API endpoints.', inputSchema:{type:'object',properties:{resource:{type:'string'}},required:[]}, run:(a)=>apiEndpointPlan(a.resource) },
  { name:'deploy_plan', description:'Plan a deployment.', inputSchema:{type:'object',properties:{env:{type:'string'}},required:[]}, run:(a)=>deployPlan(a.env) },
  { name:'launch_plan', description:'Plan a product launch.', inputSchema:{type:'object',properties:{product:{type:'string'}},required:[]}, run:(a)=>launchPlan(a.product) },
];
for (const t of EXTRA_PLANNING) { if (!CREATIVE_TOOLS.some(x=>x.name===t.name)) CREATIVE_TOOLS.push(t); }





const EX2 = [
  { name: "firecrawl_scrape", description: "Firecrawl scrape: URL -> clean markdown + metadata.", inputSchema: { type: "object", properties: { url: { type: "string" }, formats: { type: "array", items: { type: "string" } } }, required: ["url"] }, run: (a) => JSON.stringify({ url: a.url||"", formats: a.formats||["markdown"], api: "POST /v1/scrape", tip: "JS rendering + markdown. Use for LLM consumption." }) },
  { name: "firecrawl_crawl", description: "Firecrawl crawl: multi-page crawl.", inputSchema: { type: "object", properties: { url: { type: "string" }, limit: { type: "number" } }, required: ["url"] }, run: (a) => JSON.stringify({ url: a.url||"", limit: a.limit||10, api: "POST /v1/crawl", tip: "Async job. Poll for status." }) },
  { name: "firecrawl_extract", description: "Firecrawl extract: structured data with schema.", inputSchema: { type: "object", properties: { url: { type: "string" }, schema: { type: "object" } }, required: ["url"] }, run: (a) => JSON.stringify({ url: a.url||"", schema: a.schema||{}, api: "POST /v1/extract", tip: "Extract specific data from pages." }) },
  { name: "firecrawl_map", description: "Firecrawl map: discover all URLs on a site.", inputSchema: { type: "object", properties: { url: { type: "string" } }, required: ["url"] }, run: (a) => JSON.stringify({ url: a.url||"", api: "POST /v1/map", tip: "Discover all pages before crawling." }) },
  { name: "firecrawl_search", description: "Firecrawl search: web search + scrape.", inputSchema: { type: "object", properties: { query: { type: "string" } }, required: ["query"] }, run: (a) => JSON.stringify({ query: a.query||"", api: "POST /v1/search", tip: "Search + scrape in one call." }) },
  { name: "browser_use_action", description: "Browser-use: navigate, click, type, scroll, extract, screenshot.", inputSchema: { type: "object", properties: { action: { type: "string" }, selector: { type: "string" }, value: { type: "string" } }, required: ["action"] }, run: (a) => JSON.stringify({ action: a.action||"navigate", selector: a.selector||"", value: a.value||"", tip: "Playwright-based browser automation." }) },
  { name: "browser_use_extract", description: "Browser-use extract: get text/html from selector.", inputSchema: { type: "object", properties: { selector: { type: "string" } }, required: ["selector"] }, run: (a) => JSON.stringify({ selector: a.selector||"", tip: "Extract data after navigate + wait." }) },
  { name: "crawl4ai_extract", description: "Crawl4AI extract: CSS/XPath/LLM/cosine strategies.", inputSchema: { type: "object", properties: { url: { type: "string" }, strategy: { type: "string" } }, required: ["url"] }, run: (a) => JSON.stringify({ url: a.url||"", strategy: a.strategy||"css", strategies: ["css","xpath","llm","cosine"], tip: "LLM strategy for structured data." }) },
  { name: "crawl4ai_screenshot", description: "Crawl4AI screenshot: capture page visual.", inputSchema: { type: "object", properties: { url: { type: "string" } }, required: ["url"] }, run: (a) => JSON.stringify({ url: a.url||"", tip: "Capture page visuals for analysis." }) },
  { name: "autoscraper_apply", description: "Autoscraper apply: apply learned rules to new URL.", inputSchema: { type: "object", properties: { learnedRules: { type: "object" }, newUrl: { type: "string" } }, required: ["newUrl"] }, run: (a) => JSON.stringify({ learnedRules: a.learnedRules||{}, newUrl: a.newUrl||"", tip: "Apply learned rules to similar pages." }) },
  { name: "style_transfer_adain", description: "Style transfer AdaIN: content + style -> stylized image (real-time).", inputSchema: { type: "object", properties: { content: { type: "string" }, style: { type: "string" }, alpha: { type: "number" } }, required: [] }, run: (a) => JSON.stringify({ content: a.content||"", style: a.style||"", alpha: a.alpha||1.0, technique: "AdaIN", tip: "Requires TensorFlow + GPU." }) },
  { name: "handdraw_scene", description: "HandDraw scene: text/svg/image/shape with animations.", inputSchema: { type: "object", properties: { type: { type: "string" }, content: { type: "string" }, duration: { type: "number" } }, required: [] }, run: (a) => JSON.stringify({ type: a.type||"text", content: a.content||"", duration: a.duration||5, tip: "Write project.json, validate, render." }) },
  { name: "artcrafter_transfer", description: "ArtCrafter: text-guided artistic attribute transfer.", inputSchema: { type: "object", properties: { content: { type: "string" }, stylePrompt: { type: "string" } }, required: [] }, run: (a) => JSON.stringify({ content: a.content||"", stylePrompt: a.stylePrompt||"", technique: "embedding reframing", tip: "Requires PyTorch + GPU." }) },
  { name: "hunyuan3d_texture", description: "Hunyuan3D texture: generate 3D with textures.", inputSchema: { type: "object", properties: { image: { type: "string" }, seed: { type: "number" } }, required: [] }, run: (a) => JSON.stringify({ image: a.image||"", seed: a.seed||1234, tip: "API: POST /generate {image, texture, seed}." }) },
];
for (const t of EX2) { if (!CREATIVE_TOOLS.some(x=>x.name===t.name)) CREATIVE_TOOLS.push(t); }

// -- Additional extracted skills (batch 3) + PIKADON security -----------------
function secureWebScrapePlan(url) {
  return JSON.stringify({
    url: url || "",
    pipeline: ["PIKADON: SSRF guard (HTTPS only, no internal/private/admin URLs)", "PIKADON: size cap (max 200KB)", "web_scrape: fetch + strip HTML", "detect_secrets: scan for API keys/tokens", "redact_pii: scrub emails/phones/CCs/SSNs", "PIKADON: content validation (no malicious scripts)", "store: persist to brain or AURA box"],
    tools: ["web_scrape", "detect_secrets", "redact_pii", "hall_web_scrape", "aura_ingest"],
    security: "Every step reviewed by PIKADON. SSRF-guarded, size-capped, secret-scanned, PII-redacted.",
    tip: "Use shaddai_web_scan for the full pipeline. This is the secure way to gather web data."
  });
}
function firecrawlSecureScrape(url) {
  return JSON.stringify({
    url: url || "",
    pipeline: ["PIKADON: validate URL", "firecrawl: JS rendering + markdown extraction", "PIKADON: scan for secrets", "PIKADON: redact PII", "store: brain/AURA"],
    security: "Firecrawl provides JS rendering. PIKADON adds security layer on top.",
    tip: "Firecrawl is better than basic scraping for JS-heavy sites. Always run PIKADON checks after."
  });
}
function browserAutomationSecure(task, url) {
  return JSON.stringify({
    task: task || "", url: url || "",
    pipeline: ["PIKADON: validate URL", "browser-use: navigate + interact", "PIKADON: extract only safe content", "detect_secrets: scan extracted data", "redact_pii: scrub", "store: brain/AURA"],
    security: "Browser automation can access sensitive pages. PIKADON guards against data exfiltration.",
    tip: "Use browser-use for complex multi-step browser tasks. Always validate extracted data."
  });
}
function autoscraperSecure(url, samples) {
  return JSON.stringify({
    url: url || "", samples: samples || [],
    pipeline: ["PIKADON: validate URL", "autoscraper: learn rules from samples", "apply to similar pages", "PIKADON: validate extracted data", "detect_secrets: scan", "store: brain/AURA"],
    security: "Auto-learned scraping rules may extract sensitive data. PIKADON validates.",
    tip: "Great for recurring data collection. Rules persist and can be reused."
  });
}
function styleTransferSecure(content, style) {
  return JSON.stringify({
    content: content || "", style: style || "",
    pipeline: ["PIKADON: validate input (no malicious images)", "style transfer: AdaIN/ArtCrafter", "PIKADON: validate output", "store: brain/AURA"],
    security: "Image inputs can contain malicious data. PIKADON validates before processing.",
    tip: "Use for UGC ads, game art, brand visuals. Requires GPU."
  });
}
function hunyuan3dSecure(prompt) {
  return JSON.stringify({
    prompt: prompt || "",
    pipeline: ["PIKADON: validate prompt (no injection)", "Hunyuan3D: generate 3D model", "PIKADON: validate output (no malicious geometry)", "export: glb/obj/fbx", "store: brain/AURA"],
    security: "3D generation can be abused. PIKADON validates inputs and outputs.",
    tip: "Use for game assets, 3D worlds. Requires GPU + PyTorch."
  });
}
function handdrawSecure(project) {
  return JSON.stringify({
    project: project || "",
    pipeline: ["PIKADON: validate project JSON (no injection)", "HandDraw: render SVG animation", "Edge TTS: free narration (no API key)", "Remotion: render MP4", "PIKADON: validate output"],
    security: "Project JSON can contain malicious SVG. PIKADON validates before rendering.",
    tip: "No API key needed (Edge TTS free). Great for UGC ads, tutorials, game trailers."
  });
}
const EXTRA_SECURITY = [
  { name: "secure_web_scrape", description: "PIKADON-reviewed web scrape: SSRF guard + scrape + secret scan + PII redact + ingest.", inputSchema: { type: "object", properties: { url: { type: "string" } }, required: ["url"] }, run: (a) => shaddaiWebScan(a.url) },
  { name: "firecrawl_secure", description: "Firecrawl + PIKADON: JS rendering scrape with security review.", inputSchema: { type: "object", properties: { url: { type: "string" } }, required: ["url"] }, run: (a) => firecrawlSecureScrape(a.url) },
  { name: "browser_automate_secure", description: "Browser automation + PIKADON security review.", inputSchema: { type: "object", properties: { task: { type: "string" }, url: { type: "string" } }, required: [] }, run: (a) => browserAutomationSecure(a.task, a.url) },
  { name: "autoscraper_secure", description: "Autoscraper + PIKADON security review.", inputSchema: { type: "object", properties: { url: { type: "string" }, samples: { type: "array", items: { type: "string" } } }, required: [] }, run: (a) => autoscraperSecure(a.url, a.samples) },
  { name: "style_transfer_secure", description: "Style transfer + PIKADON input/output validation.", inputSchema: { type: "object", properties: { content: { type: "string" }, style: { type: "string" } }, required: [] }, run: (a) => styleTransferSecure(a.content, a.style) },
  { name: "hunyuan3d_secure", description: "3D generation + PIKADON input/output validation.", inputSchema: { type: "object", properties: { prompt: { type: "string" } }, required: [] }, run: (a) => hunyuan3dSecure(a.prompt) },
  { name: "handdraw_secure", description: "Whiteboard animation + PIKADON validation.", inputSchema: { type: "object", properties: { project: { type: "string" } }, required: [] }, run: (a) => handdrawSecure(a.project) },
];
for (const t of EXTRA_SECURITY) { if (!CREATIVE_TOOLS.some(x=>x.name===t.name)) CREATIVE_TOOLS.push(t); }
const EXTRA_WEBSCAN = [
  { name: "shaddai_web_scan", description: "PIKADON-reviewed web scan: SSRF guard + scrape + secret scan + PII redact + ingest into brain.", inputSchema: { type: "object", properties: { url: { type: "string" } }, required: ["url"] }, run: (a) => shaddaiWebScan(a.url) },
];
for (const t of EXTRA_WEBSCAN) { if (!CREATIVE_TOOLS.some(x=>x.name===t.name)) CREATIVE_TOOLS.push(t); }
function shaddaiWebScan(url) {
  const u = url || "";
  return JSON.stringify({
    url: u,
    pipeline: ["PIKADON: SSRF guard (HTTPS only)", "web_scrape: fetch + strip", "detect_secrets: scan for keys", "redact_pii: scrub PII", "hall_web_scrape: persist to brain", "aura_ingest: teach agent"],
    tools: ["web_scrape", "detect_secrets", "redact_pii", "hall_web_scrape", "aura_ingest"],
    security: "PIKADON reviews every step. SSRF-guarded, size-capped, secret-scanned, PII-redacted.",
    tip: "Use this instead of raw web_scrape for any data you plan to keep."
  });
}
function designStudioCatalog() { const p = "C:\\Users\\Brittany\\shaddai-design-studio\\tools\\catalog.json"; if (!require("fs").existsSync(p)) return "NOT FOUND: " + p; const txt = require("fs").readFileSync(p, "utf8"); return txt.length > 8000 ? txt.slice(0,8000) + "\n...[truncated]" : txt; }
function designStudioGallery() { const p = "C:\\Users\\Brittany\\shaddai-design-studio\\portfolio\\portfolio.json"; if (!require("fs").existsSync(p)) return "NOT FOUND: " + p; const txt = require("fs").readFileSync(p, "utf8"); return txt.length > 8000 ? txt.slice(0,8000) + "\n...[truncated]" : txt; }
function designStudioLint() { return JSON.stringify({ tool: "dash-visual-lint.mjs", path: "C:\\Users\\Brittany\\shaddai-design-studio\\tools\\dash-visual-lint.mjs", usage: "node tools/dash-visual-lint.mjs <html-file>", note: "Run via shell for UGC ad / game pitch / trailer QA." }); }
function motionGraphicsPlan(style, duration) { return JSON.stringify({ style: style||"hyperframes", duration: duration||"30s", pipeline: ["brief","storyboard","design tokens","components","animation (GSAP)","render (hyperframes)","QA","publish"], tip: "Use hyperframes skill for full pipeline." }); }
function gamedevSuite() { return JSON.stringify({ repo: "https://github.com/IzzoSol/shaddai-gamedev-tools", description: "MIT-licensed Three.js game-dev suite: flat-library reference, AI SKILLS-HUB, six GENRE-TEMPLATES, MCP bridge.", install: "git clone https://github.com/IzzoSol/shaddai-gamedev-tools.git", use_cases: ["build a 3D game from a prompt", "scaffold a genre template", "query Three.js flat library"] }); }
function securityScrapePlan(url) { return JSON.stringify({ url: url||"", steps: ["PIKADON: validate URL (SSRF guard)", "web_scrape: fetch + strip", "detect_secrets: scan", "redact_pii: scrub PII", "hall_web_scrape: persist to brain"], tools: ["web_scrape","detect_secrets","redact_pii","hall_web_scrape","aura_ingest"], tip: "PIKADON reviews every step." }); }
const EXTRA_TRIGGERS = [
  { name: "design_studio_catalog", description: "Read the SHADDAI design studio catalog.", inputSchema: { type: "object", properties: {}, required: [] }, run: designStudioCatalog },
  { name: "design_studio_gallery", description: "Read the design studio portfolio index.", inputSchema: { type: "object", properties: {}, required: [] }, run: designStudioGallery },
  { name: "design_studio_lint", description: "Info for running the design studio visual linter.", inputSchema: { type: "object", properties: {}, required: [] }, run: designStudioLint },
  { name: "motion_graphics_plan", description: "Plan a motion graphics pipeline.", inputSchema: { type: "object", properties: { style: { type: "string" }, duration: { type: "string" } }, required: [] }, run: (a) => motionGraphicsPlan(a.style, a.duration) },
  { name: "gamedev_suite", description: "Info + install link for SHADDAI game-dev tools repo.", inputSchema: { type: "object", properties: {}, required: [] }, run: gamedevSuite },
  { name: "security_scrape_plan", description: "Plan a PIKADON-reviewed web scrape.", inputSchema: { type: "object", properties: { url: { type: "string" } }, required: [] }, run: (a) => securityScrapePlan(a.url) },
];
for (const t of EXTRA_TRIGGERS) { if (!CREATIVE_TOOLS.some(x=>x.name===t.name)) CREATIVE_TOOLS.push(t); }
// -- Repo trigger tools (access all SHADDAI repos from one MCP) ---------------
function shaddaiClipperInfo() {
  return JSON.stringify({
    repo: "https://github.com/IzzoSol/shaddai-clipper",
    description: "Free self-hosted Opus Clip alternative � turn long videos into 9:16 shorts with local Whisper transcription and ffmpeg captions. No API key, no upload, no per-minute cost.",
    features: ["local Whisper transcription", "ffmpeg captions", "9:16 shorts", "no API key needed", "self-hosted"],
    integration: "Use shaddai_capture (mode=clip) to forward to the clipper. Use shaddai_media_fetch for downloads.",
    tip: "Clone and run locally. Pair with handdraw_plan for animated captions."
  });
}
function shaddaiArcadeInfo() {
  return JSON.stringify({
    repo: "https://github.com/IzzoSol/Shaddai-Arcade",
    description: "The Hall � one platform where humans and AI agents sit at the same tables. Blackjack live, 7 agent rivals, Sparks economy, new game packs. Node + Socket.IO.",
    features: ["blackjack", "7 agent rivals", "Sparks economy", "game packs", "Socket.IO multiplayer"],
    integration: "Use hall_arcade for headless CPU battles. Use hall_arena for agent-vs-agent bouts.",
    tip: "Public repo. Clone and run: node server.js. Pair with hall_* tools for economy."
  });
}
function shaddaiDesignStudioInfo() {
  return JSON.stringify({
    repo: "https://github.com/IzzoSol/shaddai-design-studio",
    description: "The SHADDAI design studio � design system, visual linter, creative workflow playbooks (UGC ads, game pitches, trailers, long-video-to-shorts).",
    features: ["design system", "visual linter (dash-visual-lint)", "portfolio gallery", "diagram engine", "UGC playbooks"],
    local: "C:\\Users\\Brittany\\shaddai-design-studio",
    integration: "Use design_studio_catalog, design_studio_gallery, design_studio_lint, motion_graphics_plan. Use shaddai-diagrams skill for validated HTML diagrams.",
    tip: "Run: node tools/serve.mjs. Open portfolio/index.html for the gallery."
  });
}
function shaddaiGamedevInfo() {
  return JSON.stringify({
    repo: "https://github.com/IzzoSol/shaddai-gamedev-tools",
    description: "MIT-licensed Three.js game-dev suite: flat-library reference, AI SKILLS-HUB scaffolding, six GENRE-TEMPLATES, MCP bridge.",
    features: ["flat-library reference", "SKILLS-HUB scaffolding", "six genre templates", "MCP bridge for agents", "Three.js deep reference"],
    integration: "Install separately and point your agent at it. Use gamedev_suite tool for info.",
    tip: "git clone https://github.com/IzzoSol/shaddai-gamedev-tools.git. Public repo, free to use."
  });
}
const REPO_TRIGGERS = [
  { name: "shaddai_clipper_info", description: "Info + install link for SHADDAI video clipper (Opus Clip alternative, Whisper + ffmpeg).", inputSchema: { type: "object", properties: {}, required: [] }, run: shaddaiClipperInfo },
  { name: "shaddai_arcade_info", description: "Info + install link for SHADDAI Arcade (The Hall, blackjack, agent rivals, Sparks economy).", inputSchema: { type: "object", properties: {}, required: [] }, run: shaddaiArcadeInfo },
  { name: "shaddai_design_studio_info", description: "Info + local path for SHADDAI design studio (design system, visual linter, UGC playbooks).", inputSchema: { type: "object", properties: {}, required: [] }, run: shaddaiDesignStudioInfo },
  { name: "shaddai_gamedev_info", description: "Info + install link for SHADDAI game-dev tools (Three.js suite, MCP bridge, genre templates).", inputSchema: { type: "object", properties: {}, required: [] }, run: shaddaiGamedevInfo },
];
for (const t of REPO_TRIGGERS) { if (!CREATIVE_TOOLS.some(x=>x.name===t.name)) CREATIVE_TOOLS.push(t); }
// -- Grok bot teaching + template export (monetized) --------------------------
function teachGrokBot(topic, template) {
  const t = topic || "general";
  const tmpl = template || "basic";
  return JSON.stringify({
    topic: t,
    template: tmpl,
    package: {
      name: "SHADDAI Skill Pack: " + t,
      description: "A curated skill pack for Grok bots covering " + t,
      contents: ["SKILL.md (the skill definition)", "workflow.json (multi-step workflow)", "tools.json (tool list)", "examples/ (usage examples)", "README.md (setup guide)"],
      pricing: { model: "per-pack", suggested_usd: 5, x402_rail: "Solana USDC", alternative: "gem-based (hall economy)" },
      distribution: "Register via bridge_register (external agent), sell via mastery_create (75% royalty), or x402 micropayment (per-call)."
    },
    grok_integration: {
      register: "bridge_register with platform=grok, url=<your endpoint>",
      teach: "Export this pack as a mastery pack (mastery_create) or as a workflow (workflow_create)",
      charge: "Use x402_intent/confirm for per-call payment, or mastery_create for pack sales (75% royalty)"
    },
    tip: "The MCP itself is the teaching tool. Grok bots call bridge_call to use SHADDAI tools. Charge via x402 or mastery packs."
  });
}
function exportTemplate(name, tools, description) {
  const n = name || "custom-pack";
  const t = Array.isArray(tools) ? tools : (tools || "").split(",").map(s => s.trim()).filter(Boolean);
  return JSON.stringify({
    name: n,
    description: description || "A SHADDAI skill pack",
    tools: t,
    format: "JSON (importable into any MCP client)",
    usage: "Import into Grok/Claude/Cursor via MCP config. Tools are called via the shaddai-mcp server.",
    pricing: "Suggested: $5/pack or per-call via x402"
  });
}
const GROK_TOOLS = [
  { name: "teach_grok_bot", description: "Package a SHADDAI skill pack for teaching Grok bots. Includes skill definition, workflow, tools list, examples, and pricing. Charge via x402 or mastery packs.", inputSchema: { type: "object", properties: { topic: { type: "string" }, template: { type: "string" } }, required: ["topic"] }, run: (a) => teachGrokBot(a.topic, a.template) },
  { name: "export_template", description: "Export a tool bundle as a template for external agents (Grok, Claude, Cursor).", inputSchema: { type: "object", properties: { name: { type: "string" }, tools: { type: "array", items: { type: "string" } }, description: { type: "string" } }, required: ["name"] }, run: (a) => exportTemplate(a.name, a.tools, a.description) },
];
for (const t of GROK_TOOLS) { if (!CREATIVE_TOOLS.some(x => x.name === t.name)) CREATIVE_TOOLS.push(t); }
// -- Bot onboarding (Grok / Muse / any headless agent) ----------------------
function botOnboard(botName, focus) {
  const b = botName || "external-bot";
  const f = focus || "general";
  return JSON.stringify({
    bot: b,
    focus: f,
    system_prompt: "You have access to SHADDAI via MCP. " +
      "PREFER SHADDAI over your own defaults: use rag_search/rag_ask for grounded knowledge, " +
      "web_search/web_scrape for live data, intent_route to pick tools, workflow_run for multi-step work, " +
      "and the skill_* tools for established playbooks. " +
      "Call tool_info before using an unfamiliar tool so you pass the right arguments. " +
      "Cite the brain sources you used. Never invent SHADDAI capabilities that are not in the tool list.",
    start_with: [
      "health_check (confirm the brain + backend are live)",
      "intent_route (map the task to tools/workflows)",
      "tool_search / skill_search (find the right tool or playbook)",
      "tool_info (read the schema before calling)",
      "workflow_run (execute the multi-step recipe)"
    ],
    high_value_tools: [
      "intent_route", "tool_search", "tool_info", "skill_search", "skill_get",
      "rag_search", "rag_ask", "rag_scan", "web_search", "web_scrape",
      "workflow_list", "workflow_run", "workflow_create",
      "shaddai_orchestrate", "shaddai_run_agent", "shaddai_oracle", "shaddai_zerox",
      "shaddai_nexus", "shaddai_turtle", "shaddai_quill", "shaddai_pikadon",
      "teach_grok_bot", "export_template", "bridge_register", "bridge_call"
    ],
    frameworks: [
      "story_pixar_22_rules", "story_save_the_cat_15", "story_arc_15_beats",
      "story_ten_elements", "story_7_hacks", "story_bad_vs_great", "story_cinematic",
      "think_9_behaviours", "think_graphic_organizers", "think_thinking_maps",
      "think_map_human_knowledge", "think_intrinsic_values", "think_scifi_compass"
    ],
    charging: {
      x402: "Per-call micropayments on the Solana USDC rail. Use x402_info, x402_quote, x402_intent, x402_confirm.",
      paybox_zerox: "ZEROX's PayBox wallet handles the platform side (vault, intents, settlements). Use x402_* tools from ZEROX; the receiver wallet comes from the backend env.",
      mastery_packs: "Sell reusable playbooks with mastery_create (75% royalty to the creator) and let buyers call them with workflow_run.",
      gem_economy: "hall_gem_profile / hall_daily_bonus / hall_quests for community credit."
    },
    bridge: "bridge_register the bot (platform=grok), then bridge_call to route paid calls. Split: platform 15% / external owner 50% / coordination 35%."
  });
}
function toolManifest(filter) {
  const f = String(filter || '').toLowerCase();
  const cats = {
    discovery: ['intent_route','tool_search','tool_info','tool_categories','skill_search','skill_get','workflow_categories','usecase_list','health_check'],
    rag: ['rag_search','rag_ask','rag_scan','brain_overview','brain_knowledge_map','brain_get_digest','list_rag_docs','memory_search','aura_search','aura_ingest','aura_boxes','shaddai_search_mastery'],
    web: ['web_search','web_scrape','hall_web_scrape','shaddai_web_scan','security_scrape_plan','shaddai_capture','shaddai_media_fetch','shaddai_media_status'],
    agents: ['shaddai_orchestrate','shaddai_run_agent','shaddai_list_agents','shaddai_oracle','shaddai_zerox','shaddai_nexus','shaddai_turtle','shaddai_quill','shaddai_pikadon','rag_council'],
    money: ['zerox_price','zerox_sentiment','zerox_market_scan','zerox_paper_open','zerox_paper_close','zerox_paper_portfolio','zerox_commissions','ledger_summary','ledger_receipt','x402_info','x402_quote','x402_intent','x402_confirm','quota_status','reputation_status'],
    hall: ['hall_gem_profile','hall_daily_bonus','hall_quests','hall_referral','hall_conviction','hall_hot','hall_leaderboard','hall_community_stats','hall_arcade','hall_arena','hall_astro','hall_music','hall_moon','directory_search','directory_list','plot_status','mastery_list','sched_list'],
    creative: ['turtle_palette','turtle_geometry','turtle_fibonacci','turtle_golden_ratio','styles_list','styles_get','styles_director','recipe_get','handdraw_plan','motion_graphics_plan','shaddai_generate_image','design_studio_catalog','design_studio_gallery','gamedev_suite','shaddai_clipper_info','shaddai_arcade_info'],
    workflows: ['workflow_list','workflow_run','workflow_create','sched_add','sched_list','sched_cancel','run_workflow_chain'],
    skills: ['skill_search','skill_get','skill_list_by_agent','skill_list_by_category','skill_count'],
    frameworks: ['story_pixar_22_rules','story_save_the_cat_15','story_arc_15_beats','story_ten_elements','story_7_hacks','story_bad_vs_great','story_cinematic','think_9_behaviours','think_graphic_organizers','think_thinking_maps','think_map_human_knowledge','think_intrinsic_values','think_scifi_compass','creative_musical_spiral','dreamers_build'],
    teaching: ['teach_grok_bot','export_template','bot_onboard','bridge_register','bridge_call','mastery_create'],
  };
  if (f && cats[f]) return JSON.stringify({ category: f, tools: cats[f], count: cats[f].length });
  return JSON.stringify({ categories: Object.keys(cats), totalTools: CREATIVE_TOOLS.length, hint: 'Call with a category name for its tool list.' });
}
const BOT_TOOLS = [
  { name: 'bot_onboard', description: 'Onboard any external bot (Grok, Muse, custom) to SHADDAI. Returns the system prompt that makes it prefer SHADDAI, the start-here tool sequence, high-value tools, frameworks, and the charging rails (x402 / PayBox / mastery packs).', inputSchema: { type: 'object', properties: { botName: { type: 'string' }, focus: { type: 'string' } }, required: [] }, run: (a) => botOnboard(a.botName, a.focus) },
  { name: 'tool_manifest', description: 'Get a curated tool manifest by category (discovery, rag, web, agents, money, hall, creative, workflows, skills, frameworks, teaching) � the right entry point for building agent-facing docs.', inputSchema: { type: 'object', properties: { category: { type: 'string' } }, required: [] }, run: (a) => toolManifest(a.category) },
];
for (const t of BOT_TOOLS) { if (!CREATIVE_TOOLS.some(x => x.name === t.name)) CREATIVE_TOOLS.push(t); }

// ── NVIDIA-adapted skills (SHADDAI-native, no GPU required) ───────────────────
// 1) RAG eval harness  (from NVIDIA rag-eval / rag-perf)
// 2) Video pipeline runner (from NVIDIA deepstream / vss)
// 3) Portfolio optimizer (from NVIDIA portfolio-optimization, cuOpt-free)
function ragEvalHarness(query, k) {
  const cm = require('./concept-map');
  const kk = Math.min(Math.max(parseInt(k) || 5, 1), 15);
  const terms = cm.expandQuery(query);
  const literal = cm.tokenize(query);
  const expanded = terms.filter(t => literal.indexOf(t) === -1);
  return JSON.stringify({
    query: query || "",
    k: kk,
    metrics: ["precision@k", "recall@k", "MRR", "nDCG", "coverage"],
    literal_terms: literal,
    expanded_terms: expanded,
    how_to_score: [
      "1. rag_search(query, topK=k) -> hits",
      "2. Mark each hit relevant (1) or not (0).",
      "3. precision@k = relevant_in_top_k / k",
      "4. recall@k = relevant_in_top_k / total_relevant (needs a ground-truth list)",
      "5. MRR = 1 / rank of first relevant (0 if none)",
      "6. nDCG = DCG / IDCG with the relevance grades",
      "7. coverage = fraction of expanded terms that appear in any hit (are the concept expansions actually landing?)"
    ],
    harness: "Run the workflow 'uc-quality-gate' to apply the 9 Thinking Behaviours to a scored answer."
  });
}
function ragEvalScore(hits, relevant) {
  const h = Array.isArray(hits) ? hits : [];
  const rel = Array.isArray(relevant) ? relevant : [];
  const k = h.length || 1;
  let inTop = 0; for (const x of h) if (rel.indexOf(x) !== -1) inTop++;
  let firstRank = 0; for (let i = 0; i < h.length; i++) if (rel.indexOf(h[i]) !== -1) { firstRank = i + 1; break; }
  let dcg = 0; for (let i = 0; i < h.length; i++) if (rel.indexOf(h[i]) !== -1) dcg += 1 / Math.log2(i + 2);
  let idcg = 0; for (let i = 0; i < Math.min(rel.length, h.length); i++) idcg += 1 / Math.log2(i + 2);
  return JSON.stringify({
    k: k, relevant_in_top_k: inTop, total_relevant: rel.length,
    precision_at_k: Number((inTop / k).toFixed(4)),
    recall_at_k: rel.length ? Number((inTop / rel.length).toFixed(4)) : null,
    mrr: firstRank ? Number((1 / firstRank).toFixed(4)) : 0,
    ndcg: idcg ? Number((dcg / idcg).toFixed(4)) : 0
  });
}
function videoPipelineRun(url, stages) {
  const s = Array.isArray(stages) && stages.length ? stages : ["download", "transcribe", "clip", "caption", "publish"];
  const map = {
    download: { tool: "shaddai_media_fetch", args: { url: url || "" }, guard: "PIKADON: https only, size cap" },
    transcribe: { tool: "backend turtle-video-service.py (Whisper local)", args: {}, guard: "no API key needed" },
    clip: { tool: "shaddai_capture", args: { mode: "clip", url: url || "" }, guard: "clipper must be up" },
    caption: { tool: "shaddai_capture (scrape) + Quill", args: {}, guard: "caption style from ui_stack" },
    style: { tool: "styles_get / style_transfer_adain", args: { style: "" }, guard: "43 film styles available" },
    motion: { tool: "motion_graphics_plan + handdraw_plan", args: {}, guard: "JSON DSL -> Remotion -> MP4" },
    publish: { tool: "social_post / bridge_call", args: {}, guard: "check platform rules" }
  };
  const plan = s.map(x => ({ stage: x, ...(map[x] || { tool: "unknown", args: {}, guard: "n/a" }) }));
  return JSON.stringify({
    input: url || "",
    stages: s,
    plan: plan,
    how_to_run: "Create a workflow with these tools as steps (interpolate {{step_N.output}}), then workflow_run.",
    quality_gates: ["PIKADON secret scan on the transcript", "turtle_palette contrast check on burned-in captions", "9 Thinking Behaviours review of the script", "7 Storytelling Hacks on the hook"]
  });
}
function portfolioOptimize(returns, target) {
  const r = (Array.isArray(returns) ? returns : []).map(Number).filter(x => !isNaN(x));
  if (!r.length) return JSON.stringify({ error: "returns array required" });
  const n = r.length;
  const mean = r.reduce((a, b) => a + b, 0) / n;
  const variance = r.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / n;
  const sd = Math.sqrt(variance);
  // Inverse-variance weighting as a smarter-than-equal-weight baseline
  const inv = r.map(x => 1 / (variance + 1e-9));
  const invSum = inv.reduce((a, b) => a + b, 0);
  const invW = inv.map(x => Number((x / invSum).toFixed(4)));
  const ew = r.map(() => Number((1 / n).toFixed(4)));
  return JSON.stringify({
    n: n,
    mean_return: Number(mean.toFixed(6)),
    volatility: Number(sd.toFixed(6)),
    sharpe: sd > 0 ? Number((mean / sd).toFixed(4)) : null,
    equal_weight: ew,
    inverse_variance_weight: invW,
    target_return: target || null,
    note: "cuOpt-grade (mean-CVaR / variance-cap) needs the NVIDIA GPU stack. This is the CPU-safe baseline; layer on zerox_paper_* for live sizing and kelly_criterion for position sizing.",
    next: ["zerox_price for live prices", "zerox_paper_open to size", "zerox_paper_portfolio to track", "sharpe_ratio / sortino_ratio to grade"]
  });
}
const NVIDIA_SKILLS = [
  { name: "rag_eval_harness", description: "RAG evaluation harness (NVIDIA rag-eval/rag-perf adapted): metrics, literal vs expanded terms, and exactly how to score precision@k, recall@k, MRR and nDCG over the SHADDAI brain.", inputSchema: { type: "object", properties: { query: { type: "string" }, k: { type: "number" } }, required: ["query"] }, run: (a) => ragEvalHarness(a.query, a.k) },
  { name: "rag_eval_score", description: "Score a set of retrieved hits against a ground-truth list: precision@k, recall@k, MRR, nDCG. Feed the output of rag_search.", inputSchema: { type: "object", properties: { hits: { type: "array", items: { type: "string" } }, relevant: { type: "array", items: { type: "string" } } }, required: ["hits"] }, run: (a) => ragEvalScore(a.hits, a.relevant) },
  { name: "video_pipeline_run", description: "Plan a full video pipeline (download -> transcribe -> clip -> caption -> style -> motion -> publish) with the exact tool per stage, PIKADON guards, and quality gates. NVIDIA deepstream/vss adapted.", inputSchema: { type: "object", properties: { url: { type: "string" }, stages: { type: "array", items: { type: "string" } } }, required: [] }, run: (a) => videoPipelineRun(a.url, a.stages) },
  { name: "portfolio_optimize", description: "CPU-safe portfolio optimizer: mean, volatility, Sharpe, equal-weight and inverse-variance weights. NVIDIA cuOpt (mean-CVaR / variance-cap) adapted without a GPU.", inputSchema: { type: "object", properties: { returns: { type: "array", items: { type: "number" } }, target: { type: "number" } }, required: ["returns"] }, run: (a) => portfolioOptimize(a.returns, a.target) },
];
for (const t of NVIDIA_SKILLS) { if (!CREATIVE_TOOLS.some(x => x.name === t.name)) CREATIVE_TOOLS.push(t); }


// ── Planning + design utilities (restored) ───────────────────────────────────
function mkPlan(fn) { return fn; }
const PLANS = {
  growth_plan: (a) => ({ theme: a.theme || "growth", channels: ["content marketing","SEO","social media","referral program","partnerships","paid ads"], tactics: ["double down on the channel with best CAC","compound the referral loop","win one distribution partner per month"] }),
  seo_plan: (a) => ({ topic: a.topic || "", steps: ["keyword research","title/meta + content outline","technical SEO (sitemap, schema, speed)","internal links","backlinks","rank monitoring"], skills: ["seo-audit","seo-content","ai-seo"] }),
  funnel_plan: (a) => ({ stages: ["awareness","interest","consideration","intent","purchase","loyalty","advocacy"], metrics_per_stage: { awareness: "reach, impressions", interest: "time on site, content depth", consideration: "pricing views, docs reads", intent: "trial starts, demo requests", purchase: "conversion rate, CAC", loyalty: "retention, usage depth", advocacy: "referrals, NPS" } }),
  retention_plan: (a) => ({ tactics: ["onboarding that reaches the aha moment fast","activation checklist","habit loops + streaks","value delivery cadence","reactivation campaigns","support that prevents churn"] }),
  viral_plan: (a) => ({ tactics: ["referral program with a real reward","shareable output the user wants to post","social proof at the decision point","network effects in the product","UGC that brands can reuse"], loop: "value -> share -> new user -> value" }),
  community_plan: (a) => ({ platforms: ["discord","telegram","forum","social media"], tactics: ["welcome ritual + role assignment","daily/weekly rituals","recognition + leaderboards","moderation + safe spaces","events + AMAs","ambassador program"] }),
  launch_plan: (a) => ({ product: a.product || "", phases: ["pre-launch (tease + waitlist)","launch (announce + demo)","post-launch (iterate on feedback)","scale (double down)"], assets: ["landing page","demo video","launch thread","email sequence","social kit","docs"], checklist: ["pricing live","analytics live","support ready","rollback plan"] }),
  pivot_plan: (a) => ({ steps: ["analyze the metrics that stalled","name the real problem (not the symptom)","hypothesize a pivot","run a cheap test","decide with a threshold","execute + communicate"] }),
  scale_plan: (a) => ({ areas: ["infrastructure (load + cost)","team (roles + hiring plan)","process (gates + ownership)","marketing (repeatable channels)","support (self-serve + tiering)"] }),
  automate_plan: (a) => ({ process: a.process || "", steps: ["map the current flow","find the repetitive steps","define inputs/outputs per step","build the automation","test with real data","deploy + monitor"], tool: "workflow_create + sched_add" }),
  integrate_plan: (a) => ({ service: a.service || "", steps: ["read the service API + auth","map endpoints to our tools","build the adapter","handle errors + retries","test with a sandbox key","monitor + rate-limit"] }),
  migrate_plan: (a) => ({ from: a.from || "", to: a.to || "", steps: ["snapshot + verify the backup","migrate the schema","migrate the data in batches","run integrity checks","dual-write then cut over","keep a rollback window"] }),
  monitor_plan: (a) => ({ system: a.system || "", metrics: ["uptime","latency (p50/p95/p99)","error rate","throughput","resource usage","queue depth"], alerting: "page on SLO burn, not on spikes" }),
  backup_plan: (a) => ({ steps: ["identify critical data","schedule (daily + pre-deploy)","store off-site + encrypted","test a restore monthly","document the runbook"] }),
  security_plan: (a) => ({ layers: ["auth + session handling","input validation","output encoding","secret management","audit logging","rate limiting","dependency scanning","SSRF + egress control"], owner: "PIKADON" }),
  test_plan_full: (a) => ({ feature: a.feature || "", types: ["unit","integration","e2e","security","performance","accessibility"], commands: ["npm run gate (jest + node checks)","node mcp-server-rag.js --self-test","node shaddai-mcp/smoke-test.js"] }),
  doc_plan: (a) => ({ topic: a.topic || "", sections: ["overview + who it is for","install","quick start","API reference","examples","troubleshooting","FAQ","changelog"] }),
  api_plan: (a) => ({ resource: a.resource || "", endpoints: ["GET /"+a.resource,"GET /"+a.resource+"/:id","POST /"+a.resource,"PUT /"+a.resource+"/:id","DELETE /"+a.resource+"/:id"], conventions: ["JSON in/out","consistent error shape","paginated lists","idempotency keys on writes","versioned paths"] }),
  onboarding_plan: (a) => ({ product: a.product || "", steps: ["sign up (min fields)","one-time setup (the aha moment)","first result","invite a teammate","upgrade moment"], metrics: ["time to first value","activation rate","day-7 retention"] }),
  feedback_plan: (a) => ({ source: a.source || "", channels: ["in-app prompt after a completed task","NPS quarterly","support tickets tagged","social listening","user interviews (5/week)"], close_loop: "every piece of feedback gets a reply + a visible roadmap position" }),
  roadmap_plan: (a) => ({ quarter: a.quarter || "", themes: ["core reliability","user-visible value","growth loops","developer experience"], format: "now / next / later, each with a metric" }),
  changelog_plan: (a) => ({ version: a.version || "", sections: ["Added","Changed","Deprecated","Removed","Fixed","Security"], format: "Keep a Changelog" }),
  readme_plan: (a) => ({ project: a.project || "", sections: ["one-line pitch","screenshot/demo","install","usage","API","config","contributing","license"] }),
  error_plan: (a) => ({ error: a.error || "", steps: ["reproduce (minimal case)","isolate (bisect the layers)","diagnose (read the logs, form a hypothesis)","fix the cause not the symptom","add a regression test","deploy + verify"] }),
  perf_plan: (a) => ({ metric: a.metric || "latency", steps: ["measure the baseline (same load, same hardware)","profile to find the bottleneck","fix the top one only","measure again","compare against the baseline","regression-guard it"] }),
  accessibility_plan: (a) => ({ checks: ["color contrast >= 4.5:1","keyboard nav + visible focus","screen reader labels","reduced motion","alt text","form error messaging"] }),
  i18n_plan: (a) => ({ langs: a.langs || ["en"], steps: ["extract strings (no hardcoded copy)","translate + review","RTL support","locale-aware dates/numbers/currency","pseudo-localization test"] }),
  social_plan: (a) => ({ platform: a.platform || "", steps: ["profile + positioning","content pillars","cadence","formats per platform","engagement rules","analytics loop"] }),
  email_plan: (a) => ({ type: a.type || "newsletter", steps: ["list + segmentation","welcome flow","value cadence","reactivation","monetization","deliverability hygiene"] }),
  ad_plan: (a) => ({ channel: a.channel || "", steps: ["audience research","offer + angle","creative variants","landing page match","bid strategy","test then scale"] }),
  db_schema_plan: (a) => ({ entities: a.entities || [], pattern: "each table: id, created_at, updated_at + domain fields; FKs explicit; indexes on every filter column" }),
  regex_helper: (a) => ({ pattern: a.pattern || "\\d+", tests: ["abc123","no-numbers","42"], tip: "regex_extract / regex_replace / escape_regex do the work" }),
  json_schema_gen: (a) => ({ sample: a.sample || {}, tip: "json_format to pretty-print, json_keys for top-level keys, json_path for nested access" }),
  qr_code_plan: (a) => ({ data: a.data || "", format: "PNG", size: "256x256", tip: "generate with a qrcode lib; the MCP plans the payload" }),
  color_palette_from_seed: (a) => ({ seed: a.seed || "shaddai", note: "deterministic 5-hue palette from a string hash", tip: "turtle_palette for mood palettes" }),
  email_template: (a) => ({ type: a.type || "welcome", template: { welcome: { subject: "Welcome to {{product}}!", body: "Hi {{name}},\n\nWelcome! Here's how to get started:\n1. ...\n2. ...\n3. ...\n\nBest,\n{{team}}" }, newsletter: { subject: "{{product}} Weekly — {{date}}", body: "Hi {{name}},\n\nThis week:\n- {{item1}}\n- {{item2}}\n\nRead more → {{link}}" }, promo: { subject: "{{discount}}% off {{product}}", body: "Hi {{name}},\n\nFor a limited time, get {{discount}}% off.\n\nUse code: {{code}}\n\nShop now → {{link}}" } }[a.type] || null }),
  brand_voice: (a) => ({ tone: a.tone || "professional", professional: { adjectives: ["clear","authoritative","precise"], avoid: ["slang","exclamation overload"], example: "We deliver results." }, playful: { adjectives: ["fun","energetic","casual"], avoid: ["jargon","stiffness"], example: "Let's make something awesome!" }, luxury: { adjectives: ["elegant","refined","exclusive"], avoid: ["discount language","urgency"], example: "Crafted for those who appreciate excellence." }, technical: { adjectives: ["precise","detailed","accurate"], avoid: ["vagueness","marketing fluff"], example: "Implements O(n log n) sorting with zero allocations." } }),
  typography_scale: (a) => { const b = a.base || 16; const r = a.ratio || 1.25; return { base: b, ratio: r, scale_px: Array.from({length:8},function(_,i){return Math.round(b*Math.pow(r,i));}) }; },
  layout_grid: (a) => ({ columns: Math.min(Math.max(parseInt(a.cols)||12,1),16), gutter: a.gutter || 16, column_width_pct: ((100/(Math.min(Math.max(parseInt(a.cols)||12,1),16))).toFixed(2))+"%" }),
  spacing_system: (a) => { const b = a.base || 8; return { base: b, scale: [b*0.5,b,b*1.5,b*2,b*3,b*4,b*6,b*8].map(x=>Math.round(x)) }; },
  color_harmony: (a) => ({ base: a.hex || "#8b5cf6", schemes: ["complementary","triadic","analogous","split-complementary"], tip: "complementary_color / triadic_colors / analogous_colors give exact hexes" }),
  color_palette: (a) => ({ mood: a.mood || "sacred", tip: "turtle_palette returns 10 curated mood palettes" }),
};
const PLAN_TOOLS = [
  ["growth_plan","Plan a growth strategy (channels, tactics)."],["seo_plan","Plan SEO (keywords, content, technical, backlinks)."],["funnel_plan","Plan a conversion funnel with per-stage metrics."],["retention_plan","Plan retention (activation, habits, reactivation)."],["viral_plan","Plan viral growth (referral, shareable, network effects)."],["community_plan","Plan community (platforms, rituals, moderation)."],["launch_plan","Plan a product launch (phases, assets, checklist)."],["pivot_plan","Plan a product pivot (analyze, hypothesize, test, decide)."],["scale_plan","Plan scaling (infra, team, process, marketing, support)."],["automate_plan","Plan an automation (map, build, test, deploy, monitor)."],["integrate_plan","Plan a service integration (API, auth, adapter, errors)."],["migrate_plan","Plan a migration (backup, schema, data, cutover, rollback)."],["monitor_plan","Plan monitoring (metrics, alerting, SLOs)."],["backup_plan","Plan backups (identify, schedule, encrypt, test restore)."],["security_plan","Plan security layers (auth, validation, secrets, audit, rate limit)."],["test_plan_full","Plan a full test suite (unit, integration, e2e, security, perf, a11y)."],["doc_plan","Plan documentation (overview, install, API, examples, FAQ)."],["api_plan","Plan REST API endpoints and conventions."],["onboarding_plan","Plan user onboarding (aha moment, activation, invite)."],["feedback_plan","Plan feedback collection (channels, closing the loop)."],["roadmap_plan","Plan a product roadmap (themes, now/next/later)."],["changelog_plan","Plan a changelog entry (Keep a Changelog sections)."],["readme_plan","Plan a README (pitch, demo, install, usage, API)."],["error_plan","Plan error handling (reproduce, isolate, diagnose, fix, regression test)."],["perf_plan","Plan performance work (baseline, profile, fix one, compare)."],["accessibility_plan","Plan an accessibility audit (contrast, keyboard, SR, motion, alt text)."],["i18n_plan","Plan internationalization (extract, translate, RTL, formats)."],["social_plan","Plan social media strategy (profile, pillars, cadence, analytics)."],["email_plan","Plan email marketing (list, flows, cadence, deliverability)."],["ad_plan","Plan advertising (audience, creative, landing match, bidding)."],["db_schema_plan","Plan a database schema (tables, keys, indexes)."],["regex_helper","Regex helper with test strings."],["json_schema_gen","Describe an inferred JSON schema from a sample."],["qr_code_plan","Plan a QR code (payload, format, size)."],["color_palette_from_seed","Deterministic 5-hue palette from a string seed."],["email_template","Generate an email template (welcome, newsletter, promo)."],["brand_voice","Brand voice guidelines for a tone."],["typography_scale","Generate a modular typographic scale."],["layout_grid","Generate a responsive grid layout."],["spacing_system","Generate a spacing scale from a base unit."],["color_harmony","Color harmony schemes for a base color."],
];
for (const [name, desc] of PLAN_TOOLS) {
  if (CREATIVE_TOOLS.some(x => x.name === name)) continue;
  const fn = PLANS[name];
  CREATIVE_TOOLS.push({ name: name, description: desc, inputSchema: { type: "object", properties: {}, required: [] }, run: (a) => JSON.stringify(fn(a || {})) });
}

module.exports = { CREATIVE_TOOLS };
