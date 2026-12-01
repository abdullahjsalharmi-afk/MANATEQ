// @vitest-environment node
// The company's artwork comes with the data pack and is not part of the published source: no tracked file may
// carry it, whole or in part (not in an icon, not in a page, not in a test).
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

function tracked(): string[] | null {
  try {
    return execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n').filter(Boolean);
  } catch {
    return null; // not a checkout (an unpacked archive): nothing is published from here
  }
}

/** Distinctive pieces of the artwork: slices of its drawing data, and of the same data as it sits in an address. */
function fingerprints(): string[] {
  const out: string[] = [];
  for (const name of ['logo', 'symbol']) {
    const file = `data/source/brand/${name}.svg`;
    if (!existsSync(file)) continue;
    const text = readFileSync(file, 'utf8');
    const paths = [...text.matchAll(/ d="([^"]{120,})"/g)].map((match) => match[1] as string);
    for (const d of paths.slice(0, 6)) out.push(d.slice(20, 80));
    const base64 = Buffer.from(text).toString('base64');
    out.push(base64.slice(400, 460));
  }
  return out;
}

describe('the published source', () => {
  const files = tracked();
  const prints = fingerprints();

  it.skipIf(files === null)('tracks nothing from the brand folder', () => {
    expect((files ?? []).filter((file) => /^data\/source\/|^src\/data\/generated\//.test(file))).toEqual([]);
  });

  it.skipIf(files === null || prints.length === 0)('carries no part of the company’s artwork in any tracked file', () => {
    const holders: string[] = [];
    for (const file of files ?? []) {
      if (/\.(png|jpe?g|webp|woff2?|ttf|ico|pdf)$/i.test(file) || !existsSync(file)) continue;
      const text = readFileSync(file, 'utf8');
      const encoded = text.includes('%20') ? decodeURIComponent(text.replace(/%(?![0-9a-fA-F]{2})/g, '%25')) : text;
      if (prints.some((print) => text.includes(print) || encoded.includes(print))) holders.push(file);
    }
    expect(holders).toEqual([]);
  });
});
