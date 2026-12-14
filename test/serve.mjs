// Minimal static server for the e2e harness (repo root on port 8790).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const root = process.cwd();
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
createServer(async (req, res) => {
  // test streams: /stream/tone.wav?delay=ms&secs=N (a tone of N seconds, default 60, after a delay), /stream/hang (never answers), /stream/404
  const u = new URL(req.url, 'http://x');
  if (u.pathname.startsWith('/stream/')) {
    if (u.pathname === '/stream/hang') return;
    if (u.pathname === '/stream/404') { res.writeHead(404); res.end(); return; }
    const delay = Number(u.searchParams.get('delay') || 0), secs = Math.min(600, Math.max(1, Number(u.searchParams.get('secs') || 60)));
    setTimeout(() => {
      const rate = 8000, n = rate * secs, buf = Buffer.alloc(44 + n * 2);
      buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
      buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
      for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(Math.sin(i / 8) * 2000), 44 + i * 2);
      res.writeHead(200, { 'content-type': 'audio/wav', 'content-length': buf.length, 'access-control-allow-origin': '*' });
      res.end(buf);
    }, delay);
    return;
  }
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  try {
    const body = await readFile(join(root, path));
    res.writeHead(200, { 'content-type': types[extname(path)] || 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end('not found'); }
}).listen(Number(process.env.PORT || 8790));
