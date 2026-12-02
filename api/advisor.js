// Vercel 서버 함수: 조언자 AI 조언 (OpenAI 키는 서버에만 둔다)
// 필요한 환경변수: OPENAI_API_KEY (없으면 VITE_OPENAI_API_KEY도 읽는다)

// 캡스톤2 계획: 어드바이저는 분석가(Analyst) 1종으로 단일화
const PERSONAS = {
  analyst: '너는 분석형 경영 조언자 Analyst다. 존댓말로, 게임 상태 수치(원가·마진·가격 차이·점유율·손님 유형·경기 국면·순자산과 파산선까지의 여유)를 근거로 차분히 짚는다.',
}

const RULES = `규칙:
- 이 게임은 "어떤 전략이 맞는지 알려주지 않는" 경영 교육 게임이다. 정답 전략(가격을 얼마로 하라, 대출을 받아라 등)을 직접 지시하지 마라.
- 데이터에서 눈에 띄는 변화나 원인 1~2가지를 숫자와 함께 짚어라.
- 2022 개정 교육과정 고등학교 경제 개념(수요·공급, 가격 탄력성, 기회비용, 고정비·변동비, 손익분기, 경기 순환, 이자·신용 등) 하나와 자연스럽게 연결하라.
- 마지막 문장은 플레이어가 스스로 생각해 볼 질문 하나로 끝내라.
- 3~4문장, 한국어. 금액 단위는 '만원'.`

function send(res, status, payload) {
  if (typeof res.status === 'function') return res.status(status).json(payload)
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(payload))
}

// 남용 방지 (공개 저장소·공개 주소라 누구나 이 함수를 부를 수 있다)
// 1) 다른 사이트에서 온 브라우저 요청은 막는다 (Origin이 이 배포 주소·로컬이 아니면 거절)
// 2) IP마다 10분에 RATE_MAX번까지만. 서버 인스턴스 메모리에 두므로 인스턴스가 바뀌면 초기화되는
//    최선 노력(best-effort) 제한이다. 확실한 상한은 OpenAI 대시보드의 월 사용 한도로 건다.
const RATE_MAX = 12, RATE_WINDOW = 10 * 60 * 1000
const hits = new Map()
function limited(ip, now = Date.now()) {
  const list = (hits.get(ip) || []).filter(t => now - t < RATE_WINDOW)
  if (list.length >= RATE_MAX) { hits.set(ip, list); return true }
  list.push(now); hits.set(ip, list)
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] >= RATE_WINDOW) hits.delete(k)
  return false
}
function clientIp(req) {
  const xf = req.headers['x-forwarded-for']
  return (Array.isArray(xf) ? xf[0] : xf || '').split(',')[0].trim() || req.socket?.remoteAddress || 'unknown'
}
function originOk(req) {
  const origin = req.headers.origin
  if (!origin) return true   // 같은 출처의 일부 요청·서버 간 호출은 Origin이 없다 (IP 제한이 막는다)
  let host
  try { host = new URL(origin).hostname } catch { return false }
  const self = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(':')[0]
  const extra = String(process.env.ADVISOR_ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean)
  return host === self || host === 'localhost' || host === '127.0.0.1' || host === 'capireal.vercel.app' || extra.includes(host)
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' })
  if (!originOk(req)) return send(res, 403, { error: 'origin' })
  if (limited(clientIp(req))) return send(res, 429, { error: 'RATE_LIMIT' })

  const key = process.env.OPENAI_API_KEY || process.env.VITE_OPENAI_API_KEY
  if (!key) return send(res, 503, { error: 'NO_KEY' })

  let body = req.body
  if (typeof body === 'string') {
    try { body = JSON.parse(body || '{}') } catch { return send(res, 400, { error: 'bad json' }) }
  }
  const { kind, data } = body || {}
  if (kind !== 'month' && kind !== 'final') return send(res, 400, { error: 'bad kind' })
  if (!data || JSON.stringify(data).length > 12000) return send(res, 400, { error: 'bad data' })

  const persona = PERSONAS.analyst
  const task = kind === 'final'
    ? '아래는 플레이어의 12개월 전체 기록이다. 한 판 전체를 돌아보는 총평을 해라.'
    : '아래는 방금 끝난 달의 결산이다. 이번 달을 돌아보는 조언을 해라.'

  try {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        max_tokens: 350,
        temperature: 0.7,
        messages: [
          { role: 'system', content: `${persona}\n${RULES}` },
          { role: 'user', content: `${task}\n${JSON.stringify(data)}` },
        ],
      }),
    })
    if (!r.ok) return send(res, 502, { error: `OpenAI ${r.status}` })
    const out = await r.json()
    const text = out.choices?.[0]?.message?.content?.trim()
    if (!text) return send(res, 502, { error: 'empty' })
    return send(res, 200, { text })
  } catch (e) {
    return send(res, 500, { error: e?.message || 'failed' })
  }
}
