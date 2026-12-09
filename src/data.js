// ═══════════ 뉴질랜드 환갑여행 데이터 (노션 내보내기 문서를 옮김) ═══════════
// 시각은 모두 그 지역 표준시와 오프셋으로 적는다. 2027년 2월 뉴질랜드 = NZDT(+13:00), 한국 +09:00, 브리즈번 +10:00.

// 장소: lat/lon 은 거리 계산용. q 가 있으면 길 안내는 주소 검색으로 연다(좌표가 대략일 때).
const PLACES = {
  // 숙소
  ramada: { n: "Ramada by Wyndham Queenstown Central", ko: "라마다 퀸스타운 센트럴 (숙소)", lat: -45.0339144, lon: 168.6663856, kind: "stay", region: "qt", q: "Ramada Queenstown Central, 24 Frankton Road, Queenstown" },
  alpine: { n: "Alpine Studio Coulson", ko: "알파인 스튜디오 콜슨 (숙소)", lat: -44.0112201, lon: 170.4732289, kind: "stay", region: "tk", q: "Alpine Studio Coulson Lane, 3 Coulson Lane, Lake Tekapo" },
  lylo: { n: "LyLo Christchurch Airport", ko: "라일로 크라이스트처치 공항 (숙소)", lat: -43.4896978, lon: 172.548877, kind: "stay", region: "ch", q: "LyLo Christchurch, Peter Leeming Road, Christchurch Airport" },
  // 공항
  icn: { n: "Incheon Airport T2", ko: "인천공항 제2터미널", lat: 37.4692, lon: 126.4505, kind: "air", region: "kr" },
  akl: { n: "Auckland Airport", ko: "오클랜드 공항", lat: -37.0045, lon: 174.7850, kind: "air", region: "akl" },
  zqn: { n: "Queenstown Airport", ko: "퀸스타운 공항", lat: -45.0193, lon: 168.74344, kind: "air", region: "qt" },
  chc: { n: "Christchurch Airport Terminal", ko: "크라이스트처치 공항 터미널", lat: -43.4891472, lon: 172.5392553, kind: "air", region: "ch" },
  // 교통·픽업 지점
  zqnBus: { n: "Queenstown Airport bus stop (Orbus 1)", ko: "퀸스타운 공항 버스 정류장 (1번)", lat: -45.0222501, lon: 168.7388559, kind: "stop", region: "qt", note: "청사 앞 Sir Henry Wigley Drive 의 'Airport' 정류장" },
  bluePeaks: { n: "Blue Peaks stop", ko: "Blue Peaks 정류장 (숙소 앞)", lat: -45.0334065, lon: 168.6661219, kind: "stop", region: "qt" },
  milfordPick: { n: "Upper Stanley St (Milford pickup)", ko: "밀포드 투어 픽업: Upper Stanley St", lat: -45.0322, lon: 168.6643, kind: "stop", region: "qt", approx: true, q: "Upper Stanley St, Queenstown 9300" },
  skipPick: { n: "43 Camp Street (Skippers pickup)", ko: "스키퍼스 투어 픽업: 43 Camp Street", lat: -45.0316, lon: 168.6618, kind: "stop", region: "qt", approx: true, q: "43 Camp Street, Queenstown 9300" },
  qtInter: { n: "InterCity stop Queenstown", ko: "퀸스타운 시외버스 정류장", lat: -45.030855, lon: 168.661562, kind: "stop", region: "qt" },
  onsenShuttle: { n: "43 Camp Street (Onsen shuttle, in front of Cafe Marmolada)", ko: "온센 셔틀 타는 곳: 43 Camp Street (카페 마르몰라다 앞)", lat: -45.0316, lon: 168.6618, kind: "stop", region: "qt", approx: true, q: "Marmolada Cafe, 43 Camp Street, Queenstown 9300" },
  onsen: { n: "Onsen Hot Pools", ko: "온센 핫 풀 (온천)", lat: -44.9811985, lon: 168.6862513, kind: "sight", region: "qt", q: "Onsen Hot Pools, Arthurs Point Road, Queenstown" },
  tkInter: { n: "InterCity stop Lake Tekapo", ko: "테카포 시외버스 정류장", lat: -44.0033878, lon: 170.4770225, kind: "stop", region: "tk" },
  darkSky: { n: "Dark Sky Project", ko: "마운트 쿡 투어 픽업: Dark Sky Project", lat: -44.0034018, lon: 170.4774533, kind: "stop", region: "tk", q: "Dark Sky Project, 1 Motuariki Lane, Lake Tekapo" },
  bounce: { n: "Bounce Luggage Storage – MetroMart Riverside", ko: "짐 보관소 (Bounce, 리버사이드)", lat: -43.5336084, lon: 172.6348312, kind: "stop", region: "ch", q: "Bounce Luggage Storage MetroMart Riverside Market, 33 Lichfield Street, Christchurch" },
  // 병원
  qtMed: { n: "Queenstown Medical Centre", ko: "퀸스타운 메디컬 센터", lat: -45.0300006, lon: 168.6582286, kind: "med", region: "qt", tel: "+6434410500", note: "9 Isle Street · 일반 진료(GP)·응급 처치" },
  chHosp: { n: "Christchurch Hospital", ko: "크라이스트처치 병원", lat: -43.5336217, lon: 172.6252848, kind: "med", region: "ch", note: "응급실(ED) 있음" },
};

// 맛집 (문서의 맛집 리스트) — menu, memo 는 문서 그대로
const FOOD = [
  { id: "ferg", n: "Fergburger", lat: -45.0317349, lon: 168.6594775, region: "qt", menu: "햄버거", memo: "퀸스타운에서 꼭 먹어 봐야 한다는 햄버거. 줄이 길면 전화·앱 주문 후 찾아가기" },
  { id: "flame", n: "Flame Bar & Grill", lat: -45.032452, lon: 168.658688, region: "qt", menu: "스테이크", memo: "예약 필수" },
  { id: "four", n: "Four Square Queenstown", lat: -45.0304803, lon: 168.6613969, region: "qt", menu: "마트", memo: "숙소에서 도보 8분. 고기·식료품 구매 가능", kind: "mart" },
  { id: "asian", n: "Asian Mart Queenstown", lat: -45.0305619, lon: 168.6604596, region: "qt", menu: "마트", memo: "김치 있음", kind: "mart" },
  { id: "public", n: "Public Italian Kitchen", lat: -45.033437, lon: 168.6574508, region: "qt", menu: "스테이크, 파스타", memo: "" },
  { id: "mapo", n: "MAPO88 Korean Dining Bar", lat: -45.0323193, lon: 168.6616105, region: "qt", menu: "한식", memo: "" },
  { id: "odd", n: "odd saint", lat: -45.0327115, lon: 168.6628859, region: "qt", menu: "브런치", memo: "비빔밥을 판다. 오후 2시 반에 영업 종료" },
  { id: "finz", n: "FINZ Seafood & Grill", lat: -45.0333861, lon: 168.6575696, region: "qt", menu: "해산물", memo: "" },
  { id: "patagonia", n: "Patagonia Chocolates (파타고니아 초콜릿)", lat: -45.0327125, lon: 168.6601654, region: "qt", menu: "아이스크림", memo: "" },
  { id: "greedy", n: "The Greedy Cow Cafe", lat: -44.0041406, lon: 170.4768992, region: "tk", menu: "브런치, 샌드위치", memo: "체크아웃하고 시외버스 타기 전 간단한 아점으로" },
  { id: "kohan", n: "Kohan Restaurant", lat: -44.0046973, lon: 170.4784205, region: "tk", menu: "연어 사시미, 우동", memo: "예약 권장" },
  { id: "jade", n: "Jade Palace Restaurant", lat: -44.0048141, lon: 170.4777679, region: "tk", menu: "중식", memo: "" },
  { id: "batter", n: "The Better Batter NZ", lat: -44.0017539, lon: 170.4729743, region: "tk", menu: "피시앤칩스", memo: "식당이 아니라 푸드 트럭. 갈매기 조심" },
  { id: "riverside", n: "Riverside Market (리버사이드 마켓)", lat: -43.5338417, lon: 172.6339121, region: "ch", menu: "푸드코트", memo: "푸드코트 형식. DAY8 저녁 식사 장소" },
];

// 경치·볼거리 (문서의 추천 + 지역 대표 명소). 좌표는 OpenStreetMap 기준
const SIGHTS = [
  { id: "wharf", n: "와카티푸 호숫가 · 스티머 워프", lat: -45.0332545, lon: 168.6577993, region: "qt", memo: "호숫가 산책로. 해 질 녘 호수와 리마커블스 산맥이 아름답다. 증기선 TSS 언슬로호가 여기서 떠난다." },
  { id: "gardens", n: "퀸스타운 가든", lat: -45.0363315, lon: 168.6617071, region: "qt", memo: "숙소에서 걸어서 10분 남짓. 반도 끝까지 평탄한 산책로(한 바퀴 약 40분)." },
  { id: "skyline", n: "스카이라인 곤돌라", lat: -45.0306077, lon: 168.6403936, region: "qt", memo: "곤돌라로 밥스 피크에 올라 시내와 호수를 내려다본다. 전망대 레스토랑이 있다." },
  { id: "mall", n: "퀸스타운 몰", lat: -45.0322208, lon: 168.6609905, region: "qt", memo: "기념품 쇼핑(문서: DAY3 자유 시간에 쇼핑 가능)." },
  { id: "arrowtown", n: "애로타운", lat: -44.9405627, lon: 168.8350761, region: "qt", memo: "금광 시대의 옛 거리. 퀸스타운에서 버스로 갈 수 있다. 자유 시간에 반나절 코스." },
  { id: "church", n: "선한 목자의 교회", lat: -44.0033467, lon: 170.4824679, region: "tk", memo: "테카포 호숫가의 작은 돌 교회. 낮에는 호수색, 밤에는 은하수 사진 명소." },
  { id: "bridge", n: "테카포 강 보행자 다리", lat: -44.0048965, lon: 170.4810665, region: "tk", memo: "마을에서 교회로 가는 다리. 청록빛 강물이 보인다." },
  { id: "mtjohn", n: "마운트 존 천문대", lat: -43.9854143, lon: 170.4644419, region: "tk", memo: "호수 전체가 보이는 전망 언덕. 차로 오르거나 걸어서 오를 수 있다(왕복 약 2~3시간)." },
  { id: "springs", n: "테카포 스프링스", lat: -43.9947298, lon: 170.461178, region: "tk", memo: "온천 수영장. 밤에는 별 보기 온천 프로그램이 있다." },
  { id: "remembrance", n: "추억의 다리", lat: -43.5331593, lon: 172.6332894, region: "ch", memo: "짐 보관소에서 도보 약 3분. 세계대전 참전 용사를 기리는 명소, 에이번강 산책로와 이어진다." },
  { id: "botanic", n: "크라이스트처치 식물원", lat: -43.5302611, lon: 172.6205644, region: "ch", memo: "보관소에서 도보 약 17분. 40분~1시간 산책하기 좋다." },
  { id: "arts", n: "크라이스트처치 아트센터", lat: -43.5315612, lon: 172.6291008, region: "ch", memo: "보관소에서 도보 약 11분. 갤러리, 공예품 상점, 카페가 모여 있어 1시간 정도 구경하기 좋다." },
  { id: "regent", n: "뉴 리젠트 스트리트", lat: -43.5293064, lon: 172.638704, region: "ch", memo: "보관소에서 도보 약 11분. 스페인 미션 양식 건물 사이로 빈티지 트램이 지나간다. 다른 명소와 방향이 반대." },
  { id: "cathedral", n: "판지 대성당", lat: -43.532296, lon: 172.6430594, region: "ch", memo: "2011년 지진 뒤 판지 튜브로 지은 임시 대성당." },
];

const REGION = {
  kr: { n: "한국", tz: 9 }, akl: { n: "오클랜드", tz: 13 },
  qt: { n: "퀸스타운", tz: 13, lat: -45.0312, lon: 168.6626, climate: "2월 평년: 낮 최고 약 22°C, 아침 최저 약 10°C. 일교차가 크고 호숫가 바람이 차다." },
  tk: { n: "테카포", tz: 13, lat: -44.0046, lon: 170.4772, climate: "2월 평년: 낮 최고 약 21°C, 아침 최저 약 8°C. 고지대라 밤에는 쌀쌀하고 자외선이 강하다." },
  ch: { n: "크라이스트처치", tz: 13, lat: -43.5321, lon: 172.6362, climate: "2월 평년: 낮 최고 약 22°C, 아침 최저 약 12°C. 동풍이 불면 서늘하다." },
};

// 일정. 교통(대기) 항목에는 wait 가 있다: 어디서(place) 몇 분 전에(lead) 가 있어야 하나.
// leave: 출발 지점 (걸어서 갈 시간 계산의 기본값, 위치 정보가 없을 때)
const DAYS = [
  { key: "pre", label: "출발 전", date: "2027-02-12", region: "kr", title: "출발 전 준비",
    pack: ["여행자 보험 가입", "여권 유효기간 확인 (입국일 기준 넉넉히)", "NZeTA 신청 (승인 사본 저장)", "로밍 신청", "현금 환전 · 트래블월렛 충전", "NZTD 입국신고서 제출 (출발 24시간 전부터)", "각종 서류 인쇄 (항공권, 호텔·투어·버스 확인서, NZeTA 사본, NZTD 확인)", "전주 → 인천공항 버스 예약", "환승 시 수하물 연결 여부 확인 (공항에서)", "퀸스타운 시내에서 온천까지 셔틀 되는지 확인", "퀸스타운 숙소에서 스테이크 조리 가능한지 확인", "투어 픽업 시간 메일 확인 (밀포드·스키퍼스·마운트 쿡)"],
    events: [] },
  { key: "d1", label: "DAY1", date: "2027-02-13", dow: "토", region: "kr", title: "인천 출발", stay: "기내 1박",
    pack: ["여권", "각종 서류 (항공권, 호텔·투어·버스 확인서, NZeTA 사본, NZTD 확인)", "국제운전면허증", "뉴질랜드 달러 현금, 해외 결제 되는 신용카드", "여벌옷, 방수 되는 잠바·경량 패딩", "트레킹화", "수영복 (온천)", "작은 우산 또는 우비", "멀티 어댑터 — 뉴질랜드는 'ㅅ자' I형 플러그 (한국 돼지코와 다름)", "각종 충전기", "세면도구, 상비약, 화장품"],
    tips: ["뉴질랜드는 검역이 매우 엄격하다. 음식(과일, 육류, 꿀 등)은 가져가지 않거나 입국신고서에 반드시 신고한다. 신고하지 않으면 현장 벌금이 크다.", "기내에서 시계를 뉴질랜드 시각(한국 +4시간)으로 맞춰 둔다."],
    events: [
      { id: "kbus", t: "2027-02-13T15:25+09:00", kind: "bus", title: "전주 → 인천공항 버스 (예약 필요)", info: "국제선은 출발 3시간 전(15:25)까지 공항 도착을 권장. 버스 시각은 예약 후 '시간 바꾸기'로 고친다.", editable: true },
      { id: "ke411", t: "2027-02-13T18:25+09:00", end: "2027-02-14T09:55+13:00", kind: "flight", title: "대한항공 KE411 인천 T2 → 오클랜드 T1", from: "icn", info: "약 11시간 30분 비행", ref: "예약 완료 (항공권 확인서 참고)",
        wait: { place: "icn", lead: 180, note: "인천공항 제2터미널 대한항공 카운터. 출발 3시간 전 도착 권장." } },
    ] },
  { key: "d2", label: "DAY2", date: "2027-02-14", dow: "일", region: "qt", title: "오클랜드 환승 → 퀸스타운", stay: "Ramada Queenstown Central",
    pack: ["여권, 국내선 탑승권 (NZ637)", "NZTD 제출 확인 화면", "얇은 겉옷 (퀸스타운은 오클랜드보다 서늘하다)"],
    tips: ["오클랜드에서 입국 심사와 검역을 받는다. 짐을 찾아 세관을 지난 뒤 국내선 환승 짐 카운터에 다시 맡긴다.", "국제선(T1) → 국내선 터미널은 바닥의 초록 선을 따라 걸어서 약 10~15분. 무료 셔틀버스도 있다.", "퀸스타운 공항 → 숙소: 시내버스 1번(Orbus)으로 약 13분, Blue Peaks 정류장에서 내린다."],
    events: [
      { id: "akl", t: "2027-02-14T09:55+13:00", kind: "walk", title: "오클랜드 도착 · 입국 심사 · 국내선 환승", place: "akl", info: "입국 심사 → 짐 찾기 → 세관·검역 → 환승 짐 맡기기 → 국내선 터미널(초록 선)" },
      { id: "nz637", t: "2027-02-14T12:25+13:00", end: "2027-02-14T14:20+13:00", kind: "flight", title: "에어뉴질랜드 NZ637 오클랜드 → 퀸스타운", ref: "예약 완료 (항공권 확인서 참고)", info: "약 1시간 55분",
        wait: { place: "akl", lead: 60, note: "오클랜드 국내선 터미널 에어뉴질랜드 탑승구. 출발 1시간 전까지 탑승구 근처로." } },
      { id: "orbus1", t: "2027-02-14T14:50+13:00", kind: "bus", title: "시내버스 1번 (Orbus) 공항 → Blue Peaks", info: "약 13분, Blue Peaks 정류장 하차. 15~20분 간격으로 다니니 짐 찾은 뒤 다음 차를 탄다(시각은 예상).", flex: true, noAlarm: true, to: "bluePeaks",
        wait: { place: "zqnBus", lead: 5, note: "공항 청사 앞 버스 정류장에서 '1 Queenstown' 방면을 탄다. 요금은 교통카드(Bee Card)나 현금 — 탈 때 기사에게 확인." },
        nav: { to: "ramada", mode: "transit" } },
      { id: "in2", t: "2027-02-14T15:20+13:00", kind: "stay", title: "숙소 체크인", place: "ramada" },
      { id: "free2", t: "2027-02-14T16:30+13:00", kind: "free", title: "자유롭게 시내 구경", info: "호숫가 산책로와 퀸스타운 몰이 걸어서 5~10분." },
      { id: "din2", t: "2027-02-14T18:30+13:00", kind: "meal", title: "저녁 식사", info: "추천: Fergburger(줄이 길다), FINZ, MAPO88(한식)" },
    ] },
  { key: "d3", label: "DAY3", date: "2027-02-15", dow: "월", region: "qt", title: "퀸스타운 자유 일정 · 온천", stay: "Ramada Queenstown Central",
    pack: ["수영복 (온천)", "작은 수건", "얇은 겉옷 (저녁 온천 후 쌀쌀)", "선크림, 모자"],
    tips: ["온센 무료 셔틀 승하차 장소: 캠프 스트리트 43번지 (43 Camp Street, 카페 마르몰라다 앞). 숙소에서 온센까지 셔틀을 예약해 두었다.", "퀸스타운 몰에서 기념품 쇼핑 가능.", "아침 일찍 모닝 플랫 화이트 마시기 (카페들은 보통 7시에 연다)."],
    events: [
      { id: "free3", t: "2027-02-15T09:30+13:00", kind: "free", title: "자유롭게 시내 구경", info: "곤돌라, 퀸스타운 가든, 애로타운(버스) 중 골라서." },
      { id: "lun3", t: "2027-02-15T12:30+13:00", kind: "meal", title: "점심 식사", info: "추천: odd saint(브런치·비빔밥, 14:30 종료), Public Italian Kitchen" },
      { id: "din3", t: "2027-02-15T17:00+13:00", kind: "meal", title: "이른 저녁 식사", info: "온천 예약이 19:00이라 일찍 먹는다." },
      { id: "onsen", t: "2027-02-15T19:00+13:00", kind: "bus", title: "♨️ 19:00 온센 핫 풀", to: "onsen", ref: "예약 완료 · 무료 셔틀 예약", info: "온센 무료 셔틀을 예약했다. 타고 내리는 곳은 캠프 스트리트 43번지(43 Camp Street), 카페 마르몰라다(Marmolada) 앞이다. 셔틀 시각은 확인 메일에 나온다.",
        wait: { place: "onsenShuttle", lead: 35, note: "43 Camp Street, 카페 마르몰라다 앞에서 무료 셔틀을 탄다. 셔틀 시각은 아직 몰라서 18:25 도착으로 어림했다. 확인 메일이 오면 그 시각에 맞춘다. 돌아올 때도 같은 곳에 내린다." }, editable: true,
        nav: { to: "onsenShuttle" } },
    ] },
  { key: "d4", label: "DAY4", date: "2027-02-16", dow: "화", region: "qt", title: "밀포드 사운드 투어", stay: "Ramada Queenstown Central",
    pack: ["편한 신발", "따뜻한 옷", "카메라", "자외선 차단제", "우비 및 방수옷", "방충제 (밀포드는 샌드플라이가 많다)", "점심은 포함 — 간식·물 조금", "멀미가 걱정되면 멀미약"],
    tips: ["피오르드를 크루즈하며 열대우림, 폭포, 야생동물을 본다. 비가 오면 폭포가 더 많아진다.", "픽업 시간은 메일로 공지 예정 — 받으면 '시간 바꾸기'로 고친다."],
    events: [
      { id: "milford", t: "2027-02-16T08:15+13:00", kind: "tour", title: "밀포드 사운드 투어 픽업", ref: "예약 완료 · 점심 포함", editable: true,
        info: "Queenstown Milford Sound Early Bird Coach & Cruise Day Trip (GetYourGuide)", link: "https://www.getyourguide.com/ko-kr/queenstown-l498/queenstown-milford-sound-early-bird-coach-cruise-day-trip-t188556/",
        wait: { place: "milfordPick", lead: 10, note: "Upper Stanley St (숙소에서 걸어서 약 5분). 투어 버스는 기다려 주지 않으니 10분 전에 도착." } },
      { id: "din4", t: "2027-02-16T20:00+13:00", kind: "meal", title: "저녁 식사", info: "투어가 늦게 끝나므로 가까운 곳에서. Four Square에서 장 봐서 숙소에서 먹어도 좋다." },
    ] },
  { key: "d5", label: "DAY5", date: "2027-02-17", dow: "수", region: "qt", title: "스키퍼스 캐니언 골드러시 투어", stay: "Ramada Queenstown Central",
    pack: ["편한 신발", "바람막이 (사륜구동 차량은 먼지·바람)", "선크림, 선글라스", "카메라"],
    tips: ["4륜구동 차량을 타고 1860년대 금광꾼들이 다녔던 길을 따라 스키퍼스 캐니언 풍경을 본다.", "금광 펍에서 맥주 또는 와인 한 잔."],
    events: [
      { id: "lun5", t: "2027-02-17T11:30+13:00", kind: "meal", title: "점심 식사", info: "투어가 13:00이니 일찍 먹는다." },
      { id: "skippers", t: "2027-02-17T13:00+13:00", kind: "tour", title: "스키퍼스 캐니언 골드러시 투어 픽업", ref: "예약 완료", editable: true,
        link: "https://www.getyourguide.com/ko-kr/queenstown-l498/queenstown-skippers-canyon-goldrush-highlights-tour-t1036299/",
        wait: { place: "skipPick", lead: 10, note: "43 Camp Street (숙소에서 걸어서 약 6분). 픽업 시간은 메일 공지 확인." } },
      { id: "din5", t: "2027-02-17T18:30+13:00", kind: "meal", title: "저녁 식사", info: "퀸스타운 마지막 밤 — Flame Bar & Grill 스테이크(예약 필수)" },
    ] },
  { key: "d6", label: "DAY6", date: "2027-02-18", dow: "목", region: "tk", title: "퀸스타운 → 테카포", stay: "Alpine Studio Coulson",
    pack: ["시외버스 예약 확인서 (예약번호)", "짐 정리 · 냉장고·금고·충전기 확인", "버스에서 먹을 물·간식", "얇은 겉옷 (고지대)", "밤 별 보기용 따뜻한 옷"],
    tips: ["테카포는 별이 잘 보이는 국제 밤하늘 보호구역이다. 아래 '오늘 밤하늘'에서 달과 은하수 시간을 확인하자.", "4~5시간 버스 이동 — 휴게소에서 화장실을 꼭 들른다."],
    events: [
      { id: "out6", t: "2027-02-18T07:40+13:00", kind: "stay", title: "호텔 체크아웃", place: "ramada" },
      { id: "ic1", t: "2027-02-18T08:05+13:00", end: "2027-02-18T12:05+13:00", kind: "bus", title: "InterCity 시외버스 퀸스타운 → 테카포", ref: "예약 완료 (버스 확인서 참고)",
        wait: { place: "qtInter", lead: 15, note: "숙소에서 걸어서 7분 거리 정류장. 짐을 싣는 시간이 있으니 15분 전 도착." } },
      { id: "arr6", t: "2027-02-18T12:05+13:00", kind: "walk", title: "테카포 도착", place: "tkInter" },
      { id: "lun6", t: "2027-02-18T12:30+13:00", kind: "meal", title: "점심 식사", info: "추천: Kohan(연어 사시미·우동, 예약 권장), Jade Palace(중식)" },
      { id: "walk6", t: "2027-02-18T14:00+13:00", kind: "free", title: "도보 관광", info: "선한 목자의 교회 → 보행자 다리 → 호숫가 산책" },
      { id: "in6", t: "2027-02-18T15:00+13:00", kind: "stay", title: "숙소 체크인", place: "alpine" },
      { id: "din6", t: "2027-02-18T18:30+13:00", kind: "meal", title: "저녁 식사", info: "추천: The Better Batter(피시앤칩스 트럭, 갈매기 조심)" },
    ] },
  { key: "d7", label: "DAY7", date: "2027-02-19", dow: "금", region: "tk", title: "마운트 쿡 투어 · 후커 밸리", stay: "Alpine Studio Coulson",
    pack: ["우비 및 방수옷", "따뜻한 옷 (빙하 바람)", "트레킹화", "초코바 같은 간식 (가는 길에 사 가기)", "물", "선크림, 선글라스 (고산 자외선)", "카메라"],
    tips: ["후커 밸리 트랙은 5km 정도이고 경사는 완만하다.", "출렁다리가 있다 (아빠 장난으로 흔들기 금지).", "하이라이트: 빙하 호수.", "등산할 때 특히 조심 — 테카포 주변은 병원이 멀다."],
    events: [
      { id: "mtcook", t: "2027-02-19T10:00+13:00", kind: "tour", title: "마운트 쿡 투어 픽업", ref: "예약 완료 · 점심 포함", editable: true,
        link: "https://www.getyourguide.com/ko-kr/christchurch-l945/mt-cook-day-tour-from-tekapo-small-group-carbon-neutral-t516513/",
        wait: { place: "darkSky", lead: 10, note: "Dark Sky Project, 1 Motuariki Lane (숙소에서 걸어서 약 15분). 픽업 시간은 메일 공지 확인." } },
      { id: "din7", t: "2027-02-19T18:30+13:00", kind: "meal", title: "저녁 식사", info: "테카포 마지막 밤. 맑으면 밤에 교회 쪽에서 은하수 보기." },
    ] },
  { key: "d8", label: "DAY8", date: "2027-02-20", dow: "토", region: "ch", title: "테카포 → 크라이스트처치", stay: "LyLo Christchurch Airport",
    pack: ["짐 보관 Bounce QR 코드 (예약 메일에 있음)", "시외버스 예약 확인", "버스 간식·물", "내일 새벽 비행 — 여권·탑승 서류 꺼내 두기"],
    tips: ["짐을 맡기고 추억의 다리, 아트센터, 식물원 중 두세 곳만 둘러보자.", "저녁은 리버사이드 마켓 푸드코트.", "숙소까지는 공항행 시내버스 약 40분, 택시 약 16분."],
    events: [
      { id: "out8", t: "2027-02-20T10:00+13:00", kind: "stay", title: "숙소 체크아웃", place: "alpine" },
      { id: "lun8", t: "2027-02-20T11:00+13:00", kind: "meal", title: "아점", info: "The Greedy Cow Cafe — 버스 타기 전 간단하게" },
      { id: "ic2", t: "2027-02-20T12:50+13:00", end: "2027-02-20T16:15+13:00", kind: "bus", title: "InterCity 시외버스 테카포 → 크라이스트처치", ref: "예약 완료",
        wait: { place: "tkInter", lead: 15, note: "숙소에서 걸어서 17분 거리 정류장 (Greedy Cow 근처). 15분 전 도착." } },
      { id: "bag8", t: "2027-02-20T16:45+13:00", kind: "walk", title: "짐 보관 (Bounce)", place: "bounce", info: "QR 코드를 보여 주면 된다." },
      { id: "walk8", t: "2027-02-20T17:00+13:00", kind: "free", title: "근처 도보 구경", info: "추억의 다리(3분), 아트센터(11분), 식물원(17분), 뉴 리젠트 스트리트(11분, 반대 방향)" },
      { id: "din8", t: "2027-02-20T18:30+13:00", kind: "meal", title: "저녁 식사 — 리버사이드 마켓", place: "bounce" },
      { id: "toLylo", t: "2027-02-20T20:00+13:00", kind: "bus", title: "짐 찾고 공항 숙소로 (버스 약 40분 / 택시 약 16분)", to: "lylo", flex: true, editable: true,
        wait: { place: "bounce", lead: 0, note: "짐 보관소에서 짐을 찾은 뒤 공항행 버스나 택시로. 버스 번호·정류장은 '구글 지도 대중교통'으로 실시간 확인." },
        nav: { to: "lylo", mode: "transit" } },
    ] },
  { key: "d9", label: "DAY9", date: "2027-02-21", dow: "일", region: "ch", title: "귀국", stay: "기내",
    pack: ["여권", "탑승권 (QF132, KE408)", "체크인 때 수하물이 인천까지 연결되는지 확인", "기념품 — 마누카 꿀은 한국 입국 검역 조건 확인", "남은 뉴질랜드 달러 정리"],
    tips: ["브리즈번에서 1시간 30분 환승 — 환승 보안 검색이 있으니 서두른다.", "마누카 꿀은 UMF·MGO 숫자가 클수록 활성 성분이 많다(가격도 비싸다)."],
    events: [
      { id: "qf132", t: "2027-02-21T06:20+13:00", end: "2027-02-21T07:10+10:00", kind: "flight", title: "콴타스 QF132 크라이스트처치 → 브리즈번", info: "약 3시간 50분",
        wait: { place: "chc", lead: 120, note: "국제선 체크인 카운터. 숙소(LyLo)에서 걸어서 10~15분. 04:20까지 도착." } },
      { id: "ke408", t: "2027-02-21T08:40+10:00", end: "2027-02-21T18:05+09:00", kind: "flight", title: "대한항공 KE408 브리즈번 → 인천 T2", info: "약 10시간 25분" },
    ] },
];

const FLIGHTS = [
  ["출국 1", "KE411 대한항공", "02.13(토) 18:25 인천 T2 → 09:55 오클랜드 T1", ""],
  ["출국 2", "NZ637 에어뉴질랜드", "02.14(일) 12:25 오클랜드 국내선(D) → 14:20 퀸스타운", ""],
  ["귀국 1", "QF132 콴타스", "02.21(일) 06:20 크라이스트처치 → 07:10 브리즈번 (국제선)", ""],
  ["귀국 2", "KE408 대한항공", "02.21(일) 08:40 브리즈번 → 18:05 인천 T2", ""],
];
const STAYS = [
  ["퀸스타운", "Ramada by Wyndham Queenstown Central", "2/14 → 2/18 · 4박", "ramada", "https://app.notion.com/p/Ramada-by-Wyndham-Queenstown-Central-6008758df63083e4826e0136a6559e61"],
  ["테카포", "Alpine Studio Coulson", "2/18 → 2/20 · 2박", "alpine", "https://app.notion.com/p/Alpine-Studio-Coulson-3028758df63083bdb8d90112e1713fbb"],
  ["크라이스트처치", "LyLo Christchurch Airport", "2/20 → 2/21 · 1박", "lylo", "https://app.notion.com/p/LyLo-Christchurch-Airport-41c8758df6308099a875ebe06db18e58"],
];
const BUDGET = [
  ["항공권", 4696800], ["숙소 – 퀸스타운", 1925950], ["숙소 – 테카포", 1203190], ["숙소 – 크라이스트처치", 150794],
  ["시외버스", 253550], ["온천", 133100], ["투어 – 밀포드 사운드", 437624], ["투어 – 테카포(마운트 쿡)", 403340], ["투어 – 스키퍼스 캐니언", 247352], ["물품 보관", 23560],
  ["여행자 보험", null], ["로밍", null], ["현금 환전", null], ["트래블월렛 환전", null],
];
const SOUVENIR = [
  ["키위새 인형", "작은 키링 정도 크기면 충분"],
  ["Whittaker's 초콜릿", "주변에 선물할 만큼만"],
  ["마누카 꿀", "UMF 등급·MGO 수치 = 활성 성분의 양(클수록 진하고 비쌈). 한국 입국 시 검역 조건 확인"],
  ["쿠키타임 쿠키", "선물할 정도로만"],
  ["메리노 소재 의류", "뉴질랜드 대표 프리미엄 니트 소재 — 니트, 가디건, 스카프, 숄"],
];
const TIPS = [
  "여름이어도 고산·해안은 쌀쌀하다. 바람막이와 여벌옷을 겹쳐 입자.",
  "팁 문화는 따로 없다.",
  "한국에 잘 없는 과일 먹어 보기: 화이트체리, 피조아, 키위베리, 그린플럼, 피카푸 배.",
  "아침 일찍 모닝 플랫 화이트 (카페는 보통 7시 개점).",
  "은하수 지수(달, 구름) 확인하고 은하수 보러 가기 — 테카포 밤.",
  "소고기·양고기가 한국보다 훨씬 싸다. 스카치 필렛 = 한국 꽃등심.",
  "스테이크 소스: 그레이비(레스토랑 맛), 말돈 소금(프리미엄 소금), 홀그레인 머스터드.",
  "운전할 때 과속 주의 (경찰이 정말 쫓아온다). 차는 왼쪽으로 다닌다 — 길 건널 때 오른쪽부터 본다.",
  "맛집 리스트는 참고만 하고, 사람이 너무 많으면 구글 지도를 보며 유동적으로.",
];
const MED_STEPS = [
  ["가벼운 증상", "약국 (Pharmacy)", "가벼운 감기, 경미한 피부 문제"],
  ["진찰이 필요한 일반 질환", "GP 또는 Medical Centre", "발열이 계속됨, 복통, 감염 의심"],
  ["당일 치료가 필요한 문제", "Urgent Care", "깊은 상처, 심한 염좌, 골절 의심, 심한 구토"],
  ["응급 상황", "111 또는 병원 응급실 (ED)", "흉통, 호흡 곤란, 뇌졸중 의심, 심각한 외상"],
];

// 택시·길 묻기용 숙소 주소 (영문)
const ADDR = [
  ["퀸스타운 숙소", "Ramada by Wyndham Queenstown Central", "24 Frankton Road, Queenstown 9300"],
  ["테카포 숙소", "Alpine Studio Coulson", "3 Coulson Lane, Lake Tekapo 7999"],
  ["크라이스트처치 숙소", "LyLo Christchurch Airport", "Peter Leeming Road, Christchurch Airport, Christchurch 8053"],
];
// 상황별 영어 한마디 (화면을 크게 띄워 보여 줘도 된다)
const PHRASES = [
  ["🚌 버스", [["이 버스 시내(퀸스타운) 가나요?", "Does this bus go to Queenstown town centre?"], ["Blue Peaks 정류장에서 내려 주세요.", "Could you let us know when we get to the Blue Peaks stop, please?"], ["표는 어디서 사나요? 현금 되나요?", "Where can we buy a ticket? Can we pay in cash?"], ["예약했어요. 예약번호는 이거예요.", "We have a booking. Here is our booking number."]]],
  ["🍽️ 식당", [["2명, 저녁 7시에 예약하고 싶어요.", "Could we book a table for two at 7 pm, please?"], ["추천 메뉴가 뭐예요?", "What do you recommend?"], ["스테이크는 미디엄으로 주세요.", "Medium for the steak, please."], ["계산서 주세요. 따로 계산할게요.", "Could we have the bill, please? We'd like to pay separately."], ["포장해 주세요.", "Could we get this to take away?"]]],
  ["💊 약국·병원", [["두통약(감기약) 있나요?", "Do you have something for a headache (a cold)?"], ["멀미약 주세요.", "Do you have anything for motion sickness?"], ["샌드플라이에 물렸어요. 가려움 약 있나요?", "I've been bitten by sandflies. Do you have something for the itching?"], ["알레르기가 있어요.", "I have an allergy to ____."]]],
  ["🧭 길·도움", [["이 주소로 가 주세요.", "Please take us to this address."], ["화장실이 어디예요?", "Where is the toilet, please?"], ["투어 픽업 장소가 여기 맞나요?", "Is this the pick-up point for the tour?"], ["사진 좀 찍어 주실 수 있나요?", "Could you take a photo of us, please?"], ["천천히 말씀해 주세요.", "Could you speak slowly, please?"]]],
];

// 예약 정보 칸. 값은 저장소에 넣지 않는다 — 각 휴대폰에만 저장하고, 가족에게는 '보내기' 링크로 전한다.
// ev: 그 예약번호를 보여 줄 일정 id
// 노션 문서(비공개 — 노션에 로그인한 가족만 열 수 있다)
// 노션 문서 주소 (여행 일정 PDF 의 링크 그대로). 로그인한 가족만 열린다.
const N = (id) => "https://app.notion.com/p/" + id;
const DOC_AIR = N("41c8758df63080c9b30eca41b9d44c1d");   // 항공권 정보 이미지 — 항공편에만 쓴다
const PAY = "🎫 예약·결제 문서", SCH = "🗓️ 일정 문서";
// docs: [버튼 이름, 주소] — PAY 는 경비 표의 그 항목, SCH 는 일정 표의 그 항목
const BOOK = [
  { k: "air1", label: "항공 예약번호 (출국: 대한항공·에어뉴질랜드)", ev: ["ke411", "nz637"],
    docs: [["✈️ 항공권 이미지", DOC_AIR], [PAY, N("3d88758df6308247ad4881dc0970b26f")], [SCH, N("1578758df63083209ded0168bfbfda41")]] },
  { k: "air2", label: "항공 예약번호 (귀국: 콴타스·대한항공)", ev: ["qf132", "ke408"],
    docs: [["✈️ 항공권 이미지", DOC_AIR], [PAY, N("3d88758df6308247ad4881dc0970b26f")], ["🗓️ 일정: 크라이스트처치 → 브리즈번", N("41d8758df63080b0a3fef12325a1e01e")], ["🗓️ 일정: 브리즈번 → 인천", N("41d8758df6308068870afaf8ee6f48c6")]] },
  { k: "ic1", label: "시외버스 퀸스타운 → 테카포", ev: ["ic1"],
    docs: [[PAY, N("5318758df6308230802a811bc9858091")], [SCH, N("08-05-41d8758df630805999ccd81fb212b862")]] },
  { k: "ic2", label: "시외버스 테카포 → 크라이스트처치", ev: ["ic2"],
    docs: [[PAY, N("5318758df6308230802a811bc9858091")], [SCH, N("12-50-41d8758df63080c2ac6dfc425cfa8594")]] },
  { k: "milford", label: "밀포드 사운드 투어", ev: ["milford"],
    docs: [[PAY, N("1db8758df6308202a76b819fd4a64df8")], [SCH, N("08-15-41d8758df63080a7b5b6db456cca1dcc")], ["📍 픽업 장소 문서", N("41d8758df630804ab939cef2c2ab891a")]] },
  { k: "skippers", label: "스키퍼스 캐니언 투어", ev: ["skippers"],
    docs: [[PAY, N("41d8758df63080448bb0d95caf118213")], [SCH, N("13-00-41d8758df63080ddbd63ca780dace229")], ["📍 픽업 장소 문서", N("41d8758df63080ca9a0ff3676d32f261")]] },
  { k: "mtcook", label: "마운트 쿡 투어", ev: ["mtcook"],
    docs: [[PAY, N("41d8758df6308044b863d4208362a720")], [SCH, N("10-00-41d8758df630805f9f75cbbb764b7fe7")], ["📍 픽업 장소 문서", N("41d8758df6308013a68bcea94cc6b78f")]] },
  { k: "onsen", label: "온센 핫 풀", ev: ["onsen"],
    docs: [[PAY, N("41d8758df630808cb434db3e97742469")], [SCH, N("19-00-ace8758df6308253895f01e441ac442f")]] },
  { k: "bounce", label: "짐 보관 (Bounce)", ev: ["bag8", "toLylo"],
    docs: [[PAY, N("0398758df63082a68009019845e9dcf6")], [SCH, N("41d8758df63080809f7dc8f3e68538b9")]] },
  { k: "ramada", label: "숙소: 라마다 퀸스타운", ev: ["in2", "out6"],
    docs: [["🏨 숙소 문서", STAYS[0][4]], [PAY, N("e338758df6308336bd8581acecd558aa")], ["🗓️ 일정: 체크인", N("0cf8758df63082fd9c8c01ff47080b8a")]] },
  { k: "alpine", label: "숙소: 알파인 스튜디오 (테카포)", ev: ["in6", "out8"],
    docs: [["🏨 숙소 문서", STAYS[1][4]], [PAY, N("41d8758df6308077978bcb5d0c06152d")], ["🗓️ 일정: 체크인", N("41d8758df63080f9a906ee209b27e5d2")]] },
  { k: "lylo", label: "숙소: 라일로 크라이스트처치", ev: [],
    docs: [["🏨 숙소 문서", STAYS[2][4]], [PAY, N("41d8758df63080798b1ef4885d043bda")], ["🗓️ 일정: 체크인", N("41d8758df63080b4bcc6f1585db6cb5f")]] },
  { k: "insure", label: "여행자 보험 증권번호·연락처", ev: [],
    docs: [[PAY, N("b6c8758df630825ea7ab81ff6b23e039")]] },
];

export { PLACES, FOOD, SIGHTS, REGION, DAYS, FLIGHTS, STAYS, BUDGET, SOUVENIR, TIPS, MED_STEPS, ADDR, PHRASES, BOOK };
