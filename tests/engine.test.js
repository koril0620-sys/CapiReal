import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate, newGame, engineTick, snapshot, restore, setS, hooks } from '../src/engine.js';
import * as E from '../src/engine.js';

const base = { diff: 'basic', contract: 'none', adv: 'analyst', alloc: { q: 5, b: 5 } };

test('같은 시장 번호면 결과가 같고, 다르면 달라진다', () => {
  const a = simulate({ ...base, seed: 4242 }, null), b = simulate({ ...base, seed: 4242 }, null), c = simulate({ ...base, seed: 4243 }, null);
  assert.deepEqual(a.rows, b.rows);
  assert.notDeepEqual(a.rows, c.rows);
});

test('12개월을 버티면 클리어, 등급은 S~D', () => {
  const r = simulate({ ...base, seed: 7 }, null);
  assert.equal(r.ended, 'clear'); assert.equal(r.months, 12); assert.match(r.grade, /^[SABCD]$/);
});

test('원가 이하로 팔며 대출을 계속 받으면 월말에 파산한다', () => {
  for (let s = 1; s <= 10; s++) {
    const r = simulate({ ...base, seed: s }, { day(S, a) { a.setPrice(8000); a.borrow(); } });
    assert.equal(r.ended, 'bankrupt'); assert.equal(r.grade, 'F'); assert.ok(r.months < 12);
  }
});

test('새 경쟁사는 판마다 2곳 들어오고 거리는 최대 4곳', () => {
  for (let s = 1; s <= 30; s++) {
    const r = simulate({ ...base, seed: s * 7 }, null);
    assert.equal(r.entries.length, 2);
    assert.ok(Math.max(...r.rows.map(x => x[6])) <= 4);
  }
});

test('경기 국면은 다섯 가지가 모두 나온다', () => {
  const seen = new Set();
  for (let s = 1; s <= 60; s++) for (const row of simulate({ ...base, seed: s }, null).rows) seen.add(row[4]);
  assert.equal(seen.size, 5);
});

test('저장한 판을 복원하면 이어서 똑같이 진행된다', () => {
  const saved = hooks.day; hooks.day = undefined;
  newGame({ ...base, seed: 99 });
  for (let i = 0; i < 4 * 5 * 4 + 3; i++) { if (E.S.event) E.resolveEvent(0, false); engineTick(); }   // 4월 초 (새 경쟁사 시기 근처)
  const snap = snapshot();
  const run = () => { const out = []; for (let i = 0; i < 4 * 5 * 6; i++) { if (E.S.event) E.resolveEvent(0, false); if (E.S.ended) break; engineTick(); } out.push(E.S.g, E.S.me.cash, E.S.rivals.map(r => r && r.name + ':' + Math.round(r.cash || 0)).join(',')); return out; };
  const a = run();
  setS(restore(snap));
  assert.ok(E.S.main && E.S.rivals.includes(E.S.main) || E.S.gone.includes(E.S.main));
  const b = run();
  assert.deepEqual(a, b);
  hooks.day = saved; setS(null);
});

test('망가진 저장 데이터는 거부한다', () => {
  assert.throws(() => restore('{"v":1}'));
  assert.throws(() => restore('not json'));
});
