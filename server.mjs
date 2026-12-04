import http from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import { restore } from './scripts/restore.mjs';
restore();
const portArg = process.argv.indexOf('--port');
const port = Number(process.env.PORT || (portArg >= 0 && process.argv[portArg + 1]) || 3000);
const redirects = new Map(Object.entries({
  index:'/', 'service-details':'/services', 'blog-details':'/blog', 'portfolio-details':'/portfolio-nexa-store',
  'cloud-solutions':'/services', cybersecurity:'/services', 'data-analytics':'/services', 'software-development':'/services'
}));
const mime = {html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',json:'application/json',webmanifest:'application/manifest+json',jpg:'image/jpeg',png:'image/png',webp:'image/webp',ico:'image/x-icon',svg:'image/svg+xml',mp4:'video/mp4',woff:'font/woff',woff2:'font/woff2',ttf:'font/ttf',eot:'application/vnd.ms-fontobject',txt:'text/plain',xml:'application/xml'};
http.createServer((req,res) => {
  let url, path;
  try {
    url = new URL(req.url, 'http://localhost');
    path = decodeURIComponent(url.pathname);
  } catch { res.writeHead(400).end(); return; }
  if (path === '/assets/inc/sendemail.php') {
    res.writeHead(503, {'Content-Type':'text/plain'}).end('Email delivery requires the configured PHP host.'); return;
  }
  if (!['GET','HEAD'].includes(req.method)) { res.writeHead(405).end(); return; }
  const slug = path.replace(/^\//,'').replace(/\/$/,'').replace(/\.html$/,'');
  let file = '404.html', status = 404;
  if (path === '/') { file = 'index.html'; status = 200; }
  else if (/^[\w-]+$/.test(slug) && slug !== '404' && (redirects.has(slug) || existsSync(slug + '.html'))) {
    if (redirects.has(slug) || path !== '/' + slug) {
      res.writeHead(301,{Location:(redirects.get(slug) || '/' + slug) + url.search}).end(); return;
    }
    file = slug + '.html'; status = 200;
  } else if ((/^\/assets\/(css|js|images|video|fonts)\//.test(path) && !path.split('/').includes('..') && !/[\\\0]/.test(path)) || /^\/(robots\.txt|llms(?:-full)?\.txt|sitemap\.xml)$/.test(path)) {
    const target = resolve('.' + path);
    if (existsSync(target) && statSync(target).isFile()) { file = target; status = 200; }
  }
  res.writeHead(status, {'Content-Type':mime[extname(file).slice(1)] || 'application/octet-stream','Content-Length':statSync(file).size});
  if (req.method === 'HEAD') res.end();
  else createReadStream(file).on('error', () => res.destroy()).pipe(res);
}).listen(port,'0.0.0.0');
