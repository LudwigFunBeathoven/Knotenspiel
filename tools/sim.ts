/**
 * Bot runner (REQ-N2.08). Examples:
 *   npm run sim -- --size m --ai hard,easy --runs 100 --seed 1
 *   npm run sim:ladder            (all pairings and sizes, writes docs/sim/<date>-leiter.md)
 *   npm run sim -- --t2           (20 games Mittel–Mittel per size, console only)
 * Options: --space <factor>, --no-siege-production, --runs <n>, --seed <n>, --out <dir>,
 *          --build <s>, --no-upgrade a|b|ab, --types-only <type> a|b, --escalation-per-planet <share>,
 *          --no-tower, --no-strength, --own-factor <factor>, --name <suffix> (appended to the report file name),
 *          --profile tall [a|b] --tall-planets <n>; --tall-probe (REQ-N5.19, writes <date>-tall.md)
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { defaultConfig, type AiLevel, type MapSize } from '../src/config';
import type { Controller } from '../src/game/match';
import type { SeriesSetup, SeriesSummary } from '../src/game/series';
import { defaultWorkers, runSeriesParallel } from './parallel';
import type { BuildableType } from '../src/sim/types';
import { buildTable, capitalTable, LEVEL, SIZE, seriesReport, seriesTable, terrainTable, upgradeTable } from './report';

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
// Part 5 (REQ-N5.17): --escalation-per-planet, --no-tower (fortress without tower), --no-strength (strength ×1),
// --own-factor (speed in the own network), --types-only shipyard a|b|ab (sides that build shipyards only).
// Part 6 (REQ-N6.05): --workers <n>, --tower-rate <s1>,<s2>, --relay-variant own|staging|fast, --build-scaling flat|linear;
// --no-presets (no preset neutral types, REQ-N6.13), --check (invariants after every tick, REQ-N6.12).
// Part 7 (REQ-N7.01, N7.02): --economy w0|w1|w2|w3 (fortress and relay), --tower-targets <s1>,<s2>.
const fortress = defaultConfig.types.fortress;
const relay = defaultConfig.types.relay;
const towerRate = opt('tower-rate', '') ? opt('tower-rate', '').split(',').map(Number) : fortress.towerRate;
const towerTargets = opt('tower-targets', '') ? opt('tower-targets', '').split(',').map(Number) : fortress.towerTargets;
// Economy of fortress and relay (REQ-N7.01): production / cap per level.
const ECONOMY = { w0: [0.1, 0.2], w1: [0.1, 0.3], w2: [0.15, 0.2], w3: [0.15, 0.3] } as const;
const economy = ECONOMY[opt('economy', '') as keyof typeof ECONOMY];
const econ = economy ? { production: economy[0], cap: economy[1] } : {};
// Relay variants (REQ-N6.02): R0 own ×1.5, R1 staging = R0 plus attack routes ×1.5, R2 fast = own ×2.
const RELAY_VARIANTS = { own: { factor: 1.5, attackFactor: 1 }, staging: { factor: 1.5, attackFactor: 1.5 }, fast: { factor: 2, attackFactor: 1 } };
const relayVariant = RELAY_VARIANTS[opt('relay-variant', '') as keyof typeof RELAY_VARIANTS] ?? { factor: relay.factor, attackFactor: relay.attackFactor };
const workers = Number(opt('workers', String(defaultWorkers())));
const config = {
  ...defaultConfig,
  routes: {
    ...defaultConfig.routes,
    spaceFactor: Number(opt('space', String(defaultConfig.routes.spaceFactor))),
    ownFactor: Number(opt('own-factor', String(defaultConfig.routes.ownFactor))),
  },
  battle: { ...defaultConfig.battle, siegeProduction: !flag('no-siege-production') },
  upgrade: {
    ...defaultConfig.upgrade,
    escalationPerPlanet: Number(opt('escalation-per-planet', String(defaultConfig.upgrade.escalationPerPlanet))),
    buildTime: Number(opt('build', String(defaultConfig.upgrade.buildTime))),
    buildTimeScaling: (opt('build-scaling', defaultConfig.upgrade.buildTimeScaling) === 'flat' ? 'flat' : 'linear') as 'flat' | 'linear',
  },
  types: {
    ...defaultConfig.types,
    fortress: {
      ...fortress,
      ...econ,
      towerRate: flag('no-tower') ? towerRate.map(() => 0) : towerRate,
      towerTargets,
      strength: flag('no-strength') ? fortress.strength.map(() => 1) : fortress.strength,
    },
    relay: { ...relay, ...relayVariant, ...econ },
    preset: flag('no-presets') ? { ...defaultConfig.types.preset, share: 0 } : defaultConfig.types.preset,
  },
};
const sides = (text: string) => [...text].filter((c): c is 'a' | 'b' => c === 'a' || c === 'b');
const noUpgrade = sides(opt('no-upgrade', ''));
// Tall profile (REQ-N5.19): --profile tall [a|b] with --tall-planets <n> (default per size).
const TALL_PLANETS: Record<MapSize, number> = { s: 3, m: 5, l: 7 };
const profileAt = args.indexOf('--profile');
const tallFor = (size: MapSize): SeriesSetup['tall'] =>
  profileAt >= 0 && args[profileAt + 1] === 'tall'
    ? { sides: sides(args[profileAt + 2] ?? 'a').length ? sides(args[profileAt + 2] ?? 'a') : ['a'], planets: Number(opt('tall-planets', String(TALL_PLANETS[size]))) }
    : undefined;
const typesOnlyAt = args.indexOf('--types-only');
const typesOnly: SeriesSetup['typesOnly'] =
  typesOnlyAt >= 0 ? { types: [args[typesOnlyAt + 1] as BuildableType], sides: sides(args[typesOnlyAt + 2] ?? 'b') } : undefined;

async function series(
  size: MapSize,
  a: Controller,
  b: Controller,
  runs: number,
  without: ('a' | 'b')[] = noUpgrade,
  only: SeriesSetup['typesOnly'] = typesOnly,
  tall: SeriesSetup['tall'] = tallFor(size),
): Promise<SeriesSummary> {
  const t0 = Date.now();
  const { summary } = await runSeriesParallel({ size, a, b, runs, seed, maxMinutes: MAX_MINUTES, noUpgrade: without, typesOnly: only, tall, check: flag('check') }, config, workers);
  console.log(`${size} ${a}-${b} x${runs}: A ${(summary.winRateA * 100).toFixed(0)} %, Median ${summary.medianMinutes.toFixed(1)} min, ${Date.now() - t0} ms${flag('check') ? `, ${summary.violations} Verstöße, ${summary.errors.length} Ausnahmen` : ''}`);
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
  ` · Eigenes Netz ×${String(config.routes.ownFactor).replace('.', ',')} · Aufschlag ${String(u.escalationPerPlanet * 100).replace('.', ',')} % je Planet · Bauzeit ${String(u.buildTime).replace('.', ',')} s` +
  ` · Festung und Relais: Produktion +${Math.round(config.types.fortress.production * 100)} %, Obergrenze +${Math.round(config.types.fortress.cap * 100)} % je Stufe` +
  ` · Festung: Turm ${config.types.fortress.towerRate.some((r) => r > 0) ? `${config.types.fortress.towerRate.map((r) => String(r).replace('.', ',')).join(' / ')} Schiffe/s, Ziele ${config.types.fortress.towerTargets.join(' / ')}` : 'aus'}, Kampfkraft ${config.types.fortress.strength.map((x) => String(x).replace('.', ',')).join(' / ')}`;

const LADDER_TARGETS: [AiLevel, AiLevel, number][] = [
  ['hard', 'easy', 0.8],
  ['normal', 'easy', 0.65],
  ['hard', 'normal', 0.6],
];
/** REQ-N3.10: the median Mittel – Mittel must not fall below the route experiment at space factor 0.4. */
const DURATION_FLOOR: Record<MapSize, number> = { s: 1.3, m: 1.8, l: 2.7 };

/** REQ-N6.09: "Entscheidung bei" Mittel – Mittel on Groß. */
const DECISION_FLOOR_L = 0.33;
/** REQ-N6.09: Schwer with its own type choice at most this far below Schwer with shipyards only. */
const HARD_TYPES_GAP = 0.03;

/** Runs the series one after another; each spreads over the workers. */
async function each<T, R>(items: readonly T[], f: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  for (const x of items) out.push(await f(x));
  return out;
}

async function ladder(): Promise<void> {
  const t0 = Date.now();
  const runs = Number(opt('runs', '100'));
  const pairSpecs = SIZES.flatMap((size) => LADDER_TARGETS.map(([a, b, target]) => ({ size, a, b, target })));
  // Schwer – Mittel with 200 games (REQ-N6.09).
  const pairs = await each(pairSpecs, async (p) => ({ s: await series(p.size, p.a, p.b, p.a === 'hard' && p.b === 'normal' ? runs * 2 : runs, [], undefined), target: p.target }));
  const hardShipyards = await each(SIZES, (size) => series(size, 'hard', 'normal', runs * 2, [], { types: ['shipyard'], sides: ['a'] }));
  const balance = await each(SIZES, (size) => series(size, 'normal', 'normal', runs * 2, [], undefined));
  const passive = await each(
    SIZES.flatMap((size) => LEVELS.map((level) => ({ size, level }))),
    (x) => series(x.size, x.level, 'passive', runs, [], undefined),
  );
  // Part 5: with vs without builds (REQ-N4.14) and with all types vs shipyards only (Leitfrage 1).
  const upgrade = await each(SIZES, (size) => series(size, 'normal', 'normal', runs * 2, ['b'], undefined));
  const shipyards = await each(SIZES, (size) => series(size, 'normal', 'normal', runs * 2, [], { types: ['shipyard'], sides: ['b'] }));
  const seconds = Math.round((Date.now() - t0) / 1000);
  const all = [...pairs.map((p) => p.s), ...hardShipyards, ...balance, ...upgrade, ...shipyards, ...passive];

  const check = (ok: boolean) => (ok ? 'erfüllt' : 'verfehlt');
  const pc = (x: number) => `${Math.round(x * 100)} %`;
  const mixRow = (s: SeriesSummary, side: 0 | 1, who: string) => {
    const m = s.upgrade.builtShare[side];
    return `| ${SIZE[s.setup.size]} | ${who}: Werft / Festung / Relais | ${pc(m.shipyard)} / ${pc(m.fortress)} / ${pc(m.relay)} | Beobachtung | – |`;
  };
  const hardVs = (size: MapSize) => pairs.find(({ s }) => s.setup.size === size && s.setup.a === 'hard' && s.setup.b === 'normal')!.s;
  const md = [
    '# KI-Leiter',
    '',
    `Datum: ${date} · Startseed ${seed} · ${runs} Partien je Paarung und Größe, ${runs * 2} für Schwer – Mittel und die Mittel-Paarungen · Limit ${MAX_MINUTES} Minuten Spielzeit · Rechenzeit ${seconds} s mit ${workers} Workern auf ${cpus().length} Kernen`,
    '',
    settingsLine,
    '',
    '## Zielwerte',
    '',
    '| Größe | Paarung | Sieg A | Ziel | Ergebnis |',
    '| --- | --- | ---: | ---: | --- |',
    ...pairs.map(({ s, target }) => `| ${SIZE[s.setup.size]} | ${LEVEL[s.setup.a]} – ${LEVEL[s.setup.b]} | ${pc(s.winRateA)} | ${pc(target)} | ${check(s.winRateA >= target)} |`),
    ...hardShipyards.map((w) => {
      const t = hardVs(w.setup.size);
      return `| ${SIZE[w.setup.size]} | Schwer – Mittel ${pc(t.winRateA)} gegen Schwer nur Werften – Mittel ${pc(w.winRateA)} | ${Math.round((t.winRateA - w.winRateA) * 100)} Punkte | höchstens 3 Punkte darunter | ${check(t.winRateA >= w.winRateA - HARD_TYPES_GAP - 1e-9)} |`;
    }),
    ...balance.map((s) => {
      const floor = DURATION_FLOOR[s.setup.size];
      return `| ${SIZE[s.setup.size]} | Mittel – Mittel: Median ${s.medianMinutes.toFixed(1).replace('.', ',')} min | – | mind. ${String(floor).replace('.', ',')} min | ${check(s.medianMinutes >= floor)} |`;
    }),
    ...balance.map((s) => `| ${SIZE[s.setup.size]} | Mittel – Mittel: Ende in 20 min | ${pc(1 - s.overLimitShare)} | 90 % | ${check(1 - s.overLimitShare >= 0.9)} |`),
    ...balance.map((s) => `| ${SIZE[s.setup.size]} | Mittel – Mittel: Startplatz 1 | ${pc(s.winRateSeatPlayer)} | 40–60 % | ${check(s.winRateSeatPlayer >= 0.4 && s.winRateSeatPlayer <= 0.6)} |`),
    ...balance.filter((s) => s.setup.size === 'l').map((s) => `| Groß | Mittel – Mittel: Entscheidung bei | ${pc(s.decisionPointMedian)} | mind. ${pc(DECISION_FLOOR_L)} | ${check(s.decisionPointMedian >= DECISION_FLOOR_L)} |`),
    ...passive.map((s) => `| ${SIZE[s.setup.size]} | ${LEVEL[s.setup.a]} – Passiv | ${pc(s.winRateA)} | 100 % | ${check(s.winRateA === 1)} |`),
    ...upgrade.map((s) => `| ${SIZE[s.setup.size]} | Mittel – Mittel ohne Ausbau | ${pc(s.winRateA)} | 60 % | ${check(s.winRateA >= 0.6)} |`),
    ...shipyards.map((s) =>
      s.setup.size === 's'
        ? `| Klein | Mittel – Mittel nur Werften | ${pc(s.winRateA)} | Beobachtung | – |`
        : `| ${SIZE[s.setup.size]} | Mittel – Mittel nur Werften | ${pc(s.winRateA)} | 55 % | ${check(s.winRateA >= 0.55)} |`,
    ),
    '',
    '## Zielwerte Typen (REQ-N6.09)',
    '',
    '| Größe | Prüfung | Wert | Ziel | Ergebnis |',
    '| --- | --- | ---: | ---: | --- |',
    ...passive.map((s) => {
      const level = s.upgrade.capitalMaxMedian[0];
      // E75: Leicht on Klein at least level 1.
      const floor = s.setup.a === 'easy' && s.setup.size === 's' ? 1 : 2;
      return `| ${SIZE[s.setup.size]} | ${LEVEL[s.setup.a]} – Passiv: höchste Stufe des Hauptplaneten (Median) | ${level ?? '–'} | mind. ${floor} | ${check((level ?? 0) >= floor)} |`;
    }),
    ...balance.filter((s) => s.setup.size !== 's').flatMap((s) => [mixRow(s, 0, 'Mittel – Mittel, Seite A'), mixRow(s, 1, 'Mittel – Mittel, Seite B')]),
    ...pairs.filter(({ s }) => s.setup.a === 'hard' && s.setup.b === 'normal' && s.setup.size !== 's').map(({ s }) => mixRow(s, 0, 'Schwer – Mittel, Schwer')),
    '',
    '## Kennzahlen',
    '',
    seriesTable(all),
    '',
    '## Geländekennzahlen',
    '',
    terrainTable(all),
    '',
    '## Typkennzahlen',
    '',
    upgradeTable(all),
    '',
    '## Bauzeit, Angriffsrouten, Turm',
    '',
    buildTable(all),
    '',
    '## Hauptplanet und vorgegebene Typen',
    '',
    capitalTable(all),
    '',
    'Führungswechsel und Entscheidungszeitpunkt messen den Schneeball (Gesamtschiffe, über 10 s geglättet). Sie sind Beobachtungswerte ohne Zielwert.',
    '',
  ].join('\n');
  write(`${date}-leiter`, md, { date, seed, runs, seconds, pairs: pairs.map((p) => p.s), hardShipyards, balance, upgrade, shipyards, passive });
}

/** Tall probe (REQ-N5.19): Mittel-Tall against Mittel per size, plus two more limits on Groß. */
async function tallProbe(): Promise<void> {
  const t0 = Date.now();
  const runs = Number(opt('runs', '200'));
  const rows = [
    ...(await each(SIZES, (size) => series(size, 'normal', 'normal', runs, [], undefined, { sides: ['a'], planets: TALL_PLANETS[size] }))),
    ...(await each([5, 9], (planets) => series('l', 'normal', 'normal', runs, [], undefined, { sides: ['a'], planets }))),
  ];
  const seconds = Math.round((Date.now() - t0) / 1000);
  const md = [
    '# Tall-Probe (REQ-N5.19, Leitfrage 3)',
    '',
    `Datum: ${date} · Startseed ${seed} · ${runs} Partien je Zeile · Limit ${MAX_MINUTES} Minuten · Rechenzeit ${seconds} s`,
    '',
    settingsLine,
    '',
    'A ist Mittel im Tall-Profil: erobert nur bis zur genannten Zahl eigener Planeten (Rückeroberung bleibt erlaubt) und baut danach auf allen eigenen Planeten aus. B ist Mittel.',
    '',
    '| Größe | Grenze | Sieg Tall | Sieg Mittel | Remis | Median min | Planeten Tall Median / Höchstwert | Planeten Mittel Median | In Bauten Tall / Mittel | Hauptplanet Stufe Tall (Median) |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
    ...rows.map((s) => {
      const u = s.upgrade;
      const pc = (x: number) => `${Math.round(x * 100)} %`;
      return `| ${SIZE[s.setup.size]} | ${s.setup.tall!.planets} | ${pc(s.winRateA)} | ${pc(s.winRateB)} | ${s.draws} | ${s.medianMinutes.toFixed(1).replace('.', ',')} | ${u.planetsMedian[0] ?? '–'} / ${u.planetsMax[0].toFixed(1).replace('.', ',')} | ${u.planetsMedian[1] ?? '–'} | ${pc(u.spentShare[0])} / ${pc(u.spentShare[1])} | ${u.capitalMaxMedian[0] ?? '–'} |`;
    }),
    '',
    seriesTable(rows),
    '',
    upgradeTable(rows),
    '',
  ].join('\n');
  write(`${date}-tall`, md, { date, seed, runs, seconds, rows });
}

if (flag('ladder')) {
  await ladder();
} else if (flag('tall-probe')) {
  await tallProbe();
} else if (flag('t2')) {
  const rows = await each(SIZES, (size) => series(size, 'normal', 'normal', 20));
  console.log(seriesTable(rows));
  console.log(terrainTable(rows));
  console.log(upgradeTable(rows));
  console.log(buildTable(rows));
  console.log(capitalTable(rows));
  const bad = rows.reduce((s, r) => s + r.rejected, 0);
  if (bad > 0) {
    console.error(`${bad} ungültige KI-Befehle`);
    process.exit(1);
  }
} else {
  const size = opt('size', 'm') as MapSize;
  const [a, b] = opt('ai', 'normal,normal').split(',') as [Controller, Controller];
  const s = await series(size, a, b, Number(opt('runs', '100')));
  const name = opt('name', '');
  write(`${date}-${size}-${a}-${b}${name ? `-${name}` : ''}`, seriesReport(s, date, settingsLine), { settings: settingsLine, ...s });
}
