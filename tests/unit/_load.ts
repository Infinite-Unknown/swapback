import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** True when the source file (path relative to the project root) exists, or REQUIRE=1 is set. */
export function has(rel: string): boolean {
  // REQUIRE=1 makes a suite run (and fail) even when its source file is missing.
  return process.env.REQUIRE === '1' || existsSync(join(root, rel));
}

/** Imports a source module by its path relative to the project root. */
export async function load<T = any>(rel: string): Promise<T> {
  const p = join(root, rel);
  return (await import(/* @vite-ignore */ p)) as T;
}
