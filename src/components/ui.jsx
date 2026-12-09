// 글래스모피즘 기본 부품 (Tailwind + Framer Motion)
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import * as C from "../lib/core.js";
import { AnimatePresence, motion, useDragControls } from "framer-motion";

export const cx = (...a) => a.filter(Boolean).join(" ");
export const spring = { type: "spring", stiffness: 380, damping: 30 };
export const listV = { hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.03 } } };
export const itemV = { hidden: { opacity: 0, y: 22, scale: 0.97 }, show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 300, damping: 28 } } };

// 화면 하나: 카드들이 차례로 떠오른다
export const View = ({ children }) => (
  <motion.section variants={listV} initial="hidden" animate="show" exit={{ opacity: 0, y: -10, transition: { duration: 0.14 } }}>{children}</motion.section>
);
export const Card = ({ className, children, pad = "p-5", ...p }) => (
  <motion.div variants={itemV} className={cx("glass my-3.5 rounded-[28px]", pad, className)} {...p}>{children}</motion.div>
);
export const H3 = ({ children, className }) => <h3 className={cx("mb-2.5 text-[18px] font-extrabold tracking-tight", className)}>{children}</h3>;

const KINDS = {
  primary: "solid-acc",
  soft: "gbtn",
  white: "bg-white text-[#0a5fe0] shadow-[0_10px_24px_-10px_rgba(0,30,90,.65)]",
  red: "text-white bg-[linear-gradient(135deg,#ff6f86,#e5334d)] shadow-[0_10px_20px_-8px_rgba(229,51,77,.7),inset_0_1px_0_rgba(255,255,255,.45)]",
  ghost: "border border-white/45 bg-white/[.16] text-white",
};
export function Btn({ kind = "primary", sm, className, href, children, ...p }) {
  const cls = cx("inline-flex select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-bold no-underline", sm ? "px-3.5 py-2 text-[14px]" : "px-[18px] py-3 text-[16px]", KINDS[kind], className);
  return href
    ? <motion.a whileTap={{ scale: 0.93 }} className={cls} href={href} target="_blank" rel="noopener" {...p}>{children}</motion.a>
    : <motion.button whileTap={{ scale: 0.93 }} className={cls} {...p}>{children}</motion.button>;
}
const PILLS = { base: "pill-base", acc: "pill-acc", ok: "pill-ok", warn: "pill-warn", bad: "pill-bad", solid: "pill-solid" };
export const Pill = ({ kind = "base", className, children, ...p }) => <span className={cx("inline-flex items-center gap-1 rounded-full px-[11px] py-1 text-[13px] font-bold", PILLS[kind], className)} {...p}>{children}</span>;

export function Chip({ on, today, children, sub, group = "chip", ...p }) {
  return (
    <motion.button whileTap={{ scale: 0.93 }} {...p}
      className={cx("relative flex-none rounded-full border px-4 py-2 text-[15px] font-bold backdrop-blur-md", on ? "border-transparent text-white" : "chip-off", today && "ring-[3px] ring-[#ff9d0a]")}>
      {on && <motion.span layoutId={group} transition={spring} className="solid-acc absolute inset-0 rounded-full" />}
      <span className="relative block">{children}{sub && <small className={cx("block text-center text-[11.5px] font-semibold", on ? "text-white/85" : "text-dim")}>{sub}</small>}</span>
    </motion.button>
  );
}
export function Switch({ on, onClick }) {
  return (
    <button onClick={onClick} aria-pressed={on} className={cx("flex h-8 w-[54px] flex-none items-center rounded-full p-[3px] shadow-[inset_0_1px_3px_rgba(12,64,128,.2)] transition-colors", on ? "justify-end bg-[linear-gradient(135deg,#2fd0a0,#12996a)]" : "justify-start bg-rail")}>
      <motion.span layout transition={{ type: "spring", stiffness: 600, damping: 32 }} className="block h-[26px] w-[26px] rounded-full bg-white shadow-[0_2px_5px_rgba(0,0,0,.25)]" />
    </button>
  );
}
export const Row = ({ className, children, ...p }) => <div className={cx("flex items-center gap-2.5", className)} {...p}>{children}</div>;
export const Leg = ({ icon, children, right }) => (
  <div className="flex items-start gap-2.5 border-b border-line py-3 last:border-b-0"><span className="text-[22px] leading-tight">{icon}</span><div className="min-w-0 flex-1">{children}</div>{right}</div>
);

// 아래에서 올라오는 창. 손잡이를 잡고 아래로 끌면 닫힌다.
export function Sheet({ open, onClose, children }) {
  const drag = useDragControls();
  return (
    <AnimatePresence>
      {open && (
        <motion.div key="bg" className="fixed inset-0 z-50 flex flex-col justify-end bg-[rgba(4,24,70,.28)] backdrop-blur-[3px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div onClick={(e) => e.stopPropagation()} className="glass glass-solid mx-auto max-h-[92vh] w-full max-w-[720px] overflow-y-auto rounded-t-[34px] px-[18px] pt-2 pb-[calc(var(--safe-b)+18px)]"
            initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 320, damping: 34 }}
            drag="y" dragControls={drag} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.7 }}
            onDragEnd={(_, i) => { if (i.offset.y > 110 || i.velocity.y > 600) onClose(); }}>
            <div onPointerDown={(e) => drag.start(e)} className="-mx-[18px] flex cursor-grab touch-none justify-center pt-1.5 pb-3.5"><span className="h-[5px] w-11 rounded-full bg-rail" /></div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// 확인 메일 화면·티켓을 예약에 붙여 두는 칸. 파일은 이 휴대폰에만 저장된다.
export function Attach({ k, compact }) {
  const [list, setList] = useState([]), [big, setBig] = useState(null), ver = C.S.files || 0, inp = useRef(null);
  useEffect(() => { let on = true, made = []; C.listFiles(k).then((a) => { if (!on) return; setList(a.map((f) => { const u = URL.createObjectURL(f.blob); made.push(u); return { ...f, u }; })); }); return () => { on = false; made.forEach((u) => URL.revokeObjectURL(u)); }; }, [k, ver]);
  const isImg = (f) => (f.type || "").startsWith("image/");
  return (
    <div className={compact ? "mt-1.5" : "mt-6 text-left"}>
      {!compact && <div className="mb-2 text-[13px] font-bold text-sub">확인 메일·티켓 첨부 (이 휴대폰에만 저장)</div>}
      {list.length > 0 && <div className="mb-2 flex flex-wrap gap-2">{list.map((f) => (
        <div key={f.id} className="relative">
          {isImg(f) ? <button onClick={() => setBig(f)} className="block overflow-hidden rounded-xl border border-line"><img src={f.u} alt={f.name} className={compact ? "h-14 w-14 object-cover" : "h-24 w-24 object-cover"} /></button>
            : <a href={f.u} target="_blank" rel="noopener" download={f.name} className={"flex flex-col items-center justify-center rounded-xl border border-line bg-white/30 px-1 text-center text-[11px] font-bold break-all " + (compact ? "h-14 w-14" : "h-24 w-24")}><span className="text-[20px]">📄</span><span className="line-clamp-2">{f.name}</span></a>}
          <button aria-label="첨부 지우기" onClick={() => { if (confirm(`"${f.name}" 첨부를 지울까요?`)) C.delFile(f.id); }} className="absolute -top-1.5 -right-1.5 grid h-6 w-6 place-items-center rounded-full bg-bad text-[13px] font-black text-white">×</button>
        </div>))}</div>}
      <input ref={inp} type="file" accept="image/*,application/pdf" multiple hidden onChange={(e) => { const fs = [...e.target.files]; e.target.value = ""; if (fs.length) C.addFiles(k, fs); }} />
      {compact ? <button onClick={() => inp.current.click()} className="rounded-full border border-line bg-white/20 px-2.5 py-1 text-[12.5px] font-bold">📎 첨부{list.length ? ` (${list.length})` : ""}</button>
        : <><Btn sm kind="soft" onClick={() => inp.current.click()}>📎 사진·PDF 첨부하기</Btn><div className="mt-2 text-[12.5px] text-dim">확인 메일을 화면 캡처하거나 PDF 로 저장해서 넣어 두면, 인터넷이 없어도 여기서 바로 보여 줄 수 있어요.</div></>}
      {big && createPortal(<div className="fixed inset-0 z-[95] flex flex-col bg-black/92" onClick={() => setBig(null)}><div className="p-3 text-right"><span className="rounded-full bg-white px-4 py-2 text-[15px] font-bold text-black">닫기</span></div><div className="min-h-0 flex-1 overflow-auto"><img src={big.u} alt={big.name} className="mx-auto w-full max-w-none" /></div></div>, document.body)}
    </div>
  );
}
