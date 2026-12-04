#!/usr/bin/env python3
"""Rise Orbits local preview server — mimics the site's .htaccess on Apache.

Usage: python3 server.py [port]   (default 8321, serves riseorbits-complete/)
Rules implemented (same as .htaccess):
  - /                -> index.html
  - /about           -> about.html (extensionless)
  - /foo.html        -> 301 to /foo
  - /service-details.html -> 301 /services, /blog-details.html -> 301 /blog,
    /portfolio-details.html -> 301 /portfolio-nexa-store
  - /cloud-solutions, /cybersecurity, /data-analytics, /software-development
    (with or without .html) -> 301 /services
"""
import os
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, unquote

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8321

LEGACY_301 = {
    '/index': '/',
    '/service-details': '/services',
    '/blog-details': '/blog',
    '/portfolio-details': '/portfolio-nexa-store',
    '/cloud-solutions': '/services',
    '/cybersecurity': '/services',
    '/data-analytics': '/services',
    '/software-development': '/services',
}


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def log_message(self, fmt, *args):
        sys.stderr.write('[preview] %s\n' % (fmt % args))

    def do_GET(self):
        p = urlparse(self.path)
        path = unquote(p.path)
        if path.rstrip('/') in ('/404', '/404.html'):
            self.send_error(404)
            return
        if path.endswith('/') and os.path.isfile(os.path.join(ROOT, path.strip('/') + '.html')):
            self.send_response(301)
            self.send_header('Location', path.rstrip('/') + ('?' + p.query if p.query else ''))
            self.end_headers()
            return
        if path == '/':
            self.path = '/index.html'
            return super().do_GET()
        # .html -> clean 301
        if path.endswith('.html'):
            slug = path[:-5]
            target = LEGACY_301.get(slug, slug)
            self.send_response(301)
            self.send_header('Location', target + ('?' + p.query if p.query else ''))
            self.end_headers()
            return
        if path in LEGACY_301:
            self.send_response(301)
            self.send_header('Location', LEGACY_301[path] + ('?' + p.query if p.query else ''))
            self.end_headers()
            return
        # extensionless: /about -> about.html
        if '.' not in os.path.basename(path):
            cand = os.path.join(ROOT, path.lstrip('/') + '.html')
            if os.path.isfile(cand):
                self.path = path + '.html'
                return super().do_GET()
        return super().do_GET()

    def send_error(self, code, message=None, explain=None):
        if code != 404:
            return super().send_error(code, message, explain)
        with open(os.path.join(ROOT, '404.html'), 'rb') as page:
            body = page.read()
        self.send_response(404)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(body)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


if __name__ == '__main__':
    srv = ThreadingHTTPServer(('127.0.0.1', PORT), Handler)
    print(f'Rise Orbits preview at http://127.0.0.1:{PORT}/  (root: {ROOT})')
    print('Press Ctrl+C to stop.')
    srv.serve_forever()
