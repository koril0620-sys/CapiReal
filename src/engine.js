export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const man = v => Math.round(v / 10000);
export const fmtM = v => { const m = man(v); return (m < 0 ? '−' : '') + Math.abs(m).toLocaleString('ko-KR') + '만'; };
export const fmtS = v => (man(v) > 0 ? '+' : '') + fmtM(v);
export const fmtWon = v => Math.round(v).toLocaleString('ko-KR') + '원';
export const pct = v => Math.round(v * 100) + '%';
export const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;

/* ---------- 밸런스 값 (tests/balance-report.js로 전략별 결과를 보며 조정) ---------- */
export const BAL = {
  brandHalf: 60,          // 브랜드가 이만큼 높아지면 마케팅 효과가 절반 (수확 체감)
  costPerQ: 350,          // 품질 1당 개당 원가 (품질 5에서 7,500원이 되도록 기본값을 맞춘다)
  rivalCash: 0.7,         // 경쟁사 시작 자금 배율
  rivalCloseLine: -10000000, // 경쟁사 현금이 이 아래면 바로 폐업
  valueBrand: 150000,     // 기업가치: 시작보다 오른 브랜드 1당
  valueBook: 0.3,         // 기업가치: 품질·설비·리모델링 투자액 중 남는 장부가치 비율
  valueShare: 30000000,   // 기업가치: 마지막 3개월 점유율이 공정 몫을 넘은 만큼
  grade: [20000000, 12000000, 5000000, -2000000],   // S·A·B·C 기준: 같은 시장 기준선(손대지 않은 가게)보다 기업가치가 이만큼 높으면
  gradeCapLoss: 0.5,      // 등급 안전장치: 시작 자금의 이 비율보다 많이 잃으면 최대 C, 돈을 벌었으면 최소 C
};
// 마케팅·멤버십·경쟁사 광고의 브랜드 상승: 브랜드가 높을수록 덜 오른다
export const brandGain = (B, base) => base * BAL.brandHalf / (BAL.brandHalf + Math.max(0, B - 30));

/* ---------- 규칙 상수 (설계안 시작값) ---------- */
export const DPM = 5, MONTHS = 12, TICKS = 4, SEC_DAY = 8;
export const BASE = 1100, REF = 12000, FIXED = 9000000, EMERG_LIMIT = 20000000, EMERG_RATE = 0.025, UPC = 18;
export const BANKRUPT_LINE = -20000000;   // 파산선: 월말 순자산 −2,000만
export const PHASES = [
  { name: '호황', demand: 1.25, elas: 1.2 },
  { name: '성장', demand: 1.10, elas: 1.4 },
  { name: '평시', demand: 1.00, elas: 1.6 },
  { name: '위축', demand: 0.86, elas: 1.9 },
  { name: '불황', demand: 0.74, elas: 2.2 },
];
export const TRANS = [
  [0.45, 0.30, 0.15, 0.10, 0.00],
  [0.15, 0.45, 0.30, 0.10, 0.00],
  [0.05, 0.25, 0.45, 0.20, 0.05],
  [0.00, 0.12, 0.33, 0.35, 0.20],
  [0.00, 0.08, 0.27, 0.35, 0.30],
];
export const DIFF = {
  basic:   { name: '기본', desc: '자금 100% · 경쟁사 2일마다 판단 · 투자 효과 10일 뒤 · 정지 중 결정 가능', cash: 1.0, rvQ: 0, rvB: 0, rivalEvery: 2, delay: 10, rateAdd: 0, infoDelay: false, speeds: [1, 2, 4], pauseDecide: true, attack: [0.62, 0.78], shock: 0.30, badShock: 1, raid: 0 },
  hard:    { name: '도전', desc: '자금 80% · 경쟁사 매일 판단 · 가끔 기습 공세 · 경제 충격 조금 잦음 · 효과 15일 뒤 · 금리 연 +1%p · 정지 중 열람만', cash: 0.8, rvQ: 0.3, rvB: 4, rivalEvery: 1, delay: 15, rateAdd: 0.01, infoDelay: false, speeds: [1, 2, 4], pauseDecide: false, attack: [0.58, 0.72], shock: 0.35, badShock: 1.2, raid: 0.02 },
  extreme: { name: '극한', desc: '자금 60% · 경쟁사 가격 하루 늦게 보임 · 기습 공세 잦음 · 나쁜 경제 충격 잦음 · 금리 연 +2%p · 정지 중 열람만', cash: 0.6, rvQ: 0.3, rvB: 5, rivalEvery: 1, delay: 15, rateAdd: 0.02, infoDelay: true, speeds: [1, 2, 4], pauseDecide: false, attack: [0.55, 0.66], shock: 0.45, badShock: 1.5, raid: 0.035 },
};
export const ADVISORS = {
  // 캡스톤2 계획: 어드바이저는 분석가(Analyst) 1종으로 단일화, 게임 상태 수치를 근거로 조언
  analyst:  { name: 'Analyst', role: '분석형', desc: '원가·이익률·점유율·경기 같은 게임 상태 수치를 근거로 조언한다. 경쟁사의 원가·이익률 추정치와 자금 사정도 보여준다.' },
};
export const CONTRACTS = {
  none:    { name: '계약 없음', goal: '추가 목표 없이 생존과 최종 등급만 본다.', fail: '' },
  nodebt:  { name: '무차입 경영', tag: '보수적 재무', concept: '기회비용 · 이자', goal: '12개월 동안 은행 대출과 긴급 운전자금을 한 번도 쓰지 않는다.', fail: '대출을 받거나 월말 현금이 모자라 긴급 차입이 생기면 그 순간 실패.',
    perks: ['주주 출자로 시작 현금 +300만', '빚이 없는 동안 월말 현금에 예금 이자 월 0.3%', '6개월 무차입이면 "탄탄한 가게" 소문 → 브랜드 +5'],
    limits: ['계약이 깨지면 신용등급 한 단계 하락 · 예금 이자 끊김'] },
  premium: { name: '프리미엄 브랜드', tag: '고급화 · 차별화', concept: '제품 차별화 · 가격 탄력성', goal: '1년 평균 판매가를 경쟁사 평균보다 높게 유지한다.', fail: '12개월이 끝났을 때 내 평균가가 경쟁사 이하이면 실패.',
    perks: ['시작 브랜드 +10', '품질형·유행형 손님에게 매력 +8%', '6개월 평균가가 경쟁사보다 높으면 "프리미엄 인증" → 브랜드 +6'],
    limits: ['알뜰형 손님에게 매력 −10%', '경쟁사 평균가보다 싸게 판 날마다 브랜드 −0.4'] },
  expand:  { name: '불황 속 확장', tag: '역발상 투자', concept: '경기 순환 · 경기 역행 투자', goal: '경기가 위축·불황인 날들의 평균 점유율을 50% 이상으로 만든다 (가게가 늘면 공정 몫 기준).', fail: '그 기간 평균 점유율이 50% 미만이면 실패.',
    perks: ['대출 한도 +1,000만', '위축·불황 때 투자 비용 −20%', '위축·불황 때 알뜰형·단골 손님에게 매력 +10%', '위축·불황인 달을 공정 몫 이상으로 처음 버티면 브랜드 +5'],
    limits: ['호황·성장 때 고정비 +10% (넓힌 매장 유지비)'] },
};
/* 경쟁사 뉴웨이브 상사의 대표: 난도에 따라 MONOPOL 조직원이 맡는다 */
export const RIVAL_CEO = {
  basic: { name: '준혁', img: 'img/rival_junhyuk.png', tag: '의욕만 앞선 신참 대표', lines: {
    start: ['나도 이제 사장이야! 이 거리는 내가 접수한다.', '옆 가게? 금방 문 닫게 해 줄게.'],
    attack15: ['할인이다 할인! 손님들 다 이리 와!', '가격으로 한번 붙어 보자고!'],
    attack30: ['이번엔 30%다! 버틸 수 있으면 버텨 봐!'],
    chain: ['대형 유통망이랑 계약했어. 이제 물량으로 밀어붙인다!'],
    retrench: ['잠깐… 통장 잔고가 왜 이래…', '공세는 잠깐 쉰다. 쉬는 거야, 진 거 아니고!'],
    investQ: ['우리도 설비 바꾼다. 품질로도 안 져!'],
    investM: ['광고 크게 걸었다! 다들 우리 간판 봐!'],
    priceDown: ['경기가 안 좋으니 값 좀 내려 볼까.'],
    priceUp: ['장사 잘되니까 값 좀 올려도 되겠지?'],
    priceMatch: ['네가 내리면 나도 내린다!'],
    leading: ['말이 안 돼… 손님이 다 저쪽으로 가잖아.'],
    trailing: ['봤지? 이 거리 주인은 나야!'],
    endClear: ['…12개월이나 버티다니. 다음엔 안 봐준다.'],
    endFail: ['거 봐, 사업이 장난인 줄 알았지?'],
    bankrupt: ['내 첫 가게가… 이렇게 끝나다니.'],
    newcomer: ['뭐야, 가게가 또 생겨?'],
  } },
  hard: { name: '준서', img: 'img/rival_junseo.png', tag: '여유로운 승부사', lines: {
    start: ['재미있겠네. 네 가게 어디 한번 보자.'],
    attack15: ['15% 정도면 몸풀기지.'],
    attack30: ['이제 본게임이야. 30% 할인.'],
    chain: ['유통망은 이미 내 손에 있어.'],
    retrench: ['…계산이 틀렸군. 잠깐 숨 고르지.'],
    investQ: ['품질 차이? 금방 메워 주지.'],
    investM: ['광고는 이렇게 하는 거야.'],
    priceDown: ['불경기엔 몸을 낮추는 법이지.'],
    priceUp: ['수요가 넘치면 값을 올리는 게 상식이야.'],
    priceMatch: ['따라오는 건 쉬워. 버티는 게 어렵지.'],
    leading: ['…인정해야겠군. 이번 달은 네가 앞섰다.'],
    trailing: ['아직 멀었어.'],
    endClear: ['…인정한다. 다음엔 진지하게 가지.'],
    endFail: ['예상대로군.'],
    bankrupt: ['…여기까지군. 깔끔하게 접지.'],
    newcomer: ['손님 나눠 먹을 가게가 또 왔군.'],
  } },
  extreme: { name: '혜경', img: 'img/rival_hyekyung.png', tag: 'MONOPOL의 수장', lines: {
    start: ['시장은 내가 만드는 거야. 네가 아무리 잘해도 내가 흔들면 끝이야.'],
    attack15: ['가볍게 흔들어 볼까.'],
    attack30: ['이 거리에서 나보다 싸게 파는 곳은 없어.'],
    chain: ['유통망은 전부 MONOPOL 쪽이야. 물건이 넘칠 거다.'],
    retrench: ['…흥미롭군. 잠깐 물러나 주지.'],
    investQ: ['품질도 내가 정한다.'],
    investM: ['사람들은 내가 보여주는 걸 사.'],
    priceDown: ['불황은 기회야. 약한 가게부터 쓰러지거든.'],
    priceUp: ['수요가 있으면 값은 내가 정해.'],
    priceMatch: ['패턴을 읽었어. 그걸로는 안 돼.'],
    leading: ['…흥미롭군.'],
    trailing: ['그 정도로는 내 시장에 흠집도 못 내.'],
    endClear: ['살아남았군. 다음엔 시장째로 흔들어 주지.'],
    endFail: ['시장은 결국 내 거야.'],
    bankrupt: ['이번엔 물러난다. 하지만 MONOPOL은 끝나지 않아.'],
    newcomer: ['새 가게? 누가 먼저 쓰러지는지 보자.'],
  } },
};
export const CEO = () => RIVAL_CEO[S.cfg.diff] || RIVAL_CEO.basic;

/* 새로 들어오는 경쟁사: 가게마다 전략이 다르다. 들어올수록(단계가 오를수록) 더 강해진다 */
export const ENTRANTS = [
  { key: 'hanbit', name: '한빛마트', ceo: '도윤', tag: '박리다매 할인점', style: 'cheap', base: 10800, floor: 9200, cap: 12600, Q: 4.5, B: 28, cash: 40000000,
    colors: { wall: '#24504d', wallLine: 'rgba(255,255,255,.05)', trim: '#163634', sign: '#4cc9b0', signText: '#08241f', glass: '#bff3e6' },
    face: { bg: '#4cc9b0', hair: '#3a2a1c', shirt: '#2f7f70', style: 0 },
    lines: { start: ['싸게 많이 파는 게 장사지! 한빛마트 개업합니다.'], attack15: ['오늘은 더 싸게! 떨이 세일!'], attack30: ['원가는 몰라, 일단 손님부터 모은다!'], chain: ['도매상이랑 계약했다. 물량으로 간다!'],
      retrench: ['…이 가격으론 못 버티겠네.'], investQ: ['우리도 물건 좀 좋게 바꿔 볼까.'], investM: ['전단지 만 장 돌렸다!'], priceDown: ['불경기엔 무조건 싸게!'], priceUp: ['손님 많을 때 조금만 올리자.'],
      priceMatch: ['가격 싸움이라면 자신 있지.'], leading: ['싸다고 다가 아니었나…'], trailing: ['역시 사람들은 싼 데로 와.'], endClear: ['다음엔 더 싸게 돌아온다.'], endFail: ['박리다매가 답이었지.'], bankrupt: ['박리다매가… 박리만 남았네.'], newcomer: ['또 생겼어? 가격으로 붙자.'] } },
  { key: 'lumiere', name: '루미에르', ceo: '세린', tag: '고급화 전략가', style: 'premium', base: 14500, floor: 13000, cap: 17000, Q: 6.5, B: 40, cash: 50000000,
    colors: { wall: '#5a2f4a', wallLine: 'rgba(255,255,255,.05)', trim: '#3a1d30', sign: '#f08cc0', signText: '#2a0d1f', glass: '#ffd0e8' },
    face: { bg: '#f08cc0', hair: '#1c1420', shirt: '#7a3a62', style: 1 },
    lines: { start: ['싸구려랑은 달라요. 루미에르, 오늘 문 엽니다.'], attack15: ['이번 주만 회원가로 모실게요.'], attack30: ['품격 있는 할인, 딱 한 번이에요.'], chain: ['백화점 납품 계약을 따냈어요.'],
      retrench: ['…고급화에도 한계가 있네요.'], investQ: ['품질은 타협하지 않아요.'], investM: ['잡지에 광고를 실었어요.'], priceDown: ['요즘 같은 땐 조금 내려야겠죠.'], priceUp: ['좋은 건 비싼 법이에요.'],
      priceMatch: ['가격보다 가치를 보세요.'], leading: ['…생각보다 만만치 않네요.'], trailing: ['안목 있는 손님은 저희 쪽이에요.'], endClear: ['다음엔 더 우아하게 이길게요.'], endFail: ['결국 품격이 이기죠.'], bankrupt: ['이 거리는 아직 저희를 몰라봤네요.'], newcomer: ['새 가게요? 수준이 어떨지.'] } },
  { key: 'speed', name: '스피드몰', ceo: '태오', tag: '광고에 사활 건 마케터', style: 'ad', base: 12500, floor: 11000, cap: 14500, Q: 5, B: 50, cash: 45000000,
    colors: { wall: '#3a4a22', wallLine: 'rgba(255,255,255,.05)', trim: '#243015', sign: '#b8e04a', signText: '#1a2508', glass: '#e6f7b8' },
    face: { bg: '#b8e04a', hair: '#d9a441', shirt: '#4f6b1f', style: 2 },
    lines: { start: ['간판부터 다르지? 스피드몰 오픈!'], attack15: ['타임세일 시작! 지금 안 오면 손해!'], attack30: ['반값에 가까운 초특가다!'], chain: ['온라인 쇼핑몰이랑 손잡았다!'],
      retrench: ['광고비부터 줄여야겠다…'], investQ: ['광고만 하는 줄 알았지? 품질도 올린다.'], investM: ['광고판 하나 더! 눈에 띄는 놈이 이긴다.'], priceDown: ['요즘 분위기엔 할인이 먹힌다.'], priceUp: ['인기 있을 때 올려야지!'],
      priceMatch: ['가격 따라가는 건 일도 아니야.'], leading: ['광고가 안 먹히네…?'], trailing: ['다들 우리 간판 봤지?'], endClear: ['다음엔 광고 두 배로 간다.'], endFail: ['보이는 놈이 이기는 거야.'], bankrupt: ['광고비가… 매출보다 많았구나.'], newcomer: ['경쟁자가 늘면 광고도 늘려야지!'] } },
  { key: 'monopol', name: '모노폴', ceo: '강철', tag: 'MONOPOL 직영점 점장', style: 'aggressive', base: 11800, floor: 9800, cap: 14000, Q: 5.5, B: 35, cash: 60000000,
    colors: { wall: '#4f2525', wallLine: 'rgba(255,255,255,.05)', trim: '#331515', sign: '#ff7a5c', signText: '#2b0b04', glass: '#ffc9b8' },
    face: { bg: '#ff7a5c', hair: '#141414', shirt: '#2b2f3a', style: 3 },
    lines: { start: ['MONOPOL 직영점이다. 이 거리 정리하러 왔다.'], attack15: ['한 번 맞아 봐라.'], attack30: ['물량으로 밀어버린다!'], chain: ['본사 물량이 들어온다. 버텨 봐.'],
      retrench: ['…본사에 지원 요청해야겠군.'], investQ: ['본사 설비를 들여온다.'], investM: ['거리 전체에 우리 간판을 건다.'], priceDown: ['불황엔 버티는 놈이 이긴다.'], priceUp: ['시장 가격은 우리가 정한다.'],
      priceMatch: ['따라 내리는 것쯤이야.'], leading: ['보고서에 쓸 말이 없군…'], trailing: ['이 거리는 곧 MONOPOL 거야.'], endClear: ['본사에 보고하겠다. 다음은 없다.'], endFail: ['정리 끝.'], bankrupt: ['…본사에서 철수하란다.'], newcomer: ['하나 더 늘었군. 다 정리하면 된다.'] } },
];
export const MAIN_COLORS = { wall: '#3b3a68', wallLine: 'rgba(255,255,255,.05)', trim: '#252447', sign: '#a495ff', signText: '#17123a', glass: '#cfc6ff' };
export const MAX_RIVALS = 3;                                   // 내 가게 포함 최대 4곳
export const marketSize = n => 1 + 0.5 * (n - 2);            // 가게가 늘면 거리 손님도 는다 (가게당 몫은 같고, 더 강한 가게와 나눠야 한다)
/* 손님 유형: 유형마다 가격·품질·브랜드를 보는 정도가 다르다. 경기에 따라 거리 손님 구성이 바뀐다 */
export const SEGS = [
  { key: 'thrift',  name: '알뜰형', color: '#58b07a', desc: '가격에 아주 예민', elasMul: 1.6, qExp: 0.4, bMul: 0.5, focus: 'cheap' },
  { key: 'quality', name: '품질형', color: '#4a8ad9', desc: '품질을 크게 봄', elasMul: 0.6, qExp: 1.6, bMul: 1, focus: 'premium' },
  { key: 'trend',   name: '유행형', color: '#d07aa0', desc: '브랜드·광고에 끌림', elasMul: 1.0, qExp: 0.5, bMul: 2, focus: 'ad' },
  { key: 'loyal',   name: '단골',   color: '#c9a64a', desc: '다니던 가게로 감', loyal: true },
  { key: 'normal',  name: '보통',   color: '#e0e0e0', desc: '두루 따짐', elasMul: 1.0, qExp: 0.8, bMul: 1 },
];
//                 호황   성장   평시   위축   불황
export const SEG_MIX = {
  thrift:  [0.20, 0.25, 0.30, 0.38, 0.45],
  quality: [0.26, 0.23, 0.20, 0.16, 0.12],
  trend:   [0.26, 0.23, 0.20, 0.16, 0.13],
  loyal:   [0.13, 0.14, 0.15, 0.15, 0.15],
  normal:  [0.15, 0.15, 0.15, 0.15, 0.15],
};
export const TRAFFIC = [1.12, 1.05, 1.00, 0.94, 0.88];   // ① 거리에 나오는 사람
export const CONV    = [1.05, 1.03, 1.00, 0.95, 0.90];   // ② 들어가서 사는 비율
export const BASKET  = [1.25, 1.10, 1.00, 0.86, 0.74].map((d, i) => d / (TRAFFIC[i] * CONV[i]));   // ③ 1인당 구매량 (①×②×③ = 경기 배율)
export const CONV_BASE = 0.65;                            // 평시 기준 구매율
export const relShare = (share, n) => share * n / 2;           // 공정 몫(1/n)을 50%로 맞춘 점유율 (기존 기준과 비교용)
export const ALLOC_Q = 0.1, ALLOC_B = 1.5;                    // 시작 포인트 1점의 효과

export const CREDIT = [{ g: 'A', limit: 50000000 }, { g: 'B', limit: 30000000 }, { g: 'C', limit: 15000000 }, { g: 'D', limit: 0 }];
/* 투자: 돈은 바로 나가고 효과는 나중에 온다 */
export const INV = {
  q:       { cost: 8000000, label: '품질 개선', effect: '품질 +1', extra: `원가 +${BAL.costPerQ}원`, apply(me) { me.Q = Math.min(10, me.Q + 1); }, block: me => me.Q >= 10 ? '품질이 이미 최고 단계다.' : null },
  mkt:     { cost: 5000000, label: '마케팅 캠페인', effect: '브랜드 +12', extra: '브랜드가 높을수록 덜 오름', apply(me) { me.B += brandGain(me.B, 12); } },
  edu:     { cost: 3000000, label: '직원 교육', effect: '품질 +0.3', extra: '효과 절반 시간', half: true, apply(me) { me.Q = Math.min(10, me.Q + 0.3); }, block: me => me.Q >= 10 ? '품질이 이미 최고 단계다.' : null },
  cost:    { cost: 8000000, label: '원가 절감 설비', effect: '개당 원가 −6%', extra: '영구', apply(me) { me.costMod = Math.max(0.76, me.costMod * 0.94); }, block: me => me.costMod <= 0.765 ? '원가를 더 줄일 수 없다 (최대 −24%).' : null },
  remodel: { cost: 7000000, label: '매장 리모델링', effect: '가게 매력 +6%', extra: '영구 · 최대 3번', apply(me) { me.storeMod = Math.min(1.191, me.storeMod * 1.06); me.remodels = (me.remodels || 0) + 1; }, block: me => (me.remodels || 0) >= 3 ? '리모델링은 3번까지만 할 수 있다.' : null },
  member:  { cost: 4000000, label: '단골 멤버십', effect: '브랜드 +4', extra: '5개월간 브랜드 안 줄어듦', apply(me) { me.B += brandGain(me.B, 4); me.memberUntil = Math.max(me.memberUntil || 0, S.g + 25); } },
};
export const invDelay = kind => INV[kind].half ? Math.ceil(D().delay / 2) : D().delay;

/* ---------- 경영 선택지 (밸런스 값은 BAL처럼 여기서 조정) ----------
   attract: 내 가게 매력 배율 · seg: 손님 유형별 매력 배율 · costMul: 개당 원가 배율 · fixed: 월 고정비 증감 · qAdd: 손님이 느끼는 품질 */
// ③ 월초 경영 방침: 달마다 한 번 고른다 (기회비용 — 하나를 잡으면 다른 하나를 놓는다)
export const POLICIES = {
  balance: { name: '기본 운영', desc: '특별히 힘주는 곳 없이 평소대로.', short: '변화 없음' },
  cost:    { name: '원가 관리', desc: '재료 낭비를 줄이고 서비스를 간소화한다.', short: '원가 −3% · 매력 −5%', costMul: 0.97, attract: 0.95 },
  growth:  { name: '고객 확보', desc: '시식·응대 인력을 늘려 손님을 끌어온다.', short: '매력 +10% · 고정비 +100만', attract: 1.10, fixed: 1000000 },
  cash:    { name: '현금 확보', desc: '근무 일정을 줄이고 지출을 묶는다.', short: '고정비 −80만 · 매력 −8%', attract: 0.92, fixed: -800000 },
  quality: { name: '품질 집중', desc: '검수를 강화하고 좋은 재료를 쓴다.', short: '체감 품질 +0.7 · 원가 +5%', qAdd: 0.7, costMul: 1.05 },
};
// ④ 영업시간·인력: 언제든 바꿀 수 있고, 고정비는 영업한 날만큼 나눠서 붙는다
export const HOURS = {
  short:  { name: '단축 영업', desc: '저녁 장사를 접고 아르바이트를 줄인다.', short: '매력 −10% · 고정비 −105만/월', attract: 0.90, fixed: -1050000 },
  normal: { name: '기본 영업', desc: '지금처럼 연다.', short: '변화 없음' },
  long:   { name: '연장 영업', desc: '밤늦게까지 열고 아르바이트를 더 쓴다.', short: '매력 +12% · 고정비 +120만/월', attract: 1.12, fixed: 1200000 },
};
// ⑤ 상품 구성: 어떤 손님을 노릴지 고른다 (시장 세분화). 바꿀 때 진열 교체비가 들고 5일 뒤에 다시 바꿀 수 있다
export const LINES = {
  standard: { name: '기본 구성', desc: '두루 무난한 구성.', short: '변화 없음' },
  value:    { name: '실속 라인', desc: '싼 묶음 상품을 앞에 둔다.', short: '알뜰형 +15% · 품질형 −12% · 유행형 −8%', seg: { thrift: 1.15, quality: 0.88, trend: 0.92 } },
  premium:  { name: '프리미엄 라인', desc: '고급 상품을 앞에 둔다.', short: '품질형 +30% · 유행형 +20% · 알뜰형 −15% · 원가 +3%', seg: { quality: 1.3, trend: 1.2, thrift: 0.85 }, costMul: 1.03 },
};
export const LINE_COST = 600000, LINE_CD = 5;
// ② 판촉 행사: 한 번에 하나, 끝나고 5일 뒤에 다음 행사 (가격 탄력성 — 싸게 팔면 손님은 늘지만 한 개당 남는 돈은 준다)
export const PROMOS = {
  sale:   { name: '기간 할인 10%', note: '5일 · 전단 30만 · 브랜드 −1', cost: 300000, days: 5, priceMul: 0.9, meAttract: 1.12, seg: { thrift: 1.2 }, brand: -1,
    lesson: '값을 10% 내리면 손님이 그보다 더 늘어야 매출이 는다. 알뜰형 손님이 많은 불황에 잘 듣는다.' },
  bundle: { name: '3+1 묶음', note: '4일 · 손님 크게 증가 · 판매 1번에 원가 1.33배', cost: 0, days: 4, unitMul: 1.33, meAttract: 1.6, brand: 1,
    lesson: '손님은 몰리지만 4개를 주고 3개 값을 받는다. 가격이 원가의 1.33배를 넘어야 남는다.' },
  coupon: { name: '단골 쿠폰', note: '7일 · 50만 · 단골 손님 +50%', cost: 500000, days: 7, seg: { loyal: 1.5, normal: 1.05 },
    lesson: '새 손님보다 다니던 손님을 붙잡는 게 싸다. 단골 비중이 높을수록 효과가 크다.' },
};
export const PROMO_CD = 5;
// ⑥ 자금 조달: 은행 대출 말고도 길이 있다 (부채와 지분의 차이)
export const FUNDS = {
  policy: { name: '정책자금 저리 대출', amount: 15000000, rate: 0.004, desc: '소상공인 정책자금. 은행보다 이자가 싸지만 한 판에 한 번, 신용 B 이상만 받을 수 있다.' },
  equity: { name: '투자 유치', stake: 0.2, desc: '투자자에게 지분 20%를 넘기고 순자산의 25%를 받는다. 갚을 필요는 없지만 마지막 기업가치의 20%는 투자자 몫이다.' },
};
const pick = (tbl, k, d) => tbl[k] || tbl[d];
export const myPolicy = () => pick(POLICIES, S.me.policy, 'balance');
export const myHours = () => pick(HOURS, S.me.hours, 'normal');
export const myLine = () => pick(LINES, S.me.line, 'standard');
// 이번 달 추가 고정비의 월 단위 속도 (방침 + 영업시간)
export const extraFixedRate = () => (myPolicy().fixed || 0) + (myHours().fixed || 0);
// 손님 유형별 매력: 계약·상품 구성·진행 중 효과를 곱한다
export function mySegMod() {
  const out = {}, add = o => { if (o) for (const [k, v] of Object.entries(o)) out[k] = (out[k] || 1) * v; };
  add(contractSegMod()); add(myLine().seg); for (const e of S.effects) add(e.seg);
  return Object.keys(out).length ? out : null;
}
export const myAttractMul = () => effMul('meAttract') * S.me.storeMod * (myPolicy().attract || 1) * (myHours().attract || 1) * (S.mpMul || 1);   // mpMul: 멀티플레이 가격 비교 입소문 (혼자 하기는 1)
export const myCostMul = () => (myPolicy().costMul || 1) * (myLine().costMul || 1);
// 할인은 겹치지 않는다: 판촉 할인과 맞대응 할인이 같이 걸리면 큰 쪽 하나만 적용
export const priceCut = () => S.effects.reduce((m, e) => Math.min(m, e.priceMul ?? 1), 1);
export const myPrice = () => Math.round(S.me.price * priceCut());
export const bankruptLine = () => S.cfg.bkLine ?? BANKRUPT_LINE;
/* 경영 계약 효과 */
export const hasC = c => S && S.cfg.contract === c;
export const inRecession = () => S.phase >= 3;
export const contractAlive = () => !(hasC('nodebt') && S.me.everBorrowed);
// 불황 속 확장: 위축·불황 때 투자 20% 할인
export const invCost = kind => Math.round(INV[kind].cost * (hasC('expand') && inRecession() ? 0.8 : 1));
// 불황 속 확장: 호황·성장 때 고정비 +10%
export const baseFixed = () => FIXED * (hasC('expand') && S.phase <= 1 ? 1.1 : 1);
// 화면에 보여 주는 이번 달 고정비: 기본 + 지금 고른 방침·영업시간 (실제 정산은 영업한 날만큼 나눠 붙는다)
export const fixedCost = () => baseFixed() + extraFixedRate();
// 불황 속 확장: 대출 한도 +1,000만
export const creditLimit = () => CREDIT[S.me.credit].limit + (hasC('expand') && CREDIT[S.me.credit].limit > 0 ? 10000000 : 0);
// 손님 유형별 내 가게 매력 보정
export function contractSegMod() {
  if (hasC('premium')) return { quality: 1.08, trend: 1.08, thrift: 0.9 };
  if (hasC('expand') && inRecession()) return { thrift: 1.1, loyal: 1.1 };
  return null;
}
export const unitCost = Q => 7500 + BAL.costPerQ * (Q - 5);
export const attract = (p, Q, B, e) => Math.pow(Q, 0.8) * (1 + B / 100) * Math.pow(REF / p, e);

/* 결정 이벤트 선택지
   odds: 결과가 운에 달린 선택지의 확률표 [[확률, 결과 요약, 1 좋음 / -1 나쁨 / 0 보통], ...] — 이벤트 창에 그대로 보인다.
         확률을 바꾸려면 여기 숫자만 고치면 된다 (roll()이 같은 표로 결과를 뽑는다).
   sure: 결과가 정해진 선택지의 결과 요약. gamble: 고위험·고수익 도박 선택지 (창에 '도박' 표시).
   결과는 rand2()(시드로 정해짐)로 뽑는다. 멀티플레이에서는 방장이 계산하므로 모두 같은 결과를 본다. */
export function roll(o) {
  const r = rand2(); let c = 0;
  for (let i = 0; i < o.odds.length; i++) { c += o.odds[i][0]; if (r < c) return i; }
  return o.odds.length - 1;
}
export const PEVENTS = {
  supplier: {
    title: '원자재 공급사가 단가 인상을 통보했다',
    body: '주 원료 공급사가 다음 영업일부터 단가를 8% 올리겠다고 알려 왔다. 다른 공급사는 값이 싸지만 품질이 조금 떨어진다.',
    def: 0,
    options: [
      { label: '인상을 받아들인다', note: '15일간 원가 +8%', cost: 0, sure: '15일간 원가 +8%', apply() { if (!S.me.locked) { S.me.supplier = 1.08; S.me.supplierUntil = S.g + 15; } } },
      { label: '공급사를 바꾼다', note: '100만 지출 · 원가 −2% (영구) · 품질 −0.5', cost: 1000000, sure: '원가 −2% (영구) · 품질 −0.5', apply() { S.me.Q = Math.max(1, S.me.Q - 0.5); S.me.costMod *= 0.98; return '싼 공급사로 옮겼다. 개당 원가 −2%, 품질 −0.5.'; } },
      { label: '1년 장기 계약을 맺는다', note: '600만 지출 · 이번 인상과 이후 변동 면제', cost: 6000000, sure: '이번 인상과 이후 변동 면제', apply() { S.me.locked = true; S.me.supplier = 1; S.me.supplierUntil = -1; } },
      { label: '원자재 선물에 크게 건다', note: '500만 · 값이 더 오르면 차익, 아니면 손실', cost: 5000000, gamble: true,
        odds: [[0.35, '차익 +1,500만 · 이번 인상 상쇄', 1], [0.65, '건 돈 날림 · 15일간 원가 +8%', -1]],
        apply() { if (roll(this) === 0) { S.me.cash += 15000000; return '원자재값이 더 뛰었다! 선물 차익 1,500만으로 인상분을 메웠다.'; }
          if (!S.me.locked) { S.me.supplier = 1.08; S.me.supplierUntil = S.g + 15; } return '값이 오히려 내렸다. 선물 손실 −500만, 인상도 그대로다 (15일간 원가 +8%).'; } },
    ],
  },
  festival: {
    title: '지역 축제 운영위원회가 협찬을 요청했다',
    body: '이번 주 상점가 축제의 공식 협찬사가 되면 거리 곳곳에 이름이 걸린다. 효과는 바로 나타난다.',
    def: 1,
    options: [
      { label: '협찬한다', note: '300만 지출 · 브랜드 +6 즉시', cost: 3000000, sure: '브랜드 +6', apply() { S.me.B += 6; } },
      { label: '거절한다', note: '변화 없음', cost: 0, sure: '변화 없음', apply() {} },
      { label: '메인 스폰서로 크게 건다', note: '900만 · 축제가 뜨면 대박', cost: 9000000, gamble: true,
        odds: [[0.35, '브랜드 +20 · 10일간 내 가게 매력 +20%', 1], [0.65, '축제가 조용히 끝남 · 브랜드 +3', -1]],
        apply() { if (roll(this) === 0) { S.me.B += 20; addEffect({ key: 'festivalBig', label: '축제 메인 스폰서 · 내 가게 매력 +20%', meAttract: 1.2, days: 10 }); return '축제가 크게 흥했다! 브랜드 +20, 10일간 내 가게 매력 +20%.'; }
          S.me.B += 3; return '축제가 조용히 끝났다. 스폰서비 −900만에 브랜드 +3뿐이다.'; } },
    ],
  },
  /* 아래부터 추가 이벤트: 결과에 확률이 섞여 있다 (시드로 정해짐) */
  accident: {
    title: '생산라인에서 사고가 났다',
    body: '포장 라인 기계가 멈췄다. 당장 손님 응대에는 문제가 없지만, 그냥 두면 불량품이 섞여 나갈 수 있다.',
    def: 1, random: true,
    options: [
      { label: '즉시 수리한다', note: '100만 · 확실', cost: 1000000, sure: '라인 정비 · 품질 +0.2', apply() { S.me.Q = Math.min(10, S.me.Q + 0.2); return '라인을 바로 고치며 정비까지 마쳤다 (품질 +0.2).'; } },
      { label: '부분 수리 + 인력 재배치', note: '80만', cost: 800000, odds: [[0.7, '품질 +0.3', 1], [0.3, '품질 −0.3', -1]],
        apply() { if (roll(this) === 0) { S.me.Q = Math.min(10, S.me.Q + 0.3); return '재배치가 잘 맞아 품질이 조금 올랐다 (품질 +0.3).'; } S.me.Q = Math.max(1, S.me.Q - 0.3); return '임시 조치가 어긋나 품질이 조금 떨어졌다 (품질 −0.3).'; } },
      { label: '그냥 둔다', note: '0원 · 운에 맡긴다', cost: 0, odds: [[0.5, '별일 없음', 0], [0.5, '브랜드 −5 · 신용등급 하락', -1]],
        apply() { if (roll(this) === 0) return '다행히 별일 없이 넘어갔다.'; S.me.B = Math.max(0, S.me.B - 5); worsenCredit(); return '불량품 민원이 퍼졌다. 브랜드 −5, 신용등급 하락.'; } },
    ],
  },
  staff: {
    title: '핵심 직원이 연봉 인상을 요구했다',
    body: '매장 운영을 맡은 팀장이 경쟁사에서 제안을 받았다며 연봉 인상을 요구했다.',
    def: 1, random: true,
    options: [
      { label: '요구를 받아들인다', note: '250만', cost: 2500000, sure: '품질 +0.5 · 브랜드 +2', apply() { S.me.Q = Math.min(10, S.me.Q + 0.5); S.me.B += 2; return '팀장이 남았다. 의욕이 올라 품질 +0.5, 브랜드 +2.'; } },
      { label: '협상한다', note: '100만', cost: 1000000, odds: [[0.7, '품질 +0.2', 1], [0.3, '품질 −0.4', -1]],
        apply() { if (roll(this) === 0) { S.me.Q = Math.min(10, S.me.Q + 0.2); return '절충안에 합의했다 (품질 +0.2).'; } S.me.Q = Math.max(1, S.me.Q - 0.4); return '협상이 틀어져 분위기가 나빠졌다 (품질 −0.4).'; } },
      { label: '거절한다', note: '0원 · 떠날 수도 있다', cost: 0, odds: [[0.3, '팀장이 남음', 0], [0.7, '품질 −0.6 · 브랜드 −3 · 경쟁사 품질 +0.3', -1]],
        apply() { if (roll(this) === 0) return '팀장은 결국 남기로 했다.'; S.me.Q = Math.max(1, S.me.Q - 0.6); S.me.B = Math.max(0, S.me.B - 3); const lr = leadRival(); if (lr) lr.Q = Math.min(10, lr.Q + 0.3); return `팀장이 ${lr ? lr.name + josa(lr.name, '으로', '로', true) : '경쟁사로'} 옮겼다. 품질 −0.6, 브랜드 −3, 경쟁사 품질 +0.3.`; } },
    ],
  },
  influencer: {
    title: '유명 인플루언서가 협업을 제안했다',
    body: '구독자 수가 많은 생활 인플루언서가 우리 가게를 소개하는 콘텐츠를 만들자고 한다. 반응은 장담할 수 없다.',
    def: 0, random: true,
    options: [
      { label: '거절한다', note: '변화 없음', cost: 0, sure: '변화 없음', apply() {} },
      { label: '작게 진행한다', note: '300만', cost: 3000000, odds: [[0.7, '브랜드 +8', 1], [0.3, '브랜드 +2', 0]],
        apply() { if (roll(this) === 0) { S.me.B += 8; return '반응이 괜찮았다. 브랜드 +8.'; } S.me.B += 2; return '조회수가 기대보다 낮았다. 브랜드 +2.'; } },
      { label: '전면 투자한다', note: '600만 · 대박 아니면 본전', cost: 6000000, gamble: true, odds: [[0.4, '브랜드 +18', 1], [0.6, '브랜드 +3', -1]],
        apply() { if (roll(this) === 0) { S.me.B += 18; return '영상이 크게 터졌다! 브랜드 +18.'; } S.me.B += 3; return '큰돈을 썼지만 반응이 미지근했다. 브랜드 +3.'; } },
    ],
  },
  subsidy: {
    title: '소상공인 지원금 신청 기간이 열렸다',
    body: '구청이 상점가 소상공인 지원금 신청을 받는다. 서류를 꾸미면 더 많이 받을 수 있다는 소문도 돈다.',
    def: 0, random: true,
    options: [
      { label: '신청하지 않는다', note: '변화 없음', cost: 0, sure: '변화 없음', apply() {} },
      { label: '정직하게 신청한다', note: '컨설팅 100만', cost: 1000000, odds: [[0.55, '지원금 +400만', 1], [0.45, '탈락 (컨설팅비만 나감)', -1]],
        apply() { if (roll(this) === 0) { S.me.cash += 4000000; return '지원금 400만이 들어왔다.'; } return '이번에는 선정되지 않았다. 컨설팅비만 나갔다.'; } },
      { label: '서류를 부풀려 신청한다', note: '0원 · 들키면 큰일', cost: 0, gamble: true, odds: [[0.2, '지원금 +1,000만', 1], [0.3, '탈락', 0], [0.5, '적발: 환수·과태료 1,000만 · 브랜드 −6 · 신용 하락', -1]],
        apply() { const k = roll(this); if (k === 0) { S.me.cash += 10000000; return '지원금 1,000만을 받았다. 마음이 편하지는 않다.'; } if (k === 1) return '심사에서 탈락했다.'; S.me.cash -= 10000000; S.me.B = Math.max(0, S.me.B - 6); worsenCredit(); return '허위 서류가 적발됐다. 환수·과태료 1,000만, 브랜드 −6, 신용등급 하락.'; } },
    ],
  },
  patent: {
    title: '디자인 도용 경고장을 받았다',
    body: '한 업체가 우리 포장 디자인이 자기 것을 베꼈다며 경고장을 보냈다. 근거가 약해 보이지만 확실하지 않다.',
    def: 1, random: true,
    options: [
      { label: '합의금을 낸다', note: '300만 · 확실히 끝난다', cost: 3000000, sure: '조용히 끝남', apply() { return '합의로 조용히 끝냈다.'; } },
      { label: '법적으로 대응한다', note: '120만', cost: 1200000, odds: [[0.6, '승소 · 브랜드 +4', 1], [0.4, '패소 · 배상 500만', -1]],
        apply() { if (roll(this) === 0) { S.me.B += 4; return '소송에서 이겼다. 브랜드 +4.'; } S.me.cash -= 5000000; return '소송에서 졌다. 배상금 500만.'; } },
      { label: '무시한다', note: '0원 · 위험', cost: 0, odds: [[0.3, '흐지부지 끝남', 0], [0.7, '배상 700만 · 브랜드 −5', -1]],
        apply() { if (roll(this) === 0) return '상대가 더 문제 삼지 않았다.'; S.me.cash -= 7000000; S.me.B = Math.max(0, S.me.B - 5); return '소송이 들어왔다. 배상 700만, 브랜드 −5.'; } },
      { label: '역으로 맞소송을 건다', note: '300만 · 이기면 손해배상을 받는다', cost: 3000000, gamble: true,
        odds: [[0.35, '배상금 +1,500만 · 브랜드 +4', 1], [0.65, '패소 · 배상 800만 · 브랜드 −3', -1]],
        apply() { if (roll(this) === 0) { S.me.cash += 15000000; S.me.B += 4; return '맞소송에서 이겼다! 배상금 1,500만, 브랜드 +4.'; }
          S.me.cash -= 8000000; S.me.B = Math.max(0, S.me.B - 3); return '맞소송에서 졌다. 배상 800만, 브랜드 −3.'; } },
    ],
  },
  channel: {
    title: '배달 앱이 입점을 제안했다',
    body: '지역 배달 앱이 우리 가게를 첫 화면에 걸어주겠다고 한다. 입점비가 들지만 손님이 늘 수 있다.',
    def: 0, random: true,
    options: [
      { label: '거절한다', note: '변화 없음', cost: 0, sure: '변화 없음', apply() {} },
      { label: '입점한다', note: '150만', cost: 1500000, odds: [[0.7, '15일간 내 가게 매력 +10%', 1], [0.3, '브랜드 +2', 0]],
        apply() { if (roll(this) === 0) { addEffect({ key: 'channel', label: '배달 앱 입점 · 내 가게 매력 +10%', meAttract: 1.10, days: 15 }); return '주문이 늘기 시작했다. 15일간 내 가게 매력 +10%.'; } S.me.B += 2; return '입점은 했지만 노출이 적었다. 브랜드 +2.'; } },
      { label: '독점 계약을 맺는다', note: '600만 · 앱이 뜨면 손님을 쓸어 담는다', cost: 6000000, gamble: true,
        odds: [[0.35, '30일간 내 가게 매력 +25%', 1], [0.65, '앱이 시들해짐 · 브랜드 −2', -1]],
        apply() { if (roll(this) === 0) { addEffect({ key: 'channel', label: '배달 앱 독점 · 내 가게 매력 +25%', meAttract: 1.25, days: 30 }); return '앱이 동네 1위가 됐다! 30일간 내 가게 매력 +25%.'; }
          S.me.B = Math.max(0, S.me.B - 2); return '앱이 금세 시들해졌다. 독점 계약금만 날렸다. 브랜드 −2.'; } },
    ],
  },
  automation: {
    title: '자동화 설비 할인 패키지 제안',
    body: '설비 업체가 포장 자동화 기계를 할인가에 주겠다고 한다. 들여놓으면 개당 원가가 줄어든다.',
    def: 0, random: true,
    options: [
      { label: '지나친다', note: '변화 없음', cost: 0, sure: '변화 없음', apply() {} },
      { label: '설비를 들인다', note: '500만', cost: 5000000, odds: [[0.7, '개당 원가 −6% (영구)', 1], [0.3, '개당 원가 −2% (영구)', 0]],
        apply() { if (roll(this) === 0) { S.me.costMod *= 0.94; return '설비가 잘 돌아간다. 개당 원가 −6% (영구).'; } S.me.costMod *= 0.98; return '설치가 늦어져 효과가 작다. 개당 원가 −2% (영구).'; } },
      { label: '시제품 로봇 라인에 건다', note: '800만 · 검증 안 된 최신 설비', cost: 8000000, gamble: true,
        odds: [[0.35, '개당 원가 −15% (영구)', 1], [0.65, '잦은 고장 · 원가 −3% · 수리비 200만', -1]],
        apply() { if (roll(this) === 0) { S.me.costMod *= 0.85; return '로봇 라인이 완벽하게 돌아간다! 개당 원가 −15% (영구).'; }
          S.me.costMod *= 0.97; S.me.cash -= 2000000; return '로봇이 자꾸 멈춘다. 수리비 200만, 원가는 −3%에 그쳤다.'; } },
    ],
  },
  recall: {
    title: '불량품 민원이 들어왔다',
    body: '일부 제품에서 불량이 나왔다는 민원이 접수됐다. 아직 크게 퍼지지는 않았다.',
    def: 1, random: true,
    options: [
      { label: '자발적으로 리콜한다', note: '350만 · 신뢰 회복', cost: 3500000, sure: '브랜드 +3 · 품질 +0.2', apply() { S.me.B += 3; S.me.Q = Math.min(10, S.me.Q + 0.2); return '빠른 리콜로 오히려 칭찬을 받았다. 브랜드 +3, 품질 +0.2.'; } },
      { label: '조용히 처리한다', note: '120만', cost: 1200000, odds: [[0.6, '조용히 마무리', 0], [0.4, '브랜드 −8 · 보상 150만', -1]],
        apply() { if (roll(this) === 0) return '조용히 마무리됐다.'; S.me.B = Math.max(0, S.me.B - 8); S.me.cash -= 1500000; return '숨긴 사실이 알려졌다. 브랜드 −8, 보상금 150만.'; } },
      { label: '무시한다', note: '0원 · 매우 위험', cost: 0, odds: [[0.2, '더 커지지 않음', 0], [0.8, '브랜드 −12 · 배상 300만', -1]],
        apply() { if (roll(this) === 0) return '다행히 더 커지지 않았다.'; S.me.B = Math.max(0, S.me.B - 12); S.me.cash -= 3000000; return '불량 소식이 뉴스에 났다. 브랜드 −12, 배상 300만.'; } },
    ],
  },
  rent: {
    title: '건물주가 임대료 인상을 통보했다',
    body: '재계약을 앞두고 건물주가 보증금을 올려 달라고 한다. 협상해 볼 수도 있고, 매장 일부를 돌려주고 버틸 수도 있다.',
    def: 0, random: true,
    options: [
      { label: '그대로 재계약한다', note: '400만 · 확실', cost: 4000000, sure: '재계약 완료', apply() { return '재계약을 마쳤다.'; } },
      { label: '협상한다', note: '0원', cost: 0, odds: [[0.5, '추가 비용 없음', 1], [0.5, '더 비싸게 재계약 · 900만', -1]],
        apply() { if (roll(this) === 0) return '건물주가 한발 물러섰다. 추가 비용 없음.'; S.me.cash -= 9000000; return '협상이 틀어져 훨씬 비싸게 재계약했다. 900만 지출.'; } },
      { label: '매장 일부를 반납한다', note: '0원', cost: 0, sure: '가게 매력 −6% (영구)', apply() { S.me.storeMod = Math.max(0.85, S.me.storeMod * 0.94); return '매장을 줄였다. 가게 매력 −6%.'; } },
    ],
  },
  popup: {
    title: '근처 공연장에서 대형 행사가 열린다',
    body: '이번 주 근처 공연장에 큰 행사가 잡혔다. 임시 매대를 내면 지나가는 손님을 잡을 수 있지만 날씨가 변수다.',
    def: 0, random: true,
    options: [
      { label: '평소대로 영업한다', note: '변화 없음', cost: 0, sure: '변화 없음', apply() {} },
      { label: '임시 매대를 낸다', note: '150만', cost: 1500000, odds: [[0.7, '5일간 내 가게 매력 +20%', 1], [0.3, '비 · 브랜드 +1', 0]],
        apply() { if (roll(this) === 0) { addEffect({ key: 'popup', label: '행사장 임시 매대 · 내 가게 매력 +20%', meAttract: 1.2, days: 5 }); return '행사 손님이 몰렸다. 5일간 내 가게 매력 +20%.'; } S.me.B += 1; return '비가 와서 행사가 작아졌다. 브랜드 +1.'; } },
      { label: '대형 부스로 승부한다', note: '500만 · 날씨가 맞으면 대박', cost: 5000000, gamble: true,
        odds: [[0.4, '7일간 내 가게 매력 +45% · 브랜드 +4', 1], [0.6, '비 · 브랜드 +1', -1]],
        apply() { if (roll(this) === 0) { S.me.B += 4; addEffect({ key: 'popup', label: '행사장 대형 부스 · 내 가게 매력 +45%', meAttract: 1.45, days: 7 }); return '날씨가 받쳐 줬다! 7일간 내 가게 매력 +45%, 브랜드 +4.'; }
          S.me.B += 1; return '비가 쏟아져 대형 부스가 텅 비었다. 부스비 −500만에 브랜드 +1뿐이다.'; } },
    ],
  },
  poach: {
    title: '경쟁사 숙련 직원이 이직하고 싶어 한다',
    body: '옆 가게에서 오래 일한 직원이 우리 가게로 옮기고 싶다고 연락해 왔다. 데려오면 경쟁사에는 타격이지만 비용이 든다.',
    def: 0, random: true,
    options: [
      { label: '거절한다', note: '변화 없음', cost: 0, sure: '변화 없음', apply() {} },
      { label: '정식으로 채용한다', note: '200만', cost: 2000000, sure: '품질 +0.4 · 브랜드 +2 · 선두 경쟁사 품질 −0.4', apply() { S.me.Q = Math.min(10, S.me.Q + 0.4); S.me.B += 2; const lr = leadRival(); if (lr) lr.Q = Math.max(1, lr.Q - 0.4); return `숙련 직원이 합류했다. 품질 +0.4, 브랜드 +2${lr ? `, ${lr.name} 품질 −0.4` : ''}.`; } },
      { label: '성과급 조건으로 채용한다', note: '50만', cost: 500000, odds: [[0.6, '품질 +0.3 · 브랜드 +1', 1], [0.4, '오지 않음', 0]],
        apply() { if (roll(this) === 0) { S.me.Q = Math.min(10, S.me.Q + 0.3); S.me.B += 1; return '조건에 합의했다. 품질 +0.3, 브랜드 +1.'; } return '조건이 맞지 않아 결국 오지 않았다.'; } },
      { label: '그 팀을 통째로 빼 온다', note: '500만 · 계약 분쟁 위험', cost: 5000000, gamble: true,
        odds: [[0.4, '품질 +1.0 · 브랜드 +8 · 선두 경쟁사 품질 −0.8', 1], [0.6, '분쟁 · 배상 300만 · 품질 +0.2', -1]],
        apply() { const lr = leadRival();
          if (roll(this) === 0) { S.me.Q = Math.min(10, S.me.Q + 1); S.me.B += 8; if (lr) lr.Q = Math.max(1, lr.Q - 0.8); return `팀 전체가 넘어왔다! 품질 +1.0, 브랜드 +8${lr ? `, ${lr.name} 품질 −0.8` : ''}.`; }
          S.me.Q = Math.min(10, S.me.Q + 0.2); S.me.cash -= 3000000; return '전 직장과 계약 분쟁이 붙었다. 배상금 −300만, 남은 한 명 덕에 품질 +0.2.'; } },
    ],
  },
};
/* ① 경쟁사 공세 대응: 공세가 시작될 때 뜬다 (게임 이론 — 상대 할인에 똑같이 맞서면 둘 다 덜 남는다) */
const evRv = () => (S.event && rivalById(S.event.who)) || leadRival() || S.main;
PEVENTS.counter = {
  get title() { const e = S.event || {}; return `${evRv().name}의 '${e.label || '할인'}' 공세, 어떻게 맞설까?`; },
  get body() { const e = S.event || {}; return `${evRv().name}${josa(evRv().name, '이', '가')} ${e.days || 5}일 동안 값을 ${Math.round((1 - (e.mult || 0.85)) * 100)}% 내린다. 똑같이 내리면 손님은 지키지만 둘 다 덜 남는다(가격 전쟁). 버티면 마진은 지키고 가격에 예민한 손님을 잠시 내준다. 가격 말고 다른 무기로 맞설 수도 있다.`; },
  def: 1,
  options: [
    { get label() { return `맞대응 할인 ${Math.round((1 - ((S.event && S.event.mult) || 0.85)) * 100)}%`; }, note: '상대 공세가 끝나면 같이 끝 · 판촉 할인과는 큰 쪽만 적용', cost: 0, sure: '손님은 지키고 마진은 깎인다 · 상대 공세 2일 단축',
      apply() { const e = S.event, rv = evRv();
        if (rv && rv.attackLeft > 2) rv.attackLeft -= 2;
        // 내 할인은 상대 공세가 끝나는 날 같이 끝난다 (endDay에서도 공세가 끝나면 지운다)
        addEffect({ key: 'counter', who: rv && rv.id, label: `맞대응 할인 · 판매가 −${Math.round((1 - e.mult) * 100)}%`, priceMul: e.mult, days: rv && rv.attackLeft > 0 ? rv.attackLeft : e.days }); return `똑같이 값을 내렸다. ${rv ? rv.name + josa(rv.name, '은', '는') : '상대는'} 공세가 안 먹히자 2일 일찍 접을 기세다.`; } },
    { label: '버틴다', note: '0원', cost: 0, sure: '마진 유지 · 알뜰형 손님을 잠시 내준다', apply() { return '가격을 지키며 공세가 끝나길 기다린다.'; } },
    { label: '차별화 광고', note: '300만', cost: 3000000, sure: '브랜드 +3 · 품질형·유행형 손님 +15%',
      apply() { const e = S.event; S.me.B += 3; addEffect({ key: 'counterAd', label: '차별화 광고 · 품질형·유행형 매력 +15%', seg: { quality: 1.15, trend: 1.15 }, days: (e.days || 5) + 3 }); return '가격 대신 "우리 물건이 낫다"로 맞섰다. 브랜드 +3.'; } },
    { label: '단골 쿠폰 발송', note: '100만', cost: 1000000, sure: '단골 손님 +35%',
      apply() { const e = S.event; addEffect({ key: 'counterLoyal', label: '단골 쿠폰 · 단골 매력 +35%', seg: { loyal: 1.35, normal: 1.05 }, days: (e.days || 5) + 2 }); return '단골에게 쿠폰을 보냈다. 다니던 손님부터 지킨다.'; } },
    { label: '끝장 가격전 (25% 할인)', note: '전단 200만 · 상대가 먼저 무너지길 건다', cost: 2000000, gamble: true,
      odds: [[0.4, '상대가 공세를 접음 · 7일간 내 가게 매력 +20% · 브랜드 +3', 1], [0.6, '출혈 경쟁 · 5일간 판매가 −25%', -1]],
      apply() { const rv = evRv();
        if (roll(this) === 0) { if (rv && rv.attackLeft > 1) rv.attackLeft = 1; S.me.B += 3; addEffect({ key: 'priceWarWin', label: '가격전 승리 · 내 가게 매력 +20%', meAttract: 1.2, days: 7 }); return `${rv ? rv.name + josa(rv.name, '이', '가') : '상대가'} 먼저 손을 들었다! 공세가 내일 끝나고 7일간 내 가게 매력 +20%, 브랜드 +3.`; }
        addEffect({ key: 'priceWar', label: '끝장 가격전 · 판매가 −25%', priceMul: 0.75, days: 5 }); return `${rv ? rv.name + josa(rv.name, '은', '는') : '상대는'} 물러서지 않았다. 출혈 경쟁으로 5일간 판매가 −25%.`; } },
  ],
};
export const RANDOM_EVENT_KEYS = Object.keys(PEVENTS).filter(k => PEVENTS[k].random);

/* 외부 충격: 결정 없이 일정 기간 시장 전체(나·경쟁사 모두)에 영향 */
export const SHOCKS = {
  rateUp:    { title: '기준금리 인상', body: '중앙은행이 기준금리를 올렸다. 대출 이자가 늘어난다.', bad: true, w: 1, days: 10, rate: 0.005, label: '금리 인상 · 대출 월 +0.5%p' },
  rateDown:  { title: '기준금리 인하', body: '중앙은행이 기준금리를 내렸다. 대출 이자가 줄어든다.', w: 1, days: 10, rate: -0.003, label: '금리 인하 · 대출 월 −0.3%p' },
  fxUp:      { title: '환율 급등', body: '원달러 환율이 뛰어 수입 원료값이 올랐다.', bad: true, w: 0.8, days: 8, cost: 1.08, label: '환율 급등 · 원가 +8%' },
  rawUp:     { title: '국제 원자재값 폭등', body: '국제 원자재 가격이 크게 올랐다. 장기 계약을 맺은 가게는 영향을 받지 않는다.', bad: true, w: 1, days: 6, cost: 1.12, label: '원자재 폭등 · 원가 +12%' },
  rawDown:   { title: '국제 원자재값 하락', body: '국제 원자재 가격이 내렸다.', w: 1, days: 6, cost: 0.92, label: '원자재 하락 · 원가 −8%' },
  moodDown:  { title: '소비 심리 위축', body: '경기 불안 뉴스가 이어지며 사람들이 지갑을 닫았다.', bad: true, w: 1, days: 6, demand: 0.85, mix: { thrift: 0.08 }, label: '소비 위축 · 손님 −15% · 알뜰형 증가' },
  moodUp:    { title: '소비 심리 회복', body: '좋은 소식이 이어지며 거리에 사람이 늘었다.', w: 1, days: 6, demand: 1.12, mix: { trend: 0.05 }, label: '소비 회복 · 손님 +12% · 유행형 증가' },
  stimulus:  { title: '정부 경기 부양책 발표', body: '정부가 지역 상품권과 소비 쿠폰을 풀었다. 다음 달 경기는 성장 국면이 된다.', w: 0.7, days: 5, demand: 1.08, phase: 1, label: '부양책 · 손님 +8%' },
  austerity: { title: '긴축 정책 발표', body: '정부가 지출을 줄이겠다고 발표했다. 다음 달 경기는 위축 국면이 된다.', bad: true, w: 0.7, days: 5, demand: 0.92, phase: 3, mix: { thrift: 0.05 }, label: '긴축 · 손님 −8%' },
  epidemic:  { title: '감염병 유행', body: '감염병이 번지며 거리에 사람이 줄고 물류도 막혔다.', bad: true, w: 0.3, days: 8, demand: 0.75, cost: 1.06, mix: { loyal: 0.10 }, label: '감염병 · 손님 −25%, 원가 +6% · 단골 증가' },
};

/* ---------- 상태 ---------- */
export let S = null;
export function setS(v) { S = v; }
// 화면 쪽이 채운다 (브라우저에서만 그릴 수 있는 신규 경쟁사 초상화)
export const ENTRANT_IMG = {};
export const pauses = new Set(['start']);
export const D = () => DIFF[S.cfg.diff];
// 결정 창 시간 제한 (멀티는 시간이 모두에게 같이 흘러서 정지 중 결정이 없다: 늘 제한 시간)
export const evT = () => (S.players ? TICKS : D().pauseDecide ? null : TICKS);
export const isPaused = () => pauses.size > 0;
export const locked = () => isPaused() && !D().pauseDecide && !(S && S.players);   // 공유 시장은 시간이 모두에게 같이 흘러서 늘 결정할 수 있다
export const dateOf = g => ({ m: Math.floor(g / DPM) + 1, d: (g % DPM) + 1 });
export const dateLabel = g => { const t = dateOf(Math.min(g, MONTHS * DPM - 1)); return `${t.m}월 ${t.d}일차`; };

export function rand() {
  let a = S.rs = (S.rs + 0x6D2B79F5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
// 추가 이벤트 전용 난수: 기존 시장 흐름(시드)이 바뀌지 않도록 따로 돌린다
export function rand2() {
  let a = S.rs2 = (S.rs2 + 0x6D2B79F5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
// 손님 선택 전용 난수 (시드로 정해짐, 시장 흐름과 따로 돈다)
export function rand4() {
  let a = S.rs4 = (S.rs4 + 0x6D2B79F5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
// 시장 설정 전용 난수 (뉴웨이브 능력치·정기 이벤트 날짜·경쟁사 입점 시기)
export function rand5() {
  let a = S.rs5 = (S.rs5 + 0x6D2B79F5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
// 지금 거리 손님 구성 (경기 + 외부 충격)
export function segMix() {
  const w = SEGS.map(sg => Math.max(0.02, SEG_MIX[sg.key][S.phase] + S.effects.reduce((a, e) => a + ((e.mix && e.mix[sg.key]) || 0), 0)));
  const t = w.reduce((a, b) => a + b, 0); return w.map(x => x / t);
}
// 한 유형의 손님이 각 가게를 고를 확률
export function segProbs(sg, stores, ph) {
  let w;
  if (sg.loyal) {
    // 단골: 다니던 가게(단골 비중)로 간다. 15% 넘게 비싸지거나 품질이 크게 밀리면 조금씩 떠난다
    const minP = Math.min(...stores.map(x => x.p)), maxQ = Math.max(...stores.map(x => x.Q));
    w = stores.map(x => x.L * (x.p > minP * 1.15 ? 0.6 : 1) * (x.Q < maxQ - 1.5 ? 0.75 : 1) * Math.pow(REF / x.p, ph.elas * 0.3) * x.mod * ((x.seg && x.seg.loyal) || 1));
    if (!(w.reduce((a, b) => a + b, 0) > 0)) return segProbs(SEGS[4], stores, ph);
  } else {
    w = stores.map(x => { const a = Math.pow(x.Q, sg.qExp) * (1 + sg.bMul * x.B / 100) * Math.pow(REF / x.p, ph.elas * sg.elasMul) * x.mod * ((x.seg && x.seg[sg.key]) || 1) * (x.style === sg.focus ? 1.1 : 1); return a * a; });
  }
  const t = w.reduce((a, b) => a + b, 0); return w.map(x => x / t);
}
// 조사: 받침이 있으면 a, 없으면 b ('으로/로'는 ㄹ 받침이면 '로')
export function josa(w, a, b, ro) {
  const c = w.charCodeAt(w.length - 1); if (c < 0xAC00 || c > 0xD7A3) return b;
  const jong = (c - 0xAC00) % 28; return jong === 0 || (ro && jong === 8) ? b : a;
}
export const iga = w => w + josa(w, '이', '가');
// 신규 경쟁사 등장 순서 전용 난수 (시드로 정해짐)
export function rand3() {
  let a = S.rs3 = (S.rs3 + 0x6D2B79F5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
/* 경쟁사 목록: S.rivals[칸] (칸 = 거리에서 내 가게 오른쪽 자리 순서) */
export const openRivals = () => S.rivals.filter(r => r.state === 'open');
export const openCount = () => (S.players ? alive().length : 1) + openRivals().length;
export const rivalById = id => S.rivals.find(r => r.id === id) || (S.gone || []).find(r => r.id === id);
export const priceOf = r => Math.round(r.base * r.mult / 100) * 100;
export const shownPrice = r => D().infoDelay ? r.shownP : priceOf(r);
export const leadRival = () => openRivals().reduce((b, r) => (!b || (r.lastShare ?? 0) > (b.lastShare ?? 0) ? r : b), null);
export function mkRival(o) {
  return { id: S.nextId++, mult: 1, attackLeft: 0, cooldown: 0, retrench: false, lastAdj: -99, label: '', state: 'open', negMonths: 0,
    dayShare: 0, dayU: 0, lastShare: null, lastDayShare: null, shownP: o.base, costMod: 1, tier: 0, attackBias: 0, loyal: 0.04, ...o };
}
// 경쟁 단계가 오를수록 새 가게가 강해진다 (단계마다 품질·브랜드·자금·공세 성향)
export const ESC = { q: 0.8, b: 10, cash: 12000000, bias: 0.05 };
export function mkEntrant(arch, tier) {
  const t = tier - 1, e = S.cfg.esc || ESC;
  return mkRival({ name: arch.name, key: arch.key, style: arch.style, colors: arch.colors,
    ceo: { name: arch.ceo, tag: arch.tag, img: ENTRANT_IMG[arch.key], lines: arch.lines },
    base: arch.base, floor: arch.floor, cap: arch.cap, Q: Math.min(9, arch.Q + e.q * t + D().rvQ), B: arch.B + e.b * t + D().rvB, cash: (arch.cash + e.cash * t) * BAL.rivalCash,
    tier, attackBias: e.bias * t, openedAt: S.g });
}
// 경쟁사 대표 한마디: 거리 장면 말풍선 + 오른쪽 카드에 표시
export function rivalSay(key, rv) {
  rv = rv || leadRival() || S.main; if (!rv) return;
  const lines = rv.ceo.lines[key]; if (!lines || !lines.length) return;
  S.sayIdx = S.sayIdx || {};
  const k = rv.id + ':' + key, i = S.sayIdx[k] || 0; S.sayIdx[k] = i + 1;
  S.say = { key, who: rv.id, text: lines[i % lines.length], g: S.g, t: Date.now() };
}
export function worsenCredit() { S.me.credit = Math.min(3, S.me.credit + 1); }
export function addEffect(e) {
  S.effects = S.effects.filter(x => x.key !== e.key);
  S.effects.push({ ...e, until: S.g + e.days });
}
export const effMul = (field, filter = () => true) => S.effects.filter(filter).reduce((m, e) => m * (e[field] ?? 1), 1);
export const effSum = field => S.effects.reduce((m, e) => m + (e[field] ?? 0), 0);
export const blankMon = () => ({ rev: 0, var: 0, fixed: 0, invest: 0, interest: 0, uM: 0, uR: 0, rvRev: 0, rvVar: 0, shareSum: 0, relSum: 0, nSum: 0, ticks: 0, priceSum: 0, rpSum: 0, emerg: false,
  visitors: 0, buyers: 0, units: 0, meVisit: 0, meBuy: 0, seg: Object.fromEntries(SEGS.map(sg => [sg.key, { visit: 0, buy: 0, all: 0, me: 0 }])) });
// 경쟁사 가격(여러 곳이면 평균)
export const rivalPrice = () => {
  const o = openRivals().map(priceOf).concat(S.players ? alive().filter(k => k !== S.cur).map(k => pv(k).me.price) : []);   // 멀티: 다른 플레이어 가게도 경쟁사
  return o.length ? Math.round(avg(o) / 100) * 100 : 12000;
};

export let hooks = { news() {}, slow() {}, banner() {}, event() {}, end() {}, tip() {}, spawn() {}, act() {} };

export function news(text, kind = 'info') {
  if (S.players && BC) {   // 멀티: 거리 전체 소식은 모든 플레이어 기록에
    const seen = new Set();
    for (const k of S.order) { const L = pv(k).log; if (!seen.has(L)) { seen.add(L); L.push({ g: S.g, text, kind }); } }
  } else S.log.push({ g: S.g, text, kind });
  hooks.news();
}

// 플레이어 가게 하나 (시작 포인트·경영 계약 반영)
export function mkMe(cfg) {
  const d = DIFF[cfg.diff], al = cfg.alloc || { q: 0, b: 0 };
  const me = { price: 12000, Q: 5 + (cfg.qStep ?? ALLOC_Q) * al.q, B: 30 + (cfg.bStep ?? ALLOC_B) * al.b, cash: Math.round(30000000 * d.cash), debt: 0, emerg: 0, credit: 1, supplier: 1, supplierUntil: -1, locked: false, everBorrowed: false, profitStreak: 0, costMod: 1, storeMod: 1, remodels: 0, memberUntil: 0, loyal: 0.5, policy: 'balance', hours: 'normal', line: 'standard', lineAt: -99, promoAt: -99, soft: 0, softUsed: false, equity: 0, freeQ: cfg.freeQ === false ? 0 : (cfg.qStep ?? ALLOC_Q) * al.q };
  let startCash = Math.round(30000000 * d.cash);
  if (cfg.contract === 'nodebt') { me.cash += 3000000; startCash += 3000000; }
  if (cfg.contract === 'premium') me.B += 10;
  return { me, startCash };
}
export function newGame(cfg) {
  const d = DIFF[cfg.diff];
  const P0 = mkMe(cfg);
  S = {
    cfg, rs: (cfg.seed >>> 0) || 1, g: 0, tick: 0, dayFrac: 0, dayShare: 0, phase: 2,
    me: P0.me,
    rivals: [], gone: [], nextId: 1, tier: 1, entries: [],
    pending: [], mon: blankMon(), months: [], days: [], log: [], decisions: [], attacks: [], event: null,
    shownRp: 12000, lastLoggedPrice: 12000, ended: null, forced: {}, sched: [], startCash: P0.startCash,
    rs2: (((cfg.seed >>> 0) || 1) ^ 0x9E3779B9) | 0, rs3: (((cfg.seed >>> 0) || 1) ^ 0x51ED270B) | 0, rs4: (((cfg.seed >>> 0) || 1) ^ 0x2545F491) | 0, rs5: (((cfg.seed >>> 0) || 1) ^ 0x7F4A7C15) | 0, effects: [], say: null,
    carry: {}, buyCarry: {}, dayU: { me: 0, all: 0 },
  };
  // 예전엔 고정이던 것들도 시장 번호에 따라 정한다: 뉴웨이브 첫 능력치, 정기 이벤트 날짜, 새 경쟁사 시기
  const r5 = (a, b) => a + Math.floor(rand5() * (b - a + 1));
  const nwBase = r5(116, 124) * 100;
  S.startB = S.me.B;
  S.main = mkRival({ name: '뉴웨이브', key: 'newwave', style: 'main', colors: MAIN_COLORS, ceo: CEO(), base: nwBase, floor: nwBase - 1500, cap: nwBase + 2500,
    Q: r5(45, 55) / 10 + d.rvQ, B: r5(25, 35) + d.rvB, cash: r5(40, 50) * 1000000 * BAL.rivalCash, openedAt: 0, loyal: 0.5 });
  S.shownRp = nwBase;
  const firstOpen = r5(3, 5), secondOpen = Math.min(10, firstOpen + r5(3, 4));   // 새 경쟁사 개업 달
  S.entryMonths = [firstOpen, secondOpen];
  const supplierG = (r5(2, 4) - 1) * DPM + r5(1, 3), festivalG = (r5(7, 10) - 1) * DPM + r5(1, 3);
  S.rivals.push(S.main);
  // 새 경쟁사가 들어오는 차례와 시기: 4월 초, 7~8월 초 (시드로 정해짐)
  S.entrantPool = [...ENTRANTS];
  for (let i = S.entrantPool.length - 1; i > 0; i--) { const j = Math.floor(rand3() * (i + 1)); [S.entrantPool[i], S.entrantPool[j]] = [S.entrantPool[j], S.entrantPool[i]]; }
  S.sched.push({ g: (firstOpen - 1) * DPM - 3, kind: 'construct', slot: null });
  S.sched.push({ g: (secondOpen - 1) * DPM - 3, kind: 'construct', slot: null });
  const chain = 5 + Math.floor(rand() * 2);
  S.chainMonth = chain;
  S.sched.push({ g: (chain - 1) * DPM + 1, kind: 'chainAttack' });   // 월초 결산 창과 겹치지 않게 그달 2일차
  S.forced[chain + 1] = 3;
  S.sched.push({ g: supplierG, kind: 'pevent', key: 'supplier' });
  S.sched.push({ g: festivalG, kind: 'pevent', key: 'festival' });
  const rm = rand() < 0.5 ? 4 : 10; S.sched.push({ g: (rm - 1) * DPM + Math.floor(rand() * DPM), kind: 'review' });
  const mm = rand() < 0.5 ? 2 : 11; S.sched.push({ g: (mm - 1) * DPM + Math.floor(rand() * DPM), kind: 'material' });
  scheduleExtraEvents();
  news(`${cfg.randomMarket ? '랜덤으로 뽑힌 ' : ''}시장 ${cfg.seed}번에서 영업을 시작했다. 같은 거리에 경쟁사 뉴웨이브 상사(대표 ${CEO().name}, 품질 ${S.main.Q.toFixed(1)} · 브랜드 ${S.main.B} · ${fmtWon(nwBase)})가 있다. 몇 달 뒤에는 새 가게들도 들어온다.`);
  rivalSay('start', S.main);
}

// 결정 이벤트(2~12월, 달마다 35%)와 외부 충격(달마다 35%)을 시드에 따라 배치
export function scheduleExtraEvents() {
  const taken = new Set(S.sched.map(it => it.g));
  const freeDay = (month) => {
    for (let tries = 0; tries < 8; tries++) {
      const g = (month - 1) * DPM + 1 + Math.floor(rand2() * (DPM - 1));
      if (!taken.has(g)) { taken.add(g); return g; }
    }
    return null;
  };
  const pool = [...RANDOM_EVENT_KEYS];
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rand2() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  for (let m = 2; m <= MONTHS && pool.length; m++) {
    if (rand2() < 0.35) { const g = freeDay(m); if (g != null) S.sched.push({ g, kind: 'pevent', key: pool.shift() }); }
  }
  // 경제 충격: 난도가 오를수록 자주 오고, 나쁜 소식(bad) 비중이 커진다
  const d = D(), keys = Object.keys(SHOCKS), wOf = k => SHOCKS[k].w * (SHOCKS[k].bad ? d.badShock : 1), weight = keys.reduce((s, k) => s + wOf(k), 0);
  for (let m = 1; m <= MONTHS; m++) {
    if (rand2() >= d.shock) continue;
    let r = rand2() * weight, key = keys[0];
    for (const k of keys) { r -= wOf(k); if (r <= 0) { key = k; break; } }
    const g = freeDay(m); if (g != null) S.sched.push({ g, kind: 'shock', key });
  }
}

/* ---------- 엔진: ¼일 틱 ---------- */
export function engineTick() {
  if (S.players) return mpTick();
  const ph = PHASES[S.phase], me = S.me, m = S.mon;
  const open = openRivals(), n = 1 + open.length;
  // 이 거리의 가게들 (0번 = 내 가게)
  const myP = myPrice();
  const stores = [{ r: null, p: myP, Q: me.Q + (myPolicy().qAdd || 0), B: me.B, mod: myAttractMul(), seg: mySegMod(), style: 'me', L: me.loyal * (me.memberUntil > S.g ? 1.5 : 1) }]
    .concat(open.map(r => ({ r, p: priceOf(r), Q: r.Q, B: r.B, mod: 1, style: r.style, L: r.loyal })));
  const avgP = stores.reduce((s, x) => s + x.p, 0) / n;
  const tf = clamp(Math.pow(REF / avgP, 0.6), 0.5, 1.5);
  // ① 거리 방문자 → ② 구매율 → ③ 1인당 구매량 (세 배율을 곱하면 기존 경기 배율과 같다)
  const visitUnits = BASE * TRAFFIC[S.phase] * (0.94 + rand() * 0.12) / TICKS * effMul('demand') * marketSize(n) / CONV_BASE;
  const conv = clamp(CONV_BASE * CONV[S.phase] * tf, 0.05, 1), basket = BASKET[S.phase];
  const mix = segMix();
  const G = UPC * marketSize(n);   // 화면 속 1명이 나타내는 손님 수 (거리가 커지면 1명이 더 많은 손님을 뜻한다)
  S.groupSize = G;
  const probs = SEGS.map(sg => segProbs(sg, stores, ph));
  const units = stores.map(() => 0), visit = stores.map(() => 0);
  const spawn = [];
  // 유형별 손님 무리를 가게마다 나눠 보낸다: 기대 인원에 약간의 운(±15%)을 섞고, 소수점은 다음 틱으로 넘긴다
  SEGS.forEach((sg, k) => {
    const exp = visitUnits * mix[k] / G, seg = m.seg[sg.key], pr = probs[k];
    stores.forEach((st, i) => {
      const key = (st.r ? st.r.id : 0) + ':' + k;
      S.carry[key] = (S.carry[key] ?? rand4()) + exp * pr[i] * (0.85 + 0.3 * rand4());
      while (S.carry[key] >= 1) {
        S.carry[key] -= 1;
        S.buyCarry[key] = (S.buyCarry[key] ?? rand4()) + conv;
        const buy = S.buyCarry[key] >= 1; if (buy) S.buyCarry[key] -= 1;
        const u = buy ? G * basket : 0;
        visit[i] += G; units[i] += u;
        seg.visit += G; if (buy) { seg.buy += G; seg.all += u; if (i === 0) seg.me += u; }
        spawn.push({ t: i === 0 ? 'me' : S.rivals.indexOf(st.r), buy, seg: k });
      }
    });
  });
  const total = units.reduce((s, u) => s + u, 0);
  const shareOf = i => total > 0 ? units[i] / total : 1 / n;
  const sM = shareOf(0), uM = units[0];
  const shockCost = effMul('cost'), shockCostMe = me.locked ? effMul('cost', e => e.key !== 'rawUp' && e.key !== 'fxUp') : shockCost;
  const cM = unitCost(me.Q - me.freeQ) * me.supplier * me.costMod * shockCostMe * myCostMul() * effMul('unitMul');
  me.cash += uM * (myP - cM); S.dayGP = (S.dayGP || 0) + uM * (myP - cM);
  const xf = extraFixedRate() / (DPM * TICKS); me.cash -= xf; m.xFixed = (m.xFixed || 0) + xf;
  let uR = 0, rRev = 0, rVar = 0;
  S.dayU.all += total; S.dayU.me += uM;
  stores.forEach((st, i) => {
    if (!st.r) return;
    const r = st.r, u = units[i], c = unitCost(r.Q) * r.costMod * shockCost;
    r.cash += u * (st.p - c); r.dayShare += shareOf(i); r.dayU += u;
    r.lastShare = S.dayU.all > 0 ? r.dayU / S.dayU.all : 1 / n;
    uR += u; rRev += u * st.p; rVar += u * c;
  });
  m.rev += uM * myP; m.var += uM * cM; m.uM += uM; m.uR += uR; m.rvRev += rRev; m.rvVar += rVar;
  m.visitors += visit.reduce((s, v) => s + v, 0); m.buyers += spawn.filter(x => x.buy).length * G; m.units += total; m.meVisit += visit[0];
  m.meBuy += spawn.filter(x => x.buy && x.t === 'me').length * G;
  m.shareSum += sM; m.relSum += relShare(sM, n); m.nSum += n; m.ticks++; m.priceSum += myP; m.rpSum += uR > 0 ? rRev / uR : (n > 1 ? (avgP * n - me.price) / (n - 1) : me.price);
  S.dayShare += sM; S.lastShare = S.dayU.all > 0 ? S.dayU.me / S.dayU.all : sM; S.dayN = (S.dayN || 0) + n;
  hooks.spawn(spawn);
  if (S.event && S.event.ticksLeft != null) {
    S.event.ticksLeft--;
    if (S.event.ticksLeft <= 0) resolveEvent(PEVENTS[S.event.key].def, true);
  }
  S.tick++;
  if (S.tick >= TICKS) { S.tick = 0; endDay(); }
}

export function endDay() {
  if (S.players) return mpEndDay();
  const me = S.me;
  const n = (S.dayN || TICKS * openCount()) / TICKS, share = S.dayShare / TICKS;
  S.days.push({ g: S.g, share, rel: relShare(share, n), n, cash: me.cash, price: me.price, rp: rivalPrice(), phase: S.phase, att: S.rivals.some(r => r.attackLeft > 0), gp: S.dayGP || 0, u: S.dayU.me });
  S.dayShare = 0; S.dayN = 0; S.dayGP = 0;
  // 단골 비중: 그날 많이 판 가게일수록 단골이 쌓인다 (멤버십 중이면 내 단골이 덜 빠진다)
  const dayAll = S.dayU.all, opn = openRivals();
  if (dayAll > 0) {
    me.loyal = me.loyal * (me.memberUntil > S.g ? 0.96 : 0.9) + 0.1 * S.dayU.me / dayAll;
    for (const r of opn) r.loyal = r.loyal * 0.9 + 0.1 * r.dayU / dayAll;
    const t = me.loyal + opn.reduce((a, r) => a + r.loyal, 0); me.loyal /= t; for (const r of opn) r.loyal /= t;
  }
  S.dayU = { me: 0, all: 0 };
  for (const rv of S.rivals) {
    if (rv.state !== 'open') continue;
    rv.lastDayShare = rv.dayShare / TICKS; rv.dayShare = 0; rv.dayU = 0;
    rv.hist = (rv.hist || []).concat(rv.lastDayShare).slice(-3);
    rv.shownP = priceOf(rv);
    if (rv.attackLeft > 0) { rv.attackLeft--; if (rv.attackLeft === 0) { rv.mult = 1; news(`${rv.name}의 할인 공세가 끝났다.`, 'rival'); endCounter(rv); } }
    if (rv.cooldown > 0) rv.cooldown--;
  }
  S.shownRp = rivalPrice();
  // 프리미엄 브랜드: 경쟁사 평균가보다 싸게 판 날은 고급 이미지가 깎인다
  if (hasC('premium') && openRivals().length && myPrice() < rivalPrice()) {
    me.B = Math.max(0, me.B - 0.4);
    if (!S.premWarn) { S.premWarn = true; news('프리미엄 브랜드 계약: 경쟁사보다 싸게 팔아 고급 이미지가 깎이고 있다 (하루 브랜드 −0.4).', 'bad'); hooks.toast?.('프리미엄 이미지가 깎이는 중 — 경쟁사 평균가보다 싸다'); }
  } else S.premWarn = false;
  S.g++;
  if (me.supplierUntil >= 0 && S.g >= me.supplierUntil) { me.supplier = 1; me.supplierUntil = -1; news('원자재 단가가 이전 수준으로 돌아왔다.'); }
  for (const e of S.effects.filter(e => e.until <= S.g)) news(`'${e.label.split(' · ')[0]}' 영향이 끝났다.`);
  S.effects = S.effects.filter(e => e.until > S.g);
  for (const p of S.pending.filter(p => p.at <= S.g)) {
    if (p.who === 'me') { INV[p.kind].apply(me); news(`${INV[p.kind].label} 효과가 나타났다. ${INV[p.kind].effect}.`, 'good'); continue; }
    const rv = rivalById(p.who); if (!rv || rv.state !== 'open') continue;
    if (p.kind === 'q') rv.Q = Math.min(10, rv.Q + 1); else rv.B += brandGain(rv.B, 12);
    news(`${rv.name}의 ${p.kind === 'q' ? '설비 개선이 끝나 품질이 올랐다' : '광고가 효과를 내기 시작했다'}.`, 'rival');
  }
  S.pending = S.pending.filter(p => p.at > S.g);
  if (S.g % DPM === 0) { endMonth(); if (S.ended) return; }
  if (S.g % D().rivalEvery === 0) rivalDecide();
  for (const it of S.sched) if (!it.done && it.g === S.g) { it.done = true; runScheduled(it); }
  hooks.day?.();
}

// 상대 공세가 끝나거나(폐업·자금난 포함) 멈추면 내 맞대응 할인도 같이 끝낸다
export function endCounter(rv) {
  if (S.players && !IN) { IN = 1; try { for (const k of S.order) withP(k, () => endCounter(rv)); } finally { IN = 0; } return; }
  const had = S.effects.some(e => e.key === 'counter' && e.who === rv.id);
  S.effects = S.effects.filter(e => !(e.key === 'counter' && e.who === rv.id));
  if (had) news('상대 공세가 끝나 맞대응 할인도 거뒀다.', 'me');
}
export function startAttack(rv, mult, days, label, quiet) {
  if (!quiet) rivalSay(mult <= 0.7 ? 'attack30' : 'attack15', rv);
  rv.mult = mult; rv.attackLeft = days; rv.cooldown = days + 10; rv.label = label;
  S.attacks.push({ start: S.g, end: S.g + days, label, who: rv.name });
  hooks.sfx?.('attack');
  news(`${iga(rv.name)} '${label}' 공세를 시작했다.`, 'attack');
  hooks.slow(); hooks.tip('attack');
  // ① 공세 대응 카드: 다른 결정 창이 떠 있으면 건너뛴다
  const ev = () => { if (!S.event) { S.event = { key: 'counter', g: S.g, ticksLeft: evT(), who: rv.id, mult, days, label }; hooks.event(); } };
  if (S.players) for (const k of alive()) withP(k, ev); else ev();
}

export function rivalDecide() {
  const last = S.days.length ? S.days[S.days.length - 1] : null;
  for (const rv of openRivals()) decideOne(rv, last);
}
export function decideOne(rv, last) {
  const me = S.me, d = D(), n = openCount();
  // 손님 선택에 운이 섞이므로, 경쟁사는 최근 3일 평균 판매를 보고 판단한다
  const recent = S.days.slice(-3), meRel = recent.length ? avg(recent.map(x => x.rel)) : 0.5;
  const rvRel = rv.hist && rv.hist.length ? relShare(avg(rv.hist), n) : 0.5;
  const pend = kind => S.pending.some(p => p.who === rv.id && (!kind || p.kind === kind));
  const say = key => rivalSay(key, rv);
  if (rv.cash < 0) {
    if (!rv.retrench) { rv.retrench = true; rv.attackLeft = 0; rv.mult = 1; endCounter(rv); rv.base = Math.min(rv.cap + 500, Math.round(rv.base * 1.05 / 100) * 100); news(`${iga(rv.name)} 자금난으로 공세를 멈추고 가격을 올렸다.`, 'rival'); say('retrench'); }
    return;
  }
  rv.retrench = false;
  if (rv.attackLeft > 0) return;
  // 공세는 한 번에 한 가게만 (거리에서 동시에 할인 전쟁이 벌어지면 읽기 어렵다)
  const busy = S.rivals.some(r => r !== rv && r.attackLeft > 0);
  const bias = rv.attackBias + (rv.style === 'aggressive' ? 0.04 : rv.style === 'premium' ? -0.06 : 0);
  if (!busy && rv.cooldown === 0 && meRel > d.attack[1] - bias) return startAttack(rv, 0.70, 5, '파격 할인 30%');
  if (!busy && rv.cooldown === 0 && meRel > d.attack[0] - bias) return startAttack(rv, 0.85, 5, '할인 15%');
  // 기습 공세(도전·극한): 내가 앞서지 않아도 자금에 여유가 있는 가게가 가끔 먼저 친다
  if (!busy && rv.cooldown === 0 && d.raid && rv.cash > 15000000 && rand3() < d.raid) {
    return rv.style === 'aggressive' || rv.cash > 40000000 ? startAttack(rv, 0.70, 5, '기습 할인 30%') : startAttack(rv, 0.85, 5, '기습 할인 15%');
  }
  const mktCost = rv.style === 'ad' ? 4000000 : 5000000;
  if (rvRel < 0.42 && rv.cash > 20000000 && !pend('mkt')) {
    rv.cash -= mktCost; S.pending.push({ who: rv.id, kind: 'mkt', at: S.g + d.delay, start: S.g });
    news(`${iga(rv.name)} 대대적인 광고 캠페인을 시작했다.`, 'rival'); say('investM'); return;
  }
  if (me.Q > rv.Q + 0.4 && rv.cash > 25000000 && !pend('q')) {
    rv.cash -= 10000000; S.pending.push({ who: rv.id, kind: 'q', at: S.g + d.delay, start: S.g });
    news(`${iga(rv.name)} 생산 설비 개선에 들어갔다.`, 'rival'); say('investQ'); return;
  }
  if (rv.cash > 50000000 && S.phase <= 2 && !pend()) {
    if (rv.Q <= me.Q + 0.5 && rv.Q < 10 && rv.style !== 'ad') { rv.cash -= 10000000; S.pending.push({ who: rv.id, kind: 'q', at: S.g + d.delay, start: S.g }); news(`${iga(rv.name)} 남는 자금으로 설비를 늘리기 시작했다.`, 'rival'); say('investQ'); return; }
    if (rv.B < me.B + 10) { rv.cash -= mktCost; S.pending.push({ who: rv.id, kind: 'mkt', at: S.g + d.delay, start: S.g }); news(`${iga(rv.name)} 새 광고를 내걸었다.`, 'rival'); say('investM'); return; }
  }
  if (S.g - rv.lastAdj < DPM) return;
  if (S.phase >= 3 && rv.base > rv.floor) { rv.base = Math.round(rv.base * 0.97 / 100) * 100; rv.lastAdj = S.g; news(`${iga(rv.name)} 기본 가격을 ${fmtWon(rv.base)}으로 내렸다.`, 'rival'); say('priceDown'); return; }
  if (S.phase <= 1 && rvRel > 0.5 && rv.base < rv.cap) { rv.base = Math.round(rv.base * 1.03 / 100) * 100; rv.lastAdj = S.g; news(`${iga(rv.name)} 기본 가격을 ${fmtWon(rv.base)}으로 올렸다.`, 'rival'); say('priceUp'); return; }
  if (myPrice() < rv.base * 0.9 && rvRel < 0.45 && rv.style !== 'premium') { rv.base = Math.max(rv.floor - 1500, Math.round((rv.base + myPrice()) / 2 / 100) * 100); rv.lastAdj = S.g; news(`${iga(rv.name)} 가격을 ${fmtWon(rv.base)}으로 맞췄다.`, 'rival'); say('priceMatch'); }
}

/* 새 경쟁사: 빈 자리(또는 폐업한 자리)에 공사 → 3일 뒤 개업. 들어올 때마다 경쟁 단계가 오른다 */
export function constructEntrant(slot) {
  if (slot == null) { if (S.rivals.length >= maxRivals()) return; slot = S.rivals.length; S.rivals.push(null); }
  const present = new Set(S.rivals.filter(r => r && r.state !== 'closed').map(r => r.key));
  let arch = S.entrantPool.find(a => !present.has(a.key));
  if (!arch) arch = ENTRANTS[0];
  S.entrantPool = S.entrantPool.filter(a => a !== arch).concat([arch]);
  const old = S.rivals[slot];
  if (old) S.gone.push(old);
  S.rivals[slot] = { id: S.nextId++, state: 'coming', name: arch.name, key: arch.key, colors: arch.colors, arch, openAt: S.g + 3, ceo: { name: arch.ceo, tag: arch.tag, img: ENTRANT_IMG[arch.key], lines: arch.lines } };
  S.sched.push({ g: S.g + 3, kind: 'open', slot });
  news(`${old ? '문 닫은 가게 자리' : '거리의 빈 점포'}에서 공사가 시작됐다. 3일 뒤 '${arch.name}'${josa(arch.name, '이', '가')} 문을 연다.`, 'rival');
}
export function openEntrant(slot) {
  const c = S.rivals[slot]; if (!c || c.state !== 'coming') return;
  S.tier++;
  const rv = mkEntrant(c.arch, S.tier - 1);
  rv.id = c.id;
  S.rivals[slot] = rv;
  S.entries.push({ g: S.g, name: rv.name, tier: S.tier });
  news(`새 경쟁사 '${rv.name}'(대표 ${rv.ceo.name}, ${rv.ceo.tag})${josa(rv.ceo.tag, '이', '가')} 개업했다. 경쟁 단계 ${S.tier}.`, 'attack');
  hooks.toast?.(`🏪 새 경쟁사 ${rv.name} 개업 · 경쟁 단계 ${S.tier}`); hooks.sfx?.('open');
  rivalSay('start', rv);
  hooks.slow('새 경쟁사 개업: 1배속으로 감속했다.');
}
export function bankruptRival(rv) {
  rv.state = 'closed'; rv.attackLeft = 0; rv.mult = 1; rv.closedAt = S.g; endCounter(rv);
  S.pending = S.pending.filter(p => p.who !== rv.id);
  news(`${iga(rv.name)} 자금난을 버티지 못하고 문을 닫았다.`, 'good');
  hooks.toast?.(`🔒 ${rv.name} 폐업 — 곧 그 자리에 새 가게가 들어온다`); hooks.sfx?.('close');
  rivalSay('bankrupt', rv);
  const slot = S.rivals.indexOf(rv);
  if (S.g + 2 < MONTHS * DPM - 3) S.sched.push({ g: S.g + 2, kind: 'construct', slot });
}

export function runScheduled(it) {
  if (S.players && !IN) return mpScheduled(it);
  const me = S.me;
  if (it.kind === 'construct') constructEntrant(it.slot);
  else if (it.kind === 'open') openEntrant(it.slot);
  else if (it.kind === 'chainAttack') {
    const rv = S.main.state === 'open' ? S.main : leadRival(); if (!rv) return;
    for (const r of openRivals()) if (r !== rv && r.attackLeft > 0) { r.attackLeft = 0; r.mult = 1; }
    news(`업계 소식: ${iga(rv.name)} 대형 유통망과 공급 계약을 맺었다.`, 'rival');
    rv.attackLeft = 0; rivalSay('chain', rv); startAttack(rv, 0.80, 10, '물량 공세 20%', true);
    rv.cash += 8000000;
  } else if (it.kind === 'pevent') {
    if (S.event) { it.done = false; it.g = S.g + 1; return; }   // 이미 다른 결정이 떠 있으면 하루 미룬다
    S.event = { key: it.key, g: S.g, ticksLeft: evT() };
    hooks.sfx?.('event'); hooks.event();
  } else if (it.kind === 'shock') {
    const sh = SHOCKS[it.key];
    addEffect({ key: it.key, label: sh.label, demand: sh.demand, cost: sh.cost, rate: sh.rate, mix: sh.mix, days: sh.days });
    if (sh.phase != null) { const next = S.months.length + 1; if (S.forced[next] == null) S.forced[next] = sh.phase; }
    news(`[경제 뉴스] ${sh.title}. ${sh.body}`, 'phase');
    hooks.toast?.(`📰 ${sh.title} — ${sh.label.split(' · ')[1] || ''}`); hooks.sfx?.('shock');
  } else if (it.kind === 'review') {
    const best = openRivals().reduce((b, r) => (!b || r.Q > b.Q ? r : b), null);
    const meWin = !best || me.Q >= best.Q;
    (meWin ? me : best).B += 5;
    news(`온라인 리뷰가 퍼졌다: "${meWin ? '캐피상회' : best.name} 물건이 낫다." 브랜드 +5.`, meWin ? 'good' : 'rival');
  } else if (it.kind === 'material') {
    if (!me.locked && me.supplierUntil < 0) { me.supplier = 0.95; me.supplierUntil = S.g + 5; news('원자재 가격이 잠시 내렸다. 5일간 원가 −5%.', 'good'); }
    else news('원자재 가격이 내렸지만 계약 조건 때문에 영향이 없다.');
  }
}

export const canPay = o => o.cost <= 0 || o.cost <= S.me.cash;
function resolveEvent_(idx, timeout) {
  if (!S.event) return;
  const ev = PEVENTS[S.event.key];
  // 시간 초과로 기본 선택지가 처리될 때 돈이 모자라면, 낼 수 있는 가장 싼 선택지로 처리
  // 돈이 드는 선택지만 현금 부족으로 막는다 (0원 선택지는 현금이 마이너스여도 고를 수 있다)
  if (timeout && !canPay(ev.options[idx])) idx = ev.options.reduce((b, o, i) => (o.cost < ev.options[b].cost ? i : b), 0);
  const opt = ev.options[idx];
  if (!canPay(opt)) return false;
  S.me.cash -= opt.cost; S.mon.invest += opt.cost;
  const outcome = opt.apply();
  S.decisions.push({ g: S.g, kind: 'event', text: `${ev.title}: ${opt.label}${timeout ? ' (무대응)' : ''}` });
  news(timeout ? `응답하지 못해 '${opt.label}'로 처리됐다.` : `결정: ${opt.label}.`, timeout ? 'bad' : 'me');
  if (typeof outcome === 'string') { news(outcome, /−|하락|졌다|적발|탈락|틀어|어긋|떠|뉴스에|알려졌다|소송이/.test(outcome) ? 'bad' : 'good'); hooks.toast?.(outcome); }
  S.event = null;
  hooks.event();
  return true;
}

export function pickPhase(prev) {
  const r = rand(); let c = 0;
  for (let i = 0; i < 5; i++) { c += TRANS[prev][i]; if (r < c) return i; }
  return prev;
}

export function endMonth() {
  if (S.players) return mpEndMonth();
  const pre = monthPre();
  rivalsMonth();
  const prev = S.phase;
  S.phase = S.forced[pre.mNo] != null ? S.forced[pre.mNo] : pickPhase(prev);
  const { snap, closedNow } = rivalsClose();
  monthPost(pre, prev, snap, closedNow);
}
// 월말 결산 ①: 내 가게 고정비·이자·예금 이자·브랜드 감소·긴급 운전자금
function monthPre() {
  const me = S.me, m = S.mon;
  const mNo = S.months.length + 1;
  const myFixed = baseFixed();
  me.cash -= myFixed; m.fixed += myFixed + (m.xFixed || 0);   // 방침·영업시간 고정비는 틱마다 이미 현금에서 나갔다
  const intr = interestNow();
  me.cash -= intr; m.interest += intr;
  // 무차입 경영: 빚이 없는 동안 월말 현금에 예금 이자
  if (hasC('nodebt') && !me.everBorrowed && me.cash > 0) { const dep = Math.round(me.cash * 0.003); me.cash += dep; m.deposit = (m.deposit || 0) + dep; }
  if (S.g >= (me.memberUntil || 0)) me.B = Math.max(0, me.B - 1.5);
  if (me.cash < 0) {
    const need = -me.cash; me.emerg += need; me.cash = 0; m.emerg = true;
    if (!me.everBorrowed) { S.borrowedAt = S.g; if (S.cfg.contract === 'nodebt') news('무차입 경영 계약 실패: 긴급 운전자금이 생겼다.', 'bad'); }
    me.everBorrowed = true;
    if (me.credit < 3) me.credit++;
    news(`현금이 모자라 긴급 운전자금 ${fmtM(need)}을 자동으로 빌렸다 (월 2.5%). 신용등급 하락.`, 'bad'); hooks.tip('emerg');
  }
  const op = m.rev - m.var - m.fixed - m.interest + (m.deposit || 0);
  const capital = me.cash - me.debt - me.emerg;
  const share = m.ticks ? m.shareSum / m.ticks : 0, rel = m.ticks ? m.relSum / m.ticks : 0, nAvg = m.ticks ? m.nSum / m.ticks : 2;
  me.profitStreak = (op > 0 && !m.emerg) ? me.profitStreak + 1 : 0;
  if (me.profitStreak >= 3 && me.credit > 0) { me.credit--; me.profitStreak = 0; news(`흑자가 이어져 신용등급이 ${CREDIT[me.credit].g}로 올랐다.`, 'good'); }
  return { mNo, op, capital, share, rel, nAvg };
}
// 월말 결산 ②: 경쟁사 고정비·브랜드 감소
function rivalsMonth() {
  for (const r of openRivals()) r.cash -= FIXED;
  for (const r of openRivals()) r.B = Math.max(0, r.B - 1.5);
}
// 경쟁사 결산: 현금이 2달 연속 음수이거나 −1,000만(BAL.rivalCloseLine) 아래면 폐업 → 그 자리에 더 강한 가게가 들어온다
function rivalsClose() {
  const snap = openRivals().map(r => ({ name: r.name, ceo: r.ceo.name, price: priceOf(r), Q: r.Q, B: r.B, share: r.lastShare ?? 0, cash: r.cash }));
  let closedNow = false;
  for (const r of openRivals()) {
    r.negMonths = r.cash < 0 ? r.negMonths + 1 : 0;
    if (r.negMonths >= 2 || r.cash < BAL.rivalCloseLine) { bankruptRival(r); closedNow = true; }
  }
  return { snap, closedNow };
}
// 월말 결산 ③: 결산 기록 · 계약 보상 · 파산/완주 판정
function monthPost({ mNo, op, capital, share, rel, nAvg }, prev, snap, closedNow) {
  const me = S.me, m = S.mon;
  const lead = leadRival() || S.main;
  const row = { m: mNo, rev: m.rev, var: m.var, fixed: m.fixed, invest: m.invest, interest: m.interest, op, cash: me.cash, capital, debt: me.debt + me.emerg,
    share, rel, n: nAvg, rivals: snap, tier: S.tier,
    visitors: m.visitors, buyers: m.buyers, units: m.units, meVisit: m.meVisit, meBuy: m.meBuy,
    segShare: Object.fromEntries(SEGS.map(sg => [sg.key, m.seg[sg.key].all > 0 ? m.seg[sg.key].me / m.seg[sg.key].all : 0])),
    segMix: Object.fromEntries(SEGS.map(sg => [sg.key, m.visitors > 0 ? m.seg[sg.key].visit / m.visitors : 0])), price: m.priceSum / m.ticks, rp: m.rpSum / m.ticks, phase: prev, next: S.phase, margin: capital - bankruptLine(), Q: me.Q, B: me.B, rvQ: lead.Q, rvB: lead.B, emerg: m.emerg };
  row.deposit = m.deposit || 0;
  row.policy = me.policy || 'balance'; row.hours = me.hours || 'normal'; row.line = me.line || 'standard';
  if (S.players) row.players = mpSnap();
  S.months.push(row);
  contractMilestones(row);
  S.mon = blankMon();
  if (prev !== S.phase) { news(`경기가 '${PHASES[prev].name}'에서 '${PHASES[S.phase].name}'(으)로 바뀌었다.`, 'phase'); hooks.tip('phase'); }
  if (!closedNow && !S.players) { if (rel > 0.6) rivalSay('leading'); else if (rel < 0.4) rivalSay('trailing'); }
  // 파산 조건은 하나: 월말 순자산(현금 − 대출 − 긴급 운전자금)이 파산선 아래면 파산
  if (capital < bankruptLine()) return endGame('bankrupt');
  if (mNo >= MONTHS) return endGame('clear');
  hooks.banner(row);
}

// 경영 계약 중간 보상
export function contractMilestones(row) {
  const me = S.me, c = S.cfg.contract, give = (text, fn) => { fn(); news(text, 'good'); hooks.toast?.('📜 ' + text); };
  if (c === 'nodebt' && row.m === 6 && !me.everBorrowed) give('무차입 6개월 달성: "빚 없이 버티는 탄탄한 가게"라는 소문이 났다. 브랜드 +5.', () => { me.B += 5; });
  if (c === 'premium' && row.m === 6) {
    const a = avg(S.months.map(r => r.price)), b = avg(S.months.map(r => r.rp));
    if (a > b) give(`프리미엄 인증 획득: 6개월 평균가 ${fmtWon(a)}가 경쟁사 평균 ${fmtWon(b)}보다 높다. 브랜드 +6.`, () => { me.B += 6; });
    else news(`프리미엄 인증 실패: 6개월 평균가 ${fmtWon(a)}가 경쟁사 평균 ${fmtWon(b)} 이하다.`, 'bad');
  }
  if (c === 'expand' && !S.expandBonus && row.phase >= 3 && row.rel >= 0.5) { S.expandBonus = true; give(`불황 속 확장: ${row.m}월 ${PHASES[row.phase].name}에도 공정 몫 이상을 지켰다. 브랜드 +5.`, () => { me.B += 5; }); }
}

export function projectedMonth() {
  const m = S.mon, me = S.me, left = DPM * TICKS - m.ticks, lastRow = S.months[S.months.length - 1];
  const gross = m.rev - m.var;
  const rate = m.ticks >= 2 ? gross / m.ticks : lastRow ? (lastRow.rev - lastRow.var) / (DPM * TICKS) : 0;
  const intr = interestNow();
  const opEst = gross + rate * left - baseFixed() - (m.xFixed || 0) - extraFixedRate() * left / (DPM * TICKS) - intr;
  return { gross, opEst, intr, rev: m.rev };
}

export function endGame(reason) { S.ended = reason; if (!S.players) rivalSay(reason === 'clear' ? 'endClear' : 'endFail'); hooks.end(); }

/* ---------- 플레이어 행동 ---------- */
function setPrice_(v, log) {
  S.me.price = clamp(Math.round(v / 100) * 100, 8000, 20000);
  if (log && Math.abs(S.me.price - S.lastLoggedPrice) >= 300) {
    S.decisions.push({ g: S.g, kind: 'price', text: `가격 ${fmtWon(S.lastLoggedPrice)} → ${fmtWon(S.me.price)}` });
    S.lastLoggedPrice = S.me.price;
  }
}
function invest_(kind) {
  const it = INV[kind], me = S.me;
  if (S.pending.some(p => p.who === 'me' && p.kind === kind)) return '이미 진행 중이다.';
  const blocked = it.block && it.block(me); if (blocked) return blocked;
  const cost = invCost(kind);
  if (me.cash < cost) return `현금이 부족하다. ${fmtM(cost)}이 필요하다.`;
  const delay = invDelay(kind);
  me.cash -= cost; S.mon.invest += cost;
  if (kind === 'q' || kind === 'edu' || kind === 'cost' || kind === 'remodel') me.book = (me.book || 0) + cost;
  S.pending.push({ who: 'me', kind, at: S.g + delay, start: S.g });
  S.decisions.push({ g: S.g, kind, text: `${it.label} 착수 (${fmtM(cost)})` + (cost < it.cost ? ' · 불황기 할인' : '') });
  news(`${it.label}에 착수했다. ${delay}일 뒤 효과가 나타난다.`, 'me');
  return null;
}
function borrow_() {
  const me = S.me, lim = creditLimit();
  if (me.debt - (me.soft || 0) + 10000000 > lim) return `신용 ${CREDIT[me.credit].g} 한도 ${fmtM(lim)}를 넘는다.`;
  if (!me.everBorrowed) S.borrowedAt = S.g;
  if (S.cfg.contract === 'nodebt' && !me.everBorrowed) { worsenCredit(); news('무차입 경영 계약 실패: 은행 대출을 받았다. 약속을 어겨 신용등급이 내려갔다.', 'bad'); }
  me.debt += 10000000; me.cash += 10000000; me.everBorrowed = true;
  S.decisions.push({ g: S.g, kind: 'loan', text: '대출 1,000만' });
  news('은행에서 1,000만을 빌렸다.', 'me'); hooks.tip('loan');
  return null;
}
function repay_() {
  const me = S.me;
  if (me.emerg > 0) {
    const a = Math.min(10000000, me.emerg);
    if (me.cash < a) return `현금이 부족하다. ${fmtM(a)}이 필요하다.`;
    me.emerg -= a; me.cash -= a;
    S.decisions.push({ g: S.g, kind: 'repay', text: `긴급 운전자금 ${fmtM(a)} 상환` }); news(`긴급 운전자금 ${fmtM(a)}을 갚았다.`, 'me'); return null;
  }
  if (me.debt <= 0) return '갚을 대출이 없다.';
  const amt = Math.min(10000000, me.debt);
  if (me.cash < amt) return `현금이 부족하다. ${fmtM(amt)}이 필요하다.`;
  me.debt -= amt; me.cash -= amt; me.soft = Math.min(me.soft || 0, me.debt);   // 은행 대출부터 갚고, 남은 건 정책자금
  S.decisions.push({ g: S.g, kind: 'repay', text: `대출 ${fmtM(amt)} 상환` }); news(`대출 ${fmtM(amt)}을 갚았다.`, 'me');
  return null;
}

// 이자: 은행 대출(정책자금 몫 제외) + 정책자금(저리) + 긴급 운전자금
export function interestNow() {
  const me = S.me, soft = Math.min(me.soft || 0, me.debt);
  return (me.debt - soft) * Math.max(0.002, 0.01 + D().rateAdd / 12 + effSum('rate')) + soft * FUNDS.policy.rate + me.emerg * EMERG_RATE;
}
// ③ 월초 경영 방침: 한 달에 한 번 (결산 창에서 고른다)
function setPolicy_(key) {
  if (!POLICIES[key]) return '없는 방침이다.';
  if (S.me.policy === key) return null;
  S.me.policy = key; S.me.policyM = S.months.length;
  S.decisions.push({ g: S.g, kind: 'policy', text: `경영 방침: ${POLICIES[key].name}` });
  news(`이번 달 경영 방침을 '${POLICIES[key].name}'(으)로 정했다. ${POLICIES[key].short}.`, 'me');
  return null;
}
// ④ 영업시간·인력
function setHours_(key) {
  if (!HOURS[key]) return '없는 선택이다.';
  if (S.me.hours === key) return null;
  S.me.hours = key;
  S.decisions.push({ g: S.g, kind: 'hours', text: `영업시간: ${HOURS[key].name}` });
  news(`영업시간을 '${HOURS[key].name}'(으)로 바꿨다. ${HOURS[key].short}.`, 'me');
  return null;
}
// ⑤ 상품 구성
function setLine_(key) {
  const me = S.me;
  if (!LINES[key]) return '없는 구성이다.';
  if (me.line === key) return null;
  if (S.g < (me.lineAt ?? -99) + LINE_CD) return `진열을 바꾼 지 얼마 안 됐다. ${me.lineAt + LINE_CD - S.g}일 뒤에 다시 바꿀 수 있다.`;
  if (me.cash < LINE_COST) return `현금이 부족하다. 진열 교체비 ${fmtM(LINE_COST)}이 필요하다.`;
  me.cash -= LINE_COST; S.mon.invest += LINE_COST; me.line = key; me.lineAt = S.g;
  S.decisions.push({ g: S.g, kind: 'line', text: `상품 구성: ${LINES[key].name} (${fmtM(LINE_COST)})` });
  news(`상품 구성을 '${LINES[key].name}'(으)로 바꿨다. ${LINES[key].short}.`, 'me');
  return null;
}
// ② 판촉 행사
export const promoActive = () => S.effects.find(e => e.promo);
function startPromo_(key) {
  const me = S.me, pr = PROMOS[key];
  if (!pr) return '없는 행사다.';
  const cur = promoActive(); if (cur) return `'${cur.label.split(' · ')[0]}' 행사가 아직 진행 중이다.`;
  if (S.g < (me.promoAt ?? -99)) return `행사를 연달아 열면 손님이 질린다. ${me.promoAt - S.g}일 뒤에 다시 열 수 있다.`;
  if (me.cash < pr.cost) return `현금이 부족하다. ${fmtM(pr.cost)}이 필요하다.`;
  me.cash -= pr.cost; S.mon.invest += pr.cost;
  if (pr.brand) me.B = Math.max(0, me.B + pr.brand);
  addEffect({ key: 'promo', promo: key, label: `${pr.name} · ${pr.note.split(' · ')[0]}`, priceMul: pr.priceMul, meAttract: pr.meAttract, unitMul: pr.unitMul, seg: pr.seg, days: pr.days });
  me.promoAt = S.g + pr.days + PROMO_CD;
  (S.promoHist = S.promoHist || []).push({ key, start: S.g, end: S.g + pr.days });
  S.decisions.push({ g: S.g, kind: 'promo', text: `판촉: ${pr.name}` + (pr.cost ? ` (${fmtM(pr.cost)})` : '') });
  news(`판촉 행사 '${pr.name}'을 시작했다. ${pr.lesson}`, 'me');
  return null;
}
// ⑥ 자금 조달: 정책자금(저리 대출, 1회) · 투자 유치(지분, 1회)
function policyLoan_() {
  const me = S.me, f = FUNDS.policy;
  if (me.softUsed) return '정책자금은 한 판에 한 번만 받을 수 있다.';
  if (me.credit >= 2) return `신용 ${CREDIT[me.credit].g}로는 정책자금 심사를 통과하지 못한다 (B 이상).`;
  if (!me.everBorrowed) S.borrowedAt = S.g;
  if (S.cfg.contract === 'nodebt' && !me.everBorrowed) { worsenCredit(); news('무차입 경영 계약 실패: 정책자금도 빚이다. 신용등급이 내려갔다.', 'bad'); }
  me.debt += f.amount; me.soft = (me.soft || 0) + f.amount; me.cash += f.amount; me.softUsed = true; me.everBorrowed = true;
  S.decisions.push({ g: S.g, kind: 'loan', text: `정책자금 ${fmtM(f.amount)} (월 ${(f.rate * 100).toFixed(1)}%)` });
  news(`정책자금 ${fmtM(f.amount)}을 받았다. 이자는 월 ${(f.rate * 100).toFixed(1)}%로 은행보다 싸다.`, 'me');
  return null;
}
export const equityOffer = () => Math.max(10000000, Math.round((S.me.cash - S.me.debt - S.me.emerg) * 0.25 / 1000000) * 1000000);
function raiseEquity_() {
  const me = S.me, f = FUNDS.equity;
  if (me.equity) return '투자는 이미 한 번 받았다.';
  if (me.cash - me.debt - me.emerg < 20000000) return '순자산이 2,000만은 넘어야 투자자가 관심을 보인다.';
  const amt = equityOffer();
  me.cash += amt; me.equity = f.stake; me.equityCash = amt;
  S.decisions.push({ g: S.g, kind: 'equity', text: `투자 유치 ${fmtM(amt)} · 지분 ${Math.round(f.stake * 100)}%` });
  news(`투자자에게 지분 ${Math.round(f.stake * 100)}%를 넘기고 ${fmtM(amt)}을 받았다. 갚을 필요는 없지만 마지막 기업가치의 ${Math.round(f.stake * 100)}%는 투자자 몫이다.`, 'me');
  return null;
}

/* 공유 시장의 사장님 화면(S.client): 결정은 내 화면에 먼저 반영하고(바로 보이게) 방장에게도 보낸다.
   방장 계산이 기준이라, 방장이 거절하면 다음 상태가 덮어쓴다. */
const remote = (name, fn, args = a => a) => (...a) => {
  const sent = S && S.client ? args(a) : null;
  const r = fn(...a);
  if (sent && (r == null || r === true)) hooks.act?.(name, sent);
  return r;
};
export const setPrice = remote('setPrice', setPrice_);
export const invest = remote('invest', invest_);
export const borrow = remote('borrow', borrow_);
export const repay = remote('repay', repay_);
export const setPolicy = remote('setPolicy', setPolicy_);
export const setHours = remote('setHours', setHours_);
export const setLine = remote('setLine', setLine_);
export const startPromo = remote('startPromo', startPromo_);
export const policyLoan = remote('policyLoan', policyLoan_);
export const raiseEquity = remote('raiseEquity', raiseEquity_);
export const resolveEvent = remote('resolve', resolveEvent_, a => (a[1] ? null : [a[0], S.event && S.event.key]));

// 결과 화면용: 새 선택지가 실제로 어땠는지 숫자로 돌려준다 (경기·경쟁사 영향도 섞여 있다)
export function choicesReview() {
  const out = [], days = S.days, gpAt = g => days.find(d => d.g === g);
  for (const h of S.promoHist || []) {
    const during = days.filter(d => d.g >= h.start && d.g < h.end), before = days.filter(d => d.g >= h.start - 3 && d.g < h.start);
    if (!during.length) continue;
    const a = avg(during.map(d => d.gp)), ua = avg(during.map(d => d.u));
    if (!before.length) { out.push(`판촉 '${PROMOS[h.key].name}'(${dateLabel(h.start)}): 영업 첫날부터 열어 비교할 날이 없다. 행사 동안 하루 판매 ${Math.round(ua)}개, 하루 매출총이익 ${fmtM(a)}.`); continue; }
    const b = avg(before.map(d => d.gp)), ub = avg(before.map(d => d.u));
    out.push(`판촉 '${PROMOS[h.key].name}'(${dateLabel(h.start)}): 하루 판매 ${Math.round(ub)}개 → ${Math.round(ua)}개, 하루 매출총이익 ${fmtM(b)} → ${fmtM(a)} (${a >= b ? '이익도 늘었다' : '손님은 ' + (ua > ub ? '늘었지만' : '줄고') + ' 이익은 줄었다'}).`);
  }
  const byKey = (field, table, label) => {
    const g = {}; for (const r of S.months) { const k = r[field] || { policy: 'balance', hours: 'normal', line: 'standard' }[field]; (g[k] = g[k] || []).push(r.op); }
    const ks = Object.keys(g); if (!ks.length) return;
    if (ks.length < 2) { if (table[ks[0]].short !== '변화 없음') out.push(`${label}: 1년 내내 '${table[ks[0]].name}'(${table[ks[0]].short}). 다른 선택과 비교해 볼 기회는 없었다.`); return; }
    out.push(`${label}별 월 영업이익 평균: ` + ks.map(k => `${table[k].name} ${fmtS(avg(g[k]))}(${g[k].length}달)`).join(' · ') + '. 경기가 달랐던 달끼리 비교한 것이라 그대로 믿지는 말자.');
  };
  byKey('policy', POLICIES, '경영 방침'); byKey('hours', HOURS, '영업시간'); byKey('line', LINES, '상품 구성');
  const ctr = S.decisions.filter(d => d.kind === 'event' && /공세/.test(d.text));
  if (ctr.length) { const c = {}; for (const d of ctr) { const l = d.text.split(': ').pop().replace(/ \(무대응\)| \d+%/g, ''); c[l] = (c[l] || 0) + 1; } out.push('공세 대응: ' + Object.entries(c).map(([k, v]) => `${k} ${v}번`).join(' · ') + '.'); }
  if (S.me.equity) out.push(`투자 유치: ${fmtM(S.me.equityCash || 0)}을 받고 지분 ${Math.round(S.me.equity * 100)}%를 넘겼다. 마지막에 투자자 몫 ${fmtM(companyValue().investorCut)}.`);
  if (S.me.softUsed) out.push(`정책자금: 월 ${(FUNDS.policy.rate * 100).toFixed(1)}%로 ${fmtM(FUNDS.policy.amount)}을 빌렸다. 같은 돈을 은행에서 빌렸다면 이자가 달마다 약 ${fmtM(FUNDS.policy.amount * (0.01 + D().rateAdd / 12 - FUNDS.policy.rate))} 더 나갔다.`);
  return out;
}

/* ---------- 결과 ---------- */
// 기업가치 = 순자산 + 오른 브랜드 + 품질·설비 투자액 일부 + 마지막 3개월 점유율이 공정 몫을 넘은 만큼 (판 중간에도 계산된다: 멀티플레이 순위판)
export function companyValue() {
  const me = S.me, capital = me.cash - me.debt - me.emerg;
  const shareEnd = avg(S.months.slice(-3).map(r => r.rel ?? r.share));
  const value = capital + Math.max(0, me.B - S.startB) * BAL.valueBrand + (me.book || 0) * BAL.valueBook + Math.max(0, shareEnd - 0.5) * BAL.valueShare;
  const investorCut = (me.equity || 0) * Math.max(0, value);   // 투자 유치: 기업가치 중 투자자 지분
  return { capital, value, investorCut };
}
export function evaluate() {
  const me = S.me, months = S.months, clear = S.ended === 'clear';
  const { capital, value, investorCut } = companyValue();
  const gain = value - investorCut - S.startCash;
  const grades = ['D', 'C', 'B', 'A', 'S'];
  // 등급은 운(시장)이 아니라 결정의 차이로 매긴다: 같은 시장·난도에서 가격 12,000원으로 아무것도 안 한 가게(기준선)와 비교
  if (S.baseGain == null) S.baseGain = S.cfg.baseline === false ? 0 : baselineGain(S.cfg);
  const edge = gain - S.baseGain;
  const [gS, gA, gB, gC] = BAL.grade.map(x => x * D().cash);   // 시작 자금이 작은 난도는 기준도 같은 비율로
  let gi = edge >= gS ? 4 : edge >= gA ? 3 : edge >= gB ? 2 : edge >= gC ? 1 : 0;
  let contractOk = null;
  const c = S.cfg.contract;
  if (c !== 'none') {
    if (!clear) contractOk = false;
    else if (c === 'nodebt') contractOk = !me.everBorrowed;
    else if (c === 'premium') contractOk = avg(months.map(r => r.price)) > avg(months.map(r => r.rp));
    else if (c === 'expand') { const dd = S.days.filter(x => x.phase >= 3); contractOk = dd.length > 0 && avg(dd.map(x => x.rel)) >= 0.5; }
    if (contractOk && gi < 4) gi++;
  }
  // 안전장치: 기준 가게와의 차이만 보면 크게 잃고도 S, 크게 벌고도 D가 나온다. 실제 손익으로 위아래를 막는다
  let guard = null;
  if (gain < -BAL.gradeCapLoss * S.startCash && gi > 1) { gi = 1; guard = 'cap'; }
  else if (gain > 0 && gi < 1) { gi = 1; guard = 'floor'; }
  return { clear, capital, value, investorCut, gain, baseGain: S.baseGain, edge, grade: clear ? grades[gi] : 'F', guard, contractOk, shareAvg: avg(months.map(r => r.share)) };
}
// 같은 시장의 기준선: 지금 판(S)을 건드리지 않도록 따로 돌리고 되돌린다
export function baselineGain(cfg) {
  const cur = S;
  const r = simulate({ ...cfg, contract: 'none', baseline: false, noSave: true }, null);
  S = cur;
  return r.gain;
}

/* ---------- 진행 중인 판 저장·복원 ----------
   S는 순수 데이터다. 같은 객체를 가리키는 참조(S.main, 공사 중 가게의 arch, entrantPool)와
   코드에 있는 대사·초상화는 저장하지 않고 id·key로 다시 잇는다. */
export const SAVE_KEY = 'capi.save', SAVE_VER = 1;
export function snapshot() {
  if (S.players) stash();
  return JSON.stringify({ v: SAVE_VER, at: Date.now(), S, mainId: S.main.id, pool: S.entrantPool.map(a => a.key) }, function (k, v) {
    if ((k === 'ceo' || k === 'arch') && v && typeof v === 'object') return undefined;   // 월 기록의 ceo(이름 문자열)는 남긴다
    if (this === S && (k === 'entrantPool' || k === 'main')) return undefined;
    return v;
  });
}
// 저장·전송 때 뺀 대사·초상화·공사 정보를 key로 다시 잇는다
export function relink(s) {
  const arch = key => ENTRANTS.find(a => a.key === key);
  const ceoOf = r => {
    if (r.key === 'newwave') return RIVAL_CEO[s.cfg.diff] || RIVAL_CEO.basic;
    const a = arch(r.key); return a ? { name: a.ceo, tag: a.tag, img: ENTRANT_IMG[a.key], lines: a.lines } : RIVAL_CEO.basic;
  };
  for (const r of [...s.rivals, ...(s.gone || [])]) {
    if (!r) continue;
    r.ceo = ceoOf(r);
    if (r.state === 'coming') r.arch = arch(r.key);
  }
}
export function restore(json) {
  const o = JSON.parse(json);
  if (!o || o.v !== SAVE_VER || !o.S || !DIFF[o.S.cfg?.diff]) throw new Error('bad save');
  const s = o.S, arch = key => ENTRANTS.find(a => a.key === key);
  relink(s);
  s.entrantPool = (o.pool || []).map(arch).filter(Boolean);
  if (s.entrantPool.length !== ENTRANTS.length) s.entrantPool = [...ENTRANTS];
  s.main = [...s.rivals, ...s.gone].find(r => r && r.id === o.mainId);
  if (!s.main) throw new Error('bad save');
  if (s.startB == null) s.startB = 30 + ALLOC_B * ((s.cfg.alloc && s.cfg.alloc.b) || 0) + (s.cfg.contract === 'premium' ? 10 : 0);   // 예전 저장
  if (s.say) s.say.t = 0;   // 말풍선은 다시 띄우지 않는다
  return s;
}

/* ---------- 멀티플레이: 한 거리에서 같은 손님을 두고 경쟁 (방장 브라우저가 계산) ----------
   S.players[키] = 플레이어마다 따로 갖는 값(가게·결산·기록·결정 창·효과).
   S에는 언제나 한 플레이어(S.cur)의 값이 올라와 있고, 화면은 그대로 S.me·S.months를 읽는다.
   경기·경쟁사·이벤트 일정·난수는 모두가 같이 쓴다. */
export const PKEYS = ['cfg', 'me', 'mon', 'months', 'days', 'log', 'decisions', 'event', 'effects', 'dayShare', 'dayN', 'dayGP', 'dayU', 'premWarn', 'borrowedAt',
  'expandBonus', 'startB', 'startCash', 'ended', 'lastLoggedPrice', 'promoHist', 'lastShare', 'baseGain', 'shownRp', 'pq'];
let BC = 0, IN = 0;   // BC: 거리 전체 소식, IN: 플레이어별로 나눠 도는 중
const MUTE = new Proxy({}, { get: () => () => {} });   // 화면 주인이 아닌 플레이어 일로는 방장 화면을 건드리지 않는다
const isMine = p => p.who === 'me';
function stash() {
  const P = S.players[S.cur];
  for (const f of PKEYS) P[f] = S[f];
  P.pendMe = S.pending.filter(isMine); S.rvPend = S.pending.filter(p => !isMine(p));
}
function load(k) {
  const P = S.players[k];
  for (const f of PKEYS) S[f] = P[f];
  S.pending = S.rvPend.concat(P.pendMe || []); S.cur = k;
}
export const pv = k => (k === S.cur ? S : S.players[k]);
export const pendOf = k => (k === S.cur ? S.pending.filter(isMine) : S.players[k].pendMe || []);
export const rvPendNow = () => S.pending.filter(p => !isMine(p));
export const alive = () => S.players ? S.order.filter(k => !pv(k).ended) : [];
export const maxRivals = () => S.players ? clamp(5 - S.order.length, 1, MAX_RIVALS) : MAX_RIVALS;   // 거리의 가게는 5곳까지 (4명이면 뉴웨이브만)
// 플레이어 k의 자리에서 fn을 돈다. shared면 그 안의 소식도 거리 전체 소식이다
export function withP(k, fn, shared) {
  if (!S.players || !S.players[k]) return fn();
  if (S.client) return k === S.cur ? fn() : undefined;   // 손님 화면은 남의 가게를 계산하지 않는다
  const b = BC, h = hooks; BC = shared ? 1 : 0;
  if (k === S.cur) { try { return fn(); } finally { BC = b; } }
  const prev = S.cur;
  stash(); load(k); if (k !== S.viewKey && !shared) hooks = MUTE;
  try { return fn(); } finally { stash(); load(prev); hooks = h; BC = b; }
}
const bcast = fn => { const b = BC; BC = 1; try { return fn(); } finally { BC = b; } };
// 방장이 바뀔 때: 백업에서 복원한 판을 내 자리에서 이어서 계산한다
export function mpTakeOver(k) {
  if (!S || !S.players || !S.players[k]) return false;
  S.client = false;
  if (S.cur !== k) { stash(); load(k); }
  S.viewKey = k;
  return true;
}
export const nickOf = k => (S.players[k] && S.players[k].nick) || '플레이어';

export function mpNewGame(cfg, list, viewKey, base = true) {
  // 등급 기준: 같은 거리에서 모두가 12,000원 그대로 아무것도 안 했을 때 각자의 이익 (같은 시드로 미리 돌려 본다)
  let gains = null;
  if (base && cfg.baseline !== false) {
    const h = hooks; hooks = MUTE;
    try {
      mpNewGame(cfg, list, list[0].key, false);
      let guard = 0; while (!S.over && guard++ < 20000) engineTick();   // 결정 창은 시간이 지나면 기본 선택지로
      gains = Object.fromEntries(S.order.map(k => [k, withP(k, () => { const v = companyValue(); return v.value - v.investorCut - S.startCash; })]));
    } finally { hooks = h; }
  }
  newGame({ ...cfg, alloc: (list[0] && list[0].alloc) || { q: 0, b: 0 } });
  const log0 = S.log;
  S.players = {}; S.order = list.map(p => p.key); S.rvPend = S.pending; S.mDayAll = 0; S.viewKey = viewKey; S.cur = null;
  for (const p of list) {
    const pc = { ...S.cfg, alloc: p.alloc || { q: 0, b: 0 }, contract: p.contract || 'none' };
    const { me, startCash } = mkMe(pc);
    S.players[p.key] = { nick: p.nick, face: p.face, cfg: pc, me, mon: blankMon(), months: [], days: [], log: log0.map(x => ({ ...x })), decisions: [], event: null, effects: [],
      dayShare: 0, dayN: 0, dayGP: 0, dayU: { me: 0, all: 0 }, premWarn: false, borrowedAt: null, expandBonus: false, startB: me.B, startCash, ended: null,
      lastLoggedPrice: 12000, promoHist: [], lastShare: null, baseGain: null, shownRp: S.shownRp, pq: [], pendMe: [] };
  }
  if (gains) for (const k of S.order) S.players[k].baseGain = gains[k];
  load(S.players[viewKey] ? viewKey : S.order[0]);
  if (!S.players[viewKey]) S.viewKey = S.cur;
  bcast(() => news(`같은 거리에 ${S.order.map(nickOf).join(', ')}의 가게가 나란히 문을 열었다. 손님은 모두 같은 거리 손님이다.`, 'phase'));
}
// 기권·연결 끊김: 그 가게는 문을 닫는다 (손님은 남은 가게들이 나눈다)
export function mpRetire(k, why = 'quit') {
  if (!S.players || !S.players[k] || pv(k).ended) return;
  withP(k, () => { S.ended = why; S.event = null; });
  bcast(() => news(`${nickOf(k)}의 가게가 문을 닫았다.`, 'rival'));
  if (!alive().length) S.over = true;
}
// 순위판·결산용: 모두에게 보여도 되는 가게 요약
export function mpSnap() {
  return S.order.map(k => withP(k, () => {
    const me = S.me, v = companyValue();
    return { key: k, nick: nickOf(k), face: S.players[k].face, price: me.price, Q: +me.Q.toFixed(1), B: Math.round(me.B), share: S.lastShare ?? 0,
      value: v.value - v.investorCut, gain: v.value - v.investorCut - S.startCash, capital: v.capital, ended: S.ended, months: S.months.length };
  }));
}
// 다른 플레이어가 보낸 결정: 방장이 그 플레이어 자리에서 대신 처리한다 (허용된 행동만)
const ACTS = {
  setPrice: a => { if (!Number.isFinite(+a[0])) return '가격이 이상하다.'; setPrice(+a[0], a[1] === true); return null; },
  invest: a => INV[a[0]] ? invest(a[0]) : '없는 투자다.',
  borrow: () => borrow(), repay: () => repay(),
  setPolicy: a => setPolicy(String(a[0])), setHours: a => setHours(String(a[0])), setLine: a => setLine(String(a[0])),
  startPromo: a => startPromo(String(a[0])), policyLoan: () => policyLoan(), raiseEquity: () => raiseEquity(),
  resolve: a => {
    const i = a[0] | 0; if (!S.event || (a[1] != null && a[1] !== S.event.key)) return '지난 결정이다.';
    const ev = PEVENTS[S.event.key]; if (!ev || i < 0 || i >= ev.options.length) return '없는 선택지다.';
    return resolveEvent(i, false) === false ? '현금이 부족하다.' : null;
  },
};
export const ACT_NAMES = Object.keys(ACTS);
export function act(k, name, args = []) {
  if (!S.players || !S.players[k]) return '없는 플레이어다.';
  if (pv(k).ended) return '이미 끝난 가게다.';
  if (!Object.prototype.hasOwnProperty.call(ACTS, name)) return '할 수 없는 행동이다.';
  return withP(k, () => ACTS[name](Array.isArray(args) ? args : []));
}

function mpTick() {
  const ph = PHASES[S.phase], open = openRivals(), keys = alive();
  if (!keys.length) { S.over = true; return; }
  const view = keys.includes(S.cur) ? S.cur : keys[0];
  // 이 거리의 가게들: 살아 있는 플레이어 가게 + 문을 연 경쟁사
  const stores = keys.map(k => withP(k, () => {
    const me = S.me;
    return { k, r: null, p: myPrice(), Q: me.Q + (myPolicy().qAdd || 0), B: me.B, mod: myAttractMul(), seg: mySegMod(), style: 'me', L: me.loyal * (me.memberUntil > S.g ? 1.5 : 1) };
  })).concat(open.map(r => ({ k: null, r, p: priceOf(r), Q: r.Q, B: r.B, mod: 1, style: r.style, L: r.loyal })));
  const n = stores.length, np = keys.length;
  const avgP = stores.reduce((s, x) => s + x.p, 0) / n;
  const tf = clamp(Math.pow(REF / avgP, 0.6), 0.5, 1.5);
  const { dem, mix, shockCost } = withP(view, () => ({ dem: effMul('demand'), mix: segMix(), shockCost: effMul('cost') }));   // 외부 충격은 모두에게 같다
  const visitUnits = BASE * TRAFFIC[S.phase] * (0.94 + rand() * 0.12) / TICKS * dem * marketSize(n) / CONV_BASE;
  const conv = clamp(CONV_BASE * CONV[S.phase] * tf, 0.05, 1), basket = BASKET[S.phase];
  const G = UPC * marketSize(n);
  S.groupSize = G;
  const probs = SEGS.map(sg => segProbs(sg, stores, ph));
  const units = stores.map(() => 0), visit = stores.map(() => 0), buys = stores.map(() => 0);
  const segT = SEGS.map(() => ({ visit: 0, buy: 0, all: 0 })), segMe = stores.map(() => SEGS.map(() => 0));
  const spawn = [];
  SEGS.forEach((sg, k) => {
    const exp = visitUnits * mix[k] / G, pr = probs[k];
    stores.forEach((st, i) => {
      const key = (st.r ? st.r.id : 'p' + st.k) + ':' + k;
      S.carry[key] = (S.carry[key] ?? rand4()) + exp * pr[i] * (0.85 + 0.3 * rand4());
      while (S.carry[key] >= 1) {
        S.carry[key] -= 1;
        S.buyCarry[key] = (S.buyCarry[key] ?? rand4()) + conv;
        const buy = S.buyCarry[key] >= 1; if (buy) S.buyCarry[key] -= 1;
        const u = buy ? G * basket : 0;
        visit[i] += G; units[i] += u; if (buy) buys[i]++;
        segT[k].visit += G; if (buy) { segT[k].buy += G; segT[k].all += u; segMe[i][k] += u; }
        spawn.push({ t: st.r ? S.rivals.indexOf(st.r) : st.k === S.viewKey ? 'me' : 'p:' + st.k, buy, seg: k });
      }
    });
  });
  const total = units.reduce((s, u) => s + u, 0);
  const shareOf = i => total > 0 ? units[i] / total : 1 / n;
  const visAll = visit.reduce((s, v) => s + v, 0), buyAll = buys.reduce((s, v) => s + v, 0) * G;
  S.mDayAll = (S.mDayAll || 0) + total;
  // 경쟁사 장부
  let rvVar = 0;
  stores.forEach((st, i) => {
    if (!st.r) return;
    const r = st.r, u = units[i], c = unitCost(r.Q) * r.costMod * shockCost;
    r.cash += u * (st.p - c); r.dayShare += shareOf(i); r.dayU += u;
    r.lastShare = S.mDayAll > 0 ? r.dayU / S.mDayAll : 1 / n;
    rvVar += u * c;
  });
  // 플레이어 장부: 각자 자리에서
  for (let i = 0; i < np; i++) {
    const st = stores[i];
    withP(st.k, () => {
      const me = S.me, m = S.mon, myP = st.p, uM = units[i], sM = shareOf(i);
      const shockCostMe = me.locked ? effMul('cost', e => e.key !== 'rawUp' && e.key !== 'fxUp') : effMul('cost');
      const cM = unitCost(me.Q - me.freeQ) * me.supplier * me.costMod * shockCostMe * myCostMul() * effMul('unitMul');
      me.cash += uM * (myP - cM); S.dayGP = (S.dayGP || 0) + uM * (myP - cM);
      const xf = extraFixedRate() / (DPM * TICKS); me.cash -= xf; m.xFixed = (m.xFixed || 0) + xf;
      S.dayU.all += total; S.dayU.me += uM;
      const oU = total - uM, oRev = stores.reduce((s, x, j) => (j === i ? s : s + units[j] * x.p), 0);
      m.rev += uM * myP; m.var += uM * cM; m.uM += uM; m.uR += oU; m.rvRev += oRev; m.rvVar += rvVar;
      m.visitors += visAll; m.buyers += buyAll; m.units += total; m.meVisit += visit[i]; m.meBuy += buys[i] * G;
      SEGS.forEach((sg, k) => { const sm = m.seg[sg.key]; sm.visit += segT[k].visit; sm.buy += segT[k].buy; sm.all += segT[k].all; sm.me += segMe[i][k]; });
      m.shareSum += sM; m.relSum += relShare(sM, n); m.nSum += n; m.ticks++; m.priceSum += myP;
      m.rpSum += oU > 0 ? oRev / oU : (n > 1 ? (avgP * n - myP) / (n - 1) : myP);
      S.dayShare += sM; S.lastShare = S.dayU.all > 0 ? S.dayU.me / S.dayU.all : sM; S.dayN = (S.dayN || 0) + n;
    });
  }
  hooks.spawn(spawn);
  for (const k of keys) withP(k, () => {
    if (S.event && S.event.ticksLeft != null) { S.event.ticksLeft--; if (S.event.ticksLeft <= 0) resolveEvent(PEVENTS[S.event.key].def, true); }
  });
  S.tick++;
  if (S.tick >= TICKS) { S.tick = 0; endDay(); }
}

function mpEndDay() {
  const keys = alive(), opn = openRivals(), dayAll = S.mDayAll || 0;
  for (const k of keys) withP(k, () => {
    const me = S.me, n = (S.dayN || TICKS * openCount()) / TICKS, share = S.dayShare / TICKS;
    S.days.push({ g: S.g, share, rel: relShare(share, n), n, cash: me.cash, price: me.price, rp: rivalPrice(), phase: S.phase, att: S.rivals.some(r => r.attackLeft > 0), gp: S.dayGP || 0, u: S.dayU.me });
    S.dayShare = 0; S.dayN = 0; S.dayGP = 0;
    if (dayAll > 0) me.loyal = me.loyal * (me.memberUntil > S.g ? 0.96 : 0.9) + 0.1 * S.dayU.me / dayAll;
    S.dayU = { me: 0, all: 0 };
  });
  // 단골 비중은 거리 전체에서 합이 1
  if (dayAll > 0) {
    for (const r of opn) r.loyal = r.loyal * 0.9 + 0.1 * r.dayU / dayAll;
    const t = keys.reduce((a, k) => a + pv(k).me.loyal, 0) + opn.reduce((a, r) => a + r.loyal, 0);
    if (t > 0) { for (const k of keys) pv(k).me.loyal /= t; for (const r of opn) r.loyal /= t; }
  }
  S.mDayAll = 0;
  bcast(() => {
    for (const rv of S.rivals) {
      if (!rv || rv.state !== 'open') continue;
      rv.lastDayShare = rv.dayShare / TICKS; rv.dayShare = 0; rv.dayU = 0;
      rv.hist = (rv.hist || []).concat(rv.lastDayShare).slice(-3);
      rv.shownP = priceOf(rv);
      if (rv.attackLeft > 0) { rv.attackLeft--; if (rv.attackLeft === 0) { rv.mult = 1; news(`${rv.name}의 할인 공세가 끝났다.`, 'rival'); endCounter(rv); } }
      if (rv.cooldown > 0) rv.cooldown--;
    }
  });
  for (const k of keys) withP(k, () => {
    const me = S.me;
    S.shownRp = rivalPrice();
    if (hasC('premium') && openCount() > 1 && myPrice() < rivalPrice()) {
      me.B = Math.max(0, me.B - 0.4);
      if (!S.premWarn) { S.premWarn = true; news('프리미엄 브랜드 계약: 경쟁사보다 싸게 팔아 고급 이미지가 깎이고 있다 (하루 브랜드 −0.4).', 'bad'); }
    } else S.premWarn = false;
  });
  S.shownRp = rivalPrice();
  S.g++;
  bcast(() => {
    for (const p of S.pending.filter(p => !isMine(p) && p.at <= S.g)) {
      const rv = rivalById(p.who); if (!rv || rv.state !== 'open') continue;
      if (p.kind === 'q') rv.Q = Math.min(10, rv.Q + 1); else rv.B += brandGain(rv.B, 12);
      news(`${rv.name}의 ${p.kind === 'q' ? '설비 개선이 끝나 품질이 올랐다' : '광고가 효과를 내기 시작했다'}.`, 'rival');
    }
    S.pending = S.pending.filter(p => isMine(p) || p.at > S.g);
  });
  for (const k of S.order) withP(k, () => {
    const me = S.me;
    if (me.supplierUntil >= 0 && S.g >= me.supplierUntil) { me.supplier = 1; me.supplierUntil = -1; if (!S.ended) news('원자재 단가가 이전 수준으로 돌아왔다.'); }
    for (const e of S.effects.filter(e => e.until <= S.g)) if (!S.ended) news(`'${e.label.split(' · ')[0]}' 영향이 끝났다.`);
    S.effects = S.effects.filter(e => e.until > S.g);
    for (const p of S.pending.filter(p => isMine(p) && p.at <= S.g)) { INV[p.kind].apply(me); news(`${INV[p.kind].label} 효과가 나타났다. ${INV[p.kind].effect}.`, 'good'); }
    S.pending = S.pending.filter(p => !isMine(p) || p.at > S.g);
  });
  if (S.g % DPM === 0) { endMonth(); if (S.over) return; }
  if (S.g % D().rivalEvery === 0) {
    // 경쟁사는 지금 가장 잘나가는 플레이어 가게를 보고 움직인다
    const lead = alive().reduce((b, k) => { const d = pv(k).days, s = d.length ? d[d.length - 1].share : 0; return !b || s > b.s ? { k, s } : b; }, null);
    if (lead) withP(lead.k, rivalDecide, true);
  }
  for (const it of S.sched) if (!it.done && it.g === S.g) { it.done = true; runScheduled(it); }
  for (const k of alive()) withP(k, () => {
    if (!S.event && S.pq && S.pq.length) { S.event = { key: S.pq.shift(), g: S.g, ticksLeft: evT() }; hooks.sfx?.('event'); hooks.event(); }
  });
  hooks.day?.();
}

function mpEndMonth() {
  const keys = alive(), pre = {};
  for (const k of keys) withP(k, () => { pre[k] = monthPre(); });
  rivalsMonth();
  const prev = S.phase, mNo = S.g / DPM;
  S.phase = S.forced[mNo] != null ? S.forced[mNo] : pickPhase(prev);
  const { snap, closedNow } = bcast(rivalsClose);
  for (const k of keys) withP(k, () => monthPost(pre[k], prev, snap, closedNow));
  if (!alive().length) S.over = true;
}

function mpScheduled(it) {
  const keys = alive();
  if (it.kind === 'pevent') {
    for (const k of keys) withP(k, () => {
      if (S.event) (S.pq = S.pq || []).push(it.key);   // 다른 결정 창이 떠 있으면 그 사람만 다음 날로
      else { S.event = { key: it.key, g: S.g, ticksLeft: evT() }; hooks.sfx?.('event'); hooks.event(); }
    });
  } else if (it.kind === 'material') {
    for (const k of keys) withP(k, () => {
      const me = S.me;
      if (!me.locked && me.supplierUntil < 0) { me.supplier = 0.95; me.supplierUntil = S.g + 5; news('원자재 가격이 잠시 내렸다. 5일간 원가 −5%.', 'good'); }
      else news('원자재 가격이 내렸지만 계약 조건 때문에 영향이 없다.');
    });
  } else if (it.kind === 'shock') {
    const sh = SHOCKS[it.key];
    for (const k of S.order) withP(k, () => addEffect({ key: it.key, label: sh.label, demand: sh.demand, cost: sh.cost, rate: sh.rate, mix: sh.mix, days: sh.days }));
    const next = Math.floor(S.g / DPM) + 1; if (sh.phase != null && S.forced[next] == null) S.forced[next] = sh.phase;
    bcast(() => news(`[경제 뉴스] ${sh.title}. ${sh.body}`, 'phase'));
    hooks.toast?.(`📰 ${sh.title} — ${sh.label.split(' · ')[1] || ''}`); hooks.sfx?.('shock');
  } else if (it.kind === 'review') {
    // 거리에서 품질이 가장 높은 가게(플레이어·경쟁사 모두)에 좋은 리뷰가 붙는다
    // 품질이 같은 플레이어 가게가 여럿이면 모두 받는다 (먼저 들어온 자리가 늘 이기지 않게). 플레이어와 경쟁사가 같으면 혼자 하기처럼 플레이어 쪽
    const eq = (a, b) => Math.abs(a - b) < 1e-9;
    const topP = keys.reduce((m, k) => Math.max(m, pv(k).me.Q), -Infinity);
    const bestR = openRivals().reduce((b, r) => (!b || r.Q > b.Q ? r : b), null);
    if (!keys.length && !bestR) return;
    const winners = keys.length && (!bestR || topP > bestR.Q || eq(topP, bestR.Q)) ? keys.filter(k => eq(pv(k).me.Q, topP)) : [];
    if (winners.length) for (const k of winners) pv(k).me.B += 5; else bestR.B += 5;
    const name = winners.length ? winners.map(k => nickOf(k) + '네 가게').join(', ') : bestR.name;
    bcast(() => news(`온라인 리뷰가 퍼졌다: "${name} 물건이 낫다." 브랜드 +5.`, 'rival'));
  } else {
    IN = 1; try { bcast(() => runScheduled(it)); } finally { IN = 0; }
  }
}

/* ---------- 시뮬레이션 훅 (검증용) ---------- */
export function simulate(cfg, strategy) {
  const saved = hooks; hooks = { news() {}, slow() {}, banner() {}, event() {}, end() {}, tip() {}, spawn() {} };
  newGame(cfg);
  let guard = 0;
  while (!S.ended && guard++ < 10000) {
    if (S.event) resolveEvent(strategy && strategy.event ? strategy.event(S) : PEVENTS[S.event.key].def, false);
    if (strategy && S.tick === 0) strategy.day(S, { setPrice, invest, borrow, repay, rivalPrice, setHours, setPolicy, setLine, startPromo });
    engineTick();
  }
  const r = evaluate(); const out = { ended: S.ended, months: S.months.length, ...r, rows: S.months.map(x => [x.m, man(x.op), man(x.capital), Math.round(x.share * 100), PHASES[x.phase].name, man(x.margin), Math.round(x.n * 10) / 10]), tier: S.tier, entries: S.entries.map(e => `${dateLabel(e.g)} ${e.name}`), closed: S.gone.filter(r => r.closedAt != null).map(r => `${dateLabel(r.closedAt)} ${r.name}`) };
  hooks = saved; S = null; return out;
}
