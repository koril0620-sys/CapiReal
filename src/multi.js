// 멀티플레이 · 같은 시장 대결
// 서버는 실시간 Presence 하나만 쓴다 (DB 테이블 없음). 방 = 채널 하나, 참가자 = presence 한 줄.
// 방장의 presence에 방 설정(room)이 실리고, 방장이 room.phase를 'play'로 바꾸면 모두 같은 시장 번호로 시작한다.
// 게임은 각자 브라우저에서 돈다. 하루가 끝날 때마다 내 진행(날짜·기업가치)을 presence로 알린다.
// 이 파일은 DOM·환경변수 없이 Node에서도 돈다 (tests/multi.test.js). 실제 연결은 net.js.

export const CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const makeCode = (rnd = Math.random) => { let c = ''; for (let i = 0; i < 6; i++) c += CODE_ABC[Math.floor(rnd() * CODE_ABC.length)]; return c; };
export const codeOk = c => typeof c === 'string' && /^[A-Z0-9]{6}$/.test(c);
export const ROOM_TOPIC = code => `capireal-room-${code}`;
export const LOBBY_TOPIC = 'capireal-lobby';
export const MP_MIN = 2;
export const MP_MAX = 4;   // 한 거리 가게는 5곳까지 (플레이어 4 + 뉴웨이브)
export const GATE_WAIT_MS = 60000;      // 월말에 다른 사장님을 이만큼 기다리면 혼자 넘어갈 수 있다
export const JOIN_TIMEOUT_MS = 6000;
export const HOST_GRACE_MS = 5000;     // 방장이 안 보여도 이만큼은 기다린다 (연결 흔들림)
const TRACK_GAP_MS = 1000;              // presence 갱신은 1초에 한 번까지 (마지막 값은 반드시 보낸다)
// Supabase 무료 한도: presence 갱신은 클라이언트마다 30초에 5번. 넘기면 채널이 끊긴다 → 4번까지만 쓰고 나머지는 미룬다 (마지막 값은 반드시 보낸다)
export const TRACK_LIMIT = { n: 4, ms: 30000 };
const DIFFS = ['basic', 'hard', 'extreme'];
export const ROOM_SPEEDS = [0, 1, 2, 4];
export const TAUNT_GAP_MS = 3000;       // 한마디는 3초에 한 번까지
export const TAUNT_SHOW_MS = 5000;      // 받은 한마디(말풍선)가 떠 있는 시간

/* ---------- 프로필 사진 (픽셀 얼굴) ----------
   [배경, 머리색, 옷, 머리 모양, 소품]의 번호 다섯 개만 주고받는다. 그림은 각자 브라우저에서 같은 규칙으로 그린다. */
export const FACE_N = [8, 6, 6, 4, 6];
export function cleanFace(f) {
  if (!Array.isArray(f) || f.length !== FACE_N.length) return null;
  const out = f.map((v, i) => (Number.isInteger(v) && v >= 0 && v < FACE_N[i] ? v : -1));
  return out.includes(-1) ? null : out;
}
// 닉네임으로 정해지는 기본 얼굴 (전부터 쓰던 규칙 그대로, 소품 없음)
export function faceFromNick(nick) {
  let h = 2166136261; for (const ch of String(nick)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  h >>>= 0;
  return [h % FACE_N[0], (h >>> 4) % FACE_N[1], (h >>> 8) % FACE_N[2], (h >>> 12) % FACE_N[3], 0];
}

/* ---------- 도발 한마디 ----------
   글은 정해 둔 목록에서만 고른다. 주고받는 건 번호(id)와 받는 사람(to)뿐이고, 받은 쪽은 자기 목록에서 글을 찾아 띄운다.
   그래서 다른 브라우저가 아무 글자나 보내도 화면에는 목록에 있는 말만 뜬다. {who}는 받는 사람 닉네임. */
export const TAUNTS = {
  // 대기실
  r_hi: '잘 부탁해요, 사장님들!',
  r_ready: '준비 빨리 해요~ 손님 기다려요',
  r_mine: '이번 판은 제가 가져갑니다',
  r_brand: '브랜드에 몰빵했어요. 각오하세요',
  r_quality: '품질로 승부합니다. 싸구려랑은 달라요',
  // 경기
  p_down: '경기가 안 좋으니 값 좀 내려볼까?',
  p_hold: '불황엔 버티는 사람이 이기는 거예요',
  p_cheap: '이 불황에 그 가격 받으시게요?',
  p_up: '호황인데 값 좀 올려도 되겠죠?',
  p_line: '우리 가게는 손님이 줄을 서네~',
  p_calm: '조용할 때 투자해 두는 거죠',
  p_war: '가격 전쟁이다! 다들 버텨요',
  // 순위
  k_top: '1등 자리 따뜻하네요~',
  k_catch: '따라올 수 있으면 따라와 보세요',
  k_chase: '{who} 사장님, 곧 따라잡습니다',
  k_back: '아직 안 끝났습니다!',
  k_late: '역전은 원래 막판에 하는 거죠',
  // 콕 집어서
  t_steal: '{who} 사장님 가게 손님, 제가 모셔갈게요',
  t_price: '{who} 사장님, 그 가격이면 손님 다 뺏겨요~',
  t_ok: '{who} 사장님 괜찮으세요? 😏',
  t_gg: '{who} 사장님, 한 수 배웠습니다',
  // 월말·끝
  g_hurry: '결산 기다리는 중~ 빨리 와요!',
  d_first: '먼저 끝냈어요. 천천히 오세요~',
  d_bank: '파산했지만 마음만은 1등…',
  d_gg: '좋은 승부였어요 👏',
  // 상황 (새 가게·파산 위험·크게 앞섬·가격 비교·정지한 사람)
  s_open: '새 가게 들어왔네요. 다들 긴장하세요',
  s_danger: '파산선이 보이네… 다들 살살 해요',
  s_gap: '차이가 좀 벌어졌네요~ 천천히 오세요',
  s_cheap: '제가 제일 싸요. 손님은 다 제 거!',
  s_pricey: '비싸도 살 사람은 다 사요',
  t_idle: '{who} 사장님, 자는 거 아니죠?',
  // 이모티콘
  e_smug: '😏', e_fire: '🔥', e_cry: '😭', e_clap: '👏', e_money: '💸', e_sweat: '😅',
};
export const TAUNT_EMOTES = ['e_smug', 'e_fire', 'e_cry', 'e_clap', 'e_money', 'e_sweat'];
export const tauntNeedsWho = id => typeof TAUNTS[id] === 'string' && TAUNTS[id].includes('{who}');
export function tauntText(id, who) {
  const t = TAUNTS[id]; if (typeof t !== 'string') return null;
  if (!t.includes('{who}')) return t;
  return who ? t.replace('{who}', who) : null;
}
// 지금 상황에 맞는 한마디 (최대 6개). ctx: { where: room|game|gate|done, phase(0 호황~4 불황), rank, n, above, leader, target, q, b, attack, ended,
//   newRival(새 가게 3일 안), danger(지난 결산 파산선 여유 800만 미만), lead(1등이 1,000만 넘게 앞섬), cheap(입소문 가격 차, +면 내가 쌈), targetIdle }
// 돌려주는 값: [{ id, to }] — to는 받는 사람 key (없으면 모두에게)
export function tauntChoices(ctx = {}) {
  const t = ctx.target || null;   // 콕 집은 사람이 있으면 모든 말이 그 사람에게 간다
  const out = [], add = (id, to = t) => { if (out.length < 6 && !out.some(o => o.id === id) && (!tauntNeedsWho(id) || to)) out.push({ id, to: to || null }); };
  if (ctx.where === 'room') {
    add('r_hi'); add('r_ready'); add('r_mine');
    if ((ctx.b ?? 0) >= 7) add('r_brand'); if ((ctx.q ?? 0) >= 7) add('r_quality');
    if (t) add('t_steal', t);
    return out;
  }
  if (ctx.where === 'done') {
    if (ctx.ended === 'bankrupt') add('d_bank'); else add('d_first');
    add('d_gg'); if (t) { add('t_gg', t); add('t_ok', t); }
    if (ctx.rank === 1 && ctx.n > 1) add('k_top');
    return out;
  }
  if (ctx.where === 'gate') add('g_hurry');
  if (t) { add('t_price', t); add('t_steal', t); }
  if (ctx.targetIdle && t) add('t_idle', t);
  // 경기 말 하나는 늘 넣는다 (불황이면 '값 좀 내려볼까?')
  const ph = ctx.phase ?? 2;
  add(ph >= 3 ? 'p_down' : ph <= 1 ? 'p_up' : 'p_calm');
  if (ctx.attack) add('p_war');
  if (ctx.newRival) add('s_open');
  if (ctx.danger) add('s_danger');
  if (ctx.lead) add('s_gap');
  if ((ctx.cheap || 0) > 0.03) add('s_cheap'); else if ((ctx.cheap || 0) < -0.03) add('s_pricey');
  if (ph >= 3) { add('p_hold'); if (t) add('p_cheap'); }
  else if (ph <= 1) add('p_line');
  if (ctx.n > 1 && ctx.rank === 1) { add('k_top'); add('k_catch'); }
  else if (ctx.n > 1 && ctx.rank === ctx.n) { add('k_back'); add('k_late'); if (ctx.leader) add('t_ok', ctx.leader); }
  else if (ctx.above) add('k_chase', ctx.above);
  add('r_mine'); add('k_late');
  return out;
}

/* ---------- 받은 값 다듬기: 다른 브라우저가 보낸 값은 믿지 않고 모양만 맞춘다 ---------- */
const num = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
export function cleanRoom(r) {
  if (!r || typeof r !== 'object') return null;
  const seed = Math.floor(num(r.seed, 1024));
  return {
    name: str(r.name, 16) || '같은 시장 대결', max: Math.min(MP_MAX, Math.max(MP_MIN, Math.floor(num(r.max, 4)))),
    diff: DIFFS.includes(r.diff) ? r.diff : 'basic', market: r.market === 'num' ? 'num' : 'rand',
    seed: seed > 0 && seed < 1e6 ? seed : 1024, pub: r.pub !== false, phase: r.phase === 'play' ? 'play' : 'wait', startAt: num(r.startAt, 0),
    speed: ROOM_SPEEDS.includes(r.speed) ? r.speed : 0,   // 0 = 각자 배속, 1·2·4 = 모두 이 배속
  };
}
export function cleanPlayer(key, p) {
  if (!p || typeof p !== 'object') return null;
  const out = {
    key, nick: str(p.nick, 10) || '사장님', host: p.host === true, joinedAt: num(p.joinedAt), ready: p.ready === true,
    q: Math.max(0, Math.min(10, Math.floor(num(p.q, 5)))), b: Math.max(0, Math.min(10, Math.floor(num(p.b, 5)))),
    phase: ['wait', 'play', 'done'].includes(p.phase) ? p.phase : 'wait',
    g: Math.max(0, Math.floor(num(p.g))), m: Math.max(0, Math.min(12, Math.floor(num(p.m)))),
    value: num(p.value, null), ended: p.ended === 'clear' || p.ended === 'bankrupt' ? p.ended : null,
    grade: str(p.grade, 2) || null,
    face: cleanFace(p.face),
    say: cleanSay(p.say),
    price: (() => { const v = Math.round(num(p.price, 0)); return v >= 1000 && v <= 100000 ? v : null; })(),   // 지금 판매가 (가격 비교 입소문)
    idle: p.idle === 'pause' || p.idle === 'away' ? p.idle : null,   // 정지 중 · 자리 비움(탭 숨김)
    st: Math.max(0, Math.min(12, Math.floor(num(p.st)))) || null,   // 이 달 결산 창을 보는 중
    ok: Math.max(0, Math.min(12, Math.floor(num(p.ok)))),   // 공유 시장: 몇 월 결산까지 확인했나 (방장이 모두 확인하면 다음 달로)
  };
  if (out.host) out.room = cleanRoom(p.room);
  return out;
}

// 한마디: 번호(n)가 바뀌면 새 말이다. 목록에 없는 id는 버린다
export function cleanSay(s) {
  if (!s || typeof s !== 'object' || typeof TAUNTS[s.id] !== 'string') return null;
  const n = Math.floor(num(s.n, -1)); if (n < 0) return null;
  const to = typeof s.to === 'string' && s.to.length <= 64 ? s.to : null;
  if (tauntNeedsWho(s.id) && !to) return null;
  return { n, id: s.id, to };
}

/* ---------- 방 상태 계산 ---------- */
// states: { presence key: payload } → 방장·참가자 목록
export function roomView(states, meKey) {
  const all = Object.entries(states || {}).map(([k, p]) => cleanPlayer(k, p)).filter(Boolean);
  // 방장이 둘로 보이면(코드 충돌) 먼저 연 쪽
  const hosts = all.filter(p => p.host && p.room).sort((a, b) => a.joinedAt - b.joinedAt || (a.key < b.key ? -1 : 1));
  const host = hosts[0] || null;
  const players = all.filter(p => !p.host || p === host)
    .sort((a, b) => (b === host) - (a === host) || a.joinedAt - b.joinedAt || (a.key < b.key ? -1 : 1))
    .map(p => ({ ...p, me: p.key === meKey }));
  return { host, room: host ? host.room : null, players };
}
export function startCheck(players, max) {
  if (players.length < MP_MIN) return { ok: false, why: `${MP_MIN}명 이상 모여야 시작할 수 있다.` };
  if (players.length > max) return { ok: false, why: `최대 ${max}명이다.` };
  if (!players.every(p => p.ready)) return { ok: false, why: '모두 준비하면 시작할 수 있다.' };
  return { ok: true, why: '모두 준비됐다. 시작하면 모두 같은 시장에서 1월 1일차로 들어간다.' };
}
// 월말 결산을 닫기 전에 기다릴 사람: 아직 그 달 말에 닿지 않았고, 파산·종료·퇴장하지 않은 다른 참가자
export function waitingFor(players, month, meKey) {
  return players.filter(p => p.key !== meKey && !p.gone && p.phase === 'play' && !p.ended && p.m < month);
}
// 순위: 파산한 가게는 맨 아래, 끝내지 않고 나간 사람은 그 위, 나머지는 기업가치 순 (같으면 먼저 들어온 사람)
// (나간 사람의 기업가치는 나간 날에 멈춰 있어서, 끝까지 버틴 사람보다 위에 두지 않는다)
const rankTier = p => (p.ended === 'bankrupt' ? 2 : p.gone && p.phase !== 'done' ? 1 : 0);
export function rankRows(list) {
  return [...list].filter(p => p.phase === 'play' || p.phase === 'done')
    .sort((a, b) => rankTier(a) - rankTier(b) || num(b.value, -Infinity) - num(a.value, -Infinity) || a.joinedAt - b.joinedAt)
    .map((p, i) => ({ ...p, rank: i + 1 }));
}
export function lobbyRooms(states) {
  return Object.entries(states || {}).map(([k, p]) => {
    if (!p || !codeOk(p.code) || p.code !== k) return null;
    const r = cleanRoom(p); if (!r || r.phase !== 'wait') return null;
    return { ...r, code: p.code, hostNick: str(p.hostNick, 10) || '사장님', n: Math.max(1, Math.min(r.max, Math.floor(num(p.n, 1)))) };
  }).filter(Boolean).sort((a, b) => a.startAt - b.startAt || (a.code < b.code ? -1 : 1));
}

/* ---------- 가격 비교 입소문: 같은 방 사장님들끼리 서로 손님에게 영향을 준다 ----------
   같은 시장의 손님들이 가격 비교 앱으로 사장님들 가게를 비교한다는 설정. 다른 사장님들의 지금 판매가 평균보다
   싸면 내 가게 매력이 오르고, 비싸면 내려간다 (최대 ±RUMOR_MAX). 끝났거나 나간·파산한 사람은 빼고 본다. */
export const RUMOR_MAX = 0.06;
export const RUMOR_K = 0.5;   // 10% 싸면 +5%
export function rumor(myPrice, players, meKey) {
  const others = (players || []).filter(p => p.key !== meKey && !p.gone && p.phase === 'play' && !p.ended && p.price);
  if (!others.length || !(myPrice > 0)) return { mul: 1, n: 0, avg: null, diff: 0 };
  const avg = others.reduce((a, p) => a + p.price, 0) / others.length;
  const diff = (avg - myPrice) / avg;   // +면 내가 더 싸다
  const mul = Math.max(1 - RUMOR_MAX, Math.min(1 + RUMOR_MAX, 1 + diff * RUMOR_K));
  return { mul: Math.round(mul * 1000) / 1000, n: others.length, avg: Math.round(avg), diff };
}
// 순위판 사람들의 진행 날짜 차이 (일). 크면 '진행 중 순위'라고 알린다
export function rankSpread(rows) {
  const g = (rows || []).filter(p => p.phase === 'play' && !p.gone && !p.ended).map(p => p.g);
  return g.length > 1 ? Math.max(...g) - Math.min(...g) : 0;
}

/* ---------- 방 세션 ----------
   transport.join(topic, { key, onSync(states), onStatus(status) }) → { track(payload), untrack(), leave() } */
export class RoomSession {
  constructor({ transport, key, onChange = () => {}, onStart = () => {}, onClosed = () => {}, onStatus = () => {}, onSay = () => {}, onMsg = () => {}, onHostGone = () => {}, hostGraceMs = HOST_GRACE_MS, trackLimit }) {
    Object.assign(this, { transport, key, onChange, onStart, onClosed, onStatus, onSay, onMsg, onHostGone, hostGraceMs });
    this.trackLimit = trackLimit !== undefined ? trackLimit : transport && transport.kind === 'supabase' ? TRACK_LIMIT : null;
    this.trackLog = [];
    this.saySeen = {}; this.sayAt = 0; this.sayN = 0;
    this.ch = null; this.lobby = null; this.code = null; this.me = null; this.states = {}; this.known = {};
    this.started = false; this.closed = false; this.lastTrack = 0; this.trackTimer = null; this.hostGoneTimer = null; this.lobbyN = 0;
  }
  get isHost() { return !!(this.me && this.me.host); }
  view() {
    const v = roomView(this.states, this.key);
    return { ...v, code: this.code, started: this.started, rank: rankRows(Object.values(this.known)) };
  }
  _open(code) {
    this.code = code;
    return new Promise((resolve, reject) => {
      let first = true, subscribed = false;
      const done = (err) => { if (!first) return; first = false; clearTimeout(t); err ? reject(err) : resolve(); };
      const t = setTimeout(() => (subscribed ? done() : done(new Error('실시간 서버에 연결하지 못했다. 잠시 뒤 다시 해 보자.'))), JOIN_TIMEOUT_MS);
      this.ch = this.transport.join(ROOM_TOPIC(code), {
        key: this.key,
        onSync: states => { this._sync(states); if (subscribed) done(); },
        onMsg: m => {
          if (this.closed || !m || typeof m !== 'object' || typeof m.from !== 'string' || m.from === this.key) return;
          if (m.t === 'say') return this._sayMsg(m);
          this.onMsg(m);
        },
        onStatus: (status) => {
          if (status === 'SUBSCRIBED') { if (subscribed && this.me && !this.closed) this._track(true); subscribed = true; }   // 다시 이어졌으면 내 상태를 다시 올린다
          else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') { if (first) done(new Error('실시간 서버에 연결하지 못했다. 잠시 뒤 다시 해 보자.')); }
          this.onStatus(status);
        },
      });
    });
  }
  async create(room, me) {
    await this._open(room.code);
    if (Object.keys(this.states).length) { await this.leave(); const e = new Error('같은 코드의 방이 이미 있다.'); e.retry = true; throw e; }
    const r = cleanRoom({ ...room, phase: 'wait', startAt: Date.now() });
    this.me = { ...me, host: true, joinedAt: Date.now(), phase: 'wait', room: r };
    this.sayN = (me && me.say && me.say.n) || 0;   // 한마디 번호는 늘기만 한다
    await this._track(true);
    if (r.pub) {
      this.lobby = this.transport.join(LOBBY_TOPIC, { key: room.code, onSync: () => {} });
      this._announce();
    }
  }
  async join(code, me) {
    await this._open(code);
    const v = roomView(this.states, this.key);
    const fail = async msg => { await this.leave(); throw new Error(msg); };
    if (!v.host) return fail('방을 찾지 못했다. 코드를 확인하자.');
    if (v.room.phase !== 'wait') return fail('이미 게임을 시작한 방이다.');
    if (v.players.length >= v.room.max) return fail('방이 가득 찼다.');
    this.me = { ...me, host: false, joinedAt: Date.now(), phase: 'wait' };
    this.sayN = (me && me.say && me.say.n) || 0;
    await this._track(true);
  }
  // 다시 들어오기: 새로고침·연결 끊김 뒤 같은 key로 진행 중인 방에 돌아간다.
  // me는 저장해 둔 내 presence(방장이면 room 포함), known은 저장해 둔 순위판(돌아오기 전 나간 사람도 남긴다)
  async rejoin(code, me, known = []) {
    await this._open(code);
    const v = roomView(this.states, this.key);
    if (v.room && v.room.phase !== 'play') { await this.leave(); throw new Error('그 방은 이미 새 판을 기다리고 있다.'); }
    for (const p of known) if (p && p.key && p.key !== this.key && !this.known[p.key]) this.known[p.key] = { ...p, me: false, gone: true };
    this.started = true;
    this.me = { ...me, phase: 'play' };
    this.sayN = (me && me.say && me.say.n) || 0;
    if (this.me.host && this.me.room) this.me.room = { ...cleanRoom(this.me.room), phase: 'play' };
    await this._track(true);
    this._sync(this.states);
  }
  // 내 상태 바꾸기 (준비·시작 포인트·게임 진행)
  report(patch, now = false) {
    if (!this.me || this.closed) return;
    Object.assign(this.me, patch);
    this._track(now);
  }
  // 한마디 보내기 (목록에 있는 말만, TAUNT_GAP_MS에 한 번). 보냈으면 true
  say(id, to = null, now = Date.now()) {
    if (!this.me || this.closed || typeof TAUNTS[id] !== 'string') return false;
    if (tauntNeedsWho(id) && !to) return false;
    if (now - this.sayAt < TAUNT_GAP_MS) return false;
    this.sayAt = now; this.sayN += 1;
    this.me.say = { n: this.sayN, id, to: to || null };
    this.send({ t: 'say', ...this.me.say });   // 바로 보이게 메시지로 (presence는 한도 때문에 늦을 수 있다)
    this._track(false);
    return true;
  }
  // 메시지로 온 한마디: presence로 같은 말이 늦게 와도 두 번 띄우지 않게 번호를 기억한다
  _sayMsg(m) {
    const p = roomView(this.states, this.key).players.find(x => x.key === m.from); if (!p) return;
    const say = cleanSay(m); if (!say || say.n <= (this.saySeen[m.from] ?? -1)) return;
    this.saySeen[m.from] = say.n;
    this.onSay({ from: p, id: say.id, to: say.to, toMe: say.to === this.key });
  }
  // 공유 시장 메시지 (방장 ↔ 사장님). 보낸 사람 key를 붙인다
  send(m) {
    if (!this.ch || this.closed || !this.ch.send) return;
    Promise.resolve(this.ch.send({ ...m, from: this.key })).catch(() => {});
  }
  // 방장이 나가 버린 진행 중인 판: 남은 사람 중 가장 먼저 들어온 사람이 방장을 이어받는다
  promote(room) {
    if (!this.me || this.closed) return;
    this.me = { ...this.me, host: true, room: { ...cleanRoom(room), phase: 'play' } };
    this._track(true);
  }
  sayWait(now = Date.now()) { return Math.max(0, TAUNT_GAP_MS - (now - this.sayAt)); }
  // 방장: 시작. 랜덤 시장이면 여기서 번호를 정해 모두에게 같은 번호가 간다
  start(seed) {
    if (!this.isHost || this.started) return;
    this.me.room = { ...this.me.room, seed, phase: 'play', startAt: Date.now() };
    this._track(true);
    if (this.lobby) { const l = this.lobby; this.lobby = null; l.leave(); }
    this.started = true;
    this.onStart(this.me.room);
  }
  async leave() {
    if (this.closed) return; this.closed = true;
    clearTimeout(this.trackTimer); clearTimeout(this.hostGoneTimer);
    const chs = [this.ch, this.lobby].filter(Boolean); this.ch = null; this.lobby = null;
    await Promise.all(chs.map(c => Promise.resolve().then(() => c.leave()).catch(() => {})));
  }
  _track(now) {
    if (!this.ch || this.closed) return Promise.resolve();
    clearTimeout(this.trackTimer);
    let wait = now ? 0 : Math.max(0, this.lastTrack + TRACK_GAP_MS - Date.now());
    const L = this.trackLimit;
    if (L) {
      const t = Date.now(); this.trackLog = this.trackLog.filter(x => t - x < L.ms);
      if (this.trackLog.length >= L.n) wait = Math.max(wait, this.trackLog[0] + L.ms - t + 50);
    }
    if (wait > 0) { this.trackTimer = setTimeout(() => this._track(true), wait); return Promise.resolve(); }
    this.lastTrack = Date.now();
    if (this.trackLimit) this.trackLog.push(this.lastTrack);
    return Promise.resolve(this.ch.track({ ...this.me })).catch(() => {});
  }
  _announce() {
    if (!this.lobby || !this.me) return;
    const r = this.me.room, n = roomView(this.states, this.key).players.length || 1;
    this.lobbyN = n;
    Promise.resolve(this.lobby.track({ ...r, code: this.code, hostNick: this.me.nick, n })).catch(() => {});
  }
  _sync(states) {
    if (this.closed) return;
    this.states = states || {};
    const v = roomView(this.states, this.key);
    // 한 번 본 참가자는 나가도 순위판에 남긴다 (게임 시작 뒤에만)
    const here = new Set(v.players.map(p => p.key));
    for (const p of v.players) this.known[p.key] = { ...p, me: p.key === this.key, gone: false };
    // 새 한마디: 처음 본 사람의 지난 말은 띄우지 않는다 (들어오기 전에 한 말)
    for (const p of v.players) {
      if (p.key === this.key) continue;
      const seen = this.saySeen[p.key], n = p.say ? p.say.n : 0;
      this.saySeen[p.key] = seen === undefined ? n : Math.max(seen, n);   // 메시지로 먼저 받은 말은 다시 띄우지 않는다
      if (seen !== undefined && p.say && n > seen) this.onSay({ from: p, id: p.say.id, to: p.say.to, toMe: p.say.to === this.key });
    }
    for (const k of Object.keys(this.known)) {
      if (here.has(k)) continue;
      if (this.started || this.known[k].phase !== 'wait') this.known[k] = { ...this.known[k], gone: true };
      else delete this.known[k];
    }
    // 게임 중 방장이 안 보이면 잠깐 기다렸다가 알린다 (공유 시장: 다음 방장이 이어서 계산)
    if (this.me && this.started) {
      if (!v.host) {
        if (!this.hostGoneTimer) this.hostGoneTimer = setTimeout(() => { this.hostGoneTimer = null; const w = roomView(this.states, this.key); if (!this.closed && !w.host) this.onHostGone(w); }, this.hostGraceMs);
      } else if (this.hostGoneTimer) { clearTimeout(this.hostGoneTimer); this.hostGoneTimer = null; }
    }
    if (this.me && !this.started) {
      // 방장이 안 보이면 잠깐(연결이 흔들렸을 수 있다) 기다렸다가 닫는다
      if (!this.isHost && !v.host) {
        if (!this.hostGoneTimer) this.hostGoneTimer = setTimeout(() => { this.hostGoneTimer = null; if (!this.closed && !this.started && !roomView(this.states, this.key).host) { this.leave(); this.onClosed('방장이 방을 나가서 방이 닫혔다.'); } }, this.hostGraceMs);
      } else if (this.hostGoneTimer) { clearTimeout(this.hostGoneTimer); this.hostGoneTimer = null; }
      if (!this.isHost && v.room && v.room.phase === 'play' && here.has(this.key)) { this.started = true; this.onStart(v.room); }
      else if (this.isHost && this.lobby && v.players.length !== this.lobbyN) this._announce();
    }
    this.onChange(this.view());
  }
}

/* ---------- 공개 방 목록 보기 (방장들이 lobby 채널에 방 정보를 올린다) ---------- */
export function watchLobby(transport, key, onRooms) {
  const ch = transport.join(LOBBY_TOPIC, { key, onSync: states => onRooms(lobbyRooms(states)) });
  return { leave: () => Promise.resolve().then(() => ch.leave()).catch(() => {}) };
}

/* ---------- 개발용 연결: 같은 브라우저의 탭끼리 (BroadcastChannel) ----------
   Supabase 없이 로컬에서 멀티플레이를 시험할 때 (npm run dev 뒤 주소에 ?mp=local). Presence를 흉내 낸다. */
export function localTransport({ ttl = 7000, beat = 2000 } = {}) {
  return {
    kind: 'local',
    join(topic, { key, onSync, onStatus, onMsg }) {
      const bc = new BroadcastChannel('capireal-local:' + topic);
      const peers = new Map(); let mine = null, closed = false;
      const emit = () => { if (closed) return; const out = {}; for (const [k, v] of peers) out[k] = v.p; if (mine) out[key] = mine; onSync(out); };
      const send = m => { try { bc.postMessage(m); } catch (e) { /* 닫힌 채널 */ } };
      bc.onmessage = ({ data: m }) => {
        if (closed || !m || m.key === key) return;
        if (m.t === 'state') { peers.set(m.key, { p: m.p, at: Date.now() }); emit(); }
        else if (m.t === 'leave') { if (peers.delete(m.key)) emit(); }
        else if (m.t === 'hello' && mine) send({ t: 'state', key, p: mine });
        else if (m.t === 'msg' && onMsg) onMsg(m.m);
      };
      const timer = setInterval(() => {
        if (mine) send({ t: 'state', key, p: mine });
        const now = Date.now(); let ch = false;
        for (const [k, v] of peers) if (now - v.at > ttl) { peers.delete(k); ch = true; }
        if (ch) emit();
      }, beat);
      if (timer.unref) timer.unref();
      send({ t: 'hello', key });
      const t0 = setTimeout(() => { if (!closed) { onStatus && onStatus('SUBSCRIBED'); emit(); } }, 200);
      if (t0.unref) t0.unref();
      return {
        track: async p => { mine = JSON.parse(JSON.stringify(p)); send({ t: 'state', key, p: mine }); emit(); },
        untrack: async () => { mine = null; send({ t: 'leave', key }); emit(); },
        send: async m => { send({ t: 'msg', key, m: JSON.parse(JSON.stringify(m)) }); },
        leave: async () => { if (closed) return; if (mine) send({ t: 'leave', key }); closed = true; clearInterval(timer); clearTimeout(t0); bc.close(); },
      };
    },
  };
}
