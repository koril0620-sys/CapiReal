// 밸런스 회귀 테스트: 규칙을 바꿨을 때 '한 가지 버튼만 누르면 이기는' 상태로 돌아가지 않는지 본다
import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../src/engine.js';
import { STRATEGIES, DIFFS, runMany } from './strategies.js';

const seeds = 30, R = {};
for (const diff of DIFFS) { R[diff] = {}; for (const [k, st] of Object.entries(STRATEGIES)) R[diff][k] = runMany(simulate, { diff, strategy: st, seeds }); }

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
