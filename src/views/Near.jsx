import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { REGION } from "../data.js";
import * as C from "../lib/core.js";
import { meIcon, pinIcon, tiles } from "../components/overlays.jsx";
import { PlaceRow } from "../components/parts.jsx";
import { Btn, Card, Chip, H3, Row, View } from "../components/ui.jsx";

const CATS = [["all", "전체"], ["food", "🍽️ 맛집"], ["sight", "🏞️ 경치"], ["mart", "🛒 마트"], ["stop", "🚏 정류장"], ["med", "🏥 병원"], ["stay", "🏨 숙소"]];
function NearMap({ list, region }) {
  const el = useRef(null), M = useRef({}), pos = C.S.pos, key = list.map((x) => x.n).join("|");
  useEffect(() => {
    const map = L.map(el.current, { zoomControl: false }); tiles(map);
    const pts = [];
    list.slice(0, 40).forEach((x) => { L.marker([x.lat, x.lon], { icon: pinIcon(x.em) }).addTo(map).on("click", () => C.openGuide({ n: x.n, lat: x.lat, lon: x.lon, memo: x.memo, sub: x.sub, q: x.q })); pts.push([x.lat, x.lon]); });
    const p = C.S.pos, near = p ? pts.filter((q) => C.hav(p, { lat: q[0], lon: q[1] }) < 3000) : [];
    if (near.length >= 2) map.fitBounds([...near, [p.lat, p.lon]], { padding: [30, 30] });
    else if (pts.length) map.fitBounds(pts, { padding: [30, 30], maxZoom: 16 }); else map.setView([REGION[region].lat, REGION[region].lon], 14);
    M.current = { map };
    return () => map.remove();
  }, [key, region]);
  useEffect(() => { const m = M.current; if (!m.map || !pos) return; if (!m.me) m.me = L.marker([pos.lat, pos.lon], { icon: meIcon() }).addTo(m.map); else m.me.setLatLng([pos.lat, pos.lon]); }, [pos && pos.lat, pos && pos.lon, key, region]);
  return <div ref={el} className="mt-2.5 h-[280px] overflow-hidden rounded-[22px] border border-white/80 shadow-[0_12px_24px_-16px_rgba(12,64,128,.5)]" />;
}

export default function Near() {
  const cd = C.curDay(), pos = C.S.pos;
  const [f, setF] = useState("all"), [r, setR] = useState(["qt", "tk", "ch"].includes(cd.day.region) ? cd.day.region : "qt");
  let list = C.nearItems().filter((x) => f === "all" || x.cat === f);
  const near = pos && list.some((x) => C.hav(pos, x) < 30e3);
  if (near) list.sort((a, b) => C.hav(pos, a) - C.hav(pos, b)); else list = list.filter((x) => x.region === r);
  return (
    <View>
      <Card>
        <Row><H3 className="!mb-0">📍 {near ? "내 주변" : REGION[r].n}</H3><span className="flex-1" />{!pos && <Btn sm onClick={C.startGPS}>내 위치</Btn>}</Row>
        {near ? <div className="text-[14.5px] text-sub">가까운 순서예요. {list.length}곳</div>
          : <div className="noscroll mt-1.5 flex gap-2 overflow-x-auto py-1.5">{["qt", "tk", "ch"].map((k) => <Chip key={k} group="reg" on={k === r} onClick={() => setR(k)}>{REGION[k].n}</Chip>)}</div>}
        <div className="noscroll -mx-1 flex gap-2 overflow-x-auto px-1 py-1.5">{CATS.map(([k, n]) => <Chip key={k} group="cat" on={k === f} onClick={() => setF(k)}>{n}</Chip>)}</div>
        <NearMap list={list} region={r} />
      </Card>
      <Card>
        {list.length ? list.map((x) => <div key={x.n + x.cat}><PlaceRow x={x} />{x.tel && <a className="mb-2 flex items-center gap-3 rounded-[22px] bg-white/70 px-4 py-3.5 text-ink no-underline shadow-[inset_0_1px_0_#fff,0_8px_16px_-12px_rgba(12,64,128,.5)]" href={`tel:${x.tel}`}><span className="text-[22px]">📞</span><span>{x.n} 전화</span></a>}</div>)
          : <div className="p-4 text-center text-sub">이 지역에는 해당 장소가 없어요.</div>}
      </Card>
    </View>
  );
}
