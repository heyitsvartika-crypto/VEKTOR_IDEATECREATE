import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Latest crawl. On Vercel only /tmp is writable, and it is wiped when the function restarts.
export const CACHE = process.env.VERCEL ? '/tmp/vektor-signals.json' : path.join(__dirname, '..', '.cache', 'signals.json');
// A saved crawl shipped with the code, so the Forecast page has live-crawled data before anyone presses "Crawl now".
export const SNAPSHOT = path.join(__dirname, 'data', 'signals-snapshot.json');

const read = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } };
export function readCache() {
  return read(CACHE) ?? read(SNAPSHOT);
}
