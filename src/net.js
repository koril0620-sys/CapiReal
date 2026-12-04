// 멀티플레이 실시간 연결 (Supabase Realtime · Presence만 쓴다, DB 테이블 없음)
// 키가 없으면 멀티플레이는 '미연결'로 보이고, 로비·대기실은 예시 화면으로 남는다.
// 개발할 때는 키 없이 주소에 ?mp=local을 붙이면 같은 브라우저의 탭끼리 연결된다.
import { localTransport } from './multi.js';

const env = import.meta.env || {};
const URL_ = (env.VITE_SUPABASE_URL || '').trim();
const KEY_ = (env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY || '').trim();

export function mpMode() {
  if (URL_ && KEY_ && /^https:\/\//.test(URL_)) return 'supabase';
  try { if (env.DEV && new URLSearchParams(location.search).get('mp') === 'local') return 'local'; } catch (e) { /* 주소를 못 읽으면 미연결 */ }
  return null;
}

let transport = null;
export async function mpTransport() {
  if (transport) return transport;
  const mode = mpMode();
  if (mode === 'local') return (transport = localTransport());
  if (mode !== 'supabase') return null;
  const { createClient } = await import('@supabase/supabase-js');   // 멀티플레이를 열 때만 내려받는다
  // worker: 탭이 가려져도 하트비트가 멈추지 않게 (가려진 탭의 타이머는 브라우저가 늦춘다 → 연결이 조용히 끊긴다)
  const sb = createClient(URL_, KEY_, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }, realtime: { worker: true } });
  transport = {
    kind: 'supabase',
    join(topic, { key, onSync, onStatus, onMsg }) {
      const ch = sb.channel(topic, { config: { presence: { key }, broadcast: { self: false } } });
      if (onMsg) ch.on('broadcast', { event: 'm' }, ({ payload }) => onMsg(payload));
      ch.on('presence', { event: 'sync' }, () => {
        const st = ch.presenceState(), out = {};
        for (const [k, arr] of Object.entries(st)) if (arr && arr.length) { const { presence_ref, ...p } = arr[arr.length - 1]; out[k] = p; }
        onSync(out);
      });
      ch.subscribe(status => { if (onStatus) onStatus(status); });
      return { track: p => ch.track(p), untrack: () => ch.untrack(), leave: () => sb.removeChannel(ch), send: m => ch.send({ type: 'broadcast', event: 'm', payload: m }) };
    },
  };
  return transport;
}

// 페이지를 열 때마다 다른 참가자 (같은 브라우저의 두 탭도 서로 다른 사람, 탭 복제도 마찬가지)
let KEY_NOW = (globalThis.crypto && crypto.randomUUID) ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36);
export const mpKey = () => KEY_NOW;
// 다시 들어오기: 저장해 둔 key를 다시 쓴다 (다른 사람들 순위판에서 같은 사람으로 이어진다)
export const useMpKey = k => { if (typeof k === 'string' && k.length >= 8 && k.length <= 64) KEY_NOW = k; };
