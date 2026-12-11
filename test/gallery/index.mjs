// Writes gallery/index.html: every screenshot from gallery.spec.ts in a grid, one section per theme,
// a row per mode and state, the three widths side by side. Run by `npm run gallery` after the screenshots.
import fs from 'node:fs';

// written by gallery.spec.ts from the registry
const THEMES = JSON.parse(fs.readFileSync('gallery/themes.json', 'utf8'));
const NAMES = JSON.parse(fs.readFileSync('src/translations/en.json', 'utf8'));
const STATES = ['playing', 'paused', 'radio', 'failed'], MODES = ['dark', 'light'], WIDTHS = [1200, 720, 400];
const have = new Set(fs.existsSync('gallery') ? fs.readdirSync('gallery') : []);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

let missing = 0;
const sections = THEMES.map((t) => {
  const rows = MODES.flatMap((m) => STATES.map((s) => {
    const cells = WIDTHS.map((w) => {
      const f = `${t}-${m}-${s}-${w}.png`;
      if (!have.has(f)) { missing++; return `<td class="none">missing</td>`; }
      return `<td><a href="${f}"><img loading="lazy" src="${f}" alt="${esc(`${NAMES[t] || t}, ${m}, ${s}, ${w} px`)}" style="width:${Math.round(w / 2.4)}px"></a></td>`;
    }).join('');
    return `<tr><th>${m}<br>${s}</th>${cells}</tr>`;
  })).join('\n');
  return `<section id="${t}"><h2>${esc(NAMES[t] || t)}</h2><table><tr><th></th>${WIDTHS.map((w) => `<th>${w} px</th>`).join('')}</tr>\n${rows}</table></section>`;
}).join('\n');

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>HiFi Music Player card: theme gallery</title>
<style>
body{font:14px system-ui,sans-serif;margin:24px;background:#1b1d21;color:#e8e8e8}
a{color:#7fd6c2}nav{position:sticky;top:0;background:#1b1d21;padding:8px 0;z-index:1}nav a{margin-right:14px}
table{border-collapse:collapse}th{text-align:left;font-weight:600;padding:6px 10px;vertical-align:top;color:#aab}
td{padding:6px;vertical-align:top}td.none{color:#f88}img{display:block;border:1px solid #333;background:#888}
h2{margin:32px 0 8px}
</style></head><body>
<h1>Theme gallery</h1>
<p>Every theme in dark and light, playing, paused, on the radio and after a failed stream, at the wide (1200 px), tablet (720 px) and phone (400 px) widths. Click a picture for full size.</p>
<nav>${THEMES.map((t) => `<a href="#${t}">${esc(NAMES[t] || t)}</a>`).join('')}</nav>
${sections}
</body></html>
`;
fs.mkdirSync('gallery', { recursive: true });
fs.writeFileSync('gallery/index.html', html);
console.log(`gallery/index.html: ${THEMES.length * MODES.length * STATES.length * WIDTHS.length - missing} pictures${missing ? `, ${missing} missing` : ''}`);
if (missing) process.exitCode = 1;
