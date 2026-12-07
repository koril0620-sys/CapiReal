// 결정 이벤트 선택지: 창에 보이는 확률표(odds)와 실제 결과가 같은 표에서 나오는지, 도박 선택지가 제대로 붙었는지
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/engine.js';

const base = { diff: 'basic', contract: 'none', adv: 'analyst', alloc: { q: 5, b: 5 } };
const fresh = (seed = 4242) => { E.newGame({ ...base, seed }); return E.S; };
const all = () => Object.entries(E.PEVENTS).flatMap(([k, ev]) => ev.options.map((o, i) => ({ k, ev, o, i })));

test('모든 선택지에 결과 미리보기가 있고, 확률표는 합이 1이다', () => {
  fresh();
  for (const { k, o } of all()) {
    assert.ok(o.odds || o.sure, `${k}: ${o.label}`);
    if (o.odds) {
      const sum = o.odds.reduce((a, r) => a + r[0], 0);
      assert.ok(Math.abs(sum - 1) < 1e-9, `${k}: ${o.label} 합 ${sum}`);
      for (const [p, txt, tone] of o.odds) assert.ok(p > 0 && txt && [1, 0, -1].includes(tone), `${k}: ${o.label}`);
    }
  }
});

test('도박 선택지: 10개 이벤트에 있고, 기본 선택지가 아니며, 성공 확률이 절반 미만이다', () => {
  fresh();
  const g = all().filter(x => x.o.gamble);
  assert.equal(new Set(g.map(x => x.k)).size, 10);
  for (const { k, ev, o, i } of g) {
    assert.notEqual(ev.def, i, k);
    assert.ok(o.odds && o.odds[0][0] < 0.5 && o.odds[0][2] === 1, k);
  }
});

test('roll()은 창에 보이는 확률대로 결과를 뽑는다 (시드 고정)', () => {
  fresh(77);
  const o = { odds: [[0.35, 'a', 1], [0.65, 'b', -1]] };
  let win = 0; const n = 20000;
  for (let i = 0; i < n; i++) if (E.roll(o) === 0) win++;
  assert.ok(Math.abs(win / n - 0.35) < 0.015, String(win / n));
  // 같은 시드면 같은 결과 (멀티플레이에서 모두 같은 결과를 본다)
  const seq = s => { fresh(s); return Array.from({ length: 30 }, () => E.roll(o)).join(''); };
  assert.equal(seq(5), seq(5));
});

test('도박 선택지를 고르면 성공·실패 둘 중 하나가 실제로 적용되고 결과 문구가 나온다', () => {
  const seen = { win: 0, lose: 0 };
  for (let seed = 1; seed <= 40; seed++) {
    const S = fresh(seed); S.me.cash = 50000000;
    S.event = { key: 'patent', g: S.g, ticksLeft: null };
    const before = S.me.cash, idx = E.PEVENTS.patent.options.findIndex(o => o.gamble);
    assert.equal(E.resolveEvent(idx, false), true);
    const d = S.me.cash - before;
    if (d === -3000000 + 15000000) seen.win++; else if (d === -3000000 - 8000000) seen.lose++; else assert.fail(String(d));
    assert.equal(S.event, null);
  }
  assert.ok(seen.win > 0 && seen.lose > 0, JSON.stringify(seen));
});

test('현금이 모자라면 도박 선택지는 고를 수 없다', () => {
  const S = fresh(); S.me.cash = 1000000;
  S.event = { key: 'automation', g: S.g, ticksLeft: null };
  const idx = E.PEVENTS.automation.options.findIndex(o => o.gamble);
  assert.equal(E.resolveEvent(idx, false), false);
  assert.ok(S.event);
});

test('공세 대응의 끝장 가격전: 이기면 상대 공세가 곧 끝나고, 지면 5일간 판매가 −25%', () => {
  let win = 0, lose = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const S = fresh(seed); E.startAttack(S.main, 0.85, 6, '할인 15%');
    const idx = E.PEVENTS.counter.options.findIndex(o => o.gamble);
    E.resolveEvent(idx, false);
    const war = S.effects.find(e => e.key === 'priceWar');
    if (war) { lose++; assert.equal(war.priceMul, 0.75); assert.equal(S.main.attackLeft, 6); }
    else { win++; assert.equal(S.main.attackLeft, 1); assert.ok(S.effects.some(e => e.key === 'priceWarWin')); }
  }
  assert.ok(win > 0 && lose > 0);
});

test('부정 선택지(서류 부풀리기)는 기대 현금이 손해다', () => {
  const o = E.PEVENTS.subsidy.options.find(x => x.gamble);
  const cash = [10000000, 0, -10000000];
  const ev = o.odds.reduce((s, [p], i) => s + p * cash[i], 0) - o.cost;
  assert.ok(ev < -2000000, `기대 현금 ${ev}`);
});
