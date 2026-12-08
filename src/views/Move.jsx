import * as C from "../lib/core.js";
import { NextCard } from "../components/parts.jsx";
import { Btn, Card, cx, H3, Leg, Pill, Switch, View } from "../components/ui.jsx";

const PK = { bad: "bad", warn: "warn", here: "acc", ok: "ok", past: "base" };
export default function Move() {
  const t = C.now(), perm = "Notification" in window ? Notification.permission : "unsupported", pos = C.S.pos;
  let lastDay = null;
  return (
    <View>
      <Card>
        <H3>⏰ 교통 알람</H3>
        <p className="mb-2 text-[14.5px] text-sub">버스·투어·비행기마다 <b>출발 30분 전 준비</b>, <b>출발할 시각</b>, <b>도착해야 할 시각</b>에 울려요. 위치를 켜면 지금 있는 곳에서 걸어갈 시간을 계산해 출발 시각을 맞춰요.</p>
        <Leg icon="📍" right={!pos && <Btn sm onClick={C.startGPS}>켜기</Btn>}><b>위치 정보</b><div className="text-[14.5px] text-sub">{pos ? `켜짐 · 정확도 ±${Math.round(C.S.acc)} m` : "꺼짐 — 켜야 거리를 알 수 있어요"}</div></Leg>
        <Leg icon="🔔" right={perm === "default" && <Btn sm onClick={() => C.askNotify().then(C.bump)}>허용</Btn>}><b>알림 허용</b><div className="text-[14.5px] text-sub">{perm === "granted" ? "켜짐" : perm === "denied" ? "꺼짐 — 브라우저 설정에서 허용" : perm === "unsupported" ? "이 브라우저는 알림이 없어요 (iPhone은 홈 화면에 추가하면 됨)" : "아직 안 물어봄"}</div></Leg>
        <Leg icon="📱" right={<Switch on={!!C.S.wake} onClick={() => { C.LS.set("wakeWanted", !C.S.wake); C.toggleWake(); }} />}><b>알람 대기 모드</b><div className="text-[14.5px] text-sub">화면이 꺼지지 않게 해서 알람을 확실히 울려요. 이동 직전에 켜 두세요.</div></Leg>
        <Leg icon="📅" right={<Btn sm onClick={C.ics}>받기</Btn>}><b>휴대폰 캘린더에 알람 넣기</b><div className="text-[14.5px] text-sub">앱을 닫아도 휴대폰이 알려 줘요. 시간을 바꾼 뒤에는 다시 넣으세요.</div></Leg>
        <div className="mt-3"><Btn sm kind="soft" onClick={() => { C.unlockAudio(); C.ring("알람 소리 시험", "이렇게 울려요. 소리가 작으면 휴대폰 음량을 올려 주세요.", null); }}>🔊 알람 소리 시험</Btn></div>
        <p className="mt-2.5 text-[12.5px] text-dim">웹 앱은 완전히 닫히면 스스로 울릴 수 없어요. 앱 알람(켜 두기)과 캘린더 알람을 함께 쓰는 것이 가장 안전해요.</p>
      </Card>
      <NextCard t={t} />
      <Card>
        <H3>🚌 모든 이동</H3>
        {C.transSorted().map((e) => {
          const p = C.plan(e, t), off = C.evOff(e), num = C.numOf(e), head = e.day !== lastDay; lastDay = e.day;
          return (
            <div key={e.id}>
              {head && <div className="mt-3 text-[12.5px] font-extrabold text-acc">{e.day.label} · {e.day.date.slice(5).replace("-", "/")}</div>}
              <div className={cx("flex items-start gap-2.5 border-b border-line py-3", p.st.c === "past" && "opacity-50")}>
                <span className="text-[22px] leading-tight">{C.KIND[e.kind]}</span>
                <div className="min-w-0 flex-1">
                  <div className="font-extrabold"><span className="tnum">{C.hm(p.dep, off)}</span> {e.title}</div>
                  <div className="text-[14.5px] text-sub">📍 {p.P ? p.P.ko : ""} · {C.hm(p.at, off)}까지 도착 · {C.hm(p.leave, off)} 출발</div>
                  <div className="mt-1"><Pill kind={PK[p.st.c]}>{p.st.x}</Pill></div>
                  <div className="mt-2 flex flex-wrap gap-2"><Btn sm kind="soft" onClick={() => C.openGuide(C.placeTarget(e.wait.place))}>🧭 안내</Btn><Btn sm kind="soft" onClick={() => C.openSheet({ type: "time", id: e.id })}>시간 바꾸기</Btn>{num && <Btn sm kind="soft" onClick={() => C.openSheet({ type: "event", id: e.id })}>🔖 {num}</Btn>}</div>
                </div>
                <Switch on={C.alarmOn(e)} onClick={() => C.toggleAlarm(e)} />
              </div>
            </div>
          );
        })}
      </Card>
    </View>
  );
}
