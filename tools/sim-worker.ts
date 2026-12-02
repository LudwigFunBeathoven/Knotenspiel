/**
 * Worker of the parallel bot runner (REQ-N6.05): plays the given game indices of a series and
 * writes their records as JSON to the output file. Started by tools/parallel.ts.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import type { GameConfig } from '../src/config';
import { playGameChecked, type SeriesSetup } from '../src/game/series';

const [input, output] = process.argv.slice(2).filter((a) => a !== '--');
const job = JSON.parse(readFileSync(input, 'utf8')) as { setup: SeriesSetup; config: GameConfig; indices: number[] };
const records = job.indices.map((i) => playGameChecked(job.setup, i, job.config));
writeFileSync(output, JSON.stringify(records));
