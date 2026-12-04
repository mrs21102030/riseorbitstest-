import { readFileSync, readdirSync, mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname } from 'node:path';

export function restore() {
  const files = new Map();
  for (const name of readdirSync('media-source').filter(n => /^media-\d+\.json$/.test(n)).sort()) {
    for (const [path, offset, hash, encoded] of JSON.parse(readFileSync('media-source/' + name))) {
      if (!/^assets\/[\w./ -]+$/.test(path) || path.split('/').includes('..')) throw Error('Invalid media path');
      const bytes = Buffer.from(encoded, 'base64');
      if (createHash('sha256').update(bytes).digest('hex') !== hash) throw Error('Damaged media: ' + path);
      if (!files.has(path)) files.set(path, []);
      files.get(path).push({ offset, bytes });
    }
  }
  for (const [path, chunks] of files) {
    let length = 0;
    for (const { offset, bytes } of chunks) {
      if (offset !== length) throw Error('Missing media chunk: ' + path);
      length += bytes.length;
    }
    if (!existsSync(path)) {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, Buffer.concat(chunks.map(chunk => chunk.bytes)));
    }
  }
}
