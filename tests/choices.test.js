// 경영 선택지 6종: 공세 대응 · 판촉 · 경영 방침 · 영업시간 · 상품 구성 · 자금 조달
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/engine.js';

const base = { diff: 'basic', contract: 'none', adv: 'analyst', alloc: { q: 5, b: 5 } };
const fresh = (cfg = {}) => { E.newGame({ ...base, seed: 4242, ...cfg }); return E.S; };
const runDays = n => { for (let i = 0; i < n * E.TICKS; i++) { if (E.S.event) E.resolveEvent(E.PEVENTS[E.S.event.key].def, false); E.engineTick(); } };

test('경쟁사 공세가 시작되면 대응 카드가 뜨고, 맞대응하면 내 판매가가 같은 폭으로 내려간다', () => {
  const S = fresh();
  E.startAttack(S.main, 0.85, 5, '할인 15%');
  assert.equal(S.event.key, 'counter');
  assert.match(E.PEVENTS.counter.title, /할인 15%/);
  assert.match(E.PEVENTS.counter.options[0].label, /15%/);
  const left = S.main.attackLeft;
  E.resolveEvent(0, false);
  assert.equal(E.myPrice(), Math.round(S.me.price * 0.85));
  assert.equal(S.main.attackLeft, left - 2);
});

test('다른 결정 창이 떠 있으면 공세 대응 카드는 덮어쓰지 않는다', () => {
  const S = fresh();
  S.event = { key: 'festival', g: 0, ticksLeft: null };
  E.startAttack(S.main, 0.85, 5, '할인 15%');
  assert.equal(S.event.key, 'festival');
});

test('판촉은 한 번에 하나, 끝나고 5일 뒤에 다시 열 수 있다', () => {
  const S = fresh();
  assert.equal(E.startPromo('sale'), null);
  assert.equal(E.myPrice(), Math.round(S.me.price * 0.9));
  assert.match(E.startPromo('coupon'), /진행 중/);
  runDays(E.PROMOS.sale.days);
  assert.equal(E.promoActive(), undefined);
  assert.match(E.startPromo('coupon'), /일 뒤/);
  runDays(E.PROMO_CD);
  assert.equal(E.startPromo('coupon'), null);
});

test('3+1 묶음은 판매 1번에 원가가 1.33배 든다', () => {
  const S = fresh(); S.me.price = 10000;
  runDays(1); const before = S.mon.var / S.mon.uM;
  E.startPromo('bundle'); const v0 = S.mon.var, u0 = S.mon.uM; runDays(1);
  const during = (S.mon.var - v0) / (S.mon.uM - u0);
  assert.ok(Math.abs(during / before - 1.33) < 0.02, `${during} / ${before}`);
});

test('경영 방침은 달 중간에도 바꿀 수 있고, 고정비는 그 방침으로 영업한 날만큼 붙는다', () => {
  const S = fresh();
  assert.equal(E.setPolicy('growth'), null);
  runDays(E.DPM);
  const row = S.months[0];
  assert.ok(Math.abs(row.fixed - (E.FIXED + E.POLICIES.growth.fixed)) < 10, String(row.fixed));
  // 2월: 2일은 고객 확보, 3일은 현금 확보 → 추가 고정비가 날짜만큼 섞인다
  runDays(2);
  assert.equal(E.setPolicy('cash'), null);
  assert.equal(S.me.policy, 'cash');
  runDays(E.DPM - 2);
  const want = E.FIXED + E.POLICIES.growth.fixed * 2 / E.DPM + E.POLICIES.cash.fixed * 3 / E.DPM;
  assert.ok(Math.abs(S.months[1].fixed - want) < 10, `${S.months[1].fixed} vs ${want}`);
});

test('영업시간을 달 중간에 바꾸면 고정비가 날짜만큼 나눠 붙는다', () => {
  const S = fresh();
  runDays(2); E.setHours('long'); runDays(E.DPM - 2);
  const extra = S.months[0].fixed - E.FIXED;
  assert.ok(Math.abs(extra - E.HOURS.long.fixed * (E.DPM - 2) / E.DPM) < 10, String(extra));
});

test('상품 구성을 바꾸면 교체비가 들고 5일 동안은 다시 못 바꾼다', () => {
  const S = fresh(); const c = S.me.cash;
  assert.equal(E.setLine('premium'), null);
  assert.equal(S.me.cash, c - E.LINE_COST);
  assert.equal(E.mySegMod().quality, E.LINES.premium.seg.quality);
  assert.match(E.setLine('value'), /일 뒤/);
});

test('정책자금은 은행보다 이자가 싸고 한 번만, 은행 대출 한도에 들어가지 않는다', () => {
  const S = fresh();
  assert.equal(E.policyLoan(), null);
  assert.equal(S.me.debt, E.FUNDS.policy.amount);
  assert.ok(Math.abs(E.interestNow() - E.FUNDS.policy.amount * E.FUNDS.policy.rate) < 1);
  assert.match(E.policyLoan(), /한 번/);
  for (let i = 0; i < 3; i++) assert.equal(E.borrow(), null);   // 신용 B 한도 3,000만은 은행 대출만 센다
  assert.equal(E.repay(), null); assert.equal(E.repay(), null); assert.equal(E.repay(), null);
  assert.equal(S.me.soft, E.FUNDS.policy.amount);   // 은행 대출부터 갚는다
});

test('무차입 계약 중 정책자금을 받으면 계약이 깨진다', () => {
  const S = fresh({ contract: 'nodebt' });
  E.policyLoan();
  assert.equal(S.me.everBorrowed, true); assert.equal(E.contractAlive(), false);
});

test('투자 유치는 현금을 주는 대신 마지막 기업가치의 20%를 떼어 간다', () => {
  const a = E.simulate({ ...base, seed: 99 }, null);
  const b = E.simulate({ ...base, seed: 99 }, { day(S) { if (S.g === 0) E.raiseEquity(); } });
  assert.ok(b.investorCut > 0);
  assert.ok(Math.abs(b.investorCut - 0.2 * b.value) < 1);
  assert.ok(b.gain < a.gain, '쓰지 않고 쌓아 두면 손해');
});

test('새 선택지 상태도 저장·복원된다', () => {
  const S = fresh();
  E.setPolicy('quality'); E.setHours('short'); E.setLine('value'); E.startPromo('coupon'); E.policyLoan();
  runDays(2);
  const s2 = E.restore(E.snapshot());
  for (const k of ['policy', 'hours', 'line', 'soft', 'promoAt', 'lineAt']) assert.deepEqual(s2.me[k], S.me[k], k);
  assert.ok(s2.effects.some(e => e.promo === 'coupon'));
});

test('맞대응 할인은 상대 공세가 끝나는 날 같이 끝난다', () => {
  const S = fresh();
  E.startAttack(S.main, 0.7, 5, '파격 할인 30%');
  E.resolveEvent(0, false);
  for (let d = 0; d < 6; d++) {
    runDays(1);
    if (S.main.attackLeft === 0) assert.equal(E.myPrice(), S.me.price, `공세 끝난 뒤 ${d + 1}일차에도 할인 중`);
  }
});

test('판촉 할인과 맞대응 할인은 겹치지 않고 큰 쪽만 적용된다', () => {
  const S = fresh();
  E.startPromo('sale');
  E.startAttack(S.main, 0.7, 5, '파격 할인 30%'); E.resolveEvent(0, false);
  assert.equal(E.myPrice(), Math.round(S.me.price * 0.7));
});

test('결과 돌아보기: 판촉·방침·투자 유치를 숫자로 돌려준다', () => {
  const S = fresh();
  runDays(4); E.startPromo('coupon'); E.raiseEquity();
  runDays(E.DPM); E.setPolicy('growth'); runDays(E.DPM);
  const lines = E.choicesReview();
  assert.ok(lines.some(t => t.startsWith("판촉 '단골 쿠폰'")), lines.join('\n'));
  assert.ok(lines.some(t => t.startsWith('경영 방침별')), lines.join('\n'));
  assert.ok(lines.some(t => t.startsWith('투자 유치')), lines.join('\n'));
});
