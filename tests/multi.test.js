import test from 'node:test';
import assert from 'node:assert/strict';
import { RoomSession, localTransport, roomView, rankRows, waitingFor, startCheck, lobbyRooms, watchLobby, cleanRoom, cleanPlayer, cleanFace, faceFromNick, FACE_N, TAUNTS, TAUNT_GAP_MS, tauntChoices, tauntText, makeCode, codeOk } from '../src/multi.js';
import { simulate, companyValue, evaluate, newGame, engineTick, setS, S } from '../src/engine.js';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (fn, ms = 3000) => { const t0 = Date.now(); while (!fn()) { if (Date.now() - t0 > ms) throw new Error('timeout'); await sleep(20); } };

test('방 코드: 6자리, 헷갈리는 글자(O·0·I·1) 없음', () => {
  for (let i = 0; i < 200; i++) { const c = makeCode(); assert.ok(codeOk(c)); assert.doesNotMatch(c, /[O0I1]/); }
  assert.ok(!codeOk('abc123')); assert.ok(!codeOk('ABC12'));
});

test('받은 방 설정은 모양을 맞춘다 (이상한 값은 기본값으로)', () => {
  const r = cleanRoom({ name: '<b>아주아주아주아주아주아주 긴 이름</b>', max: 99, diff: 'god', market: 'x', seed: -5, phase: 'hack' });
  assert.equal(r.name.length, 16); assert.equal(r.max, 4); assert.equal(r.diff, 'basic'); assert.equal(r.market, 'rand'); assert.equal(r.seed, 1024); assert.equal(r.phase, 'wait');
});

test('방장이 먼저, 그다음 들어온 순서. 방장이 둘이면 먼저 연 쪽', () => {
  const room = { name: '방', max: 4, diff: 'basic', market: 'num', seed: 77 };
  const v = roomView({
    b: { nick: '도현', joinedAt: 30 }, a: { nick: '민지', joinedAt: 20 },
    h: { nick: '방장', host: true, joinedAt: 10, room }, h2: { nick: '가짜', host: true, joinedAt: 40, room },
  }, 'a');
  assert.equal(v.host.key, 'h'); assert.deepEqual(v.players.map(p => p.key), ['h', 'a', 'b']);
  assert.ok(v.players[1].me); assert.equal(v.room.seed, 77);
});

test('시작 조건: 2명 이상, 모두 준비', () => {
  assert.equal(startCheck([{ ready: true }], 4).ok, false);
  assert.equal(startCheck([{ ready: true }, { ready: false }], 4).ok, false);
  assert.equal(startCheck([{ ready: true }, { ready: true }], 4).ok, true);
});

test('순위: 파산한 가게는 아래, 나머지는 기업가치 순. 시작 전 참가자는 빠진다', () => {
  const r = rankRows([
    { key: 'a', phase: 'play', value: 3000, joinedAt: 1 }, { key: 'b', phase: 'done', value: 9000, ended: 'bankrupt', joinedAt: 2 },
    { key: 'c', phase: 'done', value: 5000, ended: 'clear', joinedAt: 3 }, { key: 'd', phase: 'wait', value: 99999, joinedAt: 4 },
  ]);
  assert.deepEqual(r.map(p => p.key), ['c', 'a', 'b']); assert.deepEqual(r.map(p => p.rank), [1, 2, 3]);
});

test('월말 대기: 아직 그 달 말에 닿지 않은 사람만 기다린다 (파산·나감·나 자신은 빼고)', () => {
  const ps = [
    { key: 'me', phase: 'play', m: 2 }, { key: 'slow', phase: 'play', m: 1 }, { key: 'fast', phase: 'play', m: 3 },
    { key: 'dead', phase: 'done', ended: 'bankrupt', m: 1 }, { key: 'left', phase: 'play', m: 0, gone: true },
  ];
  assert.deepEqual(waitingFor(ps, 2, 'me').map(p => p.key), ['slow']);
  assert.deepEqual(waitingFor(ps, 1, 'me').map(p => p.key), []);
});

test('공개 방 목록: 기다리는 방만, 코드가 맞는 것만', () => {
  const rooms = lobbyRooms({
    ABCDEF: { code: 'ABCDEF', name: '경제반', max: 4, diff: 'hard', hostNick: '민지', n: 2 },
    ZZZZZZ: { code: 'ZZZZZZ', name: '시작함', max: 4, phase: 'play' },
    BADKEY: { code: 'QQQQQQ', name: '위조' },
  });
  assert.equal(rooms.length, 1); assert.equal(rooms[0].code, 'ABCDEF'); assert.equal(rooms[0].n, 2);
});

test('판 중간 기업가치는 끝났을 때 evaluate()의 기업가치와 같은 식이다', () => {
  newGame({ diff: 'basic', contract: 'none', adv: 'analyst', alloc: { q: 5, b: 5 }, seed: 3131, baseline: false, noSave: true });
  const v0 = companyValue();
  assert.equal(v0.value, S.startCash);   // 시작할 땐 순자산 = 시작 자금
  let guard = 0; while (!S.ended && guard++ < 10000) { if (S.event) S.event = null; engineTick(); }
  assert.equal(companyValue().value, evaluate().value);
  setS(null);
});

// ---------- 방 세션: 같은 프로세스의 BroadcastChannel로 여러 사람을 흉내 낸다 ----------
function player(key, extra = {}) {
  const log = { starts: [], closed: [], views: [] };
  const s = new RoomSession({ transport: localTransport({ beat: 100, ttl: 400 }), key, hostGraceMs: 300,
    onStart: r => log.starts.push(r), onClosed: m => log.closed.push(m), onChange: v => { log.views.push(v); }, ...extra });
  return { s, log, me: { nick: key, q: 5, b: 5, ready: false } };
}

test('방 만들기 → 코드로 참가 → 모두 준비 → 시작하면 모두 같은 시장 번호', async () => {
  const code = makeCode();
  const H = player('host'), A = player('amy'), B = player('ben');
  await H.s.create({ code, name: '테스트', max: 3, diff: 'hard', market: 'rand', seed: 1, pub: true }, H.me);
  await A.s.join(code, A.me); await B.s.join(code, B.me);
  await until(() => H.s.view().players.length === 3);
  assert.equal(H.s.view().room.diff, 'hard');
  assert.equal(startCheck(H.s.view().players, 3).ok, false);
  H.s.report({ ready: true }, true); A.s.report({ ready: true }, true); B.s.report({ ready: true }, true);
  await until(() => startCheck(H.s.view().players, 3).ok);
  H.s.start(48213);
  await until(() => A.log.starts.length && B.log.starts.length);
  assert.equal(H.log.starts[0].seed, 48213); assert.equal(A.log.starts[0].seed, 48213); assert.equal(B.log.starts[0].seed, 48213);
  assert.equal(A.log.starts[0].diff, 'hard');

  // 진행 보고 → 순위판·월말 대기
  H.s.report({ phase: 'play', m: 2, value: 4000 }, true); A.s.report({ phase: 'play', m: 1, value: 5000 }, true); B.s.report({ phase: 'play', m: 2, value: 3000 }, true);
  await until(() => H.s.view().rank.length === 3 && H.s.view().rank[0].key === 'amy');
  assert.deepEqual(waitingFor(H.s.view().players, 2, 'host').map(p => p.key), ['amy']);

  // 시작한 방에는 못 들어온다
  const L = player('late');
  await assert.rejects(L.s.join(code, L.me), /이미 게임을 시작/);

  // 누가 나가도 순위판에는 '나감'으로 남는다
  await B.s.leave();
  await until(() => H.s.view().rank.find(p => p.key === 'ben')?.gone === true);
  await Promise.all([H.s.leave(), A.s.leave()]);
});

test('없는 코드·가득 찬 방은 못 들어간다', async () => {
  const X = player('x');
  await assert.rejects(X.s.join('NOROOM', X.me), /찾지 못했다/);
  const code = makeCode(), H = player('h2'), A = player('a2'), B = player('b2');
  await H.s.create({ code, name: '둘방', max: 2, diff: 'basic', market: 'num', seed: 5, pub: false }, H.me);
  await A.s.join(code, A.me);
  await until(() => B.s.view && H.s.view().players.length === 2);
  await assert.rejects(B.s.join(code, B.me), /가득/);
  await Promise.all([H.s.leave(), A.s.leave()]);
});

test('시작 전에 방장이 나가면 방이 닫힌다', async () => {
  const code = makeCode(), H = player('h3'), A = player('a3');
  await H.s.create({ code, name: '닫힘', max: 4, diff: 'basic', market: 'rand', seed: 1, pub: false }, H.me);
  await A.s.join(code, A.me);
  await H.s.leave();
  await until(() => A.log.closed.length === 1);
  assert.match(A.log.closed[0], /방장/);
});

test('공개 방은 로비 목록에 보이고, 시작하면 목록에서 빠진다', async () => {
  const code = makeCode(), H = player('h4');
  let rooms = [];
  const w = watchLobby(localTransport({ beat: 100, ttl: 400 }), 'watcher', r => { rooms = r; });
  await H.s.create({ code, name: '공개방', max: 4, diff: 'basic', market: 'rand', seed: 1, pub: true }, H.me);
  await until(() => rooms.some(r => r.code === code));
  H.s.start(999);
  await until(() => !rooms.some(r => r.code === code));
  await Promise.all([H.s.leave(), w.leave()]);
});

// ---------- 프로필 사진 · 도발 한마디 ----------
test('프로필 사진: 번호 다섯 개만 받고, 범위를 벗어나면 버린다. 기본은 닉네임으로 정해진다', () => {
  assert.deepEqual(cleanFace([7, 5, 5, 3, 5]), [7, 5, 5, 3, 5]);
  assert.equal(cleanFace([8, 0, 0, 0, 0]), null); assert.equal(cleanFace([0, 0, 0, 0]), null);
  assert.equal(cleanFace(['<img>', 0, 0, 0, 0]), null); assert.equal(cleanFace('data:image/png;base64,AAAA'), null);
  const f = faceFromNick('민지');
  assert.deepEqual(f, faceFromNick('민지')); assert.ok(cleanFace(f)); assert.equal(f[4], 0); assert.equal(f.length, FACE_N.length);
  assert.equal(cleanPlayer('a', { nick: 'x', face: [1, 2, 3, 3, 9] }).face, null);
  assert.deepEqual(cleanPlayer('a', { nick: 'x', face: [1, 2, 3, 3, 4] }).face, [1, 2, 3, 3, 4]);
});

test('한마디: 목록에 없는 말·대상 없는 콕 집기는 받지 않는다 (남이 보낸 글자를 그대로 띄우지 않는다)', () => {
  assert.equal(cleanPlayer('a', { nick: 'x', say: { n: 1, id: 'p_down' } }).say.id, 'p_down');
  assert.equal(cleanPlayer('a', { nick: 'x', say: { n: 1, id: 'hack', t: '<script>' } }).say, null);
  assert.equal(cleanPlayer('a', { nick: 'x', say: { n: 1, id: 'toString' } }).say, null);
  assert.equal(cleanPlayer('a', { nick: 'x', say: { n: 1, id: 't_steal' } }).say, null);
  assert.equal(cleanPlayer('a', { nick: 'x', say: { n: 2, id: 't_steal', to: 'b' } }).say.to, 'b');
  assert.equal(tauntText('t_steal', '민지'), '민지 사장님 가게 손님, 제가 모셔갈게요');
  assert.equal(tauntText('t_steal', null), null);
});

test('한마디 고르기: 불황엔 "값 좀 내려볼까", 1등은 여유, 꼴찌는 역전, 콕 집으면 그 사람에게', () => {
  const ids = c => tauntChoices(c).map(o => o.id);
  assert.ok(ids({ where: 'game', phase: 4, rank: 2, n: 3 }).includes('p_down'));
  assert.ok(ids({ where: 'game', phase: 0, rank: 2, n: 3 }).includes('p_up'));
  assert.ok(!ids({ where: 'game', phase: 0, rank: 2, n: 3 }).includes('p_down'));
  assert.ok(ids({ where: 'game', phase: 2, rank: 1, n: 3 }).includes('k_top'));
  assert.ok(ids({ where: 'game', phase: 2, rank: 3, n: 3 }).includes('k_back'));
  assert.ok(ids({ where: 'gate', phase: 2, rank: 2, n: 3 }).includes('g_hurry'));
  assert.ok(ids({ where: 'room', b: 8 }).includes('r_brand'));
  assert.ok(ids({ where: 'done', ended: 'bankrupt' }).includes('d_bank'));
  const chase = tauntChoices({ where: 'game', phase: 2, rank: 2, n: 3, above: 'top' }).find(o => o.id === 'k_chase');
  assert.equal(chase.to, 'top');
  const aimed = tauntChoices({ where: 'game', phase: 3, rank: 2, n: 3, target: 'b' });
  assert.ok(aimed.length <= 6 && aimed.every(o => o.to === 'b' || o.id === 'k_chase'));
  for (const c of [{ where: 'game' }, { where: 'room' }, { where: 'done' }, { where: 'gate', target: 'z' }]) for (const o of tauntChoices(c)) assert.ok(tauntText(o.id, o.to ? 'X' : null), o.id);
  assert.ok(Object.values(TAUNTS).every(t => [...t].length <= 30));
});

test('한마디 주고받기: 새로 한 말만 전해지고, 3초에 한 번까지', async () => {
  const code = makeCode();
  const heard = [];
  const H = player('host'), A = player('amy', { onSay: m => heard.push(m) });
  await H.s.create({ code, name: '말', max: 3, diff: 'basic', market: 'rand', seed: 1, pub: false }, { ...H.me, say: { n: 9, id: 'r_hi' } });
  await A.s.join(code, A.me);
  await until(() => A.s.view().players.length === 2);
  await new Promise(r => setTimeout(r, 250));
  assert.equal(heard.length, 0);   // 들어오기 전에 한 말은 띄우지 않는다
  assert.equal(H.s.say('p_down'), true);
  assert.equal(H.s.say('p_up'), false);   // 3초 안에 또 보내면 막힌다
  assert.ok(H.s.sayWait() > 0 && H.s.sayWait() <= TAUNT_GAP_MS);
  await until(() => heard.length === 1);
  assert.equal(heard[0].id, 'p_down'); assert.equal(heard[0].from.key, 'host'); assert.equal(heard[0].toMe, false);
  assert.equal(H.s.say('t_steal', 'amy', Date.now() + TAUNT_GAP_MS + 10), true);
  await until(() => heard.length === 2);
  assert.equal(heard[1].toMe, true);
  assert.equal(H.s.say('nope', null, Date.now() + 99999), false);
  await new Promise(r => setTimeout(r, 300));
  assert.equal(heard.length, 2);   // 같은 말이 presence로 다시 와도 한 번만
  await Promise.all([H.s.leave(), A.s.leave()]);
});

test('순위: 끝내지 않고 나간 사람은 끝까지 한 사람 아래, 파산보다는 위', () => {
  const r = rankRows([
    { key: 'left', phase: 'play', value: 9000, gone: true, joinedAt: 1 },
    { key: 'fin', phase: 'done', value: 2000, ended: 'clear', joinedAt: 2 },
    { key: 'bank', phase: 'done', value: 9999, ended: 'bankrupt', joinedAt: 3 },
    { key: 'finGone', phase: 'done', value: 3000, ended: 'clear', gone: true, joinedAt: 4 },
  ]);
  assert.deepEqual(r.map(p => p.key), ['finGone', 'fin', 'left', 'bank']);
});

test('가격 비교 입소문: 다른 사장님 평균보다 싸면 손님 +, 비싸면 −, 최대 ±6%. 나간·끝난 사람은 뺀다', async () => {
  const { rumor, RUMOR_MAX } = await import('../src/multi.js');
  const ps = [{ key: 'me', phase: 'play', price: 10000 }, { key: 'a', phase: 'play', price: 11000 }, { key: 'b', phase: 'play', price: 11000 }, { key: 'gone', phase: 'play', price: 5000, gone: true }, { key: 'done', phase: 'done', price: 5000, ended: 'clear' }];
  const r = rumor(10000, ps, 'me');
  assert.equal(r.n, 2); assert.equal(r.avg, 11000); assert.ok(r.mul > 1 && r.mul <= 1 + RUMOR_MAX);
  assert.ok(Math.abs(r.mul - (1 + (1000 / 11000) * 0.5)) < 0.002);
  assert.equal(rumor(20000, ps, 'me').mul, 1 - RUMOR_MAX);
  assert.equal(rumor(11000, ps, 'me').mul, 1);
  assert.equal(rumor(10000, [{ key: 'me', phase: 'play', price: 10000 }], 'me').mul, 1);   // 혼자면 영향 없음
});

test('방 배속·정지·결산 중·판매가는 모양을 맞춰 받는다', async () => {
  const { cleanRoom: cr, rankSpread } = await import('../src/multi.js');
  assert.equal(cr({ speed: 4 }).speed, 4); assert.equal(cr({ speed: 3 }).speed, 0); assert.equal(cr({}).speed, 0);
  const p = cleanPlayer('a', { nick: 'x', price: 9800, idle: 'away', st: 3 });
  assert.equal(p.price, 9800); assert.equal(p.idle, 'away'); assert.equal(p.st, 3);
  const q = cleanPlayer('a', { nick: 'x', price: 1e9, idle: 'hack', st: 99 });
  assert.equal(q.price, null); assert.equal(q.idle, null); assert.equal(q.st, 12);
  assert.equal(rankSpread([{ phase: 'play', g: 10 }, { phase: 'play', g: 3 }, { phase: 'play', g: 50, gone: true }]), 7);
});

test('한마디: 불황 말은 상황 말이 많아도 늘 들어가고, 새 가게·정지한 사람 말이 상황에 맞게 나온다', () => {
  const ids = c => tauntChoices(c).map(o => o.id);
  const busy = ids({ where: 'game', phase: 4, rank: 1, n: 3, attack: true, newRival: true, danger: true, lead: true, cheap: 0.1, target: 'b', targetIdle: true });
  assert.ok(busy.includes('p_down')); assert.ok(busy.length <= 6);
  assert.ok(ids({ where: 'game', phase: 2, newRival: true }).includes('s_open'));
  assert.ok(ids({ where: 'game', phase: 2, target: 'b', targetIdle: true }).includes('t_idle'));
  assert.ok(!ids({ where: 'game', phase: 2, targetIdle: true }).includes('t_idle'));
});

test('다시 들어오기: 같은 key로 진행 중인 방에 돌아가면 다른 사람 순위판에서 "나감"이 풀린다', async () => {
  const code = makeCode();
  const H = player('host'), A = player('amy');
  await H.s.create({ code, name: '재접속', max: 3, diff: 'basic', market: 'rand', seed: 1, pub: false }, H.me);
  await A.s.join(code, A.me);
  H.s.report({ ready: true }, true); A.s.report({ ready: true }, true);
  await until(() => startCheck(H.s.view().players, 3).ok);
  H.s.start(777); await until(() => A.log.starts.length);
  H.s.report({ phase: 'play', g: 14, m: 2, value: 4000 }, true);
  A.s.report({ phase: 'play', g: 12, m: 2, value: 3500, say: { n: 1, id: 'r_hi' } }, true);
  await until(() => H.s.view().rank.find(p => p.key === 'amy')?.g === 12);
  const saved = { ...A.s.me };
  await A.s.leave();
  await until(() => H.s.view().rank.find(p => p.key === 'amy')?.gone === true);
  const A2 = player('amy');
  await A2.s.rejoin(code, saved, [{ key: 'host', nick: 'host', phase: 'play', g: 12 }]);
  await until(() => H.s.view().rank.find(p => p.key === 'amy')?.gone === false);
  assert.equal(H.s.view().rank.find(p => p.key === 'amy').g, 12);
  assert.ok(A2.s.started); assert.equal(A2.s.view().rank.length, 2);
  assert.equal(A2.s.say('p_calm', null, Date.now() + 10000), true); assert.equal(A2.s.me.say.n, 2);   // 저장한 말 번호 다음부터
  await Promise.all([H.s.leave(), A2.s.leave()]);
});

test('presence 갱신 한도: 정해진 시간에 n번까지만, 마지막 값은 늦게라도 보낸다', async () => {
  const sent = [];
  const fake = { kind: 'supabase', join: (topic, { onSync, onStatus }) => { setTimeout(() => { onStatus('SUBSCRIBED'); onSync({}); }, 5); return { track: p => { sent.push({ ...p, at: Date.now() }); }, untrack() {}, leave() {}, send() {} }; } };
  const s = new RoomSession({ transport: fake, key: 'hhhhhhhh', trackLimit: { n: 2, ms: 400 } });
  await s.create({ code: makeCode(), name: '한도', max: 2, diff: 'basic', market: 'rand', seed: 1, pub: false }, { nick: 'h', q: 5, b: 5, ready: false });
  for (let i = 0; i < 6; i++) s.report({ g: i }, true);
  assert.equal(sent.length, 2, '한도까지만 바로 보낸다');
  await sleep(500);
  assert.equal(sent.length, 3); assert.equal(sent[2].g, 5, '미룬 뒤 마지막 값을 보낸다');
  assert.ok(sent[2].at - sent[0].at >= 400);
  await s.leave();
  const s2 = new RoomSession({ transport: fake, key: 'kkkkkkkk' });
  assert.deepEqual(s2.trackLimit, { n: 4, ms: 30000 }, 'Supabase는 30초에 4번 (무료 한도 5번)');
});

test('한마디는 메시지로 바로 가고, presence로 다시 와도 한 번만', async () => {
  const code = makeCode(), heard = [];
  const H = player('host'), A = player('amy', { onSay: m => heard.push(m.id) });
  await H.s.create({ code, name: '말', max: 3, diff: 'basic', market: 'rand', seed: 1, pub: false }, H.me);
  await A.s.join(code, A.me);
  await until(() => A.s.view().players.length === 2 && H.s.view().players.length === 2);
  H.s.lastTrack = Date.now() + 5000;   // presence가 늦는 상황
  H.s.say('p_down');
  await until(() => heard.length === 1);
  await sleep(300);
  assert.deepEqual(heard, ['p_down']);
  await Promise.all([H.s.leave(), A.s.leave()]);
});
