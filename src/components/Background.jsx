import { motion, useScroll, useTransform } from "framer-motion";

// 하늘 · 해(달) · 별 · 설산과 호수. 화면을 내리면 풍경이 천천히 따라 움직인다.
// 유리 뒤에서 천천히 떠다니는 색 구슬
const BLOBS = [
  { s: { left: "-12%", top: "16%", width: 260, height: 260, opacity: 0.6 }, x: [0, 60, 0], y: [0, 40, 0], d: 17 },
  { s: { right: "-14%", top: "38%", width: 300, height: 300, opacity: 0.55 }, x: [0, -70, 0], y: [0, -50, 0], d: 21 },
  { s: { left: "18%", top: "62%", width: 220, height: 220, opacity: 0.42 }, x: [0, 50, 0], y: [0, -60, 0], d: 24 },
  { s: { right: "8%", top: "78%", width: 200, height: 200, opacity: 0.4 }, x: [0, -40, 0], y: [0, 30, 0], d: 19 },
];
export default function Background() {
  const { scrollY } = useScroll();
  const y1 = useTransform(scrollY, [0, 1600], [0, 46]), y2 = useTransform(scrollY, [0, 1600], [0, -70]);
  return (
    <>
      <div className="sky" /><div className="stars" />
      {BLOBS.map((b, i) => <motion.div key={i} className="blob" style={{ ...b.s, background: `var(--b${i + 1})` }} animate={{ x: b.x, y: b.y, scale: [1, 1.18, 1] }} transition={{ duration: b.d, repeat: Infinity, ease: "easeInOut" }} />)}
      <motion.div className="orb" style={{ y: y2 }} animate={{ scale: [1, 1.06, 1] }} transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }} />
      <motion.svg className="scene" style={{ y: y1 }} viewBox="0 0 1200 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs><linearGradient id="lk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: "var(--lake1)" }} /><stop offset="1" style={{ stopColor: "var(--lake2)" }} /></linearGradient></defs>
        <path d="M0 330 L110 240 L190 290 L300 190 L400 280 L520 200 L640 300 L760 210 L880 290 L1000 220 L1100 280 L1200 230 V600 H0Z" style={{ fill: "var(--m1)" }} opacity=".8" />
        <path d="M-40 420 L180 190 L250 260 L330 150 L560 420Z" style={{ fill: "var(--m2)" }} />
        <path d="M180 190 L250 260 L228 300 L196 262 L160 306 L132 262Z M330 150 L400 232 L372 262 L336 226 L300 268 L282 222Z" style={{ fill: "var(--snow)" }} opacity=".92" />
        <path d="M520 430 L800 120 L860 190 L930 96 L1240 430Z" style={{ fill: "var(--m3)" }} />
        <path d="M800 120 L860 190 L838 240 L800 196 L756 250 L724 204Z M930 96 L1014 186 L984 222 L940 176 L900 228 L876 176Z" style={{ fill: "var(--snow)" }} opacity=".95" />
        <rect y="418" width="1200" height="260" fill="url(#lk)" />
        <path d="M0 419 H1200" stroke="#fff" strokeWidth="3" opacity=".6" />
        <path d="M120 468 H330 M520 500 H760 M860 458 H1040 M260 540 H420" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".35" />
      </motion.svg>
    </>
  );
}

// 큰 카드 아래에 깔리는 작은 풍경
export const HeroScene = () => (
  <svg className="hero-scene" viewBox="0 0 600 132" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 92 L70 52 L120 78 L190 34 L250 76 L330 40 L400 80 L470 50 L540 78 L600 56 V132 H0Z" fill="#bfe3ff" opacity=".75" />
    <path d="M120 104 L262 14 L292 40 L330 4 L470 104Z" fill="#fff" />
    <path d="M330 4 L470 104 H372 L346 58 L358 40Z" fill="#c4def6" />
    <path d="M120 104 L204 51 L226 68 L258 50 L286 72 L318 48 L344 66 L372 52 L470 104Z" fill="#7fb5e6" opacity=".6" />
    <rect y="102" width="600" height="30" fill="#43c9dc" />
    <path d="M0 102 H600" stroke="#fff" strokeWidth="2" opacity=".8" />
    <path d="M150 114 H250 M330 122 H440" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity=".55" />
  </svg>
);
