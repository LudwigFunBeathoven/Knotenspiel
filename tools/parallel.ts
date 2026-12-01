import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import { join } from 'node:path';
import type { GameConfig } from '../src/config';
import { runSeries, summarizeRecords, type GameError, type GameRecord, type SeriesSetup, type SeriesSummary } from '../src/game/series';

/** Default worker count: number of cores − 1, at least 1. */
export const defaultWorkers = (): number => Math.max(1, cpus().length - 1);

function runWorker(input: string, output: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [join('node_modules', 'vite-node', 'vite-node.mjs'), 'tools/sim-worker.ts', '--', input, output], {
      stdio: ['ignore', 'ignore', 'inherit'],
    });
    child.on('error', reject);
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`sim worker exited with ${code}`))));
  });
}

/**
 * A series spread over `workers` processes (REQ-N6.05). Every game keeps its own seed (index), so the
 * records and the summary do not depend on the number of workers.
 */
export async function runSeriesParallel(setup: SeriesSetup, config: GameConfig, workers: number): Promise<{ summary: SeriesSummary; games: GameRecord[] }> {
  const n = Math.min(workers, setup.runs);
  if (n <= 1) return runSeries(setup, config);
  const dir = mkdtempSync(join(tmpdir(), 'kn-sim-'));
  try {
    const chunks = Array.from({ length: n }, (_, w) => Array.from({ length: setup.runs }, (_, i) => i).filter((i) => i % n === w));
    await Promise.all(
      chunks.map((indices, w) => {
        const input = join(dir, `job-${w}.json`);
        writeFileSync(input, JSON.stringify({ setup, config, indices }));
        return runWorker(input, join(dir, `out-${w}.json`));
      }),
    );
    const games: (GameRecord | GameError)[] = new Array(setup.runs);
    chunks.forEach((indices, w) => {
      const records = JSON.parse(readFileSync(join(dir, `out-${w}.json`), 'utf8')) as (GameRecord | GameError)[];
      indices.forEach((i, k) => (games[i] = records[k]));
    });
    return summarizeRecords(setup, games);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
