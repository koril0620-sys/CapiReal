// 밸런스 회귀 테스트: 규칙을 바꿨을 때 '한 가지 버튼만 누르면 이기는' 상태로 돌아가지 않는지 본다
import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../src/engine.js';
import { STRATEGIES, ONE_BUTTON, DIFFS, runMany } from './strategies.js';

const seeds = 30, R = {};
for (const diff of DIFFS) { R[diff] = {}; for (const [k, st] of Object.entries({ ...STRATEGIES, ...ONE_BUTTON })) R[diff][k] = runMany(simulate, { diff, strategy: st, seeds }); }

test('손대지 않은 가게는 등급이 C (기준선)', () => {
  for (const d of DIFFS) assert.ok(R[d].idle.grades.C >= seeds - 1, d);
});
test('마케팅만 반복해서는 S·A가 거의 안 나온다', () => {
  for (const d of DIFFS) assert.ok(R[d].mktSpam.top <= seeds * 0.1, `${d}: ${R[d].mktSpam.top}`);
});
test('상황에 맞춰 움직이는 플레이가 한 가지만 하는 전략보다 낫다', () => {
  for (const d of DIFFS) for (const k of ['idle', 'cheap', 'premium', 'mktSpam', 'qSpam', 'allIn'])
    assert.ok(R[d].smart.avgEdge > R[d][k].avgEdge, `${d}: smart ${R[d].smart.avgEdge} vs ${k} ${R[d][k].avgEdge}`);
});
test('난도가 오를수록 같은 플레이의 이익이 줄어든다', () => {
  for (const k of ['idle', 'smart']) assert.ok(R.basic[k].avgGain > R.hard[k].avgGain && R.hard[k].avgGain > R.extreme[k].avgGain, k);
});
test('무리한 동시 투자는 대개 파산한다', () => {
  for (const d of DIFFS) assert.ok(R[d].allIn.fail >= seeds * 0.5, `${d}: ${R[d].allIn.fail}`);
});
test('경쟁사 폐업이 실제로 일어날 수 있다', () => {
  const total = DIFFS.reduce((a, d) => a + Object.values(R[d]).reduce((x, r) => x + r.closedPerRun, 0), 0);
  assert.ok(total > 0.5, String(total));
});
test('경영 선택지 버튼 하나만 켜 두는 것으로는 크게 이기지도 지지도 않는다 (기준선 ±300만)', () => {
  for (const d of DIFFS) for (const k of Object.keys(ONE_BUTTON))
    assert.ok(Math.abs(R[d][k].avgEdge) <= 300, `${d}: ${k} ${R[d][k].avgEdge}만`);
});
test('새 선택지를 상황에 맞춰 쓰면 보상이 있다', () => {
  for (const d of DIFFS) assert.ok(R[d].smartPlus.avgEdge > R[d].smart.avgEdge, `${d}: ${R[d].smartPlus.avgEdge} vs ${R[d].smart.avgEdge}`);
});
test('등급 안전장치: 돈을 벌면 최소 C, 시작 자금의 절반 넘게 잃으면 최대 C', () => {
  for (const d of DIFFS) {
    for (let i = 1; i <= 20; i++) for (const st of [STRATEGIES.smart, STRATEGIES.cheap, STRATEGIES.idle]) {
      const r = simulate({ seed: i * 31 + 7, diff: d, contract: 'none', adv: 'analyst', alloc: { q: 5, b: 5 } }, st);
      if (!r.clear) continue;
      if (r.gain > 0) assert.ok('SABC'.includes(r.grade), `${d} ${i}: +${r.gain} ${r.grade}`);
      if (r.gain < -0.5 * 30000000 * ({ basic: 1, hard: 0.8, extreme: 0.6 })[d]) assert.ok('CD'.includes(r.grade), `${d} ${i}: ${r.gain} ${r.grade}`);
    }
  }
});
test('극한은 아무것도 안 하면 크게 잃고, 잘하면 버틴다', () => {
  assert.ok(R.extreme.idle.avgGain < -500, String(R.extreme.idle.avgGain));
  assert.ok(R.extreme.smartPlus.avgGain > R.extreme.idle.avgGain + 800, String(R.extreme.smartPlus.avgGain));
});
test('난도가 오를수록 경제 충격이 잦고 나쁜 충격 비중이 크다', async () => {
  const E = await import('../src/engine.js');
  const stat = {};
  for (const d of DIFFS) {
    let n = 0, bad = 0;
    for (let i = 1; i <= 200; i++) { E.newGame({ seed: i, diff: d, contract: 'none', alloc: { q: 5, b: 5 } }); for (const it of E.S.sched) if (it.kind === 'shock') { n++; if (E.SHOCKS[it.key].bad) bad++; } }
    stat[d] = { n: n / 200, bad: bad / n };
  }
  assert.ok(stat.basic.n < stat.hard.n && stat.hard.n < stat.extreme.n, JSON.stringify(stat));
  assert.ok(stat.basic.bad < stat.extreme.bad, JSON.stringify(stat));
});
