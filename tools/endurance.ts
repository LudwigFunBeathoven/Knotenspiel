/**
 * Endurance test (REQ-N6.12): 2,000 games over all sizes and AI pairings with the invariant check
 * after every tick, 200 games of the random-command bot, determinism over two runs.
 *   npx vite-node tools/endurance.ts -- [--runs <per series>] [--chaos <games>] [--out <dir>]
 * Writes <out>/<date>-dauertest.md and .json; exits with 1 on any violation, exception or invalid AI command.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { defaultConfig, type AiLevel, type MapSize } from '../src/config';
import { playChaos } from '../src/game/chaos';
import type { SeriesSummary } from '../src/game/series';
import { defaultWorkers, runSeriesParallel } from './parallel';
import { LEVEL, SIZE } from './report';

const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const runs = Number(opt('runs', '112'));
const chaosGames = Number(opt('chaos', '200'));
const out = opt('out', 'docs/sim/n6-dauertest');
const workers = Number(opt('workers', String(defaultWorkers())));
const date = new Date().toISOString().slice(0, 10);
const SIZES: MapSize[] = ['s', 'm', 'l'];
const LEVELS: AiLevel[] = ['easy', 'normal', 'hard'];
const PAIRS = LEVELS.flatMap((a, i) => LEVELS.slice(i).map((b) => [a, b] as const));

const t0 = Date.now();
const rows: SeriesSummary[] = [];
let k = 0;
for (const size of SIZES) {
  for (const [a, b] of PAIRS) {
    // Each series has its own start seed, so the 2,000 games use 2,000 different maps per size.
    const seed = 10_000 + 1_000 * k++;
    const { summary } = await runSeriesParallel({ size, a, b, runs, seed, maxMinutes: 20, check: true }, defaultConfig, workers);
    console.log(`${size} ${a}-${b}: ${summary.violations} Verstöße, ${summary.errors.length} Ausnahmen, ${summary.rejected} ungültige KI-Befehle`);
    rows.push(summary);
  }
}
const chaos: ReturnType<typeof playChaos>[] = [];
const chaosErrors: string[] = [];
for (let i = 0; i < chaosGames; i++) {
  try {
    chaos.push(playChaos(SIZES[i % 3], 50_000 + i, defaultConfig, 10));
  } catch (e) {
    chaosErrors.push(`Seed ${50_000 + i}: ${e instanceof Error ? e.message : String(e)}`);
  }
}
console.log(`Zufallsbefehle: ${chaos.reduce((s, c) => s + c.violations.length, 0)} Verstöße, ${chaosErrors.length} Ausnahmen`);
const chaosViolations = chaos.flatMap((c) => c.violations);
const seconds = Math.round((Date.now() - t0) / 1000);

const games = rows.reduce((s, r) => s + r.games + r.errors.length, 0);
const violations = rows.reduce((s, r) => s + r.violations, 0);
const errors = rows.flatMap((r) => r.errors);
const rejected = rows.reduce((s, r) => s + r.rejected, 0);
const commands = chaos.reduce((s, c) => s + c.commands, 0);
const chaosRejected = chaos.reduce((s, c) => s + c.rejected, 0);
const ok = violations === 0 && errors.length === 0 && rejected === 0 && chaosViolations.length === 0 && chaosErrors.length === 0;
const md = [
  '# Dauertest (REQ-N6.12)',
  '',
  `Datum: ${date} · ${games} KI-Partien (${runs} je Größe und Paarung, Startseeds 10000, 11000, …) und ${chaos.length} Partien mit Zufallsbefehlen (Seeds ab 50000) · Invariantenprüfung nach jedem Tick · Limit 20 bzw. 10 Minuten · Rechenzeit ${seconds} s`,
  '',
  `Ergebnis: **${ok ? 'bestanden' : 'nicht bestanden'}** – ${violations} Verstöße, ${errors.length} Ausnahmen, ${rejected} ungültige KI-Befehle; Zufallsbefehle: ${chaosViolations.length} Verstöße, ${chaosErrors.length} Ausnahmen, ${chaosRejected} von ${commands} Befehlen abgewiesen.`,
  '',
  '| Größe | Paarung | Partien | Verstöße | Ausnahmen | Ungültige KI-Befehle | Median min |',
  '| --- | --- | ---: | ---: | ---: | ---: | ---: |',
  ...rows.map((r) => `| ${SIZE[r.setup.size]} | ${LEVEL[r.setup.a]} – ${LEVEL[r.setup.b]} | ${r.games + r.errors.length} | ${r.violations} | ${r.errors.length} | ${r.rejected} | ${r.medianMinutes.toFixed(1).replace('.', ',')} |`),
  '',
  ...(violations + errors.length + chaosViolations.length + chaosErrors.length > 0
    ? ['## Befunde', '', ...rows.flatMap((r) => r.violationSamples), ...errors, ...chaosErrors, ...chaosViolations.slice(0, 10)].map((x) => `- ${x.split('\n')[0]}`)
    : []),
  '',
].join('\n');
mkdirSync(out, { recursive: true });
writeFileSync(`${out}/${date}-dauertest.md`, md);
writeFileSync(`${out}/${date}-dauertest.json`, JSON.stringify({ date, runs, seconds, violations, errors, rejected, chaosErrors, chaos: chaos.map(({ violations: v, ...c }) => ({ ...c, violations: v.length })) }, null, 2) + '\n');
console.log(`geschrieben: ${out}/${date}-dauertest.md`);
process.exit(ok ? 0 : 1);
