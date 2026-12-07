// 멀티플레이 공유 시장: 한 거리에서 같은 손님을 나눠 갖는 엔진 (방장 브라우저가 계산)
import test from 'node:test';
import assert from 'node:assert/strict';
import { mpNewGame, engineTick, act, alive, pv, withP, mpRetire, mpSnap, snapshot, restore, setS, hooks, S, DPM, MONTHS, PEVENTS, simulate, newGame } from '../src/engine.js';

const quiet = () => { for (const k of Object.keys(hooks)) hooks[k] = () => {}; };
const P3 = [{ key: 'a', nick: '가나', alloc: { q: 0, b: 0 } }, { key: 'b', nick: '다라', alloc: { q: 0, b: 0 } }, { key: 'c', nick: '마바', alloc: { q: 0, b: 0 } }];
const cfg = (seed = 42, diff = 'hard') => ({ diff, adv: 'analyst', contract: 'none', seed, alloc: { q: 0, b: 0 }, noSave: true, baseline: false });
// 결정 창은 기본 선택지로 바로 처리하고, 정해진 날 수만큼 돈다
function run(days, each) {
  let guard = 0;
  while (!S.over && S.g < days && guard++ < 100000) {
    for (const k of alive()) if (pv(k).event) act(k, 'resolve', [PEVENTS[pv(k).event.key].def]);
    if (each && S.tick === 0) each();
    engineTick();
  }
}

test('같은 거리: 손님 수는 하나. 각자 판 개수 + 남이 판 개수 = 거리 전체', () => {
  quiet(); mpNewGame(cfg(), P3, 'a');
  run(DPM);   // 1월 결산까지
  const rows = S.order.map(k => pv(k).months[0]);
  for (const r of rows) assert.ok(r, '1월 결산이 있다');
  // 거리 전체 판매량·방문자는 모두에게 같다
  assert.equal(new Set(rows.map(r => Math.round(r.units))).size, 1);
  assert.equal(new Set(rows.map(r => Math.round(r.visitors))).size, 1);
  // 세 사람 점유율 합은 1보다 작다 (뉴웨이브 몫이 있다)
  const sum = rows.reduce((s, r) => s + r.share, 0);
  assert.ok(sum > 0.3 && sum < 1, `플레이어 점유율 합 ${sum}`);
  assert.equal(S.phase, rows[0].next);
  assert.ok(rows.every(r => r.players && r.players.length === 3), '결산에 모두의 요약이 붙는다');
});

test('싸게 판 플레이어가 다른 플레이어 손님을 가져간다', () => {
  const units = cheap => {
    quiet(); mpNewGame(cfg(7), P3, 'a');
    if (cheap) act('b', 'setPrice', [10000]);
    run(DPM);
    return Object.fromEntries(S.order.map(k => [k, pv(k).months[0].units * pv(k).months[0].share]));
  };
  const base = units(false), cut = units(true);
  assert.ok(cut.b > base.b * 1.05, `b가 더 판다 ${Math.round(base.b)} → ${Math.round(cut.b)}`);
  assert.ok(cut.a < base.a && cut.c < base.c, `a·c는 덜 판다 a ${Math.round(base.a)}→${Math.round(cut.a)} c ${Math.round(base.c)}→${Math.round(cut.c)}`);
});

test('행동은 그 플레이어 가게에만 (돈·기록·결정)', () => {
  quiet(); mpNewGame(cfg(), P3, 'a');
  const cashA = S.me.cash, logA = S.log.length;
  assert.equal(act('b', 'borrow'), null);
  assert.equal(S.cur, 'a'); assert.equal(S.me.cash, cashA); assert.equal(S.me.debt, 0);
  assert.equal(pv('b').me.debt, 10000000); assert.equal(pv('b').decisions.length, 1);
  assert.equal(S.log.length, logA, '남의 대출 소식은 내 기록에 없다');
  assert.equal(act('c', 'invest', ['q']), null);
  assert.ok(pv('c').pendMe.some(p => p.kind === 'q')); assert.ok(!S.pending.some(p => p.who === 'me'), '내 투자 목록에 남의 투자가 섞이지 않는다');
  // 허용되지 않은 행동·이상한 값은 거절
  assert.match(act('b', 'endGame'), /할 수 없는/);
  assert.match(act('b', '__proto__'), /할 수 없는/);
  assert.match(act('b', 'invest', ['money']), /없는 투자/);
  assert.match(act('zz', 'borrow'), /없는 플레이어/);
  assert.match(act('b', 'setPrice', ['abc']), /가격/);
  act('b', 'setPrice', [999999, true]); assert.equal(pv('b').me.price, 20000, '가격은 범위 안으로');
  assert.match(act('b', 'resolve', [0]), /지난 결정/);
});

test('경기·외부 충격·경쟁사는 모두가 같이 겪는다', () => {
  quiet(); mpNewGame(cfg(3), P3, 'a');
  run(MONTHS * DPM);
  const phases = S.order.map(k => pv(k).months.map(r => r.phase).join(','));
  assert.equal(new Set(phases).size, 1);
  const shocks = S.order.map(k => pv(k).log.filter(l => l.text.startsWith('[경제 뉴스]')).length);
  assert.equal(new Set(shocks).size, 1);
  assert.ok(S.over, '12월 결산 뒤 끝난다');
  for (const k of S.order) assert.ok(['clear', 'bankrupt'].includes(pv(k).ended));
});

test('4명이면 새 경쟁사 없이 뉴웨이브만', () => {
  quiet(); mpNewGame(cfg(5), [...P3, { key: 'd', nick: '사아' }], 'a');
  run(MONTHS * DPM);
  assert.equal(S.rivals.length, 1); assert.equal(S.entries.length, 0);
  quiet(); mpNewGame(cfg(5), P3.slice(0, 2), 'a');
  run(MONTHS * DPM);
  assert.ok(S.rivals.length >= 2, '2명이면 새 가게가 들어온다');
});

test('같은 시드·같은 결정이면 같은 결과 (방장이 바뀌어도 이어서 계산 가능)', () => {
  const play = () => { quiet(); mpNewGame(cfg(11), P3, 'a'); run(DPM * 3, () => { if (S.g === 2) act('c', 'setPrice', [11000]); if (S.g === 6) act('b', 'invest', ['mkt']); }); return S.order.map(k => Math.round(pv(k).me.cash)).join(); };
  assert.equal(play(), play());
  // 저장 → 복원 → 이어서 돌려도 같다
  quiet(); mpNewGame(cfg(11), P3, 'a'); run(DPM);
  const snap = snapshot();
  run(DPM * 2);
  const want = S.order.map(k => Math.round(pv(k).me.cash)).join();
  setS(restore(snap)); run(DPM * 2);
  assert.equal(S.order.map(k => Math.round(pv(k).me.cash)).join(), want);
});

test('기권한 가게는 문을 닫고 손님은 남은 가게가 나눈다', () => {
  quiet(); mpNewGame(cfg(9), P3, 'a');
  run(3);
  mpRetire('b');
  assert.deepEqual(alive(), ['a', 'c']);
  const before = pv('b').me.cash;
  run(DPM * 2);
  assert.equal(pv('b').me.cash, before, '닫은 가게 장부는 멈춘다');
  assert.equal(pv('b').months.length, 0);
  assert.equal(pv('a').months.length, 2);
  assert.ok(pv('a').log.some(l => l.text.includes('다라의 가게가 문을 닫았다')));
  mpRetire('a'); mpRetire('c'); assert.ok(S.over);
});

test('순위판 요약: 모두에게 보여도 되는 값만', () => {
  quiet(); mpNewGame(cfg(), P3, 'b');
  assert.equal(S.cur, 'b');
  run(DPM);
  const s = mpSnap();
  assert.deepEqual(s.map(x => x.key), ['a', 'b', 'c']);
  for (const x of s) { assert.ok(Number.isFinite(x.value)); assert.equal(x.months, 1); assert.equal(x.log, undefined); }
  assert.equal(S.cur, 'b', '요약을 만들어도 화면 주인은 그대로');
});

test('혼자 하기는 멀티 코드를 타지 않는다', () => {
  quiet(); newGame(cfg());
  assert.equal(S.players, undefined);
  const r = simulate(cfg(42, 'basic'), null);
  assert.equal(r.months, MONTHS);
  // withP는 혼자 하기에서 그냥 실행
  quiet(); newGame(cfg()); assert.equal(withP('x', () => 5), 5);
});

test('등급 기준: 같은 거리에서 모두가 아무것도 안 했을 때의 이익 (각자 따로)', async () => {
  const { evaluate } = await import('../src/engine.js');
  quiet(); const t0 = Date.now();
  mpNewGame({ ...cfg(13), baseline: undefined }, P3, 'a');
  const ms = Date.now() - t0;
  for (const k of S.order) assert.ok(Number.isFinite(pv(k).baseGain), k + ' 기준 이익');
  assert.ok(ms < 1500, `시작이 오래 걸리지 않는다 (${ms}ms)`);
  assert.equal(S.g, 0, '기준을 돌린 뒤 진짜 판은 1월 1일차부터');
  // 모두 아무것도 안 하면(결정 창도 그냥 두면) 기준과 같다
  let guard = 0; while (!S.over && guard++ < 20000) engineTick();
  for (const k of S.order) withP(k, () => { const r = evaluate(); assert.ok(Math.abs(r.edge) < 1, `${k} edge ${r.edge}`); });
});

test('온라인 리뷰: 품질이 같은 플레이어 가게는 자리 순서와 관계없이 모두 브랜드 +5', async () => {
  const { runScheduled } = await import('../src/engine.js');
  quiet(); mpNewGame(cfg(), P3, 'b');
  for (const r of S.rivals) r.Q = 1;
  pv('a').me.Q = 6; pv('b').me.Q = 6; pv('c').me.Q = 5;
  const before = Object.fromEntries(S.order.map(k => [k, pv(k).me.B]));
  runScheduled({ kind: 'review' });
  assert.equal(pv('a').me.B - before.a, 5);
  assert.equal(pv('b').me.B - before.b, 5, '화면 주인이 아니고 첫 자리도 아니지만 품질이 같으면 받는다');
  assert.equal(pv('c').me.B - before.c, 0);
  // 경쟁사가 더 높으면 경쟁사가 받는다
  quiet(); mpNewGame(cfg(), P3, 'a');
  const rv = S.rivals.find(r => r.state === 'open'); rv.Q = 9; const rb = rv.B;
  const b0 = pv('a').me.B; runScheduled({ kind: 'review' });
  assert.equal(rv.B - rb, 5); assert.equal(pv('a').me.B, b0);
});
