/* 영업시간 연출: 가게 불을 언제 켜고 끌지 정한다 (보이는 연출만, 매출 계산은 엔진 그대로)
   하루 dayFrac: 0 새벽 → 0.5 해 질 녘 → 1 다음 날 새벽. 밤이 완전히 내려앉는 때가 0.58쯤이다.
   - 단축 영업: 저녁 장사를 접으니 밤이 되자마자(0.62) 불을 끈다
   - 기본 영업: 밤늦게(0.9) 끈다. 경쟁사도 이 시간표를 쓴다
   - 연장 영업: 밤새 켜 둔다 → 늦은 밤 골목에서 우리 가게만 불이 켜져 있다 */
export const SHUT_AT = { short: 0.62, normal: 0.9, long: Infinity };
export const OPEN_AT = 0.03;
export function lightOn(hours, f) {
  const shut = SHUT_AT[hours] ?? SHUT_AT.normal;
  return f >= OPEN_AT && f < shut;
}
// 불 밝기 0~1: 켜질 때는 0.45초, 꺼질 때는 0.25초에 걸쳐 바뀐다
export const stepLight = (cur, on, dt) => on ? Math.min(1, cur + dt / 0.45) : Math.max(0, cur - dt / 0.25);
// 바뀌는 도중에는 형광등처럼 깜빡인다
export const litShown = (lv, t) => lv >= 1 || lv <= 0 ? lv : lv * (Math.sin(t * 61) > -0.3 ? 1 : 0.3);
export const HOURS_POP = { short: '저녁엔 문을 닫는다', normal: '기본 영업으로', long: '밤새 불을 켜 둔다' };
