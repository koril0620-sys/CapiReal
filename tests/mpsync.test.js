// 방장이 계산한 거리 상태가 다른 사장님 화면에 그대로 옮겨지는지
import test from 'node:test';
import assert from 'node:assert/strict';
import { mpNewGame, engineTick, act, alive, pv, hooks, S, DPM, PEVENTS } from '../src/engine.js';
import { makeTracker, makeFrame, makeFull, clientFromFull, applyFrame, FRAME_WIN } from '../src/mpsync.js';

const quiet = () => { for (const k of Object.keys(hooks)) hooks[k] = () => {}; };
const P3 = [{ key: 'a', nick: '가나' }, { key: 'b', nick: '다라' }, { key: 'c', nick: '마바' }];
const cfg = { diff: 'hard', adv: 'analyst', contract: 'none', seed: 21, alloc: { q: 0, b: 0 }, noSave: true, baseline: false };
const wire = o => JSON.parse(JSON.stringify(o));   // 네트워크를 지나간 것처럼
const tickOnce = () => { for (const k of alive()) if (pv(k).event && k !== 'b') act(k, 'resolve', [PEVENTS[pv(k).event.key].def]); engineTick(); };
const same = (C, k) => {
  const P = pv(k);
  assert.deepEqual(C.me, wire(P.me)); assert.deepEqual(C.months, wire(P.months)); assert.deepEqual(C.log, wire(P.log));
  assert.deepEqual(C.days, wire(P.days)); assert.deepEqual(C.event, wire(P.event)); assert.equal(C.g, S.g); assert.equal(C.phase, S.phase);
  assert.deepEqual(C.rivals.map(r => r && r.cash), S.rivals.map(r => r && r.cash));
};

test('프레임만 받아도 내 가게 화면이 방장 계산과 같다', () => {
  quiet(); mpNewGame(cfg, P3, 'a');
  const tr = makeTracker();
  const C = clientFromFull(wire(makeFull('b', tr)), 'b');
  let banners = 0, events = 0;
  for (let i = 0; i < DPM * 4 * 3; i++) {
    tickOnce();
    const o = applyFrame(C, wire(makeFrame(tr, [{ t: 'me', buy: true, seg: 0 }, { t: 'p:b', buy: false, seg: 1 }])), 'b');
    assert.equal(o.need, false);
    if (o.banner) banners++; if (o.event) events++;
    if (i === 3) assert.deepEqual(o.spawn.map(x => x.t), ['p:a', 'me'], '손님 그림: 방장 가게는 p:a, 내 가게는 me');
  }
  same(C, 'b');
  assert.equal(banners, 3, '결산 창은 달마다 한 번');
  assert.ok(C.rank.length === 3 && C.players.a.me.price === 12000);
  assert.ok(C.main && C.main.ceo && C.main.ceo.lines, '경쟁사 대사·초상화를 다시 잇는다');
  assert.ok(!('carry' in C && Object.keys(C.carry).length), '손님 배분 난수 상태는 보내지 않는다');
});

test('다른 사람 장부는 오지 않는다', () => {
  quiet(); mpNewGame(cfg, P3, 'a');
  act('c', 'borrow');
  const full = makeFull('b', makeTracker());
  assert.equal(full.me.me.debt, 0);
  assert.ok(!JSON.stringify(full).includes('"debt":10000000'), '전체 받기에 c의 대출이 없다');
  for (const r of full.rank) assert.deepEqual(Object.keys(r).sort(), ['B', 'Q', 'ended', 'ev', 'face', 'key', 'm', 'nick', 'price', 'share', 'value'].sort());
});

test('몇 프레임 놓쳐도 이어 붙고, 너무 많이 놓치면 전체를 다시 받는다', () => {
  quiet(); mpNewGame(cfg, P3, 'a');
  const tr = makeTracker();
  const C = clientFromFull(wire(makeFull('c', tr)), 'c');
  for (let i = 0; i < 40; i++) { tickOnce(); const f = makeFrame(tr); if (i % 4 === 3) assert.equal(applyFrame(C, wire(f), 'c').need, false); }
  same(C, 'c');
  for (let i = 0; i < FRAME_WIN + 30; i++) { tickOnce(); makeFrame(tr); }
  tickOnce();
  const o = applyFrame(C, wire(makeFrame(tr)), 'c');
  if (o.need) { const C2 = clientFromFull(wire(makeFull('c', tr)), 'c'); same(C2, 'c'); }
  else same(C, 'c');   // 놓친 동안 기록이 안 늘었으면 그대로 이어진다
  // 오래된 프레임·남의 프레임은 무시
  const seq = C.seq; assert.equal(applyFrame(C, { t: 'f', seq: 1 }, 'c').need, false); assert.equal(C.seq, seq);
});

test('손님 화면에서는 남의 가게를 계산하지 않는다', async () => {
  quiet(); mpNewGame(cfg, P3, 'a');
  const C = clientFromFull(wire(makeFull('b', makeTracker())), 'b');
  const { setS, withP, rivalPrice, openCount } = await import('../src/engine.js');
  setS(C);
  assert.equal(withP('a', () => 1), undefined); assert.equal(withP('b', () => 2), 2);
  assert.equal(openCount(), 4, '플레이어 3 + 뉴웨이브');
  assert.ok(rivalPrice() > 0);
});

test('손님 화면의 결정은 내 화면에 먼저 보이고 방장에게 간다', async () => {
  const E = await import('../src/engine.js');
  quiet(); mpNewGame(cfg, P3, 'a');
  const host = E.S, C = clientFromFull(wire(makeFull('b', makeTracker())), 'b');
  const sent = []; hooks.act = (name, args) => sent.push([name, args]);
  E.setS(C);
  E.setPrice(11000, true); assert.equal(C.me.price, 11000);
  assert.equal(E.borrow(), null); assert.equal(C.me.debt, 10000000);
  assert.equal(E.repay(), null); assert.equal(C.me.debt, 0);
  assert.match(E.repay(), /갚을 대출이 없다/);   // 실패한 결정은 보내지 않는다
  E.setS(host);
  assert.deepEqual(sent.map(x => x[0]), ['setPrice', 'borrow', 'repay']);
  hooks.act = () => {};
  // 방장이 받은 결정을 그대로 처리하면 같은 결과
  for (const [n, a] of sent) act('b', n, a);
  assert.equal(pv('b').me.price, 11000); assert.equal(pv('b').me.debt, 0); assert.equal(pv('b').decisions.length, 3);
});
