// 해설 — 가이드 없이 다니며 읽는 관광지·문화재·풍경 이야기
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { GROUPS, GUIDE } from "../guide.js";
import { CREDITS } from "../guide-credits.js";
import * as C from "../lib/core.js";
import { Btn, Card, Chip, H3, View } from "../components/ui.jsx";

const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;
export const todayGroups = () => { const k = C.curDay().day.key; return GROUPS.filter((g) => g.days.includes(k)); };

function Item({ x, open, onToggle, speaking, onSpeak }) {
  const pos = C.S.pos, d = pos && x.lat ? C.hav(pos, x) : null, cr = (x.img && CREDITS[x.img]) || [];
  return (
    <Card>
      <button className="flex w-full items-start gap-3 text-left" onClick={onToggle} aria-expanded={open}>
        <span className="grid h-12 w-12 flex-none place-items-center rounded-2xl border border-line bg-white/30 text-[24px]">{x.em}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[18px] leading-snug font-extrabold tracking-tight">{x.n}{d != null && d < 1500 && <span className="pill-ok ml-2 rounded-full px-2 py-0.5 align-middle text-[11.5px] font-bold">근처 {d < 1000 ? Math.round(d / 10) * 10 + " m" : (d / 1000).toFixed(1) + " km"}</span>}</span>
          <span className="block text-[12.5px] text-dim">{x.en}</span>
          <span className="mt-1 block text-[15px] text-sub">{x.short}</span>
        </span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} className="mt-1 flex-none text-[18px] text-dim">⌄</motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="pt-3.5">
              {x.img && <figure className="mb-3.5"><img src={"guide/" + x.img + ".jpg"} alt={x.n} loading="lazy" width={cr[3]} height={cr[4]} className="h-auto max-h-[420px] w-full rounded-[20px] border border-line object-cover" />
                <figcaption className="mt-1 text-[11.5px] leading-snug text-dim">{x.cap ? x.cap + " · " : ""}사진: <a className="underline" href={"https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(cr[0])} target="_blank" rel="noopener">{cr[1] || "Wikimedia Commons"}</a> · {cr[2]}</figcaption></figure>}
              {x.body.map((p, i) => <p key={i} className="mb-2.5 text-[16.5px] leading-[1.7]">{p}</p>)}
              {x.see && <div className="mt-3 rounded-[18px] border border-line bg-white/25 p-3.5"><div className="mb-1 text-[13px] font-extrabold text-sub">👀 여기서 찾아보기</div><ul className="list-disc space-y-1 pl-5 text-[15.5px] leading-[1.6]">{x.see.map((s, i) => <li key={i}>{s}</li>)}</ul></div>}
              <div className="mt-3.5 flex flex-wrap gap-2">
                {canSpeak && <Btn sm kind={speaking ? "red" : "primary"} onClick={onSpeak}>{speaking ? "⏹ 그만 읽기" : "🔊 읽어 주기"}</Btn>}
                {x.lat && <Btn sm kind="soft" onClick={() => C.openGuide({ n: x.n, sub: x.en, lat: x.lat, lon: x.lon, q: x.q, approx: true, memo: x.short })}>🧭 길 안내</Btn>}
                {!x.lat && x.q && <Btn sm kind="soft" href={"https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(x.q)}>🗺️ 지도에서 보기</Btn>}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}

export default function Story() {
  const tg = todayGroups(), [g, setG] = useState(C.S.storySel || (tg[0] || GROUPS[0]).k), [open, setOpen] = useState(null), [sp, setSp] = useState(null);
  const grp = GROUPS.find((x) => x.k === g), list = GUIDE.filter((x) => x.g === g);
  useEffect(() => () => { canSpeak && speechSynthesis.cancel(); }, []);
  useEffect(() => {   // 인터넷이 될 때 해설 사진을 모두 받아 둔다 (여행지에서 인터넷 없이도 보이게)
    if (!navigator.onLine || !("caches" in window) || location.protocol === "file:") return;
    (async () => { try { const c = await caches.open("nzt-guide"); for (const x of GUIDE) { if (!x.img) continue; const u = "guide/" + x.img + ".jpg"; if (!(await c.match(u))) { const r = await fetch(u); if (r.ok) await c.put(u, r); } } } catch { /* 다음에 다시 */ } })();
  }, []);
  const pick = (k) => { C.S.storySel = k; setG(k); setOpen(null); stop(); window.scrollTo({ top: 0 }); };
  const stop = () => { canSpeak && speechSynthesis.cancel(); setSp(null); };
  const speak = (x) => {
    if (sp === x.n) { stop(); return; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance([x.n + ".", x.short, ...x.body, ...(x.see ? ["여기서 찾아보기.", ...x.see] : [])].join(" "));
    u.lang = "ko-KR"; u.rate = 0.95; u.onend = u.onerror = () => setSp((c) => (c === x.n ? null : c));
    setSp(x.n); speechSynthesis.speak(u);
  };
  return (
    <View>
      <Card>
        <H3>📖 여행지 해설</H3>
        <p className="text-[14.5px] text-sub">가이드가 없어도 지금 보는 곳의 이야기를 읽을 수 있어요. 제목을 누르면 펼쳐지고, "읽어 주기"를 누르면 소리로 들려줘요.</p>
        <div className="noscroll -mx-1 mt-2 flex gap-2 overflow-x-auto px-1 py-1.5">{GROUPS.map((x) => <Chip key={x.k} group="story" on={x.k === g} today={tg.includes(x)} onClick={() => pick(x.k)}>{x.em} {x.n}</Chip>)}</div>
        {tg.length > 0 && <div className="mt-1 text-[12.5px] text-dim">주황 테두리는 오늘 일정에 맞는 해설이에요.</div>}
        <div className="mt-3 text-[15.5px] leading-[1.6]">{grp.lead}</div>
      </Card>
      {list.map((x) => <Item key={x.n} x={x} open={open === x.n} onToggle={() => setOpen(open === x.n ? null : x.n)} speaking={sp === x.n} onSpeak={() => speak(x)} />)}
      <p className="px-2 pt-1 pb-3 text-[12.5px] text-dim">높이·연도 같은 숫자는 널리 알려진 값이에요. 개방 여부나 운영 시간은 현지 안내를 따르세요. 지도 위치는 대략이에요.</p>
    </View>
  );
}
