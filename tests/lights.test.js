import test from 'node:test';
import assert from 'node:assert/strict';
import { lightOn, stepLight, litShown, SHUT_AT, HOURS_POP } from '../src/lights.js';
import { HOURS } from '../src/engine.js';

test('영업시간마다 불 끄는 시각: 단축 < 기본 < 연장', () => {
  assert.ok(SHUT_AT.short < SHUT_AT.normal && SHUT_AT.normal < SHUT_AT.long);
  for (const k of Object.keys(HOURS)) { assert.ok(k in SHUT_AT, k); assert.ok(HOURS_POP[k], k); }
});
test('낮에는 영업시간과 관계없이 모두 불이 켜져 있다', () => {
  for (const h of ['short', 'normal', 'long']) for (const f of [0.05, 0.25, 0.45, 0.55]) assert.equal(lightOn(h, f), true, `${h} ${f}`);
});
test('밤이 깊으면 단축은 꺼지고 연장은 켜져 있다', () => {
  assert.equal(lightOn('short', 0.7), false);
  assert.equal(lightOn('normal', 0.7), true);
  assert.equal(lightOn('normal', 0.95), false);
  assert.equal(lightOn('long', 0.95), true);
  assert.equal(lightOn('long', 0.999), true);
  assert.equal(lightOn('unknown', 0.95), false);   // 모르는 값은 기본 영업처럼
});
test('불 밝기는 0~1 안에서 켜지고 꺼진다', () => {
  let v = 0; for (let i = 0; i < 60; i++) v = stepLight(v, true, 1 / 60); assert.equal(v, 1);
  for (let i = 0; i < 60; i++) v = stepLight(v, false, 1 / 60); assert.equal(v, 0);
  assert.equal(litShown(1, 3), 1); assert.equal(litShown(0, 3), 0);
  const mid = litShown(0.5, 3); assert.ok(mid > 0 && mid <= 0.5);
});
