import type { SeriesSummary } from '../src/game/series';

const pct = (x: number) => `${Math.round(x * 100)} %`;
const min = (x: number) => x.toFixed(1).replace('.', ',');
export const LEVEL: Record<string, string> = { easy: 'Leicht', normal: 'Mittel', hard: 'Schwer', passive: 'Passiv' };
export const SIZE: Record<string, string> = { s: 'Klein', m: 'Mittel', l: 'Groß' };

export function pairing(s: SeriesSummary): string {
  const tag = (side: 'a' | 'b') =>
    s.setup.noUpgrade?.includes(side)
      ? ' ohne Ausbau'
      : s.setup.typesOnly?.sides.includes(side)
        ? ' nur Werften'
        : s.setup.tall?.sides.includes(side)
          ? ` tall (${s.setup.tall.planets} Planeten)`
          : '';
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

/** Type figures (REQ-N5.10); values for A / B. */
export function upgradeTable(rows: readonly SeriesSummary[]): string {
  const ab = ([a, b]: [number, number], f: (x: number) => string) => `${f(a)} / ${f(b)}`;
  const opt = (x: number | null, f: (x: number) => string = String) => (x === null ? '–' : f(x));
  const abOpt = ([a, b]: [number | null, number | null], f: (x: number) => string = String) => `${opt(a, f)} / ${opt(b, f)}`;
  const mix = (m: Record<string, number>) => `${pct(m.shipyard)} W · ${pct(m.fortress)} F · ${pct(m.relay)} R`;
  const fac = (x: number) => `×${x.toFixed(2).replace('.', ',')}`;
  const head =
    '| Größe | Paarung | In Bauten A / B | Bauten/min A / B | Typen gebaut je Partie A / B | Typmix gebaut A | Typmix gebaut B | Typmix erobert A | Typwechsel/min A / B | Turmtreffer/min A / B | Verluste an Festungen A / B | Flugstrecke mit Relais A / B | Planeten Median A / B | Planeten Höchstwert A / B | Aufschlag Median A / B |\n' +
    '| --- | --- | ---: | ---: | ---: | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |';
  const lines = rows.map((s) => {
    const u = s.upgrade;
    return `| ${SIZE[s.setup.size]} | ${pairing(s)} | ${ab(u.spentShare, pct)} | ${ab(u.startedPerMinute, min)} | ${ab(u.builtCount, min)} | ${mix(u.builtShare[0])} | ${mix(u.builtShare[1])} | ${mix(u.capturedShare[0])} | ${ab(u.changesPerMinute, (x) => x.toFixed(2).replace('.', ','))} | ${ab(u.towerHitsPerMinute, min)} | ${ab(u.fortressLossShare, pct)} | ${ab(u.boostedShare, pct)} | ${abOpt(u.planetsMedian)} | ${ab(u.planetsMax, min)} | ${abOpt(u.escalationMedian, fac)} |`;
  });
  return [head, ...lines].join('\n');
}

/** Build time, attack routes and tower (REQ-N6.08); values for A / B. */
export function buildTable(rows: readonly SeriesSummary[]): string {
  const ab = ([a, b]: [number, number]) => `${pct(a)} / ${pct(b)}`;
  const opt = (x: number | null) => (x === null ? '–' : x.toFixed(1).replace('.', ','));
  const head =
    '| Größe | Paarung | Spielzeit mit Bau A / B | Flugstrecke auf Angriffsrouten A / B | Turmtreffer je Festung und Minute (Median) A / B |\n' +
    '| --- | --- | ---: | ---: | ---: |';
  const lines = rows.map((s) => {
    const u = s.upgrade;
    return `| ${SIZE[s.setup.size]} | ${pairing(s)} | ${ab(u.buildBusyShare)} | ${ab(u.stagingShare)} | ${opt(u.hitsPerFortressMinute[0])} / ${opt(u.hitsPerFortressMinute[1])} |`;
  });
  return [head, ...lines].join('\n');
}

/** Capital and preset types (REQ-N5.10); values for A / B. */
export function capitalTable(rows: readonly SeriesSummary[]): string {
  const ab = ([a, b]: [number, number], f: (x: number) => string) => `${f(a)} / ${f(b)}`;
  const abOpt = ([a, b]: [number | null, number | null]) => `${a ?? '–'} / ${b ?? '–'}`;
  const head =
    '| Größe | Paarung | Hauptplanet Stufe Minute 3 A / B | Minute 8 A / B | Höchste Stufe (Median) A / B | Verlegung A / B | Verlust A / B | Neuwahlen je Partie A / B | Vorgegebene Typen erobert | erobert nach (Median) |\n' +
    '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |';
  const lines = rows.map((s) => {
    const u = s.upgrade;
    return `| ${SIZE[s.setup.size]} | ${pairing(s)} | ${abOpt(u.capitalAt3Median)} | ${abOpt(u.capitalAt8Median)} | ${abOpt(u.capitalMaxMedian)} | ${ab(u.relocatedShare, pct)} | ${ab(u.capitalLostShare, pct)} | ${ab(u.reelectionsMean, min)} | ${u.presetCapturedShare === null ? '–' : pct(u.presetCapturedShare)} | ${u.presetCaptureMedian === null ? '–' : `${Math.round(u.presetCaptureMedian)} s`} |`;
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
    buildTable([s]),
    '',
    capitalTable([s]),
    '',
  ].join('\n');
}
