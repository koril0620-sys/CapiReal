// 밸런스 점검용 전략: 사람 플레이어의 대표적인 행동을 단순하게 흉내 낸다
export const STRATEGIES = {
  idle: null,                                                     // 아무것도 안 함 (12,000원 고정)
  cheap: { day(S, a) { a.setPrice(10000); } },                    // 원가 근처 저가
  premium: { day(S, a) { a.setPrice(15000); } },                  // 고가
  match: { day(S, a) { a.setPrice(a.rivalPrice()); } },           // 경쟁사 평균가 따라가기
  mktSpam: { day(S, a) { a.setPrice(12500); a.invest('mkt'); } }, // 마케팅만 반복
  qSpam: { day(S, a) { a.setPrice(13500); if (S.me.cash > 15000000) a.invest('q'); } },
  costInv: { day(S, a) { a.setPrice(12500); if (S.g < 30) { a.invest('cost'); a.invest('remodel'); } } },
  allIn: { day(S, a) { a.setPrice(12500); for (const k of ['cost', 'remodel', 'member', 'edu', 'mkt']) a.invest(k); } },
  // 경기에 맞춰 가격을 움직이고, 여유 자금으로 고루 투자하는 '생각하는' 플레이어
  adaptive: { day(S, a) {
    const rp = a.rivalPrice(), boom = S.phase <= 1, down = S.phase >= 3;
    a.setPrice(rp + (boom ? 700 : down ? -500 : 200));
    if (S.me.cash > 20000000) { if (S.me.costMod > 0.8) a.invest('cost'); else if (S.me.Q < 7) a.invest('q'); else a.invest('mkt'); }
  } },
  // 공세 때는 맞서고, 호황엔 올리고 불황엔 내리며, 초반에 원가 절감·리모델링, 여유 있을 때 품질
  smart: { day(S, a) {
    const rp = a.rivalPrice(), att = S.rivals.some(r => r.attackLeft > 0);
    a.setPrice(att ? 12000 : S.phase <= 1 ? Math.max(13000, rp + 500) : S.phase >= 3 ? Math.min(12000, rp) : 12800);
    if (S.g < 15) { a.invest('cost'); a.invest('remodel'); }
    if (S.g >= 15 && S.g < 40 && S.me.cash > 25000000) a.invest('q');
    if (S.g < 40 && S.g % 10 === 0 && S.me.cash > 15000000) a.invest('mkt');
  } },
  // 새 경영 선택지를 상황에 맞춰 같이 쓰는 플레이어: 호황엔 연장 영업·고객 확보, 불황엔 원가 관리, 단골 쿠폰은 쓸 수 있을 때마다
  smartPlus: { day(S, a) {
    STRATEGIES.smart.day(S, a);
    a.setHours('long');
    if (S.g % 5 === 0) a.setPolicy(S.phase >= 3 ? 'cost' : 'growth');
    a.startPromo('coupon');
  } },
};
// 버튼 하나만 켜 두는 전략: 어느 것도 아무것도 안 하는 가게보다 크게 낫거나 크게 나쁘면 안 된다 (가격 12,000원 고정)
export const ONE_BUTTON = {
  shortHours: { day(S, a) { a.setHours('short'); } },
  longHours: { day(S, a) { a.setHours('long'); } },
  costPolicy: { day(S, a) { if (S.g % 5 === 0) a.setPolicy('cost'); } },
  growthPolicy: { day(S, a) { if (S.g % 5 === 0) a.setPolicy('growth'); } },
  cashPolicy: { day(S, a) { if (S.g % 5 === 0) a.setPolicy('cash'); } },
  qualityPolicy: { day(S, a) { if (S.g % 5 === 0) a.setPolicy('quality'); } },
  valueLine: { day(S, a) { a.setLine('value'); } },
  premiumLine: { day(S, a) { a.setLine('premium'); } },
  couponSpam: { day(S, a) { a.startPromo('coupon'); } },
};
export const DIFFS = ['basic', 'hard', 'extreme'];
export function runMany(simulate, { diff, strategy, seeds = 60, contract = 'none' }) {
  const g = { S: 0, A: 0, B: 0, C: 0, D: 0, F: 0 }; let gain = 0, closed = 0, edge = 0;
  for (let i = 1; i <= seeds; i++) {
    const r = simulate({ seed: i * 97 + 13, diff, contract, adv: 'analyst', alloc: { q: 5, b: 5 } }, strategy);
    edge += r.edge;
    g[r.grade]++; gain += r.gain; closed += r.closed.length;
  }
  return { grades: g, top: g.S + g.A, fail: g.F, avgGain: Math.round(gain / seeds / 10000), avgEdge: Math.round(edge / seeds / 10000), closedPerRun: closed / seeds };
}
