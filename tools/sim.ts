/**
 * Bot runner (REQ-N2.08). Examples:
 *   npm run sim -- --size m --ai hard,easy --runs 100 --seed 1
 *   npm run sim:ladder            (all pairings and sizes, writes docs/sim/<date>-leiter.md)
 *   npm run sim -- --t2           (20 games Mittel–Mittel per size, console only)
 * Options: --space <factor>, --no-siege-production, --runs <n>, --seed <n>, --out <dir>,
 *          --escalation <share>, --level-loss 1|all, --capital-loss final|rebuild, --build <s>, --no-upgrade a|b|ab,
 *          --name <suffix> (appended to the report file name)
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { defaultConfig, type AiLevel, type MapSize } from '../src/config';
import type { Controller } from '../src/game/match';
import { runSeries, type SeriesSummary } from '../src/game/series';
import { LEVEL, SIZE, seriesReport, seriesTable, terrainTable, upgradeTable } from './report';

const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const flag = (name: string) => args.includes(`--${name}`);

const SIZES: MapSize[] = ['s', 'm', 'l'];
const LEVELS: AiLevel[] = ['easy', 'normal', 'hard'];
const MAX_MINUTES = 20;
const OUT = opt('out', 'docs/sim');
const date = new Date().toISOString().slice(0, 10);
const seed = Number(opt('seed', '1'));
// --space 0.2 overrides the open-space factor (REQ-N3.02); --no-siege-production restores the part 2 rule.
// Part 4: --escalation <share>, --level-loss 1|all, --capital-loss final|rebuild, --build <s>, --no-upgrade a|b|ab.
const levelLoss = opt('level-loss', String(defaultConfig.upgrade.levelLoss));
const capitalLoss = opt('capital-loss', defaultConfig.upgrade.capitalLoss);
const config = {
  ...defaultConfig,
  routes: { ...defaultConfig.routes, spaceFactor: Number(opt('space', String(defaultConfig.routes.spaceFactor))) },
  battle: { ...defaultConfig.battle, siegeProduction: !flag('no-siege-production') },
  upgrade: {
    ...defaultConfig.upgrade,
    escalation: Number(opt('escalation', String(defaultConfig.upgrade.escalation))),
    levelLoss: (levelLoss === 'all' ? 'all' : 1) as 1 | 'all',
    capitalLoss: (capitalLoss === 'rebuild' ? 'rebuild' : 'final') as 'final' | 'rebuild',
    buildTime: Number(opt('build', String(defaultConfig.upgrade.buildTime))),
  },
};
const noUpgrade = [...opt('no-upgrade', '')].filter((c): c is 'a' | 'b' => c === 'a' || c === 'b');

function series(size: MapSize, a: Controller, b: Controller, runs: number, without: ('a' | 'b')[] = noUpgrade): SeriesSummary {
  const t0 = Date.now();
  const { summary } = runSeries({ size, a, b, runs, seed, maxMinutes: MAX_MINUTES, noUpgrade: without }, config);
  console.log(`${size} ${a}-${b} x${runs}: A ${(summary.winRateA * 100).toFixed(0)} %, Median ${summary.medianMinutes.toFixed(1)} min, ${Date.now() - t0} ms`);
  return summary;
}

function write(name: string, markdown: string, json: unknown): void {
  mkdirSync(OUT, { recursive: true });
  writeFileSync(`${OUT}/${name}.md`, markdown);
  writeFileSync(`${OUT}/${name}.json`, JSON.stringify(json, null, 2) + '\n');
  console.log(`geschrieben: ${OUT}/${name}.md`);
}

const u = config.upgrade;
const settingsLine =
  `Raumfaktor ${String(config.routes.spaceFactor).replace('.', ',')} · Produktion unter Belagerung: ${config.battle.siegeProduction ? 'ja' : 'nein'}` +
  ` · Aufschlag ${Math.round(u.escalation * 100)} % · Stufenverlust ${u.levelLoss === 'all' ? 'alle' : u.levelLoss} · Hauptstadt ${u.capitalLoss} · Bauzeit ${String(u.buildTime).replace('.', ',')} s`;

const LADDER_TARGETS: [AiLevel, AiLevel, number][] = [
  ['hard', 'easy', 0.8],
  ['normal', 'easy', 0.65],
  ['hard', 'normal', 0.6],
];
/** REQ-N3.10: the median Mittel – Mittel must not fall below the route experiment at space factor 0.4. */
const DURATION_FLOOR: Record<MapSize, number> = { s: 1.3, m: 1.8, l: 2.7 };

function ladder(): void {
  const t0 = Date.now();
  const runs = Number(opt('runs', '100'));
  const pairs = SIZES.flatMap((size) => LADDER_TARGETS.map(([a, b, target]) => ({ s: series(size, a, b, runs), target })));
  const balance = SIZES.map((size) => series(size, 'normal', 'normal', runs * 2));
  const passive = SIZES.flatMap((size) => LEVELS.map((level) => series(size, level, 'passive', runs)));
  // Part 4: with vs without upgrades (Leitfrage 1) and the observation Hard vs Hard without upgrades.
  const upgrade = SIZES.map((size) => series(size, 'normal', 'normal', runs * 2, ['b']));
  const hardUpgrade = SIZES.map((size) => series(size, 'hard', 'hard', runs, ['b']));
  const seconds = Math.round((Date.now() - t0) / 1000);
  const all = [...pairs.map((p) => p.s), ...balance, ...upgrade, ...hardUpgrade, ...passive];

  const check = (ok: boolean) => (ok ? 'erfüllt' : 'verfehlt');
  const md = [
    '# KI-Leiter',
    '',
    `Datum: ${date} · Startseed ${seed} · ${runs} Partien je Paarung und Größe, ${runs * 2} für Mittel – Mittel (mit und ohne Ausbau) · Limit ${MAX_MINUTES} Minuten Spielzeit · Rechenzeit ${seconds} s`,
    '',
    settingsLine,
    '',
    '## Zielwerte',
    '',
    '| Größe | Paarung | Sieg A | Ziel | Ergebnis |',
    '| --- | --- | ---: | ---: | --- |',
    ...pairs.map(({ s, target }) => `| ${SIZE[s.setup.size]} | ${LEVEL[s.setup.a]} – ${LEVEL[s.setup.b]} | ${Math.round(s.winRateA * 100)} % | ${Math.round(target * 100)} % | ${check(s.winRateA >= target)} |`),
    ...balance.map((s) => {
      const floor = DURATION_FLOOR[s.setup.size];
      return `| ${SIZE[s.setup.size]} | Mittel – Mittel: Median ${s.medianMinutes.toFixed(1).replace('.', ',')} min | – | mind. ${String(floor).replace('.', ',')} min | ${check(s.medianMinutes >= floor)} |`;
    }),
    ...balance.map((s) => `| ${SIZE[s.setup.size]} | Mittel – Mittel: Ende in 20 min | ${Math.round((1 - s.overLimitShare) * 100)} % | 90 % | ${check(1 - s.overLimitShare >= 0.9)} |`),
    ...balance.map((s) => `| ${SIZE[s.setup.size]} | Mittel – Mittel: Startplatz 1 | ${Math.round(s.winRateSeatPlayer * 100)} % | 40–60 % | ${check(s.winRateSeatPlayer >= 0.4 && s.winRateSeatPlayer <= 0.6)} |`),
    ...passive.map((s) => `| ${SIZE[s.setup.size]} | ${LEVEL[s.setup.a]} – Passiv | ${Math.round(s.winRateA * 100)} % | 100 % | ${check(s.winRateA === 1)} |`),
    ...upgrade.map((s) => `| ${SIZE[s.setup.size]} | Mittel – Mittel ohne Ausbau | ${Math.round(s.winRateA * 100)} % | 60 % | ${check(s.winRateA >= 0.6)} |`),
    '',
    '## Zielwerte Ausbau (REQ-N4.10, N4.11)',
    '',
    '| Größe | Prüfung | Wert | Ziel | Ergebnis |',
    '| --- | --- | ---: | ---: | --- |',
    ...passive.map((s) => `| ${SIZE[s.setup.size]} | ${LEVEL[s.setup.a]} – Passiv: Hauptstadt | ${Math.round(s.upgrade.capitalShare[0] * 100)} % | 90 % | ${check(s.upgrade.capitalShare[0] >= 0.9)} |`),
    ...passive.map((s) => `| ${SIZE[s.setup.size]} | ${LEVEL[s.setup.a]} – Passiv: Stufen je Partie (Median) | ${s.upgrade.levelsBuiltMedian[0]} | mind. 1 | ${check(s.upgrade.levelsBuiltMedian[0] >= 1)} |`),
    ...balance.map((s) => `| ${SIZE[s.setup.size]} | Mittel – Mittel: Stufen je Partie (Median) A / B | ${s.upgrade.levelsBuiltMedian.join(' / ')} | mind. 1 | ${check(Math.min(...s.upgrade.levelsBuiltMedian) >= 1)} |`),
    ...balance.map((s) => `| ${SIZE[s.setup.size]} | Mittel – Mittel: Schiffe in Ausbau A / B | ${s.upgrade.spentShare.map((x) => `${Math.round(x * 100)} %`).join(' / ')} | 5–40 % | ${check(s.upgrade.spentShare.every((x) => x >= 0.05 && x <= 0.4))} |`),
    ...SIZES.map((size) => {
      const of = (level: AiLevel) => passive.find((s) => s.setup.size === size && s.setup.a === level)!.upgrade.spentShare[0];
      return `| ${SIZE[size]} | Schiffe in Ausbau gegen Passiv: Leicht / Mittel | ${Math.round(of('easy') * 100)} % / ${Math.round(of('normal') * 100)} % | Leicht < Mittel | ${check(of('easy') < of('normal'))} |`;
    }),
    ...pairs.filter(({ s }) => s.setup.a === 'normal' && s.setup.b === 'easy').map(({ s }) =>
      `| ${SIZE[s.setup.size]} | Mittel – Leicht: Schiffe in Ausbau Mittel / Leicht | ${Math.round(s.upgrade.spentShare[0] * 100)} % / ${Math.round(s.upgrade.spentShare[1] * 100)} % | Leicht < Mittel | ${check(s.upgrade.spentShare[1] < s.upgrade.spentShare[0])} |`),
    ...pairs.filter(({ s }) => s.setup.a === 'hard' && s.setup.b === 'normal' && s.setup.size !== 's').map(({ s }) =>
      `| ${SIZE[s.setup.size]} | Schwer – Mittel: Hauptstadt von Schwer auf dem Startplaneten | ${Math.round(s.upgrade.capitalOnStartShare[0] * 100)} % | unter 100 % | ${check(s.upgrade.capitalOnStartShare[0] < 1)} |`),
    '',
    '## Beobachtung Schwer – Schwer ohne Ausbau',
    '',
    '| Größe | Sieg mit Ausbau | Hinweis |',
    '| --- | ---: | --- |',
    ...hardUpgrade.map((s) => `| ${SIZE[s.setup.size]} | ${Math.round(s.winRateA * 100)} % | ${s.winRateA > 0.9 ? 'über 90 %: Ausbau möglicherweise zu stark' : '–'} |`),
    '',
    '## Kennzahlen',
    '',
    seriesTable(all),
    '',
    '## Geländekennzahlen',
    '',
    terrainTable(all),
    '',
    '## Ausbaukennzahlen',
    '',
    upgradeTable(all),
    '',
    'Führungswechsel und Entscheidungszeitpunkt messen den Schneeball (Gesamtschiffe, über 10 s geglättet). Sie sind Beobachtungswerte ohne Zielwert.',
    '',
  ].join('\n');
  write(`${date}-leiter`, md, { date, seed, runs, seconds, pairs: pairs.map((p) => p.s), balance, upgrade, hardUpgrade, passive });
}

if (flag('ladder')) {
  ladder();
} else if (flag('t2')) {
  const rows = SIZES.map((size) => series(size, 'normal', 'normal', 20));
  console.log(seriesTable(rows));
  console.log(terrainTable(rows));
  console.log(upgradeTable(rows));
  const bad = rows.reduce((s, r) => s + r.rejected, 0);
  if (bad > 0) {
    console.error(`${bad} ungültige KI-Befehle`);
    process.exit(1);
  }
} else {
  const size = opt('size', 'm') as MapSize;
  const [a, b] = opt('ai', 'normal,normal').split(',') as [Controller, Controller];
  const s = series(size, a, b, Number(opt('runs', '100')));
  const name = opt('name', '');
  write(`${date}-${size}-${a}-${b}${name ? `-${name}` : ''}`, seriesReport(s, date, settingsLine), { settings: settingsLine, ...s });
}
