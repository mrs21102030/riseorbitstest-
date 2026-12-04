import { cpSync, mkdirSync, readdirSync } from 'node:fs';
import { restore } from './restore.mjs';
restore();
mkdirSync('dist', { recursive: true });
for (const name of readdirSync('.')) {
  if (name.endsWith('.html') || ['assets','robots.txt','sitemap.xml','llms.txt','llms-full.txt','.htaccess'].includes(name)) {
    cpSync(name, 'dist/' + name, { recursive: true });
  }
}
