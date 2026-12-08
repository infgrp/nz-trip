import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { DAYS, REGION } from "../data.js";
import * as C from "../lib/core.js";
import { PackCard, Timeline, Tips } from "../components/parts.jsx";
import { Card, Chip, Pill, Row, View } from "../components/ui.jsx";

export default function Plan() {
  const t = C.now(), cd = C.curDay(t), sel = C.S.planSel || cd.day.key, d = DAYS.find((x) => x.key === sel), bar = useRef(null);
  useEffect(() => { const on = bar.current && bar.current.querySelector("[data-on='1']"); if (on) on.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" }); }, [sel]);
  return (
    <View>
      <div ref={bar} className="noscroll -mx-3.5 flex gap-2 overflow-x-auto px-3.5 pt-1.5 pb-2.5">
        {DAYS.map((x) => <Chip key={x.key} group="day" data-on={x.key === sel ? 1 : 0} on={x.key === sel} today={x === cd.day && cd.state === "trip"} onClick={() => { C.S.planSel = x.key; C.bump(); }} sub={x.key === "pre" ? "준비" : x.date.slice(5).replace("-", "/").replace(/^0/, "")}>{x.label}</Chip>)}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={sel} initial={{ opacity: 0, x: 26 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -26 }} transition={{ duration: 0.2 }}>
          <Card>
            <Row><Pill kind="acc">{d.label}</Pill>{d.dow && <span className="text-[14.5px] text-sub">{+d.date.slice(5, 7)}/{+d.date.slice(8)}({d.dow}) · {(REGION[d.region] || {}).n || ""}</span>}</Row>
            <h2 className="mt-2 text-[23px] leading-tight font-extrabold tracking-tight">{d.title}</h2>
            {d.stay && <div className="text-[14.5px] text-sub">🏨 {d.stay}</div>}
            {REGION[d.region]?.climate && <div className="mt-1 text-[14.5px] text-sub">🌡️ {REGION[d.region].climate}</div>}
            {d.events.length > 0 && <Timeline day={d} t={t} />}
            <p className="mt-2.5 text-[12.5px] text-dim">항목을 누르면 대기 장소, 길 안내, 시간 바꾸기가 나와요.</p>
          </Card>
          <PackCard day={d} title={d.key === "pre" ? "✅ 출발 전 체크리스트" : "🎒 이날 챙길 것"} />
          {d.tips && <Tips title="💡 팁" list={d.tips} />}
        </motion.div>
      </AnimatePresence>
    </View>
  );
}
