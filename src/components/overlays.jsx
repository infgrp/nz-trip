// 길 안내 창, 큰 글씨 창, 알람, 토스트
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import L from "leaflet";
import { ADDR, BOOK, PHRASES } from "../data.js";
import * as C from "../lib/core.js";
import { Btn, Row, Sheet } from "./ui.jsx";

export const pinIcon = (em) => L.divIcon({ className: "", html: `<div class="pin">${em}</div>`, iconSize: [28, 28], iconAnchor: [14, 26] });
export const meIcon = () => L.divIcon({ className: "", html: `<div class="me-dot"></div>`, iconSize: [18, 18], iconAnchor: [9, 9] });
export const tiles = (m) => L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(m);

function GuideBody({ t }) {
  const el = useRef(null), M = useRef({}), arrow = useRef(null), pos = C.S.pos;
  const [head, setHead] = useState(C.S.head);
  useEffect(() => C.onHead(setHead), []);
  useEffect(() => {   // 지도는 한 번만 만든다
    const map = L.map(el.current, { zoomControl: false }); tiles(map);
    L.marker([t.lat, t.lon], { icon: pinIcon("🚩") }).addTo(map); map.setView([t.lat, t.lon], 16);
    M.current = { map }; setTimeout(() => map.invalidateSize(), 350);
    return () => map.remove();
  }, [t]);
  const d = pos ? C.hav(pos, t) : null;
  useEffect(() => {   // 내 위치가 바뀌면 점과 선만 옮긴다
    const m = M.current; if (!m.map || !pos) return;
    const me = [pos.lat, pos.lon], to = [t.lat, t.lon];
    if (!m.me) m.me = L.marker(me, { icon: meIcon() }).addTo(m.map); else m.me.setLatLng(me);
    if (!m.line) m.line = L.polyline([me, to], { color: "#0a84ff", weight: 4, dashArray: "8 8" }).addTo(m.map); else m.line.setLatLngs([me, to]);
    if (!m.fit) { m.fit = true; if (d < 20e3) m.map.fitBounds([me, to], { padding: [40, 40], maxZoom: 17 }); }
  }, [pos && pos.lat, pos && pos.lon, t]);
  const b = pos ? C.bearing(pos, t) : 0, rot = head == null ? b : b - head;
  return (
    <div>
      <Row><div className="min-w-0 flex-1"><div className="text-[12.5px] text-dim">목적지</div><h2 className="text-[22px] leading-tight font-extrabold tracking-tight">{t.n}</h2>{t.sub && t.sub !== t.n && <div className="text-[14.5px] text-sub">{t.sub}</div>}</div><Btn sm kind="soft" onClick={C.closeGuide}>닫기</Btn></Row>
      {t.memo && <div className="my-1.5 text-[14.5px]">{t.memo}</div>}
      {t.approx && <div className="text-[14.5px] text-warn">⚠️ 지도 위 점은 대략 위치예요. 구글 지도는 주소로 찾아 줘요. 메일의 픽업 장소도 꼭 확인하세요.</div>}
      <Row className="my-3">
        <div className="grid h-24 w-24 flex-none place-items-center rounded-full border border-white/45 bg-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,.6),0_12px_24px_-12px_rgba(0,30,90,.6)]">
          <motion.svg ref={arrow} width="64" height="64" viewBox="0 0 64 64" animate={{ rotate: pos ? rot : 0 }} transition={{ type: "spring", stiffness: 120, damping: 18 }}><path d="M32 4 L50 56 L32 44 L14 56 Z" fill="#fff" stroke="#0a5fe0" strokeWidth="2.5" strokeLinejoin="round" /></motion.svg>
        </div>
        <div className="flex-1">
          <div className="tnum text-[44px] leading-tight font-black tracking-[-.04em]">{d == null ? "—" : d < 25 ? "도착!" : C.fmtD(d)}</div>
          <div className="text-sub">{d == null ? "위치를 찾는 중…" : d < 25 ? "목적지에 도착했어요" : d < 8000 ? `걸어서 약 ${C.walkMin(d)}분 · 정확도 ±${Math.round(C.S.acc)} m` : "멀어요 — 대중교통이나 차를 이용하세요"}</div>
          {pos && <div className="text-[12.5px] text-dim">{head == null ? `화살표는 지도 기준(위쪽이 북쪽)이에요 · 방위 ${Math.round(b)}°` : "휴대폰을 평평하게 들고 화살표 쪽으로 걸으세요"}</div>}
        </div>
      </Row>
      <div ref={el} className="h-[40vh] overflow-hidden rounded-3xl border border-white/50" />
      <div className="mt-3.5 flex flex-wrap gap-2"><Btn href={C.gmaps(t, "walking")}>🚶 구글 지도 도보</Btn><Btn kind="soft" href={C.gmaps(t, "transit")}>🚌 대중교통</Btn><Btn kind="soft" href={C.gmaps(t, "driving")}>🚕 차</Btn></div>
    </div>
  );
}
export const GuideSheet = () => <Sheet open={!!C.S.guide} onClose={C.closeGuide}>{C.S.guide && <GuideBody t={C.S.guide} />}</Sheet>;

const Close = () => <div className="text-right"><Btn sm kind="soft" onClick={C.closeSheet}>닫기</Btn></div>;
function EventBody({ id }) {   // 직원에게 보여 줄 화면: 예약번호(없으면 바로 적기) + 무엇을·언제
  const e = C.EVENTS.find((x) => x.id === id), r = C.bookOf(e), num = C.numOf(e), off = C.evOff(e), [v, setV] = useState("");
  return (
    <div className="px-1.5 pb-5 text-center">
      {num && <><div className="text-sub">Booking reference</div><motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 18 }} className="my-2.5 text-[46px] leading-tight font-black tracking-[.06em] break-all">{num}</motion.div></>}
      <div className={num ? "text-[19px] leading-snug font-extrabold" : "text-[24px] leading-snug font-extrabold"}>{e.title}</div>
      <div className={num ? "mt-1.5 text-[17px] font-bold" : "mt-1.5 text-[21px] font-bold"}>{C.md(C.evT(e), off)} {C.hm(C.evT(e), off)}</div>
      {num ? <div className="mt-4 text-[12.5px] text-dim">직원에게 이 화면을 보여 주세요</div>
        : r ? <div className="mt-5 text-left"><b>예약번호가 아직 없어요</b><div className="mt-1 mb-2.5 text-[14.5px] text-sub">확인 메일이나 확인서에 있는 번호를 여기에 적어 두면, 다음부터 이 화면에 크게 나와요. 이 휴대폰에만 저장돼요.</div>
            <Row><input className="flex-1 font-bold tracking-wider" value={v} onChange={(x) => setV(x.target.value)} placeholder="예약번호" autoCapitalize="characters" autoComplete="off" /><Btn sm onClick={() => (v.trim() ? C.setBook(r.k, v) : C.toast("번호를 적어 주세요"))}>저장</Btn></Row></div>
          : <div className="mt-4 text-[14.5px] text-sub">{e.ref || ""}</div>}
      {r && r.docs && <div className="mt-6 text-left"><div className="mb-2 text-[13px] font-bold text-sub">티켓·영수증 보기 (노션)</div><div className="flex flex-col gap-2">{r.docs.map((d) => <Btn key={d[1]} sm kind="soft" href={d[1]} className="justify-start">{d[0]} 열기</Btn>)}</div><div className="mt-2 text-[12.5px] text-dim">노션에 로그인한 가족만 열려요. 티켓 그림은 보통 "예약·결제 문서"에 붙어 있어요.</div></div>}
    </div>
  );
}
function TimeBody({ id }) {   // 시간 바꾸기
  const e = C.EVENTS.find((x) => x.id === id), off = C.evOff(e), [v, setV] = useState(C.hm(C.evT(e), off)), edited = C.over()[e.id];
  const save = () => { const m = /^(\d{1,2}):(\d{2})$/.exec(v); if (!m || +m[1] > 23 || +m[2] > 59) { C.toast("시각 형식이 맞지 않아요 (예: 07:45)"); return; } C.setTime(e, +m[1], +m[2]); C.closeSheet(); C.toast("시각을 바꿨어요. 알람도 새 시각으로 맞춰져요."); };
  return (
    <div className="px-1.5 pb-5">
      <div className="text-[12.5px] text-dim">시간 바꾸기 · {off === 13 ? "뉴질랜드" : off === 9 ? "한국" : "현지"} 시각</div>
      <h2 className="text-[21px] leading-snug font-extrabold tracking-tight">{e.title}</h2>
      <input type="time" value={v} onChange={(x) => setV(x.target.value)} className="tnum mt-4 w-full text-center text-[40px] font-black" />
      <div className="mt-4 flex flex-wrap gap-2"><Btn onClick={save}>저장</Btn>{edited && <Btn kind="soft" onClick={() => { C.resetTime(e); C.closeSheet(); }}>원래대로 ({C.hm(Date.parse(e.t), off)})</Btn>}<Btn kind="soft" onClick={C.closeSheet}>취소</Btn></div>
    </div>
  );
}
function SheetBody({ x }) {
  if (x.type === "event") return <><Close /><EventBody id={x.id} /></>;
  if (x.type === "time") return <TimeBody id={x.id} />;
  if (x.type === "addr") { const a = ADDR[x.i]; return <><Close /><div className="px-1.5 pt-3 pb-7 text-center"><div className="text-sub">Please take us to</div><div className="my-3.5 text-[30px] leading-tight font-black">{a[1]}</div><div className="text-[26px] leading-snug font-bold">{a[2]}</div><div className="mt-4 text-[12.5px] text-dim">{a[0]} — 휴대폰을 돌려 기사님께 보여 주세요</div></div></>; }
  if (x.type === "phrase") { const p = PHRASES[x.g][1][x.i];
    const say = () => { const u = new SpeechSynthesisUtterance(p[1]); u.lang = "en-NZ"; u.rate = 0.9; speechSynthesis.cancel(); speechSynthesis.speak(u); };
    return <><Close /><div className="px-1.5 pt-3 pb-7 text-center"><div className="text-[30px] leading-snug font-black">{p[1]}</div><div className="mt-4 text-[18px] text-sub">{p[0]}</div>{"speechSynthesis" in window && <Btn className="mt-5" onClick={say}>🔊 영어로 읽어 주기</Btn>}</div></>; }
  if (x.type === "link") return <><Close /><div className="px-1 pb-5"><b>이 링크를 길게 눌러 복사하세요</b><textarea readOnly className="mt-2.5 h-40 w-full text-[13px]" value={x.url} /></div></>;
  return null;
}
export const BigSheet = () => <Sheet open={!!C.S.sheet} onClose={C.closeSheet}>{C.S.sheet && <SheetBody x={C.S.sheet} />}</Sheet>;

export function AlarmModal() {
  const r = C.S.ringing, p = r && r.e ? C.plan(r.e) : null;
  return (
    <AnimatePresence>
      {r && (
        <motion.div className="fixed inset-0 z-[80] flex items-center justify-center bg-[rgba(4,20,64,.35)] p-6 backdrop-blur-[6px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="glass glass-solid w-full max-w-[460px] rounded-[32px] px-[22px] py-[30px] text-center" initial={{ scale: 0.7, y: 40 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.85, opacity: 0 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}>
            <div className="relative mx-auto grid h-[104px] w-[104px] place-items-center">
              {[0, 0.5].map((d) => <motion.span key={d} className="absolute inset-0 rounded-full border-2 border-bad/50" animate={{ scale: [0.7, 1.7], opacity: [0.7, 0] }} transition={{ duration: 1.4, repeat: Infinity, delay: d }} />)}
              <motion.span className="text-[68px] leading-none" animate={{ rotate: [-14, 14, -14] }} transition={{ duration: 0.5, repeat: Infinity }}>⏰</motion.span>
            </div>
            <h2 className="my-2 text-[28px] font-black tracking-tight">{r.title}</h2>
            <p className="text-[18px] whitespace-pre-line">{r.body}</p>
            {p && <p className="mt-1.5 text-[14.5px] text-sub">{p.st.x}</p>}
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Btn kind="red" onClick={C.stopRing}>알람 끄기</Btn>
              {p && p.P && <Btn kind="soft" onClick={() => { const t = C.placeTarget(r.e.wait.place); C.stopRing(); C.openGuide(t); }}>길 안내</Btn>}
              <Btn kind="soft" onClick={C.snooze}>5분 뒤 다시</Btn>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
export const Toast = () => (
  <AnimatePresence>
    {C.S.toast && <motion.div key={C.S.toast.id} initial={{ opacity: 0, y: 24, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12 }} transition={{ type: "spring", stiffness: 420, damping: 30 }}
      className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--safe-b)+104px)] z-[90] flex justify-center px-5"><div className="max-w-[90%] rounded-full bg-[rgba(8,32,64,.9)] px-[18px] py-3 text-center text-[15px] font-bold text-white shadow-[0_14px_28px_-12px_rgba(0,20,60,.8)]">{C.S.toast.msg}</div></motion.div>}
  </AnimatePresence>
);
export { BOOK };
