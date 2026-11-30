import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createRng, deriveSeed } from '../src/sim/rng';

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? sourceFiles(path) : path.endsWith('.ts') ? [path] : [];
  });
}

describe('determinism', () => {
  it('Math.random is not used in src/sim, src/ai or src/gen', () => {
    const dirs = ['src/sim', 'src/ai', 'src/gen'].filter((d) => {
      try {
        return statSync(d).isDirectory();
      } catch {
        return false;
      }
    });
    const offenders = dirs.flatMap(sourceFiles).filter((f) => /Math\.random\s*\(/.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('the seeded generator repeats its sequence and differs between seeds', () => {
    const a = createRng(123);
    const b = createRng(123);
    const c = createRng(124);
    const seqA = Array.from({ length: 5 }, () => a.next());
    expect(Array.from({ length: 5 }, () => b.next())).toEqual(seqA);
    expect(Array.from({ length: 5 }, () => c.next())).not.toEqual(seqA);
    for (const x of seqA) expect(x >= 0 && x < 1).toBe(true);
  });

  it('derived seeds are stable and distinct', () => {
    expect(deriveSeed(1, 1)).toBe(deriveSeed(1, 1));
    expect(new Set([0, 1, 2, 3, 4].map((i) => deriveSeed(99, i))).size).toBe(5);
  });
});
