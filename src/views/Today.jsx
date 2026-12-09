import { useEffect, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { DAYS, FOOD, PLACES, REGION, SIGHTS } from "../data.js";
import { GROUPS, GUIDE } from "../guide.js";
import * as C from "../lib/core.js";
import { HeroScene } from "../components/Background.jsx";
import { NextCard, PackCard, PlaceRow, Timeline, Tips } from "../components/parts.jsx";
import { Btn, Card, H3, Pill, Row, View } from "../components/ui.jsx";

function CountUp({ to }) {   // D-day 숫자가 0부터 차오른다
  const v = useMotionValue(0), txt = useTransform(v, (x) => Math.round(x));
  useEffect(() => { const a = animate(v, to, { duration: 1.1, ease: [0.2, 0.8, 0.2, 1] }); return a.stop; }, [to]);
  return <motion.span>{txt}</motion.span>;
}
function Weather({ day }) {
  const [v, setV] = useState(undefined), R = REGION[day.region] || {};
  useEffect(() => { let ok = true; setV(undefined); C.weather(day).then((x) => ok && setV(x)); return () => { ok = false; }; }, [day.key]);
  if (v === undefined) return null;
  if (!v) return R.climate ? <div className="mt-2 text-[14.5px] text-sub">🌡️ {R.climate}</div> : null;
  const w = C.WMO[v.code] || ["🌡️", ""], adv = C.wxAdvice(v);
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <div className="mt-3 flex items-center gap-3.5 well rounded-[20px] px-3.5 py-2.5"><span className="text-[36px]">{w[0]}</span><div><div className="text-[30px] leading-tight font-black tracking-tight">{Math.round(v.hi)}° / {Math.round(v.lo)}°</div><div className="text-[14.5px] text-sub">{w[1]} · 비 {v.rain ?? "-"}% · 바람 {Math.round(v.wind)} km/h · 자외선 {Math.round(v.uv)}</div></div></div>
      {adv.length > 0 && <div className="mt-1.5 text-[14.5px]">👉 {adv.join(" · ")}</div>}
    </motion.div>
  );
}
function SkyCard({ day, reg }) {
  const R = REGION[reg], s = C.night(day.date, R.lat, R.lon), ill = Math.round(s.ph.ill * 100), w = s.win, good = w && w.b - w.a >= 90 * C.MIN;
  return (
    <Card className="night-card">
      <Row><motion.svg className="h-[52px] w-[52px] flex-none drop-shadow-[0_0_12px_rgba(200,220,255,.55)]" viewBox="0 0 46 46" animate={{ y: [0, -4, 0] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}><circle cx="23" cy="23" r="22" fill="#2a3a66" /><path d={C.moonPath(s.ph.age)} fill="#fff6c8" /></motion.svg>
        <div><H3 className="!mb-0">🌌 오늘 밤하늘</H3><div className="text-[14.5px] text-[#bcd4ff]">{C.moonName(s.ph.age)} · 밝기 {ill}%</div></div></Row>
      <div className="mt-2.5 text-[14.5px]">🌇 해 지는 시각 {s.sunset ? C.hm(s.sunset) : "-"} · 완전히 어두워짐 {s.dark ? C.hm(s.dark) : "-"}</div>
      <div className="mt-2 text-[17px] font-extrabold">{good ? `✨ 은하수 보기 좋은 때: ${C.hm(w.a)} ~ ${C.hm(w.b)}` : "🌕 달이 밤새 떠 있어 은하수는 흐리게 보여요"}</div>
      <div className="mt-1 text-[12.5px] text-[#bcd4ff]">{day.region === "tk" ? "테카포는 국제 밤하늘 보호구역. 교회 앞 호숫가가 명소예요. 구름이 없어야 보여요." : "도시 불빛을 피해 호숫가처럼 어두운 곳에서 보세요."} 계산 값이라 몇 분 차이가 날 수 있어요.</div>
    </Card>
  );
}
function Tomorrow({ nxt }) {   // 저녁에 미리 보는 내일 첫 교통
  const ids = new Set(nxt.events.map((x) => x.id)), e = C.transSorted().find((x) => ids.has(x.id)); if (!e) return null;
  const p = C.plan(e, 0, true), off = C.evOff(e);
  return (
    <Card><H3>🌙 내일 첫 교통</H3><div className="font-bold">{C.KIND[e.kind]} {e.title}</div>
      <div className="mt-1.5 text-[14.5px]">⏰ <b>{C.hm(p.dep, off)}</b> 출발 · {p.P ? p.P.ko : ""}에 <b>{C.hm(p.at, off)}</b>까지 도착{p.walk ? <> · 숙소에서 <b>{C.hm(p.leave, off)}</b>에 나서기</> : null}</div>
      <div className="mt-1.5 text-[12.5px] text-dim">자기 전에 휴대폰 알람도 하나 맞춰 두면 든든해요. {C.alarmOn(e) ? "" : "이 교통은 앱 알람이 꺼져 있어요."}</div></Card>
  );
}

export default function Today() {
  const t = C.now(), { state, day } = C.curDay(t), sp = C.SIMPOS(), R = REGION[day.region] || {};
  const reg = state === "trip" && ["qt", "tk", "ch"].includes(day.region) ? day.region : null, nxt = DAYS[day.i + 1];
  let pick = [];
  if (reg) {
    const pool = [...FOOD.filter((f) => f.region === reg && f.kind !== "mart").map((f) => ({ ...f, em: C.foodIcon(f), sub: f.menu })), ...SIGHTS.filter((s) => s.region === reg).map((s) => ({ ...s, em: "🏞️", sub: "볼거리" }))];
    if (C.S.pos) pool.sort((a, b) => C.hav(C.S.pos, a) - C.hav(C.S.pos, b));
    pick = pool.slice(0, 5);
  }
  return (
    <View>
      {C.S.sim && <Card pad="px-4 py-3"><Row><span>🕰️ 미리보기 시각: <b>{C.md(t)} {C.hm(t)}</b> (뉴질랜드)</span><span className="flex-1" /><Btn sm kind="soft" onClick={() => C.setSim(null)}>실제 시각</Btn></Row></Card>}
      {sp && <Card pad="px-4 py-3"><Row><span>📍 가상 위치: <b>{(PLACES[sp.k] || {}).ko || ""}</b><span className="block text-[12.5px] text-dim">실제 위치가 아니에요. 여행 중에는 꼭 끄세요.</span></span><span className="flex-1" /><Btn sm kind="soft" onClick={() => C.setSimPos("")}>실제 위치</Btn></Row></Card>}
      {state === "pre" && <>
        <Card className="hero" pad="px-[22px] pt-[22px] pb-[124px]"><HeroScene />
          <Pill kind="solid">2027. 2. 13(토) – 2. 21(일)</Pill>
          <Row className="mt-3 !items-end"><div className="tnum text-[76px] leading-none font-black tracking-[-.05em]">D-<CountUp to={Math.ceil((C.TRIP[0].start - t) / C.DAY)} /></div><div className="pb-2 font-bold text-sub">출발까지</div></Row>
          <div className="mt-2 text-[14.5px] font-bold">퀸스타운 4박 · 테카포 2박 · 크라이스트처치 1박</div>
          <p className="mt-1.5 text-[14.5px] text-sub">여행 중에는 이 화면이 그날 일정, 다음 교통, 챙길 것, 가까운 맛집을 자동으로 보여 줘요.</p>
          <div className="mt-3.5 flex flex-wrap gap-2"><Btn sm onClick={() => C.show("plan")}>일정 미리 보기</Btn><Btn sm kind="soft" onClick={() => C.show("move")}>교통·알람 설정</Btn></div>
        </Card>
        <PackCard day={DAYS[0]} title="✅ 출발 전 체크리스트" />
        <NextCard t={t} />
      </>}
      {state === "after" && <Card><h2 className="text-[23px] font-extrabold">🎉 다녀왔어요!</h2><p className="text-sub">환갑 여행을 무사히 마쳤어요. 일정과 체크리스트는 그대로 남아 있어요.</p></Card>}
      {state === "trip" && <>
        <Card className="hero" pad="px-[22px] pt-[22px] pb-[124px]"><HeroScene />
          <Row><Pill kind="solid">{day.label}</Pill><span className="text-[14.5px] font-bold text-sub">{C.md(day.start + 6 * C.HOUR, day.off)} · {R.n || ""}</span></Row>
          <h2 className="mt-2.5 text-[27px] leading-tight font-extrabold tracking-tight">{day.title}</h2>
          {day.stay && <div className="text-[14.5px] text-sub">🏨 오늘 밤: {day.stay}</div>}
          <Weather day={day} />
        </Card>
        <NextCard t={t} />
        <Card><H3>🗓️ 오늘 일정</H3><Timeline day={day} t={t} /></Card>
        <PackCard day={day} />
        {nxt && C.shift(t, day.off).getUTCHours() >= 17 && <><Tomorrow nxt={nxt} /><PackCard day={nxt} title={`🌙 내일(${nxt.label}) 챙길 것`} /></>}
        {GROUPS.filter((g) => g.days.includes(day.key)).map((g) => <Card key={g.k}><H3>📖 오늘의 해설 · {g.n}</H3><div className="text-[15px] text-sub">{g.lead}</div><div className="mt-2 flex flex-wrap gap-1.5">{GUIDE.filter((x) => x.g === g.k).map((x) => <span key={x.n} className="rounded-full border border-line bg-white/25 px-2.5 py-1 text-[13px] font-bold">{x.em} {x.n}</span>)}</div><div className="mt-3"><Btn sm onClick={() => { C.S.storySel = g.k; C.show("story"); }}>해설 읽기</Btn></div></Card>)}
        {day.tips && <Tips title="💡 오늘의 팁" list={day.tips} />}
        {reg && <>
          <Card><Row><H3 className="!mb-0">📍 {C.S.pos ? "가까운" : REGION[reg].n} 맛집·볼거리</H3><span className="flex-1" /><Btn sm kind="soft" onClick={() => C.show("near")}>더 보기</Btn></Row>{pick.map((x) => <PlaceRow key={x.n} x={x} />)}</Card>
          <SkyCard day={day} reg={reg} />
        </>}
      </>}
    </View>
  );
}
