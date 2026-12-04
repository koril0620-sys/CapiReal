// 밸런스 표: npm run balance  (전략 × 난도, 시장 60개씩)
import { simulate } from '../src/engine.js';
import { STRATEGIES, ONE_BUTTON, DIFFS, runMany } from './strategies.js';
const seeds = +(process.argv[2] || 60);
for (const diff of DIFFS) {
  console.log(`\n[${diff}]  전략          S  A  B  C  D  F   평균 이익  기준선 대비  폐업/판`);
  for (const [k, st] of Object.entries({ ...STRATEGIES, ...ONE_BUTTON })) {
    const r = runMany(simulate, { diff, strategy: st, seeds }), g = r.grades;
    console.log(`          ${k.padEnd(10)} ${[g.S, g.A, g.B, g.C, g.D, g.F].map(x => String(x).padStart(2)).join(' ')}   ${String(r.avgGain).padStart(6)}만 ${String(r.avgEdge).padStart(7)}만   ${r.closedPerRun.toFixed(2)}`);
  }
}
