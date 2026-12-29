#!/usr/bin/env node
/* COCKTAILS standalone bundle assembler (v1, 2026-12-28).
 *
 * Source of truth: ~/workspace/studio-portal-src/cocktails/ (the STUDIO room).
 * Output: repo/www/ — copied verbatim except the standalone transforms below.
 * The photo-engine payload (cocktails-making-hybrid publish/) is NOT touched:
 * it is under the user's 2027-01-01 hold decision.
 *
 * Transforms (fail loudly if a marker is missing, so a source change can
 * never silently ship portal-only machinery inside the app):
 *  1. BGM-SNIPPET block removed (portal BGM deck; app is offline/standalone).
 *  2. STUDIO-ACCOUNT-SNIPPET block + its cfg script removed — this block is
 *     the Firebase RTDB (arcade-drive) connection; the app collects no data
 *     (GAP-LEDGER G8: cut, matching the HANDS precedent).
 *  3. Portal back button (href="../") removed.
 *  4. REPORT-SNIPPET destination re-pointed from the shared Google Form
 *     to a mailto: link (APP-PLAYBOOK type 5 / MEDICINE precedent: in the
 *     standalone app, error reports and requests are composed in the
 *     user's own mail client and sent to the public intake address
 *     ronly8221@muse.ai; the chip UI and the "surface | id | title"
 *     payload are unchanged). The site keeps the Google Form.
 * Post-checks: no firebaseio.com, no ../portal-bgm, no __STUDIO_ACCT_CFG__,
 * no href="../", no docs.google.com/forms may remain in the bundled
 * index.html.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, '../../..', 'studio-portal-src/cocktails');
const OUT = path.resolve(__dirname, '..', 'www');

function fail(msg) { console.error('ASSEMBLE FAIL: ' + msg); process.exit(1); }

let html = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
const before = html.length;

// 1. BGM-SNIPPET: from its start comment to just before STUDIO-CHROME-HIDE.
{
  const start = html.indexOf('<!-- BGM-SNIPPET');
  const end = html.indexOf('<!-- STUDIO-CHROME-HIDE v2 -->');
  if (start < 0 || end < 0 || end <= start) fail('BGM-SNIPPET markers not found');
  html = html.slice(0, start) + html.slice(end);
}
// 2. Account cfg + STUDIO-ACCOUNT-SNIPPET block.
{
  const start = html.indexOf('<script>window.__STUDIO_ACCT_CFG__');
  const endMark = '<!-- /STUDIO-ACCOUNT-SNIPPET v1.1 -->';
  const end = html.indexOf(endMark);
  if (start < 0 || end < 0 || end <= start) fail('STUDIO-ACCOUNT-SNIPPET markers not found');
  html = html.slice(0, start) + html.slice(end + endMark.length);
}
// 3. Portal back button anchor (single line).
{
  const re = /<a id="studio-back-btn"[^>]*>[\s\S]*?<\/a>/;
  if (!re.test(html)) fail('studio-back-btn anchor not found');
  html = html.replace(re, '');
}
// 4. REPORT-SNIPPET: Google Form -> mailto (type 5). The shared click
// handler and the PAGE-REPORT footer both go through
// window.__STUDIO_REPORT_URL__, so re-pointing that one function (and
// clearing the FORM constant) converts every report entry in the app.
{
  const formRe = /var FORM='https:\/\/docs\.google\.com\/forms[^']*';/;
  if (!formRe.test(html)) fail('REPORT-SNIPPET FORM line not found');
  html = html.replace(formRe, "var FORM='';");
  const fnRe = /window\.__STUDIO_REPORT_URL__=function\(surface,id,title\)\{\s*var v=String\(surface\|\|''\)\+' \| '\+String\(id\|\|''\)\+' \| '\+String\(title\|\|''\);\s*return FORM\+'\?entry\.1596403552='\+encodeURIComponent\(v\);\};/;
  if (!fnRe.test(html)) fail('__STUDIO_REPORT_URL__ body not found');
  html = html.replace(fnRe, "window.__STUDIO_REPORT_URL__=function(surface,id,title){var v=String(surface||'')+' | '+String(id||'')+' | '+String(title||'');return 'mailto:ronly8221@muse.ai?subject='+encodeURIComponent('COCKTAILS app report: '+v)+'&body='+encodeURIComponent(v+'\\n\\n');};");
}
// Post-checks.
for (const bad of ['firebaseio.com', '../portal-bgm/', '__STUDIO_ACCT_CFG__', 'href="../"', 'docs.google.com/forms']) {
  if (html.includes(bad)) fail('post-check: forbidden string remains: ' + bad);
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'data'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'index.html'), html);

let files = 1, bytes = html.length;
for (const name of fs.readdirSync(SRC)) {
  if (/^cocktails-i18n-.*\.js$/.test(name)) {
    fs.copyFileSync(path.join(SRC, name), path.join(OUT, name));
    files++; bytes += fs.statSync(path.join(OUT, name)).size;
  }
}
for (const name of fs.readdirSync(path.join(SRC, 'data'))) {
  if (name.endsWith('.json')) {
    fs.copyFileSync(path.join(SRC, 'data', name), path.join(OUT, 'data', name));
    files++; bytes += fs.statSync(path.join(OUT, 'data', name)).size;
  }
}
// --- assemble-time snapshot (C-06 案C, SYNC-SPEC §4-1) -------------------------
// The source tree is the local canonical STUDIO source, so identity is
// recorded as a content tree hash: copy the bundled source files into
// <project>/snapshots/<stamp>-<id>/ and record the identity in
// bundle/bundle-meta.json. Absent hook = loud warning only.
try {
  const { recordSnapshot } = require('/home/hatch/workspace/app-sync-2026-12-28/lib/snapshot-hook.cjs');
  const srcFiles = ['index.html'];
  for (const name of fs.readdirSync(SRC)) if (/^cocktails-i18n-.*\.js$/.test(name)) srcFiles.push(name);
  for (const name of fs.readdirSync(path.join(SRC, 'data'))) if (name.endsWith('.json')) srcFiles.push('data/' + name);
  recordSnapshot({ app: 'cocktails', repoRoot: path.resolve(__dirname, '..'), siteRoot: SRC, files: srcFiles });
} catch (e) {
  console.error('WARNING: snapshot-hook did not run (' + e.message + ') — bundle is NOT traceable to a site snapshot.');
}

console.log(`assemble ok: ${files} files, ${bytes} bytes (index.html ${before} -> ${html.length})`);
