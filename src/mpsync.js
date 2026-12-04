// 멀티 공유 시장: 방장 브라우저가 계산한 거리 상태를 다른 사장님 화면으로 보낸다.
// 방장 → 모두: 'f'(틱마다 바뀐 값) · 'full'(처음·끊겼다 왔을 때 한 사람 몫 전체) · 'bk'(월말 백업, 방장이 바뀔 때 이어서 계산)
// 손님 → 방장: 'act'(허용된 결정만) · 'need'(전체 다시 받기)
// 다른 사람 가게의 장부·기록은 보내지 않는다. 순위판에 쓰는 요약(가격·품질·브랜드·기업가치)만 모두에게 간다.
import { S, PKEYS, pv, pendOf, rvPendNow, relink, companyValue, withP, alive } from './engine.js';

const ARR = ['log', 'days', 'months', 'decisions', 'promoHist'];
const PF = PKEYS.filter(f => f !== 'cfg' && !ARR.includes(f));   // 매번 보내는 플레이어 값
export const FRAME_WIN = 12;   // 이만큼의 프레임을 놓쳐도 이어 붙일 수 있다 (그 이상이면 전체 다시 받기)

// 대사·초상화(크다)는 빼고 보낸다: 받는 쪽이 key로 다시 잇는다
const stripR = r => { if (!r) return r; const { ceo, arch, ...o } = r; return o; };
const sharedNow = () => ({
  g: S.g, tick: S.tick, phase: S.phase, tier: S.tier, entries: S.entries, attacks: S.attacks.slice(-12), say: S.say, groupSize: S.groupSize, over: !!S.over,
  order: S.order, rivals: S.rivals.map(stripR), gone: (S.gone || []).map(stripR), mainId: S.main ? S.main.id : null, rvPend: rvPendNow(), nextId: S.nextId,
});
// 순위판: 모두에게 보여도 되는 값
export function publicRows() {
  return S.order.map(k => {
    const P = pv(k), me = P.me, v = withP(k, () => companyValue()) || { value: 0, investorCut: 0, capital: 0 };
    return { key: k, nick: S.players[k].nick, face: S.players[k].face, price: me.price, Q: +me.Q.toFixed(1), B: Math.round(me.B), share: P.lastShare ?? 0,
      value: Math.round(v.value - v.investorCut), ended: P.ended || null, m: P.months.length, ev: !!P.event };
  });
}
const pubOf = rows => Object.fromEntries(rows.map(r => [r.key, { nick: r.nick, face: r.face, ended: r.ended, me: { price: r.price, Q: r.Q, B: r.B }, lastShare: r.share }]));

// 방장 쪽 기록기: 배열이 언제 얼마나 길었는지 기억해 두고, 그 뒤에 붙은 것만 보낸다
export function makeTracker() { return { seq: 0, ring: [] }; }
const lensNow = () => Object.fromEntries(S.order.map(k => [k, Object.fromEntries(ARR.map(a => [a, (pv(k)[a] || []).length]))]));
export function makeFrame(tr, spawn = []) {
  tr.seq++;
  const now = lensNow(); tr.ring.push(now); if (tr.ring.length > FRAME_WIN) tr.ring.shift();
  const old = tr.ring[0], P = {};
  for (const k of S.order) {
    const src = pv(k), f = {}, a = {};
    for (const x of PF) f[x] = src[x];
    f.pendMe = pendOf(k);
    for (const x of ARR) { const arr = src[x] || [], st = Math.min(old[k] ? old[k][x] : 0, arr.length); a[x] = [st, arr.slice(st)]; }
    P[k] = { f, a };
  }
  const rank = publicRows();
  return { t: 'f', seq: tr.seq, sh: sharedNow(), P, rank, sp: spawn.map(x => ({ ...x, t: x.t === 'me' ? 'p:' + S.viewKey : x.t })) };
}
// 한 사람 몫 전체 (처음 들어올 때·놓친 게 많을 때)
export function makeFull(k, tr) {
  if (!S.players[k]) return null;
  const src = pv(k), me = {};
  for (const x of PKEYS) me[x] = src[x];
  me.pendMe = pendOf(k);
  const rank = publicRows();
  return { t: 'full', to: k, seq: tr ? tr.seq : 0, sh: sharedNow(), me, rank };
}

// ---------- 손님 쪽 ----------
// 받은 전체 상태로 내 화면용 S를 만든다 (계산은 하지 않는다: S.client)
export function clientFromFull(full, myKey) {
  const C = { client: true, cur: myKey, viewKey: myKey, seq: full.seq, carry: {}, buyCarry: {}, forced: {}, sched: [], dayFrac: 0 };
  Object.assign(C, full.sh);
  for (const x of PKEYS) C[x] = full.me[x];
  C.players = pubOf(full.rank); C.rank = full.rank;
  C.pending = (full.sh.rvPend || []).concat(full.me.pendMe || []);
  relink(C); C.main = [...C.rivals, ...C.gone].find(r => r && r.id === C.mainId) || C.rivals[0];
  return C;
}
const sig = e => (e ? e.key + ':' + e.g : '');
// 프레임을 내 화면 S에 붙인다. 놓친 게 많으면 need=true (전체를 다시 받아야 한다)
export function applyFrame(C, fr, myKey) {
  const out = { need: false, news: false, event: false, banner: null, end: false, day: false, spawn: [] };
  if (!fr || fr.t !== 'f' || fr.seq <= (C.seq || 0)) return out;
  const mine = fr.P && fr.P[myKey];
  if (!mine) { out.need = true; return out; }
  for (const x of ARR) { const [st] = mine.a[x]; if ((C[x] || []).length < st) { out.need = true; return out; } }
  const g0 = C.g, ev0 = sig(C.event), log0 = C.log.length, mo0 = C.months.length, end0 = C.ended;
  C.seq = fr.seq;
  const keepSay = C.say && fr.sh.say && C.say.g === fr.sh.say.g && C.say.text === fr.sh.say.text ? C.say.t : null;
  Object.assign(C, fr.sh);
  if (keepSay != null) C.say = { ...C.say, t: keepSay };   // 같은 말풍선은 처음 받은 때부터 센다
  relink(C); C.main = [...C.rivals, ...C.gone].find(r => r && r.id === C.mainId) || C.rivals[0];
  for (const x of PF) C[x] = mine.f[x];
  for (const x of ARR) { const [st, items] = mine.a[x]; C[x].length = st; C[x].push(...items); }
  C.pending = (fr.sh.rvPend || []).concat(mine.f.pendMe || []);
  C.players = pubOf(fr.rank); C.rank = fr.rank;
  out.day = C.g !== g0;
  out.event = sig(C.event) !== ev0;
  out.news = C.log.length !== log0 || out.day;
  if (C.months.length > mo0) out.banner = C.months[C.months.length - 1];
  out.end = !!C.ended && !end0;
  out.spawn = (fr.sp || []).map(x => ({ ...x, t: x.t === 'p:' + myKey ? 'me' : x.t }));
  return out;
}

// 방장 쪽: 누가 아직 결산 창을 안 닫았나 (살아 있고, 연결돼 있고, 그 달 결산을 확인하지 않은 사람)
export function settleWaiting(month, here, okOf) {
  return alive().filter(k => here.has(k) && (okOf(k) || 0) < month);
}
