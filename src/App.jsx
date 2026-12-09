import { useEffect } from "react";
import { AnimatePresence, LayoutGroup, motion, MotionConfig } from "framer-motion";
import * as C from "./lib/core.js";
import Background from "./components/Background.jsx";
import { AlarmModal, BigSheet, GuideSheet, Toast } from "./components/overlays.jsx";
import { cx, spring } from "./components/ui.jsx";
import Today from "./views/Today.jsx";
import Plan from "./views/Plan.jsx";
import Move from "./views/Move.jsx";
import Near from "./views/Near.jsx";
import Info from "./views/Info.jsx";
import Story from "./views/Story.jsx";

const VIEWS = { today: Today, plan: Plan, move: Move, near: Near, story: Story, info: Info };
const I = (d) => <svg viewBox="0 0 24 24" className="h-6 w-6 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]">{d}</svg>;
const TABS = [
  ["today", "오늘", I(<><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" /></>)],
  ["plan", "일정", I(<><rect x="3.5" y="5" width="17" height="15.5" rx="3.5" /><path d="M3.5 10h17M8 3v4M16 3v4M8 14.5h3M8 17.5h6" /></>)],
  ["move", "교통", I(<><rect x="4.5" y="3.5" width="15" height="14" rx="3.5" /><path d="M4.5 11.5h15M8 20.5l1-3M16 20.5l-1-3M8.5 14.6h.01M15.5 14.6h.01M9 7.5h6" /></>)],
  ["near", "주변", I(<><path d="M12 21.5s7-6.2 7-11.5a7 7 0 1 0-14 0c0 5.3 7 11.5 7 11.5z" /><circle cx="12" cy="10" r="2.6" /></>)],
  ["story", "해설", I(<><path d="M12 6.5c-2-1.6-4.6-2-8-2v13c3.400 0 6 .4 8 2 2-1.600 4.600-2 8-2v-13c-3.400 0-6 .4-8 2z" /><path d="M12 6.5v13" /></>)],
  ["info", "정보", I(<><circle cx="12" cy="12" r="9" /><path d="M12 11v5.500M12 7.6h.01" /></>)],
];

export default function App() {
  C.useApp();
  const t = C.now(), View = VIEWS[C.S.view] || Today, gps = C.gpsText(), nx = C.nextTrans(t), np = nx && C.plan(nx, t), urgent = np && ["bad", "warn"].includes(np.st.c);
  const sky = C.skyOf(t);
  useEffect(() => { document.body.dataset.sky = sky; }, [sky]);
  useEffect(() => {
    if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").then(C.setSW).catch(() => {});
    (async () => { try { const p = await navigator.permissions?.query({ name: "geolocation" }); if (C.SIMPOS() || (p && p.state === "granted") || C.LS.get("gpsOn")) C.startGPS(); } catch { if (C.SIMPOS()) C.startGPS(); } })();
    const shared = C.importShare(), h = location.hash.slice(1);
    C.S.view = shared ? "info" : VIEWS[h] ? h : "today"; C.bump();
    C.refreshRate();
    if (C.LS.get("wakeWanted")) C.toggleWake(true).catch(() => {});
    let last = -1;
    const iv = setInterval(() => { C.checkAlarms(); const m = Math.floor(C.now() / C.MIN); if (m !== last) { last = m; C.bump(); } }, 1000);
    const vis = () => { if (document.hidden) return; C.refreshRate(); if (C.LS.get("wakeWanted") && !C.S.wake) C.toggleWake(true); C.checkAlarms(); C.bump(); };
    document.addEventListener("visibilitychange", vis);
    return () => { clearInterval(iv); document.removeEventListener("visibilitychange", vis); };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <Background />
      <header className="sticky top-0 z-20 px-3.5 pt-[calc(var(--safe-t)+10px)] pb-2">
        <motion.div initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={spring} className="glass mx-auto flex max-w-[692px] items-center gap-2.5 rounded-full py-2 pr-2.5 pl-2">
          <img src="icon-192.png" alt="" className="h-[38px] w-[38px] flex-none rounded-[13px] shadow-[0_4px_10px_-2px_rgba(12,64,128,.35)]" />
          <div className="min-w-0 flex-1 leading-tight"><h1 className="truncate text-[16.5px] font-extrabold">뉴질랜드 환갑여행</h1><div className="tnum text-[12.5px] font-semibold whitespace-nowrap text-sub">뉴질랜드 {C.hm(t, 13)} · 한국 {C.hm(t, 9)}</div></div>
          <motion.button whileTap={{ scale: 0.92 }} onClick={C.startGPS} className={cx("rounded-full px-3 py-2 text-[12.5px] font-bold whitespace-nowrap", gps.on ? "pill-ok" : "solid-acc")}>📍 {gps.t}</motion.button>
        </motion.div>
      </header>

      <main className="mx-auto max-w-[720px] px-3.5 pt-0.5 pb-[calc(var(--safe-b)+118px)]">
        <AnimatePresence mode="wait" initial={false}><View key={C.S.view} /></AnimatePresence>
      </main>

      <motion.nav initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...spring, delay: 0.1 }}
        className="glass fixed inset-x-3 bottom-[calc(var(--safe-b)+12px)] z-30 mx-auto grid max-w-[560px] grid-cols-6 gap-0 rounded-full p-1.5">
        <LayoutGroup id="tabs">
          {TABS.map(([k, n, ic]) => {
            const on = C.S.view === k;
            return (
              <motion.button key={k} whileTap={{ scale: 0.9 }} onClick={() => C.show(k)} className={cx("relative flex flex-col items-center gap-0.5 rounded-full pt-2 pb-1.5 text-[11.5px] font-bold transition-colors", on ? "text-white" : "text-sub")}>
                {on && <motion.span layoutId="tab-pill" transition={spring} className="solid-acc absolute inset-0 rounded-full" />}
                <motion.span className="relative" animate={{ y: on ? -1 : 0, scale: on ? 1.08 : 1 }}>{ic}</motion.span><span className="relative">{n}</span>
                {k === "move" && urgent && <motion.span animate={{ scale: [1, 1.35, 1] }} transition={{ duration: 1, repeat: Infinity }} className="absolute top-1 right-[24%] h-2.5 w-2.5 rounded-full border-2 border-white bg-bad" />}
              </motion.button>
            );
          })}
        </LayoutGroup>
      </motion.nav>

      <GuideSheet /><BigSheet /><AlarmModal /><Toast />
    </MotionConfig>
  );
}
