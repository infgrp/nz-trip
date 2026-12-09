import { useEffect, useState } from "react";
import { ADDR, BOOK, BUDGET, FLIGHTS, MED_STEPS, PHRASES, PLACES, SOUVENIR, STAYS, TIPS } from "../data.js";
import * as C from "../lib/core.js";
import { Tips } from "../components/parts.jsx";
import { Attach, Btn, Card, H3, Leg, Pill, Row, View } from "../components/ui.jsx";
import { AnimatePresence, motion } from "framer-motion";

const won = (v) => "₩" + v.toLocaleString("ko-KR");
const Td = ({ className = "", ...p }) => <td className={"border-b border-line px-1 py-2.5 align-top " + className} {...p} />;
const Call = ({ href, icon, n, sub, sos }) => (
  <motion.a whileTap={{ scale: 0.97 }} href={href} className={"mt-2 flex items-center gap-3 rounded-[22px] px-4 py-3.5 no-underline " + (sos ? "bg-[linear-gradient(135deg,#ff6f86,#e5334d)] text-white shadow-[0_14px_24px_-12px_rgba(229,51,77,.8),inset_0_1px_0_rgba(255,255,255,.4)]" : "well text-ink")}>
    <span className="text-[26px]">{icon}</span><div><div className="text-[22px] leading-tight font-black tracking-tight">{n}</div><div className="text-[14.5px]">{sub}</div></div></motion.a>
);
function Fold({ title, children }) {   // 접었다 펴는 묶음
  const [o, setO] = useState(false);
  return (
    <div className="mt-2">
      <button onClick={() => setO(!o)} className={"flex w-full items-center rounded-2xl border px-3.5 py-2.5 text-left font-bold " + (o ? "border-acc bg-[color-mix(in_srgb,var(--acc)_12%,transparent)] text-hi" : "border-[var(--well-line)] bg-[var(--well)]")}>{title}<span className="flex-1" /><motion.span animate={{ rotate: o ? 180 : 0 }}>⌄</motion.span></button>
      <AnimatePresence initial={false}>{o && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">{children}</motion.div>}</AnimatePresence>
    </div>
  );
}
function Tools() {
  const rate = C.rate(), spend = C.LS.get("spend", []), sumN = spend.reduce((s, x) => s + x.a, 0);
  const [n, setN] = useState(""), [k, setK] = useState(""), [w, setW] = useState(""), [a, setA] = useState("");
  useEffect(() => { C.refreshRate(); }, []);
  const add = () => { const v = parseFloat(a); if (!v) { C.toast("금액을 넣어 주세요"); return; } C.LS.set("spend", [...spend, { t: C.now(), w: w.trim() || "지출", a: v }]); setW(""); setA(""); };
  return (
    <Card>
      <H3>🧰 여행 도구</H3>
      <div className="border-b border-line pb-3">
        <b>💱 환율 계산기</b> <span className="text-[12.5px] text-dim">1 NZD = {rate.v.toFixed(1)}원 ({C.rateNote(rate)})</span>
        <div className="text-[12.5px] text-dim">은행 사이 기준 환율이에요. 카드로 결제하면 수수료만큼 조금 더 나와요.</div>
        <Row className="mt-2"><input className="flex-1" type="number" inputMode="decimal" placeholder="뉴질랜드 달러" value={n} onChange={(e) => { setN(e.target.value); setK(e.target.value ? Math.round(+e.target.value * rate.v) : ""); }} /><span>NZD</span></Row>
        <Row className="mt-1.5"><input className="flex-1" type="number" inputMode="numeric" placeholder="원" value={k} onChange={(e) => { setK(e.target.value); setN(e.target.value ? (+e.target.value / rate.v).toFixed(2) : ""); }} /><span>원</span></Row>
      </div>
      <div className="border-b border-line py-3">
        <Row><b>🧾 지출 기록</b><span className="flex-1" /><Pill kind="acc">NZ${sumN.toFixed(2)} ≈ {Math.round(sumN * rate.v).toLocaleString("ko-KR")}원</Pill></Row>
        <Row className="mt-2 flex-wrap"><input className="min-w-[140px] flex-[2]" placeholder="어디에 (예: 퍼그버거)" value={w} onChange={(e) => setW(e.target.value)} /><input className="min-w-[80px] flex-1" type="number" inputMode="decimal" placeholder="NZ$" value={a} onChange={(e) => setA(e.target.value)} /><Btn sm onClick={add}>적기</Btn></Row>
        {spend.length ? <table className="mt-2 w-full text-[15px]"><tbody>{spend.map((x, i) => [x, i]).reverse().slice(0, 30).map(([x, i]) => <tr key={i}><Td className="text-[14px]">{C.md(x.t)}</Td><Td>{x.w}</Td><Td className="tnum text-right whitespace-nowrap">NZ${x.a.toFixed(2)}</Td><Td className="w-8"><Btn sm kind="soft" className="!px-2 !py-0.5" onClick={() => C.LS.set("spend", spend.filter((_, j) => j !== i))}>✕</Btn></Td></tr>)}</tbody></table>
          : <div className="mt-1.5 text-[12.5px] text-dim">카드·현금으로 쓴 돈을 적어 두면 원화 합계를 보여 줘요.</div>}
      </div>
      <div className="border-b border-line py-3"><b>🚕 택시 기사에게 보여 줄 숙소 주소</b><div className="mt-2.5 flex flex-wrap gap-2">{ADDR.map((x, i) => <Btn key={i} sm kind="soft" onClick={() => C.openSheet({ type: "addr", i })}>{x[0]}</Btn>)}</div></div>
      <div className="pt-3"><b>🗣️ 상황별 영어 한마디</b> <span className="text-[12.5px] text-dim">누르면 크게 보여 줘요</span>
        {PHRASES.map(([g, list], gi) => <Fold key={g} title={g}>{list.map((p, pi) => <button key={pi} onClick={() => C.openSheet({ type: "phrase", g: gi, i: pi })} className="block w-full border-b border-line px-1 py-3 text-left last:border-b-0"><div className="text-[14.5px] text-sub">{p[0]}</div><div className="font-bold">{p[1]}</div></button>)}</Fold>)}
      </div>
    </Card>
  );
}
function Vault() {
  const bk = C.book();
  return (
    <Card>
      <H3>🔖 예약번호 보관함</H3>
      <p className="mb-2 text-[14.5px] text-sub">여기에 적은 번호는 이 휴대폰에만 저장돼요. 일정과 교통 화면에 함께 나오고, 누르면 크게 보여 줘요.</p>
      {BOOK.map((r) => <div key={r.k} className="border-b border-line py-2.5 last:border-b-0"><Row className="flex-wrap"><label className="flex-[1_1_150px] text-[14.5px]" htmlFor={"bk-" + r.k}>{r.label}</label><input id={"bk-" + r.k} key={bk[r.k] || ""} defaultValue={bk[r.k] || ""} onBlur={(e) => { if (e.target.value.trim() !== (bk[r.k] || "")) { C.setBook(r.k, e.target.value); C.toast(e.target.value.trim() ? "저장했어요 (이 휴대폰에만)" : "지웠어요"); } }} placeholder="번호" autoCapitalize="characters" autoComplete="off" className="flex-[1_1_130px] font-bold tracking-wider" /></Row>{r.docs && <div className="mt-1.5 flex flex-wrap gap-1.5">{r.docs.map((d) => <a key={d[1]} href={d[1]} target="_blank" rel="noopener" className="gbtn rounded-full px-2.5 py-1 text-[12.5px] font-bold no-underline">{d[0]}</a>)}</div>}<Attach k={r.k} compact /></div>)}
      <div className="mt-3.5 flex flex-wrap gap-2"><Btn sm onClick={C.doShare}>👨‍👩‍👧 가족에게 보내기</Btn><Btn sm kind="soft" onClick={C.shareBundle}>📦 첨부 파일까지 보내기</Btn><label className="gbtn inline-flex cursor-pointer items-center rounded-full px-3.5 py-2 text-[14px] font-bold">📥 받은 꾸러미 넣기<input type="file" accept=".txt,text/plain" hidden onChange={(e) => { const f = e.target.files[0]; e.target.value = ""; if (f) C.importBundle(f); }} /></label></div>
      <p className="mt-2 text-[12.5px] text-dim">"첨부 파일까지 보내기"는 예약번호, 바꾼 시각, 첨부한 사진·PDF 를 파일 하나(nz-trip-family.txt)에 담아요. 받은 사람은 그 파일을 휴대폰에 저장한 뒤 "받은 꾸러미 넣기"에서 고르면 돼요.</p>
      <p className="mt-2 text-[12.5px] text-dim">예약번호와 바꾼 시각을 링크 하나에 담아 보내요. 받은 사람이 그 링크로 앱을 열면 자기 휴대폰에 들어와요. 링크를 가진 사람은 번호를 볼 수 있으니 가족 대화방에만 보내세요.</p>
      <p className="mt-2 text-[12.5px] text-dim">항목 아래의 작은 버튼은 그 예약의 노션 문서(티켓·영수증)를 열어요. 노션에 로그인한 가족만 열 수 있어요.</p>
    </Card>
  );
}
function Settings() {
  const sp = C.SIMPOS(), [tv, setTv] = useState("2027-02-16T07:40"), [pk, setPk] = useState(sp ? sp.k : "");
  return (
    <Card>
      <H3>⚙️ 설정 · 미리보기</H3>
      <p className="mb-2 text-[14.5px] text-sub">여행 전에 앱이 그날 어떻게 보이는지 미리 볼 수 있어요.</p>
      <Row className="flex-wrap"><input type="datetime-local" value={tv} onChange={(e) => setTv(e.target.value)} className="min-w-[200px] flex-1" /><Btn sm onClick={() => { if (!tv) return; C.setSim(Date.parse(tv + ":00+13:00")); C.toast("미리보기 시각으로 바꿨어요"); C.show("today"); }}>이 시각으로 보기</Btn>{C.S.sim && <Btn sm kind="soft" onClick={() => C.setSim(null)}>실제 시각</Btn>}</Row>
      <div className="mt-1 mb-3 text-[12.5px] text-dim">뉴질랜드 시각으로 입력하세요.</div>
      <Row className="flex-wrap"><select value={pk} onChange={(e) => setPk(e.target.value)} className="min-w-[200px] flex-1"><option value="">가상 위치 없음 (실제 GPS)</option>{Object.entries(PLACES).filter(([, p]) => p.region !== "kr").map(([k, p]) => <option key={k} value={k}>{p.ko}</option>)}</select><Btn sm onClick={() => C.setSimPos(pk)}>적용</Btn></Row>
      <div className="mt-3.5 flex flex-wrap gap-2"><Btn sm kind="soft" onClick={() => { C.LS.set("fired", {}); C.LS.set("snooze", []); C.toast("알람 기록을 지웠어요"); }}>알람 기록 지우기</Btn><Btn sm kind="soft" onClick={() => { if (confirm("체크한 준비물과 더한 물건을 모두 지울까요?")) { C.LS.set("pack", {}); C.LS.set("packx", {}); } }}>체크리스트 초기화</Btn></div>
      <p className="mt-3 text-[12.5px] text-dim">모든 기록은 이 휴대폰에만 저장돼요. 지도: © OpenStreetMap · 날씨: Open-Meteo</p>
    </Card>
  );
}

export default function Info() {
  const total = BUDGET.reduce((s, x) => s + (x[1] || 0), 0), bk = C.book();
  return (
    <View>
      <Tools />
      <Vault />
      <Card>
        <H3>🆘 응급 상황</H3>
        <Call sos href="tel:111" icon="🚑" n="111" sub="생명이 위험하면 즉시 (경찰·구급·소방)" />
        <Call href="tel:0800611116" icon="☎️" n="0800 611 116" sub="Healthline — 응급인지 모르겠을 때 (24시간 무료)" />
        <Call href="tel:+6434410500" icon="🏥" n="03 441 0500" sub="퀸스타운 메디컬 센터" />
        <div className="mt-3 flex flex-wrap gap-2"><Btn sm kind="soft" onClick={() => C.openGuide(C.placeTarget("qtMed"))}>🧭 퀸스타운 메디컬 센터</Btn><Btn sm kind="soft" onClick={() => C.openGuide(C.placeTarget("chHosp"))}>🧭 크라이스트처치 병원</Btn></div>
        <p className="mt-2.5 mb-1 text-[14.5px]"><b>테카포</b>: 여기서 아프면 답이 없다. 전화로 진료 가능한 곳을 먼저 확인 (등산할 때 특히 조심).</p>
        <table className="mt-2 w-full text-[15px]"><tbody><tr className="text-left text-[13px] text-sub"><th className="py-1">상황</th><th>어디로</th><th>예시</th></tr>{MED_STEPS.map((r, i) => <tr key={i}><Td>{r[0]}</Td><Td><b>{r[1]}</b></Td><Td>{r[2]}</Td></tr>)}</tbody></table>
        <div className="mt-2.5 text-[14.5px] text-sub">진료 전에 전화로 물어보기 (화면을 보여 줘도 돼요):</div>
        <div className="well mt-2 rounded-[20px] p-4 text-[19px] font-bold">We are tourists from South Korea. We're not enrolled with a GP. Can we see a doctor as casual patients?</div>
        <ol className="mt-2.5 list-decimal space-y-0.5 pl-5 text-[14.5px]"><li>여권과 여행자 보험 정보를 가지고 진료받는다.</li><li>영수증·진료 기록·처방전·검사 결과를 보관한다.</li><li>다친 경우 의료진에게 ACC(사고 보상) 청구 대상인지 물어본다.</li><li>이후 보험사에 연락해 보험금 청구나 직접 지불 서비스를 확인한다.</li></ol>
      </Card>
      <Card><H3>✈️ 항공편</H3><table className="w-full text-[15px]"><tbody>{FLIGHTS.map((f, i) => { const num = bk[i < 2 ? "air1" : "air2"]; return <tr key={i}><Td><b>{f[1]}</b><div className="text-[14px] text-sub">{f[0]}</div></Td><Td>{f[2]}{num && <div><button className="text-[14px] font-bold text-hi underline" onClick={() => C.openSheet({ type: "event", id: ["ke411", "nz637", "qf132", "ke408"][i] })}>예약번호 {num}</button></div>}</Td></tr>; })}</tbody></table></Card>
      <Card><H3>🏨 숙소</H3>{STAYS.map((s) => <div key={s[3]} className="flex items-center gap-3 border-b border-line py-3 last:border-b-0"><div className="grid h-12 w-12 flex-none place-items-center well rounded-2xl text-[23px]">🏨</div><div className="min-w-0 flex-1"><div className="font-extrabold tracking-tight">{s[1]}</div><div className="text-[14px] text-sub">{s[0]} · {s[2]}</div></div><div className="flex flex-col gap-1.5"><Btn sm kind="soft" onClick={() => C.openGuide(C.placeTarget(s[3]))}>안내</Btn>{s[4] && <Btn sm kind="soft" href={s[4]}>📄 문서</Btn>}</div></div>)}</Card>
      <Card><H3>💴 여행 경비</H3><table className="w-full text-[15px]"><tbody>{BUDGET.map((b, i) => <tr key={i}><Td>{b[0]}</Td><Td className="tnum text-right whitespace-nowrap">{b[1] ? won(b[1]) : <span className="text-sub">미정</span>}</Td></tr>)}<tr><th className="py-2 text-left">합계 (정해진 것)</th><th className="tnum text-right text-[17px]">{won(total)}</th></tr></tbody></table></Card>
      <Card><H3>🛍️ 기념품</H3>{SOUVENIR.map((s, i) => <Leg key={i} icon="🎁"><b>{s[0]}</b><div className="text-[14.5px] text-sub">{s[1]}</div></Leg>)}</Card>
      <Tips title="🧳 꿀팁" list={TIPS} />
      <Settings />
    </View>
  );
}
