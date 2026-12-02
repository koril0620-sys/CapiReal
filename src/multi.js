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
export const MP_MAX = 6;
export const GATE_WAIT_MS = 60000;      // 월말에 다른 사장님을 이만큼 기다리면 혼자 넘어갈 수 있다
export const JOIN_TIMEOUT_MS = 6000;
export const HOST_GRACE_MS = 5000;     // 방장이 안 보여도 이만큼은 기다린다 (연결 흔들림)
const TRACK_GAP_MS = 1000;              // presence 갱신은 1초에 한 번까지 (마지막 값은 반드시 보낸다)
const DIFFS = ['basic', 'hard', 'extreme'];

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
  };
  if (out.host) out.room = cleanRoom(p.room);
  return out;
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
// 순위: 파산한 가게는 아래로, 나머지는 기업가치 순 (같으면 먼저 들어온 사람)
export function rankRows(list) {
  return [...list].filter(p => p.phase === 'play' || p.phase === 'done')
    .sort((a, b) => (a.ended === 'bankrupt') - (b.ended === 'bankrupt') || num(b.value, -Infinity) - num(a.value, -Infinity) || a.joinedAt - b.joinedAt)
    .map((p, i) => ({ ...p, rank: i + 1 }));
}
export function lobbyRooms(states) {
  return Object.entries(states || {}).map(([k, p]) => {
    if (!p || !codeOk(p.code) || p.code !== k) return null;
    const r = cleanRoom(p); if (!r || r.phase !== 'wait') return null;
    return { ...r, code: p.code, hostNick: str(p.hostNick, 10) || '사장님', n: Math.max(1, Math.min(r.max, Math.floor(num(p.n, 1)))) };
  }).filter(Boolean).sort((a, b) => a.startAt - b.startAt || (a.code < b.code ? -1 : 1));
}

/* ---------- 방 세션 ----------
   transport.join(topic, { key, onSync(states), onStatus(status) }) → { track(payload), untrack(), leave() } */
export class RoomSession {
  constructor({ transport, key, onChange = () => {}, onStart = () => {}, onClosed = () => {}, onStatus = () => {}, hostGraceMs = HOST_GRACE_MS }) {
    Object.assign(this, { transport, key, onChange, onStart, onClosed, onStatus, hostGraceMs });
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
        onStatus: (status) => {
          if (status === 'SUBSCRIBED') { subscribed = true; }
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
    await this._track(true);
  }
  // 내 상태 바꾸기 (준비·시작 포인트·게임 진행)
  report(patch, now = false) {
    if (!this.me || this.closed) return;
    Object.assign(this.me, patch);
    this._track(now);
  }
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
    const wait = now ? 0 : Math.max(0, this.lastTrack + TRACK_GAP_MS - Date.now());
    if (wait > 0) { this.trackTimer = setTimeout(() => this._track(true), wait); return Promise.resolve(); }
    this.lastTrack = Date.now();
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
    for (const k of Object.keys(this.known)) {
      if (here.has(k)) continue;
      if (this.started || this.known[k].phase !== 'wait') this.known[k] = { ...this.known[k], gone: true };
      else delete this.known[k];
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
    join(topic, { key, onSync, onStatus }) {
      const bc = new BroadcastChannel('capireal-local:' + topic);
      const peers = new Map(); let mine = null, closed = false;
      const emit = () => { if (closed) return; const out = {}; for (const [k, v] of peers) out[k] = v.p; if (mine) out[key] = mine; onSync(out); };
      const send = m => { try { bc.postMessage(m); } catch (e) { /* 닫힌 채널 */ } };
      bc.onmessage = ({ data: m }) => {
        if (closed || !m || m.key === key) return;
        if (m.t === 'state') { peers.set(m.key, { p: m.p, at: Date.now() }); emit(); }
        else if (m.t === 'leave') { if (peers.delete(m.key)) emit(); }
        else if (m.t === 'hello' && mine) send({ t: 'state', key, p: mine });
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
        leave: async () => { if (closed) return; if (mine) send({ t: 'leave', key }); closed = true; clearInterval(timer); clearTimeout(t0); bc.close(); },
      };
    },
  };
}
