import { defaultConfig, type GameConfig } from '../src/config';
import { runSeries } from '../src/game/series';
const space = Number(process.argv[2] ?? '0.4');
const runs = Number(process.argv[3] ?? '40');
const c: GameConfig = JSON.parse(JSON.stringify(defaultConfig));
c.routes.spaceFactor = space;
const out: string[] = [];
const t0 = Date.now();
for (const size of ['s', 'm', 'l'] as const) {
  const r = (a: 'hard' | 'normal' | 'easy', b: 'hard' | 'normal' | 'easy') => runSeries({ size, a, b, runs, seed: 11, maxMinutes: 20 }, c).summary;
  const he = r('hard', 'easy'), ne = r('normal', 'easy'), hn = r('hard', 'normal'), nn = r('normal', 'normal');
  const p = (x: number) => Math.round(x * 100);
  out.push(`${size}: HE ${p(he.winRateA)} NE ${p(ne.winRateA)} HN ${p(hn.winRateA)} | NN ${nn.medianMinutes.toFixed(1)}m >20:${p(nn.overLimitShare)} | front H/E ${p(he.frontShare[0])}/${p(he.frontShare[1])} space H/E ${p(he.spaceSendShare[0])}/${p(he.spaceSendShare[1])} waste N ${p(nn.wastedShare[0])}`);
}
console.log(`space ${space} (${Math.round((Date.now() - t0) / 1000)} s)\n` + out.join('\n'));
