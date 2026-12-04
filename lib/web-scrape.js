// web-scrape.js — lightweight HTML scraper for the SHADDAI brain.
//
// MIT-style, zero-dependency (Node 18+ global fetch). Designed to be DROPPED IN
// for a heavier open-source engine later: set WEB_SCRAPER_SCRIPT=<abs path to a
// module exporting async scrape({url,maxChars})> and this lib routes through it.
// Built-in reader handles static HTML; JS-heavy pages will yield thin text.
//
// Security (PIKADON): https-only + SSRF guard — private/loopback/link-local and
// literal-IP hosts are rejected before any fetch.
'use strict';
const dns = require('dns').promises;
const net = require('net');

const MAX_BYTES = 2_000_000;

// Every non-public range (IANA special-purpose registries), IPv4 and IPv6.
const _BLOCK = new net.BlockList();
for (const [a, p] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12],
  ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24],
  ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4]]) _BLOCK.addSubnet(a, p, 'ipv4');
for (const [a, p] of [['::', 128], ['::1', 128], ['fc00::', 7], ['fe80::', 10], ['fec0::', 10], ['ff00::', 8], ['2001:db8::', 32],
  ['2001::', 32], ['2002::', 16], ['100::', 64]]) _BLOCK.addSubnet(a, p, 'ipv6');

/** true if the address is NOT safe to connect to (private, loopback, link-local, reserved, multicast…). */
function _own(ip) {
  ip = String(ip || '').replace(/^\[|\]$/g, '').split('%')[0];
  if (net.isIPv4(ip)) return _BLOCK.check(ip, 'ipv4');
  if (net.isIPv6(ip)) {
    const t = ip.toLowerCase();
    // IPv4-mapped (::ffff:a.b.c.d / ::ffff:hhhh:hhhh) and NAT64 (64:ff9b::/96): judge the embedded IPv4.
    const m = /^(?:::ffff:|64:ff9b::)(?:(\d+\.\d+\.\d+\.\d+)|([0-9a-f]{1,4}):([0-9a-f]{1,4}))$/.exec(t);
    if (m) {
      const v4 = m[1] || [parseInt(m[2], 16) >> 8, parseInt(m[2], 16) & 255, parseInt(m[3], 16) >> 8, parseInt(m[3], 16) & 255].join('.');
      return _BLOCK.check(v4, 'ipv4');
    }
    return _BLOCK.check(t, 'ipv6');
  }
  return true;   // not an IP at all → never "public"
}

async function _assertPublic(hostname) {
  const h = String(hostname || '').replace(/^\[|\]$/g, '');
  if (net.isIP(h)) { if (_own(h)) throw new Error('scrape blocked: literal private IP'); return; }
  let addrs = [];
  try { addrs = await dns.lookup(h, { all: true }); } catch (e) { throw new Error('scrape blocked: DNS lookup failed (' + e.code + ')'); }
  if (!addrs.length) throw new Error('scrape blocked: no addresses resolved');
  if (addrs.some((a) => _own(a.address))) throw new Error('scrape blocked: host resolves to a private address');
}

// DNS lookup used AT CONNECT TIME: the address we validate is the address we dial,
// so DNS rebinding between "check" and "fetch" is impossible.
function _safeLookup(hostname, options, cb) {
  dns.lookup(hostname, { all: true }).then((addrs) => {
    const bad = !addrs.length || addrs.some((a) => _own(a.address));
    if (bad) return cb(Object.assign(new Error('scrape blocked: host resolves to a private address'), { code: 'EPRIVATE' }));
    const first = addrs[0];
    if (options && options.all) return cb(null, addrs);
    cb(null, first.address, first.family);
  }, (e) => cb(e));
}

const MAX_REDIRECTS = 5;
/** GET with manual redirects; every hop must be https and resolve to a public address. */
function _get(url, { headers, timeoutMs }, hops = 0) {
  const https = require('https');
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    if (u.protocol !== 'https:') return reject(new Error('only https URLs are allowed'));
    if (u.username || u.password) return reject(new Error('credentials in URLs are not allowed'));
    const h = u.hostname.replace(/^\[|\]$/g, '');
    if (net.isIP(h) && _own(h)) return reject(new Error('scrape blocked: literal private IP'));
    const req = https.get(u, { headers, lookup: _safeLookup, timeout: timeoutMs }, (res) => {
      const code = res.statusCode || 0;
      if (code >= 300 && code < 400 && res.headers.location) {
        res.resume();
        if (hops >= MAX_REDIRECTS) return reject(new Error('too many redirects'));
        let next;
        try { next = new URL(res.headers.location, u).toString(); } catch (_) { return reject(new Error('bad redirect')); }
        return resolve(_get(next, { headers, timeoutMs }, hops + 1));
      }
      const len = Number(res.headers['content-length'] || 0);
      if (len > MAX_BYTES) { res.destroy(); return reject(new Error('response too large')); }
      const chunks = []; let size = 0;
      res.on('data', (c) => { size += c.length; if (size > MAX_BYTES) { res.destroy(); reject(new Error('response too large')); } else chunks.push(c); });
      res.on('end', () => resolve({ ok: code >= 200 && code < 300, status: code, url, headers: res.headers, body: Buffer.concat(chunks) }));
      res.on('error', reject);
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}

function _stripTags(html) {
  return String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<template[\s\S]*?<\/template>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');
}

function _textOf(html) {
  const t = String(html)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h[1-6]|li|tr|blockquote|pre|section|article)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '- ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&hellip;/gi, '…')
    .replace(/&mdash;/gi, '—')
    .replace(/&ndash;/gi, '–');
  return t.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}

function _extract(html, base) {
  const t = _stripTags(html);
  const title = (t.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '';
  const desc = (t.match(/<meta[^>]+name=["']description["'][^>]+content=["']([\s\S]*?)["']/i) || [])[1] || '';
  const blocks = [];
  const re = /<(h[1-6]|p|li|blockquote|pre|td|dd)[^>]*>([\s\S]*?)<\/\1>/gi;
  let m;
  while (m = re.exec(t)) {
    const part = _textOf(m[2]);
    if (part && part.length > 2) blocks.push((m[1] === 'li' ? '- ' : '') + part);
  }
  const seenL = new Set();
  const links = [];
  const lre = /<a[^>]+href=["']([^"'#]+)["'][^>]*>/gi;
  while (m = lre.exec(t)) {
    const href = m[1].trim();
    let abs = /^https?:\/\//i.test(href) ? href : (/^\//.test(href) ? base + href : base + '/' + href);
    abs = abs.split('#')[0];
    if (!seenL.has(abs) && /^https?:/i.test(abs)) { seenL.add(abs); links.push(abs); }
    if (links.length >= 40) break;
  }
  const joined = blocks.join('\n');
  return { title: _textOf(title), description: _textOf(desc), text: joined, links };
}

async function scrape(opts) {
  const url = String((opts && opts.url) || '').trim();
  const maxChars = Math.max(300, Number((opts && opts.maxChars) || 60000));
  const custom = process.env.WEB_SCRAPER_SCRIPT;
  if (custom) {
    let mod = null;
    try { mod = require(require('path').resolve(custom)); } catch (e) { throw new Error('WEB_SCRAPER_SCRIPT failed to load: ' + (e && e.message)); }
    if (mod && typeof mod.scrape === 'function') return mod.scrape({ url, maxChars });
  }
  const u = new URL(url);
  if (u.protocol !== 'https:') throw new Error('only https URLs are allowed');
  await _assertPublic(u.hostname);
  const res = await _get(url, {
    timeoutMs: Number((opts && opts.timeoutMs) || 20000),
    headers: {
      'user-agent': (opts && opts.userAgent) || 'ShaddaiBrainBot/1.0 (+https://github.com/IzzoSol)',
      accept: 'text/html,text/plain;q=0.9,*/*;q=0.5',
      'accept-language': 'en',
    },
  });
  if (!res.ok) throw new Error('HTTP ' + res.status + ' for ' + url);
  const ctype = String(res.headers['content-type'] || '');
  const buf = res.body;
  let html = buf.toString('utf8');
  const isHtml = /text\/html|application\/xhtml/i.test(ctype);
  const out = {
    url: url,
    finalUrl: res.url || url,   // the last validated hop
    title: '',
    description: '',
    text: '',
    links: [],
    scrapedAt: new Date().toISOString(),
    contentType: ctype,
  };
  if (!isHtml) {
    out.text = html.slice(0, maxChars);
    return out;
  }
  const ex = _extract(html, u.origin);
  out.title = ex.title || u.hostname;
  out.description = ex.description;
  out.text = ex.text.slice(0, maxChars);
  out.links = ex.links;
  return out;
}

function toMarkdown(r) {
  const lines = [];
  lines.push('# ' + (r.title || r.url));
  lines.push('');
  if (r.description) lines.push('> ' + r.description + '\n');
  lines.push('Source: ' + r.finalUrl + ' — scraped ' + r.scrapedAt.slice(0, 10));
  lines.push('');
  lines.push(String(r.text || '(no readable text)').trim());
  if (r.links && r.links.length) {
    lines.push('\n## Related links\n');
    for (const l of r.links.slice(0, 12)) lines.push('- ' + l);
  }
  return lines.join('\n');
}

module.exports = { scrape, toMarkdown, _assertPublic, _own, _safeLookup, MAX_BYTES };