/* 경영 선택지 화면: 판촉 행사 · 영업시간·인력 · 상품 구성 · 자금 조달 · 월초 경영 방침
   규칙은 모두 engine.js에 있다. 여기서는 버튼을 만들고 상태를 보여 주기만 한다.
   (main.js는 initChoices · renderChoices · renderPolicy · renderReview · choicesState만 부른다) */
import {
  S, D, POLICIES, HOURS, LINES, PROMOS, FUNDS, LINE_COST, LINE_CD, CREDIT,
  setPolicy, setHours, setLine, startPromo, promoActive, policyLoan, raiseEquity, equityOffer, fmtM, creditLimit, choicesReview, myPrice,
} from './engine.js';

let ctx = null, plArmed = 0;
const mk = (tag, props = {}, kids = []) => { const e = document.createElement(tag); Object.assign(e, props); for (const k of kids) e.append(k); return e; };

const CSS = `
#choiceCard{grid-column:1/-1}
#choiceCard .ch-grid{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:12px}
#choiceCard .ch-policy{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;border-top:1px solid var(--line);padding-top:8px}
#choiceCard .ch-policy h4{margin:0}
#rpChoices{margin-top:10px}
#rpChoices ul{margin:4px 0 0;padding-left:18px;display:grid;gap:3px}
#choiceCard h4{margin:0 0 6px;font-size:12.5px;color:var(--muted);font-weight:600}
#choiceCard .ch-note{margin-top:5px;min-height:2.6em;line-height:1.35}
#choiceCard .btns .btn{flex:1 1 30%}
.ch-chips button{font-size:12.5px;padding:5px 10px}
.ch-chips button:disabled{opacity:.45;cursor:not-allowed}
#stPolicyBox .ch-chips{margin:6px 0}
@media (max-width:720px){#choiceCard .ch-grid{grid-template-columns:minmax(0,1fr)}}
`;

function chips(id, table, onPick) {
  const box = mk('div', { className: 'chips ch-chips', id });
  box.setAttribute('role', 'group');
  for (const [k, it] of Object.entries(table)) {
    const b = mk('button', { type: 'button', textContent: it.name, title: `${it.desc} ${it.short}` });
    b.dataset.key = k;
    b.addEventListener('click', () => onPick(k));
    box.append(b);
  }
  return box;
}
const press = (box, cur) => box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.key === cur)));

export function initChoices(c) {
  ctx = c;
  const { el, act } = c;
  document.head.append(mk('style', { textContent: CSS }));

  // ② 판촉 · ④ 영업시간 · ⑤ 상품 구성
  const promoBtns = mk('div', { className: 'btns' });
  for (const [k, pr] of Object.entries(PROMOS)) {
    const b = mk('button', { className: 'btn', type: 'button', id: 'promo-' + k }, [mk('span', { textContent: pr.name }), mk('small', { id: 'promo-' + k + '-note', textContent: pr.note })]);
    b.title = pr.lesson;
    b.addEventListener('click', () => act(() => startPromo(k)));
    promoBtns.append(b);
  }
  const card = mk('div', { className: 'card', id: 'choiceCard' }, [
    mk('h3', { textContent: '경영 선택' }),
    mk('div', { className: 'ch-grid' }, [
      mk('div', {}, [mk('h4', { textContent: '판촉 행사' }), promoBtns, mk('div', { className: 'note ch-note', id: 'promoNote' })]),
      mk('div', {}, [mk('h4', { textContent: '영업시간 · 인력' }), chips('hoursChips', HOURS, k => act(() => setHours(k))), mk('div', { className: 'note ch-note', id: 'hoursNote' })]),
      mk('div', {}, [mk('h4', { textContent: `상품 구성 · 바꿀 때 ${fmtM(LINE_COST)}` }), chips('lineChips', LINES, k => act(() => setLine(k))), mk('div', { className: 'note ch-note', id: 'lineNote' })]),
      mk('div', { className: 'ch-policy' }, [mk('h4', { textContent: '이번 달 경영 방침' }), chips('policyChipsCard', POLICIES, k => act(() => setPolicy(k))), mk('span', { className: 'note', id: 'policyNoteCard' })]),
    ]),
  ]);
  el('controls').insertBefore(card, el('lockveil'));

  // ⑥ 자금 조달: 은행 대출 버튼 옆에
  const fundBox = el('btnRepay').parentElement;
  const pl = mk('button', { className: 'btn', type: 'button', id: 'btnPolicyLoan' }, [mk('span', { textContent: `${FUNDS.policy.name} ${fmtM(FUNDS.policy.amount)}` }), mk('small', { id: 'policyLoanNote' })]);
  pl.title = FUNDS.policy.desc;
  pl.addEventListener('click', () => {
    // 무차입 계약 중이면 은행 대출처럼 한 번 더 누르게 한다 (정책자금도 빚이라 계약이 깨진다)
    if (S && S.cfg.contract === 'nodebt' && !S.me.everBorrowed && !S.ended && Date.now() > plArmed) {
      plArmed = Date.now() + 3000; el('policyLoanNote').textContent = '한 번 더 누르면 대출 · 무차입 계약 실패'; return;
    }
    plArmed = 0; act(policyLoan);
  });
  const eq = mk('button', { className: 'btn', type: 'button', id: 'btnEquity' }, [mk('span', { id: 'equityLabel', textContent: FUNDS.equity.name }), mk('small', { id: 'equityNote' })]);
  eq.title = FUNDS.equity.desc;
  let eqArmed = 0;
  eq.addEventListener('click', () => {
    // 되돌릴 수 없는 결정이라 한 번 더 누르게 한다
    if (Date.now() > eqArmed) { eqArmed = Date.now() + 3000; el('equityLabel').textContent = '한 번 더 누르면 지분 20% 넘김'; setTimeout(() => { el('equityLabel').textContent = FUNDS.equity.name; }, 3000); return; }
    eqArmed = 0; el('equityLabel').textContent = FUNDS.equity.name; act(raiseEquity);
  });
  fundBox.append(pl, eq);

  // ③ 월초 경영 방침: 결산 창 안
  const sheet = el('stOk').closest('.sheet'), foot = el('stOk').closest('.row-end');
  const pbox = mk('div', { id: 'stPolicyBox' }, [
    mk('h4', { textContent: '다음 달 경영 방침 · 한 달에 한 번' }),
    // 결산 창은 어느 난도에서나 멈춘 채 고르는 자리라 정지 잠금을 걸지 않는다
    chips('policyChips', POLICIES, k => { if (!S || S.ended) return; const err = setPolicy(k); if (err) ctx.toast(err); renderPolicy(); ctx.updateHUD(); }),
    mk('div', { className: 'note', id: 'policyNote' }),
  ]);
  sheet.insertBefore(pbox, foot);
}

export function renderPolicy() {
  if (!S || !ctx) return;
  const cur = S.me.policy || 'balance', p = POLICIES[cur] || POLICIES.balance;
  const box = ctx.el('policyChips'); press(box, cur);
  const usedNow = S.me.policyM === S.months.length;
  box.querySelectorAll('button').forEach(b => { b.disabled = usedNow && b.dataset.key !== cur; });
  ctx.el('policyNote').textContent = `${p.name}: ${p.desc} ${p.short}.` + (usedNow ? ' 이번 달 방침은 정해졌다.' : ' 고르지 않으면 지난달 방침이 이어진다.');
}

export function renderChoices() {
  if (!S || !ctx) return;
  const { el } = ctx, me = S.me;
  // 판촉
  const cur = promoActive(), wait = (me.promoAt ?? -99) - S.g;
  for (const [k, pr] of Object.entries(PROMOS)) {
    const b = el('promo-' + k); b.disabled = !!cur || wait > 0 || me.cash < pr.cost;
    b.setAttribute('aria-pressed', String(!!cur && cur.promo === k));
    el('promo-' + k + '-note').textContent = cur && cur.promo === k ? `진행 중 · ${cur.until - S.g}일 남음` : pr.note;
  }
  el('promoNote').textContent = cur ? PROMOS[cur.promo].lesson
    : wait > 0 ? `손님이 질리지 않게 ${wait}일 뒤에 다음 행사를 열 수 있다.` : '손님을 늘리는 대신 한 개당 남는 돈이 준다. 행사를 열면 원리가 여기 나온다.';
  // 영업시간
  const h = HOURS[me.hours] || HOURS.normal; press(el('hoursChips'), me.hours || 'normal');
  el('hoursNote').textContent = `${h.desc} ${h.short}. 고정비는 그날그날 나눠 붙는다.`;
  // 상품 구성
  const ln = LINES[me.line] || LINES.standard, lwait = (me.lineAt ?? -99) + LINE_CD - S.g;
  press(el('lineChips'), me.line || 'standard');
  el('lineChips').querySelectorAll('button').forEach(b => { b.disabled = b.dataset.key !== (me.line || 'standard') && (lwait > 0 || me.cash < LINE_COST); });
  el('lineNote').textContent = `${ln.desc} ${ln.short}.` + (lwait > 0 ? ` ${lwait}일 뒤에 다시 바꿀 수 있다.` : '');
  // 경영 방침 (카드 쪽: 한 달에 한 번, 결산 창에서 고른 것과 같은 규칙)
  const pol = POLICIES[me.policy] || POLICIES.balance, polUsed = me.policyM === S.months.length;
  press(el('policyChipsCard'), me.policy || 'balance');
  el('policyChipsCard').querySelectorAll('button').forEach(b => { b.disabled = polUsed && b.dataset.key !== (me.policy || 'balance'); });
  el('policyNoteCard').textContent = `${pol.short}.` + (polUsed ? ' 이번 달은 정했다 · 다음 결산 때 다시 고른다.' : ' 한 달에 한 번 바꿀 수 있다.');
  // 은행 대출 안내: 정책자금은 은행 한도와 따로 센다
  const soft = Math.min(me.soft || 0, me.debt);
  if (soft > 0) el('loanNote').textContent = `신용 ${CREDIT[me.credit].g} · 은행 ${fmtM(me.debt - soft)}/${fmtM(creditLimit())} · 월 ${((0.01 + D().rateAdd / 12) * 100).toFixed(2)}% · 정책자금 ${fmtM(soft)} 따로`;
  // 자금 조달
  el('btnPolicyLoan').disabled = !!me.softUsed || me.credit >= 2;
  if (Date.now() > plArmed) el('policyLoanNote').textContent = me.softUsed ? `받음 · 남은 정책자금 ${fmtM(Math.min(me.soft || 0, me.debt))}` : me.credit >= 2 ? `신용 ${CREDIT[me.credit].g} · B 이상만 가능` : `월 ${(FUNDS.policy.rate * 100).toFixed(1)}% · 한 판에 한 번`;
  const capital = me.cash - me.debt - me.emerg;
  el('btnEquity').disabled = !!me.equity || capital < 20000000;
  el('equityNote').textContent = me.equity ? `지분 ${Math.round(me.equity * 100)}% 넘김 · 마지막 기업가치에서 떼어 간다` : capital < 20000000 ? '순자산 2,000만 이상이어야 한다' : `${fmtM(equityOffer())} 받고 지분 20% · 갚지 않음`;
}

// AI 조언에 넘기는 새 선택지 상태
export function choicesState() {
  if (!S) return null;
  const me = S.me, pr = promoActive();
  return {
    policy: (POLICIES[me.policy] || POLICIES.balance).name, hours: (HOURS[me.hours] || HOURS.normal).name, productLine: (LINES[me.line] || LINES.standard).name,
    promotion: pr ? `${PROMOS[pr.promo].name} ${pr.until - S.g}일 남음` : null, sellingPriceNow: myPrice(),
    policyLoan_man: Math.round(Math.min(me.soft || 0, me.debt) / 10000), investorStake: me.equity ? Math.round(me.equity * 100) + '%' : null,
  };
}
// 결과 화면: 새 선택지가 어땠는지 (rpBrief 아래)
export function renderReview() {
  if (!S || !ctx) return;
  const brief = ctx.el('rpBrief'); if (!brief) return;
  let box = document.getElementById('rpChoices');
  if (!box) { box = mk('div', { id: 'rpChoices', className: 'note' }); brief.after(box); }
  const lines = choicesReview();
  box.hidden = !lines.length; box.innerHTML = '';
  if (!lines.length) return;
  box.append(mk('b', { textContent: '경영 선택 돌아보기' }), mk('ul', {}, lines.map(t => mk('li', { textContent: t }))));
}
