// Local preview: node scripts/serve.mjs  ->  http://127.0.0.1:4173
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname, join, normalize} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../docs/', import.meta.url));
const types = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json'};
const port = +process.env.PORT || 4173;

createServer(async (req, res) => {
  let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^[\\/]+/, '');
  if (!p || /[\\/]$/.test(p)) p += 'index.html';
  if (p.includes('..')) { res.writeHead(400); res.end(); return; }
  try {
    const body = await readFile(join(root, p));
    res.writeHead(200, {'content-type': types[extname(p)] || 'application/octet-stream'});
    res.end(body);
  } catch { res.writeHead(404); res.end('not found'); }
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port));
