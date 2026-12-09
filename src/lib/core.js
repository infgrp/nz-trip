// ═══════════ 뉴질랜드 환갑여행 — 화면과 무관한 계산·상태 ═══════════
import { useSyncExternalStore } from "react";
import { PLACES, FOOD, SIGHTS, REGION, DAYS, BOOK } from "../data.js";

// ─── 아주 작은 저장소: 값이 바뀌면 bump() 로 화면을 다시 그린다 ───
const subs = new Set();
let ver = 0;
export const bump = () => { ver++; subs.forEach((f) => f()); };
export const useApp = () => useSyncExternalStore((cb) => (subs.add(cb), () => subs.delete(cb)), () => ver);

export const LS = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem("nzt." + k)); return v ?? d; } catch { return d; } },
  set(k, v) { localStorage.setItem("nzt." + k, JSON.stringify(v)); bump(); },
};
export const WALK = 65;   // 걷는 속도 m/분 (천천히 걷는 어른 기준, 약 3.9 km/h)
export const MIN = 60e3, HOUR = 36e5, DAY = 864e5;

// 화면 상태 (위치, 미리보기 시각, 열린 창)
export const S = { pos: null, acc: 9999, head: null, watchId: null, sim: null, wake: null, ringing: null, guide: null, sheet: null, toast: null, view: "today", planSel: null };
const qs = new URLSearchParams(location.search);
if (qs.get("now")) S.sim = { t: Date.parse(qs.get("now")), real: Date.now() };
else if (LS.get("sim")) S.sim = LS.get("sim");

// ─── 시각 ───
export const now = () => (S.sim ? S.sim.t + (Date.now() - S.sim.real) : Date.now());
export const offOf = (s) => { const m = /([+-])(\d\d):(\d\d)$/.exec(s); return m ? (m[1] === "-" ? -1 : 1) * (+m[2] + m[3] / 60) : 13; };
export const offStr = (h) => (h < 0 ? "-" : "+") + String(Math.abs(h)).padStart(2, "0") + ":00";
export const shift = (ms, off) => new Date(ms + off * HOUR);
export const hm = (ms, off = 13) => shift(ms, off).toISOString().slice(11, 16);
const DOW = ["일", "월", "화", "수", "목", "금", "토"];
export const md = (ms, off = 13) => { const d = shift(ms, off); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}(${DOW[d.getUTCDay()]})`; };
export const over = () => LS.get("over", {});
export const evT = (e) => Date.parse(over()[e.id] || e.t);
export const evOff = (e) => offOf(e.t);
export const dur = (ms) => { const m = Math.round(Math.abs(ms) / MIN); if (m < 60) return `${m}분`; const h = Math.floor(m / 60), r = m % 60; return h >= 24 ? `${Math.floor(h / 24)}일 ${h % 24}시간` : `${h}시간${r ? ` ${r}분` : ""}`; };
export function setSim(t) { S.sim = t == null ? null : { t, real: Date.now() }; LS.set("sim", S.sim); if (t != null) LS.set("fired", {}); }
export const skyOf = (t = now()) => { const h = shift(t, 13).getUTCHours(); return h >= 21 || h < 5 ? "night" : h < 7 ? "dawn" : h >= 19 ? "dusk" : "day"; };

// 일정의 하루 구간
DAYS.forEach((d, i) => { d.i = i; d.off = (REGION[d.region] || {}).tz ?? 13; d.start = Date.parse(`${d.date}T00:00${offStr(d.off)}`); d.events.forEach((e) => (e.day = d)); });
export const TRIP = DAYS.filter((d) => d.key !== "pre");
export const EVENTS = TRIP.flatMap((d) => d.events);
export const TRANS = EVENTS.filter((e) => e.wait);
export function curDay(t = now()) {
  if (t < TRIP[0].start) return { state: "pre", day: DAYS[0] };
  const last = TRIP[TRIP.length - 1], endT = evT(last.events[last.events.length - 1]) + 2 * HOUR;
  if (t > endT) return { state: "after", day: last };
  let d = TRIP[0]; for (const x of TRIP) if (x.start <= t) d = x; return { state: "trip", day: d };
}

// ─── 위치 ───
export const SIMPOS = () => LS.get("simpos", null);
export function hav(a, b) { const R = 6371e3, r = Math.PI / 180, dl = (b.lat - a.lat) * r, dn = (b.lon - a.lon) * r; const h = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
export function bearing(a, b) { const r = Math.PI / 180, y = Math.sin((b.lon - a.lon) * r) * Math.cos(b.lat * r), x = Math.cos(a.lat * r) * Math.sin(b.lat * r) - Math.sin(a.lat * r) * Math.cos(b.lat * r) * Math.cos((b.lon - a.lon) * r); return (Math.atan2(y, x) / r + 360) % 360; }
export const fmtD = (m) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : m < 100e3 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m / 1000)} km`);
export const walkMin = (m) => Math.max(1, Math.ceil((m * 1.3) / WALK));   // 길이 굽은 만큼 1.3배
export function gpsText() {
  if (SIMPOS()) return { on: true, t: "가상 위치" };
  if (!S.pos) return { on: false, t: S.watchId == null ? "위치 켜기" : "찾는 중…" };
  return { on: true, t: `±${Math.round(S.acc)} m` };
}
export function startGPS() {
  const sp = SIMPOS(); if (sp) { S.pos = { lat: sp.lat, lon: sp.lon }; S.acc = 10; bump(); return; }
  if (!("geolocation" in navigator)) { toast("이 기기는 위치 정보를 쓸 수 없어요"); return; }
  if (S.watchId != null) return;
  S.watchId = navigator.geolocation.watchPosition((p) => { S.pos = { lat: p.coords.latitude, lon: p.coords.longitude }; S.acc = p.coords.accuracy; bump(); },
    (err) => { bump(); if (err.code === 1) toast("위치 권한이 꺼져 있어요. 브라우저 설정에서 위치를 허용해 주세요."); },
    { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
  LS.set("gpsOn", true);
}
export function setSimPos(k) {
  if (!k) { LS.set("simpos", null); S.pos = null; if (S.watchId != null) { navigator.geolocation.clearWatch(S.watchId); S.watchId = null; } startGPS(); toast("실제 위치로 바꿨어요"); return; }
  const p = PLACES[k]; LS.set("simpos", { k, lat: p.lat + 0.0004, lon: p.lon + 0.0006 }); startGPS(); toast("위치를 바꿨어요");
}
// 나침반: 값이 자주 바뀌므로 화면 전체를 다시 그리지 않고 듣는 쪽에만 알린다
const headSubs = new Set();
export const onHead = (f) => (headSubs.add(f), () => headSubs.delete(f));
let compassOn = false;
export function startCompass() {
  if (compassOn) return; compassOn = true;
  const h = (e) => { let v = null; if (e.webkitCompassHeading != null) v = e.webkitCompassHeading; else if (e.absolute && e.alpha != null) v = 360 - e.alpha; if (v != null) { S.head = v; headSubs.forEach((f) => f(v)); } };
  const go = () => { window.addEventListener("deviceorientationabsolute", h, true); window.addEventListener("deviceorientation", h, true); };
  if (typeof DeviceOrientationEvent !== "undefined" && DeviceOrientationEvent.requestPermission) DeviceOrientationEvent.requestPermission().then((r) => (r === "granted" ? go() : (compassOn = false))).catch(() => { compassOn = false; });
  else go();
}

// ─── 교통 대기 계획: 어디서, 언제 출발해야 하나 ───
export function stayOf(e) { const r = (PLACES[e.wait.place] || {}).region || e.day.region; return r === "qt" ? PLACES.ramada : r === "tk" ? PLACES.alpine : r === "ch" ? (e.day.key === "d9" ? PLACES.lylo : null) : null; }
export function plan(e, t = now(), noGps = false) {
  const P = PLACES[e.wait.place], dep = evT(e), at = dep - e.wait.lead * MIN, off = evOff(e), POS = S.pos;
  let dist = null, walk = 0, ride = 0, src = "plan";
  if (!noGps && POS && P) {
    dist = hav(POS, P);
    if (dist < 3000) { walk = dist < 40 ? 0 : walkMin(dist); src = "gps"; }                    // 걸어갈 거리
    else if (dist < 60e3) { ride = Math.ceil((dist * 1.4) / 500) + 10; src = "gps"; }           // 차·버스로 (시속 30 km + 기다리는 10분)
  }
  if (src === "plan") { const s = stayOf(e); if (s && P) { const d2 = hav(s, P); walk = d2 < 2500 && d2 > 30 ? walkMin(d2) : 0; } }
  const need = ride || (walk > 0 ? walk + 5 : 0), leave = at - need * MIN;
  const here = dist != null && dist <= Math.max(70, Math.min(S.acc, 150));
  const how = ride ? `버스·택시로 약 ${ride}분` : walk ? `걸어서 ${walk}분` : "";
  let st;
  if (t > dep + 3 * MIN) st = { c: "past", i: "✔︎", x: "지난 일정이에요" };
  else if (here) st = { c: "here", i: "🙋", x: t >= at ? "도착! 여기서 기다리세요 — 곧 와요" : `잘 왔어요. 여기서 기다리세요 (출발 ${dur(dep - t)} 전)` };
  else if (t >= at) st = { c: "bad", i: "🏃", x: src === "gps" ? `출발 ${dur(dep - t)} 전! 아직 ${fmtD(dist)} 떨어져 있어요` : `지금 ${P ? P.ko : "그곳"}에 있어야 해요` };
  else if (t >= leave) st = { c: "bad", i: ride ? "🚕" : "🚶", x: how ? `지금 출발하세요! ${how}` : "지금 출발하세요!" };
  else if (t >= leave - 30 * MIN) st = { c: "warn", i: "⏳", x: `${dur(leave - t)} 뒤에 출발하세요` };
  else st = { c: "ok", i: "😊", x: `여유 있어요 · ${md(leave, off)} ${hm(leave, off)}에 출발` };
  return { P, dep, at, dist, walk, ride, how, leave, src, here, st };
}
export const transSorted = () => [...TRANS].sort((a, b) => evT(a) - evT(b));
export function nextTrans(t = now()) { return transSorted().find((e) => evT(e) + 3 * MIN >= t) || null; }
export function setTime(e, hh, mm) {
  const o = over(); o[e.id] = `${e.t.slice(0, 10)}T${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}${offStr(evOff(e))}`; LS.set("over", o);
  const f = LS.get("fired", {}); Object.keys(f).forEach((k) => k.startsWith(e.id + ":") && delete f[k]); LS.set("fired", f);
}
export function resetTime(e) { const o = over(); delete o[e.id]; LS.set("over", o); }

// ─── 알람 ───
let actx = null, beepTimer = null, vibTimer = null;
export function unlockAudio() { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch {} } if (actx && actx.state === "suspended") actx.resume(); }
document.addEventListener("pointerdown", unlockAudio, { passive: true });
function beep() {
  if (!actx) return; const t0 = actx.currentTime;
  [0, 0.28, 0.56].forEach((d, k) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = "sine"; o.frequency.value = k === 2 ? 1175 : 880;
    g.gain.setValueAtTime(0.0001, t0 + d); g.gain.exponentialRampToValueAtTime(0.5, t0 + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.24); o.connect(g).connect(actx.destination); o.start(t0 + d); o.stop(t0 + d + 0.26); });
}
export const alarmOn = (e) => { const v = LS.get("alarmSet", {})[e.id]; return v == null ? !e.noAlarm : !!v; };
export function toggleAlarm(e) { const o = LS.get("alarmSet", {}); o[e.id] = !alarmOn(e); LS.set("alarmSet", o); }
function alarmsFor(e) {
  const p = plan(e), o = evOff(e), N = p.P ? p.P.ko : "";
  return [
    { k: e.id + ":prep", at: p.leave - 30 * MIN, title: "30분 뒤 출발 준비", body: `${e.title}\n${hm(p.leave, o)}에 ${N}(으)로 출발하세요.` },
    { k: e.id + ":go", at: p.leave, title: "지금 출발하세요!", body: `${e.title}\n${N}까지 ${p.how ? p.how + ". " : ""}${hm(p.at, o)}까지 도착.` },
    { k: e.id + ":late", at: p.at, title: "곧 출발해요!", body: `${e.title} ${hm(p.dep, o)} 출발. ${N}에 계신가요?` },
  ];
}
export function checkAlarms() {
  const t = now(), fired = LS.get("fired", {}), snz = LS.get("snooze", []);
  let changed = false, toRing = null;
  for (const e of transSorted()) {
    const due = alarmsFor(e).filter((a) => !fired[a.k] && t >= a.at);
    if (!due.length) continue;
    due.forEach((a) => (fired[a.k] = 1)); changed = true;
    if (!alarmOn(e) || t > evT(e) + 3 * MIN) continue;   // 꺼 둔 알람, 이미 떠난 교통은 넘긴다
    if (plan(e, t).here) continue;                       // 이미 기다릴 곳에 와 있으면 울리지 않는다
    if (!toRing) toRing = [due[due.length - 1], e];      // 휴대폰이 자다 깨도 가장 급한 알람은 꼭 울린다
  }
  if (changed) LS.set("fired", fired);
  if (toRing) { ring(toRing[0].title, toRing[0].body, toRing[1]); return; }
  for (const s of snz) if (t >= s.at && !s.done) { s.done = 1; LS.set("snooze", snz.filter((x) => !x.done)); ring("다시 알림", s.body, TRANS.find((x) => x.id === s.id)); break; }
}
export function ring(title, body, e) {
  S.ringing = { title, body, e: e || null };
  unlockAudio(); beep(); clearInterval(beepTimer); beepTimer = setInterval(beep, 1400);
  const vib = () => navigator.vibrate && navigator.vibrate([700, 300, 700, 300, 700]); vib(); clearInterval(vibTimer); vibTimer = setInterval(vib, 3500);
  notify(title, body); bump();
}
export function stopRing() { clearInterval(beepTimer); clearInterval(vibTimer); navigator.vibrate && navigator.vibrate(0); S.ringing = null; bump(); }
export function snooze() { const r = S.ringing; if (!r) return; const s = LS.get("snooze", []); s.push({ at: now() + 5 * MIN, id: r.e && r.e.id, body: r.body }); LS.set("snooze", s); stopRing(); toast("5분 뒤 다시 알려 드릴게요"); }
let swReg = null;
export const setSW = (r) => (swReg = r);
function notify(title, body) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const opt = { body, tag: "nzt-" + title, renotify: true, requireInteraction: true, vibrate: [700, 300, 700], icon: "icon-192.png", badge: "icon-192.png" };
  if (swReg && swReg.showNotification) swReg.showNotification(title, opt); else try { new Notification(title, opt); } catch {}
}
export async function askNotify() {
  unlockAudio();
  if (!("Notification" in window)) { toast("이 브라우저는 알림을 지원하지 않아요. 앱을 켜 두면 소리로 알려 드려요."); return; }
  const r = await Notification.requestPermission(); toast(r === "granted" ? "알림을 켰어요" : "알림이 꺼져 있어요. 앱을 켜 두면 소리로 알려 드려요.");
}
export async function toggleWake(quiet) {
  if (S.wake) { await S.wake.release(); S.wake = null; bump(); toast("알람 대기 모드를 껐어요"); return; }
  unlockAudio();
  try { S.wake = await navigator.wakeLock.request("screen"); S.wake.addEventListener("release", () => { S.wake = null; bump(); }); if (!quiet) toast("화면이 꺼지지 않게 했어요. 앱을 켜 둔 채로 두세요."); }
  catch { if (!quiet) toast("이 기기는 화면 켜 두기를 지원하지 않아요"); }
  bump();
}

// 휴대폰 캘린더용 .ics (앱이 꺼져 있어도 울리는 알람)
const icsEsc = (s) => String(s).replace(/([,;])/g, "\\$1").replace(/\n/g, "\\n");
export function ics() {
  const z = (ms) => new Date(ms).toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//nz-trip//KO", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  for (const e of transSorted()) {
    if (!alarmOn(e)) continue;
    const p = plan(e, 0, true), pre = Math.round((p.at - p.leave) / MIN);
    L.push("BEGIN:VEVENT", `UID:${e.id}@nz-trip`, `DTSTAMP:${z(Date.now())}`, `DTSTART:${z(p.at)}`, `DTEND:${z(p.dep + 10 * MIN)}`,
      `SUMMARY:${icsEsc((e.kind === "flight" ? "✈️ " : e.kind === "tour" ? "🚐 " : "🚌 ") + e.title)}`,
      `LOCATION:${icsEsc(p.P ? `${p.P.n} (${p.P.lat},${p.P.lon})` : "")}`,
      `DESCRIPTION:${icsEsc(`${hm(p.dep, evOff(e))} 출발 · ${e.wait.lead}분 전까지 도착\n${e.wait.note}${refOf(e) ? "\n" + refOf(e) : ""}`)}`,
      "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:30분 뒤 출발 준비", `TRIGGER:-PT${pre + 30}M`, "END:VALARM",
      "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:지금 출발하세요", `TRIGGER:-PT${Math.max(0, pre)}M`, "END:VALARM", "END:VEVENT");
  }
  L.push("END:VCALENDAR");
  const b = new Blob([L.join("\r\n")], { type: "text/calendar" }), a = document.createElement("a");
  a.href = URL.createObjectURL(b); a.download = "nz-trip-alarms.ics"; document.body.appendChild(a); a.click(); a.remove();
  toast("캘린더 파일을 받았어요. 열어서 '모두 추가'를 누르세요.");
}

// ─── 해·달 (은하수 보기) — suncalc 방식의 간단한 천체 위치 ───
const rad = Math.PI / 180, J1970 = 2440588, J2000 = 2451545, OBL = rad * 23.4397;
const toDays = (ms) => ms / DAY - 0.5 + J1970 - J2000;
const RA = (l, b) => Math.atan2(Math.sin(l) * Math.cos(OBL) - Math.tan(b) * Math.sin(OBL), Math.cos(l));
const DEC = (l, b) => Math.asin(Math.sin(b) * Math.cos(OBL) + Math.cos(b) * Math.sin(OBL) * Math.sin(l));
const sidereal = (d, lw) => rad * (280.16 + 360.9856235 * d) - lw;
const alt = (H, phi, dec) => Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
function sunAlt(ms, lat, lon) { const d = toDays(ms), M = rad * (357.5291 + 0.98560028 * d), C = rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M)), L = M + C + rad * 102.9372 + Math.PI; return alt(sidereal(d, rad * -lon) - RA(L, 0), rad * lat, DEC(L, 0)) / rad; }
function moonAlt(ms, lat, lon) { const d = toDays(ms), L = rad * (218.316 + 13.176396 * d), M = rad * (134.963 + 13.064993 * d), F = rad * (93.272 + 13.22935 * d), l = L + rad * 6.289 * Math.sin(M), b = rad * 5.128 * Math.sin(F); return alt(sidereal(d, rad * -lon) - RA(l, b), rad * lat, DEC(l, b)) / rad; }
function moonPhase(ms) { const syn = 29.530588853, age = (((ms - Date.UTC(2000, 0, 6, 18, 14)) / DAY) % syn + syn) % syn; return { age, ill: (1 - Math.cos((2 * Math.PI * age) / syn)) / 2 }; }
export function night(date, lat, lon, off = 13) {
  const t0 = Date.parse(`${date}T16:00${offStr(off)}`); let sunset = null, dark = null, dawn = null, best = [], cur = null;
  for (let k = 0; k <= 16 * 12; k++) {
    const t = t0 + k * 5 * MIN, s = sunAlt(t, lat, lon), m = moonAlt(t, lat, lon);
    if (sunset == null && s < -0.833) sunset = t; if (dark == null && s < -18) dark = t; if (dark != null && dawn == null && s > -18 && t > dark + HOUR) dawn = t;
    const good = s < -18 && m < -2;
    if (good && !cur) cur = { a: t }; if (!good && cur) { cur.b = t; best.push(cur); cur = null; }
  }
  if (cur) { cur.b = t0 + 16 * HOUR; best.push(cur); }
  const ph = moonPhase(t0 + 7 * HOUR), win = best.sort((x, y) => (y.b - y.a) - (x.b - x.a))[0];
  return { sunset, dark, dawn, ph, win };
}
export function moonPath(age) {   // 남반구에서 보이는 모양(좌우가 북반구와 반대)
  const syn = 29.530588853, p = age / syn, k = Math.cos(2 * Math.PI * p), wax = p < 0.5, r = 22, lit = wax ? -1 : 1, x = Math.abs(k) * r, sw = (s) => (s ? 1 : 0);
  return `M23 1 A${r} ${r} 0 0 ${sw(lit > 0)} 23 45 A${x} ${r} 0 0 ${sw(k > 0 ? lit < 0 : lit > 0)} 23 1`;
}
export const moonName = (age) => (age < 1.5 || age > 28 ? "그믐·삭" : age < 7 ? "초승달" : age < 9 ? "상현달" : age < 14 ? "차오르는 달" : age < 16.5 ? "보름달" : age < 21 ? "기우는 달" : age < 23 ? "하현달" : "그믐달");

// ─── 날씨 (Open-Meteo, 16일 안쪽일 때만) ───
export const WMO = { 0: ["☀️", "맑음"], 1: ["🌤️", "대체로 맑음"], 2: ["⛅", "구름 조금"], 3: ["☁️", "흐림"], 45: ["🌫️", "안개"], 48: ["🌫️", "안개"], 51: ["🌦️", "이슬비"], 53: ["🌦️", "이슬비"], 55: ["🌧️", "이슬비"], 61: ["🌧️", "비"], 63: ["🌧️", "비"], 65: ["🌧️", "많은 비"], 71: ["🌨️", "눈"], 80: ["🌦️", "소나기"], 81: ["🌧️", "소나기"], 82: ["⛈️", "강한 소나기"], 95: ["⛈️", "뇌우"] };
const wxCache = {};
export async function weather(day) {
  const R = REGION[day.region]; if (!R || R.lat == null) return null;
  const key = day.region + day.date, c = LS.get("wx", {})[key]; if (c && Date.now() - c.at < 3 * HOUR) return c.v;
  const ahead = (Date.parse(day.date) - Date.now()) / DAY; if (ahead > 15 || ahead < -1) return null;
  if (wxCache[key]) return wxCache[key];
  return (wxCache[key] = fetch(`https://api.open-meteo.com/v1/forecast?latitude=${R.lat}&longitude=${R.lon}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,uv_index_max&timezone=Pacific%2FAuckland&start_date=${day.date}&end_date=${day.date}`)
    .then((r) => r.json()).then((j) => { const D = j.daily; if (!D) return null; const v = { code: D.weather_code[0], hi: D.temperature_2m_max[0], lo: D.temperature_2m_min[0], rain: D.precipitation_probability_max[0], wind: D.wind_speed_10m_max[0], uv: D.uv_index_max[0] };
      const all = LS.get("wx", {}); all[key] = { at: Date.now(), v }; localStorage.setItem("nzt.wx", JSON.stringify(all)); return v; }).catch(() => null));
}
export function wxAdvice(v) {
  const a = []; if (v.rain >= 50) a.push("비 올 확률이 높아요 — 우비·방수 잠바"); if (v.lo <= 9) a.push("아침저녁 쌀쌀 — 경량 패딩"); if (v.uv >= 7) a.push("자외선 매우 강함 — 선크림·모자"); if (v.wind >= 35) a.push("바람이 세요 — 바람막이");
  return a;
}

// ─── 환율: 하루 한 번 바뀌는 값을, 앱을 볼 때마다(3시간 지나면) 새로 받는다 ───
export const rate = () => LS.get("rate", { v: 800, at: 0, live: false });
export function refreshRate() {   // 앱을 열거나 다시 볼 때마다: 30분이 지났거나 새 환율이 발표됐을 시각이면 다시 받는다
  const r = rate(), t = Date.now(); if (!navigator.onLine || (t - r.at < 30 * MIN && !(r.next && t > r.next))) return;
  fetch("https://open.er-api.com/v6/latest/NZD", { cache: "no-store" }).then((x) => x.json()).then((j) => {
    const k = j && j.rates && j.rates.KRW; if (k) LS.set("rate", { v: k, at: Date.now(), upd: (j.time_last_update_unix || 0) * 1000 || Date.now(), next: (j.time_next_update_unix || 0) * 1000 + 2 * MIN, live: true });
  }).catch(() => {});
}
export function rateNote(r) {
  if (!r.live) return "기본값 — 인터넷에 연결되면 자동으로 받아 와요";
  const old = Math.floor((Date.now() - r.at) / DAY);   // 마지막으로 받아 온 뒤 지난 날
  return old >= 1 ? `${old}일 전에 받은 값이에요 · 인터넷에 연결되면 오늘 환율로 바뀌어요` : `오늘의 환율 · ${md(Date.now(), 9)}`;
}

// ─── 공통 조각 ───
export const KIND = { flight: "✈️", bus: "🚌", tour: "🚐", walk: "🚶", meal: "🍽️", stay: "🏨", free: "🌿" };
export function foodIcon(f) { const m = f.menu || ""; return f.kind === "mart" ? "🛒" : /햄버거/.test(m) ? "🍔" : /스테이크/.test(m) ? "🥩" : /한식/.test(m) ? "🍚" : /브런치/.test(m) ? "🥞" : /해산물/.test(m) ? "🦞" : /아이스크림/.test(m) ? "🍦" : /피시/.test(m) ? "🐟" : /중식/.test(m) ? "🥟" : /사시미/.test(m) ? "🍣" : "🍜"; }
export function placeTarget(id) { const P = PLACES[id]; return P ? { n: P.ko || P.n, sub: P.n, lat: P.lat, lon: P.lon, q: P.approx ? P.q : null, memo: P.note || "", approx: P.approx } : null; }
export function distTxt(p) { if (!S.pos) return ""; const d = hav(S.pos, p); return d < 8000 ? `${fmtD(d)} · 걸어서 ${walkMin(d)}분` : fmtD(d); }
export function gmaps(t, mode = "walking") { const dest = t.q || `${t.lat},${t.lon}`; return `https://www.google.com/maps/dir/?api=1${S.pos ? `&origin=${S.pos.lat},${S.pos.lon}` : ""}&destination=${encodeURIComponent(dest)}&travelmode=${mode}`; }
export function nearItems() {
  return [
    ...FOOD.map((f) => ({ ...f, cat: f.kind === "mart" ? "mart" : "food", em: foodIcon(f), sub: f.menu })),
    ...SIGHTS.map((s) => ({ ...s, cat: "sight", em: "🏞️", sub: "볼거리" })),
    ...Object.values(PLACES).filter((p) => ["med", "stay", "stop"].includes(p.kind)).map((p) => ({ n: p.ko, lat: p.lat, lon: p.lon, region: p.region, cat: p.kind === "stop" ? "stop" : p.kind, em: p.kind === "med" ? "🏥" : p.kind === "stay" ? "🏨" : "🚏", sub: p.n, memo: p.note || (p.approx ? "대략 위치" : ""), q: p.approx ? p.q : null, tel: p.tel })),
  ];
}

// ─── 예약번호 보관함과 가족 공유 ───
export const book = () => LS.get("book", {});
export const bookOf = (e) => BOOK.find((r) => r.ev.includes(e.id)) || null;
export const numOf = (e) => { const r = bookOf(e); return (r && book()[r.k]) || ""; };
export function refOf(e) { const n = numOf(e); return [e.ref, n ? `예약번호 ${n}` : ""].filter(Boolean).join(" · "); }
export function setBook(k, v) { const b = book(); v = (v || "").trim(); v ? (b[k] = v) : delete b[k]; LS.set("book", b); }
const b64e = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64d = (x) => JSON.parse(decodeURIComponent(escape(atob(x.replace(/-/g, "+").replace(/_/g, "/")))));
export function shareLink() {
  const b = book(), o = over(), d = {}; if (Object.keys(b).length) d.b = b; if (Object.keys(o).length) d.o = o;
  return location.origin + location.pathname + "#share=" + b64e(d);
}
export async function doShare() {
  const url = shareLink();
  if (!Object.keys(book()).length && !Object.keys(over()).length) { toast("보낼 예약번호나 바꾼 시각이 아직 없어요"); return; }
  try { if (navigator.share) { await navigator.share({ title: "뉴질랜드 여행 앱", text: "이 링크로 열면 예약번호와 바뀐 시간이 들어와요.", url }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(url); toast("링크를 복사했어요. 가족 대화방에 붙여 넣으세요."); }
  catch { openSheet({ type: "link", url }); }
}
export function importShare() {
  const m = /^#share=([\w-]+)/.exec(location.hash); if (!m) return false;
  history.replaceState(null, "", location.pathname + location.search + "#info");
  let d; try { d = b64d(m[1]); } catch { toast("공유 링크가 깨졌어요. 다시 받아 주세요."); return true; }
  const ok = new Set(BOOK.map((r) => r.k)), ids = new Set(EVENTS.map((e) => e.id));
  const nb = Object.entries(d.b || {}).filter(([k, v]) => ok.has(k) && typeof v === "string" && v.length <= 60);
  const no = Object.entries(d.o || {}).filter(([k, v]) => ids.has(k) && typeof v === "string" && !isNaN(Date.parse(v)));
  if (!nb.length && !no.length) return true;
  if (!confirm(`가족이 보낸 정보를 이 휴대폰에 넣을까요?\n\n예약번호 ${nb.length}개, 바뀐 시각 ${no.length}개`)) return true;
  const b = book(); nb.forEach(([k, v]) => (b[k] = v.trim())); LS.set("book", b);
  if (no.length) { const o = over(), f = LS.get("fired", {}); no.forEach(([k, v]) => { o[k] = v; Object.keys(f).forEach((x) => x.startsWith(k + ":") && delete f[x]); }); LS.set("over", o); LS.set("fired", f); }
  toast("넣었어요. 정보 탭에서 확인하세요.");
  return true;
}

// ─── 준비물 ───
export function packState(day) { const on = new Set(LS.get("pack", {})[day.key] || []), extra = LS.get("packx", {})[day.key] || []; return { on, items: [...day.pack, ...extra], base: day.pack.length }; }
export function togglePack(k, i) { const st = LS.get("pack", {}), s = new Set(st[k] || []); s.has(i) ? s.delete(i) : s.add(i); st[k] = [...s]; LS.set("pack", st); }
export function addPack(k, v) { const x = LS.get("packx", {}); (x[k] = x[k] || []).push(v); LS.set("packx", x); }
export function delPack(day, j) { const k = day.key, x = LS.get("packx", {}), st = LS.get("pack", {}), idx = day.pack.length + j; (x[k] || []).splice(j, 1); LS.set("packx", x); st[k] = (st[k] || []).filter((i) => i !== idx).map((i) => (i > idx ? i - 1 : i)); LS.set("pack", st); }

// ─── 열린 창 ───
export function show(v) { S.view = v; history.replaceState(null, "", "#" + v); window.scrollTo({ top: 0 }); bump(); }
export function openGuide(t) { if (!t) return; S.guide = t; startGPS(); startCompass(); bump(); }
export function closeGuide() { S.guide = null; bump(); }
export function openSheet(x) { S.sheet = x; bump(); }
export function closeSheet() { S.sheet = null; bump(); }
let toastH = null;
export function toast(msg) { S.toast = { msg, id: Date.now() }; clearTimeout(toastH); toastH = setTimeout(() => { S.toast = null; bump(); }, 3200); bump(); }

// ── 첨부 파일 (확인 메일 화면, 티켓 PDF) — 이 휴대폰의 IndexedDB 에만 저장 ──
let idbP;
const idb = () => idbP || (idbP = new Promise((res, rej) => { const q = indexedDB.open("nzt-files", 1); q.onupgradeneeded = () => q.result.createObjectStore("f", { keyPath: "id" }).createIndex("k", "k"); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }));
const idbRun = async (mode, fn) => { const db = await idb(); return new Promise((res, rej) => { const tx = db.transaction("f", mode), q = fn(tx.objectStore("f")); tx.oncomplete = () => res(q && q.result); tx.onerror = tx.onabort = () => rej(tx.error); }); };
export const listFiles = (k) => idbRun("readonly", (st) => st.index("k").getAll(k)).then((a) => (a || []).sort((x, y) => x.at - y.at)).catch(() => []);
export async function addFiles(k, files) {
  let n = 0;
  for (const f of files) {
    if (f.size > 25 * 1024 * 1024) { toast(`${f.name}: 25MB 가 넘어 넣지 못했어요`); continue; }
    try { await idbRun("readwrite", (st) => st.put({ id: Date.now() + "-" + Math.random().toString(36).slice(2, 8), k, name: f.name, type: f.type, at: Date.now(), blob: f })); n++; }
    catch { toast("저장하지 못했어요 (저장 공간을 확인해 주세요)"); }
  }
  if (n) { try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch { /* 없어도 된다 */ } toast(`${n}개를 첨부했어요 (이 휴대폰에만)`); }
  S.files = (S.files || 0) + 1; bump();
}
export async function delFile(id) { await idbRun("readwrite", (st) => st.delete(id)).catch(() => {}); S.files = (S.files || 0) + 1; bump(); }

// ── 꾸러미 파일: 예약번호·바꾼 시각·첨부 파일을 파일 하나에 담아 가족에게 보낸다 (서버를 거치지 않는다) ──
const allFiles = () => idbRun("readonly", (st) => st.getAll()).then((a) => a || []).catch(() => []);
const toB64 = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1] || ""); r.onerror = () => rej(r.error); r.readAsDataURL(blob); });
const fromB64 = (d, type) => { const bin = atob(d), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type }); };
export async function shareBundle() {
  const fs = await allFiles();
  if (!fs.length) { toast("첨부한 파일이 아직 없어요. 번호만 보낼 때는 '가족에게 보내기'를 쓰세요."); return; }
  const f = []; for (const x of fs) f.push({ k: x.k, name: x.name, type: x.type, at: x.at, d: await toB64(x.blob) });
  const file = new File([JSON.stringify({ nzt: 1, b: book(), o: over(), f })], "nz-trip-family.txt", { type: "text/plain" });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: "뉴질랜드 여행 앱 꾸러미", text: "이 파일을 저장한 뒤, 여행 앱의 정보 탭 → '받은 꾸러미 넣기'에서 고르세요." }); return; } }
  catch (e) { if (e && e.name === "AbortError") return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
  toast("꾸러미 파일(nz-trip-family.txt)을 받았어요. 이 파일을 가족 대화방에 보내세요.");
}
export async function importBundle(file) {
  let d; try { d = JSON.parse(await file.text()); } catch { d = null; }
  if (!d || d.nzt !== 1) { toast("여행 앱 꾸러미 파일이 아니에요"); return; }
  const ok = new Set(BOOK.map((r) => r.k)), ids = new Set(EVENTS.map((e) => e.id));
  const nb = Object.entries(d.b || {}).filter(([k, v]) => ok.has(k) && typeof v === "string" && v.length <= 60);
  const no = Object.entries(d.o || {}).filter(([k, v]) => ids.has(k) && typeof v === "string" && !isNaN(Date.parse(v)));
  const okType = (t) => /^image\/(png|jpeg|webp|gif|heic|heif)$/.test(t) || t === "application/pdf";   // 그림과 PDF 만 받는다
  const have = new Set((await allFiles()).map((x) => x.k + "|" + x.name + "|" + x.blob.size));
  const nf = (Array.isArray(d.f) ? d.f : []).filter((x) => x && ok.has(x.k) && typeof x.d === "string" && typeof x.name === "string" && okType(x.type || ""));
  if (!nb.length && !no.length && !nf.length) { toast("꾸러미에 넣을 것이 없어요"); return; }
  if (!confirm(`가족이 보낸 꾸러미를 이 휴대폰에 넣을까요?

예약번호 ${nb.length}개, 바뀐 시각 ${no.length}개, 첨부 파일 ${nf.length}개`)) return;
  const b = book(); nb.forEach(([k, v]) => (b[k] = v.trim())); LS.set("book", b);
  if (no.length) { const o = over(), f = LS.get("fired", {}); no.forEach(([k, v]) => { o[k] = v; Object.keys(f).forEach((x) => x.startsWith(k + ":") && delete f[x]); }); LS.set("over", o); LS.set("fired", f); }
  let n = 0, dup = 0;
  for (const x of nf) {
    let blob; try { blob = fromB64(x.d, x.type); } catch { continue; }
    if (have.has(x.k + "|" + x.name + "|" + blob.size)) { dup++; continue; }
    try { await idbRun("readwrite", (st) => st.put({ id: Date.now() + "-" + Math.random().toString(36).slice(2, 8), k: x.k, name: x.name.slice(0, 120), type: x.type, at: +x.at || Date.now(), blob })); n++; } catch { /* 공간 부족 */ }
  }
  S.files = (S.files || 0) + 1; bump();
  toast(`넣었어요. 첨부 파일 ${n}개${dup ? ` (이미 있던 ${dup}개는 건너뜀)` : ""}`);
}
