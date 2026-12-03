import { cp, mkdir, readdir, rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(root, 'vercel-output');
const excluded = new Set(['vercel-output', 'node_modules', 'vercel.json', 'Lumenfall-juego']);
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const entry of await readdir(root)) {
    if (entry.startsWith('.') || excluded.has(entry)) continue;
    await cp(resolve(root, entry), resolve(output, entry), { recursive: true });
}
await cp(resolve(root, 'Lumenfall-juego/dist'), resolve(output, 'Lumenfall-juego'), { recursive: true });
