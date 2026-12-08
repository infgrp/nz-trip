// 여러 화면이 함께 쓰는 조각: 다음 교통 카드, 타임라인, 준비물, 장소 줄
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PLACES } from "../data.js";
import * as C from "../lib/core.js";
import { Btn, Card, cx, H3, Pill, Row } from "./ui.jsx";

const ST = { ok: "bg-white text-[#0d7a54]", warn: "bg-[#fff6df] text-warn", bad: "bg-[#fff0f2] text-[#c21f38]", here: "bg-[#eaf5ff] text-[#0759b8]", past: "bg-white/75 text-sub" };
const Cell = ({ label, big, sub, small }) => (
  <div className="rounded-[18px] border border-white/30 bg-white/[.17] px-3.5 py-2.5">
    <span className="block text-[12.5px] text-white/85">{label}</span>
    <b className={cx("tnum block font-extrabold tracking-tight", small ? "text-[16px] leading-snug" : "text-[21px]")}>{big}</b>
    {sub && <span className="block text-[12.5px] text-white/85">{sub}</span>}
  </div>
);

// 다음 교통: 탑승권처럼 보여 준다
export function NextCard({ t }) {
  const e = C.nextTrans(t); if (!e) return null;
  const p = C.plan(e, t), off = C.evOff(e), tp = C.placeTarget(e.wait.place), sameDay = C.md(p.dep, off) === C.md(t, off), stay = C.stayOf(e), ref = C.refOf(e);
  const from = p.dist != null && p.src === "gps" ? C.fmtD(p.dist) : p.walk && stay && p.P ? C.fmtD(C.hav(stay, p.P)) : "—";
  const how = p.ride ? `버스·택시로 약 ${p.ride}분` : p.walk ? `걸어서 약 ${p.walk}분` : p.here ? "도착해 있어요" : p.dist != null ? "다른 지역이에요" : "위치를 켜면 정확해져요";
  return (
    <Card className="ticket" pad="p-[22px]">
      <span className="inline-flex rounded-full border border-white/35 bg-white/20 px-3 py-[5px] text-[13px] font-extrabold">{C.KIND[e.kind]} 다음 {e.kind === "flight" ? "비행기" : e.kind === "tour" ? "투어 픽업" : "교통"} · {sameDay ? "오늘" : C.md(p.dep, off)}</span>
      <div className="mt-3 text-[22px] leading-snug font-extrabold tracking-tight">{e.title}</div>
      <Row className="!items-end">
        <motion.div key={C.hm(p.dep, off)} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="tnum text-[62px] leading-none font-black tracking-[-.045em]">{C.hm(p.dep, off)}</motion.div>
        <div className="pb-1.5 text-white/90">출발 · {p.dep > t ? C.dur(p.dep - t) + " 남음" : "지금"}</div>
      </Row>
      <div className="relative mt-[18px] grid grid-cols-2 gap-2.5 border-t-2 border-dashed border-white/45 pt-[18px]">
        <span className="notch -left-[33px]" /><span className="notch -right-[33px]" />
        <Cell label="기다릴 곳" big={p.P ? p.P.ko : ""} small sub={p.P && p.P.approx ? "대략 위치 · 메일의 픽업 장소 확인" : null} />
        <Cell label={`${e.wait.lead}분 전까지 도착`} big={C.hm(p.at, off)} />
        <Cell label={p.src === "gps" ? "지금 여기서" : "숙소에서"} big={from} sub={how} />
        <Cell label="출발할 시각" big={C.hm(p.leave, off)} sub={C.alarmOn(e) ? "⏰ 알람 켜짐" : "알람 꺼짐"} />
      </div>
      <motion.div key={p.st.c} initial={{ scale: 0.94, opacity: 0 }} animate={p.st.c === "bad" ? { scale: [1, 1.025, 1], opacity: 1 } : { scale: 1, opacity: 1 }} transition={p.st.c === "bad" ? { duration: 1.1, repeat: Infinity } : undefined}
        className={cx("mt-3.5 flex items-center gap-2.5 rounded-[20px] px-4 py-[13px] text-[18px] font-extrabold shadow-[0_10px_22px_-12px_rgba(0,40,110,.55)]", ST[p.st.c])}>
        <span className="text-[24px]">{p.st.i}</span><span>{p.st.x}</span>
      </motion.div>
      <div className="mt-2.5 text-[14.5px] text-white/90">{e.wait.note}</div>
      <div className="mt-3.5 flex flex-wrap gap-2">
        {tp && <Btn kind="white" onClick={() => C.openGuide(tp)}>🧭 길 안내</Btn>}
        {(ref || C.bookOf(e)) && <Btn kind="ghost" onClick={() => C.openSheet({ type: "event", id: e.id })}>🔖 {C.numOf(e) || "예약 정보"}</Btn>}
      </div>
    </Card>
  );
}

// 하루 일정: 레일과 점, 누르면 펼쳐진다
export function Timeline({ day, t }) {
  const [open, setOpen] = useState(() => new Set());
  const evs = [...day.events].sort((a, b) => C.evT(a) - C.evT(b));
  if (!evs.length) return <p className="text-sub">이날 일정이 없어요.</p>;
  let nowIdx = -1; evs.forEach((e, i) => { if (C.evT(e) <= t) nowIdx = i; });
  const flip = (id) => setOpen((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  return (
    <ul className="mt-2">
      {evs.map((e, i) => {
        const T = C.evT(e), off = C.evOff(e), done = T + (e.end ? Date.parse(e.end) - T : C.HOUR) < t, isNow = i === nowIdx && !done;
        const tp = e.wait ? C.placeTarget(e.wait.place) : null, np = e.nav ? C.placeTarget(e.nav.to) : e.place ? C.placeTarget(e.place) : null;
        const edited = C.over()[e.id], ref = C.refOf(e), hasBook = !!C.bookOf(e), isOpen = open.has(e.id);
        return (
          <li key={e.id} onClick={() => flip(e.id)} className={cx("relative cursor-pointer rounded-2xl py-[11px] pr-1.5 pl-[84px]", done && "opacity-50", isNow && "bg-[linear-gradient(90deg,rgba(10,124,255,.13),rgba(10,124,255,.02))]")}>
            <span className={cx("absolute left-[65px] w-0.5 bg-acc/20", i === 0 ? "top-[22px]" : "top-0", i === evs.length - 1 ? "h-[22px]" : "bottom-0")} />
            <span className={cx("absolute top-[17px] left-[59px] h-3.5 w-3.5 rounded-full border-[3px]", isNow ? "border-acc bg-acc shadow-[0_0_0_5px_rgba(10,124,255,.2)]" : done ? "border-[#7fbfff] bg-[#7fbfff]" : "border-[#7fbfff] bg-white")} />
            {isNow && <motion.span className="absolute top-[17px] left-[59px] h-3.5 w-3.5 rounded-full bg-acc" animate={{ scale: [1, 2.4], opacity: [0.5, 0] }} transition={{ duration: 1.6, repeat: Infinity }} />}
            <span className={cx("tnum absolute top-[11px] left-1 w-[50px] text-right text-[16px] font-extrabold", isNow ? "text-acc" : "text-sub")}>{C.hm(T, off)}{off !== 13 && <span className="block text-[11.5px] font-semibold text-dim">{off === 9 ? "한국" : "브리즈번"}</span>}</span>
            <div>
              <span className="mr-1">{C.KIND[e.kind] || "•"}</span><span className="font-bold">{e.title}</span>
              {e.end && <span className="text-[14px] text-sub"> → {C.hm(Date.parse(e.end), C.offOf(e.end))} 도착</span>}
              {edited ? <Pill kind="warn" className="ml-1.5">시간 바꿈</Pill> : e.editable ? <Pill className="ml-1.5">시간 확인 필요</Pill> : null}
              {(ref || hasBook) && <div><button onClick={(ev) => { ev.stopPropagation(); C.openSheet({ type: "event", id: e.id }); }} className="mt-1.5 inline-flex rounded-full bg-[rgba(110,80,230,.1)] px-[11px] py-1 text-left text-[13.5px] font-bold text-[#5b3fd6]">🔖 {ref || "예약 정보 보기"}</button></div>}
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }} className="overflow-hidden text-[15px] text-sub">
                    <div className="pt-2">
                      {e.info && <div>{e.info}</div>}
                      {e.wait && <div className="mt-1.5">📍 <b>{PLACES[e.wait.place]?.ko || ""}</b> · {e.wait.lead}분 전까지<br />{e.wait.note}</div>}
                      <div className="mt-3 flex flex-wrap gap-2 pb-1" onClick={(ev) => ev.stopPropagation()}>
                        {tp && <Btn sm onClick={() => C.openGuide(tp)}>🧭 {e.kind === "flight" ? "공항" : "대기 장소"} 안내</Btn>}
                        {np && (!tp || np.n !== tp.n) && <Btn sm kind="soft" onClick={() => C.openGuide(np)}>🧭 {np.n.replace(/ \(.*/, "")}</Btn>}
                        {e.link && <Btn sm kind="soft" href={e.link}>투어 안내</Btn>}
                        {(e.editable || e.wait) && <Btn sm kind="soft" onClick={() => C.openSheet({ type: "time", id: e.id })}>시간 바꾸기</Btn>}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

// 준비물 체크리스트
export function PackCard({ day, title }) {
  const [v, setV] = useState("");
  const { on, items, base } = C.packState(day), n = items.filter((_, i) => on.has(i)).length, full = items.length > 0 && n === items.length;
  const add = () => { const x = v.trim(); if (!x) return; C.addPack(day.key, x); setV(""); };
  return (
    <Card>
      <Row><H3 className="!mb-0">{title || "🎒 챙길 것"}</H3><span className="flex-1" /><Pill kind={full ? "ok" : "acc"}>{full ? "🎉 " : ""}{n}/{items.length}</Pill></Row>
      <div className="my-2.5 h-2.5 overflow-hidden rounded-full bg-white/60 shadow-[inset_0_1px_2px_rgba(12,64,128,.14)]">
        <motion.div className="h-full rounded-full bg-[linear-gradient(90deg,#2fd0d6,#0a6cf5)]" initial={false} animate={{ width: `${items.length ? (100 * n) / items.length : 0}%` }} transition={{ type: "spring", stiffness: 160, damping: 22 }} />
      </div>
      <ul>
        {items.map((x, i) => {
          const c = on.has(i);
          return (
            <motion.li layout="position" key={x + i} onClick={() => C.togglePack(day.key, i)} whileTap={{ scale: 0.985 }} className="flex cursor-pointer items-center gap-3 border-b border-line px-0.5 py-[11px] select-none last:border-b-0">
              <motion.span animate={{ scale: c ? [1, 1.25, 1] : 1 }} transition={{ duration: 0.28 }} className={cx("grid h-7 w-7 flex-none place-items-center rounded-full border-2", c ? "bg-grad border-transparent shadow-[0_6px_12px_-6px_rgba(10,108,245,.8)]" : "border-acc/45 bg-white/75")}>
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={false} animate={{ pathLength: c ? 1 : 0, opacity: c ? 1 : 0 }} transition={{ duration: 0.22 }} /></svg>
              </motion.span>
              <span className={cx("flex-1 transition-colors", c && "text-dim line-through")}>{x}</span>
              {i >= base && <Btn sm kind="soft" className="!px-2.5 !py-0.5" aria-label="지우기" onClick={(ev) => { ev.stopPropagation(); C.delPack(day, i - base); }}>✕</Btn>}
            </motion.li>
          );
        })}
      </ul>
      <Row className="mt-2.5"><input className="flex-1" value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder="내 물건 더하기" /><Btn sm onClick={add}>더하기</Btn></Row>
    </Card>
  );
}

// 장소 한 줄
export function PlaceRow({ x }) {
  const T = { n: x.n, lat: x.lat, lon: x.lon, memo: x.memo, sub: x.sub, q: x.q || null };
  return (
    <div className="flex items-center gap-3 border-b border-line px-0.5 py-[13px] last:border-b-0">
      <div className="grid h-12 w-12 flex-none place-items-center rounded-2xl bg-[linear-gradient(145deg,#fff,rgba(255,255,255,.55))] text-[23px] shadow-[0_6px_12px_-8px_rgba(12,64,128,.4),inset_0_1px_0_#fff]">{x.em}</div>
      <div className="min-w-0 flex-1"><div className="font-extrabold tracking-tight">{x.n}</div><div className="text-[14px] text-sub">{x.sub || ""}{x.memo ? " · " + x.memo : ""}</div></div>
      <div className="text-right">{C.S.pos && <div className="text-[15px] font-extrabold whitespace-nowrap text-acc">{C.distTxt(x).split(" · ")[0]}</div>}<Btn sm kind="soft" className="mt-1" onClick={() => C.openGuide(T)}>안내</Btn></div>
    </div>
  );
}
export const Tips = ({ title, list }) => (
  <Card><H3>{title}</H3><ul className="list-disc space-y-1.5 pl-5">{list.map((x, i) => <li key={i}>{x}</li>)}</ul></Card>
);
