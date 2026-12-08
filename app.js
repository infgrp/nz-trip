// ═══════════ 뉴질랜드 환갑여행 앱 ═══════════
"use strict";
const $ = (id) => document.getElementById(id);
const LS = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem("nzt." + k)); return v ?? d; } catch { return d; } },
  set(k, v) { localStorage.setItem("nzt." + k, JSON.stringify(v)); },
};
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const WALK = 65;   // 걷는 속도 m/분 (천천히 걷는 어른 기준, 약 3.9 km/h)
const MIN = 60e3, HOUR = 36e5, DAY = 864e5;

// ─── 시각 (미리보기 시각을 쓸 수 있다) ───
let SIM = null;
const qs = new URLSearchParams(location.search);
if (qs.get("now")) SIM = { t: Date.parse(qs.get("now")), real: Date.now() };
else if (LS.get("sim")) SIM = LS.get("sim");
const now = () => (SIM ? SIM.t + (Date.now() - SIM.real) : Date.now());
const offOf = (s) => { const m = /([+-])(\d\d):(\d\d)$/.exec(s); return m ? (m[1] === "-" ? -1 : 1) * (+m[2] + m[3] / 60) : 13; };
const offStr = (h) => (h < 0 ? "-" : "+") + String(Math.abs(h)).padStart(2, "0") + ":00";
const shift = (ms, off) => new Date(ms + off * HOUR);
const hm = (ms, off = 13) => shift(ms, off).toISOString().slice(11, 16);
const DOW = ["일", "월", "화", "수", "목", "금", "토"];
const md = (ms, off = 13) => { const d = shift(ms, off); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}(${DOW[d.getUTCDay()]})`; };
const over = () => LS.get("over", {});
const evT = (e) => Date.parse(over()[e.id] || e.t);
const evOff = (e) => offOf(e.t);
const dur = (ms) => { const m = Math.round(Math.abs(ms) / MIN); if (m < 60) return `${m}분`; const h = Math.floor(m / 60), r = m % 60; return h >= 24 ? `${Math.floor(h / 24)}일 ${h % 24}시간` : `${h}시간${r ? ` ${r}분` : ""}`; };

// 일정의 하루 구간
DAYS.forEach((d, i) => { d.i = i; d.off = (REGION[d.region] || {}).tz ?? 13; d.start = Date.parse(`${d.date}T00:00${offStr(d.off)}`); d.events.forEach((e) => (e.day = d)); });
const TRIP = DAYS.filter((d) => d.key !== "pre");
const TRANS = TRIP.flatMap((d) => d.events.filter((e) => e.wait));
function curDay(t = now()) {
  if (t < TRIP[0].start) return { state: "pre", day: DAYS[0] };
  const last = TRIP[TRIP.length - 1], endT = evT(last.events[last.events.length - 1]) + 2 * HOUR;
  if (t > endT) return { state: "after", day: last };
  let d = TRIP[0]; for (const x of TRIP) if (x.start <= t) d = x; return { state: "trip", day: d };
}

// ─── 위치 ───
let POS = null, ACC = 9999, HEAD = null, watchId = null;
const SIMPOS = () => LS.get("simpos", null);
function hav(a, b) { const R = 6371e3, r = Math.PI / 180, dl = (b.lat - a.lat) * r, dn = (b.lon - a.lon) * r; const h = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
function bearing(a, b) { const r = Math.PI / 180, y = Math.sin((b.lon - a.lon) * r) * Math.cos(b.lat * r), x = Math.cos(a.lat * r) * Math.sin(b.lat * r) - Math.sin(a.lat * r) * Math.cos(b.lat * r) * Math.cos((b.lon - a.lon) * r); return (Math.atan2(y, x) / r + 360) % 360; }
const fmtD = (m) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : m < 100e3 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m / 1000)} km`);
const walkMin = (m) => Math.max(1, Math.ceil((m * 1.3) / WALK));   // 길이 굽은 만큼 1.3배
function gpsLabel() {
  const g = $("gps");
  if (SIMPOS()) { g.className = "gps on"; g.textContent = "📍 가상 위치"; return; }
  if (!POS) { g.className = "gps off"; g.textContent = watchId == null ? "📍 위치 켜기" : "📍 찾는 중…"; return; }
  g.className = "gps on"; g.textContent = `📍 ±${Math.round(ACC)} m`;
}
function startGPS() {
  const sp = SIMPOS(); if (sp) { POS = { lat: sp.lat, lon: sp.lon }; ACC = 10; gpsLabel(); onPos(); return; }
  if (!("geolocation" in navigator)) { toast("이 기기는 위치 정보를 쓸 수 없어요"); return; }
  if (watchId != null) return;
  watchId = navigator.geolocation.watchPosition((p) => { POS = { lat: p.coords.latitude, lon: p.coords.longitude }; ACC = p.coords.accuracy; gpsLabel(); onPos(); },
    (err) => { gpsLabel(); if (err.code === 1) toast("위치 권한이 꺼져 있어요. 브라우저 설정에서 위치를 허용해 주세요."); },
    { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
  LS.set("gpsOn", true); gpsLabel();
}
let posTick = 0;
function onPos() { const t = Date.now(); if (t - posTick > 8000) { posTick = t; refreshLive(); } updateGuide(); updateMapMe(); }
$("gps").onclick = startGPS;
// 나침반
let compassOn = false;
function startCompass() {
  if (compassOn) return; compassOn = true;
  const h = (e) => { let v = null; if (e.webkitCompassHeading != null) v = e.webkitCompassHeading; else if (e.absolute && e.alpha != null) v = 360 - e.alpha; if (v != null) { HEAD = v; updateArrow(); } };
  const go = () => { window.addEventListener("deviceorientationabsolute", h, true); window.addEventListener("deviceorientation", h, true); };
  if (typeof DeviceOrientationEvent !== "undefined" && DeviceOrientationEvent.requestPermission) DeviceOrientationEvent.requestPermission().then((r) => (r === "granted" ? go() : (compassOn = false))).catch(() => { compassOn = false; });
  else go();
}

// ─── 교통 대기 계획: 어디서, 언제 출발해야 하나 ───
function stayOf(e) { const r = (PLACES[e.wait.place] || {}).region || e.day.region; return r === "qt" ? PLACES.ramada : r === "tk" ? PLACES.alpine : r === "ch" ? (e.day.key === "d9" ? PLACES.lylo : null) : null; }
function plan(e, t = now(), noGps = false) {
  const P = PLACES[e.wait.place], dep = evT(e), at = dep - e.wait.lead * MIN, off = evOff(e);
  let dist = null, walk = 0, ride = 0, src = "plan";
  if (!noGps && POS && P) {
    dist = hav(POS, P);
    if (dist < 3000) { walk = dist < 40 ? 0 : walkMin(dist); src = "gps"; }                    // 걸어갈 거리
    else if (dist < 60e3) { ride = Math.ceil((dist * 1.4) / 500) + 10; src = "gps"; }           // 차·버스로 (시속 30 km + 기다리는 10분)
  }
  if (src === "plan") { const s = stayOf(e); if (s && P) { const d2 = hav(s, P); walk = d2 < 2500 && d2 > 30 ? walkMin(d2) : 0; } }
  const need = ride || (walk > 0 ? walk + 5 : 0), leave = at - need * MIN;
  const here = dist != null && dist <= Math.max(70, Math.min(ACC, 150));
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
const transSorted = () => [...TRANS].sort((a, b) => evT(a) - evT(b));
function nextTrans(t = now()) { return transSorted().find((e) => evT(e) + 3 * MIN >= t) || null; }

// ─── 알람 ───
let actx = null, beepTimer = null, vibTimer = null;
function unlockAudio() { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch {} } if (actx && actx.state === "suspended") actx.resume(); }
document.addEventListener("pointerdown", unlockAudio, { once: false, passive: true });
function beep() {
  if (!actx) return; const t0 = actx.currentTime;
  [0, 0.28, 0.56].forEach((d, k) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = "sine"; o.frequency.value = k === 2 ? 1175 : 880;
    g.gain.setValueAtTime(0.0001, t0 + d); g.gain.exponentialRampToValueAtTime(0.5, t0 + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.24); o.connect(g).connect(actx.destination); o.start(t0 + d); o.stop(t0 + d + 0.26); });
}
const alarmOn = (e) => { const v = LS.get("alarmSet", {})[e.id]; return v == null ? !e.noAlarm : !!v; };
function alarmsFor(e) {
  const p = plan(e), a = [];
  a.push({ k: e.id + ":prep", at: p.leave - 30 * MIN, title: "30분 뒤 출발 준비", body: `${e.title}\n${hm(p.leave, evOff(e))}에 ${p.P ? p.P.ko : ""}(으)로 출발하세요.` });
  a.push({ k: e.id + ":go", at: p.leave, title: "지금 출발하세요!", body: `${e.title}\n${p.P ? p.P.ko : ""}까지 ${p.how ? p.how + ". " : ""}${hm(p.at, evOff(e))}까지 도착.` });
  a.push({ k: e.id + ":late", at: p.at, title: "곧 출발해요!", body: `${e.title} ${hm(p.dep, evOff(e))} 출발. ${p.P ? p.P.ko : ""}에 계신가요?`, });
  return a;
}
function checkAlarms() {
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
  for (const s of snz) if (t >= s.at && !s.done) { s.done = 1; LS.set("snooze", snz.filter((x) => !x.done)); const e = TRANS.find((x) => x.id === s.id); ring("다시 알림", s.body, e); break; }
}
let ringing = null;
function ring(title, body, e) {
  ringing = { title, body, e };
  const p = e ? plan(e) : null;
  $("alarmBox").innerHTML = `<div class="bell">⏰</div><h2>${esc(title)}</h2><p>${esc(body).replace(/\n/g, "<br>")}</p>
    ${p ? `<p class="muted small">${esc(p.st.x)}</p>` : ""}
    <div class="btns" style="justify-content:center"><button class="btn red" id="aStop">알람 끄기</button>${p && p.P ? `<button class="btn soft" id="aNav">길 안내</button>` : ""}<button class="btn soft" id="aSnz">5분 뒤 다시</button></div>`;
  $("alarm").classList.add("on");
  unlockAudio(); beep(); clearInterval(beepTimer); beepTimer = setInterval(beep, 1400);
  const vib = () => navigator.vibrate && navigator.vibrate([700, 300, 700, 300, 700]); vib(); clearInterval(vibTimer); vibTimer = setInterval(vib, 3500);
  notify(title, body);
  $("aStop").onclick = stopRing;
  $("aSnz").onclick = () => { const s = LS.get("snooze", []); s.push({ at: now() + 5 * MIN, id: e && e.id, body }); LS.set("snooze", s); stopRing(); toast("5분 뒤 다시 알려 드릴게요"); };
  if ($("aNav")) $("aNav").onclick = () => { stopRing(); openGuide(placeTarget(e.wait.place)); };
}
function stopRing() { clearInterval(beepTimer); clearInterval(vibTimer); navigator.vibrate && navigator.vibrate(0); $("alarm").classList.remove("on"); ringing = null; }
let swReg = null;
function notify(title, body) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const opt = { body, tag: "nzt-" + title, renotify: true, requireInteraction: true, vibrate: [700, 300, 700], icon: "icon-192.png", badge: "icon-192.png" };
  if (swReg && swReg.showNotification) swReg.showNotification(title, opt); else try { new Notification(title, opt); } catch {}
}
async function askNotify() {
  unlockAudio();
  if (!("Notification" in window)) { toast("이 브라우저는 알림을 지원하지 않아요. 앱을 켜 두면 소리로 알려 드려요."); return; }
  const r = await Notification.requestPermission(); toast(r === "granted" ? "알림을 켰어요" : "알림이 꺼져 있어요. 앱을 켜 두면 소리로 알려 드려요."); render();
}
let wake = null;
async function toggleWake() {
  if (wake) { await wake.release(); wake = null; render(); toast("알람 대기 모드를 껐어요"); return; }
  unlockAudio();
  try { wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => { wake = null; }); toast("화면이 꺼지지 않게 했어요. 앱을 켜 둔 채로 두세요."); }
  catch { toast("이 기기는 화면 켜 두기를 지원하지 않아요"); }
  render();
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { if (LS.get("wakeWanted") && !wake) toggleWake(); checkAlarms(); refreshLive(); } });

// 휴대폰 캘린더용 .ics (앱이 꺼져 있어도 울리는 알람)
function ics() {
  const z = (ms) => new Date(ms).toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//nz-trip//KO", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  for (const e of transSorted()) {
    if (!alarmOn(e)) continue;
    const p = plan(e, 0, true), pre = Math.round((p.at - p.leave) / MIN);
    L.push("BEGIN:VEVENT", `UID:${e.id}@nz-trip`, `DTSTAMP:${z(Date.now())}`, `DTSTART:${z(p.at)}`, `DTEND:${z(p.dep + 10 * MIN)}`,
      `SUMMARY:${icsEsc((e.kind === "flight" ? "✈️ " : e.kind === "tour" ? "🚐 " : "🚌 ") + e.title)}`,
      `LOCATION:${icsEsc(p.P ? `${p.P.n} (${p.P.lat},${p.P.lon})` : "")}`,
      `DESCRIPTION:${icsEsc(`${hm(p.dep, evOff(e))} 출발 · ${e.wait.lead}분 전까지 도착\\n${e.wait.note}${refOf(e) ? "\\n" + refOf(e) : ""}`)}`,
      "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:30분 뒤 출발 준비", `TRIGGER:-PT${pre + 30}M`, "END:VALARM",
      "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:지금 출발하세요", `TRIGGER:-PT${Math.max(0, pre)}M`, "END:VALARM", "END:VEVENT");
  }
  L.push("END:VCALENDAR");
  const b = new Blob([L.join("\r\n")], { type: "text/calendar" }), a = document.createElement("a");
  a.href = URL.createObjectURL(b); a.download = "nz-trip-alarms.ics"; document.body.appendChild(a); a.click(); a.remove();
  toast("캘린더 파일을 받았어요. 열어서 '모두 추가'를 누르세요.");
}
const icsEsc = (s) => String(s).replace(/([,;])/g, "\\$1").replace(/\n/g, "\\n");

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
function night(date, lat, lon, off = 13) {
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
function moonSVG(age) {   // 남반구에서 보이는 모양(좌우가 북반구와 반대)
  const syn = 29.530588853, p = age / syn, k = Math.cos(2 * Math.PI * p), wax = p < 0.5, r = 22;
  const lit = wax ? -1 : 1;   // 남반구: 차오르는 달은 왼쪽이 밝다
  const sweep = (s) => (s ? 1 : 0), x = Math.abs(k) * r;
  const d = `M23 1 A${r} ${r} 0 0 ${sweep(lit > 0)} 23 45 A${x} ${r} 0 0 ${sweep(k > 0 ? lit < 0 : lit > 0)} 23 1`;
  return `<svg class="moon" viewBox="0 0 46 46"><circle cx="23" cy="23" r="22" fill="#2a3a66"/><path d="${d}" fill="#fff6c8"/></svg>`;
}

// ─── 날씨 (Open-Meteo, 16일 안쪽일 때만) ───
const WMO = { 0: ["☀️", "맑음"], 1: ["🌤️", "대체로 맑음"], 2: ["⛅", "구름 조금"], 3: ["☁️", "흐림"], 45: ["🌫️", "안개"], 48: ["🌫️", "안개"], 51: ["🌦️", "이슬비"], 53: ["🌦️", "이슬비"], 55: ["🌧️", "이슬비"], 61: ["🌧️", "비"], 63: ["🌧️", "비"], 65: ["🌧️", "많은 비"], 71: ["🌨️", "눈"], 80: ["🌦️", "소나기"], 81: ["🌧️", "소나기"], 82: ["⛈️", "강한 소나기"], 95: ["⛈️", "뇌우"] };
const wxCache = {};
async function weather(day) {
  const R = REGION[day.region]; if (!R || R.lat == null) return null;
  const key = day.region + day.date, c = LS.get("wx", {})[key]; if (c && Date.now() - c.at < 3 * HOUR) return c.v;
  const ahead = (Date.parse(day.date) - Date.now()) / DAY; if (ahead > 15 || ahead < -1) return null;
  if (wxCache[key]) return wxCache[key];
  return (wxCache[key] = fetch(`https://api.open-meteo.com/v1/forecast?latitude=${R.lat}&longitude=${R.lon}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,uv_index_max&timezone=Pacific%2FAuckland&start_date=${day.date}&end_date=${day.date}`)
    .then((r) => r.json()).then((j) => { const D = j.daily; if (!D) return null; const v = { code: D.weather_code[0], hi: D.temperature_2m_max[0], lo: D.temperature_2m_min[0], rain: D.precipitation_probability_max[0], wind: D.wind_speed_10m_max[0], uv: D.uv_index_max[0] };
      const all = LS.get("wx", {}); all[key] = { at: Date.now(), v }; LS.set("wx", all); return v; }).catch(() => null));
}
function wxAdvice(v) {
  const a = []; if (v.rain >= 50) a.push("비 올 확률이 높아요 — 우비·방수 잠바"); if (v.lo <= 9) a.push("아침저녁 쌀쌀 — 경량 패딩"); if (v.uv >= 7) a.push("자외선 매우 강함 — 선크림·모자"); if (v.wind >= 35) a.push("바람이 세요 — 바람막이");
  return a;
}

// ─── 공통 조각 ───
const KIND = { flight: "✈️", bus: "🚌", tour: "🚐", walk: "🚶", meal: "🍽️", stay: "🏨", free: "🌿" };
function foodIcon(f) { const m = f.menu || ""; return f.kind === "mart" ? "🛒" : /햄버거/.test(m) ? "🍔" : /스테이크/.test(m) ? "🥩" : /한식/.test(m) ? "🍚" : /브런치/.test(m) ? "🥞" : /해산물/.test(m) ? "🦞" : /아이스크림/.test(m) ? "🍦" : /피시/.test(m) ? "🐟" : /중식/.test(m) ? "🥟" : /사시미/.test(m) ? "🍣" : "🍜"; }
function placeTarget(id) { const P = PLACES[id]; return P ? { n: P.ko || P.n, sub: P.n, lat: P.lat, lon: P.lon, q: P.approx ? P.q : null, memo: P.note || "", approx: P.approx } : null; }
function distTxt(p) { if (!POS) return ""; const d = hav(POS, p); return d < 8000 ? `${fmtD(d)} · 걸어서 ${walkMin(d)}분` : fmtD(d); }
function gmaps(t, mode = "walking") { const dest = t.q || `${t.lat},${t.lon}`; return `https://www.google.com/maps/dir/?api=1${POS ? `&origin=${POS.lat},${POS.lon}` : ""}&destination=${encodeURIComponent(dest)}&travelmode=${mode}`; }
const book = () => LS.get("book", {});
function refOf(e) { const b = book(), x = BOOK.find((r) => r.ev.includes(e.id) && b[r.k]); return [e.ref, x ? `예약번호 ${b[x.k]}` : ""].filter(Boolean).join(" · "); }
let TARGETS = []; const tgt = (o) => (TARGETS.push(o), TARGETS.length - 1);
document.addEventListener("click", (ev) => { const b = ev.target.closest("[data-go]"); if (b) { ev.stopPropagation(); openGuide(TARGETS[+b.dataset.go]); } });

function packCard(day, title) {
  const st = LS.get("pack", {}), on = new Set(st[day.key] || []), extra = LS.get("packx", {})[day.key] || [], items = [...day.pack, ...extra];
  const n = items.filter((_, i) => on.has(i)).length;
  return `<div class="card glass"><div class="row"><h3 style="margin:0">${title || "🎒 챙길 것"}</h3><span class="sp"></span><span class="pill ${n === items.length ? "ok" : "acc"}">${n}/${items.length}</span></div>
    <div class="prog"><i style="width:${items.length ? (100 * n) / items.length : 0}%"></i></div>
    <ul class="chk">${items.map((x, i) => `<li data-pk="${day.key}:${i}" class="${on.has(i) ? "on" : ""}"><span class="bx">${on.has(i) ? "✓" : ""}</span><span class="tx">${esc(x)}</span>${i >= day.pack.length ? `<button class="btn sm soft" data-pxdel="${day.key}:${i - day.pack.length}" style="padding:2px 9px;margin-left:auto" aria-label="지우기">✕</button>` : ""}</li>`).join("")}</ul>
    <div class="row" style="margin-top:10px"><input id="px-${day.key}" placeholder="내 물건 더하기" style="flex:1;min-width:0"><button class="btn sm" data-pxadd="${day.key}">더하기</button></div></div>`;
}
document.addEventListener("click", (ev) => {
  const del = ev.target.closest("[data-pxdel]");
  if (del) { const [k, j] = del.dataset.pxdel.split(":"), x = LS.get("packx", {}), st = LS.get("pack", {}), d = DAYS.find((q) => q.key === k), idx = d.pack.length + +j;
    (x[k] || []).splice(+j, 1); LS.set("packx", x); st[k] = (st[k] || []).filter((i) => i !== idx).map((i) => (i > idx ? i - 1 : i)); LS.set("pack", st); render(); return; }
  const li = ev.target.closest("[data-pk]");
  if (li) { const [k, i] = li.dataset.pk.split(":"), st = LS.get("pack", {}), s = new Set(st[k] || []); s.has(+i) ? s.delete(+i) : s.add(+i); st[k] = [...s]; LS.set("pack", st); render(); return; }
  const add = ev.target.closest("[data-pxadd]");
  if (add) { const k = add.dataset.pxadd, v = $("px-" + k).value.trim(); if (!v) return; const x = LS.get("packx", {}); (x[k] = x[k] || []).push(v); LS.set("packx", x); render(); }
});

const OPEN = new Set();
function timeline(day, t = now()) {
  const evs = [...day.events].sort((a, b) => evT(a) - evT(b));
  if (!evs.length) return `<p class="muted">이날 일정이 없어요.</p>`;
  let nowIdx = -1; evs.forEach((e, i) => { if (evT(e) <= t) nowIdx = i; });
  return `<ul class="tl">${evs.map((e, i) => {
    const T = evT(e), off = evOff(e), done = T + (e.end ? Date.parse(e.end) - T : HOUR) < t, isNow = i === nowIdx && !done;
    const tp = e.wait ? placeTarget(e.wait.place) : null, np = e.nav ? placeTarget(e.nav.to) : e.place ? placeTarget(e.place) : null;
    const edited = over()[e.id];
    return `<li class="${done ? "done" : ""} ${isNow ? "now" : ""} ${OPEN.has(e.id) ? "open" : ""}" data-ev="${e.id}">
      <span class="tm">${hm(T, off)}${off !== 13 ? `<div class="tiny">${off === 9 ? "한국" : "브리즈번"}</div>` : ""}</span>
      <div><span class="ic">${KIND[e.kind] || "•"}</span><span class="ti">${esc(e.title)}</span>${e.end ? `<span class="muted small"> → ${hm(Date.parse(e.end), offOf(e.end))} 도착</span>` : ""}
      ${edited ? ` <span class="pill warn">시간 바꿈</span>` : ""}${e.editable && !edited ? ` <span class="pill">시간 확인 필요</span>` : ""}
      ${refOf(e) || BOOK.some((r) => r.ev.includes(e.id)) ? `<div class="ref" data-bigev="${e.id}" style="cursor:pointer">🔖 ${esc(refOf(e) || "예약 정보 보기")}</div>` : ""}
      <div class="more">${e.info ? `<div>${esc(e.info)}</div>` : ""}${e.wait ? `<div style="margin-top:6px">📍 <b>${esc(PLACES[e.wait.place]?.ko || "")}</b> · ${e.wait.lead}분 전까지<br>${esc(e.wait.note)}</div>` : ""}
        <div class="btns">${tp ? `<button class="btn sm" data-go="${tgt(tp)}">🧭 ${e.kind === "flight" ? "공항" : "대기 장소"} 안내</button>` : ""}${np && (!tp || np.n !== tp.n) ? `<button class="btn sm soft" data-go="${tgt(np)}">🧭 ${esc(np.n.replace(/ \(.*/, ""))}</button>` : ""}
        ${e.link ? `<a class="btn sm soft" href="${e.link}" target="_blank" rel="noopener">투어 안내</a>` : ""}${e.editable || e.wait ? `<button class="btn sm soft" data-edit="${e.id}">시간 바꾸기</button>` : ""}${edited ? `<button class="btn sm soft" data-reset="${e.id}">원래대로</button>` : ""}</div></div></div></li>`;
  }).join("")}</ul>`;
}
document.addEventListener("click", (ev) => {
  const ed = ev.target.closest("[data-edit]");
  if (ed) { ev.stopPropagation(); const e = TRIP.flatMap((d) => d.events).find((x) => x.id === ed.dataset.edit), off = evOff(e);
    const v = prompt(`${e.title}\n새 시각을 입력하세요 (예: 07:45, ${off === 13 ? "뉴질랜드" : off === 9 ? "한국" : "현지"} 시각)`, hm(evT(e), off));
    if (!v) return; const m = /^(\d{1,2})[:시 ]?(\d{2})/.exec(v.trim()); if (!m || +m[1] > 23 || +m[2] > 59) { toast("시각 형식이 맞지 않아요 (예: 07:45)"); return; }
    const o = over(); o[e.id] = `${e.t.slice(0, 10)}T${m[1].padStart(2, "0")}:${m[2]}${offStr(off)}`; LS.set("over", o);
    const f = LS.get("fired", {}); Object.keys(f).forEach((k) => k.startsWith(e.id + ":") && delete f[k]); LS.set("fired", f);
    toast("시각을 바꿨어요. 알람도 새 시각으로 맞춰져요."); render(); return; }
  const rs = ev.target.closest("[data-reset]");
  if (rs) { ev.stopPropagation(); const o = over(); delete o[rs.dataset.reset]; LS.set("over", o); render(); return; }
  const li = ev.target.closest("[data-ev]");
  if (li && !ev.target.closest("a,button,[data-big],[data-bigev]")) { const id = li.dataset.ev; OPEN.has(id) ? OPEN.delete(id) : OPEN.add(id); li.classList.toggle("open"); }
});

function nextCard(t = now()) {
  const e = nextTrans(t); if (!e) return "";
  const p = plan(e, t), off = evOff(e), tp = placeTarget(e.wait.place);
  const sameDay = md(p.dep, off) === md(t, off);
  return `<div class="next glass" style="margin:14px 0">
    <div class="lab">${KIND[e.kind]} 다음 ${e.kind === "flight" ? "비행기" : e.kind === "tour" ? "투어 픽업" : "교통"} · ${sameDay ? "오늘" : md(p.dep, off)}</div>
    <div class="ttl">${esc(e.title)}</div>
    <div class="row" style="align-items:flex-end"><div class="big">${hm(p.dep, off)}</div><div class="muted" style="padding-bottom:6px">출발 · ${p.dep > t ? dur(p.dep - t) + " 남음" : "지금"}</div></div>
    <div class="grid">
      <div class="cell"><span>기다릴 곳</span><b style="font-size:16px">${esc(p.P ? p.P.ko : "")}</b>${p.P && p.P.approx ? `<span class="tiny">대략 위치 · 메일의 픽업 장소 확인</span>` : ""}</div>
      <div class="cell"><span>${e.wait.lead}분 전까지 도착</span><b>${hm(p.at, off)}</b></div>
      <div class="cell"><span>${p.src === "gps" ? "지금 여기서" : "숙소에서"}</span><b>${p.dist != null && p.src === "gps" ? fmtD(p.dist) : p.walk && stayOf(e) && p.P ? fmtD(hav(stayOf(e), p.P)) : "—"}</b>${p.ride ? `<span>버스·택시로 약 ${p.ride}분</span>` : p.walk ? `<span>걸어서 약 ${p.walk}분</span>` : p.here ? `<span>도착해 있어요</span>` : p.dist != null ? `<span>다른 지역이에요</span>` : `<span>위치를 켜면 정확해져요</span>`}</div>
      <div class="cell"><span>출발할 시각</span><b>${hm(p.leave, off)}</b><span>${alarmOn(e) ? "⏰ 알람 켜짐" : "알람 꺼짐"}</span></div>
    </div>
    <div class="status ${p.st.c}"><span style="font-size:24px">${p.st.i}</span><span>${esc(p.st.x)}</span></div>
    <div class="small muted" style="margin-top:10px">${esc(e.wait.note)}</div>
    <div class="btns">${tp ? `<button class="btn" data-go="${tgt(tp)}">🧭 길 안내</button>` : ""}${refOf(e) ? `<span class="pill" style="padding:9px 12px;cursor:pointer" data-bigev="${e.id}">🔖 ${esc(refOf(e))}</span>` : ""}</div></div>`;
}

function tomorrowCard(nxt) {   // 저녁에 미리 보는 내일 첫 교통
  const ids = new Set(nxt.events.map((x) => x.id)), e = transSorted().find((x) => ids.has(x.id)); if (!e) return "";
  const p = plan(e, 0, true), off = evOff(e);
  return `<div class="card glass"><h3>🌙 내일 첫 교통</h3><div style="font-weight:750">${KIND[e.kind]} ${esc(e.title)}</div>
    <div class="small" style="margin-top:6px">⏰ <b>${hm(p.dep, off)}</b> 출발 · ${esc(p.P ? p.P.ko : "")}에 <b>${hm(p.at, off)}</b>까지 도착${p.walk ? ` · 숙소에서 <b>${hm(p.leave, off)}</b>에 나서기` : ""}</div>
    <div class="tiny" style="margin-top:6px">자기 전에 휴대폰 알람도 하나 맞춰 두면 든든해요. ${alarmOn(e) ? "" : "이 교통은 앱 알람이 꺼져 있어요."}</div></div>`;
}
function realPos() { LS.set("simpos", null); POS = null; if (watchId != null) { navigator.geolocation.clearWatch(watchId); watchId = null; } startGPS(); toast("실제 위치로 바꿨어요"); render(); }

// ─── 예약번호 보관함과 가족 공유 ───
const b64e = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64d = (x) => JSON.parse(decodeURIComponent(escape(atob(x.replace(/-/g, "+").replace(/_/g, "/")))));
function shareLink() {
  const b = book(), o = over(), d = {}; if (Object.keys(b).length) d.b = b; if (Object.keys(o).length) d.o = o;
  return location.origin + location.pathname + "#share=" + b64e(d);
}
async function doShare() {
  const url = shareLink(), n = Object.keys(book()).length, m = Object.keys(over()).length;
  if (!n && !m) { toast("보낼 예약번호나 바꾼 시각이 아직 없어요"); return; }
  try { if (navigator.share) { await navigator.share({ title: "뉴질랜드 여행 앱", text: "이 링크로 열면 예약번호와 바뀐 시간이 들어와요.", url }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(url); toast("링크를 복사했어요. 가족 대화방에 붙여 넣으세요."); }
  catch { showBig(`<div style="padding:10px 4px 20px"><b>이 링크를 길게 눌러 복사하세요</b><textarea readonly style="width:100%;height:160px;margin-top:10px;font-size:13px">${esc(url)}</textarea></div>`); }
}
function importShare() {
  const m = /^#share=([\w-]+)/.exec(location.hash); if (!m) return;
  history.replaceState(null, "", location.pathname + location.search + "#info");
  let d; try { d = b64d(m[1]); } catch { toast("공유 링크가 깨졌어요. 다시 받아 주세요."); return; }
  const ok = new Set(BOOK.map((r) => r.k)), ids = new Set(TRIP.flatMap((q) => q.events).map((e) => e.id));
  const nb = Object.entries(d.b || {}).filter(([k, v]) => ok.has(k) && typeof v === "string" && v.length <= 60);
  const no = Object.entries(d.o || {}).filter(([k, v]) => ids.has(k) && typeof v === "string" && !isNaN(Date.parse(v)));
  if (!nb.length && !no.length) return;
  if (!confirm(`가족이 보낸 정보를 이 휴대폰에 넣을까요?\n\n예약번호 ${nb.length}개, 바뀐 시각 ${no.length}개`)) return;
  const b = book(); nb.forEach(([k, v]) => (b[k] = v.trim())); LS.set("book", b);
  if (no.length) { const o = over(), f = LS.get("fired", {}); no.forEach(([k, v]) => { o[k] = v; Object.keys(f).forEach((x) => x.startsWith(k + ":") && delete f[x]); }); LS.set("over", o); LS.set("fired", f); }
  toast("넣었어요. 정보 탭에서 확인하세요.");
}
document.addEventListener("click", (ev) => {
  const g = ev.target.closest("[data-big]"); if (!g) return;
  const txt = g.dataset.big, num = (/예약번호 (.+)$/.exec(txt) || [])[1];
  showBig(`<div style="padding:20px 6px 30px;text-align:center">${num ? `<div class="muted">Booking reference</div><div style="font-size:46px;font-weight:850;letter-spacing:.06em;margin:14px 0;word-break:break-all">${esc(num)}</div>` : ""}<div style="font-size:${num ? 16 : 28}px;font-weight:700;line-height:1.35">${esc(num ? txt.replace(/ ?·? ?예약번호 .+$/, "") : txt)}</div><div class="tiny" style="margin-top:18px">직원에게 이 화면을 보여 주세요</div></div>`);
});
function bigEvent(id) {   // 직원에게 보여 줄 화면: 예약번호(없으면 바로 적기) + 무엇을·언제
  const e = TRIP.flatMap((d) => d.events).find((x) => x.id === id); if (!e) return;
  const r = BOOK.find((x) => x.ev.includes(id)), num = r && book()[r.k], off = evOff(e);
  showBig(`<div style="padding:16px 6px 26px;text-align:center">
    ${num ? `<div class="muted">Booking reference</div><div style="font-size:46px;font-weight:850;letter-spacing:.06em;margin:10px 0 16px;word-break:break-all">${esc(num)}</div>` : ""}
    <div style="font-size:${num ? 19 : 24}px;font-weight:800;line-height:1.35">${esc(e.title)}</div>
    <div style="font-size:${num ? 17 : 21}px;font-weight:700;margin-top:6px">${md(evT(e), off)} ${hm(evT(e), off)}</div>
    ${num ? `<div class="tiny" style="margin-top:18px">직원에게 이 화면을 보여 주세요</div>` : r ? `<div style="margin-top:22px;text-align:left"><b>예약번호가 아직 없어요</b><div class="small muted" style="margin:4px 0 10px">확인 메일이나 확인서에 있는 번호를 여기에 적어 두면, 다음부터 이 화면에 크게 나와요. 이 휴대폰에만 저장돼요.</div>
      <div class="row"><input id="bigNum" placeholder="예약번호" autocapitalize="characters" autocomplete="off" style="flex:1;min-width:0;font-weight:750;letter-spacing:.04em"><button class="btn sm" id="bigSave">저장</button></div></div>` : `<div class="small muted" style="margin-top:16px">${esc(e.ref || "")}</div>`}</div>`);
  const st = r && STAYS.find((x) => x[3] === r.k && x[4]);
  $("guideIn").insertAdjacentHTML("beforeend", `<div style="text-align:center;padding-bottom:14px"><a class="btn sm soft" href="${st ? st[4] : DOC_MAIN}" target="_blank" rel="noopener" style="text-decoration:none">📄 노션에서 ${st ? "숙소 문서" : "예약 문서"} 열기</a></div>`);
  if ($("bigSave")) $("bigSave").onclick = () => { const v = $("bigNum").value.trim(); if (!v) { toast("번호를 적어 주세요"); return; } const b = book(); b[r.k] = v; LS.set("book", b); render(); bigEvent(id); };
}
document.addEventListener("click", (ev) => { const g = ev.target.closest("[data-bigev]"); if (g) bigEvent(g.dataset.bigev); });
document.addEventListener("change", (ev) => {
  const i = ev.target.closest("[data-book]"); if (!i) return;
  const b = book(), v = i.value.trim(); v ? (b[i.dataset.book] = v) : delete b[i.dataset.book]; LS.set("book", b); toast(v ? "저장했어요 (이 휴대폰에만)" : "지웠어요");
});

// ─── 화면: 오늘 ───
async function vToday() {
  const t = now(), { state, day } = curDay(t);
  let h = "";
  if (SIM) h += `<div class="card glass" style="padding:12px 16px"><div class="row"><span>🕰️ 미리보기 시각: <b>${md(t)} ${hm(t)}</b> (뉴질랜드)</span><span class="sp"></span><button class="btn sm soft" id="simOff">실제 시각</button></div></div>`;
  if (SIMPOS()) h += `<div class="card glass" style="padding:12px 16px"><div class="row"><span>📍 가상 위치: <b>${esc((PLACES[SIMPOS().k] || {}).ko || "")}</b><div class="tiny">실제 위치가 아니에요. 여행 중에는 꼭 끄세요.</div></span><span class="sp"></span><button class="btn sm soft" id="simPOff">실제 위치</button></div></div>`;
  if (state === "pre") {
    const dd = Math.ceil((TRIP[0].start - t) / DAY);
    h += `<div class="card glass hero"><span class="pill acc">2027. 2. 13(토) – 2. 21(일)</span>
      <div class="row" style="margin-top:12px;align-items:flex-end"><div class="dd">D-${dd}</div><div class="muted" style="padding-bottom:8px;font-weight:700">출발까지</div></div>
      <div class="small" style="margin-top:8px;font-weight:700">퀸스타운 4박 · 테카포 2박 · 크라이스트처치 1박</div>
      <p class="small muted" style="margin:6px 0 0">여행 중에는 이 화면이 그날 일정, 다음 교통, 챙길 것, 가까운 맛집을 자동으로 보여 줘요.</p>
      <div class="btns"><button class="btn soft sm" data-tab="plan">일정 미리 보기</button><button class="btn soft sm" data-tab="move">교통·알람 설정</button></div></div>`;
    h += packCard(DAYS[0], "✅ 출발 전 체크리스트");
    h += nextCard(t);
  } else if (state === "after") {
    h += `<div class="card glass"><h2>🎉 다녀왔어요!</h2><p class="muted">환갑 여행을 무사히 마쳤어요. 일정과 체크리스트는 그대로 남아 있어요.</p></div>`;
  } else {
    const R = REGION[day.region] || {};
    h += `<div class="card glass hero"><div class="row"><span class="pill acc">${day.label}</span><span class="muted small" style="font-weight:700">${md(day.start + 6 * HOUR, day.off)} · ${esc(R.n || "")}</span></div>
      <h2 style="margin-top:10px">${esc(day.title)}</h2>${day.stay ? `<div class="muted small">🏨 오늘 밤: ${esc(day.stay)}</div>` : ""}<div id="wxbox"></div></div>`;
    h += nextCard(t);
    h += `<div class="card glass"><h3>🗓️ 오늘 일정</h3>${timeline(day, t)}</div>`;
    h += packCard(day);
    const nxt = DAYS[day.i + 1];
    if (nxt && shift(t, day.off).getUTCHours() >= 17) { h += tomorrowCard(nxt); h += packCard(nxt, `🌙 내일(${nxt.label}) 챙길 것`); }
    if (day.tips) h += `<div class="card glass"><h3>💡 오늘의 팁</h3><ul style="margin:0;padding-left:20px">${day.tips.map((x) => `<li style="margin:4px 0">${esc(x)}</li>`).join("")}</ul></div>`;
    const reg = ["qt", "tk", "ch"].includes(day.region) ? day.region : null;
    if (reg) {
      const pool = [...FOOD.filter((f) => f.region === reg && f.kind !== "mart").map((f) => ({ ...f, em: foodIcon(f), sub: f.menu })), ...SIGHTS.filter((s) => s.region === reg).map((s) => ({ ...s, em: "🏞️", sub: "볼거리" }))];
      if (POS) pool.sort((a, b) => hav(POS, a) - hav(POS, b));
      const pick = pool.slice(0, 5);
      h += `<div class="card glass"><div class="row"><h3 style="margin:0">📍 ${POS ? "가까운" : esc(REGION[reg].n)} 맛집·볼거리</h3><span class="sp"></span><button class="btn sm soft" data-tab="near">더 보기</button></div>${pick.map(plcRow).join("")}</div>`;
      const sky = night(day.date, REGION[reg].lat, REGION[reg].lon);
      h += skyCard(sky, day);
    }
  }
  $("v-today").innerHTML = h;
  if ($("simPOff")) $("simPOff").onclick = realPos;
  if ($("simOff")) $("simOff").onclick = () => { LS.set("sim", null); SIM = null; render(); };
  if (state === "trip") weather(day).then((v) => { const b = $("wxbox"); if (!b) return; const R = REGION[day.region] || {};
    if (!v) { if (R.climate) b.innerHTML = `<div class="small muted" style="margin-top:8px">🌡️ ${esc(R.climate)}</div>`; return; }
    const w = WMO[v.code] || ["🌡️", ""], adv = wxAdvice(v);
    b.innerHTML = `<div class="wx" style="margin-top:10px"><span style="font-size:36px">${w[0]}</span><div><div class="t">${Math.round(v.hi)}° / ${Math.round(v.lo)}°</div><div class="small muted">${w[1]} · 비 ${v.rain ?? "-"}% · 바람 ${Math.round(v.wind)} km/h · 자외선 ${Math.round(v.uv)}</div></div></div>${adv.length ? `<div class="small" style="margin-top:6px">👉 ${adv.join(" · ")}</div>` : ""}`; });
}
function plcRow(x) {
  const T = { n: x.n, lat: x.lat, lon: x.lon, memo: x.memo, sub: x.sub, q: x.q || null };
  return `<div class="plc"><div class="em">${x.em}</div><div style="flex:1;min-width:0"><div class="nm">${esc(x.n)}</div><div class="ds">${esc(x.sub || "")}${x.memo ? " · " + esc(x.memo) : ""}</div></div>
    <div style="text-align:right"><div class="dist">${POS ? esc(distTxt(x).split(" · ")[0]) : ""}</div><button class="btn sm soft" data-go="${tgt(T)}" style="margin-top:4px">안내</button></div></div>`;
}
function skyCard(s, day) {
  const ill = Math.round(s.ph.ill * 100), w = s.win, good = w && w.b - w.a >= 90 * MIN;
  const name = s.ph.age < 1.5 || s.ph.age > 28 ? "그믐·삭" : s.ph.age < 7 ? "초승달" : s.ph.age < 9 ? "상현달" : s.ph.age < 14 ? "차오르는 달" : s.ph.age < 16.5 ? "보름달" : s.ph.age < 21 ? "기우는 달" : s.ph.age < 23 ? "하현달" : "그믐달";
  return `<div class="card glass sky-night"><div class="row">${moonSVG(s.ph.age)}<div><h3 style="margin:0">🌌 오늘 밤하늘</h3><div class="small muted">${name} · 밝기 ${ill}%</div></div></div>
    <div class="small" style="margin-top:10px">🌇 해 지는 시각 ${s.sunset ? hm(s.sunset) : "-"} · 완전히 어두워짐 ${s.dark ? hm(s.dark) : "-"}</div>
    <div style="margin-top:8px;font-weight:800;font-size:17px">${good ? `✨ 은하수 보기 좋은 때: ${hm(w.a)} ~ ${hm(w.b)}` : "🌕 달이 밤새 떠 있어 은하수는 흐리게 보여요"}</div>
    <div class="tiny" style="margin-top:4px">${day.region === "tk" ? "테카포는 국제 밤하늘 보호구역. 교회 앞 호숫가가 명소예요. 구름이 없어야 보여요." : "도시 불빛을 피해 호숫가처럼 어두운 곳에서 보세요."} 계산 값이라 몇 분 차이가 날 수 있어요.</div></div>`;
}

// ─── 화면: 일정 ───
let planSel = null;
function vPlan() {
  const t = now(), cd = curDay(t); if (planSel == null) planSel = cd.day.key;
  const d = DAYS.find((x) => x.key === planSel);
  let h = `<div class="chips">${DAYS.map((x) => `<button class="chip ${x.key === planSel ? "on" : ""} ${x === cd.day && cd.state === "trip" ? "today" : ""}" data-day="${x.key}">${x.label}<small>${x.key === "pre" ? "준비" : x.date.slice(5).replace("-", "/").replace(/^0/, "")}</small></button>`).join("")}</div>`;
  h += `<div class="card glass"><div class="row"><span class="pill acc">${d.label}</span>${d.dow ? `<span class="muted small">${+d.date.slice(5, 7)}/${+d.date.slice(8)}(${d.dow}) · ${esc((REGION[d.region] || {}).n || "")}</span>` : ""}</div>
    <h2 style="margin-top:8px">${esc(d.title)}</h2>${d.stay ? `<div class="muted small">🏨 ${esc(d.stay)}</div>` : ""}${REGION[d.region]?.climate ? `<div class="small muted" style="margin-top:4px">🌡️ ${esc(REGION[d.region].climate)}</div>` : ""}
    ${d.events.length ? timeline(d, t) : ""}<p class="tiny" style="margin:10px 0 0">항목을 누르면 대기 장소, 길 안내, 시간 바꾸기가 나와요.</p></div>`;
  h += packCard(d, d.key === "pre" ? "✅ 출발 전 체크리스트" : "🎒 이날 챙길 것");
  if (d.tips) h += `<div class="card glass"><h3>💡 팁</h3><ul style="margin:0;padding-left:20px">${d.tips.map((x) => `<li style="margin:4px 0">${esc(x)}</li>`).join("")}</ul></div>`;
  $("v-plan").innerHTML = h;
  const on = $("v-plan").querySelector(".chip.on"); if (on) on.scrollIntoView({ inline: "center", block: "nearest" });
}
document.addEventListener("click", (ev) => { const c = ev.target.closest("[data-day]"); if (c) { planSel = c.dataset.day; render(); } const tb = ev.target.closest("[data-tab]"); if (tb) show(tb.dataset.tab); });

// ─── 화면: 교통 ───
function vMove() {
  const t = now(), perm = "Notification" in window ? Notification.permission : "unsupported";
  let h = `<div class="card glass"><h3>⏰ 교통 알람</h3>
    <p class="small muted" style="margin:0 0 8px">버스·투어·비행기마다 <b>출발 30분 전 준비</b>, <b>출발할 시각</b>, <b>도착해야 할 시각</b>에 울려요. 위치를 켜면 지금 있는 곳에서 걸어갈 시간을 계산해 출발 시각을 맞춰요.</p>
    <div class="leg"><span style="font-size:22px">📍</span><div style="flex:1"><b>위치 정보</b><div class="small muted">${POS ? `켜짐 · 정확도 ±${Math.round(ACC)} m` : "꺼짐 — 켜야 거리를 알 수 있어요"}</div></div>${POS ? "" : `<button class="btn sm" id="mvGps">켜기</button>`}</div>
    <div class="leg"><span style="font-size:22px">🔔</span><div style="flex:1"><b>알림 허용</b><div class="small muted">${perm === "granted" ? "켜짐" : perm === "denied" ? "꺼짐 — 브라우저 설정에서 허용" : perm === "unsupported" ? "이 브라우저는 알림이 없어요 (iPhone은 홈 화면에 추가하면 됨)" : "아직 안 물어봄"}</div></div>${perm === "default" ? `<button class="btn sm" id="mvNot">허용</button>` : ""}</div>
    <div class="leg"><span style="font-size:22px">📱</span><div style="flex:1"><b>알람 대기 모드</b><div class="small muted">화면이 꺼지지 않게 해서 알람을 확실히 울려요. 이동 직전에 켜 두세요.</div></div><div class="switch ${wake ? "on" : ""}" id="mvWake"></div></div>
    <div class="leg"><span style="font-size:22px">📅</span><div style="flex:1"><b>휴대폰 캘린더에 알람 넣기</b><div class="small muted">앱을 닫아도 휴대폰이 알려 줘요. 시간을 바꾼 뒤에는 다시 넣으세요.</div></div><button class="btn sm" id="mvIcs">받기</button></div>
    <div class="btns"><button class="btn soft sm" id="mvTest">🔊 알람 소리 시험</button></div>
    <p class="tiny" style="margin:10px 0 0">웹 앱은 완전히 닫히면 스스로 울릴 수 없어요. 앱 알람(켜 두기)과 캘린더 알람을 함께 쓰는 것이 가장 안전해요.</p></div>`;
  h += nextCard(t);
  let lastDay = null;
  h += `<div class="card glass"><h3>🚌 모든 이동</h3>`;
  for (const e of transSorted()) {
    const p = plan(e, t), off = evOff(e), offOn = alarmOn(e);
    if (e.day !== lastDay) { h += `<div class="tiny" style="margin-top:12px;font-weight:800;color:var(--acc)">${e.day.label} · ${e.day.date.slice(5).replace("-", "/")}</div>`; lastDay = e.day; }
    h += `<div class="leg" style="${p.st.c === "past" ? "opacity:.5" : ""}"><span style="font-size:22px">${KIND[e.kind]}</span><div style="flex:1;min-width:0">
      <div style="font-weight:800">${hm(p.dep, off)} ${esc(e.title)}</div>
      <div class="small muted">📍 ${esc(p.P ? p.P.ko : "")} · ${hm(p.at, off)}까지 도착 · ${hm(p.leave, off)} 출발</div>
      <div class="small" style="margin-top:3px"><span class="pill ${p.st.c === "bad" ? "bad" : p.st.c === "warn" ? "warn" : p.st.c === "here" ? "acc" : p.st.c === "ok" ? "ok" : ""}">${esc(p.st.x)}</span></div>
      <div class="btns" style="margin-top:8px"><button class="btn sm soft" data-go="${tgt(placeTarget(e.wait.place))}">🧭 안내</button><button class="btn sm soft" data-edit="${e.id}">시간 바꾸기</button>${/예약번호/.test(refOf(e)) ? `<button class="btn sm soft" data-bigev="${e.id}">🔖 ${esc(refOf(e).replace(/^.*예약번호 /, ""))}</button>` : ""}</div></div>
      <div class="switch ${offOn ? "on" : ""}" data-alarm="${e.id}" title="알람"></div></div>`;
  }
  h += `</div>`;
  $("v-move").innerHTML = h;
  if ($("mvGps")) $("mvGps").onclick = startGPS;
  if ($("mvNot")) $("mvNot").onclick = askNotify;
  $("mvWake").onclick = () => { LS.set("wakeWanted", !wake); toggleWake(); };
  $("mvIcs").onclick = ics;
  $("mvTest").onclick = () => { unlockAudio(); ring("알람 소리 시험", "이렇게 울려요. 소리가 작으면 휴대폰 음량을 올려 주세요.", null); };
}
document.addEventListener("click", (ev) => { const s = ev.target.closest("[data-alarm]"); if (!s) return; const id = s.dataset.alarm, e = TRANS.find((x) => x.id === id), o = LS.get("alarmSet", {}); o[id] = !alarmOn(e); LS.set("alarmSet", o); render(); });

// ─── 화면: 주변 ───
let nearF = "all", nearR = null, nmap = null, nLayer = null, meMk = {};
function nearItems() {
  const items = [
    ...FOOD.map((f) => ({ ...f, cat: f.kind === "mart" ? "mart" : "food", em: foodIcon(f), sub: f.menu })),
    ...SIGHTS.map((s) => ({ ...s, cat: "sight", em: "🏞️", sub: "볼거리" })),
    ...Object.values(PLACES).filter((p) => ["med", "stay", "stop"].includes(p.kind)).map((p) => ({ n: p.ko, lat: p.lat, lon: p.lon, region: p.region, cat: p.kind === "stop" ? "stop" : p.kind, em: p.kind === "med" ? "🏥" : p.kind === "stay" ? "🏨" : "🚏", sub: p.n, memo: p.note || (p.approx ? "대략 위치" : ""), q: p.approx ? p.q : null, tel: p.tel })),
  ];
  return items;
}
function vNear() {
  const cd = curDay(); if (!nearR) nearR = ["qt", "tk", "ch"].includes(cd.day.region) ? cd.day.region : "qt";
  const cats = [["all", "전체"], ["food", "🍽️ 맛집"], ["sight", "🏞️ 경치"], ["mart", "🛒 마트"], ["stop", "🚏 정류장"], ["med", "🏥 병원"], ["stay", "🏨 숙소"]];
  let list = nearItems().filter((x) => nearF === "all" || x.cat === nearF);
  const near = POS && list.some((x) => hav(POS, x) < 30e3);
  if (near) list.sort((a, b) => hav(POS, a) - hav(POS, b)); else list = list.filter((x) => x.region === nearR);
  let h = `<div class="card glass"><div class="row"><h3 style="margin:0">📍 ${near ? "내 주변" : esc(REGION[nearR].n)}</h3><span class="sp"></span>${POS ? "" : `<button class="btn sm" id="nGps">내 위치</button>`}</div>
    ${near ? `<div class="small muted">가까운 순서예요. ${list.length}곳</div>` : `<div class="chips" style="margin-top:6px">${["qt", "tk", "ch"].map((r) => `<button class="chip ${r === nearR ? "on" : ""}" data-nr="${r}">${REGION[r].n}</button>`).join("")}</div>`}
    <div class="chips">${cats.map(([k, n]) => `<button class="chip ${k === nearF ? "on" : ""}" data-nf="${k}">${n}</button>`).join("")}</div>
    <div class="map" id="nmap"></div></div>`;
  h += `<div class="card glass">${list.length ? list.map((x) => plcRow(x) + (x.tel ? `<a class="callbtn" href="tel:${x.tel}"><span style="font-size:22px">📞</span><span>${esc(x.n)} 전화</span></a>` : "")).join("") : `<div class="empty">이 지역에는 해당 장소가 없어요.</div>`}</div>`;
  $("v-near").innerHTML = h;
  if ($("nGps")) $("nGps").onclick = startGPS;
  drawNearMap(list);
}
document.addEventListener("click", (ev) => { const f = ev.target.closest("[data-nf]"); if (f) { nearF = f.dataset.nf; render(); } const r = ev.target.closest("[data-nr]"); if (r) { nearR = r.dataset.nr; render(); } });
const pinIcon = (em) => L.divIcon({ className: "", html: `<div class="pin">${em}</div>`, iconSize: [28, 28], iconAnchor: [14, 26] });
const meIcon = () => L.divIcon({ className: "", html: `<div class="me-dot"></div>`, iconSize: [18, 18], iconAnchor: [9, 9] });
function tiles(m) { L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(m); }
function drawNearMap(list) {
  if (typeof L === "undefined") { $("nmap").innerHTML = `<div class="empty">지도를 불러오려면 인터넷이 필요해요.</div>`; return; }
  if (nmap) { nmap.remove(); nmap = null; }
  nmap = L.map("nmap", { zoomControl: false, attributionControl: true }); tiles(nmap);
  const pts = [];
  list.slice(0, 40).forEach((x) => { const mk = L.marker([x.lat, x.lon], { icon: pinIcon(x.em) }).addTo(nmap); mk.on("click", () => openGuide({ n: x.n, lat: x.lat, lon: x.lon, memo: x.memo, sub: x.sub, q: x.q })); pts.push([x.lat, x.lon]); });
  if (POS) { meMk.near = L.marker([POS.lat, POS.lon], { icon: meIcon() }).addTo(nmap); }
  const near = POS ? pts.filter((p) => hav(POS, { lat: p[0], lon: p[1] }) < 3000) : [];
  if (near.length >= 2) nmap.fitBounds([...near, [POS.lat, POS.lon]], { padding: [30, 30] });
  else if (pts.length) nmap.fitBounds(pts, { padding: [30, 30], maxZoom: 16 }); else nmap.setView([REGION[nearR].lat, REGION[nearR].lon], 14);
}
function updateMapMe() { if (POS && nmap && meMk.near) meMk.near.setLatLng([POS.lat, POS.lon]); }

// ─── 길 안내 ───
let G = null, gmap = null;
function openGuide(t) {
  if (!t) return; G = t; startGPS(); startCompass();
  $("guideIn").innerHTML = `<div class="row"><div style="flex:1;min-width:0"><div class="tiny">목적지</div><h2 style="margin:0;font-size:22px">${esc(t.n)}</h2>${t.sub && t.sub !== t.n ? `<div class="small muted">${esc(t.sub)}</div>` : ""}</div><button class="btn soft sm" id="gClose">닫기</button></div>
    ${t.memo ? `<div class="small" style="margin:6px 0">${esc(t.memo)}</div>` : ""}${t.approx ? `<div class="small" style="color:#a55f00">⚠️ 지도 위 점은 대략 위치예요. 구글 지도는 주소로 찾아 줘요. 메일의 픽업 장소도 꼭 확인하세요.</div>` : ""}
    <div class="row gd" style="margin:12px 0"><div class="arrow"><svg id="gArrow" width="64" height="64" viewBox="0 0 64 64"><path d="M32 4 L50 56 L32 44 L14 56 Z" fill="#0a84ff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg></div>
      <div style="flex:1"><div class="big" id="gDist">—</div><div class="muted" id="gEta">위치를 찾는 중…</div><div class="tiny" id="gHead"></div></div></div>
    <div class="guide-map" id="gmap"></div>
    <div class="btns"><a class="btn" id="gW" target="_blank" rel="noopener">🚶 구글 지도 도보</a><a class="btn soft" id="gT" target="_blank" rel="noopener">🚌 대중교통</a><a class="btn soft" id="gC" target="_blank" rel="noopener">🚕 차</a></div>`;
  $("guide").classList.add("on");
  $("gClose").onclick = closeGuide;
  if (typeof L !== "undefined") { if (gmap) gmap.remove(); gmap = L.map("gmap", { zoomControl: false }); tiles(gmap); G.mk = L.marker([t.lat, t.lon], { icon: pinIcon("🚩") }).addTo(gmap); gmap.setView([t.lat, t.lon], 16); G.me = null; G.line = null; G.fit = false; }
  updateGuide();
}
function closeGuide() { $("guide").classList.remove("on"); G = null; if (gmap) { gmap.remove(); gmap = null; } }
$("guide").addEventListener("click", (e) => { if (e.target.id === "guide") closeGuide(); });
function updateGuide() {
  if (!G) return;
  ["gW", "gT", "gC"].forEach((id, k) => { const a = $(id); if (a) a.href = gmaps(G, ["walking", "transit", "driving"][k]); });
  if (!POS) return;
  const d = hav(POS, G);
  $("gDist").textContent = d < 25 ? "도착!" : fmtD(d);
  $("gEta").textContent = d < 25 ? "목적지에 도착했어요" : d < 8000 ? `걸어서 약 ${walkMin(d)}분 · 정확도 ±${Math.round(ACC)} m` : "멀어요 — 대중교통이나 차를 이용하세요";
  updateArrow();
  if (gmap) {
    const me = [POS.lat, POS.lon], to = [G.lat, G.lon];
    if (!G.me) G.me = L.marker(me, { icon: meIcon() }).addTo(gmap); else G.me.setLatLng(me);
    if (!G.line) G.line = L.polyline([me, to], { color: "#0a84ff", weight: 4, dashArray: "8 8" }).addTo(gmap); else G.line.setLatLngs([me, to]);
    if (!G.fit) { G.fit = true; if (d < 20e3) gmap.fitBounds([me, to], { padding: [40, 40], maxZoom: 17 }); }
  }
}
function updateArrow() {
  if (!G || !POS || !$("gArrow")) return;
  const b = bearing(POS, G), rot = HEAD == null ? b : b - HEAD;
  $("gArrow").style.transform = `rotate(${rot}deg)`;
  $("gHead").textContent = HEAD == null ? `화살표는 지도 기준(위쪽이 북쪽)이에요 · 방위 ${Math.round(b)}°` : "휴대폰을 평평하게 들고 화살표 쪽으로 걸으세요";
}

// ─── 화면: 정보 ───
function refreshRate() {
  const r = LS.get("rate", { v: 800, at: 0, live: false });
  if (Date.now() - r.at < 3 * HOUR || !navigator.onLine) return;
  fetch("https://open.er-api.com/v6/latest/NZD", { cache: "no-store" }).then((x) => x.json()).then((j) => {
    const k = j && j.rates && j.rates.KRW; if (!k) return;
    LS.set("rate", { v: k, at: Date.now(), upd: (j.time_last_update_unix || 0) * 1000 || Date.now(), live: true });
    if (VIEW === "info" && !(document.activeElement && ["INPUT", "SELECT"].includes(document.activeElement.tagName))) vInfo();
  }).catch(() => {});
}
function rateNote(r) {
  if (!r.live) return "기본값 — 인터넷에 연결되면 자동으로 받아 와요";
  const u = r.upd || r.at, old = Math.floor((Date.now() - u) / DAY);
  return `${md(u, 9)} 발표 환율${old >= 2 ? ` · ${old}일 전 값이에요(인터넷 연결 시 갱신)` : " · 하루 한 번 갱신"}`;
}
function vInfo() {
  const total = BUDGET.reduce((s, x) => s + (x[1] || 0), 0), won = (v) => "₩" + v.toLocaleString("ko-KR");
  const rate = LS.get("rate", { v: 800, at: 0, live: false }), spend = LS.get("spend", []), sumN = spend.reduce((s, x) => s + x.a, 0);
  let h = `<div class="card glass"><h3>🧰 여행 도구</h3>
    <div class="leg" style="display:block"><b>💱 환율 계산기</b> <span class="tiny">1 NZD = ${rate.v.toFixed(1)}원 (${rateNote(rate)})</span><div class="tiny">은행 사이 기준 환율이에요. 카드로 결제하면 수수료만큼 조금 더 나와요.</div>
      <div class="row" style="margin-top:8px"><input id="cxN" type="number" inputmode="decimal" placeholder="뉴질랜드 달러" style="flex:1;min-width:0"><span>NZD</span></div>
      <div class="row" style="margin-top:6px"><input id="cxK" type="number" inputmode="numeric" placeholder="원" style="flex:1;min-width:0"><span>원</span></div></div>
    <div class="leg" style="display:block"><div class="row"><b>🧾 지출 기록</b><span class="sp"></span><span class="pill acc">NZ$${sumN.toFixed(2)} ≈ ${Math.round(sumN * rate.v).toLocaleString("ko-KR")}원</span></div>
      <div class="row" style="margin-top:8px;flex-wrap:wrap"><input id="spW" placeholder="어디에 (예: 퍼그버거)" style="flex:2;min-width:140px"><input id="spA" type="number" inputmode="decimal" placeholder="NZ$" style="flex:1;min-width:80px"><button class="btn sm" id="spAdd">적기</button></div>
      ${spend.length ? `<table class="t" style="margin-top:8px">${spend.map((x, i) => [x, i]).reverse().slice(0, 30).map(([x, i]) => `<tr><td class="small">${md(x.t)}</td><td>${esc(x.w)}</td><td class="num">NZ$${x.a.toFixed(2)}</td><td style="width:30px"><button class="btn sm soft" data-spdel="${i}" style="padding:2px 8px">✕</button></td></tr>`).join("")}</table>` : `<div class="tiny" style="margin-top:6px">카드·현금으로 쓴 돈을 적어 두면 원화 합계를 보여 줘요.</div>`}</div>
    <div class="leg" style="display:block"><b>🚕 택시 기사에게 보여 줄 숙소 주소</b><div class="btns">${ADDR.map((a, i) => `<button class="btn sm soft" data-addr="${i}">${esc(a[0])}</button>`).join("")}</div></div>
    <div class="leg" style="display:block"><b>🗣️ 상황별 영어 한마디</b> <span class="tiny">누르면 크게 보여 줘요</span>
      ${PHRASES.map(([g, list], gi) => `<details style="margin-top:8px"><summary style="font-weight:750;cursor:pointer">${g}</summary>${list.map((p, pi) => `<div class="plc" data-ph="${gi}:${pi}" style="cursor:pointer"><div style="flex:1"><div class="small muted">${esc(p[0])}</div><div style="font-weight:700">${esc(p[1])}</div></div></div>`).join("")}</details>`).join("")}</div></div>`;
  const bk = book();
  h += `<div class="card glass"><h3>🔖 예약번호 보관함</h3>
    <p class="small muted" style="margin:0 0 8px">여기에 적은 번호는 이 휴대폰에만 저장돼요. 일정과 교통 화면에 함께 나오고, 누르면 크게 보여 줘요.</p>
    ${BOOK.map((r) => `<div class="row" style="margin-top:8px;flex-wrap:wrap"><label class="small" style="flex:1 1 150px" for="bk-${r.k}">${esc(r.label)}</label><input id="bk-${r.k}" data-book="${r.k}" value="${esc(bk[r.k] || "")}" placeholder="번호" autocapitalize="characters" autocomplete="off" style="flex:1 1 130px;min-width:0;font-weight:750;letter-spacing:.04em"></div>`).join("")}
    <div class="btns" style="margin-top:14px"><button class="btn sm" id="shareGo">👨‍👩‍👧 가족에게 보내기</button><a class="btn sm soft" href="${DOC_MAIN}" target="_blank" rel="noopener" style="text-decoration:none">📄 노션 예약 문서</a></div>
    <p class="tiny" style="margin:8px 0 0">노션 문서와 숙소의 "문서" 버튼은 노션에 로그인한 가족만 열 수 있어요.</p>
    <p class="tiny" style="margin:8px 0 0">예약번호와 바꾼 시각을 링크 하나에 담아 보내요. 받은 사람이 그 링크로 앱을 열면 자기 휴대폰에 들어와요. 링크를 가진 사람은 번호를 볼 수 있으니 가족 대화방에만 보내세요.</p></div>`;
  h += `<div class="card glass"><h3>🆘 응급 상황</h3>
    <a class="callbtn sos" href="tel:111"><span style="font-size:26px">🚑</span><div><div class="n">111</div><div class="small">생명이 위험하면 즉시 (경찰·구급·소방)</div></div></a>
    <a class="callbtn" href="tel:0800611116"><span style="font-size:26px">☎️</span><div><div class="n">0800 611 116</div><div class="small">Healthline — 응급인지 모르겠을 때 (24시간 무료)</div></div></a>
    <a class="callbtn" href="tel:+6434410500"><span style="font-size:26px">🏥</span><div><div class="n">03 441 0500</div><div class="small">퀸스타운 메디컬 센터</div></div></a>
    <div class="btns"><button class="btn sm soft" data-go="${tgt(placeTarget("qtMed"))}">🧭 퀸스타운 메디컬 센터</button><button class="btn sm soft" data-go="${tgt(placeTarget("chHosp"))}">🧭 크라이스트처치 병원</button></div>
    <p class="small" style="margin:10px 0 4px"><b>테카포</b>: 여기서 아프면 답이 없다. 전화로 진료 가능한 곳을 먼저 확인 (등산할 때 특히 조심).</p>
    <table class="t" style="margin-top:8px"><tr><th>상황</th><th>어디로</th><th>예시</th></tr>${MED_STEPS.map((r) => `<tr><td>${esc(r[0])}</td><td><b>${esc(r[1])}</b></td><td>${esc(r[2])}</td></tr>`).join("")}</table>
    <div class="small muted" style="margin-top:10px">진료 전에 전화로 물어보기 (화면을 보여 줘도 돼요):</div>
    <div class="phrase">We are tourists from South Korea. We're not enrolled with a GP. Can we see a doctor as casual patients?</div>
    <ol class="small" style="padding-left:20px;margin:10px 0 0"><li>여권과 여행자 보험 정보를 가지고 진료받는다.</li><li>영수증·진료 기록·처방전·검사 결과를 보관한다.</li><li>다친 경우 의료진에게 ACC(사고 보상) 청구 대상인지 물어본다.</li><li>이후 보험사에 연락해 보험금 청구나 직접 지불 서비스를 확인한다.</li></ol></div>`;
  h += `<div class="card glass"><h3>✈️ 항공편</h3><table class="t">${FLIGHTS.map((f, i) => `<tr><td><b>${esc(f[1])}</b><div class="small muted">${esc(f[0])}</div></td><td>${esc(f[2])}${bk[i < 2 ? "air1" : "air2"] ? `<div class="small" style="color:#6a3fd0;cursor:pointer" data-big="${esc(f[1])} · 예약번호 ${esc(bk[i < 2 ? "air1" : "air2"])}">예약번호 ${esc(bk[i < 2 ? "air1" : "air2"])}</div>` : ""}</td></tr>`).join("")}</table></div>`;
  h += `<div class="card glass"><h3>🏨 숙소</h3>${STAYS.map((s) => `<div class="plc"><div class="em">🏨</div><div style="flex:1"><div class="nm">${esc(s[1])}</div><div class="ds">${esc(s[0])} · ${esc(s[2])}</div></div><div style="display:flex;flex-direction:column;gap:6px"><button class="btn sm soft" data-go="${tgt(placeTarget(s[3]))}">안내</button>${s[4] ? `<a class="btn sm soft" href="${s[4]}" target="_blank" rel="noopener" style="text-decoration:none;text-align:center">📄 문서</a>` : ""}</div></div>`).join("")}</div>`;
  h += `<div class="card glass"><h3>💴 여행 경비</h3><table class="t">${BUDGET.map((b) => `<tr><td>${esc(b[0])}</td><td class="num">${b[1] ? won(b[1]) : `<span class="muted">미정</span>`}</td></tr>`).join("")}<tr><th>합계 (정해진 것)</th><th class="num" style="color:var(--ink);font-size:16px">${won(total)}</th></tr></table></div>`;
  h += `<div class="card glass"><h3>🛍️ 기념품</h3>${SOUVENIR.map((s) => `<div class="leg"><span style="font-size:20px">🎁</span><div><b>${esc(s[0])}</b><div class="small muted">${esc(s[1])}</div></div></div>`).join("")}</div>`;
  h += `<div class="card glass"><h3>🧳 꿀팁</h3><ul style="margin:0;padding-left:20px">${TIPS.map((x) => `<li style="margin:5px 0">${esc(x)}</li>`).join("")}</ul></div>`;
  const sp = SIMPOS();
  h += `<div class="card glass"><h3>⚙️ 설정 · 미리보기</h3>
    <p class="small muted" style="margin:0 0 8px">여행 전에 앱이 그날 어떻게 보이는지 미리 볼 수 있어요.</p>
    <div class="row" style="flex-wrap:wrap"><input type="datetime-local" id="simT" value="2027-02-16T07:40" style="flex:1;min-width:200px"><button class="btn sm" id="simGo">이 시각으로 보기</button>${SIM ? `<button class="btn sm soft" id="simStop">실제 시각</button>` : ""}</div>
    <div class="tiny" style="margin:4px 0 12px">뉴질랜드 시각으로 입력하세요.</div>
    <div class="row" style="flex-wrap:wrap"><select id="simP" style="flex:1;min-width:200px"><option value="">가상 위치 없음 (실제 GPS)</option>${Object.entries(PLACES).filter(([, p]) => p.region !== "kr").map(([k, p]) => `<option value="${k}" ${sp && sp.k === k ? "selected" : ""}>${esc(p.ko)}</option>`).join("")}</select><button class="btn sm" id="simPGo">적용</button></div>
    <div class="btns" style="margin-top:14px"><button class="btn sm soft" id="rsFired">알람 기록 지우기</button><button class="btn sm soft" id="rsAll">체크리스트 초기화</button></div>
    <p class="tiny" style="margin:12px 0 0">모든 기록은 이 휴대폰에만 저장돼요. 지도: © OpenStreetMap · 날씨: Open-Meteo</p></div>`;
  $("v-info").innerHTML = h;
  $("shareGo").onclick = doShare;
  const cxN = $("cxN"), cxK = $("cxK");
  cxN.oninput = () => (cxK.value = cxN.value ? Math.round(+cxN.value * rate.v) : "");
  cxK.oninput = () => (cxN.value = cxK.value ? (+cxK.value / rate.v).toFixed(2) : "");
  $("spAdd").onclick = () => { const w = $("spW").value.trim(), a = parseFloat($("spA").value); if (!a) { toast("금액을 넣어 주세요"); return; } const s = LS.get("spend", []); s.push({ t: now(), w: w || "지출", a }); LS.set("spend", s); vInfo(); };
  refreshRate();
  $("simGo").onclick = () => { const v = $("simT").value; if (!v) return; SIM = { t: Date.parse(v + ":00+13:00"), real: Date.now() }; LS.set("sim", SIM); LS.set("fired", {}); toast("미리보기 시각으로 바꿨어요"); show("today"); };
  if ($("simStop")) $("simStop").onclick = () => { SIM = null; LS.set("sim", null); render(); };
  $("simPGo").onclick = () => { const k = $("simP").value; if (!k) { realPos(); return; } else { const p = PLACES[k]; LS.set("simpos", { k, lat: p.lat + 0.0004, lon: p.lon + 0.0006 }); startGPS(); } toast("위치를 바꿨어요"); render(); };
  $("rsFired").onclick = () => { LS.set("fired", {}); LS.set("snooze", []); toast("알람 기록을 지웠어요"); };
  $("rsAll").onclick = () => { if (confirm("체크한 준비물과 더한 물건을 모두 지울까요?")) { LS.set("pack", {}); LS.set("packx", {}); render(); } };
}

function showBig(html) {
  if (gmap) { gmap.remove(); gmap = null; } G = null;
  $("guideIn").innerHTML = `<div style="text-align:right"><button class="btn soft sm" id="bClose">닫기</button></div>${html}`;
  $("guide").classList.add("on"); $("bClose").onclick = closeGuide;
}
document.addEventListener("click", (ev) => {
  const a = ev.target.closest("[data-addr]");
  if (a) { const x = ADDR[+a.dataset.addr]; showBig(`<div style="padding:20px 6px 30px;text-align:center"><div class="muted">Please take us to</div><div style="font-size:30px;font-weight:850;margin:14px 0;line-height:1.25">${esc(x[1])}</div><div style="font-size:26px;font-weight:700;line-height:1.35">${esc(x[2])}</div><div class="tiny" style="margin-top:18px">${esc(x[0])} — 휴대폰을 돌려 기사님께 보여 주세요</div></div>`); return; }
  const p = ev.target.closest("[data-ph]");
  if (p) { const [g, i] = p.dataset.ph.split(":").map(Number), x = PHRASES[g][1][i];
    showBig(`<div style="padding:20px 6px 30px;text-align:center"><div style="font-size:30px;font-weight:850;line-height:1.3">${esc(x[1])}</div><div class="muted" style="margin-top:16px;font-size:18px">${esc(x[0])}</div>${"speechSynthesis" in window ? `<button class="btn" style="margin-top:20px" id="say">🔊 영어로 읽어 주기</button>` : ""}</div>`);
    if ($("say")) $("say").onclick = () => { const u = new SpeechSynthesisUtterance(x[1]); u.lang = "en-NZ"; u.rate = 0.9; speechSynthesis.cancel(); speechSynthesis.speak(u); };
    return; }
  const d = ev.target.closest("[data-spdel]");
  if (d) { const s = LS.get("spend", []); s.splice(+d.dataset.spdel, 1); LS.set("spend", s); vInfo(); }
});

// ─── 화면 전환 ───
let VIEW = "today";
const VIEWS = { today: vToday, plan: vPlan, move: vMove, near: vNear, info: vInfo };
function show(v) { VIEW = v; document.querySelectorAll("section.view").forEach((s) => s.classList.toggle("on", s.id === "v-" + v)); document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("on", b.dataset.v === v)); render(); window.scrollTo({ top: 0 }); history.replaceState(null, "", "#" + v); }
$("tabs").onclick = (e) => { const b = e.target.closest("button"); if (b) show(b.dataset.v); };
function render() {
  TARGETS = []; const y = window.scrollY;
  if (document.activeElement && document.activeElement.tagName === "INPUT" && VIEW === "info") return;
  VIEWS[VIEW](); window.scrollTo({ top: y }); header();
}
function header() {
  const t = now(); $("hwhen").textContent = `뉴질랜드 ${hm(t, 13)} · 한국 ${hm(t, 9)}`;
  const hr = shift(t, 13).getUTCHours(), sk = hr >= 21 || hr < 5 ? "night" : hr < 7 ? "dawn" : hr >= 19 ? "dusk" : "day";
  if (document.body.dataset.sky !== sk) document.body.dataset.sky = sk;
  const e = nextTrans(t), p = e && plan(e, t); $("movedot").style.display = p && ["bad", "warn"].includes(p.st.c) ? "block" : "none";
}
function refreshLive() {   // 입력 중이 아니면 오늘·교통 화면만 새로 그린다
  if (["today", "move"].includes(VIEW) && !(document.activeElement && document.activeElement.tagName === "INPUT")) render(); else header();
}
let lastMin = -1;
setInterval(() => { header(); checkAlarms(); const m = Math.floor(now() / MIN); if (m !== lastMin) { lastMin = m; refreshLive(); } }, 1000);
function toast(s) { const t = $("toast"); t.textContent = s; t.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove("on"), 3200); }

// 시작
if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").then((r) => (swReg = r)).catch(() => {});
(async () => {
  try { const p = await navigator.permissions?.query({ name: "geolocation" }); if (SIMPOS() || (p && p.state === "granted") || LS.get("gpsOn")) startGPS(); } catch { if (SIMPOS()) startGPS(); }
  gpsLabel(); importShare(); refreshRate();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshRate(); });
  const h = location.hash.slice(1); show(VIEWS[h] ? h : "today");
  if (LS.get("wakeWanted")) toggleWake().catch(() => {});
})();
