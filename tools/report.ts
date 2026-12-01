import type { SeriesSummary } from '../src/game/series';

const pct = (x: number) => `${Math.round(x * 100)} %`;
const min = (x: number) => x.toFixed(1).replace('.', ',');
export const LEVEL: Record<string, string> = { easy: 'Leicht', normal: 'Mittel', hard: 'Schwer', passive: 'Passiv' };
export const SIZE: Record<string, string> = { s: 'Klein', m: 'Mittel', l: 'Groß' };

export function pairing(s: SeriesSummary): string {
  const tag = (side: 'a' | 'b') => (s.setup.noUpgrade?.includes(side) ? ' ohne Ausbau' : '');
  return `${LEVEL[s.setup.a]}${tag('a')} – ${LEVEL[s.setup.b]}${tag('b')}`;
}

/** Markdown table of series summaries. */
export function seriesTable(rows: readonly SeriesSummary[]): string {
  const head =
    '| Größe | Paarung | Partien | Sieg A | Sieg B | Remis | Sieg Startplatz 1 | Median min | P90 min | > Limit | Besitzwechsel/min | Führungswechsel | Entscheidung bei | Ungültige Befehle |\n' +
    '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |';
  const lines = rows.map(
    (s) =>
      `| ${SIZE[s.setup.size]} | ${pairing(s)} | ${s.games} | ${pct(s.winRateA)} | ${pct(s.winRateB)} | ${s.draws} | ${pct(s.winRateSeatPlayer)} | ${min(s.medianMinutes)} | ${min(s.p90Minutes)} | ${pct(s.overLimitShare)} | ${min(s.capturesPerMinute)} | ${min(s.leadChangesMean)} | ${pct(s.decisionPointMedian)} | ${s.rejected} |`,
  );
  return [head, ...lines].join('\n');
}

/** Terrain figures (REQ-N3.11); values for A / B where per controller. */
export function terrainTable(rows: readonly SeriesSummary[]): string {
  const ab = ([a, b]: [number, number]) => `${pct(a)} / ${pct(b)}`;
  const head =
    '| Größe | Paarung | Sendungen durch Raum A / B | Schiffe durch Raum A / B | Schiffe an der Gegnergrenze A / B | Verfallene Produktion A / B | Gefechte auf Routen/min | Besitzwechsel an Engpässen/min |\n' +
    '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |';
  const lines = rows.map(
    (s) =>
      `| ${SIZE[s.setup.size]} | ${pairing(s)} | ${ab(s.spaceSendShare)} | ${ab(s.spaceShipShare)} | ${ab(s.frontShare)} | ${ab(s.wastedShare)} | ${min(s.routeBattlesPerMinute)} | ${min(s.chokeCapturesPerMinute)} |`,
  );
  return [head, ...lines].join('\n');
}

/** Upgrade figures (REQ-N4.06); values for A / B. */
export function upgradeTable(rows: readonly SeriesSummary[]): string {
  const ab = ([a, b]: [number, number], f: (x: number) => string) => `${f(a)} / ${f(b)}`;
  const sec = (x: number | null) => (x === null ? '–' : `${Math.round(x)} s`);
  const head =
    '| Größe | Paarung | In Ausbau A / B | Bauten/min begonnen A / B | fertig A / B | abgebrochen A / B | Mittlere Stufe A / B | Stufen je Partie (Median) A / B | Hauptstadt A / B | Zeitpunkt (Median) A / B | auf Startplanet A / B | Größe A / B | an Gegnergrenze A / B | verloren A / B | Stufen verloren / übernommen pro min | Sieg erste Hauptstadt |\n' +
    '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |';
  const lines = rows.map((s) => {
    const u = s.upgrade;
    return `| ${SIZE[s.setup.size]} | ${pairing(s)} | ${ab(u.spentShare, pct)} | ${ab(u.startedPerMinute, min)} | ${ab(u.completedPerMinute, min)} | ${ab(u.abortedPerMinute, min)} | ${ab(u.meanLevel, (x) => x.toFixed(2).replace('.', ','))} | ${ab(u.levelsBuiltMedian, String)} | ${ab(u.capitalShare, pct)} | ${sec(u.capitalMedianAt[0])} / ${sec(u.capitalMedianAt[1])} | ${ab(u.capitalOnStartShare, pct)} | ${ab(u.capitalMeanSize, (x) => x.toFixed(1).replace('.', ','))} | ${ab(u.capitalAtBorderShare, pct)} | ${ab(u.capitalLostShare, pct)} | ${min(u.levelsLostPerMinute)} / ${min(u.levelsTakenPerMinute)} | ${u.firstCapitalWinRate === null ? '–' : pct(u.firstCapitalWinRate)} |`;
  });
  return [head, ...lines].join('\n');
}

export function seriesReport(s: SeriesSummary, date: string, settings = ''): string {
  return [
    `# Bot-Lauf ${SIZE[s.setup.size]}: ${pairing(s)}`,
    '',
    `Datum: ${date} · Startseed ${s.setup.seed} · ${s.games} Partien · Limit ${s.setup.maxMinutes} Minuten Spielzeit`,
    '',
    ...(settings ? [settings, ''] : []),
    'A ist die erstgenannte Stufe. Die Startplätze wechseln je Partie; „Sieg Startplatz 1“ ist die Siegquote des ersten Startplatzes.',
    '',
    seriesTable([s]),
    '',
    terrainTable([s]),
    '',
    upgradeTable([s]),
    '',
  ].join('\n');
}
