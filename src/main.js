// 화면·입력·소리 (게임 규칙과 계산은 engine.js)
import {
  ADVISORS, BAL, ALLOC_B, ALLOC_Q, BANKRUPT_LINE, BASE, BASKET, CEO, CONTRACTS, CONV, CONV_BASE, CREDIT, D, DIFF, DPM, EMERG_LIMIT, EMERG_RATE, ENTRANTS, ENTRANT_IMG, ESC, FIXED, INV, MAIN_COLORS, MAX_RIVALS, MONTHS, PEVENTS, PHASES, RANDOM_EVENT_KEYS, REF, RIVAL_CEO, S, SAVE_KEY, SAVE_VER, SEC_DAY, SEGS, SEG_MIX, SHOCKS, TICKS, TRAFFIC, TRANS, UPC, addEffect, attract, avg, bankruptLine, bankruptRival, blankMon, borrow, canPay, clamp, companyValue, constructEntrant, contractAlive, contractMilestones, contractSegMod, creditLimit, dateLabel, dateOf, decideOne, effMul, effSum, endDay, endGame, endMonth, engineTick, evaluate, fixedCost, fmtM, fmtS, fmtWon, hasC, hooks, iga, inRecession, invCost, invDelay, invest, isPaused, josa, leadRival, locked, man, marketSize, mkEntrant, mkRival, newGame, news, openCount, openEntrant, openRivals, pauses, pct, pickPhase, priceOf, projectedMonth, rand, rand2, rand3, rand4, rand5, relShare, repay, resolveEvent, restore, rivalById, rivalDecide, rivalPrice, rivalSay, runScheduled, scheduleExtraEvents, segMix, segProbs, setPrice, setS, shownPrice, simulate, snapshot, startAttack, unitCost, worsenCredit,
} from './engine.js';
import { FACE_N, GATE_WAIT_MS, RoomSession, rankRows, rankSpread, rumor, TAUNTS, TAUNT_EMOTES, TAUNT_SHOW_MS, cleanFace, faceFromNick, makeCode, startCheck, tauntChoices, tauntText, waitingFor, watchLobby } from './multi.js';
import { mpKey, mpMode, mpTransport, useMpKey } from './net.js';
import { myPrice, myCostMul, choicesReview, mpNewGame, act as mpAct, alive, pv, mpRetire, mpTakeOver, promoActive } from './engine.js';
import { makeTracker, makeFrame, makeFull, clientFromFull, applyFrame, publicRows, settleWaiting } from './mpsync.js';
import { initChoices, renderChoices, renderPolicy, renderReview, choicesState } from './choices.js';
import { lightOn, stepLight, litShown } from './lights.js';
import { px as pxIcon } from './pixicons.js';
import 'galmuri/dist/galmuri.css';

const $ = s => document.querySelector(s);

const IMG = {};

const imgOf = src => { if (!IMG[src]) { const im = new Image(); im.src = src; IMG[src] = im; } return IMG[src]; };

for (const v of Object.values(RIVAL_CEO)) imgOf(v.img);

// 신규 경쟁사 대표 초상화: 16×16 픽셀로 그려 이미지로 쓴다
function makeFace(f) {
  const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d');
  const p = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  p(0, 0, 16, 16, f.bg); p(0, 12, 16, 4, 'rgba(0,0,0,.18)');
  p(3, 12, 10, 4, f.shirt); p(6, 11, 4, 2, '#e8b58e');
  p(4, 4, 8, 8, '#f0c9a0');
  if (f.style === 0) { p(4, 2, 8, 3, f.hair); p(3, 3, 1, 4, f.hair); p(12, 3, 1, 4, f.hair); }
  else if (f.style === 1) { p(3, 2, 10, 3, f.hair); p(3, 4, 2, 9, f.hair); p(11, 4, 2, 9, f.hair); }
  else if (f.style === 2) { p(4, 1, 8, 3, f.hair); p(5, 0, 2, 1, f.hair); p(9, 0, 3, 1, f.hair); p(12, 3, 1, 2, f.hair); }
  else { p(4, 3, 8, 2, f.hair); p(4, 5, 1, 2, f.hair); p(11, 5, 1, 2, f.hair); }
  p(6, 7, 1, 1, '#1b1f2a'); p(9, 7, 1, 1, '#1b1f2a'); p(7, 10, 2, 1, '#a0604a');
  if (f.style === 3) { p(5, 7, 6, 1, '#1b1f2a'); p(6, 7, 1, 1, '#555'); p(9, 7, 1, 1, '#555'); }
  // 소품 (프로필 사진 꾸미기): 1 선글라스 · 2 모자 · 3 리본 · 4 콧수염 · 5 헤드폰
  if (f.acc === 1) { p(5, 6, 3, 2, '#14161c'); p(8, 6, 3, 2, '#14161c'); p(5, 6, 1, 1, '#6a7186'); p(8, 6, 1, 1, '#6a7186'); }
  else if (f.acc === 2) { p(3, 1, 10, 3, '#c94b3c'); p(4, 0, 8, 1, '#c94b3c'); p(10, 3, 5, 1, '#9e3529'); }
  else if (f.acc === 3) { p(9, 1, 2, 2, '#ff6fa8'); p(12, 1, 2, 2, '#ff6fa8'); p(11, 2, 1, 1, '#d94a86'); }
  else if (f.acc === 4) { p(6, 9, 4, 1, '#3a2a1c'); p(5, 10, 1, 1, '#3a2a1c'); p(10, 10, 1, 1, '#3a2a1c'); }
  else if (f.acc === 5) { p(3, 1, 10, 1, '#30343f'); p(2, 2, 1, 3, '#30343f'); p(13, 2, 1, 3, '#30343f'); p(2, 5, 2, 4, '#4a5060'); p(12, 5, 2, 4, '#4a5060'); }
  return c.toDataURL();
}


for (const e of ENTRANTS) { try { ENTRANT_IMG[e.key] = makeFace(e.face); } catch (err) { ENTRANT_IMG[e.key] = ''; } if (ENTRANT_IMG[e.key]) imgOf(ENTRANT_IMG[e.key]); }

const saveInfo = () => { try { const o = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); return o && o.v === SAVE_VER && o.S && !o.S.ended ? { at: o.at, g: o.S.g, cfg: o.S.cfg } : null; } catch (e) { return null; } };

function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* 저장소를 못 쓰면 무시 */ } }

function autosave() {
  if (!S || S.ended || S.cfg.noSave) return;
  try { localStorage.setItem(SAVE_KEY, snapshot()); } catch (e) { /* 용량 초과·사생활 보호 모드: 저장만 건너뛴다 */ }
}

let speed = 1, acc = 0;
window.__capiSim = simulate;
/* =================== 화면 =================== */
const cv = $('#scene'), ctx = cv.getContext('2d');
const W = 384, H = 176;
ctx.setTransform(2, 0, 0, 2, 0, 0);
ctx.imageSmoothingEnabled = false;
const ME = { x: 22, w: 146, door: 95 }, RV = { x: 216, w: 146, door: 289 };
/* 거리 배치: 가게 2곳은 원래 배치 그대로, 3~4곳이면 폭을 나눠 나란히 선다 */
const LAYOUTS = {};
function streetLayout() {
  const n = S ? 1 + others().length + S.rivals.length : 2;
  if (LAYOUTS[n]) return LAYOUTS[n];
  let L;
  if (n <= 2) L = { me: { ...ME, wins: [ME.x + 10, ME.x + ME.w - 52], wide: true }, rv: [{ ...RV, wins: [RV.x + 10, RV.x + RV.w - 52], wide: true }], lamps: [8, 192, 376] };
  else {
    const margin = n === 3 ? 6 : 4, gap = n === 3 ? 6 : 4, w = Math.floor((W - 2 * margin - gap * (n - 1)) / n);
    const st = Array.from({ length: n }, (_, i) => {
      const x = margin + i * (w + gap);
      return n === 3 ? { x, w, door: x + Math.round(w / 2), wins: [x + 6, x + w - 48] } : { x, w, door: x + w - 22, wins: [x + 6] };
    });
    L = { me: st[0], rv: st.slice(1), lamps: st.slice(1).map(s => s.x - gap / 2) };
  }
  return (LAYOUTS[n] = L);
}
const SKY = [['#2d6aa0', '#b4dcec'], ['#3a6890', '#b3cddc'], ['#46617e', '#a3b4c2'], ['#4b5565', '#8b95a2'], ['#363b46', '#666d79']];
const skyline = [];
(() => { let x = -4; while (x < W) { const w = 16 + (Math.random() * 30 | 0), h = 34 + (Math.random() * 54 | 0); skyline.push({ x, w, h, lit: Math.random() }); x += w + 1; } })();
const VIS = { cust: [], queue: [], pops: [], rain: [], t: 0, lit: {}, hoursSeen: null, hoursGame: null, sparks: [], stars: [], daysSeen: 0, mood: null, moodT: 0 };

// 엔진이 고른 손님 무리가 그대로 거리에 나온다 (1명 = 손님 S.groupSize명). 옷 색 = 손님 유형
hooks.spawn = (list, fromHost) => {
  if (S && S.players && !S.client && !fromHost) MPS.spawn.push(...list);   // 공유 시장 방장: 다음 전송에 실어 보낸다
  const tickSec = SEC_DAY / TICKS;
  for (const g of list) VIS.queue.push({ delay: Math.random() * tickSec, target: g.t, buy: g.buy, seg: g.seg });
};

// 공유 시장: 거리에 다른 플레이어 가게가 내 가게 오른쪽, 경쟁사보다 앞에 선다
const P_COLORS = [
  { wall: '#2f5d5a', wallLine: 'rgba(0,0,0,.12)', trim: '#1d3b39', sign: '#6fd3c4', signText: '#0f2a27', glass: '#bff3ea' },
  { wall: '#6a3653', wallLine: 'rgba(0,0,0,.12)', trim: '#43213a', sign: '#f29ac4', signText: '#3a0f27', glass: '#ffd3e8' },
  { wall: '#4d5a2c', wallLine: 'rgba(0,0,0,.12)', trim: '#30391b', sign: '#b8d86a', signText: '#22300a', glass: '#e6f5be' },
];
const others = () => (S && S.players ? S.order.filter(k => k !== S.cur) : []);
const pColor = k => P_COLORS[Math.max(0, S.order.indexOf(k)) % P_COLORS.length];
const storeColor = t => t === 'me' ? '#f0b44c' : typeof t === 'string' && t.startsWith('p:') ? (S && S.players && S.players[t.slice(2)] ? pColor(t.slice(2)).sign : '#6fd3c4') : (S && S.rivals[t] && S.rivals[t].colors ? S.rivals[t].colors.sign : '#a495ff');
/* 영업시간에 따라 가게 불을 켜고 끈다. 내 가게는 고른 영업시간, 경쟁사는 기본 영업 시간표 */
const litKey = t => t === 'me' ? 'me' : 'r' + t;
function lightTarget(t) {
  if (!S) return true;
  if (t === 'me') return lightOn(S.me.hours || 'normal', S.dayFrac);
  if (typeof t === 'string' && t.startsWith('p:')) { const P = S.players && S.players[t.slice(2)]; return !!P && !P.ended && lightOn(P.me.hours || 'normal', S.dayFrac); }   // 공유 시장: 다른 플레이어 가게는 그 사람이 고른 영업시간
  const rv = S.rivals[t]; return !!rv && rv.state === 'open' && lightOn('normal', S.dayFrac);
}
const litOf = t => VIS.lit[litKey(t)] ?? 1;
function updateLights(gdt) {
  if (!S) return;
  ['me', ...others().map(k => 'p:' + k), ...S.rivals.map((_, i) => i)].forEach(t => { const k = litKey(t); VIS.lit[k] = stepLight(VIS.lit[k] ?? 1, lightTarget(t), gdt); });
  const h = S.me.hours || 'normal';
  if (VIS.hoursGame === S && VIS.hoursSeen !== h) hooks.sfx?.('switch');   // 영업시간을 바꾼 순간: 전등 스위치 딸깍
  if (VIS.hoursGame !== S) { VIS.daysSeen = S.days.length; VIS.sparks = []; VIS.stars = []; VIS.mood = null; }
  VIS.hoursSeen = h; VIS.hoursGame = S;
}
/* ---------- 가게 상태를 거리에 보이게: 판촉 · 상품 구성 · 맞대응 · 점유율 급등 · 적자 · 이달의 가게 ---------- */
// 지금 내 가게가 맞대응 중인 경쟁사 번호 (없으면 -1)
function counterTarget() {
  if (!S) return -1;
  const e = S.effects.find(x => x.key === 'counter'); if (!e) return -1;
  const i = S.rivals.findIndex(r => r && r.id === e.who && r.state === 'open'); return i;
}
// 적자가 이어지는가: 지난달 적자이고 이번 달도 적자 예상, 또는 두 달 연속 적자 (0.5초마다 다시 본다)
function moodNow() {
  const ms = S.months, last = ms[ms.length - 1], prev = ms[ms.length - 2];
  if (last && prev && last.op < 0 && prev.op < 0) return 'loss';
  if (last && last.op < 0) { const pm = projectedMonth(); if (pm.opEst < 0) return 'loss'; }
  return null;
}
// 이달의 가게: 방금 끝난 달에 거리에서 점유율 1위였으면 다음 달 내내 간판에 리본
function starOfMonth() {
  if (!S) return null;
  const row = S.months[S.months.length - 1]; if (!row || row.m !== S.months.length) return null;
  const best = Math.max(0, ...(row.rivals || []).map(r => r.share || 0));
  return row.share > best ? row.m : null;
}
function updateDeco(gdt, rdt) {
  if (!S) return;
  VIS.moodT -= rdt; if (VIS.moodT <= 0) { VIS.moodT = 0.5; VIS.mood = moodNow(); }
  // 점유율이 하루 만에 5%p 넘게 오르면 간판 둘레에 반짝이
  if (S.days.length > VIS.daysSeen) {
    const d = S.days, a = d[d.length - 1], b = d[d.length - 2];
    if (a && b && a.share - b.share >= 0.05 && !S.ended) {
      const st = streetLayout().me;
      for (let i = 0; i < 14; i++) VIS.stars.push({ x: st.x + 6 + Math.random() * (st.w - 12), y: 54 + Math.random() * 30, life: 1.2 + Math.random() * 1.2, ph: Math.random() * 6 });
      VIS.pops.push({ x: st.x + st.w / 2, y: 50, life: 1.8, text: `점유율 +${Math.round((a.share - b.share) * 100)}%p`, color: '#ffe48a', big: true });
      hooks.sfx?.('sparkle');
    }
    VIS.daysSeen = S.days.length;
  }
  for (const s of VIS.stars) s.life -= rdt;
  VIS.stars = VIS.stars.filter(s => s.life > 0);
  // 맞대응 중: 두 가게 가격표 사이로 불꽃이 튄다
  const ci = counterTarget(), L = streetLayout(), cst = ci >= 0 ? L.rv[others().length + ci] : null;   // 공유 시장에서는 다른 플레이어 가게 뒤에 경쟁사가 선다
  if (cst && gdt > 0 && VIS.sparks.length < 60) {
    const [ax, bx] = [tagX(L.me, 'right') + 23, tagX(cst, 'left') + 23], mx = (ax + bx) / 2;
    const n = Math.random() < 0.6 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const fromMe = Math.random() < 0.5, sx = fromMe ? ax + 24 : bx - 24;
      VIS.sparks.push({ x: sx, y: 125, vx: (mx - sx) * (1.2 + Math.random()) + (Math.random() - 0.5) * 30, vy: -30 - Math.random() * 50, life: 0.35 + Math.random() * 0.35, c: Math.random() < 0.5 ? '#ffd34d' : '#ff7a3d' });
    }
  }
  for (const p of VIS.sparks) { p.life -= rdt; p.x += p.vx * rdt; p.y += p.vy * rdt; p.vy += 160 * rdt; }
  VIS.sparks = VIS.sparks.filter(p => p.life > 0);
}
function updateVisual(gdt, rdt = gdt) {
  VIS.t += gdt;
  updateLights(rdt);   // 멈춘 채 영업시간을 바꿔도 불은 바로 반응한다
  updateDeco(gdt, rdt);
  for (const q of VIS.queue) q.delay -= gdt;
  // 문 닫은 가게로 갈 손님은 다음 날 아침 문 열 때까지 기다렸다가 나온다 (매출은 엔진이 이미 셌다: 보이는 시점만 늦춘다)
  for (const q of VIS.queue) if (q.delay <= 0 && litOf(q.target) < 1 && !lightTarget(q.target)) q.delay = 0.15 + Math.random() * 0.9;
  const ready = VIS.queue.filter(q => q.delay <= 0);
  VIS.queue = VIS.queue.filter(q => q.delay > 0);
  for (const q of ready) {
    if (VIS.cust.length > 700) break;   // 안전장치 (보통은 닿지 않는다)
    const fromLeft = Math.random() < 0.5, y0 = 137 + (Math.random() * 9 | 0);
    VIS.cust.push({ x: fromLeft ? -6 : W + 6, y: y0, y0, dir: fromLeft ? 1 : -1, target: q.target, buy: q.buy, seg: q.seg, state: 'walk', shirt: SEGS[q.seg].color, hair: HAIRS[Math.random() * HAIRS.length | 0], skin: SKINS[Math.random() * SKINS.length | 0], sp: 42 + Math.random() * 18, ph: Math.random() * 6 });
  }
  const L = streetLayout();
  for (const c of VIS.cust) {
    if (c.state === 'walk' || c.state === 'leave') {
      c.x += c.dir * c.sp * gdt; c.ph += gdt * 10;
      if (c.state === 'walk') {
        const no = others().length, pi = typeof c.target === 'string' && c.target.startsWith('p:') ? others().indexOf(c.target.slice(2)) : -1;
        const door = c.target === 'me' ? L.me.door : pi >= 0 && L.rv[pi] ? L.rv[pi].door : typeof c.target === 'number' && S && S.rivals[c.target] && S.rivals[c.target].state === 'open' && L.rv[no + c.target] ? L.rv[no + c.target].door : null;
        if (door != null && Math.abs(c.x - door) < 3) { c.state = 'enter'; c.x = door + (Math.random() * 8 - 4); }
      }
      if (c.x < -10 || c.x > W + 10) c.dead = true;
    } else if (c.state === 'enter') {
      c.y -= 22 * gdt; c.ph += gdt * 10;
      if (c.y < 126) { c.state = 'inside'; c.wait = 0.35 + Math.random() * 0.5; if (c.buy) { VIS.pops.push({ x: c.x, y: 112, life: 0.7, me: c.target === 'me', color: storeColor(c.target) }); if (c.target === 'me') hooks.sfx?.('coin'); } }
    } else if (c.state === 'inside') {
      c.wait -= gdt;
      if (c.wait <= 0) { c.state = 'exit'; if (!c.buy) VIS.pops.push({ x: c.x, y: 114, life: 0.6, text: '…', color: '#b8bfcc' }); }
    } else if (c.state === 'exit') {
      c.y += 22 * gdt; c.ph += gdt * 10;
      if (c.y >= c.y0) { c.y = c.y0; c.state = 'leave'; }
    }
  }
  VIS.cust = VIS.cust.filter(c => !c.dead);
  for (const p of VIS.pops) { const d = p.big ? rdt : gdt; p.life -= d; p.y -= (p.big ? 6 : 14) * d; }
  VIS.pops = VIS.pops.filter(p => p.life > 0);
  const ph = S ? S.phase : 2, want = ph === 4 ? 70 : ph === 3 ? 28 : 0;
  while (VIS.rain.length < want) VIS.rain.push({ x: Math.random() * W, y: Math.random() * H, v: 120 + Math.random() * 60 });
  if (VIS.rain.length > want) VIS.rain.length = want;
  for (const r of VIS.rain) { r.y += r.v * gdt; r.x -= r.v * 0.25 * gdt; if (r.y > 150) { r.y = -4; r.x = Math.random() * (W + 40); } }
}

function px(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }
function text(t, x, y, font, color, align = 'center') { ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y); }

const hexRGB = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hexRGB(a), B = hexRGB(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
const NIGHT = ['#0a0f20', '#1c2640'];
const STARS = Array.from({ length: 46 }, () => ({ x: Math.random() * W | 0, y: Math.random() * 74 | 0 }));
const LAMPS = [8, 192, 376];
const blinkOn = () => Math.floor(VIS.t * 2.4) % 2 === 0;

const tagX = (st, side) => side === 'right' && st.wins.length === 2 ? st.x + st.w - 50 : st.x + 4;
function priceTag(st, o) {
  const tx = tagX(st, o.tagSide);
  px(tx, 120, 46, 11, '#f3eee0');
  text(o.price, tx + 23, 125.8, "600 8.5px 'IBM Plex Sans KR', sans-serif", '#1b1f2a');
}
function billboard(st, o) {
  const { x, w } = st, bx = o.tagSide === 'right' ? x + w - 64 : x + 14;
  px(bx + 6, 40, 2, 12, '#6d7486'); px(bx + 48, 40, 2, 12, '#6d7486');
  px(bx, 26, 56, 16, o.sign); px(bx + 2, 28, 52, 12, '#fffaf0');
  text('광고 중!', bx + 28, 34.3, "13px 'Do Hyeon', sans-serif", o.signDark);
}
function panes(st, o) {
  const { door } = st;
  st.wins.forEach(wx => { px(wx + 2, 88, 18, 11, o.glass); px(wx + 22, 88, 18, 11, o.glass); px(wx + 2, 101, 18, 11, o.glass); px(wx + 22, 101, 18, 11, o.glass); });
  px(door - 9, 100, 8, 32, o.glass); px(door + 1, 100, 8, 32, o.glass);
}
function scaffold(st, label) {
  const { x, w } = st;
  ctx.strokeStyle = 'rgba(210,214,222,.75)'; ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(x + 4 + i * ((w - 8) / 4) + .5, 48); ctx.lineTo(x + 4 + i * ((w - 8) / 4) + .5, 132); ctx.stroke(); }
  for (let yy = 56; yy <= 120; yy += 16) { ctx.beginPath(); ctx.moveTo(x + 4, yy + .5); ctx.lineTo(x + w - 4, yy + .5); ctx.stroke(); }
  px(x + w / 2 - 22, 44, 44, 10, '#e2c04a'); text(label, x + w / 2, 49.3, "600 7.5px 'IBM Plex Sans KR', sans-serif", '#1b1f2a');
}
// 간판 글자: 좁은 가게면 글자를 줄인다. 플레이어 가게는 왼쪽에 사장님 얼굴
function signName(st, o) {
  const { x, w } = st, face = o.face ? imgOf(o.face) : null, fw = face ? 14 : 0;
  let size = 15; ctx.font = `${size}px 'Do Hyeon', sans-serif`;
  while (size > 9 && ctx.measureText(o.name).width > w - 22 - fw) { size--; ctx.font = `${size}px 'Do Hyeon', sans-serif`; }
  text(o.name, x + w / 2 + fw / 2, 69.5, `${size}px 'Do Hyeon', sans-serif`, o.signText);
  if (face && face.complete && face.naturalWidth) { ctx.imageSmoothingEnabled = false; ctx.drawImage(face, x + 10, 62, 14, 14); }
}
function drawStore(st, o) {
  const { x, w, door } = st;
  px(x - 2, 52, w + 4, 4, o.trim);
  px(x, 56, w, 76, o.wall);
  for (let yy = 60; yy < 132; yy += 8) px(x, yy, w, 1, o.wallLine);
  px(x + 8, 60, w - 16, 18, o.sign);
  px(x + 8, 77, w - 16, 1, 'rgba(0,0,0,.25)');
  signName(st, o);
  signDeco(st, o);
  if (signOff(o)) px(x + 8, 60, w - 16, 18, 'rgba(10,12,20,.55)');
  st.wins.forEach(wx => { px(wx, 86, 42, 28, '#1a1f2b'); px(wx - 2, 114, 46, 3, o.trim); });
  px(door - 11, 98, 22, 34, '#1a1f2b'); px(door - 13, 94, 26, 4, o.trim);
  ctx.globalAlpha = clamp(0.35 + o.share * 0.9, 0.25, 1); panes(st, o); ctx.globalAlpha = 1;
  goods(st, o.line);
  if (o.promo && !(o.lit < 0.5)) promoDeco(st, o.promo);
  if (o.lit < 1) shutters(st, 1 - o.lit, '#6b707c');
  if (o.lit < 0.5) closedTag(st, o); else priceTag(st, o);
  if (o.scaffold) scaffold(st, '설비 공사');
  if (o.billboard) billboard(st, o);
}
// 문 닫은 시간: 창과 문 위로 셔터가 내려온다 (k = 0 열림 ~ 1 다 내림)
function shutters(st, k, color) {
  const { door } = st;
  const one = (sx, sy, sw, sh) => { const hh = Math.round(sh * k); if (hh < 1) return; px(sx, sy, sw, hh, color); for (let yy = sy + 2; yy < sy + hh; yy += 3) px(sx, yy, sw, 1, 'rgba(0,0,0,.25)'); px(sx, sy + hh - 1, sw, 1, 'rgba(0,0,0,.4)'); };
  st.wins.forEach(wx => one(wx, 86, 42, 28));
  one(door - 11, 98, 22, 34);
}
function closedTag(st, o) {
  const tx = tagX(st, o.tagSide);
  px(tx, 120, 46, 11, '#c9ccd4');
  text('영업 종료', tx + 23, 125.8, "600 8px 'IBM Plex Sans KR', sans-serif", '#2a2d36');
}
// 연장 영업: 밤에 문 위로 '심야 영업' 네온이 천천히 숨 쉬듯 깜빡인다
function lateNeon(st, a) {
  const { door } = st, nx = door - 18, ny = 80;
  const pulse = 0.75 + 0.25 * Math.sin(VIS.t * 3);
  ctx.globalAlpha = a * 0.35 * pulse; px(nx - 2, ny - 2, 40, 12, '#ff5fa2');
  ctx.globalAlpha = a; px(nx, ny, 36, 8, '#2a1030');
  ctx.globalAlpha = a * pulse; text('심야 영업', nx + 18, ny + 4.3, "600 7px 'IBM Plex Sans KR', sans-serif", '#ff8cc0');
  ctx.globalAlpha = 1;
}
// 적자가 이어지면 간판이 고장 난 형광등처럼 불규칙하게 꺼졌다 켜진다
const signOff = o => o.loss && Math.sin(VIS.t * 23) * Math.sin(VIS.t * 7.3 + 1) > 0.45;
// 상품 구성: 프리미엄은 금테 간판, 실속은 빨간 '실속' 딱지
function signDeco(st, o) {
  const { x, w } = st, sx = x + 8, sw = w - 16;
  if (o.line === 'premium') { px(sx - 1, 59, sw + 2, 1, '#e9c65a'); px(sx - 1, 78, sw + 2, 1, '#e9c65a'); px(sx - 1, 59, 1, 20, '#e9c65a'); px(sx + sw, 59, 1, 20, '#e9c65a'); text('★', sx + 7, 69.5, "8px sans-serif", '#a87a12'); text('★', sx + sw - 7, 69.5, "8px sans-serif", '#a87a12'); }
  if (o.line === 'value') { px(sx + sw - 22, 61, 21, 9, '#e04b3f'); text('실속', sx + sw - 11.5, 65.8, "600 7px 'IBM Plex Sans KR', sans-serif", '#fff'); }
}
// 진열창 안 상품: 프리미엄은 받침대 위에 몇 개만, 실속은 상자를 수북이
function goods(st, line) {
  if (line === 'premium') st.wins.forEach(wx => { for (let i = 0; i < 3; i++) { const gx = wx + 7 + i * 12; px(gx, 108, 8, 4, '#d9c48a'); px(gx + 2, 103, 4, 5, i === 1 ? '#c94c6a' : '#5a6fc0'); px(gx + 3, 102, 2, 1, '#fff6d8'); } });
  else if (line === 'value') st.wins.forEach(wx => { for (let r = 0; r < 2; r++) for (let i = 0; i < 6 - r; i++) { const gx = wx + 3 + i * 6 + r * 3, gy = 107 - r * 5; px(gx, gy, 5, 5, '#b98a52'); px(gx, gy, 5, 1, '#8a6238'); if ((i + r) % 2 === 0) px(gx + 1, gy + 2, 2, 2, '#e04b3f'); } });
}
// 판촉 중: 간판 아래 현수막 + 문 양옆 풍선
const PROMO_BANNER = { sale: ['10% 할인 중', '#e04b3f'], bundle: ['3+1 행사', '#e07b1f'], coupon: ['단골 쿠폰', '#3f8fd9'] };
function promoDeco(st, key) {
  const { x, w, door } = st, [label, col] = PROMO_BANNER[key] || ['행사 중', '#e04b3f'];
  const bw = Math.min(w - 24, 70), bx = x + w / 2 - bw / 2;
  px(bx - 2, 79, 1, 1, '#6d7486'); px(bx + bw + 1, 79, 1, 1, '#6d7486');
  px(bx, 79, bw, 9, col); px(bx, 88, bw, 1, 'rgba(0,0,0,.3)');
  text(label, bx + bw / 2, 83.8, "600 7px 'IBM Plex Sans KR', sans-serif", '#fff');
  [[x + 4, '#f2675f', 0], [x + w - 5, '#5fb2f2', 1.7]].forEach(([bx2, c, ph]) => {   // 풍선은 가게 양쪽 끝 벽에
    const by = 84 + Math.round(Math.sin(VIS.t * 2.6 + ph) * 1.5);
    px(bx2 - 3, by, 6, 6, c); px(bx2 - 2, by - 1, 4, 1, c); px(bx2 - 2, by + 6, 4, 1, c); px(bx2 - 2, by + 1, 1, 2, 'rgba(255,255,255,.6)');
    px(bx2, by + 7, 1, 116 - by - 7, '#d6d9de');
  });
}
// 3+1 행사 중에는 문 앞에 줄이 선다
const LINE_SHIRTS = ['#58b07a', '#4a8ad9', '#d07aa0', '#e0e0e0', '#c9a64a'];
function queueLine(st) {
  for (let i = 0; i < 5; i++) drawPerson({ x: st.door - 18 - i * 11, y: 141 + (i % 2), dir: 1, state: 'idle', ph: 0, shirt: LINE_SHIRTS[i], hair: HAIRS[i % HAIRS.length], skin: SKINS[i % SKINS.length] });
}
// 이달의 가게 리본
function ribbon(st, m) {
  const x = st.x + 10, y = 53;
  px(x, y, 56, 9, '#c9343f'); px(x + 56, y, 3, 4, '#c9343f'); px(x + 56, y + 5, 3, 4, '#c9343f');
  px(x, y + 9, 56, 1, 'rgba(0,0,0,.35)');
  text(`${m}월 이달의 가게`, x + 28, y + 4.8, "600 6.5px 'IBM Plex Sans KR', sans-serif", '#ffe9a8');
}
// 폐업한 자리 / 개업 준비 중인 자리
function drawShut(st, o) {
  const { x, w, door } = st, closed = o.state === 'closed';
  px(x - 2, 52, w + 4, 4, '#2a2d36');
  px(x, 56, w, 76, closed ? '#3a3e4a' : '#4a4740');
  for (let yy = 60; yy < 132; yy += 8) px(x, yy, w, 1, 'rgba(0,0,0,.12)');
  px(x + 8, 60, w - 16, 18, closed ? '#5b606e' : '#d8cfa8');
  text(closed ? '폐업' : '개업 준비', x + w / 2, 69.5, "15px 'Do Hyeon', sans-serif", closed ? '#2a2d36' : '#3a3420');
  const shutter = (sx, sy, sw, sh) => { px(sx, sy, sw, sh, '#6b707c'); for (let yy = sy + 2; yy < sy + sh; yy += 3) px(sx, yy, sw, 1, 'rgba(0,0,0,.25)'); };
  st.wins.forEach(wx => { if (closed) shutter(wx, 86, 42, 28); else px(wx, 86, 42, 28, '#e9e2c8'); px(wx - 2, 114, 46, 3, '#2a2d36'); });
  if (closed) shutter(door - 11, 98, 22, 34); else px(door - 11, 98, 22, 34, '#1a1f2b');
  px(door - 13, 94, 26, 4, '#2a2d36');
  const tag = closed ? '임대 문의' : `곧 ${o.name}`, tw = closed ? 46 : 58, tx = clamp(x + w / 2 - tw / 2, x + 2, x + w - tw - 2);
  px(tx, 120, tw, 11, closed ? '#f3eee0' : '#e2c04a');
  text(tag, tx + tw / 2, 125.8, "600 8px 'IBM Plex Sans KR', sans-serif", '#1b1f2a');
  if (!closed) scaffold(st, '공사 중');
}
/* 어둠을 덮은 뒤 다시 그리는 불빛: 간판, 창, 가격표, 광고판 */
function glowStore(st, o, a) {
  const { x, w } = st;
  if (o.state && o.state !== 'open') return;
  const lit = litShown(o.lit ?? 1, VIS.t), la = a * lit;
  if (la > 0.02) {
    ctx.globalAlpha = signOff(o) ? la * 0.2 : la;
    px(x + 8, 60, w - 16, 18, o.sign);
    signName(st, o);
    signDeco(st, o);
    ctx.globalAlpha = la * clamp(0.45 + o.share * 0.8, 0.3, 1); panes(st, o);
    ctx.globalAlpha = la; goods(st, o.line);
    ctx.globalAlpha = la * (o.late ? 0.24 : 0.16) * clamp(0.4 + o.share, 0.3, 1.2); px(x + 6, 132, w - 12, 12, o.glass);
    ctx.globalAlpha = 1;
  }
  if (a > 0.02 && (o.lit ?? 1) < 1) { ctx.globalAlpha = a * 0.85; shutters(st, 1 - o.lit, '#3a3f4c'); ctx.globalAlpha = 1; }
  if (a > 0.02) {   // 가격표·광고판은 문 닫아도 거리 불빛에 보인다 (닫힌 동안은 '영업 종료' 표지)
    ctx.globalAlpha = a * (o.lit < 0.5 ? 0.6 : Math.max(0.6, lit));
    if (o.lit < 0.5) closedTag(st, o); else priceTag(st, o);
    if (o.billboard) billboard(st, o);
    ctx.globalAlpha = 1;
  }
  if (o.late && a > 0.3 && o.lit >= 1) lateNeon(st, (a - 0.3) / 0.7);
  if (o.promo && a > 0.02 && (o.lit ?? 1) >= 0.5) { ctx.globalAlpha = a * 0.9; promoDeco(st, o.promo); ctx.globalAlpha = 1; }
  if (o.discount && (o.lit ?? 1) >= 0.5 && blinkOn()) {
    if (st.wide) { px(x + 18, 79, w - 36, 9, '#f2675f'); text(o.discount, x + w / 2, 83.8, "600 7.5px 'IBM Plex Sans KR', sans-serif", '#fff'); }
    else { px(x + 4, 79, w - 8, 9, '#f2675f'); text(o.discountShort, x + w / 2, 83.8, "600 7px 'IBM Plex Sans KR', sans-serif", '#fff'); }
  }
}

function drawBubble(say) {
  const L = streetLayout(), idx = S.rivals.findIndex(r => r && r.id === say.who);
  const st = L.rv[others().length + (idx >= 0 ? idx : 0)], rv = idx >= 0 ? S.rivals[idx] : rivalById(say.who);
  if (!st || !rv) return;
  const bw = st.wide ? st.w - 4 : 150, bx = clamp(st.x + st.w / 2 - bw / 2, 2, W - bw - 2), by = 1, pad = 3, av = 18, tail = st.x + st.w / 2;
  ctx.font = "600 7.5px 'IBM Plex Sans KR', sans-serif";
  const maxW = bw - av - pad * 3, words = say.text.split(' '), lines = [''];
  for (const w of words) { const t = lines[lines.length - 1] ? lines[lines.length - 1] + ' ' + w : w; if (ctx.measureText(t).width > maxW && lines[lines.length - 1]) { if (lines.length === 2) { lines[1] += '…'; break; } lines.push(w); } else lines[lines.length - 1] = t; }
  const bh = Math.max(av + pad * 2, lines.length * 9 + pad * 2 + 2);
  px(bx, by, bw, bh, '#fffaf0'); px(bx, by + bh, bw, 1, 'rgba(0,0,0,.25)');
  px(tail - 3, by + bh, 6, 3, '#fffaf0'); px(tail - 1, by + bh + 3, 2, 2, '#fffaf0');
  px(bx, by, 2, bh, rv.colors.sign);
  const img = rv.ceo.img ? imgOf(rv.ceo.img) : null; if (img && img.complete && img.naturalWidth) { ctx.imageSmoothingEnabled = false; ctx.drawImage(img, bx + pad, by + pad, av, av); }
  lines.forEach((ln, i) => text(ln, bx + av + pad * 2, by + pad + 5 + i * 9 + (lines.length === 1 ? (av - 9) / 2 : 0), "600 7.5px 'IBM Plex Sans KR', sans-serif", '#17123a', 'left'));
}
/* 손님: 어두운 윤곽선이 있는 16px 사람. 머리카락·피부·눈·셔츠(=손님 유형 색)·팔·바지·신발, 4프레임 걷기 */
const HAIRS = ['#2b2018', '#3d2b1f', '#5a3b22', '#1c1c24', '#8a5a2b', '#b9b2a6'];
const SKINS = ['#f0c9a0', '#e2b48a', '#c99470'];
const OUT = '#141822';
const shade = (hex, k) => { const [r, g, b] = hexRGB(hex); return `rgb(${Math.round(r * k)},${Math.round(g * k)},${Math.round(b * k)})`; };
function drawPerson(c) {
  if (c.state === 'inside') return;
  const x = Math.round(c.x), y = Math.round(c.y);
  const moving = c.state !== 'idle', fr = moving ? Math.floor(c.ph * 0.8) % 4 : 0;   // 0 모음 · 1 벌림 · 2 모음 · 3 반대로 벌림
  const bob = moving && (fr === 1 || fr === 3) ? 1 : 0, side = c.state === 'walk' || c.state === 'leave' || c.state === 'idle';
  const face = side ? (c.dir > 0 ? 1 : -1) : 0, hair = c.hair || HAIRS[0], skin = c.skin || SKINS[0];
  const top = y - 16 + bob;
  px(x - 4, y, 9, 1, 'rgba(0,0,0,.28)');   // 그림자
  // 다리 (윤곽 → 바지 → 신발)
  const open = fr === 1 || fr === 3, back = fr === 1 ? 0 : 1;   // 벌린 프레임마다 뒤쪽 다리를 바꿔 걷는 느낌을 낸다
  [open ? x - 3 : x - 2, open ? x + 2 : x + 1].forEach((lx, i) => { px(lx - 1, y - 5, 4, 5, OUT); px(lx, y - 5, 2, 4, open && i === back ? '#283149' : '#3a4768'); px(lx, y - 1, 2, 1, '#111'); });
  // 몸통 + 팔
  px(x - 4, top + 6, 8, 7, OUT);
  px(x - 3, top + 7, 6, 5, c.shirt); px(x - 3, top + 11, 6, 1, shade(c.shirt, 0.75));
  const sw = moving ? (fr === 1 ? 1 : fr === 3 ? -1 : 0) : 0;
  px(x - 5, top + 7 + sw, 2, 4, OUT); px(x - 5, top + 7 + sw, 1, 3, shade(c.shirt, 0.8)); px(x - 5, top + 10 + sw, 1, 1, skin);
  px(x + 3, top + 7 - sw, 2, 4, OUT); px(x + 4, top + 7 - sw, 1, 3, shade(c.shirt, 0.8)); px(x + 4, top + 10 - sw, 1, 1, skin);
  // 머리 (윤곽 → 얼굴 → 머리카락 → 눈)
  px(x - 3, top, 7, 7, OUT);
  px(x - 2, top + 1, 5, 5, skin);
  if (face === 0) { px(x - 2, top + 1, 5, 2, hair); px(x - 1, top + 4, 1, 1, OUT); px(x + 1, top + 4, 1, 1, OUT); }
  else { px(x - 2, top + 1, 5, 2, hair); px(face > 0 ? x - 2 : x + 2, top + 3, 1, 2, hair); px(face > 0 ? x + 1 : x - 1, top + 4, 1, 1, OUT); }
  // 산 손님은 그 가게 색 봉투를 들고 나온다
  if (c.buy && (c.state === 'exit' || c.state === 'leave')) { const bx = face >= 0 ? x + 5 : x - 8; px(bx - 1, top + 9, 5, 6, OUT); px(bx, top + 10, 3, 4, storeColor(c.target)); px(bx + 1, top + 8, 1, 2, OUT); }
}

/* 하루 = 낮(앞 절반) + 밤(뒤 절반). 밝기는 사인 곡선으로 새벽·노을을 지나간다. */
function daylight(f) { return clamp(0.5 + 0.95 * Math.sin(2 * Math.PI * f), 0, 1); }

function draw() {
  const ph = S ? S.phase : 2, [top, bot] = SKY[ph];
  const f = S ? S.dayFrac : 0.25, dark = 1 - daylight(f);
  const skyTop = mix(top, NIGHT[0], dark), skyBot = mix(bot, NIGHT[1], dark);
  const g = ctx.createLinearGradient(0, 0, 0, 110); g.addColorStop(0, skyTop); g.addColorStop(1, skyBot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 132);
  if (dark > 0.25) { ctx.globalAlpha = (dark - 0.25) / 0.75 * (ph >= 3 ? 0.4 : 0.9); for (const s of STARS) px(s.x, s.y, 1, 1, '#e8ecff'); ctx.globalAlpha = 1; }
  const arc = f < 0.5 ? f * 2 : (f - 0.5) * 2;
  const sx = 18 + arc * (W - 36), sy = 60 - Math.sin(arc * Math.PI) * 46;
  if (f < 0.5) {
    px(sx - 5, sy - 5, 10, 10, ph >= 3 ? '#d6d9de' : '#fff1c4');
    if (ph <= 2) { ctx.globalAlpha = .25; px(sx - 8, sy - 8, 16, 16, '#fff1c4'); ctx.globalAlpha = 1; }
  } else {
    const disc = (cx, cy, c) => [4, 8, 10, 10, 10, 10, 8, 4].forEach((w, i) => px(cx - w / 2, cy - 4 + i, w, 1, c));
    ctx.globalAlpha = .18; px(sx - 9, sy - 8, 18, 16, '#eef1f8'); ctx.globalAlpha = 1;
    disc(sx, sy, '#eef1f8'); disc(sx + 4, sy - 2, skyTop);
  }
  if (ph >= 3) { px(sx - 22, sy - 2, 30, 7, ph === 4 ? '#4c525d' : '#6c7582'); px(sx - 4, sy + 1, 26, 6, ph === 4 ? '#454a54' : '#636c79'); }
  for (const s of skyline) {
    px(s.x, 132 - s.h, s.w, s.h, '#2a3447');
    for (let wy = 132 - s.h + 5; wy < 126; wy += 7) for (let wx = s.x + 3; wx < s.x + s.w - 3; wx += 6) if (((wx * 7 + wy * 13 + Math.floor(s.lit * 10)) % 5) === 0) px(wx, wy, 2, 3, 'rgba(255,214,140,.35)');
  }
  const me = S ? S.me : { price: 12000 }, share = S ? (S.lastShare ?? 0.5) : 0.5;
  const pend = S ? S.pending : [], L = streetLayout(), nOpen = S ? openCount() : 2;
  const oMe = { name: S && S.players ? (profile ? profile.nick : '내 가게') : '캐피상회', face: S && S.players ? myFaceSrc() : null, wall: '#6e4b33', wallLine: 'rgba(0,0,0,.12)', trim: '#3d2a1c', sign: '#f0b44c', signText: '#2a1b08', signDark: '#2a1b08', glass: '#ffd98a', share: relShare(share, nOpen),
    price: fmtWon(me.price), tagSide: 'right', scaffold: pend.some(p => p.who === 'me' && (p.kind === 'q' || p.kind === 'cost' || p.kind === 'remodel')), billboard: pend.some(p => p.who === 'me' && p.kind === 'mkt'), lit: litOf('me'), late: !!S && S.me.hours === 'long',
    promo: S ? promoActive()?.promo : null, line: S ? S.me.line : 'standard', loss: VIS.mood === 'loss' };
  const star = starOfMonth();
  const rivalsNow = S ? S.rivals : [null];
  const oRvs = rivalsNow.map(rv => {
    if (!rv) return { ...MAIN_COLORS, name: '뉴웨이브', signDark: '#17123a', share: 1 - share, price: fmtWon(12000), tagSide: 'left', state: 'open' };
    if (rv.state !== 'open') return { state: rv.state, name: rv.name };
    const c = rv.colors, pct30 = Math.round((1 - rv.mult) * 100);
    return { ...c, name: rv.name, signDark: c.signText, share: relShare(rv.lastShare ?? 1 / nOpen, nOpen), state: 'open', lit: litOf(S.rivals.indexOf(rv)),
      price: fmtWon(shownPrice(rv)) + (D().infoDelay ? '*' : ''), tagSide: 'left', scaffold: pend.some(p => p.who === rv.id && p.kind === 'q'), billboard: pend.some(p => p.who === rv.id && p.kind === 'mkt'),
      discount: rv.attackLeft > 0 ? `${rv.label} · ${rv.attackLeft}일 남음` : null, discountShort: rv.attackLeft > 0 ? `할인${pct30}% · ${rv.attackLeft}일` : null };
  });
  // 공유 시장: 다른 사장님 가게 (장부는 안 보이고 가격·점유율만)
  const oPs = others().map(k => {
    const P = S.players[k], c = pColor(k);
    if (P.ended) return { state: 'closed', name: P.nick };
    return { ...c, name: P.nick, face: faceOf(P.nick, P.face), signDark: c.signText, share: relShare(P.lastShare ?? 1 / nOpen, nOpen), state: 'open', price: fmtWon(P.me.price), tagSide: 'left', lit: litOf('p:' + k), late: P.me.hours === 'long', line: P.me.line || 'standard' };
  });
  oRvs.unshift(...oPs);
  drawStore(L.me, oMe);
  oRvs.forEach((o, i) => { const st = L.rv[i]; if (!st) return; if (o.state === 'open') drawStore(st, o); else drawShut(st, o); });
  for (const lx of L.lamps) { px(lx - 1, 92, 2, 40, '#59607a'); px(lx - 5, 88, 10, 5, '#59607a'); px(lx - 4, 93, 8, 2, '#8d8a7a'); }
  px(0, 132, W, 18, '#3c414e'); for (let x = 0; x < W; x += 16) px(x, 132, 1, 18, 'rgba(0,0,0,.18)');
  px(0, 150, W, 2, '#8a8f9c'); px(0, 152, W, 24, '#252932');
  for (let x = 8; x < W; x += 32) px(x, 163, 14, 2, '#c8b878');
  for (const c of VIS.cust) if (c.state === 'enter' || c.state === 'exit') drawPerson(c);
  if (oMe.promo === 'bundle' && oMe.lit >= 1) queueLine(L.me);
  for (const c of VIS.cust) if (c.state === 'walk' || c.state === 'leave') drawPerson(c);
  ctx.strokeStyle = 'rgba(190,205,225,.55)'; ctx.lineWidth = 1;
  for (const r of VIS.rain) { ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x - 1.5, r.y + 5); ctx.stroke(); }
  if (S && S.phase >= 3) { ctx.fillStyle = S.phase === 4 ? 'rgba(20,24,34,.22)' : 'rgba(20,24,34,.1)'; ctx.fillRect(0, 0, W, H); }
  // 밤: 장면 전체를 어둡게 덮고 불빛만 다시 켠다
  if (dark > 0.01) { ctx.fillStyle = `rgba(6,10,28,${(0.6 * dark).toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
  if (dark > 0.05) {
    ctx.globalAlpha = dark * 0.85;
    const fronts = [L.me, ...L.rv].filter(Boolean), behind = (wx, wy) => wy + 3 > 52 && fronts.some(st => wx + 2 > st.x - 2 && wx < st.x + st.w + 2);   // 가게 건물 뒤에 가린 창은 켜지 않는다
    for (const s of skyline) for (let wy = 132 - s.h + 5; wy < 126; wy += 7) for (let wx = s.x + 3; wx < s.x + s.w - 3; wx += 6) if (((wx * 7 + wy * 13 + Math.floor(s.lit * 10)) % 3) === 0 && !behind(wx, wy)) px(wx, wy, 2, 3, '#ffd68c');
    ctx.globalAlpha = 1;
    for (const lx of L.lamps) {
      const rg = ctx.createRadialGradient(lx, 96, 1, lx, 120, 40);
      rg.addColorStop(0, `rgba(255,222,150,${(0.5 * dark).toFixed(3)})`); rg.addColorStop(1, 'rgba(255,222,150,0)');
      ctx.fillStyle = rg; ctx.fillRect(lx - 42, 80, 84, 72);
      ctx.globalAlpha = dark; px(lx - 4, 93, 8, 2, '#ffe6a8'); ctx.globalAlpha = 1;
    }
  }
  glowStore(L.me, oMe, dark); oRvs.forEach((o, i) => { if (L.rv[i]) glowStore(L.rv[i], o, dark); });
  if (star) ribbon(L.me, star);
  for (const s of VIS.stars) { const tw = Math.sin(VIS.t * 9 + s.ph) > 0; ctx.globalAlpha = clamp(s.life / 0.6, 0, 1); px(s.x, s.y - 2, 1, 5, '#fff3b0'); px(s.x - 2, s.y, 5, 1, '#fff3b0'); if (tw) px(s.x, s.y, 1, 1, '#ffffff'); ctx.globalAlpha = 1; }
  for (const p of VIS.sparks) { ctx.globalAlpha = clamp(p.life / 0.25, 0, 1); px(p.x, p.y, 2, 2, p.c); ctx.globalAlpha = 1; }
  if (counterTarget() >= 0 && L.rv[counterTarget()] && blinkOn()) { const mx = (tagX(L.me, 'right') + 23 + tagX(L.rv[counterTarget()], 'left') + 23) / 2; text('VS', mx, 116, "13px 'Do Hyeon', sans-serif", '#ffcf4d'); }
  if (S && S.say && Date.now() - S.say.t < 4500) drawBubble(S.say);
  for (const p of VIS.pops) { ctx.globalAlpha = clamp(p.life / 0.7, 0, 1); text(p.text || (p.me ? '+₩' : '•'), p.x, p.y, p.big ? "13px 'Do Hyeon', sans-serif" : "600 8px 'IBM Plex Sans KR', sans-serif", p.color || (p.me ? '#f0b44c' : '#a495ff')); ctx.globalAlpha = 1; }
}

/* ---------- 화면 갱신 ---------- */
const tickerEl = $('#ticker');
hooks.news = () => {
  const items = S.log.slice(-3).reverse();
  tickerEl.innerHTML = '';
  for (const it of items) {
    const div = document.createElement('div'); div.className = 'k-' + it.kind;
    const a = document.createElement('span'); a.textContent = dateLabel(it.g);
    const b = document.createElement('span'); b.textContent = it.text;
    div.append(a, b); tickerEl.append(div);
  }
};
function toast(msg, cls) {
  const box = $('#toast'), d = document.createElement('div'); d.textContent = msg; if (cls) d.className = cls;
  box.append(d); setTimeout(() => d.remove(), 3600);
  while (box.children.length > 3) box.firstChild.remove();
}
const TIPS = {
  attack: '경쟁사 공세가 시작되면 자동으로 1배속이 된다. 상단 설정에서 끌 수 있다.',
  phase: '경기 국면은 월말에 바뀐다. 국면마다 수요와 손님의 가격 민감도가 다르다.',
  loan: '대출 이자는 월말에 낸다. 신용등급이 대출 한도를 정한다.',
  emerg: '긴급 운전자금은 월 2.5%다. 이자가 쌓이면 순자산이 파산선(−2,000만)에 빨리 가까워진다.',
};
function store(key, val) { try { if (val === undefined) return JSON.parse(localStorage.getItem(key) || 'null'); localStorage.setItem(key, JSON.stringify(val)); } catch (e) { return null; } }
hooks.toast = msg => { if (!S || !S.ended) toast(msg); };
hooks.tip = key => { if (S && S.ended) return; const seen = store('capi.tips') || {}; if (seen[key]) return; seen[key] = 1; store('capi.tips', seen); toast(TIPS[key], 'tip'); };
hooks.slow = (msg) => { if (SND.autoSlow === false || mpFixedSpeed()) return; if (speed > 1) { speed = 1; syncSpeed(); toast(msg || '경쟁사 공세: 1배속으로 감속했다.'); } };
function kv(box, pairs) {
  box.innerHTML = '';
  for (const [k, v, cls] of pairs) { const a = document.createElement('span'); a.textContent = k; const b = document.createElement('span'); b.textContent = v; if (cls) b.className = cls; box.append(a, b); }
}
hooks.banner = row => {
  const prev = S.months[row.m - 2];
  el('stTitle').textContent = `${row.m}월 결산`;
  const pc = el('stPhase');
  pc.textContent = row.next !== row.phase ? `다음 달 경기: ${PHASES[row.phase].name} → ${PHASES[row.next].name}` : `다음 달 경기: ${PHASES[row.next].name} 유지`;
  pc.className = 'chip ph-' + row.next;
  renderSettleTiles(row, prev);
  kv(el('stPL'), [
    ['매출', fmtM(row.rev)], ['원가(변동비)', '−' + fmtM(row.var)], ['고정비', '−' + fmtM(row.fixed)], ['이자', man(row.interest) ? '−' + fmtM(row.interest) : '0만'], ...(row.deposit ? [['예금 이자 (무차입 계약)', '+' + fmtM(row.deposit), 'pos']] : []),
    ['영업이익', fmtS(row.op), (row.op >= 0 ? 'pos' : 'neg') + ' tot'], ['투자·기타 지출', row.invest ? '−' + fmtM(row.invest) : '0만'],
  ]);
  kv(el('stState'), [
    ['월말 현금', fmtM(row.cash)], ['빚 (대출+긴급)', fmtM(row.debt), row.debt > 0 ? '' : 'pos'],
    ['거리의 가게', `${Math.round(row.n)}곳 · 경쟁 ${row.tier}단계`],
    ['공정 몫', pct(1 / row.n)],
    ['신용등급', CREDIT[S.me.credit].g],
  ]);
  kv(el('stCust'), [
    ['거리 방문자', `${Math.round(row.visitors).toLocaleString('ko-KR')}명` + (prev ? ` (지난달 ${Math.round(prev.visitors).toLocaleString('ko-KR')})` : '')],
    ['구매율', row.visitors ? pct(row.buyers / row.visitors) + (prev && prev.visitors ? ` (지난달 ${pct(prev.buyers / prev.visitors)})` : '') : '-'],
    ['1인당 구매량', row.buyers ? `${(row.units / row.buyers).toFixed(2)}개` : '-'],
    ['내 가게 방문 → 구매', `${Math.round(row.meVisit).toLocaleString('ko-KR')}명 → ${Math.round(row.meBuy).toLocaleString('ko-KR')}명`],
  ]);
  renderSegs(el('stSeg'), row.segMix, row.segShare, prev && prev.segShare);
  renderContract(el('stContract'), false);
  el('stContract').hidden = S.cfg.contract === 'none';
  const log = el('stLog'); log.innerHTML = '';
  const from = (row.m - 1) * DPM, to = row.m * DPM;
  for (const it of S.log.filter(x => x.g >= from && x.g <= to).reverse()) { const d = document.createElement('div'); d.className = 'k-' + it.kind; const a = document.createElement('span'); a.textContent = dateLabel(Math.min(it.g, to - 1)); const b = document.createElement('span'); b.textContent = it.text; d.append(a, b); log.append(d); }
  if (!log.children.length) log.textContent = '특별한 일이 없었다.';
  S.settleOpen = row.m;   // 결산 창이 열린 채 새로고침해도 이어하기에서 다시 띄운다
  renderPolicy();
  pauses.add('settle');
  el('settleModal').hidden = false;
  if (S.players) el('eventModal').hidden = true;   // 공유 시장: 같이 온 결정 창은 결산을 닫으면 띄운다
  el('stOk').focus({ preventScroll: true });
  if (S.players && S.ended) { el('stOk').textContent = '확인'; }
  gate = null; mpProgress(true); mpSave();   // 멀티플레이: 이 달 말에 닿았다고 알린다
};
// 결산 맨 위 큰 숫자 4개: 영업이익 · 순자산 · 파산선까지 여유 · 점유율 (지난달과 비교)
function renderSettleTiles(row, prev) {
  const diff = (a, b, f) => { if (b == null) return '첫 달'; const d = a - b; return `지난달보다 ${d >= 0 ? '+' : '−'}${f(Math.abs(d))}`; };
  const tiles = [
    ['영업이익', fmtS(row.op), row.op >= 0 ? 'good' : 'bad', diff(row.op, prev && prev.op, fmtM)],
    ['순자산 (현금 − 빚)', fmtM(row.capital), row.capital < 0 ? 'bad' : '', diff(row.capital, prev && prev.capital, fmtM)],
    ['파산선까지 여유', fmtM(row.margin), row.margin < 10000000 ? 'bad' : row.margin < 25000000 ? 'warn' : 'good', `파산선 ${fmtM(bankruptLine())}`],
    ['점유율', pct(row.share), row.share >= 1 / row.n ? 'good' : 'warn', diff(Math.round(row.share * 100), prev && Math.round(prev.share * 100), v => v + '%p') + ` · 공정 몫 ${pct(1 / row.n)}`],
  ];
  const box = el('stTiles'); box.innerHTML = '';
  for (const [lb, v, cls, sub] of tiles) {
    const t = document.createElement('div'); t.className = 'st-tile ' + cls;
    const a = document.createElement('span'); a.className = 'lb'; a.textContent = lb;
    const b = document.createElement('span'); b.className = 'v'; b.textContent = v;
    const c = document.createElement('span'); c.className = 'sub'; c.textContent = sub;
    t.append(a, b, c); box.append(t);
  }
}
// 손님 유형표: 유형 · 거리 비중 · 내 점유율(막대) · 숫자
function renderSegs(box, mix, share, prevShare) {
  let h = '<span class="h">유형</span><span class="h"></span><span class="h">거리 비중</span><span class="h">내 점유율</span>';
  for (const sg of SEGS) {
    const v = share[sg.key] || 0, d = prevShare ? Math.round((v - (prevShare[sg.key] || 0)) * 100) : null;
    h += `<span title="${sg.desc}"><i style="background:${sg.color}"></i>${sg.name}</span><span class="seg-bar"><b style="width:${Math.round(v * 100)}%"></b></span><span class="num">${pct(mix[sg.key] || 0)}</span><span class="num">${pct(v)}${d ? `<small style="color:${d > 0 ? 'var(--good)' : 'var(--bad)'}"> ${d > 0 ? '+' : ''}${d}</small>` : ''}</span>`;
  }
  if (box.dataset.h !== h) { box.innerHTML = h; box.dataset.h = h; }
}
function closeSettle() { el('settleModal').hidden = true; pauses.delete('settle'); el('stWait').hidden = true; el('stOk').disabled = false; el('stOk').textContent = '확인하고 다음 달로'; if (S && S.settleOpen) { S.settleOpen = null; autosave(); } if (S && S.players && S.event && !S.ended) hooks.event(); }
let shownEventKey = null;
hooks.event = () => {
  const modal = $('#eventModal');
  if (!S.event) { modal.hidden = true; pauses.delete('event'); return; }
  if (S.players && !el('settleModal').hidden) { modal.hidden = true; return; }   // 공유 시장: 결산 창을 닫으면 그때 띄운다 (겹치지 않게)
  const ev = PEVENTS[S.event.key];
  $('#evDate').textContent = `${dateLabel(S.event.g)} · 결정 필요`;
  $('#evTitle').textContent = ev.title; $('#evBody').textContent = ev.body;
  const timed = S.event.ticksLeft != null;
  $('#evTimerWrap').hidden = !timed; $('#evTimerNote').hidden = !timed;
  const box = $('#evOpts'); box.innerHTML = '';
  ev.options.forEach((o, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'opt'; b.id = 'evopt' + i;
    const t = document.createElement('b'); t.textContent = o.label; const n = document.createElement('small'); n.textContent = o.note + (!canPay(o) ? ' · 현금 부족' : '');
    if (o.gamble) { b.classList.add('gamble'); const g = document.createElement('span'); g.className = 'gbadge'; g.textContent = '🎲 도박'; t.append(' ', g); }
    b.append(t, n, oddsView(o)); b.disabled = !canPay(o);
    b.addEventListener('click', () => { if (locked()) return toast('정지 중에는 고를 수 없다. 시간을 다시 흐르게 하자.'); resolveEvent(i, false); });
    box.append(b);
  });
  modal.hidden = false;
  if (!timed) pauses.add('event');
};
hooks.end = () => { if (S.players && !S.client) MPS.dirty = true;   // 방장: 끝난 값을 바로 한 번 더 보낸다
  hooks.sfx(S.ended === 'clear' ? 'clear' : 'bankrupt'); if (!S.cfg.noSave) clearSave(); mpProgress(true); mpSaveClear(); pauses.add('end'); closeSettle(); $('#toast').innerHTML = ''; showReport(); };
hooks.day = () => { autosave(); mpProgress(); mpSave(); };
window.addEventListener('pagehide', () => { autosave(); mpSave(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) autosave(); });

const el = id => document.getElementById(id);
let hudT = 0, rankT = 0;
function updateHUD() {
  if (!S) return;
  const me = S.me, d = D();
  const gShown = Math.min(S.g, MONTHS * DPM - 1);
  el('dateLabel').textContent = dateLabel(gShown);
  const pc = el('phaseChip'); pc.textContent = PHASES[S.phase].name; pc.className = 'chip ph-' + S.phase;
  el('dayFill').style.width = (S.dayFrac * 100).toFixed(1) + '%';
  const night = S.dayFrac >= 0.5, dn = el('dnChip'); dn.textContent = night ? '밤' : '낮'; dn.className = 'dn ' + (night ? 'night' : 'day');
  const left = DPM - (S.g % DPM);
  el('monthLeft').textContent = S.ended ? '영업 종료' : `월말까지 ${left - S.dayFrac < 1 ? '1일 미만' : Math.ceil(left - S.dayFrac) + '일'}`;
  el('cash').textContent = fmtM(me.cash);
  const capital = me.cash - me.debt - me.emerg;
  el('capital').textContent = fmtM(capital); el('capital').className = 'val' + (capital < 0 ? ' neg' : '');
  el('debt').textContent = fmtM(me.debt + me.emerg) + (me.emerg > 0 ? ` (긴급 ${fmtM(me.emerg)})` : '');
  el('credit').textContent = `${CREDIT[me.credit].g} · 한도 ${fmtM(creditLimit())}`;
  const line = bankruptLine(), marginNow = capital - line;
  el('mhDate').textContent = el('dateLabel').textContent; el('mhCash').textContent = fmtM(me.cash); el('mhShare').textContent = pct(S.lastShare ?? 0.5);
  el('mhMargin').textContent = fmtM(marginNow); el('mhMargin').className = 'num' + (marginNow < 10000000 ? ' neg' : ''); el('mhPause').textContent = pauses.has('user') ? '재개' : '정지'; el('mhPrice').textContent = fmtWon(me.price);
  const er = el('erosion'); er.textContent = `파산선 ${fmtM(line)}`; er.className = 'pill' + (marginNow < 10000000 ? ' bad' : marginNow < 25000000 ? ' warn' : '');
  const pm = projectedMonth();
  el('mRev').textContent = fmtM(pm.rev); el('mGross').textContent = fmtM(pm.gross);
  el('mFixed').textContent = fmtM(fixedCost() + pm.intr);
  el('mOp').textContent = fmtS(pm.opEst); el('mOp').className = 'val ' + (pm.opEst >= 0 ? 'pos' : 'neg');
  el('shareNow').textContent = pct(S.lastShare ?? 0.5);
  // 파산까지 여유: 순자산이 파산선에서 얼마나 떨어져 있나
  const emergNow = S.mon.emerg || (me.cash + (pm.opEst - pm.gross) < 0);
  const capEnd = capital + (pm.opEst - pm.gross), full = S.startCash - line;
  el('health').textContent = fmtM(marginNow); el('health').className = 'val' + (marginNow < 10000000 ? ' neg' : '');
  const hb = el('healthBar'), hv = clamp(marginNow / full, 0, 1); hb.style.width = (hv * 100).toFixed(1) + '%'; hb.style.background = hv < 0.25 ? 'var(--bad)' : hv < 0.5 ? 'var(--warn)' : 'var(--good)';
  el('healthNote').textContent = `월말 순자산이 ${fmtM(line)} 아래면 파산 · 이대로면 월말 순자산 약 ${fmtM(capEnd)}` + (capEnd < line ? ' — 위험!' : '') + (emergNow ? ' · 긴급 차입 예상' : '');
  // 이번 달 손님 흐름
  const mm = S.mon;
  el('custFlow').textContent = mm.visitors ? `화면 1명 = 손님 ${Math.round(S.groupSize || UPC)}명 · 거리 방문 ${Math.round(mm.visitors).toLocaleString('ko-KR')}명 · 구매율 ${pct(mm.buyers / mm.visitors)} · 1인당 ${(mm.units / Math.max(1, mm.buyers)).toFixed(2)}개 · 내 가게 ${Math.round(mm.meVisit).toLocaleString('ko-KR')}명 방문 → ${Math.round(mm.meBuy).toLocaleString('ko-KR')}명 구매` : '아직 손님이 없다.';
  const mixNow = segMix();
  renderSegs(el('segTable'), Object.fromEntries(SEGS.map((sg, k) => [sg.key, mixNow[k]])), Object.fromEntries(SEGS.map(sg => [sg.key, mm.seg[sg.key].all > 0 ? mm.seg[sg.key].me / mm.seg[sg.key].all : 0])));
  // 경쟁사 비교표: 내 가게 + 거리의 경쟁사들
  const n = openCount(), vs = el('vsTable');
  const cols = [{ name: '내 가게', color: 'var(--me)', p: me.price.toLocaleString('ko-KR'), q: me.Q.toFixed(1), b: Math.round(me.B), sh: pct(S.lastShare ?? 0.5) }]
    .concat(others().map(k => { const P = S.players[k]; return P.ended ? { name: escHtml(P.nick), color: 'var(--muted)', p: P.ended === 'bankrupt' ? '파산' : '문 닫음', q: '-', b: '-', sh: '-' } : { name: escHtml(P.nick), color: pColor(k).sign, p: P.me.price.toLocaleString('ko-KR'), q: (+P.me.Q).toFixed(1), b: Math.round(P.me.B), sh: pct(P.lastShare ?? 1 / n) }; }))
    .concat(S.rivals.map(r => r.state === 'open'
      ? { name: r.name, color: r.colors.sign, p: shownPrice(r).toLocaleString('ko-KR') + (d.infoDelay ? '*' : ''), q: r.Q.toFixed(1), b: Math.round(r.B), sh: pct(r.lastShare ?? 1 / n) }
      : { name: r.name, color: 'var(--muted)', p: r.state === 'closed' ? '폐업' : '준비 중', q: '-', b: '-', sh: '-' }));
  vs.style.gridTemplateColumns = `auto repeat(${cols.length}, minmax(0,1fr))`;
  let vh = '<span class="h"></span>' + cols.map(c => `<span class="h" style="color:${c.color}">${c.name}</span>`).join('');
  for (const [lbl, k] of [['가격', 'p'], ['품질', 'q'], ['브랜드', 'b'], ['점유율', 'sh']]) vh += `<span class="h">${lbl}</span>` + cols.map(c => `<span class="num" style="color:${c.color}">${c[k]}</span>`).join('');
  if (vs.dataset.h !== vh) { vs.innerHTML = vh; vs.dataset.h = vh; }
  el('fairNote').textContent = n > 2 ? `· 가게 ${n}곳, 공정 몫 ${pct(1 / n)}` : '';
  const lc = el('lvChip'); lc.textContent = `경쟁 ${S.tier}단계 · 가게 ${n}곳`;
  // 대표 카드: 방금 말한 경쟁사 대표(없으면 뉴웨이브)
  const spk = (S.say && rivalById(S.say.who)) || S.main, ceo = spk.ceo;
  if (ceo.img && el('rvImg').getAttribute('src') !== ceo.img) el('rvImg').setAttribute('src', ceo.img);
  el('rvImg').style.borderColor = spk.colors.sign;
  el('rvName').textContent = `${spk.name} 대표 ${ceo.name} · ${ceo.tag}`; el('rvName').style.color = spk.colors.sign;
  el('rvQuote').textContent = S.say ? `“${S.say.text}”` : '';
  const stLines = S.rivals.map(r => r.state === 'coming' ? `${r.name}: 개업 준비 중 · ${r.openAt - S.g}일 뒤 개업` : r.state === 'closed' ? `${r.name}: 폐업` :
    r.attackLeft > 0 ? `${r.name}: '${r.label}' 공세 중 · ${r.attackLeft}일 남음` : r.retrench ? `${r.name}: 자금난, 공세 중단` : `${r.name}: 관망 중`);
  const idle = S.rivals.filter(r => r.state === 'open' && !(r.attackLeft > 0) && !r.retrench).map(r => r.name);
  const lines2 = stLines.filter(t => !t.endsWith(': 관망 중')).concat(idle.length ? [`${idle.join('·')}: 관망 중`] : []);
  const stHtml = lines2.map(t => `<div>${t}</div>`).join('') + (d.infoDelay ? '<div>*경쟁사 가격은 하루 늦게 보인다</div>' : '');
  if (el('rvState').dataset.h !== stHtml) { el('rvState').innerHTML = stHtml; el('rvState').dataset.h = stHtml; }
  const pend = el('pending'); pend.innerHTML = '';
  for (const p of S.pending) {
    const r = document.createElement('div'); r.className = 'row';
    const rv = p.who === 'me' ? null : rivalById(p.who);
    const a = document.createElement('span'); a.textContent = p.who === 'me' ? '내 ' + INV[p.kind].label : `${rv ? rv.name : '경쟁사'} ${p.kind === 'q' ? '품질 개선' : '마케팅 캠페인'}`; a.style.color = p.who === 'me' ? 'var(--me)' : rv ? rv.colors.sign : 'var(--rival)';
    const b = document.createElement('span'); b.className = 'num'; b.textContent = `${p.at - S.g}일 뒤`;
    r.append(a, b); pend.append(r);
  }
  for (const e of S.effects) { const r = document.createElement('div'); r.className = 'row'; const a = document.createElement('span'); a.textContent = e.label; a.style.color = (e.demand ?? 1) < 1 || (e.cost ?? 1) > 1 || (e.rate ?? 0) > 0 ? 'var(--bad)' : 'var(--good)'; const b = document.createElement('span'); b.className = 'num'; b.textContent = `${e.until - S.g}일 남음`; r.append(a, b); pend.append(r); }
  if (me.costMod < 1) { const r = document.createElement('div'); r.className = 'row'; r.innerHTML = `<span style="color:var(--good)">원가 절감 · 개당 원가 −${Math.round((1 - me.costMod) * 100)}%</span><span class="num">영구</span>`; pend.append(r); }
  if (me.storeMod > 1) { const r = document.createElement('div'); r.className = 'row'; r.innerHTML = `<span style="color:var(--good)">리모델링 ${me.remodels}회 · 가게 매력 +${Math.round((me.storeMod - 1) * 100)}%</span><span class="num">영구</span>`; pend.append(r); }
  if (me.storeMod < 1) { const r = document.createElement('div'); r.className = 'row'; r.innerHTML = `<span style="color:var(--bad)">매장 축소 · 가게 매력 −${Math.round((1 - me.storeMod) * 100)}%</span><span class="num">영구</span>`; pend.append(r); }
  if (me.memberUntil > S.g) { const r = document.createElement('div'); r.className = 'row'; r.innerHTML = `<span style="color:var(--good)">단골 멤버십 · 브랜드 유지</span><span class="num">${me.memberUntil - S.g}일 남음</span>`; pend.append(r); }
  if (me.supplier !== 1) { const r = document.createElement('div'); r.className = 'row'; r.innerHTML = `<span>원가 ${me.supplier > 1 ? '+8%' : '−5%'}</span><span class="num">${me.supplierUntil - S.g}일 남음</span>`; pend.append(r); }
  // spark
  const days = S.days.slice(-30), sp = el('spark');
  if (days.length > 1) {
    const pts = days.map((x, i) => `${(i / (days.length - 1) * 280).toFixed(1)},${(44 - x.share * 42).toFixed(1)}`).join(' ');
    sp.innerHTML = `<line x1="0" x2="280" y1="23" y2="23" stroke="var(--line)" stroke-dasharray="3 3"/><polyline points="${pts}" fill="none" stroke="var(--me)" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
  } else sp.innerHTML = `<line x1="0" x2="280" y1="23" y2="23" stroke="var(--line)" stroke-dasharray="3 3"/>`;
  // price card
  el('price').value = me.price;
  el('priceBig').textContent = fmtWon(me.price);
  const c = unitCost(me.Q - me.freeQ) * me.supplier * me.costMod * (me.locked ? effMul('cost', e => e.key !== 'rawUp' && e.key !== 'fxUp') : effMul('cost')) * myCostMul() * effMul('unitMul');
  const sellP = myPrice();
  el('priceSub').textContent = (sellP !== me.price ? `행사가 ${fmtWon(sellP)} · ` : '') + `원가 ${fmtWon(c)} · 마진 ${pct((sellP - c) / sellP)}`;
  for (const [k, it] of Object.entries(INV)) {
    const ip = S.pending.find(p => p.who === 'me' && p.kind === k), bl = it.block && it.block(me);
    el('inv-' + k + '-note').textContent = ip ? `진행 중 · ${ip.at - S.g}일 뒤 효과` : bl ? bl : `${it.effect} · ${invDelay(k)}일 뒤` + (it.extra && !it.half ? ` · ${it.extra}` : '');
    el(INV_BTN[k]).disabled = !!ip || !!bl;
    const ic = invCost(k); el('inv-' + k + '-label').textContent = `${it.label} · ${fmtM(ic)}` + (ic < it.cost ? ' (불황 할인)' : '');
  }
  el('loanNote').textContent = `신용 ${CREDIT[me.credit].g} · 대출 ${fmtM(me.debt)}/${fmtM(creditLimit())} · 월 ${((0.01 + d.rateAdd / 12) * 100).toFixed(2)}%`;
  el('repayNote').textContent = me.emerg > 0 ? `긴급 운전자금 ${fmtM(me.emerg)}부터 갚는다` : `남은 대출 ${fmtM(me.debt)}`;
  renderChoices();
  el('lockveil').hidden = !(locked() && !S.ended && !pauses.has('start'));
  // advisor
  el('advName').textContent = `${ADVISORS[S.cfg.adv].name} · ${ADVISORS[S.cfg.adv].role}`;
  el('advInfo').textContent = advisorInfo();
  renderContract(el('contractBox'), true);
  const veil = el('veil');
  veil.hidden = !(pauses.has('user') || pauses.has('hidden')) || S.ended;
  el('veilNote').textContent = d.pauseDecide ? 'Space 또는 정지 버튼으로 재개 · 정지 중에도 결정할 수 있다' : 'Space 또는 정지 버튼으로 재개 · 이 난도에서는 정지 중 열람만 가능';
  el('btnPause').textContent = pauses.has('user') ? '재개' : '정지';
  el('btnPause').disabled = !!S.players; el('mhPause').disabled = !!S.players;   // 공유 시장은 정지가 없다
}

function advisorInfo() {
  const band = r => r.cash > 40000000 ? '넉넉' : r.cash > 15000000 ? '보통' : r.cash > 0 ? '빠듯' : '적자 누적';
  return openRivals().map(r => { const rp = priceOf(r), c = unitCost(r.Q) * r.costMod; return `${r.name} 원가 ${fmtWon(c)} · 이익률 ${pct((rp - c) / rp)} · 자금 ${band(r)}`; }).join(' / ') + '.';
}
function contractState() {
  const c = S.cfg.contract, me = S.me, C = CONTRACTS[c];
  const st = { name: C.name, goal: C.goal, fail: C.fail, status: 'ok', statusText: '유지 중', detail: '', meter: null, bars: null };
  if (c === 'nodebt') {
    if (me.everBorrowed) Object.assign(st, { status: 'fail', statusText: '실패', detail: `${dateLabel(S.borrowedAt ?? S.g)}에 차입이 생겼다.` });
    else {
      const pm = projectedMonth(), risk = !S.ended && me.cash + (pm.opEst - pm.gross) < 0;
      Object.assign(st, { status: risk ? 'risk' : 'ok', statusText: risk ? '위험' : '유지 중',
        detail: risk ? '이대로면 월말 현금이 모자라 긴급 차입이 생긴다.' : `차입 0회 · ${S.months.length}/12개월 통과`, meter: { v: S.months.length / MONTHS } });
    }
  } else if (c === 'premium') {
    const n = S.months.length * DPM * TICKS + S.mon.ticks;
    const a = n ? (S.months.reduce((x, r) => x + r.price * DPM * TICKS, 0) + S.mon.priceSum) / n : S.me.price;
    const b = n ? (S.months.reduce((x, r) => x + r.rp * DPM * TICKS, 0) + S.mon.rpSum) / n : rivalPrice();
    const diff = Math.round(a - b);
    Object.assign(st, { status: diff > 0 ? 'ok' : 'risk', statusText: diff > 0 ? '유지 중' : '미달',
      detail: diff > 0 ? `내 평균가가 ${diff.toLocaleString('ko-KR')}원 높다.` : `내 평균가가 ${Math.abs(diff).toLocaleString('ko-KR')}원 ${diff === 0 ? '같다' : '낮다'}. 연말까지 올려야 한다.`, bars: { a, b } });
  } else if (c === 'expand') {
    const dd = S.days.filter(x => x.phase >= 3);
    if (!dd.length) Object.assign(st, { status: 'wait', statusText: '대기', detail: '아직 위축·불황이 오지 않았다. 오면 그날부터 점유율을 잰다.', meter: { v: 0, mark: 0.5 } });
    else { const v = avg(dd.map(x => x.rel)); Object.assign(st, { status: v >= 0.5 ? 'ok' : 'risk', statusText: v >= 0.5 ? '달성 중' : '미달', detail: `위축·불황 ${dd.length}일 평균 점유율 ${pct(avg(dd.map(x => x.share)))} (공정 몫 기준 ${pct(v)}) / 목표 50%`, meter: { v, mark: 0.5 } }); }
  }
  if (S.ended && c !== 'none') { const ok = evaluate().contractOk; st.status = ok ? 'ok' : 'fail'; st.statusText = ok ? '성공' : '실패'; }
  return st;
}
// 지금 적용 중인 계약 효과 한 줄
function contractNow() {
  const c = S.cfg.contract, me = S.me;
  if (c === 'nodebt') return contractAlive() ? `적용 중: 예금 이자 월 0.3% (지금 현금이면 월 +${fmtM(Math.max(0, me.cash) * 0.003)})` : '계약이 깨져 예금 이자가 끊겼다.';
  if (c === 'premium') { const rp = rivalPrice(); return me.price < rp ? `주의: 오늘 경쟁사 평균가 ${fmtWon(rp)}보다 싸게 팔고 있다 → 하루 브랜드 −0.4` : `적용 중: 품질형·유행형 +8% · 알뜰형 −10% · 오늘 경쟁사 평균가 ${fmtWon(rp)} 이상이라 이미지 유지`; }
  if (c === 'expand') return inRecession() ? '지금 위축·불황: 투자 20% 할인 · 알뜰형·단골 +10%' : S.phase <= 1 ? '지금 호황·성장: 고정비 +10% (990만)' : '지금 평시: 추가 효과 없음 · 대출 한도 +1,000만';
  return '';
}
function renderContract(box, compact) {
  box.innerHTML = '';
  if (S.cfg.contract === 'none') { box.innerHTML = '<div class="note">계약 없이 시작했다. 생존과 최종 등급만 본다.</div>'; return; }
  const st = contractState();
  const wrap = document.createElement('div'); wrap.className = 'ct';
  const head = document.createElement('div'); head.className = 'ct-head';
  const nm = document.createElement('b'); nm.textContent = st.name;
  const pill = document.createElement('span'); pill.className = 'pill ' + ({ ok: 'good', risk: 'warn', fail: 'bad', wait: '' })[st.status]; pill.textContent = st.statusText;
  head.append(nm, pill); wrap.append(head);
  const goal = document.createElement('div'); goal.className = 'ct-goal'; goal.textContent = '목표: ' + st.goal; wrap.append(goal);
  if (st.meter) {
    const m = document.createElement('div'); m.className = 'ct-meter';
    const i = document.createElement('i'); i.style.width = (clamp(st.meter.v, 0, 1) * 100) + '%'; i.style.background = st.status === 'risk' ? 'var(--warn)' : st.status === 'fail' ? 'var(--bad)' : 'var(--good)';
    m.append(i);
    if (st.meter.mark != null) { const u = document.createElement('u'); u.style.left = `calc(${st.meter.mark * 100}% - 1px)`; m.append(u); }
    wrap.append(m);
  }
  if (st.bars) {
    const g = document.createElement('div'); g.className = 'ct-bars';
    const mx = Math.max(st.bars.a, st.bars.b) * 1.05;
    [['내 가게', st.bars.a, 'var(--me)'], ['경쟁사', st.bars.b, 'var(--rival)']].forEach(([l, v, c]) => {
      const a = document.createElement('span'); a.textContent = l; a.style.color = c;
      const bar = document.createElement('div'); bar.style.background = 'var(--panel)'; const fill = document.createElement('div'); fill.style.width = (v / mx * 100) + '%'; fill.style.background = c; bar.append(fill);
      const n = document.createElement('span'); n.className = 'num'; n.textContent = Math.round(v).toLocaleString('ko-KR') + '원';
      g.append(a, bar, n);
    });
    wrap.append(g);
  }
  const det = document.createElement('div'); det.className = 'ct-detail'; det.textContent = st.detail; wrap.append(det);
  const now = contractNow(); if (now && !S.ended) { const nw = document.createElement('div'); nw.className = 'ct-now'; nw.textContent = now; wrap.append(nw); }
  const foot = document.createElement('div'); foot.className = 'note'; foot.textContent = compact ? '성공하면 최종 등급 한 단계 상승' : `실패 조건: ${st.fail} 성공하면 최종 등급이 한 단계 오른다.`; wrap.append(foot);
  box.append(wrap);
}

/* ---------- 조작 ---------- */
function act(fn) { if (!S || S.ended) return; if (S.client && !MPS.hostKey) return toast('방장과 연결되는 중이다.'); if (locked()) return toast('이 난도에서는 정지 중에 결정할 수 없다.'); const err = fn(); if (err) toast(err); updateHUD(); }
el('price').addEventListener('input', e => act(() => setPrice(+e.target.value, false)));
el('price').addEventListener('change', e => act(() => setPrice(+e.target.value, true)));
document.querySelectorAll('[data-dp]').forEach(b => b.addEventListener('click', () => act(() => setPrice(S.me.price + +b.dataset.dp, true))));
// 투자 버튼 (품질·마케팅 + 추가 투자 4종)
const INV_BTN = {};
for (const [k, it] of Object.entries(INV)) {
  const id = k === 'q' ? 'btnQ' : k === 'mkt' ? 'btnM' : 'btnInv-' + k; INV_BTN[k] = id;
  const b = document.createElement('button'); b.className = 'btn'; b.type = 'button'; b.id = id;
  const t = document.createElement('span'); t.id = 'inv-' + k + '-label'; t.textContent = `${it.label} · ${fmtM(it.cost)}`;
  const n = document.createElement('small'); n.id = 'inv-' + k + '-note'; n.textContent = it.effect;
  b.append(t, n); b.addEventListener('click', () => act(() => invest(k)));
  el('invGrid').append(b);
}
let loanArmed = 0, loanTimer = null;
el('btnLoan').addEventListener('click', () => {
  if (S && S.cfg.contract === 'nodebt' && !S.me.everBorrowed && !S.ended && Date.now() > loanArmed) {
    loanArmed = Date.now() + 3000;
    el('loanLabel').textContent = '한 번 더 누르면 대출 · 무차입 계약 실패';
    clearTimeout(loanTimer); loanTimer = setTimeout(() => { el('loanLabel').textContent = '대출 1,000만'; }, 3000);
    return;
  }
  loanArmed = 0; el('loanLabel').textContent = '대출 1,000만';
  act(borrow);
});
el('btnRepay').addEventListener('click', () => act(repay));
initChoices({ el, act, toast, updateHUD });
function togglePause() { if (!S || S.ended) return; if (S.players) return toast('같은 거리에서는 시간이 모두에게 같이 흐른다. 정지할 수 없다.'); if (pauses.has('user') || pauses.has('hidden')) { pauses.delete('user'); pauses.delete('hidden'); } else pauses.add('user'); updateHUD(); }
el('btnPause').addEventListener('click', togglePause);
el('mhPause').addEventListener('click', togglePause);
// 멀티플레이 방 배속: 방장이 정했으면 모두 그 배속 (그 난도에 없는 배속이면 그 아래에서 가장 빠른 것)
function mpFixedSpeed() {
  if (S && S.client) return MPS.x.speed || 1;   // 공유 시장 사장님: 방장 배속
  if (!S || !S.cfg.mp || !S.cfg.mp.speed || (S.ended && !S.players)) return 0;
  const ok = D().speeds.filter(v => v <= S.cfg.mp.speed);
  return ok.length ? Math.max(...ok) : 1;
}
function syncSpeed() {
  const fixed = mpFixedSpeed();
  const allowed = fixed ? [fixed] : S ? D().speeds : [1, 2, 4];
  if (fixed) speed = fixed;
  if (!allowed.includes(speed)) speed = 1;
  if (S && !S.ended) S.uiSpeed = speed;
  if (S && S.players && !S.client) MPS.dirty = true;
  document.querySelectorAll('[data-speed]').forEach(b => { const v = +b.dataset.speed; b.disabled = !allowed.includes(v); b.setAttribute('aria-pressed', String(v === speed)); });
}
document.querySelectorAll('[data-speed]').forEach(b => b.addEventListener('click', () => { speed = +b.dataset.speed; syncSpeed(); }));
document.addEventListener('visibilitychange', () => { if (document.hidden && S && !S.ended && !S.players && !pauses.has('start')) { pauses.add('hidden'); updateHUD(); } });
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' && e.target.type !== 'range') return;
  if (!el('startScreen').hidden || !el('guide').hidden || frontOpen()) return;
  if (!el('settleModal').hidden) {
    if (!el('ledger').hidden) { if (e.key === 'l' || e.key === 'L' || e.key === 'Escape') closeLedger(); return; }
    if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); continueSettle(); }
    else if (e.key === 'l' || e.key === 'L') { renderLedger(); el('autoPauseWrap').hidden = true; el('ledger').hidden = false; }
    return;
  }
  if (e.code === 'Space') { e.preventDefault(); togglePause(); }
  else if (e.key === '1' || e.key === '2' || e.key === '3') { const v = [1, 2, 4][+e.key - 1]; if (S && D().speeds.includes(v)) { speed = v; syncSpeed(); } }
  else if (e.key === 'l' || e.key === 'L') { el('ledger').hidden ? openLedger() : closeLedger(); }
  else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && e.target.type !== 'range') { e.preventDefault(); act(() => setPrice(S.me.price + (e.key === 'ArrowLeft' ? -100 : 100), true)); }
});

/* ---------- 장부 ---------- */
function openLedger() {
  if (!S) return;
  const autoOK = D().pauseDecide;
  el('autoPauseWrap').hidden = !autoOK;
  if (autoOK && el('autoPause').checked && !S.ended) pauses.add('ledger');
  renderLedger(); el('ledger').hidden = false;
}
function closeLedger() { el('ledger').hidden = true; pauses.delete('ledger'); }
el('btnLedger').addEventListener('click', openLedger);
el('stOk').addEventListener('click', () => continueSettle());
el('stLedger').addEventListener('click', () => { renderLedger(); el('autoPauseWrap').hidden = true; el('ledger').hidden = false; });
el('ledgerClose').addEventListener('click', closeLedger);
function renderLedger() {
  const t = el('ledgerTable');
  const head = ['월', '경기', '매출', '변동비', '고정비', '투자·지출', '이자', '영업이익', '이익률', '월말 현금', '순자산', '점유율', '가게', '내 평균가', '경쟁사 평균가', '파산선까지'];
  const rows = S.months.map(r => [`${r.m}월`, PHASES[r.phase].name, fmtM(r.rev), fmtM(r.var), fmtM(r.fixed), fmtM(r.invest), fmtM(r.interest), fmtS(r.op), r.rev ? pct(r.op / r.rev) : '-', fmtM(r.cash), fmtM(r.capital), pct(r.share), `${Math.round(r.n)}곳`, fmtWon(r.price), fmtWon(r.rp), fmtM(r.margin)]);
  if (!S.ended && S.mon.ticks) {
    const m = S.mon; rows.push([`${S.months.length + 1}월 (진행)`, PHASES[S.phase].name, fmtM(m.rev), fmtM(m.var), '월말', fmtM(m.invest), '월말', '-', '-', fmtM(S.me.cash), fmtM(S.me.cash - S.me.debt - S.me.emerg), pct(m.shareSum / m.ticks), `${openCount()}곳`, fmtWon(m.priceSum / m.ticks), fmtWon(m.rpSum / m.ticks), fmtM(S.me.cash - S.me.debt - S.me.emerg - bankruptLine())]);
  }
  let html = '<thead><tr>' + head.map(h => `<th>${h}</th>`).join('') + '</tr></thead><tbody>';
  for (const r of rows) html += '<tr>' + r.map((c, i) => `<td class="${(i === 7 || i === 10) && String(c).startsWith('−') ? 'neg' : i === 7 && String(c).startsWith('+') ? 'pos' : ''}">${c}</td>`).join('') + '</tr>';
  if (!rows.length) html += `<tr><td colspan="${head.length}" style="text-align:left;font-family:var(--body)">첫 달 정산 전이다. 월말이 지나면 한 줄씩 쌓인다.</td></tr>`;
  t.innerHTML = html + '</tbody>';
  const log = el('ledgerLog'); log.innerHTML = '';
  for (const it of [...S.log].reverse()) { const d = document.createElement('div'); d.className = 'k-' + it.kind; const a = document.createElement('span'); a.textContent = dateLabel(it.g); const b = document.createElement('span'); b.textContent = it.text; d.append(a, b); log.append(d); }
}

/* ---------- 누를 수 없는 버튼의 이유 말풍선 ----------
   비활성 버튼은 마우스 이벤트를 받지 않는 브라우저가 있어, 마우스가 움직일 때 :hover 상태로 찾는다.
   말풍선은 body에 붙여서 카드 경계·겹침에 가리지 않게 한다. */
(() => {
  const tip = document.createElement('div'); tip.id = 'whyTip'; tip.hidden = true; tip.setAttribute('role', 'tooltip'); document.body.append(tip);
  let raf = 0;
  document.addEventListener('mousemove', () => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const t = [...document.querySelectorAll('[data-why]:hover')].pop();
      if (!t || !t.dataset.why) { tip.hidden = true; return; }
      tip.textContent = t.dataset.why; tip.hidden = false;
      const r = t.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
      const x = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8);
      const y = r.top - h - 6 >= 8 ? r.top - h - 6 : r.bottom + 6;
      tip.style.left = x + 'px'; tip.style.top = y + 'px';
    });
  }, { passive: true });
  for (const ev of ['scroll', 'mousedown', 'keydown']) addEventListener(ev, () => { tip.hidden = true; }, { passive: true, capture: true });
})();

/* ---------- AI 조언 (서버 /api/advisor) ----------
   AI가 들어가는 자리: month(월말 결산) · final(결과 화면) · live(진행 중 조언자 카드). 결정 이벤트 창에는 조언 버튼을 두지 않는다 (확률표를 직접 보여 준다).
   키·모델·공급자는 서버 환경변수로만 정한다 (README 'AI 조언 설정'). 키가 없으면 각 자리에 기본 브리핑이 나온다. */
const AI = { ready: null, model: null, reason: null };
async function checkAi() {
  try {
    const res = await fetch('/api/advisor', { method: 'GET' });
    const b = await res.json();
    Object.assign(AI, { ready: !!b.ready, model: b.model || null, reason: b.reason || null });
  } catch (e) { Object.assign(AI, { ready: false, reason: 'NO_SERVER' }); }
  el('aiStatus').textContent = AI.ready ? `AI 조언 연결됨 (${AI.model}) · 10분에 12번까지` : 'AI 조언 아직 연결 안 됨 · 버튼을 누르면 기본 브리핑이 나온다';
}
// 게임을 시작할 때는 AI에 연결하지 않는다. 조언 버튼을 처음 누를 때 한 번만 확인한다.
async function askAdvisor(kind, data) {
  if (AI.ready === null) await checkAi();
  if (AI.ready === false) throw new Error(AI.reason || 'NO_KEY');   // 연결 안 된 걸 이미 알면 서버를 부르지 않는다
  const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 25000);
  try {
    const res = await fetch('/api/advisor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, advisor: S.cfg.adv, data }), signal: ctrl.signal });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.text) throw new Error(body.error || `HTTP ${res.status}`);
    return body.text;
  } finally { clearTimeout(timer); }
}
const aiFail = msg => msg.includes('NO_KEY') || msg.includes('NO_SERVER') || msg.includes('HTTP 404') ? 'AI 조언이 아직 연결되지 않았다. '
  : msg.includes('DISABLED') ? 'AI 조언을 잠시 꺼 두었다. '
  : msg.includes('RATE_LIMIT') ? 'AI 조언은 10분에 12번까지다. 잠시 뒤 다시 눌러 보자. '
  : 'AI 조언을 불러오지 못했다. ';
function stateNow() {
  const me = S.me, capital = me.cash - me.debt - me.emerg;
  return { difficulty: DIFF[S.cfg.diff].name, date: dateLabel(S.g), phase: PHASES[S.phase].name, cash_man: man(me.cash), netWorth_man: man(capital), debt_man: man(me.debt + me.emerg),
    marginToBankruptcy_man: man(capital - bankruptLine()), creditGrade: CREDIT[me.credit].g, myPrice: me.price, myQuality: +me.Q.toFixed(1), myBrand: Math.round(me.B), shareToday: Math.round((S.lastShare ?? 0.5) * 100), storesOnStreet: openCount(), choices: choicesState() };
}
function livePayload() {
  const pm = projectedMonth(), m = S.mon;
  return { ...stateNow(),
    monthSoFar: { revenue_man: man(pm.rev), grossProfit_man: man(pm.gross), expectedOperatingProfit_man: man(pm.opEst), visitors: Math.round(m.visitors), purchaseRate: m.visitors ? Math.round(m.buyers / m.visitors * 100) : 0, daysLeft: DPM - (S.g % DPM) },
    rivals: openRivals().map(r => ({ name: r.name, price: shownPrice(r), quality: +r.Q.toFixed(1), brand: Math.round(r.B), share: Math.round((r.lastShare ?? 0) * 100), attacking: r.attackLeft > 0 })),
    myPendingInvestments: S.pending.filter(p => p.who === 'me').map(p => `${INV[p.kind].label} ${p.at - S.g}일 뒤`),
    effects: S.effects.map(e => e.label), recent: S.log.slice(-6).map(x => x.text) };
}
function monthPayload(row) {
  const from = (row.m - 1) * DPM, to = row.m * DPM;
  return {
    difficulty: DIFF[S.cfg.diff].name, contract: CONTRACTS[S.cfg.contract].name, rival: `뉴웨이브 상사(대표 ${CEO().name})`,
    storesOnStreet: Math.round(row.n), competitionStage: row.tier, fairShare: Math.round(100 / row.n),
    customers: { streetVisitors: Math.round(row.visitors), purchaseRate: row.visitors ? Math.round(row.buyers / row.visitors * 100) : 0, unitsPerBuyer: row.buyers ? +(row.units / row.buyers).toFixed(2) : 0,
      myVisitors: Math.round(row.meVisit), myBuyers: Math.round(row.meBuy),
      bySegment: SEGS.map(sg => ({ type: sg.name, streetMix: Math.round(row.segMix[sg.key] * 100), myShare: Math.round(row.segShare[sg.key] * 100) })) },
    rivals: (row.rivals || []).map(r => ({ name: r.name, ceo: r.ceo, price: r.price, quality: +r.Q.toFixed(1), brand: Math.round(r.B), share: Math.round(r.share * 100) })),
    month: row.m, phase: PHASES[row.phase].name, nextPhase: PHASES[row.next].name,
    revenue_man: man(row.rev), variableCost_man: man(row.var), fixedCost_man: man(row.fixed), interest_man: man(row.interest), invest_man: man(row.invest),
    operatingProfit_man: man(row.op), cash_man: man(row.cash), netWorth_man: man(row.capital), debt_man: man(row.debt),
    share: Math.round(row.share * 100), prevShare: S.months[row.m - 2] ? Math.round(S.months[row.m - 2].share * 100) : null,
    myAvgPrice: Math.round(row.price), rivalAvgPrice: Math.round(row.rp), myQuality: +row.Q.toFixed(1), rivalQuality: +row.rvQ.toFixed(1), myBrand: Math.round(row.B), rivalBrand: Math.round(row.rvB),
    bankruptcyLine_man: man(bankruptLine()), marginToBankruptcy_man: man(row.margin), emergencyLoan: row.emerg, creditGrade: CREDIT[S.me.credit].g,
    events: S.log.filter(x => x.g >= from && x.g <= to).map(x => x.text).slice(-12), choices: choicesState(),
  };
}
function finalPayload(r) {
  return {
    difficulty: DIFF[S.cfg.diff].name, contract: CONTRACTS[S.cfg.contract].name, contractOk: r.contractOk, rival: `뉴웨이브 상사(대표 ${CEO().name})`,
    result: S.ended === 'clear' ? '12개월 생존' : `파산(월말 순자산이 ${man(bankruptLine())}만 아래)`, grade: r.grade,
    startCash_man: man(S.startCash), finalNetWorth_man: man(r.capital), companyValue_man: man(r.value), vsUntouchedStore_man: man(r.edge), avgShare: Math.round(r.shareAvg * 100),
    months: S.months.map(x => ({ m: x.m, phase: PHASES[x.phase].name, op_man: man(x.op), netWorth_man: man(x.capital), share: Math.round(x.share * 100), price: Math.round(x.price), rivalPrice: Math.round(x.rp), marginToBankruptcy_man: man(x.margin) })),
    competitionStage: S.tier, entrants: S.entries.map(e => `${dateLabel(e.g)} ${e.name} 개업`), closed: S.gone.filter(r => r.closedAt != null).map(r => `${dateLabel(r.closedAt)} ${r.name} 폐업`),
    attacks: S.attacks.length, decisions: S.decisions.slice(-20).map(x => `${dateLabel(x.g)} ${x.text}`), choicesReview: choicesReview(), investorCut_man: man(r.investorCut || 0),
  };
}
function wireAi(btnId, boxId, getPayload, kind, fallback) {
  el(btnId).addEventListener('click', async () => {
    if (!S) return;
    const btn = el(btnId), box = el(boxId);
    btn.disabled = true; btn.textContent = '조언자가 생각하는 중…';
    box.hidden = false; box.className = 'ai-text'; box.textContent = '';
    try {
      box.textContent = `${ADVISORS[S.cfg.adv].name}: ${await askAdvisor(kind, getPayload())}`;
      if (kind === 'live') { btn.textContent = '✨ 다시 물어보기 (잠시 뒤)'; setTimeout(() => { btn.disabled = false; btn.textContent = '✨ 다시 물어보기'; }, 20000); }
      else btn.hidden = true;
    } catch (e) {
      box.className = 'ai-text err';
      box.textContent = aiFail(String(e.message)) + '대신 기본 브리핑: ' + fallback();
      btn.disabled = false; btn.textContent = '✨ 다시 시도'; if (AI.ready === false) btn.hidden = true;   // 연결 전이면 다시 눌러도 같다
    }
  });
}
wireAi('rpAiBtn', 'rpAi', () => finalPayload(evaluate()), 'final', () => el('rpBrief').textContent);
wireAi('liveAiBtn', 'liveAi', livePayload, 'live', () => { const pm = projectedMonth(); return `이번 달 예상 영업이익 ${fmtS(pm.opEst)}, 오늘 점유율 ${pct(S.lastShare ?? 0.5)}. 경쟁사 가격과 내 원가를 나란히 보자.`; });
function resetAi(btnId, boxId, label) { const b = el(btnId); b.hidden = false; b.disabled = false; b.textContent = label; el(boxId).hidden = true; el(boxId).textContent = ''; }
// 선택지 결과 미리보기: 확률 막대 + 결과별 확률 (확률표는 engine.js PEVENTS의 odds·sure)
function oddsView(o) {
  const w = document.createElement('div'); w.className = 'odds';
  const rows = o.odds || [[1, o.sure || '결과 정해짐', 0]];
  if (o.odds) {
    const bar = document.createElement('div'); bar.className = 'obar';
    for (const [p, , tone] of rows) { const seg = document.createElement('i'); seg.className = 't' + tone; seg.style.flex = String(p); bar.append(seg); }
    w.append(bar);
  }
  for (const [p, txt, tone] of rows) {
    const r = document.createElement('div'); r.className = 'orow t' + tone;
    const pc = document.createElement('b'); pc.textContent = o.odds ? Math.round(p * 100) + '%' : '확실';
    r.append(pc, ' ' + txt); w.append(r);
  }
  return w;
}

/* ---------- 결과 리포트 ---------- */
function showReport() {
  const r = evaluate(), me = S.me, months = S.months;
  el('rpMpLeave').hidden = !(S.cfg.mp && MP.sess); renderReportRank();
  const endM = months.length;
  const titles = { clear: '12개월 생존', bankrupt: `파산 · 순자산이 파산선 ${fmtM(bankruptLine())} 아래 (${endM}월 말)` };
  el('rpGrade').textContent = r.grade;
  el('rpGrade').style.color = r.clear ? 'var(--me)' : 'var(--bad)';
  el('rpTitle').textContent = titles[S.ended];
  el('rpSub').textContent = `${DIFF[S.cfg.diff].name} · ${S.cfg.randomMarket ? `랜덤 시장(${S.cfg.seed}번 — 번호로 고르기에 입력하면 다시 할 수 있다)` : `시장 ${S.cfg.seed}번`} · 시작 ${fmtM(S.startCash)} → 최종 순자산 ${fmtM(r.capital)}` + (S.cfg.contract !== 'none' ? ` · 계약 '${CONTRACTS[S.cfg.contract].name}' ${r.contractOk ? '성공' : '실패'}` : '');
  renderEdge(r);
  drawChart();
  // facts
  const facts = [];
  const mg = months.map(x => x.rev ? x.op / x.rev : 0);
  let worst = null; for (let i = 1; i < months.length; i++) { const dd = mg[i] - mg[i - 1]; if (!worst || dd < worst.dd) worst = { i, dd }; }
  if (worst && worst.dd < 0) facts.push(`영업이익률이 가장 크게 떨어진 달: ${months[worst.i].m}월 (${pct(mg[worst.i - 1])} → ${pct(mg[worst.i])}).`);
  if (months.length) { const mn = months.reduce((a, b) => b.cash < a.cash ? b : a); facts.push(`월말 현금이 가장 적었던 달: ${mn.m}월 (${fmtM(mn.cash)}).`); }
  const attD = S.days.filter(x => x.att), calm = S.days.filter(x => !x.att);
  if (attD.length) facts.push(`경쟁사 공세 ${S.attacks.length}회, 공세 기간 평균 점유율 ${pct(avg(attD.map(x => x.share)))} · 그 외 기간 ${pct(avg(calm.map(x => x.share)))}.`);
  const em = months.filter(x => x.emerg).map(x => x.m + '월');
  if (em.length) facts.push(`긴급 운전자금이 생긴 달: ${em.join(', ')}.`);
  if (months.length && months[0].segShare) {
    const ys = SEGS.map(sg => ({ sg, v: avg(months.map(r => r.segShare[sg.key])) })).sort((x, y) => y.v - x.v);
    facts.push(`손님 유형별 평균 점유율: ${ys.map(x => `${x.sg.name} ${pct(x.v)}`).join(' · ')} — 가장 강했던 층은 ${ys[0].sg.name}, 가장 약했던 층은 ${ys[ys.length - 1].sg.name}.`);
    const conv = months.filter(r => r.visitors).map(r => ({ m: r.m, c: r.buyers / r.visitors }));
    if (conv.length > 1) { const lo = conv.reduce((a, b) => b.c < a.c ? b : a), hi = conv.reduce((a, b) => b.c > a.c ? b : a); facts.push(`거리 구매율이 가장 낮았던 달: ${lo.m}월 ${pct(lo.c)} · 가장 높았던 달: ${hi.m}월 ${pct(hi.c)}.`); }
  }
  if (S.entries.length) facts.push(`새로 들어온 경쟁사: ${S.entries.map(e => `${e.name}(${dateOf(e.g).m}월)`).join(', ')} · 최종 경쟁 ${S.tier}단계.`);
  const closedR = S.gone.concat(S.rivals).filter(r => r.closedAt != null);
  if (closedR.length) facts.push(`문을 닫은 경쟁사: ${closedR.map(r => `${r.name}(${dateOf(r.closedAt).m}월)`).join(', ')}.`);
  const kinds = { price: 0, q: 0, mkt: 0, loan: 0, edu: 0, cost: 0, remodel: 0, member: 0 }; S.decisions.forEach(x => { if (x.kind in kinds) kinds[x.kind]++; });
  const extraInv = kinds.edu + kinds.cost + kinds.remodel + kinds.member;
  facts.push(`결정 기록: 가격 변경 ${kinds.price}회 · 품질 투자 ${kinds.q}회 · 마케팅 ${kinds.mkt}회` + (extraInv ? ` · 기타 투자 ${extraInv}회(교육 ${kinds.edu} · 설비 ${kinds.cost} · 리모델링 ${kinds.remodel} · 멤버십 ${kinds.member})` : '') + ` · 대출 ${kinds.loan}회.`);
  const firstInv = S.decisions.find(x => x.kind in INV);
  if (firstInv) facts.push(`첫 투자 시점: ${dateLabel(firstInv.g)} (${firstInv.text}).`);
  const ul = el('rpFacts'); ul.innerHTML = ''; facts.forEach(f => { const li = document.createElement('li'); li.textContent = f; ul.append(li); });
  el('rpBrief').textContent = briefing(r, attD, calm, mg);
  renderReview();
  const spk = (S.say && rivalById(S.say.who)) || S.main;
  el('rpRivalImg').src = spk.ceo.img; el('rpRivalName').textContent = `${spk.name} 대표 ${spk.ceo.name}`; el('rpRivalName').style.color = spk.colors.sign;
  el('rpRivalQuote').textContent = S.say ? `“${S.say.text}”` : '';
  // compare
  const prev = store('capi.lastRun');
  const cur = { grade: r.grade, months: endM, capital: r.capital, share: r.shareAvg, diff: DIFF[S.cfg.diff].name, seed: S.cfg.seed, edge: r.edge };
  const cw = el('rpCompareWrap'), cmp = el('rpCompare');
  if (prev) {
    cw.hidden = false;
    cmp.innerHTML = '';
    const rowsC = [['', '지난 판', '이번 판'], ['조건', `${prev.diff} · 시장 ${prev.seed}`, `${cur.diff} · 시장 ${cur.seed}`], ['결과', `${prev.grade} · ${prev.months}개월`, `${cur.grade} · ${cur.months}개월`], ['최종 순자산', fmtM(prev.capital), fmtM(cur.capital)], ['기준 가게보다 (등급 근거)', prev.edge == null ? '-' : fmtS(prev.edge), fmtS(cur.edge)], ['평균 점유율', pct(prev.share), pct(cur.share)]];
    rowsC.forEach((rw, i) => rw.forEach(c => { const s = document.createElement('span'); s.textContent = c; if (i === 0 || rw[0] === c) s.className = 'h'; cmp.append(s); }));
  } else cw.hidden = true;
  store('capi.lastRun', cur);
  resetAi('rpAiBtn', 'rpAi', '✨ 조언자에게 AI 총평 듣기');
  el('report').hidden = false;
}

// 등급 근거: 같은 시장에서 아무것도 안 한 가게(기준 가게)와 나란히 놓는다
function renderEdge(r) {
  const box = el('rpEdge'), baseValue = S.startCash + r.baseGain, [gS, gA, gB, gC] = BAL.grade.map(x => x * D().cash);
  const cls = v => v >= 0 ? 'pos' : 'neg';
  box.innerHTML = '';
  const head = document.createElement('div'); head.className = 'edge-head';
  head.innerHTML = `<span>기준 가게보다</span><b class="num ${cls(r.edge)}">${fmtS(r.edge)}</b>`;
  const grid = document.createElement('div'); grid.className = 'kv';
  kv(grid, [
    [S.players ? '기준 · 같은 거리에서 모두가 12,000원 그대로 아무것도 안 했을 때 내 가게' : '기준 가게 · 같은 시장에서 12,000원 그대로, 아무것도 안 함', `기업가치 ${fmtM(baseValue)}`],
    ['내 가게', `기업가치 ${fmtM(r.value)}`, cls(r.value - baseValue)],
    ['기업가치 = 순자산 + 오른 브랜드 + 투자의 남은 가치 + 점유율 우위', `내 순자산 ${fmtM(r.capital)}`],
    ...(r.investorCut ? [['투자자 몫 (지분 ' + Math.round(S.me.equity * 100) + '%) · 내 이익에서 뺀다', '−' + fmtM(r.investorCut), 'neg']] : []),
  ]);
  const note = document.createElement('div'); note.className = 'note';
  note.textContent = `등급은 번 돈이 아니라 같은 시장의 기준 가게보다 얼마나 잘했는지로 매긴다. 경기가 나쁜 시장이면 돈을 잃어도 기준 가게보다 덜 잃으면 높은 등급이다. `
    + `이 난도 기준: S ${fmtS(gS)} 이상 · A ${fmtS(gA)} · B ${fmtS(gB)} · C ${fmtS(gC)} · 그 아래 D` + (S.cfg.contract !== 'none' ? ' · 계약에 성공하면 한 단계 위' : '') + (r.clear ? '' : ' · 파산하면 F')
    + ` · 단, 시작 자금의 ${Math.round(BAL.gradeCapLoss * 100)}%보다 많이 잃으면 최대 C, 돈을 벌었으면 최소 C.`
    + (r.guard === 'cap' ? ' 이번 판은 크게 잃어서 C로 묶였다.' : r.guard === 'floor' ? ' 이번 판은 돈을 벌어서 C로 올렸다.' : '');
  box.append(head, grid, note);
}

function briefing(r, attD, calm, mg) {
  const months = S.months, adv = S.cfg.adv;
  const name = ADVISORS[adv].name;
  if (!months.length) return `${name}: 기록이 너무 짧다. 첫 달 정산 전에 무슨 일이 있었는지 장부의 기록을 보자.`;
  const best = months.reduce((a, b) => (b.op > a.op ? b : a)), worst = months.reduce((a, b) => (b.op < a.op ? b : a));
  return `${name}: 영업이익이 가장 좋았던 달은 ${best.m}월(${fmtS(best.op)}, 평균가 ${fmtWon(best.price)}), 가장 나빴던 달은 ${worst.m}월(${fmtS(worst.op)}, 평균가 ${fmtWon(worst.price)})이다. 두 달의 가격·경기·경쟁사 가격을 나란히 놓고 보자.`;
}

function drawChart() {
  const svg = el('rpChart'), months = S.months, n = Math.max(1, months.length);
  const L = 56, R = 664, X = i => L + (i / n) * (R - L);
  const caps = months.map(x => man(x.capital));
  // 눈금은 100·200·500·1,000·2,000·5,000만 단위로 딱 떨어지게
  const rawTop = Math.max(man(S.startCash), ...caps, 0), rawBot = Math.min(0, ...caps);
  const stepV = [100, 200, 500, 1000, 2000, 5000, 10000].find(v => (rawTop - rawBot) / v <= 5) || 20000;
  const top = Math.ceil(rawTop / stepV) * stepV || stepV, bot = Math.floor(rawBot / stepV) * stepV;
  const span = Math.max(1, top - bot);
  const Y1 = v => 30 + (1 - (v - bot) / span) * 140;
  const phaseTint = ['rgba(108,203,155,.10)', 'rgba(108,203,155,.06)', 'rgba(0,0,0,0)', 'rgba(234,165,60,.10)', 'rgba(242,103,95,.12)'];
  let h = '';
  months.forEach((x, i) => { h += `<rect x="${X(i)}" y="30" width="${X(i + 1) - X(i)}" height="140" fill="${phaseTint[x.phase]}"/>`; });
  S.attacks.forEach(a => { const s = a.start / DPM, e = Math.min(a.end / DPM, n); if (s < n) h += `<rect x="${X(s)}" y="30" width="${Math.max(2, X(e) - X(s))}" height="140" fill="rgba(164,149,255,.16)"/>`; });
  for (let v = bot; v <= top; v += stepV) { h += `<line x1="${L}" x2="${R}" y1="${Y1(v)}" y2="${Y1(v)}" stroke="var(--line)"/><text x="${L - 6}" y="${Y1(v) + 4}" text-anchor="end" font-size="11" fill="var(--muted)">${v.toLocaleString('ko-KR')}만</text>`; }
  if (bot < 0) h += `<line x1="${L}" x2="${R}" y1="${Y1(0)}" y2="${Y1(0)}" stroke="var(--bad)" stroke-dasharray="4 3"/>`;
  const pts = [[X(0), Y1(man(S.startCash))]].concat(months.map((x, i) => [X(i + 1), Y1(man(x.capital))]));
  h += `<polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="var(--me)" stroke-width="2.5"/>`;
  pts.slice(1).forEach(p => { h += `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="var(--me)"/>`; });
  h += `<text x="${L}" y="18" font-size="12" font-weight="600" fill="var(--fg)">순자산(만원) · 배경: 경기 국면 · 보라 띠: 경쟁사 공세</text>`;
  const marks = { q: '품질', mkt: '광고', edu: '교육', cost: '설비', remodel: '리모델', member: '멤버십', loan: '대출', price: '가격' };
  // 결정 표시: 글자가 겹치면 아랫줄로, 두 줄 다 차면 선만 긋는다. 가격은 바꾼 날이 많아 '가격 n회'로 묶는다
  const rowEnd = [-99, -99], priceDays = [];
  S.decisions.filter(dd => marks[dd.kind]).forEach(dd => {
    const xx = X(dd.g / DPM);
    if (dd.kind === 'price') { priceDays.push(xx); return; }
    h += `<line x1="${xx}" x2="${xx}" y1="30" y2="170" stroke="var(--fg)" stroke-opacity=".18"/>`;
    const w = marks[dd.kind].length * 10 + 4, row = rowEnd.findIndex(end => xx - w / 2 > end);
    if (row < 0) return;
    rowEnd[row] = xx + w / 2;
    h += `<text x="${xx}" y="${184 + row * 12}" text-anchor="middle" font-size="10" fill="var(--fg)">${marks[dd.kind]}</text>`;
  });
  for (const xx of priceDays) h += `<line x1="${xx}" x2="${xx}" y1="166" y2="170" stroke="var(--me)" stroke-width="1.5"/>`;
  if (priceDays.length) h += `<text x="${R}" y="196" text-anchor="end" font-size="10" fill="var(--muted)">짧은 주황 눈금: 가격 변경 ${priceDays.length}회</text>`;
  const Y2 = v => 300 - v * 90;
  h += `<text x="${L}" y="214" font-size="12" font-weight="600" fill="var(--fg)">월 평균 점유율${months.some(x => x.n > 2.05) ? ' · 보라 선: 공정 몫(1 ÷ 가게 수)' : ''}</text>`;
  h += `<line x1="${L}" x2="${R}" y1="${Y2(0.5)}" y2="${Y2(0.5)}" stroke="var(--line)" stroke-dasharray="3 3"/><text x="${L - 6}" y="${Y2(0.5) + 4}" text-anchor="end" font-size="11" fill="var(--muted)">50%</text>`;
  h += `<line x1="${L}" x2="${R}" y1="300" y2="300" stroke="var(--line)"/>`;
  months.forEach((x, i) => { const bw = (X(i + 1) - X(i)) * 0.6, bx = X(i) + (X(i + 1) - X(i) - bw) / 2; h += `<rect x="${bx}" y="${Y2(x.share)}" width="${bw}" height="${300 - Y2(x.share)}" rx="2" fill="var(--me)" fill-opacity=".75"/><text x="${bx + bw / 2}" y="${Y2(x.share) - 4}" text-anchor="middle" font-size="10" fill="var(--muted)">${Math.round(x.share * 100)}</text><text x="${bx + bw / 2}" y="314" text-anchor="middle" font-size="11" fill="var(--muted)">${x.m}월</text>` + (x.n > 2.05 ? `<line x1="${bx - 3}" x2="${bx + bw + 3}" y1="${Y2(1 / x.n)}" y2="${Y2(1 / x.n)}" stroke="var(--rival)" stroke-width="2"/>` : ''); });
  svg.innerHTML = h;
}

/* ---------- 시작 화면 ---------- */
const pick = { diff: 'basic', adv: 'analyst', contract: 'none', alloc: { q: 5, b: 5 } };
// 난도: 상대 대표 얼굴 + 이름 + 별. 자세한 조건은 올리면 보인다
const DIFF_STARS = { basic: '★☆☆', hard: '★★☆', extreme: '★★★' };
(() => {
  const box = el('optDiff'); box.innerHTML = '';
  for (const [k, v] of Object.entries(DIFF)) {
    const c = RIVAL_CEO[k] || RIVAL_CEO.basic;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'diff-tile' + (k === 'extreme' ? ' x' : ''); b.id = `diff-${k}`;
    b.setAttribute('aria-pressed', String(pick.diff === k)); b.dataset.why = `${v.name}: ${v.desc.replace(/ · /g, '\n')}`;
    const im = document.createElement('img'); im.src = c.img; im.alt = ''; im.width = 72; im.height = 72;
    const t = document.createElement('b'); t.textContent = v.name;
    const st = document.createElement('span'); st.className = 'stars'; st.textContent = DIFF_STARS[k] || '';
    b.append(im, t, st);
    b.addEventListener('click', () => { pick.diff = k; box.querySelectorAll('.diff-tile').forEach(o => o.setAttribute('aria-pressed', String(o === b))); renderRivalPreview(); });
    box.append(b);
  }
})();
function renderRivalPreview() {
  const c = RIVAL_CEO[pick.diff] || RIVAL_CEO.basic, box = el('rvPreview'); box.innerHTML = '';
  const n = document.createElement('b'); n.textContent = c.name;
  const t = document.createElement('span'); t.textContent = `“${c.lines.start[0]}”`;
  box.append(n, t);
}
renderRivalPreview();

// 시작 투자 포인트 10점
const ALLOC_TOTAL = 10;
function cells(id, n, max = ALLOC_TOTAL) {
  const box = el(id); if (box.children.length !== max) box.innerHTML = '<i></i>'.repeat(max);
  [...box.children].forEach((c, i) => c.classList.toggle('on', i < n));
}
function renderAlloc() {
  const a = pick.alloc, left = ALLOC_TOTAL - a.q - a.b;
  el('aQ').textContent = a.q; el('aB').textContent = a.b;
  el('aQNote').textContent = `5.0 → ${(5 + ALLOC_Q * a.q).toFixed(1)}`;
  el('aBNote').textContent = `30 → ${Math.round(30 + ALLOC_B * a.b)}`;
  cells('aQBar', a.q); cells('aBBar', a.b);
  el('aQm').disabled = a.q <= 0; el('aBm').disabled = a.b <= 0; el('aQp').disabled = left <= 0; el('aBp').disabled = left <= 0;
  el('aLeft').textContent = left > 0 ? `남은 ${left}` : '10';
  el('alloc').dataset.why = `1점 = 품질 +${ALLOC_Q} 또는 브랜드 +${ALLOC_B}\n품질은 시작 설계라 원가 그대로, 브랜드는 매달 조금씩 줄어든다` + (left > 0 ? '\n남긴 포인트는 사라진다' : '');
}
[['aQm', 'q', -1], ['aQp', 'q', 1], ['aBm', 'b', -1], ['aBp', 'b', 1]].forEach(([id, k, dv]) => el(id).addEventListener('click', () => {
  const a = pick.alloc, nv = a[k] + dv;
  if (nv < 0 || (dv > 0 && a.q + a.b >= ALLOC_TOTAL)) return;
  a[k] = nv; renderAlloc();
}));
renderAlloc();
// 경영 계약: 아이콘 + 짧은 이름. 목표·혜택·제약·실패 조건은 올리면 보인다
const CON_ICON = { none: 'flag', nodebt: 'bank', premium: 'star', expand: 'bolt' };
const CON_SHORT = { none: '없음', nodebt: '무차입', premium: '프리미엄', expand: '불황 확장' };
(() => {
  const box = el('optCon'); box.innerHTML = '';
  for (const [k, v] of Object.entries(CONTRACTS)) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'con-tile'; b.id = `contract-${k}`; b.setAttribute('aria-pressed', String(pick.contract === k));
    const why = [`${v.name}${v.tag ? ' · ' + v.tag : ''}`, '목표: ' + v.goal];
    for (const x of v.perks || []) why.push('＋ ' + x);
    for (const x of v.limits || []) why.push('－ ' + x);
    if (v.fail) why.push('실패: ' + v.fail, '성공하면 최종 등급 +1' + (v.concept ? ` · ${v.concept}` : ''));
    b.dataset.why = why.join('\n');
    b.innerHTML = pxIcon(CON_ICON[k] || 'flag', 20);
    const t = document.createElement('span'); t.textContent = CON_SHORT[k] || v.name; b.append(t);
    b.setAttribute('aria-label', v.name);
    b.addEventListener('click', () => { pick.contract = k; box.querySelectorAll('.con-tile').forEach(o => o.setAttribute('aria-pressed', String(o === b))); });
    box.append(b);
  }
})();
for (const id of ['seedIn', 'rmSeed']) el(id).addEventListener('input', e => { const v = e.target.value.replace(/[^0-9]/g, '').slice(0, 6); if (v !== e.target.value) { e.target.value = v; toast('시장 번호는 숫자만 넣을 수 있다.'); } });
el('seedRnd').addEventListener('click', () => { el('seedIn').value = 1000 + Math.floor(Math.random() * 9000); });

function begin(cfg) {
  newGame(cfg);
  VIS.cust = []; VIS.queue = []; VIS.pops = []; acc = 0;
  pauses.clear(); speed = 1; syncSpeed();
  ['startScreen', 'report', 'ledger', 'eventModal', 'settleModal'].forEach(id => el(id).hidden = true);
  hooks.news(); updateHUD();
  const guided = store('capi.guided');
  if (!guided) { pauses.add('guide'); el('guide').hidden = false; }
}
const randomSeed = () => 10000 + Math.floor(Math.random() * 90000);
let seedMode = store('capi.seedMode') || 'num';
function syncSeedMode() {
  el('mkNum').setAttribute('aria-pressed', String(seedMode === 'num')); el('mkRand').setAttribute('aria-pressed', String(seedMode === 'rand'));
  el('seedNumBox').hidden = seedMode !== 'num'; el('seedRandNote').hidden = seedMode !== 'rand';
}
el('mkNum').addEventListener('click', () => { seedMode = 'num'; store('capi.seedMode', seedMode); syncSeedMode(); });
el('mkRand').addEventListener('click', () => { seedMode = 'rand'; store('capi.seedMode', seedMode); syncSeedMode(); });
syncSeedMode();
el('btnStart').addEventListener('click', () => {
  const rnd = seedMode === 'rand', seed = rnd ? randomSeed() : (parseInt(el('seedIn').value, 10) || 1024);
  begin({ diff: pick.diff, adv: pick.adv, contract: pick.contract, seed, randomMarket: rnd, alloc: { ...pick.alloc } });
});
el('rpRandom').addEventListener('click', () => { const c = soloCfg(); mpEnd(); begin({ ...c, seed: randomSeed(), randomMarket: true }); });
el('guideOk').addEventListener('click', () => { store('capi.guided', 1); el('guide').hidden = true; pauses.delete('guide'); });
el('rpRetry').addEventListener('click', () => { const c = soloCfg(); mpEnd(); begin(c); });
el('rpNew').addEventListener('click', () => { mpEnd(); el('report').hidden = true; el('startScreen').hidden = false; pauses.add('start'); });
el('rpLedger').addEventListener('click', () => { renderLedger(); el('autoPauseWrap').hidden = true; el('ledger').hidden = false; });

/* ---------- 입장(닉네임 게스트) · 모드 선택 · 멀티플레이 로비/대기실(디자인 미리보기) ---------- */
const FRONT = ['entryScreen', 'modeScreen', 'lobbyScreen', 'roomScreen'];
const frontOpen = () => FRONT.some(id => !el(id).hidden);
function showFront(id) { FRONT.concat(['startScreen']).forEach(x => { el(x).hidden = x !== id; }); if (id === 'modeScreen') renderResume(); if (id !== 'lobbyScreen') stopLobbyWatch(); }
const FACE_BG = ['#f0b44c', '#a495ff', '#4cc9b0', '#f08cc0', '#b8e04a', '#ff7a5c', '#6fb3ff', '#e0c070'];
const FACE_HAIR = ['#2b2f3a', '#3a2a1c', '#141414', '#d9a441', '#6b3b2a', '#1c1420'];
const FACE_SHIRT = ['#2f7f70', '#7a3a62', '#4f6b1f', '#2b2f3a', '#3b3a68', '#6e4b33'];
const FACE_STYLE = ['짧은 머리', '긴 머리', '뻗친 머리', '안경'];
const FACE_ACC = ['없음', '선글라스', '모자', '리본', '콧수염', '헤드폰'];
const faceCache = new Map();
function faceImg(f) {
  const k = f.join(','); if (faceCache.has(k)) return faceCache.get(k);
  const src = makeFace({ bg: FACE_BG[f[0]], hair: FACE_HAIR[f[1]], shirt: FACE_SHIRT[f[2]], style: f[3], acc: f[4] });
  faceCache.set(k, src); return src;
}
// 프로필 사진: 직접 꾸민 얼굴이 있으면 그것, 없으면 닉네임으로 정해지는 얼굴
function faceOf(nick, face) { return faceImg(cleanFace(face) || faceFromNick(nick)); }
let profile = store('capi.profile');
if (!profile || typeof profile.nick !== 'string') profile = null;
if (profile && profile.face && !cleanFace(profile.face)) delete profile.face;
const myFace = () => (profile ? cleanFace(profile.face) || faceFromNick(profile.nick) : null);
const NICK_OK = /^[가-힣A-Za-z0-9_ ]{2,10}$/;
function setMini(box) {
  box.innerHTML = '';
  if (!profile) return;
  const im = document.createElement('img'); im.alt = ''; im.src = faceOf(profile.nick, profile.face);
  const b = document.createElement('b'); b.textContent = profile.nick;
  const t = document.createElement('span'); t.textContent = '사장님';
  box.append(im, b, t);
}
function syncProfileUI() {
  for (const id of ['modeMe', 'lobbyMe', 'roomMe', 'startMe']) setMini(el(id));
  el('meChip').hidden = !profile;
  if (profile) { el('meChipImg').src = faceOf(profile.nick, profile.face); el('meChipName').textContent = profile.nick; }
}
function renderEntry(editing) {
  const known = !!profile && !editing;
  el('entryWelcome').hidden = !known; el('entryForm').hidden = known; el('entryChange').hidden = !known;
  if (known) { el('entryMeImg').src = faceOf(profile.nick, profile.face); el('entryMeName').textContent = profile.nick; }
  else { el('nickIn').value = profile ? profile.nick : ''; previewNick(); setTimeout(() => el('nickIn').focus({ preventScroll: true }), 0); }
  el('entryGo').textContent = known ? '입장하기' : '이 닉네임으로 입장';
}
function previewNick() {
  const v = el('nickIn').value.trim(), msg = el('nickMsg');
  el('nickFace').src = faceOf(v || '?', profile && profile.face);
  if (!v) { msg.className = 'note'; msg.textContent = '가입 없이 닉네임만 정하면 바로 시작한다. 멀티플레이에서 다른 사람에게 보이는 이름이다.'; return false; }
  if (!NICK_OK.test(v)) { msg.className = 'note err'; msg.textContent = '2~10자의 한글·영문·숫자로 정해 주세요.'; return false; }
  msg.className = 'note'; msg.textContent = `거리에서 '${v} 사장님'으로 불린다. 얼굴은 닉네임에 따라 정해진다. (${[...v].length}/10자)`; return true;
}
el('nickIn').addEventListener('input', previewNick);
el('nickIn').addEventListener('keydown', e => { if (e.key === 'Enter') el('entryGo').click(); });
el('entryChange').addEventListener('click', () => renderEntry(true));
el('entryGo').addEventListener('click', () => {
  if (el('entryForm').hidden === false) {
    if (!previewNick()) { el('nickIn').focus(); return; }
    profile = { nick: el('nickIn').value.trim(), since: profile ? profile.since : Date.now(), ...(profile && profile.face ? { face: profile.face } : {}) };
    store('capi.profile', profile);
  }
  syncProfileUI(); showFront('modeScreen');
});
el('modeNick').addEventListener('click', () => { showFront('entryScreen'); renderEntry(true); });
el('modeSolo').addEventListener('click', () => { showFront('startScreen'); renderRivalPreview(); });
function renderResume() {
  const info = saveInfo(); el('resumeBox').hidden = !info; if (!info) return;
  const ago = Math.max(0, Math.round((Date.now() - info.at) / 60000));
  el('resumeInfo').textContent = `${dateLabel(info.g)} · ${DIFF[info.cfg.diff].name} · 시장 ${info.cfg.seed}번 · ${ago < 1 ? '방금' : ago < 60 ? ago + '분 전' : Math.round(ago / 60) + '시간 전'} 저장. 새로 시작하면 이 기록은 지워진다.`;
}
function resumeGame() {
  let s;
  try { s = restore(localStorage.getItem(SAVE_KEY)); } catch (e) { clearSave(); renderResume(); return toast('저장된 판을 읽지 못해 지웠다.'); }
  setS(s);
  VIS.cust = []; VIS.queue = []; VIS.pops = []; acc = 0;
  pauses.clear(); if (!S.settleOpen) pauses.add('user'); speed = S.uiSpeed || 1; syncSpeed();   // 결산 창이 다시 뜨면 그 창이 시간을 멈춘다
  showFront(null);
  ['report', 'ledger', 'eventModal', 'settleModal', 'guide'].forEach(id => el(id).hidden = true);
  hooks.news(); hooks.event(); updateHUD();
  if (S.settleOpen && S.months[S.settleOpen - 1]) hooks.banner(S.months[S.settleOpen - 1]);
  toast(S.settleOpen ? `${S.settleOpen}월 결산부터 이어간다 (${speed}배속).` : `${dateLabel(S.g)}부터 이어간다 (${speed}배속). 준비되면 Space로 시간을 흐르게 하자.`);
}
el('resumeGo').addEventListener('click', resumeGame);
el('resumeDrop').addEventListener('click', () => { clearSave(); renderResume(); });
el('modeMulti').addEventListener('click', () => { showFront('lobbyScreen'); renderLobby(); });
el('startBack').addEventListener('click', () => showFront('modeScreen'));
el('lobbyBack').addEventListener('click', () => showFront('modeScreen'));

// 로비: 방 만들기 설정
const room = { name: '', max: 4, diff: 'basic', market: 'rand', seed: 1024, speed: 0, pub: true, code: '', host: true, ready: false, demo: false, adv: 'analyst', alloc: { q: 5, b: 5 }, hostName: '' };
function chipGroup(boxId, items, get, set) {
  const box = el(boxId); box.innerHTML = '';
  for (const [v, label] of items) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.setAttribute('aria-pressed', String(get() === v));
    b.addEventListener('click', () => { set(v); box.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
    box.append(b);
  }
}
// 실시간 서버가 없을 때만 쓰는 예시 (디자인 미리보기)
const DEMO_ROOMS = [
  { name: '경제 2반 대결', host: '민지', n: 3, max: 4, diff: 'basic', market: '랜덤 시장' },
  { name: '불황 버티기 연습', host: '서준', n: 1, max: 6, diff: 'hard', market: '시장 2048번' },
  { name: '극한 고수만', host: '하린', n: 2, max: 2, diff: 'extreme', market: '랜덤 시장' },
];
const DEMO_PLAYERS = [
  { nick: '민지', q: 7, b: 3, ready: true }, { nick: '서준', q: 2, b: 8, ready: false }, { nick: '하린', q: 5, b: 5, ready: true },
  { nick: '도현', q: 10, b: 0, ready: true }, { nick: '유나', q: 4, b: 6, ready: false },
];

/* ---------- 실시간 연결 (net.js · multi.js) ----------
   키(VITE_SUPABASE_URL·VITE_SUPABASE_ANON_KEY)가 없으면 MP.mode가 null이고, 로비·대기실은 예시 화면으로 남는다. */
const MP = { mode: mpMode(), sess: null, view: null, game: false, lobbyW: null, lobbyWBusy: false, rooms: null, busy: false, bubbles: {}, tauntTo: null, muted: new Set(), idleSent: '' };
const MP_MODE_TEXT = { supabase: '실시간 연결', local: '개발용 연결 (같은 브라우저의 탭끼리)' };
const mpGame = () => !!(MP.game && MP.sess && S && S.cfg.mp);
function mpSetup() {
  const pill = el('modeMultiPill');
  pill.textContent = MP.mode ? '실시간' : '미리보기'; pill.className = 'pill ' + (MP.mode ? 'good' : 'warn');
}
function noteBox(id, text, kind) { const n = el(id); n.textContent = text; n.className = 'preview-note' + (kind ? ' ' + kind : ''); }
function setMsg(id, text, err) { const m = el(id); m.className = 'note' + (err ? ' err' : ''); m.textContent = text; }
function newSession(t) {
  return new RoomSession({
    transport: t, key: mpKey(),
    onChange: v => { MP.view = v; mpChanged(); },
    onStart: r => mpBegin(r),
    onClosed: msg => { MP.sess = null; MP.view = null; toast(msg); if (!el('roomScreen').hidden) { showFront('lobbyScreen'); renderLobby(); } },
    onStatus: st => { if ((st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') && MP.sess && MP.sess.me) toast('실시간 연결이 흔들린다. 다시 잇는 중…'); },
    onSay: m => tauntHeard(m),
    onMsg: m => mpOnMsg(m),
    onHostGone: v => mpHostGone(v),
  });
}
const meInfo = () => ({ nick: profile ? profile.nick : '사장님', face: myFace(), q: room.alloc.q, b: room.alloc.b, ready: false });
async function startLobbyWatch() {
  if (!MP.mode || MP.lobbyW || MP.lobbyWBusy) return;
  MP.lobbyWBusy = true;
  try {
    const t = await mpTransport();
    if (el('lobbyScreen').hidden || MP.busy) return;   // 방을 여는 중이면 lobby 채널을 방장 알림에 양보한다 (같은 주제의 채널은 하나만)
    MP.lobbyW = watchLobby(t, mpKey(), rooms => { MP.rooms = rooms; if (!el('lobbyScreen').hidden) renderRooms(); });
  } catch (e) { noteBox('lobbyNote', '실시간 서버에 연결하지 못했다. 잠시 뒤 다시 들어와 보자.', 'err'); }
  finally { MP.lobbyWBusy = false; }
}
async function stopLobbyWatch() { const w = MP.lobbyW; MP.lobbyW = null; MP.rooms = null; if (w) await w.leave(); }
async function mpEnd() {
  MP.game = false; gate = null; mpSaveClear(); if (S && !S.players) S.mpMul = 1;
  if (S && S.players) setS(null);   // 공유 시장 판은 방을 나가면 이어할 수 없다 (다시 들어오기 저장만 남는다)
  Object.assign(MPS, { hostKey: null, tr: null, gate: null, backup: null, myOk: 0, okMsg: {}, x: {}, lastFrame: 0, spawn: [] });
  el('mpCard').hidden = true; el('rpMpWrap').hidden = true; el('rpMpLeave').hidden = true;
  const s = MP.sess; MP.sess = null; MP.view = null;
  MP.bubbles = {}; MP.tauntTo = null; renderTaunts(true); el('tauntFeed').innerHTML = '';
  if (s) await s.leave();
}
window.addEventListener('pagehide', () => { if (MP.sess) MP.sess.leave(); if (MP.lobbyW) MP.lobbyW.leave(); });

function roomRow(r, onJoin) {
  const row = document.createElement('div'); row.className = 'room-row';
  const t = document.createElement('b'); t.textContent = r.name;
  const seats = document.createElement('span'); seats.className = 'seats'; for (let i = 0; i < r.max; i++) { const d = document.createElement('i'); if (i < r.n) d.className = 'on'; seats.append(d); }
  const meta = document.createElement('span'); meta.className = 'note'; meta.textContent = `방장 ${r.hostNick} · ${DIFF[r.diff].name} · ${r.marketLabel} · ${r.n}/${r.max}명 `; meta.append(seats);
  const full = r.n >= r.max;
  const b = document.createElement('button'); b.type = 'button'; b.className = full ? 'ghost' : 'primary'; b.textContent = full ? '가득 참' : '참가'; b.disabled = full;
  b.addEventListener('click', onJoin);
  row.append(t, meta, b); return row;
}
function renderRooms() {
  const list = el('roomList'); list.innerHTML = '';
  if (!MP.mode) {
    for (const r of DEMO_ROOMS) list.append(roomRow({ ...r, hostNick: r.host, marketLabel: r.market },
      () => enterRoom({ name: r.name, host: false, hostName: r.host, max: r.max, diff: r.diff, market: r.market === '랜덤 시장' ? 'rand' : 'num', seed: 2048, demo: true, code: makeCode() })));
    return;
  }
  if (MP.rooms == null) { const n = document.createElement('div'); n.className = 'note'; n.textContent = '공개 방을 불러오는 중…'; list.append(n); return; }
  if (!MP.rooms.length) { const n = document.createElement('div'); n.className = 'note'; n.textContent = '지금 열린 공개 방이 없다. 방을 만들고 코드를 친구에게 알려 주자.'; list.append(n); return; }
  for (const r of MP.rooms) list.append(roomRow({ ...r, marketLabel: r.market === 'rand' ? '랜덤 시장' : `시장 ${r.seed}번` }, () => joinReal(r.code)));
}
function renderLobby() {
  chipGroup('rmMax', [[2, '2명'], [3, '3명'], [4, '4명']], () => room.max, v => { room.max = v; });
  chipGroup('rmDiff', Object.entries(DIFF).map(([k, v]) => [k, v.name]), () => room.diff, v => { room.diff = v; });
  chipGroup('rmMarket', [['rand', '랜덤 시장'], ['num', '번호로 고르기']], () => room.market, v => { room.market = v; el('rmSeed').hidden = v !== 'num'; });
  el('rmSeed').hidden = room.market !== 'num';
  chipGroup('rmSpeed', [[0, '방장이 조절'], [1, '모두 1배속'], [2, '모두 2배속'], [4, '모두 4배속']], () => room.speed, v => { room.speed = v; });
  renderMpResume();
  if (!el('rmName').value && profile) el('rmName').placeholder = `${profile.nick} 사장님의 방`;
  el('roomListPill').textContent = MP.mode ? '실시간' : '예시';
  if (MP.mode) { noteBox('lobbyNote', `${MP_MODE_TEXT[MP.mode]} · 같은 방 코드로 모인 사람끼리 한 거리에서 같은 손님을 두고 경쟁한다.`, 'live'); startLobbyWatch(); }
  else noteBox('lobbyNote', '실시간 서버가 아직 연결되지 않아 디자인 미리보기로 보인다. 아래 공개 방과 참가자는 예시다.');
  renderRooms();
}
el('rmCreate').addEventListener('click', async () => {
  const nm = (el('rmName').value.trim() || el('rmName').placeholder || '같은 시장 대결').slice(0, 16);
  const seed = parseInt(el('rmSeed').value, 10) || 1024;
  const cfg = { name: nm, max: room.max, diff: room.diff, market: room.market, seed, speed: room.speed, pub: el('rmPublic').checked };
  if (!MP.mode) return enterRoom({ ...cfg, host: true, hostName: profile ? profile.nick : '나', demo: false, code: makeCode() });
  if (MP.busy) return;
  MP.busy = true; el('rmCreate').disabled = true; setMsg('rmMsg', '방을 여는 중…');
  room.alloc = { ...pick.alloc };
  try {
    await stopLobbyWatch();
    const t = await mpTransport();
    for (let i = 0; ; i++) {
      const s = newSession(t);
      try { await s.create({ ...cfg, code: makeCode() }, meInfo()); MP.sess = s; MP.view = s.view(); break; }
      catch (e) { if (!e.retry || i >= 2) throw e; }
    }
    setMsg('rmMsg', '');
    enterRealRoom();
  } catch (e) { setMsg('rmMsg', e.message || '방을 열지 못했다.', true); setTimeout(startLobbyWatch, 0); }
  finally { MP.busy = false; el('rmCreate').disabled = false; }
});
async function joinReal(c) {
  if (MP.busy) return;
  MP.busy = true; el('joinGo').disabled = true; setMsg('joinMsg', `'${c}' 방을 찾는 중…`);
  room.alloc = { ...pick.alloc };
  try {
    const s = newSession(await mpTransport());
    await s.join(c, meInfo());
    MP.sess = s; MP.view = s.view();
    setMsg('joinMsg', '친구에게 받은 6자리 코드를 넣는다.');
    enterRealRoom();
  } catch (e) { setMsg('joinMsg', e.message || '방에 들어가지 못했다.', true); }
  finally { MP.busy = false; el('joinGo').disabled = false; }
}
el('joinCode').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); setMsg('joinMsg', '친구에게 받은 6자리 코드를 넣는다.'); });
el('joinCode').addEventListener('keydown', e => { if (e.key === 'Enter') el('joinGo').click(); });
el('joinGo').addEventListener('click', () => {
  const c = el('joinCode').value;
  if (c.length !== 6) return setMsg('joinMsg', '방 코드는 6자리다.', true);
  if (MP.mode) return joinReal(c);
  setMsg('joinMsg', `'${c}' 방을 찾는 중… (미리보기: 예시 방으로 들어간다)`);
  setTimeout(() => enterRoom({ name: `${c} 방`, host: false, hostName: '민지', max: 4, diff: 'basic', market: 'rand', seed: 2048, demo: true, code: c }), 600);
});

// 대기실
function enterRoom(cfg) {
  Object.assign(room, cfg, { ready: false, adv: pick.adv, alloc: { ...pick.alloc } });
  el('roomDemo').checked = room.demo;
  showFront('roomScreen'); renderRoom();
}
function enterRealRoom() {
  Object.assign(room, { ready: false, demo: false });
  showFront('roomScreen'); renderRoom();
}
// 실시간 방이면 방 설정을 방장의 presence에서 읽는다
function syncRoomFromView() {
  const v = MP.view; if (!v || !v.room) return;
  Object.assign(room, { name: v.room.name, max: v.room.max, diff: v.room.diff, market: v.room.market, seed: v.room.seed, speed: v.room.speed, pub: v.room.pub, code: v.code, host: MP.sess.isHost, hostName: v.host.nick });
}
function roomPlayers() {
  if (MP.sess) return (MP.view ? MP.view.players : []).map(p => ({ key: p.key, nick: p.nick, face: p.face, q: p.q, b: p.b, ready: p.ready, me: p.me, host: p.host }));
  const me = { key: mpKey(), nick: profile ? profile.nick : '나', face: myFace(), q: room.alloc.q, b: room.alloc.b, ready: room.ready, me: true, host: room.host };
  const others = room.demo ? DEMO_PLAYERS.filter(p => !profile || p.nick !== profile.nick) : [];
  let list;
  if (room.host) list = [me, ...others.slice(0, room.max - 1)];
  else { const hostP = { nick: room.hostName, q: 6, b: 4, ready: true, host: true }; list = [hostP, me, ...others.filter(p => p.nick !== room.hostName).slice(0, Math.max(0, room.max - 2))]; }
  return list.slice(0, room.max);
}
function renderRoom() {
  const live = !!MP.sess;
  if (live) syncRoomFromView();
  el('roomTitle').textContent = room.name; el('roomCode').textContent = room.code;
  el('roomDemoWrap').hidden = live;
  if (live) noteBox('roomNote', `${MP_MODE_TEXT[MP.mode]} · 방 코드 ${room.code}를 친구에게 알려 주자. 모두 준비하면 방장이 시작한다.`, 'live');
  else noteBox('roomNote', '디자인 미리보기 · 실시간 서버가 연결되지 않아 다른 참가자는 들어오지 않는다.');
  el('rankPreviewPill').hidden = live;
  const ps = roomPlayers();
  el('roomStatus').textContent = `대기 중 · ${ps.length}/${room.max}명 · ${room.host ? '내가 방장' : `방장 ${room.hostName}`}`;
  const box = el('players'); box.innerHTML = '';
  for (const p of ps) {
    const d = document.createElement('div'); d.className = 'player' + (p.me ? ' me-p' : '');
    const im = document.createElement('img'); im.alt = ''; im.src = faceOf(p.nick, p.face);
    const info = document.createElement('div'); info.className = 'pinfo';
    const nm = document.createElement('span'); nm.className = 'pname'; nm.textContent = p.nick + (p.me ? ' (나)' : '');
    if (p.host) { const h = document.createElement('span'); h.className = 'host-tag'; h.textContent = '방장'; nm.append(h); }
    const meta = document.createElement('span'); meta.className = 'pmeta'; meta.textContent = `시작 포인트 품질 ${p.q ?? 5} · 브랜드 ${p.b ?? 5}`;
    info.append(nm, meta);
    const say = bubbleOf(p); if (say) info.append(say);
    const pill = document.createElement('span'); pill.className = 'pill ' + (p.ready ? 'good' : ''); pill.textContent = p.ready ? '준비 완료' : '준비 중';
    d.append(im, info, pill); box.append(d);
  }
  for (let i = ps.length; i < room.max; i++) { const d = document.createElement('div'); d.className = 'player empty'; d.textContent = `빈 자리 · 코드 ${room.code}를 공유해 초대`; box.append(d); }
  kv(el('roomSettings'), [
    ['난도', DIFF[room.diff].name], ['시장', room.market === 'rand' ? '랜덤 (시작할 때 공개)' : `${room.seed}번`], ['인원', `최대 ${room.max}명`],
    ['공개', room.pub === false ? '비공개 (코드로만)' : '공개 방 목록'], ['순위 기준', '12개월 뒤 기업가치'], ['거리', '한 거리에 모두의 가게 + 뉴웨이브 · 같은 손님을 나눠 갖는다'], ['시간', (room.speed ? `모두 ${room.speed}배속` : '배속은 방장이 조절') + ' · 모두 같은 시간 · 월말 결산은 다 같이'], ['경영 계약', '없음 (같은 조건)'],
  ]);

  el('raQ').textContent = room.alloc.q; el('raB').textContent = room.alloc.b;
  const left = ALLOC_TOTAL - room.alloc.q - room.alloc.b;
  el('raQm').disabled = room.alloc.q <= 0 || room.ready; el('raBm').disabled = room.alloc.b <= 0 || room.ready; el('raQp').disabled = left <= 0 || room.ready; el('raBp').disabled = left <= 0 || room.ready;

  el('raHint').textContent = !room.ready && left <= 0 ? '10점을 다 썼다. 한쪽을 올리려면 다른 쪽을 먼저 내린다.' : '';
  el('roomReady').textContent = room.ready ? '준비 취소' : '준비 완료';
  el('roomReady').className = room.ready ? 'ghost' : 'primary';
  el('roomStart').hidden = !room.host;
  if (live) {
    const chk = startCheck(ps, room.max);
    el('roomStart').disabled = !room.host || !chk.ok;
    el('startNote').textContent = !room.host ? '방장이 시작하면 모두 함께 1월 1일차로 들어간다.' : chk.why;
  } else {
    const allReady = ps.every(p => p.ready), enough = ps.length >= 2;
    el('roomStart').disabled = true;
    el('startNote').textContent = !room.host ? '방장이 시작하면 모두 함께 1월 1일차로 들어간다.' : !enough ? '2명 이상 모여야 시작할 수 있다.' : !allReady ? '모두 준비하면 시작할 수 있다.' : '모두 준비됐다. (미리보기라 실제 시작은 실시간 서버를 연결한 뒤에 열린다)';
  }
  // 게임 중 순위판 모양 (실시간 방이면 지금 참가자로, 값은 시작 뒤에 채워진다)
  const rk = el('rankPreview'); rk.innerHTML = '';
  const vals = [4820, 4310, 3990, 3550, 3120, 2600];
  ps.forEach((p, i) => {
    const r = document.createElement('div'); r.className = 'rank-row' + (p.me ? ' me-r' : '');
    const a = document.createElement('span'); a.className = 'rk'; a.textContent = live ? '·' : i + 1;
    const im = document.createElement('img'); im.alt = ''; im.src = faceOf(p.nick, p.face);
    const n = document.createElement('span'); n.textContent = p.nick; n.style.overflow = 'hidden'; n.style.textOverflow = 'ellipsis'; n.style.whiteSpace = 'nowrap';
    const v = document.createElement('span'); v.className = 'num'; v.textContent = live ? '시작 전' : `${vals[i].toLocaleString('ko-KR')}만 · 5월`;
    r.append(a, im, n, v); rk.append(r);
  });
  renderTaunts();
}
const mpReport = () => { if (MP.sess) MP.sess.report({ ready: room.ready, q: room.alloc.q, b: room.alloc.b }, true); };
[['raQm', 'q', -1], ['raQp', 'q', 1], ['raBm', 'b', -1], ['raBp', 'b', 1]].forEach(([id, k, dv]) => el(id).addEventListener('click', () => {
  const a = room.alloc, nv = a[k] + dv; if (nv < 0 || (dv > 0 && a.q + a.b >= ALLOC_TOTAL)) return; a[k] = nv; mpReport(); renderRoom();
}));
el('roomReady').addEventListener('click', () => { room.ready = !room.ready; mpReport(); renderRoom(); });
el('roomDemo').addEventListener('change', e => { room.demo = e.target.checked; renderRoom(); });
el('roomLeave').addEventListener('click', async () => { await mpEnd(); showFront('lobbyScreen'); renderLobby(); });
el('roomStart').addEventListener('click', () => {
  if (!MP.sess || !MP.sess.isHost || !startCheck(roomPlayers(), room.max).ok) return;
  MP.sess.start(room.market === 'rand' ? randomSeed() : room.seed);
});
el('roomCopy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(room.code); toast(`방 코드 ${room.code}를 복사했다.`); } catch (e) { toast(`방 코드: ${room.code}`); }
});

/* ---------- 멀티플레이 게임: 같은 시장으로 시작 · 진행 알리기 · 순위판 · 월말 맞추기 ---------- */
function mpBegin(r) {
  MP.game = true; gate = null;
  showFront(null);
  return mpSharedBegin(r);
  begin({ diff: r.diff, adv: 'analyst', contract: 'none', seed: r.seed, randomMarket: r.market === 'rand', alloc: { ...room.alloc }, noSave: true, mp: { code: MP.sess.code, name: r.name, speed: r.speed || 0 } });
  syncSpeed();
  el('mpCard').hidden = false; el('mpCode').textContent = MP.sess.code;
  mpProgress(true); renderMpRank();
  toast(`'${r.name}' 시작 · 모두 시장 ${r.seed}번에서 1월 1일차로 들어왔다.`);
}
// 하루·월말·끝날 때 내 진행을 방에 알린다 (기업가치는 판 중간에도 같은 식으로 계산)
function mpProgress(now) {
  if (!mpGame()) return;
  if (S.players && !now) return;   // 공유 시장 순위는 방장 전송으로 본다: presence는 월말·끝날 때만
  const p = { phase: S.ended ? 'done' : 'play', g: S.g, m: S.months.length, value: Math.round(companyValue().value - companyValue().investorCut), ended: S.ended === 'quit' ? null : S.ended || null };
  if (S.ended && S.ended !== 'quit') { const r = evaluate(), c = companyValue(); p.value = Math.round(r.value - c.investorCut); p.grade = r.grade; }
  Object.assign(p, mpIdleNow());
  MP.sess.report(p, now);
  mpRumorApply();
  renderTaunts();
}
function rankList(box, rows) {
  box.innerHTML = '';
  for (const p of rows) {
    const r = document.createElement('div'); r.className = 'rank-row' + (p.me ? ' me-r' : '') + (p.gone ? ' gone' : '');
    const a = document.createElement('span'); a.className = 'rk'; a.textContent = p.rank;
    const im = document.createElement('img'); im.alt = ''; im.src = faceOf(p.nick, p.face);
    const n = document.createElement('span'); n.className = 'rk-name'; n.textContent = p.nick + (p.me ? ' (나)' : '') + (p.gone ? ' · 나감' : '');
    const v = document.createElement('span'); v.className = 'num';
    const val = p.value == null ? '-' : fmtM(p.value);
    v.textContent = p.quit ? `${val} · 문 닫음` : p.ended === 'bankrupt' ? `파산 · ${p.m}월` : p.phase === 'done' ? `${val} · 끝${p.grade ? ' ' + p.grade : ''}` : `${val} · ${p.st && !p.gone ? `${p.st}월 결산` : dateLabel(p.g)}`;
    if (!p.gone && p.phase === 'play' && p.idle) { const t = document.createElement('span'); t.className = 'idle'; t.textContent = p.idle === 'away' ? '자리 비움' : '정지 중'; n.append(t); }
    if (MP.muted.has(p.key)) n.append(' 🔇');
    if (p.ended === 'bankrupt') v.classList.add('neg');
    r.append(a, im, n, v);
    const say = bubbleOf(p); if (say) { say.classList.add('in-rank'); r.append(say); }
    if (!p.me && !p.gone && MP.sess) { r.classList.add('pickable'); r.title = '눌러서 이 사장님에게 한마디'; r.addEventListener('click', () => { MP.tauntTo = MP.tauntTo === p.key ? null : p.key; renderTaunts(true); tauntRefresh(); }); if (MP.tauntTo === p.key) r.classList.add('picked'); }
    box.append(r);
  }
}
function renderMpRank() {
  if (!mpGame() || !MP.view) return;
  if (S.players) MP.view.rank = sharedRank();
  rankList(el('mpRank'), MP.view.rank);
  if (S.players) { mpStatusLine(); mpRumorApply(); return; }
  const sp = rankSpread(MP.view.rank), spEl = el('mpSpread');
  spEl.hidden = sp < DPM; if (sp >= DPM) spEl.textContent = `사장님들 날짜가 ${sp}일 차이 난다 · 진행 중 순위라 앞선 사람이 유리하게 보일 수 있다. 월말에 다시 맞춰진다.`;
  mpRumorApply();
}
function renderReportRank() {
  const wrap = el('rpMpWrap');
  if (!S || !S.cfg.mp || !MP.sess || !MP.view) { wrap.hidden = true; return; }
  wrap.hidden = false; el('rpMpLeave').hidden = false;
  el('rpMpTitle').textContent = `같은 시장 순위 · '${S.cfg.mp.name}' · 시장 ${S.cfg.seed}번`;
  if (S.players) MP.view.rank = sharedRank();
  const rows = MP.view.rank; rankList(el('rpMpRank'), rows); renderTaunts();
  const playing = rows.filter(p => p.phase === 'play' && !p.gone).length;
  el('rpMpNote').textContent = playing ? `아직 영업 중인 사장님 ${playing}명 · 모두 끝나면 순위가 확정된다. 이 화면에서 기다리면 바로 바뀐다.` : '모두 끝났다. 최종 순위다. 등급(S~D)은 각자 같은 시장의 기준 가게와 비교한 것이다.';
}
function mpChanged() {
  if (MP.view && S && S.players) MP.view.rank = sharedRank();
  if (!el('roomScreen').hidden && MP.sess && !MP.sess.started) renderRoom();
  if (mpGame()) { renderMpRank(); gateTick(); }
  if (!el('report').hidden) renderReportRank();
  renderTaunts();
}
// 월말 결산: 다른 사장님이 아직 그 달 말에 닿지 않았으면 기다린다 (최대 GATE_WAIT_MS, 그 뒤엔 혼자 넘어갈 수 있다)
let gate = null;
function gateList() { return gate ? waitingFor(MP.view ? MP.view.players : [], gate.month, mpKey()) : []; }
function gateUI(w) {
  const ok = el('stOk'), box = el('stWait');
  if (!w) { box.hidden = true; ok.disabled = false; ok.textContent = '확인하고 다음 달로'; return; }
  const left = Math.max(0, Math.ceil((GATE_WAIT_MS - (Date.now() - gate.since)) / 1000));
  box.hidden = false;
  box.textContent = `다른 사장님이 ${gate.month}월 말에 닿기를 기다리는 중: ${w.map(p => `${p.nick}(${dateLabel(p.g)})`).join(', ')}` + (left ? ` · ${left}초 뒤에는 기다리지 않고 넘어갈 수 있다.` : '');
  ok.disabled = left > 0; ok.textContent = left ? '기다리는 중…' : '기다리지 않고 다음 달로';
}
function gateTick() {
  if (S && S.players) return;
  if (!gate || !gate.want) return;
  if (el('settleModal').hidden || !mpGame()) { gate = null; gateUI(null); return; }
  const w = gateList();
  if (!w.length) { gate = null; gateUI(null); closeSettle(); return; }
  gateUI(w);
}
function continueSettle() {
  if (S && S.players) {   // 공유 시장: 확인했다고 알리고 닫는다 (방장은 모두 확인하거나 시간이 지나면 다음 달로)
    const m = S.settleOpen || S.months.length;
    MPS.myOk = Math.max(MPS.myOk, m);
    if (MP.sess) { MP.sess.send({ t: 'ok', m: MPS.myOk }); MP.sess.report({ ok: MPS.myOk }); }   // 메시지로 바로, presence는 한도 안에서 천천히
    gate = null; gateUI(null); closeSettle(); return;
  }
  if (mpGame() && S.settleOpen && !S.ended) {
    if (!gate || gate.month !== S.settleOpen) gate = { month: S.settleOpen, since: Date.now(), want: false };
    const w = gateList();
    if (w.length && Date.now() - gate.since < GATE_WAIT_MS) { gate.want = true; gateUI(w); return; }
  }
  gate = null; gateUI(null); closeSettle();
}
const soloCfg = () => { const { mp, noSave, ...c } = S.cfg; return c; };
/* ---------- 도발 한마디: 프로필 사진 옆 말풍선 ----------
   정해 둔 말 중에서 지금 상황(경기·순위·월말 대기·끝)에 맞는 것을 골라 보낸다. 순위판에서 사람을 누르면 그 사장님에게 콕 집어 보낸다.
   받은 말은 그 사람 얼굴 옆 말풍선과 거리 장면 위 알림으로 5초 동안 뜬다. '한마디 끄기'로 받지도 보내지도 않는다. */
let tauntMute = store('capi.tauntMute') === 1;
let tauntSig = '', tauntCool = 0, tauntTimer = null;
const BUBBLE_KEY = p => p.key || 'demo:' + p.nick;
function bubbleOf(p) {
  const b = MP.bubbles[BUBBLE_KEY(p)]; if (!b || b.until < Date.now()) return null;
  const d = document.createElement('span'); d.className = 'say-bubble' + (b.toMe ? ' to-me' : '') + (b.emote ? ' emote' : ''); d.textContent = b.text;
  return d;
}
function nickOfKey(k) {
  if (!k) return null;
  const p = (MP.view ? [...MP.view.players, ...MP.view.rank] : []).find(x => x.key === k);
  return p ? p.nick : null;
}
function tauntRefresh() {
  if (!el('roomScreen').hidden) renderRoom();
  if (mpGame()) renderMpRank();
  if (!el('report').hidden && S && S.cfg.mp) renderReportRank();
}
function showBubble(key, text, toMe, emote) {
  MP.bubbles[key] = { text, toMe, emote, until: Date.now() + TAUNT_SHOW_MS };
  tauntRefresh();
  setTimeout(tauntRefresh, TAUNT_SHOW_MS + 60);
}
function feedPush(face, nick, text, cls) {
  const box = el('tauntFeed'); if (!mpGame()) return;
  const d = document.createElement('div'); d.className = 'tf-item' + (cls ? ' ' + cls : '');
  const im = document.createElement('img'); im.alt = ''; im.src = face;
  const b = document.createElement('b'); b.textContent = nick;
  const t = document.createElement('span'); t.textContent = text;
  d.append(im, b, t); box.append(d);
  setTimeout(() => d.remove(), TAUNT_SHOW_MS);
  while (box.children.length > 3) box.firstChild.remove();
}
function tauntHeard({ from, id, to, toMe }) {
  if (tauntMute || MP.muted.has(from.key)) return;
  const toNick = toMe ? (profile ? profile.nick : '나') : nickOfKey(to);
  const text = tauntText(id, toNick); if (!text) return;
  const emote = TAUNT_EMOTES.includes(id);
  MP.bubbles[from.key] = { text, toMe, emote, until: Date.now() + TAUNT_SHOW_MS };   // 바로 뒤 onChange가 다시 그린다
  setTimeout(tauntRefresh, TAUNT_SHOW_MS + 60);
  feedPush(faceOf(from.nick, from.face), from.nick, (to && !toMe && toNick && !text.includes(toNick) ? `→ ${toNick} · ` : '') + text, toMe ? 'to-me' : '');
  hooks.sfx('taunt');
}
function tauntWhere() {
  if (!el('roomScreen').hidden && (!MP.sess || !MP.sess.started)) return 'room';
  if (MP.sess && S && S.cfg.mp && mpGame() && !S.ended) return 'game';
  if (MP.sess && S && S.cfg.mp && (S.ended || !el('report').hidden)) return 'done';   // 끝나면 결과 화면이 뜨기 전에도 'done'
  return null;
}
function tauntCtx(where) {
  const others = MP.view ? (where === 'room' ? MP.view.players : MP.view.rank).filter(p => !p.me && !p.gone) : [];
  if (MP.tauntTo && !others.some(p => p.key === MP.tauntTo)) MP.tauntTo = null;
  const target = MP.tauntTo;
  if (where === 'room') return { where, q: room.alloc.q, b: room.alloc.b, target, others };
  // 순위로 하는 말은 첫 결산 뒤부터 (1월엔 모두 비슷해서, 각자 화면에서 서로 1등으로 보일 수 있다)
  const rows = MP.view && S.months.length >= 1 ? MP.view.rank.filter(p => !p.gone) : [];
  const i = rows.findIndex(p => p.me);
  return {
    where: where === 'game' && gate && gate.want ? 'gate' : where, phase: S.phase, rank: i + 1, n: rows.length,
    above: i > 0 ? rows[i - 1].key : null, leader: rows[0] && !rows[0].me ? rows[0].key : null,
    target, attack: S.rivals.some(r => r.attackLeft > 0), ended: S.ended || null, others,
    newRival: S.entries.some(e => S.g - e.g <= 3),
    danger: !!(S.months.length && S.months[S.months.length - 1].margin < 8000000),
    lead: i === 0 && rows.length > 1 && rows[1].value != null && rows[0].value - rows[1].value > 10000000,
    cheap: S.mpRumor ? S.mpRumor.diff : 0,
    targetIdle: !!(target && others.find(p => p.key === target && p.idle)),
  };
}
function renderTaunts(force) {
  const bar = el('tauntBar'), where = tauntWhere();
  const slot = where === 'room' ? el('roomTauntSlot') : where === 'game' ? el('mpTauntSlot') : where === 'done' ? el('rpTauntSlot') : null;
  if (!slot || (where !== 'room' && !MP.view)) { bar.hidden = true; tauntSig = ''; return; }
  if (bar.parentElement !== slot) { slot.append(bar); force = true; }
  bar.hidden = false;
  const ctx = tauntCtx(where), live = !!MP.sess;
  const lines = tauntMute ? [] : tauntChoices(ctx);
  const sig = [where, tauntMute, tauntCool > Date.now(), ctx.target, ctx.others.map(p => p.key + p.nick).join('|'), lines.map(l => l.id + l.to).join('|')].join('#');
  if (!force && sig === tauntSig) return;
  tauntSig = sig;
  const cool = tauntCool > Date.now();
  el('tauntMute').textContent = tauntMute ? '한마디 켜기' : '한마디 끄기';
  el('tauntBody').hidden = tauntMute;
  const sel = el('tauntTo'); sel.innerHTML = '';
  const all = document.createElement('option'); all.value = ''; all.textContent = '모두에게'; sel.append(all);
  for (const p of ctx.others) { const o = document.createElement('option'); o.value = p.key || ''; o.textContent = `${p.nick} 사장님에게`; sel.append(o); }
  sel.value = ctx.target || ''; sel.disabled = !live || !ctx.others.length;
  const mb = el('tauntMuteOne'); mb.hidden = !ctx.target; if (ctx.target) mb.textContent = MP.muted.has(ctx.target) ? '이 사람 다시 듣기' : '이 사람 조용히';
  const box = el('tauntLines'); box.innerHTML = '';
  for (const l of lines) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'taunt-btn';
    b.textContent = tauntText(l.id, l.to ? nickOfKey(l.to) || '상대' : null) || TAUNTS[l.id];
    b.disabled = cool; b.addEventListener('click', () => tauntSend(l.id, l.to)); box.append(b);
  }
  const eb = el('tauntEmotes'); eb.innerHTML = '';
  for (const id of TAUNT_EMOTES) { const b = document.createElement('button'); b.type = 'button'; b.className = 'taunt-emo'; b.textContent = TAUNTS[id]; b.disabled = cool; b.addEventListener('click', () => tauntSend(id, ctx.target)); eb.append(b); }
  el('tauntNote').textContent = !live ? '미리보기 · 예시 참가자가 대꾸한다. 실시간 방에서는 같은 방 사람 모두에게 보인다.'
    : ctx.target ? `${nickOfKey(ctx.target) || '상대'} 사장님에게 콕 집어 보낸다. 순위판에서 다시 누르면 모두에게.` : '정해진 말만 보낼 수 있다 · 3초에 한 번. 순위판에서 사장님을 누르면 그 사람에게 콕 집어 보낸다.';
}
function tauntSend(id, to) {
  const text = tauntText(id, to ? nickOfKey(to) : null); if (!text) return;
  if (MP.sess) {
    if (!MP.sess.say(id, to)) return toast(`조금 있다가 (${Math.ceil(MP.sess.sayWait() / 1000)}초)`);
  } else if (Date.now() < tauntCool) return;
  tauntCool = Date.now() + 3000; clearTimeout(tauntTimer); tauntTimer = setTimeout(() => renderTaunts(true), 3020);
  const toNick = to ? nickOfKey(to) : null;
  showBubble(mpKey(), text, false, TAUNT_EMOTES.includes(id));
  if (profile) feedPush(faceOf(profile.nick, profile.face), '나', (toNick && !text.includes(toNick) ? `→ ${toNick} · ` : '') + text, 'mine');
  renderTaunts(true);
  // 미리보기 방: 예시 참가자 한 명이 대꾸한다 (실시간 서버가 없을 때 모양 보기용)
  if (!MP.sess && room.demo) {
    const others = roomPlayers().filter(p => !p.me); if (!others.length) return;
    const who = others[Math.floor(Math.random() * others.length)];
    const pool = ['r_mine', 'k_catch', 'p_hold', 'e_smug', 'e_fire', 'e_sweat'];
    setTimeout(() => { if (!el('roomScreen').hidden) { const rid = pool[Math.floor(Math.random() * pool.length)]; showBubble(BUBBLE_KEY(who), TAUNTS[rid], false, TAUNT_EMOTES.includes(rid)); hooks.sfx('taunt'); } }, 1300);
  }
}
el('tauntMuteOne').addEventListener('click', () => {
  const k = MP.tauntTo; if (!k) return;
  if (MP.muted.has(k)) MP.muted.delete(k); else { MP.muted.add(k); delete MP.bubbles[k]; toast(`${nickOfKey(k) || '그 사장님'}의 한마디를 이번 판 동안 안 본다.`); }
  renderTaunts(true); tauntRefresh();
});
el('tauntTo').addEventListener('change', e => { MP.tauntTo = e.target.value || null; renderTaunts(true); tauntRefresh(); });
el('tauntMute').addEventListener('click', () => { tauntMute = !tauntMute; store('capi.tauntMute', tauntMute ? 1 : 0); if (tauntMute) { MP.bubbles = {}; el('tauntFeed').innerHTML = ''; tauntRefresh(); } renderTaunts(true); });

/* ---------- 프로필 사진 꾸미기 (픽셀 얼굴) ----------
   배경·머리색·옷·머리 모양·소품을 고른다. 이 브라우저의 프로필에 저장되고, 멀티플레이에서 순위판·대기실·말풍선에 그대로 보인다. */
let faceDraft = null;
function faceRow(boxId, n, i, render) {
  const box = el(boxId); box.innerHTML = '';
  for (let v = 0; v < n; v++) {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', String(faceDraft[i] === v));
    render(b, v);
    b.addEventListener('click', () => { faceDraft[i] = v; renderFaceEdit(); });
    box.append(b);
  }
}
function renderFaceEdit() {
  el('faceBig').src = faceImg(faceDraft);
  const sw = (list) => (b, v) => { b.className = 'face-sw'; b.style.background = list[v]; b.setAttribute('aria-label', `색 ${v + 1}`); };
  const mini = (i, names) => (b, v) => { const f = [...faceDraft]; f[i] = v; const im = document.createElement('img'); im.alt = ''; im.src = faceImg(f); b.className = 'face-opt'; b.title = names[v]; b.append(im); };
  faceRow('faceBg', FACE_N[0], 0, sw(FACE_BG));
  faceRow('faceHair', FACE_N[1], 1, sw(FACE_HAIR));
  faceRow('faceShirt', FACE_N[2], 2, sw(FACE_SHIRT));
  faceRow('faceStyle', FACE_N[3], 3, mini(3, FACE_STYLE));
  faceRow('faceAcc', FACE_N[4], 4, mini(4, FACE_ACC));
}
function openFaceEdit() {
  if (!profile) return;
  faceDraft = [...myFace()];
  el('faceScreen').hidden = false; renderFaceEdit();
}
el('faceRandom').addEventListener('click', () => { faceDraft = FACE_N.map(n => Math.floor(Math.random() * n)); renderFaceEdit(); });
el('faceReset').addEventListener('click', () => { faceDraft = faceFromNick(profile.nick); renderFaceEdit(); });
el('faceCancel').addEventListener('click', () => { el('faceScreen').hidden = true; });
el('faceSave').addEventListener('click', () => {
  const f = cleanFace(faceDraft); if (!f || !profile) return;
  const def = faceFromNick(profile.nick).join(',') === f.join(',');
  if (def) delete profile.face; else profile.face = f;
  store('capi.profile', profile);
  el('faceScreen').hidden = true;
  syncProfileUI();
  if (MP.sess) MP.sess.report({ face: myFace() }, true);
  if (!el('roomScreen').hidden) renderRoom();
  if (mpGame()) renderMpRank();
  if (!el('entryScreen').hidden) renderEntry(!el('entryForm').hidden);
  toast('프로필 사진을 바꿨다.');
});
['meChip', 'lobbyFace', 'roomFace'].forEach(id => el(id).addEventListener('click', openFaceEdit));
el('meChip').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openFaceEdit(); } });

/* ---------- 가격 비교 입소문 · 정지/자리 비움 알리기 ---------- */
function mpRumorApply() {
  const box = el('mpRumor');
  if (S && S.players) { box.hidden = true; return; }   // 공유 시장은 진짜 손님을 나눠서 입소문 보정이 없다
  if (!mpGame() || !MP.view || S.ended) { if (S) S.mpMul = 1; box.hidden = true; return; }
  const r = rumor(myPrice(), MP.view.rank, mpKey());
  S.mpMul = r.mul; S.mpRumor = r;
  box.hidden = !r.n; if (!r.n) return;
  const d = Math.round(Math.abs(r.diff) * 100), m = Math.round((r.mul - 1) * 100);
  box.innerHTML = '';
  const lead = document.createElement('span'); lead.textContent = '가격 비교 입소문 · ';
  const b = document.createElement('b'); b.className = m > 0 ? 'up' : m < 0 ? 'down' : '';
  b.textContent = m ? `손님 ${m > 0 ? '+' : ''}${m}%` : '영향 없음';
  const t = document.createElement('span'); t.textContent = d ? ` (다른 사장님 평균 ${fmtWon(r.avg)}보다 ${d}% ${r.diff > 0 ? '싸다' : '비싸다'})` : ` (다른 사장님 평균 ${fmtWon(r.avg)}과 같다)`;
  box.append(lead, b, t);
}
function mpIdleNow() {
  if (S && S.players) return { idle: document.hidden ? 'away' : null };   // 공유 시장: presence 한도 때문에 꼭 필요한 것만
  return { idle: pauses.has('hidden') ? 'away' : pauses.has('user') ? 'pause' : null, st: !el('settleModal').hidden && S.settleOpen ? S.settleOpen : 0, price: myPrice() };
}
function mpIdleSync() {
  if (!mpGame() || S.ended) return;
  const v = mpIdleNow(), k = `${v.idle}|${v.st}|${v.price}`;
  if (k === MP.idleSent) return;
  MP.idleSent = k; MP.sess.report(v);
}

/* ---------- 공유 시장: 한 거리에서 같은 손님을 두고 동시에 경쟁 ----------
   방장 브라우저가 거리 전체를 계산하고(engine.js S.players), 틱마다 바뀐 값을 모두에게 보낸다(mpsync.js).
   다른 사장님은 받은 상태를 그리기만 하고, 결정(가격·투자·대출·결정 창 선택 등)은 방장에게 보낸다.
   월말 결산은 다 같이: 모두 확인할 때까지 거리 시간이 멈춘다 (자리 비운 사람 때문에 판이 멈추지 않게 SETTLE_WAIT_MS가 지나면 다음 달로). 방장이 나가면 남은 사람 중 먼저 들어온 사람이 월말 백업에서 이어서 계산한다. */
const SETTLE_WAIT_MS = 90000;
// 실서버 점검용: 주소에 ?mpdebug가 있으면 멀티 상태를 콘솔에서 볼 수 있다
try { if (new URLSearchParams(location.search).has('mpdebug')) window.__mp = { MP, get MPS() { return MPS; }, get S() { return S; } }; } catch (e) { /* 무시 */ }
const MPS = { okMsg: {}, hostKey: null, tr: null, gate: null, backup: null, myOk: 0, x: {}, lastFrame: 0, lastSent: 0, spawn: [], dirty: false, room: null, fullAt: {}, needAt: 0, actId: 0, cAcc: 0, lastStepAt: 0, rankAt: 0, rank: null };
const escHtml = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const myFaceSrc = () => faceOf(profile ? profile.nick : '사장님', myFace());
const evSig = e => (e ? e.key : '');

function mpSharedBegin(r) {
  Object.assign(MPS, { room: r, myOk: 0, okMsg: {}, x: {}, spawn: [], gate: null, backup: null, lastFrame: Date.now(), fullAt: {}, rank: null });
  VIS.cust = []; VIS.queue = []; VIS.pops = []; acc = 0; pauses.clear(); speed = r.speed || 1;
  ['startScreen', 'report', 'ledger', 'eventModal', 'settleModal', 'guide'].forEach(id => el(id).hidden = true);
  el('mpCard').hidden = false; el('mpCode').textContent = MP.sess.code;
  if (MP.sess.isHost) {
    const list = (MP.view ? MP.view.players : []).map(p => ({ key: p.key, nick: p.nick, face: cleanFace(p.face) || faceFromNick(p.nick), alloc: { q: p.q, b: p.b } }));
    if (!list.some(p => p.key === mpKey())) list.unshift({ key: mpKey(), nick: meInfo().nick, face: myFace(), alloc: { ...room.alloc } });
    mpNewGame({ diff: r.diff, adv: 'analyst', contract: 'none', seed: r.seed, randomMarket: r.market === 'rand', alloc: { ...room.alloc }, noSave: true, mp: { code: MP.sess.code, name: r.name, speed: r.speed || 0, shared: true } }, list, mpKey());
    MPS.hostKey = mpKey(); MPS.tr = makeTracker();
    for (const k of S.order) if (k !== mpKey()) mpSendFull(k);
    mpBackup();
    mpSharedUI();
    toast(`'${r.name}' 시작 · 시장 ${r.seed}번, 한 거리에 ${S.order.length}명의 가게가 문을 열었다. 손님은 모두 같은 손님이다.`);
  } else {
    setS(null); MPS.hostKey = null; mpNeed(true);
    toast('방장 화면에서 거리를 여는 중…');
  }
}
function mpSharedUI() {
  VIS.cust = []; VIS.queue = []; VIS.pops = [];
  ['startScreen', 'report', 'ledger', 'guide'].forEach(id => el(id).hidden = true);
  showFront(null);
  el('mpCard').hidden = false; if (MP.sess) el('mpCode').textContent = MP.sess.code;
  hooks.news(); hooks.event(); updateHUD(); syncSpeed(); mpProgress(true); renderMpRank();
  if (S.ended) hooks.end();
}
function mpSendFull(k) { const f = makeFull(k, MPS.tr); if (f && MP.sess) MP.sess.send(f); }
function mpBackup() {
  if (!MP.sess || !S || S.client) return;
  const snap = snapshot();
  if (snap.length < 240000) MP.sess.send({ t: 'bk', snap });   // 실시간 메시지 한도(256KB) 안에서만
  mpSave();
}
function mpNeed(force) {
  const now = Date.now(); if (!MP.sess || (!force && now - MPS.needAt < 1500)) return;
  MPS.needAt = now; MP.sess.send({ t: 'need' });
}
const mpSendAct = (name, args) => { if (MP.sess) MP.sess.send({ t: 'act', name, args, id: ++MPS.actId }); };
// 사장님 화면의 결정: 엔진이 내 화면에 먼저 반영한 뒤 여기로 넘긴다
hooks.act = (name, args) => {
  if (!MP.sess || !S || !S.client) return;
  if (name === 'resolve') { MPS.resolvedKey = args[1]; MPS.resolvedAt = Date.now(); }
  if (name === 'setPrice') {
    MPS.priceHold = { v: S.me.price, until: Date.now() + 1500 };   // 방장 계산이 돌아올 때까지 슬라이더가 튀지 않게
    if (!args[1]) {   // 끄는 중: 0.25초에 한 번만
      MPS.pricePend = args;
      if (!MPS.priceTimer) MPS.priceTimer = setTimeout(() => { MPS.priceTimer = null; if (MPS.pricePend) mpSendAct('setPrice', MPS.pricePend); MPS.pricePend = null; }, 250);
      return;
    }
    clearTimeout(MPS.priceTimer); MPS.priceTimer = null; MPS.pricePend = null;
  }
  mpSendAct(name, args);
};
// 방장: 모두가 이 달 결산을 확인했나 (안 보이는 사람·끝난 가게는 기다리지 않는다)
function mpGateBlocked() {
  if (!MPS.gate) return false;
  const ps = MP.view ? MP.view.players : [];
  const here = new Set(ps.map(p => p.key)); here.add(mpKey());
  const okOf = k => k === mpKey() ? MPS.myOk : Math.max((ps.find(p => p.key === k) || {}).ok || 0, MPS.okMsg[k] || 0);
  const w = settleWaiting(MPS.gate.m, here, okOf);
  MPS.gate.wait = w;
  if (!w.length || Date.now() - MPS.gate.since > SETTLE_WAIT_MS) { MPS.gate = null; MPS.dirty = true; return false; }
  return true;
}
function mpStep(dt, now = performance.now()) {
  MPS.lastStepAt = now;
  const tickSec = SEC_DAY / TICKS, evBar = left => { if (S.event && S.event.ticksLeft != null) el('evTimer').style.width = clamp((S.event.ticksLeft - left) / TICKS * 100, 0, 100) + '%'; };
  if (S.client) {   // 다음 상태가 올 때까지 하루 진행만 부드럽게 앞으로
    const x = MPS.x, run = !S.over && !x.gate && Date.now() - MPS.lastFrame < 5000;
    const g = run ? dt * (x.speed || 1) * (x.slow || 1) : 0;
    MPS.cAcc = Math.min(tickSec * 0.98, MPS.cAcc + g);
    S.dayFrac = clamp((S.tick + MPS.cAcc / tickSec) / TICKS, 0, 1); evBar(MPS.cAcc / tickSec);
    if (MPS.priceHold && MPS.priceHold.until > Date.now()) S.me.price = MPS.priceHold.v;
    return g;
  }
  let gdt = 0;
  if (!S.over && !mpGateBlocked()) {
    const slow = alive().some(k => pv(k).event) ? 0.25 : 1;   // 누구든 결정 창이 떠 있으면 거리 전체가 천천히
    gdt = dt * speed * slow; acc += gdt;
    while (acc >= tickSec && !S.over) {
      acc -= tickSec; const g0 = S.g;
      engineTick(); MPS.dirty = true;
      if (S.g !== g0 && S.g % DPM === 0) {   // 월말: 백업을 남기고, 다 같이 결산을 확인할 때까지 멈춘다
        mpBackup();
        if (!S.over && S.g < MONTHS * DPM) { MPS.gate = { m: S.g / DPM, since: Date.now(), wait: [] }; acc = 0; break; }
      }
    }
    S.dayFrac = clamp((S.tick + acc / tickSec) / TICKS, 0, 1); evBar(acc / tickSec);
  }
  mpHostSend(now);
  return gdt;
}
function mpHostSend(now = performance.now()) {
  if (!MP.sess || !MPS.tr || !S || S.client) return;
  if (!(MPS.dirty ? now - MPS.lastSent > 150 : now - MPS.lastSent > 1000)) return;
  MPS.lastSent = now; MPS.dirty = false;
  const fr = makeFrame(MPS.tr, MPS.spawn); MPS.spawn = [];
  const slow = alive().some(k => pv(k).event) ? 0.25 : 1;
  fr.x = { speed, slow, gate: MPS.gate ? { m: MPS.gate.m, wait: MPS.gate.wait || [], left: Math.max(0, Math.ceil((SETTLE_WAIT_MS - (Date.now() - MPS.gate.since)) / 1000)) } : null };
  MPS.rank = fr.rank; MPS.rankAt = Date.now();
  MP.sess.send(fr);
  if (!el('report').hidden) renderReportRank();   // 방장 결과 화면도 보낸 값과 같은 숫자로
}
// 탭이 가려져도(requestAnimationFrame이 멈춘다) 거리는 계속 흐르게.
// 가려진 탭의 setInterval은 크롬에서 1분에 한 번까지 느려질 수 있어서, 시계는 Worker 타이머로 돌린다.
function mpBgTick() {
  if (!S || !S.players || !MP.sess) { if (MP.game && MP.sess && !S) mpNeed(); return; }
  const now = performance.now();
  if (!S.client && now - MPS.lastStepAt > 400) mpStep(Math.min(3, (now - MPS.lastStepAt) / 1000), now);
  if (document.hidden || now - lastRaf > 400) { updateHUD(); mpIdleSync(); mpStatusLine(); }   // 그림이 멈춘 동안에도(가려진 탭·창) 날짜·상태 글자를 맞춰 둔다
  if (S.client && Date.now() - MPS.lastFrame > 8000) mpNeed();
}
(() => {
  try {
    const w = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 250);'], { type: 'text/javascript' })));
    w.onmessage = mpBgTick;
  } catch (e) { setInterval(mpBgTick, 500); }
})();
function mpOnMsg(m) {
  const me = mpKey(), now = Date.now();
  if (S && S.players && !S.client) {   // 방장
    if (m.t === 'act' && typeof m.name === 'string' && S.players[m.from]) {
      const err = m.name === 'quit' ? (mpRetire(m.from), null) : mpAct(m.from, m.name, m.args);
      MPS.dirty = true;
      if (err && m.id) MP.sess.send({ t: 'ack', to: m.from, id: m.id, err: String(err).slice(0, 120) });
    } else if (m.t === 'ok' && S.players[m.from]) { MPS.okMsg[m.from] = Math.max(MPS.okMsg[m.from] || 0, Math.min(12, m.m | 0)); }
    else if (m.t === 'need' && S.players[m.from] && now - (MPS.fullAt[m.from] || 0) > 800) { MPS.fullAt[m.from] = now; mpSendFull(m.from); }
    return;
  }
  if (m.t === 'bk') { MPS.backup = typeof m.snap === 'string' ? m.snap : null; return; }
  if (m.t === 'ack') { if (m.to === me && m.err && m.err !== '지난 결정이다.') toast(m.err); return; }
  if (m.t === 'full') { if (m.to === me && m.me && m.sh) mpApplyFull(m); return; }
  if (m.t !== 'f' || !MP.game) return;
  if (!S || !S.client) return mpNeed();
  if (m.from !== MPS.hostKey) { MPS.hostKey = m.from; S.seq = 0; }   // 방장이 바뀌었다
  const o = applyFrame(S, m, me);
  MPS.x = m.x || {}; MPS.lastFrame = now; MPS.cAcc = 0;
  if (o.need) return mpNeed(true);
  if (MPS.priceHold && MPS.priceHold.until > now) S.me.price = MPS.priceHold.v;
  if (o.spawn.length) hooks.spawn(o.spawn, true);
  if (o.news) hooks.news();
  if (o.event) {
    const mine = S.event && S.event.key === MPS.resolvedKey && now - (MPS.resolvedAt || 0) < 3000;   // 방금 고른 결정 창이 잠깐 다시 뜨지 않게
    if (!mine) { hooks.event(); if (S.event) hooks.sfx?.('event'); }
  }
  if (o.banner && !S.ended) hooks.banner(o.banner);
  if (o.end) hooks.end();
  if ((MPS.x.speed || 1) !== speed) syncSpeed();
  if (o.day || o.banner || o.end) renderMpRank();
  if (!el('report').hidden) renderReportRank();   // 끝난 뒤에도 방장이 보낸 마지막 값으로 순위를 맞춘다
}
function mpApplyFull(m) {
  const first = !S || !S.client;
  setS(clientFromFull(m, mpKey()));
  MPS.hostKey = m.from; MPS.lastFrame = Date.now(); MPS.cAcc = 0;
  if (first) { VIS.cust = []; VIS.queue = []; VIS.pops = []; pauses.clear(); ['eventModal', 'settleModal'].forEach(id => el(id).hidden = true); }
  mpSharedUI();
  if (first) toast(`같은 거리에 들어왔다 · ${dateLabel(S.g)}. 손님은 모두 같은 손님이다.`);
}
// 방장이 안 보인다: 남은 사람 중 가장 먼저 들어온 사람이 월말 백업에서 이어서 계산한다
function mpHostGone(v) {
  if (!S || !S.players || !MP.sess || S.over || !S.client) return;
  const next = v.players.filter(p => !p.gone)[0];
  if (!next || next.key !== mpKey()) { toast('방장 연결이 끊겼다. 다음 방장이 이어서 계산하기를 기다리는 중…'); return; }
  if (!MPS.backup) { toast('방장이 나갔는데 이어서 계산할 백업이 없다.'); return; }
  let s; try { s = restore(MPS.backup); } catch (e) { toast('백업을 읽지 못해 이어서 계산할 수 없다.'); return; }
  setS(s);
  if (!mpTakeOver(mpKey())) { toast('백업에 내 가게가 없다.'); return; }
  MPS.tr = makeTracker(); MPS.hostKey = mpKey(); MPS.gate = null; MPS.myOk = Math.max(MPS.myOk, S.months.length); acc = 0;
  MP.sess.promote(MPS.room || { name: S.cfg.mp.name, diff: S.cfg.diff, seed: S.cfg.seed, speed: S.cfg.mp.speed });
  for (const k of S.order) if (k !== mpKey()) mpSendFull(k);
  mpSharedUI();
  toast('방장이 나가서 내가 이어서 계산한다 · 지난 월말 상태부터 다시 흐른다.');
}
function mpSharedQuit() {
  if (!S || !S.players) return;
  if (S.client) { mpSendAct('quit', []); return; }
  mpRetire(mpKey()); MPS.dirty = true; MPS.lastSent = 0; mpHostSend(); mpBackup();   // 다음 방장이 내 가게를 닫힌 채로 이어받는다
}
// 순위판: 방장이 보낸 요약 + 접속 상태
function sharedRank() {
  if (!S || !S.players) return [];
  let rows = S.client ? S.rank : MPS.rank;
  if (!S.client && (!rows || Date.now() - MPS.rankAt > 700)) { rows = MPS.rank = publicRows(); MPS.rankAt = Date.now(); }
  const pres = new Map((MP.view ? MP.view.players : []).map(p => [p.key, p]));
  return rankRows((rows || []).map((r, i) => {
    const p = pres.get(r.key), quit = r.ended === 'quit';
    return { ...r, joinedAt: p ? p.joinedAt : 1e15 + i, me: r.key === mpKey(), quit, gone: quit, phase: r.ended && !quit ? 'done' : 'play', ended: quit ? null : r.ended, g: S.g,
      idle: r.key === mpKey() ? null : !p ? 'away' : p.idle, st: p ? p.st : null };
  }));
}
// 순위판 아래 한 줄: 월말 결산 대기 · 방장 연결
function mpStatusLine() {
  const box = el('mpSpread'); let t = '';
  if (S && S.client && Date.now() - MPS.lastFrame > 5000) t = '방장 연결을 기다리는 중… 잠시 뒤에도 그대로면 방장이 나간 것일 수 있다.';
  else {
    const gt = S && S.client ? MPS.x.gate : MPS.gate ? { m: MPS.gate.m, wait: MPS.gate.wait || [], left: Math.max(0, Math.ceil((SETTLE_WAIT_MS - (Date.now() - MPS.gate.since)) / 1000)) } : null;
    if (gt) {
      const names = (gt.wait || []).filter(k => k !== mpKey()).map(k => (S.players[k] && S.players[k].nick) || '사장님');
      const meWait = (gt.wait || []).includes(mpKey());
      t = `${gt.m}월 결산 · ` + (meWait ? '결산을 확인하면 다음 달로 넘어간다' : names.length ? `${names.join(', ')} 확인 기다리는 중` : '곧 다음 달') + ` · 최대 ${gt.left}초`;
    }
  }
  box.hidden = !t; box.textContent = t;
}

/* ---------- 게임 중 기권하고 나가기 (두 번 눌러야 나간다) ---------- */
let quitArmed = 0;
el('mpQuit').addEventListener('click', async () => {
  if (Date.now() - quitArmed > 3000) { quitArmed = Date.now(); el('mpQuit').classList.add('armed'); el('mpQuit').textContent = '한 번 더 누르면 기권한다'; setTimeout(() => { el('mpQuit').classList.remove('armed'); el('mpQuit').textContent = '기권하고 나가기'; }, 3000); return; }
  quitArmed = 0; el('mpQuit').classList.remove('armed'); el('mpQuit').textContent = '기권하고 나가기';
  if (S && S.players) mpSharedQuit();
  pauses.add('end'); await mpEnd(); el('report').hidden = true;
  showFront('lobbyScreen'); renderLobby(); toast('기권했다. 다른 사장님 순위판에는 \'나감\'으로 남는다.');
});

/* ---------- 다시 들어오기 (새로고침·연결 끊김) ----------
   멀티 판은 하루마다·결산 때·페이지를 닫을 때 이 브라우저에 저장한다 (게임 상태 + 방 코드 + 내 key).
   로비에서 '다시 들어가기'를 누르면 같은 key로 그 방에 돌아가서, 다른 사람 순위판에서도 같은 사람으로 이어진다. */
// 탭마다 따로 저장한다 (같은 브라우저 탭 두 개로 대결해도 서로 덮어쓰지 않게): localStorage 'capi.mpSave.<key>'
// 이 탭이 어느 판이었는지는 sessionStorage에 남겨서, 새로고침하면 그 판을 고른다. 브라우저를 다시 열었으면 가장 최근 판.
const MP_SAVE = 'capi.mpSave.', MP_SAVE_TAB = 'capi.mpTab', MP_SAVE_TTL = 3 * 3600 * 1000;
function mpSave() {
  if (!mpGame() || S.ended || !MP.sess.me) return;
  try {
    const known = (MP.view ? MP.view.rank : []).filter(p => !p.me).map(({ key, nick, face, joinedAt, phase, g, m, value, ended, grade }) => ({ key, nick, face, joinedAt, phase, g, m, value, ended, grade }));
    const snap = S.client ? JSON.stringify({ client: true, S: { g: S.g } }) : snapshot();   // 공유 시장 사장님은 방장에게서 다시 받는다
    localStorage.setItem(MP_SAVE + mpKey(), JSON.stringify({ v: 1, at: Date.now(), code: MP.sess.code, key: mpKey(), me: MP.sess.me, known, snap, shared: !!S.players, room: MPS.room }));
    sessionStorage.setItem(MP_SAVE_TAB, mpKey());
  } catch (e) { /* 저장소를 못 쓰면 건너뛴다 */ }
}
function mpSaveKeys() { try { return Object.keys(localStorage).filter(k => k.startsWith(MP_SAVE)); } catch (e) { return []; } }
function mpSaveClear(key = mpKey()) { try { localStorage.removeItem(MP_SAVE + key); if (sessionStorage.getItem(MP_SAVE_TAB) === key) sessionStorage.removeItem(MP_SAVE_TAB); } catch (e) { /* 무시 */ } }
function mpSaveRead(k) {
  try {
    const o = JSON.parse(localStorage.getItem(k) || 'null');
    if (!o || o.v !== 1 || !o.code || !o.key || !o.snap || Date.now() - o.at > MP_SAVE_TTL) { localStorage.removeItem(k); return null; }
    return o;
  } catch (e) { return null; }
}
function mpSaveInfo() {
  let tab = null; try { tab = sessionStorage.getItem(MP_SAVE_TAB); } catch (e) { /* 없음 */ }
  if (tab) { const o = mpSaveRead(MP_SAVE + tab); if (o) return o; }
  // 이 탭 기록이 없으면 가장 최근 판 (지금 다른 탭이 쓰고 있는 판은 하루 안에 다시 저장되므로 10초 넘게 멈춘 것만)
  const all = mpSaveKeys().map(mpSaveRead).filter(o => o && Date.now() - o.at > 10000).sort((a, b) => b.at - a.at);
  return all[0] || null;
}
function renderMpResume() {
  const o = MP.mode && !MP.sess ? mpSaveInfo() : null, box = el('mpResumeBox');
  box.hidden = !o; if (!o) return;
  let g = 0; try { g = JSON.parse(o.snap).S.g; } catch (e) { /* 날짜 없이 */ }
  const ago = Math.max(0, Math.round((Date.now() - o.at) / 60000));
  el('mpResumeInfo').textContent = `방 ${o.code} · ${dateLabel(g)} · ${ago < 1 ? '방금' : ago + '분 전'} 저장. 다른 사장님들이 아직 그 방에 있으면 같은 순위판으로 돌아간다.`;
}
el('mpResumeDrop').addEventListener('click', () => { const o = mpSaveInfo(); if (o) mpSaveClear(o.key); renderMpResume(); });
el('mpResumeGo').addEventListener('click', async () => {
  const o = mpSaveInfo(); if (!o || MP.busy) return renderMpResume();
  MP.busy = true; el('mpResumeGo').disabled = true;
  let sess = null;
  try {
    if (o.shared) { sess = await mpResumeShared(o); return; }
    let s; try { s = restore(o.snap); } catch (e) { mpSaveClear(o.key); renderMpResume(); throw new Error('저장된 판을 읽지 못해 지웠다.'); }
    await stopLobbyWatch();
    useMpKey(o.key);
    sess = newSession(await mpTransport());
    await sess.rejoin(o.code, o.me, o.known || []);
    MP.sess = sess; MP.view = sess.view(); MP.game = true; gate = null;
    setS(s);
    VIS.cust = []; VIS.queue = []; VIS.pops = []; acc = 0;
    pauses.clear(); if (!S.settleOpen) pauses.add('user'); speed = S.uiSpeed || 1; syncSpeed();
    showFront(null);
    ['report', 'ledger', 'eventModal', 'settleModal', 'guide'].forEach(id => el(id).hidden = true);
    hooks.news(); hooks.event(); updateHUD();
    if (S.settleOpen && S.months[S.settleOpen - 1]) hooks.banner(S.months[S.settleOpen - 1]);
    el('mpCard').hidden = false; el('mpCode').textContent = o.code;
    mpProgress(true); renderMpRank();
    toast(`방 ${o.code}에 다시 들어왔다 · ${dateLabel(S.g)}. 준비되면 Space로 시간을 흐르게 하자.`);
  } catch (e) {   // 저장은 남겨 둔다 (연결이 잠깐 안 된 것일 수 있다)
    toast(e.message || '다시 들어가지 못했다.');
    if (sess) await sess.leave();
    if (MP.sess === sess) { MP.sess = null; MP.view = null; MP.game = false; }
  }
  finally { MP.busy = false; el('mpResumeGo').disabled = false; renderMpResume(); }
});

// 공유 시장 다시 들어가기: 방장이 있으면 사장님으로 돌아가 상태를 다시 받고, 아무도 계산하고 있지 않으면 내 저장(방장이었을 때)에서 이어서 계산한다
async function mpResumeShared(o) {
  await stopLobbyWatch();
  useMpKey(o.key);
  const sess = newSession(await mpTransport());
  const me = { ...o.me, host: false }; delete me.room;
  await sess.rejoin(o.code, me, o.known || []);
  MP.sess = sess; MP.view = sess.view(); MP.game = true; gate = null;
  Object.assign(MPS, { room: o.room, myOk: me.ok || 0, okMsg: {}, x: {}, spawn: [], gate: null, backup: null, lastFrame: Date.now(), fullAt: {}, rank: null, hostKey: null, tr: null });
  let full = null; try { full = JSON.parse(o.snap).client ? null : o.snap; } catch (e) { full = null; }
  if (!sess.view().host && full) {
    setS(restore(full));
    if (!mpTakeOver(o.key)) throw new Error('저장된 판에 내 가게가 없다.');
    MPS.tr = makeTracker(); MPS.hostKey = o.key; acc = 0; speed = S.uiSpeed || 1;
    sess.promote(o.room || { name: S.cfg.mp.name, diff: S.cfg.diff, seed: S.cfg.seed, speed: S.cfg.mp.speed });
    for (const k of S.order) if (k !== o.key) mpSendFull(k);
    mpSharedUI();
    toast(`방 ${o.code}에 다시 들어왔다 · 아무도 계산하고 있지 않아 내가 이어서 계산한다.`);
  } else {
    setS(null); showFront(null);
    ['report', 'ledger', 'eventModal', 'settleModal', 'guide'].forEach(id => el(id).hidden = true);
    el('mpCard').hidden = false; el('mpCode').textContent = o.code;
    mpNeed(true);
    toast(`방 ${o.code}에 다시 들어왔다 · 방장에게서 거리 상태를 받는 중…`);
  }
  return sess;
}
el('rpMpLeave').addEventListener('click', async () => { el('report').hidden = true; await mpEnd(); showFront('lobbyScreen'); renderLobby(); });
mpSetup();

// 처음 화면: 저장된 닉네임이 있으면 '다시 왔군요', 없으면 닉네임 입력
syncProfileUI(); renderEntry(false);

/* ---------- 브금·효과음 (Capi-Rogue-final 방식: 경기 국면별 BGM + 클릭/다음 효과음) ---------- */
const AUDIO_FILES = {
  bgm: {
    menu: 'audio/bgm_main.mp3',
    boom: 'audio/bgm_boom.mp3',
    growth: 'audio/bgm_growth.mp3',
    stable: 'audio/bgm_stable.mp3',
    contraction: 'audio/bgm_contraction.mp3',
    recession: 'audio/bgm_recession.mp3',
    tension: 'audio/bgm_tension.mp3',
    decision: 'audio/bgm_decision.mp3',
  },
  sfx: {
    click: 'audio/sfx_click.mp3',
    next: 'audio/sfx_next.mp3',
  },
};
const PHASE_BGM = ['boom', 'growth', 'stable', 'contraction', 'recession'];
const SND = { master: 0.5, bgmOn: true, sfxOn: true, coinOn: true, autoSlow: true, ...(store('capi.audio') || {}) };
let bgmEl = null, bgmKey = null, unlocked = false;
const bgmVol = () => SND.master * (pauses.has('user') || pauses.has('hidden') ? 0.35 : 1);

function playBGM(key) {
  if (!SND.bgmOn || !unlocked) { bgmKey = key; return; }
  if (bgmEl && bgmKey === key && !bgmEl.paused) return;
  if (bgmEl) { bgmEl.pause(); bgmEl = null; }
  const src = AUDIO_FILES.bgm[key];
  if (!src) return;
  bgmEl = new Audio(src); bgmEl.loop = true; bgmEl.volume = bgmVol(); bgmKey = key;
  bgmEl.play().catch(() => {});
}
function stopBGM() { if (bgmEl) { bgmEl.pause(); bgmEl = null; } }
function playSFX(key) {
  if (!SND.sfxOn || !unlocked) return;
  const src = AUDIO_FILES.sfx[key]; if (!src) return;
  const a = new Audio(src); a.volume = Math.min(1, SND.master * 0.9); a.play().catch(() => {});
}
// 합성 효과음: 파일 없이 Web Audio로 만든다 (구매·공세·새 가게·폐업·충격·이벤트·클리어·파산)
// 음표: [주파수, 시작(초), 길이(초), 파형, 음량, 끝 주파수(선택)]
const SYNTH = {
  sparkle:  { notes: [[1319, 0, 0.08, 'triangle', 0.05], [1760, 0.07, 0.08, 'triangle', 0.05], [2093, 0.14, 0.16, 'triangle', 0.05]] },
  switch:   { gap: 0.3, notes: [[1800, 0, 0.025, 'square', 0.04], [900, 0.03, 0.04, 'square', 0.03]] },   // 전등 스위치 딸깍
  coin:     { gap: 0.45, notes: [[1047, 0, 0.07, 'triangle', 0.03], [1568, 0.05, 0.1, 'triangle', 0.025]] },   // 손님이 몰려도 0.45초에 한 번까지, 부드러운 삼각파
  attack:   { notes: [[523, 0, 0.16, 'sawtooth', 0.07, 392], [523, 0.2, 0.16, 'sawtooth', 0.07, 392], [523, 0.4, 0.22, 'sawtooth', 0.07, 349]] },
  open:     { notes: [[784, 0, 0.18, 'triangle', 0.12], [659, 0.18, 0.28, 'triangle', 0.12]] },
  close:    { notes: [[392, 0, 0.14, 'triangle', 0.1], [523, 0.13, 0.14, 'triangle', 0.1], [784, 0.26, 0.24, 'triangle', 0.1]] },
  shock:    { notes: [[110, 0, 0.35, 'sine', 0.12, 70], [330, 0.05, 0.2, 'triangle', 0.08], [247, 0.25, 0.3, 'triangle', 0.08]] },
  event:    { notes: [[660, 0, 0.1, 'triangle', 0.1], [880, 0.11, 0.16, 'triangle', 0.1]] },
  clear:    { notes: [[523, 0, 0.14, 'square', 0.06], [659, 0.14, 0.14, 'square', 0.06], [784, 0.28, 0.14, 'square', 0.06], [1047, 0.42, 0.45, 'square', 0.06]] },
  taunt:    { gap: 0.6, notes: [[880, 0, 0.06, 'square', 0.035], [1175, 0.07, 0.09, 'square', 0.035]] },
  bankrupt: { notes: [[392, 0, 0.25, 'sawtooth', 0.06], [349, 0.25, 0.25, 'sawtooth', 0.06], [311, 0.5, 0.25, 'sawtooth', 0.06], [262, 0.75, 0.7, 'sawtooth', 0.06, 196]] },
};
let actx = null; const synthLast = {};
function playSynth(key) {
  const def = SYNTH[key];
  if (!def || !SND.sfxOn || !unlocked || (key === 'coin' && !SND.coinOn)) return;
  try {
    if (!actx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; actx = new AC(); }
    if (actx.state === 'suspended') actx.resume();
    const now = actx.currentTime;
    if (def.gap && now - (synthLast[key] ?? -9) < def.gap) return;   // 손님이 몰려도 동전 소리는 겹치지 않게
    synthLast[key] = now;
    for (const [f, t, d, type, v, f2] of def.notes) {
      const o = actx.createOscillator(), g = actx.createGain(), t0 = now + t;
      o.type = type; o.frequency.setValueAtTime(f, t0);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v * SND.master * 2), t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      o.connect(g).connect(actx.destination); o.start(t0); o.stop(t0 + d + 0.02);
    }
  } catch (e) { /* 소리를 못 내도 게임은 계속 */ }
}
hooks.sfx = playSynth;
// 지금 화면 상황에 맞는 BGM: 시작·결과 화면 / 결산 / 이벤트·경쟁사 공세 / 경기 국면
function desiredBgm() {
  if (!S || !el('startScreen').hidden || !el('report').hidden || frontOpen()) return 'menu';
  if (!el('settleModal').hidden) return 'decision';
  if (S.event || S.rivals.some(r => r.attackLeft > 0)) return 'tension';
  return PHASE_BGM[S.phase] || 'stable';
}
function syncBgm() {
  if (!SND.bgmOn) { stopBGM(); return; }
  playBGM(desiredBgm());
  if (bgmEl) bgmEl.volume = bgmVol();
}
function saveSnd() { store('capi.audio', { master: SND.master, bgmOn: SND.bgmOn, sfxOn: SND.sfxOn, coinOn: SND.coinOn, autoSlow: SND.autoSlow }); }

// 브라우저는 첫 클릭 전 소리 재생을 막는다 → 첫 입력 때 켠다
const unlockAudio = () => { if (unlocked) return; unlocked = true; syncBgm(); };
window.addEventListener('pointerdown', unlockAudio, { capture: true });
window.addEventListener('keydown', unlockAudio, { capture: true });

// 버튼 효과음: 진행 버튼은 '다음', 나머지는 '클릭'
const NEXT_BUTTONS = new Set(['btnStart', 'stOk', 'rpRetry', 'rpRandom', 'guideOk', 'entryGo', 'modeSolo', 'modeMulti', 'rmCreate', 'joinGo']);
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || b.disabled || b.closest('#soundPanel')) return;
  playSFX(NEXT_BUTTONS.has(b.id) ? 'next' : 'click');
}, true);

// 소리 설정 패널
(() => {
  const btn = el('btnSound'), panel = el('soundPanel');
  const sync = () => {
    el('sndBgm').checked = SND.bgmOn; el('sndSfx').checked = SND.sfxOn; el('sndCoin').checked = SND.coinOn; el('sndCoin').disabled = !SND.sfxOn; el('optAutoSlow').checked = SND.autoSlow;
    el('sndVol').value = Math.round(SND.master * 100); el('sndVolLabel').textContent = Math.round(SND.master * 100) + '%';
    btn.textContent = SND.bgmOn || SND.sfxOn ? '설정' : '설정 · 음소거';
  };
  btn.addEventListener('click', () => { const open = panel.hidden; panel.hidden = !open; btn.setAttribute('aria-expanded', String(open)); });
  document.addEventListener('click', e => { if (!panel.hidden && !e.target.closest('.sound-wrap')) { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); } });
  el('sndBgm').addEventListener('change', e => { SND.bgmOn = e.target.checked; saveSnd(); sync(); syncBgm(); });
  el('sndSfx').addEventListener('change', e => { SND.sfxOn = e.target.checked; saveSnd(); sync(); });
  el('sndCoin').addEventListener('change', e => { SND.coinOn = e.target.checked; saveSnd(); sync(); });
  el('optAutoSlow').addEventListener('change', e => { SND.autoSlow = e.target.checked; saveSnd(); sync(); });
  el('sndVol').addEventListener('input', e => { SND.master = +e.target.value / 100; saveSnd(); sync(); if (bgmEl) bgmEl.volume = bgmVol(); });
  sync();
})();

/* ---------- 루프 ---------- */
let last = performance.now();
let lastRaf = 0;
function frame(now) {
  lastRaf = now;
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  let gdt = 0;
  if (S && S.players) gdt = mpStep(dt, now);
  else if (S && !S.ended && !isPaused()) {
    const slow = S.event && S.event.ticksLeft != null ? 0.25 : 1;
    gdt = dt * speed * slow;
    acc += gdt;
    const tickSec = SEC_DAY / TICKS;
    while (acc >= tickSec && !S.ended && !isPaused()) { acc -= tickSec; engineTick(); }
    S.dayFrac = clamp((S.tick + acc / tickSec) / TICKS, 0, 1);
    if (S.event && S.event.ticksLeft != null) el('evTimer').style.width = clamp((S.event.ticksLeft - acc / tickSec) / TICKS * 100, 0, 100) + '%';
  }
  updateVisual(gdt, dt);
  draw();
  hudT += dt; if (hudT > 0.12) { hudT = 0; updateHUD(); syncBgm(); gateTick(); mpIdleSync(); if (S && S.players && MP.sess) { mpStatusLine(); if ((rankT += 1) % 6 === 0) renderMpRank(); } }
  requestAnimationFrame(frame);
}
syncSpeed();
requestAnimationFrame(frame);

