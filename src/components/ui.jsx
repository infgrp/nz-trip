// 글래스모피즘 기본 부품 (Tailwind + Framer Motion)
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
  primary: "bg-grad text-white shadow-blue",
  soft: "bg-white/80 text-acc shadow-soft",
  white: "bg-white text-[#0a6cf5] shadow-[0_10px_20px_-8px_rgba(0,40,110,.6)]",
  red: "text-white bg-[linear-gradient(135deg,#ff6f86,#e5334d)] shadow-[0_10px_20px_-8px_rgba(229,51,77,.7),inset_0_1px_0_rgba(255,255,255,.45)]",
  ghost: "bg-white/20 text-white border border-white/35",
};
export function Btn({ kind = "primary", sm, className, href, children, ...p }) {
  const cls = cx("inline-flex select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-bold no-underline", sm ? "px-3.5 py-2 text-[14px]" : "px-[18px] py-3 text-[16px]", KINDS[kind], className);
  return href
    ? <motion.a whileTap={{ scale: 0.93 }} className={cls} href={href} target="_blank" rel="noopener" {...p}>{children}</motion.a>
    : <motion.button whileTap={{ scale: 0.93 }} className={cls} {...p}>{children}</motion.button>;
}
const PILLS = { base: "bg-tint text-sub", acc: "bg-acc/15 text-acc", ok: "bg-ok/15 text-ok", warn: "bg-[rgba(217,130,0,.16)] text-warn", bad: "bg-bad/15 text-bad", white: "bg-white/90 text-[#0a6cf5]" };
export const Pill = ({ kind = "base", className, children, ...p }) => <span className={cx("inline-flex items-center gap-1 rounded-full px-[11px] py-1 text-[13px] font-bold", PILLS[kind], className)} {...p}>{children}</span>;

export function Chip({ on, today, children, sub, group = "chip", ...p }) {
  return (
    <motion.button whileTap={{ scale: 0.93 }} {...p}
      className={cx("relative flex-none rounded-full border px-4 py-2 text-[15px] font-bold backdrop-blur-md", on ? "border-white/50 text-white" : "border-white/80 bg-tint text-sub", today && "ring-2 ring-[#ffb020]")}>
      {on && <motion.span layoutId={group} transition={spring} className="bg-grad shadow-blue absolute inset-0 rounded-full" />}
      <span className="relative block">{children}{sub && <small className={cx("block text-center text-[11.5px] font-semibold", on ? "text-white/90" : "text-dim")}>{sub}</small>}</span>
    </motion.button>
  );
}
export function Switch({ on, onClick }) {
  return (
    <button onClick={onClick} aria-pressed={on} className={cx("flex h-8 w-[54px] flex-none items-center rounded-full p-[3px] shadow-[inset_0_1px_3px_rgba(12,64,128,.2)] transition-colors", on ? "justify-end bg-[linear-gradient(135deg,#2fd0a0,#12996a)]" : "justify-start bg-[rgba(110,135,160,.35)]")}>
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
        <motion.div key="bg" className="fixed inset-0 z-50 flex flex-col justify-end bg-[rgba(8,40,90,.32)] backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div onClick={(e) => e.stopPropagation()} className="glass glass-solid mx-auto max-h-[92vh] w-full max-w-[720px] overflow-y-auto rounded-t-[34px] px-[18px] pt-2 pb-[calc(var(--safe-b)+18px)]"
            initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 320, damping: 34 }}
            drag="y" dragControls={drag} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.7 }}
            onDragEnd={(_, i) => { if (i.offset.y > 110 || i.velocity.y > 600) onClose(); }}>
            <div onPointerDown={(e) => drag.start(e)} className="-mx-[18px] flex cursor-grab touch-none justify-center pt-1.5 pb-3.5"><span className="h-[5px] w-11 rounded-full bg-[rgba(10,60,120,.22)]" /></div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
