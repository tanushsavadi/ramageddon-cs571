import { readFile } from 'node:fs/promises';
import d3 from '../vendor/d3.min.js';
import { FILES, normalizeData } from '../data.mjs';

export async function snapshot() {
  const tables = await Promise.all(Object.entries(FILES).map(async ([key, path]) => [
    key, d3.csvParse(await readFile(new URL(path, new URL('../data.mjs', import.meta.url)), 'utf8')),
  ]));
  return normalizeData(Object.fromEntries(tables));
}
