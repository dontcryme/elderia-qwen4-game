import { pathToFileURL } from 'node:url';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const root = process.cwd(), T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png' };
export const serve = (port = 5173) => new Promise((ok) => { const s = http.createServer((q, r) => {
  let p = path.normalize(path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname))); if (!p.startsWith(root)) return r.writeHead(403).end();
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html'); if (!fs.existsSync(p)) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(port, '127.0.0.1', () => ok(s)); });
if (import.meta.url === pathToFileURL(process.argv[1]).href) { await serve(+process.env.PORT || 5173); console.log('http://127.0.0.1:' + (process.env.PORT || 5173)); }
