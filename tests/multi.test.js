import test from 'node:test';
import assert from 'node:assert/strict';
import { RoomSession, localTransport, roomView, rankRows, waitingFor, startCheck, lobbyRooms, watchLobby, cleanRoom, makeCode, codeOk } from '../src/multi.js';
import { simulate, companyValue, evaluate, newGame, engineTick, setS, S } from '../src/engine.js';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (fn, ms = 3000) => { const t0 = Date.now(); while (!fn()) { if (Date.now() - t0 > ms) throw new Error('timeout'); await sleep(20); } };

test('방 코드: 6자리, 헷갈리는 글자(O·0·I·1) 없음', () => {
  for (let i = 0; i < 200; i++) { const c = makeCode(); assert.ok(codeOk(c)); assert.doesNotMatch(c, /[O0I1]/); }
  assert.ok(!codeOk('abc123')); assert.ok(!codeOk('ABC12'));
});

test('받은 방 설정은 모양을 맞춘다 (이상한 값은 기본값으로)', () => {
  const r = cleanRoom({ name: '<b>아주아주아주아주아주아주 긴 이름</b>', max: 99, diff: 'god', market: 'x', seed: -5, phase: 'hack' });
  assert.equal(r.name.length, 16); assert.equal(r.max, 6); assert.equal(r.diff, 'basic'); assert.equal(r.market, 'rand'); assert.equal(r.seed, 1024); assert.equal(r.phase, 'wait');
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
