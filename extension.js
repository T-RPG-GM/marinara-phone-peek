// Phone Peek — 캐릭터 휴대폰 훔쳐보기. 화면에 나오는 글은 모두 textContent로만 넣는다(innerHTML은 아래 상수 그림에만 쓴다).
const ACTIVE_CHAT_KEY = "marinara-active-chat-id";
const ADMIN_SECRET_KEY = "marinara_admin_secret";
const LOOK_KEY = "phone-peek-look"; // 화이트 모드인지. 기기마다 따로 기억한다.
const NON_CHAT_PROVIDERS = new Set(["image_generation", "video_generation", "audio_generation", "audio", "decision"]);
const ASK_TIMEOUT = 330_000;
const PROMPT_LIMIT = 30_500; // AI에게 한 번에 보내는 글의 최대 길이
const MAX_OUTPUT = 32_000;
const SHAPES = { tall: [832, 1216], wide: [1216, 832], square: [1024, 1024] }; // 그림의 모양
const THUMB = 320; // 서버가 만들어 주는 작은 그림의 폭
const KEEP_PER_PERSON = 4;
const KEEP_BYTES = 700_000;
const SCOUT_ROOMS = 40; // 이름을 찾을 때 엑스트라까지 들여다보는 최근 롤플방 수
const MOB_ROOMS = 12; // 캐릭터를 눌렀을 때 엑스트라를 찾아보는 그 사람의 최근 롤플방 수
const MOB_FIRST = 8;
const CROWD_FIRST = 7; // 다른 방 사람을 처음에 보여 주는 수

// ---------- 기종 ----------
const DEVICES = [
  ["slab", "아이폰", "보이는 것과 유행에 마음을 쓰는 사람, 학생, 예술 쪽 일"],
  ["galaxy", "갤럭시", "일이 먼저인 사람, 통화 녹음과 삼성페이가 필요한 사람"],
  ["flip", "갤럭시 플립", "멋을 아는 사람, 연예인, 사교적인 사람"],
  ["grid", "실속형 갤럭시", "실용적이고 폰에 돈을 안 쓰는 사람"],
  ["gaming", "게이밍폰", "게이머, 해커, 밤샘형"],
  ["home", "홈버튼 아이폰", "물건을 오래 쓰는 사람, 학생, 무심한 사람"],
  ["budget", "보급형 폰", "형편이 빠듯하거나 급히 산 폰, 대포폰, 어르신"],
  ["qwerty", "쿼티 폰", "일 중독, 비밀이 많은 사업가, 2010년대"],
  ["folder", "폴더폰", "2000년대, 연락을 끊고 사는 사람, 군인, 어르신"],
  ["letters", "편지함", "휴대폰이 없는 시대나 세계(로맨스 판타지, 사극, 무협)"],
];
const DEVICE_KEYS = DEVICES.map(([k]) => k);
const MAKER = { slab: "iphone", home: "iphone", galaxy: "galaxy", flip: "galaxy", grid: "galaxy" };
const deviceLabel = (k) => DEVICES.find(([key]) => key === k)?.[1] ?? "휴대폰";
const CASES = ["none", "clear", "silicone", "leather", "bumper", "glitter"];
const KINDS = ["own", "got", "sent", "together", "of", "secret", "show", "by"]; // 사진이 휴대폰에 들어온 길
const PHOTO_MAX = 22;
const ALBUM_MIN = 10; // 콘보방 사진을 빼고 이만큼도 없으면 앨범을 더 채운다.

// 휴대폰 설정. 인물의 설정과 성격에 따라 AI가 고르고, 화면이 실제로 그렇게 움직인다.
const SETUP = {
  lock: { pin: "비밀번호", pattern: "패턴", face: "얼굴 인식", none: "없음" },
  sound: { ring: "벨소리", vibrate: "진동", silent: "무음" },
  text: { small: "작게", normal: "보통", large: "크게", huge: "아주 크게" },
  clockFont: { plain: "기본", round: "둥근 글씨", serif: "명조", digital: "전자시계" },
  home: { tidy: "기본", minimal: "최소한만", folder: "폴더로 정리", easy: "큰 아이콘" },
};
const TEXT_ZOOM = { small: 0.93, normal: 1, large: 1.14, huge: 1.3 };

const LABELS = {
  messages: "메신저", calls: "통화", search: "인터넷", videos: "유튜브", sns: "인스타그램", voice: "음성 메모", notes: "메모", photos: "사진", calendar: "일정",
  music: "음악", pay: "결제 내역", alarms: "알람", places: "다녀온 곳", settings: "설정",
};
const LETTER_LABELS = {
  messages: "편지 묶음", calls: "찾아온 사람", search: "서재에서 찾아본 것", notes: "일기장", photos: "작은 그림", calendar: "약속",
  music: "악보", pay: "장부", alarms: "종 치는 때", places: "지도", settings: "서랍 밑바닥",
};
const IPHONE_LABELS = { calls: "전화", search: "사파리", calendar: "캘린더", pay: "지갑" };
const GALAXY_LABELS = { calls: "전화", voice: "음성 녹음", notes: "노트", photos: "갤러리", calendar: "캘린더", pay: "월렛" };
const FOLDER_LABELS = { messages: "문자", calls: "통화 기록", videos: "동영상", voice: "녹음", notes: "메모장", photos: "사진첩", music: "MP3" };
const LETTER_GLYPHS = { messages: "envelope", calls: "visitor", search: "book", notes: "quill", pay: "coins", settings: "drawer" };
const GLYPHS = {
  messages: '<path d="M12 3.4C6.7 3.4 2.6 6.8 2.6 11c0 2.6 1.6 4.8 3.9 6.2l-.8 3.5 4-2.2c.8.1 1.5.2 2.3.2 5.300 0 9.400-3.400 9.400-7.700S17.300 3.400 12 3.400z"/>',
  calls: '<path d="M6.600 3.200 9.200 3a1.100 1.100 0 0 1 1.100.8l1 3.200a1.100 1.100 0 0 1-.3 1.100L9.200 9.700a12.500 12.500 0 0 0 5.100 5.100l1.600-1.800a1.100 1.100 0 0 1 1.100-.3l3.200 1a1.100 1.100 0 0 1 .8 1.100l-.2 2.600a3.400 3.400 0 0 1-3.600 3.200C9.700 20.100 3.900 14.300 3.400 6.800a3.400 3.400 0 0 1 3.200-3.600z"/>',
  search: '<path fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" d="M16 16l5 5M10.500 4a6.500 6.500 0 1 1 0 13 6.500 6.500 0 0 1 0-13z"/>',
  notes: '<path d="M5.500 3h9L20 8.500V19a2 2 0 0 1-2 2H5.500a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm2 8v1.600h8.500V11zm0 4v1.600h6V15z"/>',
  photos: '<path d="M4.500 4h15A1.500 1.500 0 0 1 21 5.500v13a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 18.500v-13A1.500 1.500 0 0 1 4.500 4zm4 3.200a1.900 1.900 0 1 0 0 3.800 1.900 1.900 0 0 0 0-3.800zM5 17.500h14l-4.800-6.300-3.600 4.600-2-2.300z"/>',
  calendar: '<path d="M7 2.500h2V5h6V2.500h2V5h2.500A1.500 1.500 0 0 1 21 6.500v13a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 19.500v-13A1.500 1.500 0 0 1 4.500 5H7zM5 10v9h14v-9z"/>',
  music: '<path d="M9 4.500 20 2.500v13.200a3.300 2.700 0 1 1-2-2.500V7.300L11 8.600v9.600a3.300 2.700 0 1 1-2-2.500z"/>',
  pay: '<path d="M4 5h16a1.500 1.500 0 0 1 1.500 1.500V8h-19V6.500A1.500 1.500 0 0 1 4 5zM2.500 10.500h19v7A1.500 1.500 0 0 1 20 19H4a1.500 1.500 0 0 1-1.500-1.500zM5 14.500V16h5v-1.500z"/>',
  alarms: '<path d="M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zm-1.100 4v5.600l4.200 2.600 1.100-1.800-3.100-1.900V7z"/>',
  places: '<path d="M12 2.500a7 7 0 0 1 7 7c0 5-7 12-7 12s-7-7-7-12a7 7 0 0 1 7-7zm0 4.300a2.700 2.700 0 1 0 0 5.400 2.700 2.700 0 0 0 0-5.400z"/>',
  settings: '<path d="M10.300 2.500h3.400l.5 2.600 1.800 1 2.500-.9 1.700 2.900-2 1.800v2.200l2 1.800-1.700 2.900-2.500-.9-1.800 1-.5 2.600h-3.400l-.5-2.600-1.800-1-2.500.9-1.700-2.900 2-1.800v-2.200l-2-1.800 1.700-2.900 2.500.9 1.800-1zM12 8.700a3.300 3.300 0 1 0 0 6.600 3.300 3.300 0 0 0 0-6.600z"/>',
  videos: '<path fill-rule="evenodd" d="M6 4.500h12A3.500 3.500 0 0 1 21.500 8v8a3.500 3.500 0 0 1-3.500 3.500H6A3.500 3.500 0 0 1 2.500 16V8A3.500 3.500 0 0 1 6 4.500zm4 4v7l6-3.500z"/>',
  cart: '<path d="M2.500 4H6l.7 2.800h14.800l-2.300 8.700H7.800L4.500 6H2.500zM9.300 17.300a1.800 1.800 0 1 1 0 3.600 1.800 1.800 0 0 1 0-3.600zm8 0a1.800 1.800 0 1 1 0 3.600 1.800 1.800 0 0 1 0-3.600z"/>',
  food: '<path d="M4.500 3H6v6h.800V3h1.400v6H9V3h1.500v6.500A3 3 0 0 1 8.600 12v9H6.400v-9a3 3 0 0 1-1.900-2.500zM18 3v18h-2.200v-7h-2.300V8c0-2.800 1.800-4.800 4.500-5z"/>',
  car: '<path fill-rule="evenodd" d="M6 5.500h12l2 5.800a2 2 0 0 1 1.500 2V18H19v2.200h-2.500V18h-9v2.200H5V18H2.500v-4.700a2 2 0 0 1 1.500-2zm1.500 2.200-1.200 3.600h11.400l-1.200-3.600zm-1 5.600a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600zm11 0a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600z"/>',
  chart: '<path d="M4 13h4v7.500H4zM10 8h4v12.500h-4zM16 3.500h4v17h-4z"/>',
  run: '<path fill="none" stroke="currentColor" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round" d="M13 8.800 9.800 12.500l3.700 2.700-1 5.300M9.500 13 7.300 16.500H4M13 8.800 9.300 7.700 6.800 10.300M13 8.800l2.300 3h3.500"/><circle cx="15.500" cy="4.600" r="2.200"/>',
  mic: '<path d="M12 2.500A3.500 3.500 0 0 1 15.500 6v5.500a3.500 3.500 0 0 1-7 0V6A3.500 3.500 0 0 1 12 2.500zM5 11h2a5 5 0 0 0 10 0h2a7 7 0 0 1-6 6.900v3.100h-2v-3.100A7 7 0 0 1 5 11z"/>',
  tool: '<path d="M20.800 6.500a5 5 0 0 1-6.800 6l-7 7a2 2 0 0 1-2.900-2.900l7-7a5 5 0 0 1 6-6.800l-3.100 3.100.6 3 3 .6z"/>',
  house: '<path d="M12 3 2.500 11H5v9.500h5.300v-6h3.400v6H19V11h2.500z"/>',
  cup: '<path fill-rule="evenodd" d="M4 8h13v2h1.500a3 3 0 0 1 0 6h-1.900A5 5 0 0 1 12 19.500H9a5 5 0 0 1-5-5zm13 4v2h1.500a1 1 0 0 0 0-2zM7 2.500h1.600V6H7zm4.500 0h1.600V6h-1.600z"/>',
  star: '<path d="m12 2.800 2.800 6 6.500.8-4.800 4.500 1.300 6.500L12 17.400l-5.800 3.200 1.300-6.500L2.700 9.600l6.500-.8z"/>',
  sword: '<path d="M20.500 3.500 20 8l-9 9-1.500-1.500-2 2 1 1-1.500 1.500-1.700-1.700-2 2-1.300-1.300 2-2-1.500-1.500L4 14l1 1 2-2L5.500 11.500l9-9z" transform="translate(1.500 1)"/>',
  book: '<path d="M3 4.500c3-1 6-.8 8.200.9v14c-2.200-1.500-5.200-1.800-8.200-.9zm18 0c-3-1-6-.8-8.200.9v14c2.200-1.500 5.200-1.800 8.200-.9z"/>',
  heart: '<path d="M12 20.500S3 15 3 8.800A4.800 4.800 0 0 1 12 6.500a4.800 4.800 0 0 1 9 2.300C21 15 12 20.500 12 20.500z"/>',
  medal: '<path d="M7 2.500h4l1 3 1-3h4l-3 6.200a6.500 6.500 0 1 1-4 0zM12 11l-1.200 2.500-2.600.3 2 1.900-.6 2.600 2.400-1.300 2.400 1.300-.6-2.600 2-1.900-2.600-.3z"/>',
  game: '<path d="M7.500 7h9A5.500 5.500 0 0 1 22 12.500c0 3-1.200 5-3 5-1.600 0-2.200-2-3.500-2h-7c-1.300 0-1.900 2-3.500 2-1.800 0-3-2-3-5A5.500 5.500 0 0 1 7.500 7zM7 9.500v1.700H5.300v1.600H7v1.700h1.600v-1.700h1.700v-1.600H8.600V9.500zm9 .2a1.200 1.200 0 1 0 0 2.400 1.200 1.200 0 0 0 0-2.400zm2 2.600a1.200 1.200 0 1 0 0 2.400 1.200 1.200 0 0 0 0-2.400z"/>',
  flask: '<path d="M9 2.500h6v2h-1v5l5.500 9.300a1.800 1.800 0 0 1-1.600 2.700H6.100a1.800 1.800 0 0 1-1.600-2.700L10 9.500v-5H9z"/>',
  briefcase: '<path d="M9 4h6a1.500 1.500 0 0 1 1.500 1.500V7H20a1.500 1.500 0 0 1 1.500 1.500V12h-19V8.500A1.500 1.500 0 0 1 4 7h3.500V5.500A1.500 1.500 0 0 1 9 4zm.5 2v1h5V6zM2.500 13.500h7.300V15h4.400v-1.500h7.300V19a1.500 1.500 0 0 1-1.500 1.500H4A1.500 1.500 0 0 1 2.500 19z"/>',
  shield: '<path d="m12 2.500 8 3v5.700c0 5-3.300 8.600-8 10.300-4.700-1.700-8-5.300-8-10.300V5.500z"/>',
  paw: '<path d="M12 11.500c3 0 6 3.200 6 6 0 2-1.500 3-3 3-1.200 0-2-.6-3-.6s-1.800.6-3 .6c-1.500 0-3-1-3-3 0-2.800 3-6 6-6zM8.500 4a2 2.600 0 1 1 0 5.200 2 2.600 0 0 1 0-5.200zm7 0a2 2.600 0 1 1 0 5.200 2 2.600 0 0 1 0-5.200zM4.300 9a1.800 2.300 0 1 1 0 4.600 1.800 2.300 0 0 1 0-4.600zm15.400 0a1.800 2.300 0 1 1 0 4.600 1.800 2.300 0 0 1 0-4.600z"/>',
  leaf: '<path d="M20.500 3.500c.8 9-3 15-10 15-1.600 0-3-.4-4-1.200L4.200 20.500 2.800 19l3-3.400C3 9 9 3.500 20.500 3.500z"/>',
  lock: '<path d="M12 2.500a4.500 4.500 0 0 1 4.500 4.500v3H18a1.500 1.500 0 0 1 1.500 1.500v8A1.500 1.500 0 0 1 18 21H6a1.500 1.500 0 0 1-1.500-1.500v-8A1.500 1.500 0 0 1 6 10h1.500V7A4.500 4.500 0 0 1 12 2.500zm0 2A2.500 2.500 0 0 0 9.500 7v3h5V7A2.500 2.500 0 0 0 12 4.500z"/>',
  camera: '<path d="M8.500 4h7l1.500 2.500h3A1.500 1.500 0 0 1 21.500 8v10.500A1.500 1.500 0 0 1 20 20H4a1.500 1.500 0 0 1-1.500-1.500V8A1.500 1.500 0 0 1 4 6.500h3zM12 8.700a4.300 4.300 0 1 0 0 8.600 4.300 4.300 0 0 0 0-8.600z"/>',
  envelope: '<path d="M3 5h18a1 1 0 0 1 .9.600L12 12.800 2.100 5.600A1 1 0 0 1 3 5zM2 8l10 7.200L22 8v10a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z"/>',
  visitor: '<path d="M12 3a4.500 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9zM3.500 21c0-4.700 3.600-7.500 8.500-7.500s8.500 2.800 8.500 7.500z"/>',
  quill: '<path d="M21 2.500c-8 .3-14.500 5-15.500 13.200L3 21l1.500.7 2.200-4.400c6.500.2 11-3.300 12.300-8.300l-3 .3 3.800-2.800c.7-1.300 1.100-2.700 1.200-4z"/>',
  coins: '<path d="M9 4c3.900 0 7 1.300 7 3s-3.100 3-7 3-7-1.300-7-3 3.100-3 7-3zm-7 5.500C3.400 11 6 11.800 9 11.800s5.600-.8 7-2.300V12c0 1.700-3.100 3-7 3s-7-1.300-7-3zm0 5C3.400 16 6 16.800 9 16.800c.7 0 1.300 0 2-.1V20c-.6.1-1.300.1-2 .1-3.900 0-7-1.300-7-3zM18 12c2.300.3 4 1.300 4 2.600s-2.200 2.600-5 2.600-5-1.200-5-2.600 0-.6.300-.9C15 13.700 17 13 18 12zm-6 5.500c1.200.9 3 1.400 5 1.400s3.800-.5 5-1.400v1.700c0 1.400-2.200 2.600-5 2.600s-5-1.200-5-2.600z"/>',
  drawer: '<path d="M3 4h18v7H3zm6 2.700v1.600h6V6.700zM3 13h18v7H3zm6 2.700v1.600h6v-1.600z"/>',
  mute: '<path d="M12 3a6 6 0 0 1 6 6v4.500l2 3V18H8.500L18 8.500 16.500 7 5 18.500 3.500 20 2 18.500 20.500 1.500 22 3zM6 9.500V13.500L4 16.500V17l7-7.500A6 6 0 0 1 6 9.500zM9.500 19.500h5a2.500 2.500 0 0 1-5 0z"/>',
  vibrate: '<path d="M8 3h8a1.500 1.500 0 0 1 1.500 1.500v15A1.500 1.500 0 0 1 16 21H8a1.500 1.500 0 0 1-1.500-1.500v-15A1.500 1.500 0 0 1 8 3zM3 8h1.700v8H3zm16.300 0H21v8h-1.700z"/>',
  moon: '<path d="M14.500 2.500a9.600 9.600 0 1 0 7 13.500A8.500 8.500 0 0 1 14.500 2.500z"/>',
  plane: '<path d="M12 2c1 0 1.600 1.200 1.600 2.600v5l8 5v2l-8-2.500v4.500l2.400 1.800V22L12 21l-4 1v-1.600l2.400-1.800v-4.500l-8 2.500v-2l8-5v-5C10.400 3.200 11 2 12 2z"/>',
  back: '<path fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" d="M14.500 5 8 12l6.500 7"/>',
  finger: '<path fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" d="M5 10a7 7 0 0 1 14 0v3M8 20c1-2.500 1-5 1-9.500a3 3 0 0 1 6 0c0 4 0 6-1 9.500M12 10.500c0 5 0 7-1.200 10M5.300 16c.6-1.500.7-3 .7-5M18.500 16.500c-.2 1-.4 2-.8 3"/>',
};
const EXTRA_GLYPHS = ["star", "sword", "book", "heart", "medal", "game", "flask", "briefcase", "shield", "paw", "leaf", "lock", "camera", "cart", "food", "car", "chart", "run", "mic", "tool", "house", "cup"];

// ---------- 작은 도구 ----------
const str = (v, max = 400) => (typeof v === "string" || typeof v === "number" ? String(v).replace(/\u0000/g, "").trim().slice(0, max) : "");
const list = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);
const hex = (v, fallback) => (/^#[0-9a-f]{6}$/i.test(String(v ?? "").trim()) ? String(v).trim().toLowerCase() : fallback);
const oneOf = (v, keys, fallback) => (keys.includes(v) ? v : fallback);
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});

const h = (tag, props = {}, ...kids) => {
  const el = document.createElement(tag);
  let value;
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "value") value = v;
    else if (k === "vars") for (const [name, x] of Object.entries(v)) el.style.setProperty(name, x);
    else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat(3)) if (kid != null && kid !== false) el.append(kid instanceof Node ? kid : String(kid));
  if (value !== undefined) el.value = value;
  return el;
};
function glyph(name) {
  const el = document.createElement("span");
  el.className = "pp-g";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor">${GLYPHS[name] ?? GLYPHS.star}</svg>`;
  return el;
}

const hasBatchim = (word) => {
  const code = (word.trim().match(/[\p{L}\p{N}](?=[^\p{L}\p{N}]*$)/u)?.[0] ?? "").charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 > 0;
  return /[013678lmnrLMNR]/.test(String.fromCharCode(code || 0));
};
const josa = (word, withB, without) => word + (hasBatchim(word) ? withB : without);

function rgb(color) {
  const n = parseInt(color.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}
const mix = (a, b, t) => {
  const x = rgb(a), y = rgb(b);
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
};
const bright = (color) => {
  const [r, g, b] = rgb(color);
  return (r * 299 + g * 587 + b * 114) / 1000;
};
const inkOn = (color) => (bright(color) > 150 ? "#1b1d21" : "#ffffff");
const NAME_TONES = ["#7c9cc9", "#c98f7c", "#7fb08f", "#b48ac2", "#c9a95f", "#6fa9b3", "#c27f97", "#8d93a6"];
const hash = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.codePointAt(0)) >>> 0, 7);
const toneOf = (name) => NAME_TONES[hash(name) % NAME_TONES.length];

/** 아무 색이나 깔끔한 파스텔 단색으로 바꾼다. */
function pastel(color, dark = false) {
  const [r, g, b] = rgb(color).map((v) => v / 255);
  const max = Math.max(r, g, b), span = max - Math.min(r, g, b);
  const hue = !span ? 220 : (60 * (max === r ? (g - b) / span : max === g ? 2 + (b - r) / span : 4 + (r - g) / span) + 360) % 360;
  const vivid = max ? span / max : 0;
  return dark ? `hsl(${Math.round(hue)} 5% 11%)` : `hsl(${Math.round(hue)} ${vivid < 0.08 ? 12 : 72}% 90%)`;
}

// ---------- 서버 ----------
async function api(path, init = {}) {
  const headers = { ...(init.headers ?? {}) };
  try {
    const secret = localStorage.getItem(ADMIN_SECRET_KEY)?.trim();
    if (secret) headers["X-Admin-Secret"] = secret;
  } catch {}
  if (init.body) {
    if (typeof init.body === "string") headers["Content-Type"] = "application/json";
    headers["x-marinara-csrf"] = "1";
  }
  const res = await marinara.fetch(`/api${path}`, { ...init, headers, cache: "no-store" });
  if (!res.ok) {
    let message = `서버 오류 ${res.status}`;
    try {
      message = (await res.json()).error || message;
    } catch {}
    throw Object.assign(new Error(message), { status: res.status });
  }
  return res.json();
}
async function apiList(path) {
  const all = [];
  for (let offset = 0; ; ) {
    const page = await api(`${path}${path.includes("?") ? "&" : "?"}limit=100&offset=${offset}`);
    if (Array.isArray(page)) return page;
    const items = Array.isArray(page?.items) ? page.items : [];
    all.push(...items);
    if (!page?.hasMore || !items.length) return all;
    offset += items.length;
  }
}
const activeChatId = () => {
  try {
    return localStorage.getItem(ACTIVE_CHAT_KEY) || null;
  } catch {
    return null;
  }
};
const idList = (value) => {
  if (Array.isArray(value)) return value.filter((v) => typeof v === "string");
  try {
    const parsed = JSON.parse(value ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((v) => typeof v === "string") : [];
  } catch {
    return [];
  }
};
const cardOf = (record) => {
  if (!record) return null;
  if (typeof record.data === "string") {
    try {
      return JSON.parse(record.data);
    } catch {
      return null;
    }
  }
  return record.data ?? record;
};
const cssUrl = (path) => `url("${new URL(path, location.href).href.replace(/["\\\n]/g, (c) => encodeURIComponent(c))}")`;
/** 서버가 만들어 주는 작은 그림. 프로필 원본은 몇 MB나 되기도 한다. */
const thumb = (url) => (/^\/api\/(gallery|avatars)\/file\//.test(url) && !/[?&]w=/.test(url) ? `${url}${url.includes("?") ? "&" : "?"}w=${THUMB}` : url);
const picture = (path) => (typeof path === "string" && /^(\/(?!\/)|https?:\/\/|data:image\/)/.test(path) ? path : "");

/** 카드의 외모 칸. 마리나라의 삽화처럼 켜 둔 이미지 태그가 먼저이고, 이 방에서만 쓰는 외모가 있으면 그것을 본다. 캐릭터는 extensions에, 페르소나는 겉에 적혀 있다. */
function bodyOf(card, ...chatIds) {
  const bag = { ...obj(card), ...obj(obj(card).extensions) };
  const others = list(typeof bag.cardFieldAlternatives === "string" ? cardOf({ data: bag.cardFieldAlternatives }) : bag.cardFieldAlternatives, 200);
  const here = others.find((x) => x?.field === "appearance" && list(x.chatIds, 1000).some((id) => chatIds.includes(id)));
  const from = here ? { ...here, appearance: here.value } : bag;
  const clean = (v, max) => str(str(v, 8000).replace(/\{\{\/\/[\s\S]*?\}\}/g, "").replace(/\{\{(char|user)\}\}/gi, str(bag.name, 60)), max);
  return { prose: clean(from.appearance, 2500), tags: String(from.imageAppearanceEnabled) === "true" ? clean(from.imageAppearance, 1500).replace(/\s*\n+\s*/g, ", ") : "" };
}
const looksText = (who, body, scale = 1) =>
  [body.prose && `LOOKS OF ${who}: ${body.prose.slice(0, 1200 * scale)}`, body.tags && `IMAGE TAGS OF ${who}: ${body.tags.slice(0, 600)}`].filter(Boolean).join("\n");

/** 카드가 없는 NPC. 트래커와 기억 서재에 이름이 나온 사람들이다. */
function npcsIn(state, memo, known) {
  const around = list(state?.presentCharacters, 30);
  const taken = new Set(known.filter(Boolean).map((n) => n.trim()));
  const heard = [...around.map((c) => c?.name), ...list(memo?.scenes, 10_000).slice(-60).reverse().flatMap((x) => list(x?.present, 20)), ...list(memo?.facts, 10_000).slice(-200).reverse().map((x) => x?.about)];
  return [...new Set(heard.map((n) => str(n, 40)).filter((n) => n && !taken.has(n)))].slice(0, 12)
    .map((name) => ({ key: `*${name}`, name, card: null, avatar: picture(around.find((c) => c?.name === name)?.avatarPath) }));
}

async function readRoom(chatId, convos) {
  const path = `/chats/${encodeURIComponent(chatId)}`;
  const others = [api(`${path}/game-state`).catch(() => null), api(`/memory-module${path}/scenes`).catch(() => null), convos ?? readConvos()];
  const chat = await api(path);
  const one = (id, at = "") => api(`/characters/${at}${encodeURIComponent(id)}`).catch(() => null);
  const [cast, mine, state, store, found] = await Promise.all([Promise.all(idList(chat.characterIds).slice(0, 12).map(async (id) => [id, await one(id)])), chat.personaCharacterId ? one(chat.personaCharacterId) : chat.personaId ? one(chat.personaId, "personas/") : null, ...others]);
  const people = cast.map(([key, record]) => ({ key, name: cardOf(record)?.name, card: cardOf(record), avatar: picture(record?.avatarPath) })).filter((p) => p.name);
  const self = cardOf(mine);
  const myName = self?.name || mine?.name;
  const me = myName ? { name: myName, card: { ...mine, ...self }, avatar: picture(mine.avatarPath) } : { name: "나", card: {}, avatar: "" };
  const npcs = npcsIn(state, store, [me.name, ...people.map((p) => p.name)]);
  const meta = obj(cardOf({ data: chat.metadata }));
  return { chatId, name: str(chat.name, 60), connectionId: chat.connectionId || "", personaId: chat.personaId || "", as: chat.personaCharacterId || "", game: chat.mode === "game", talk: chat.mode === "conversation", linkedTo: chat.connectedChatId || meta.dmOriginChatId || "", convos: found, characterIds: idList(chat.characterIds), books: idList(meta.activeLorebookIds), people, me, npcs, state, store };
}

const cleanMessage = (text) =>
  String(text)
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/<(style|script)[\s\S]*?<\/\1>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 3000);

async function recentLog(room, budget) {
  const raw = await api(`/chats/${encodeURIComponent(room.chatId)}/messages?limit=40`);
  const messages = (Array.isArray(raw) ? raw : (raw?.items ?? raw?.messages ?? []))
    .filter((m) => m && m.role !== "system" && typeof m.content === "string")
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  const names = new Map(room.people.map((p) => [p.key, p.name]));
  const out = [];
  let used = 0;
  for (const m of messages.reverse()) {
    const text = cleanMessage(m.content);
    if (!text) continue;
    const who = m.role === "user" ? room.me.name : (names.get(m.characterId) ?? "내레이션");
    const line = `[${who}] ${text}`;
    if (used + line.length > budget) {
      if (!out.length) out.push(line.slice(-budget));
      break;
    }
    used += line.length + 2;
    out.push(line);
  }
  return out.reverse().join("\n\n");
}

/** 이 방에서 쓰는 로어북 가운데 그 사람이 나오는 항목. 카드가 없는 NPC의 설정이 주로 여기 있다. */
async function loreOf(room, name, budget) {
  const query = new URLSearchParams({ active: "true", activeLorebookIds: room.books.join(","), characterIds: room.characterIds.join(","), personaId: room.personaId, chatId: room.chatId });
  const [books, found] = await Promise.all([apiList(`/lorebooks?${query}`), api(`/lorebooks/search/entries?limit=50&q=${encodeURIComponent(name)}`)]).catch(() => [[], []]);
  const inUse = new Set(books.filter((b) => b?.enabled !== false).map((b) => b.id));
  const about = (e) => [e.name, ...list(e.keys, 50)].some((k) => String(k).includes(name));
  const out = [];
  let used = 0;
  for (const e of list(found, 50).filter((x) => x?.content && x.enabled !== false && inUse.has(x.lorebookId)).sort((a, b) => Number(about(b)) - Number(about(a)))) {
    const text = `- ${str(e.name, 60)}: ${str(e.content, about(e) ? 2500 : 500)}`;
    if (used + text.length > budget) break;
    used += text.length;
    out.push(text);
  }
  return out.join("\n");
}

/** 이 방과 이어진 방 갤러리의 삽화. 거의 모든 그림에 붙는 그림체 태그는 빼고 무엇을 그린 것인지만 남긴다. old는 전에 본 이 휴대폰의 앨범이다. */
const UNFIT = /\b(nsfw|nude|nudity|naked|nipples?|topless|bottomless|sex|penis|pussy|vagina|anus|cum|ejaculation|hetero|fellatio|masturbation|erection|explicit|erotic|orgasm|bondage|underwear|lingerie|panties|boxers|boxer shorts|briefs|bra|thong|gore)\b/i;
async function picturesOf(chatIds, old = [], skip = []) {
  const kept = new Map(old.filter((p) => p.img && !p.trash && !p.chat).slice(0, 10).map((p) => [p.img, p]));
  const out = new Set([...skip, ...old.filter((p) => p.trash).map((p) => p.img)]);
  const rooms = await Promise.all([...new Set(chatIds)].map(async (id) => {
    const all = await api(`/gallery/${encodeURIComponent(id)}`).catch(() => []);
    const rows = list(all, 10_000)
      .filter((x) => x?.url && x.prompt)
      .sort((a, b) => Number(kept.has(b.url)) - Number(kept.has(a.url)) || String(b.createdAt).localeCompare(String(a.createdAt)))
      .slice(0, 40)
      .map((x) => {
        const cast = list(obj(typeof x.generation === "string" ? cardOf({ data: x.generation }) : x.generation).characterPrompts, 6).map((c) => str(c?.prompt, 160));
        return { url: picture(x.url), at: String(x.createdAt), tags: [x.prompt, ...cast].join(", ").split(/[,\n|]+/).map((t) => t.trim()).filter(Boolean) };
      })
      .filter((x) => x.url && !out.has(x.url) && !UNFIT.test(x.tags.join(", ")));
    const others = rows.filter((x) => !kept.has(x.url));
    const count = new Map();
    for (const x of others) for (const t of new Set(x.tags)) count.set(t, (count.get(t) ?? 0) + 1);
    const common = (t) => others.length >= 4 && count.get(t) > others.length * 0.7;
    return rows.map((x) => {
      const p = kept.get(x.url);
      return { url: x.url, at: x.at, kept: Boolean(p), about: p ? `IN ALBUM "${p.caption}"${p.kind ? ` (${p.kind})` : ""}${p.album ? ` in "${p.album}"` : ""}` : x.tags.filter((t) => !common(t)).join(", ").slice(0, 190) };
    });
  }));
  const seen = new Set();
  return rooms.flat()
    .filter((x) => !seen.has(x.url) && seen.add(x.url))
    .sort((a, b) => Number(b.kept) - Number(a.kept) || b.at.localeCompare(a.at))
    .slice(0, 16)
    .map(({ url, about }, i) => ({ id: `p${i + 1}`, url, about }));
}

/** 트래커에 적힌 지금 장면과 그 사람의 상태. */
function sceneOf({ state }, name) {
  if (!state) return "";
  const mine = list(state.presentCharacters, 30).find((c) => c?.name === name);
  const pairs = (o, keys) => keys.map((k) => (str(o?.[k], 200) ? `${k}: ${str(o[k], 200)}` : "")).filter(Boolean).join(", ");
  return [pairs(state, ["date", "time", "location", "weather"]), pairs(mine, ["mood", "outfit", "appearance", "thoughts"])].filter(Boolean).join("\n");
}

/** 기억 서재가 켜져 있으면 그 사람에 대한 사실과 최근 장면을 가져온다. 없으면 빈 글. */
function memoryOf({ store }, name) {
  if (!store) return "";
  const facts = Array.isArray(store.facts) ? store.facts : [];
  const ids = new Set(facts.map((f) => f.id));
  const mine = facts.filter((f) => f?.text && !(f.replacedBy && ids.has(f.replacedBy)) && (f.about === name || list(f.knownBy, 50).includes(name))).slice(-18);
  const scenes = list(store.scenes, 10_000).filter((s) => s?.summary).slice(-8);
  return [
    mine.length ? `Facts:\n${mine.map((f) => `- ${f.about ? `${f.about}: ` : ""}${str(f.text, 220)}`).join("\n")}` : "",
    scenes.length ? `Earlier scenes, oldest first:\n${scenes.map((s) => `- ${s.title ? `${str(s.title, 60)}: ` : ""}${str(s.summary, 260)}`).join("\n")}` : "",
  ].filter(Boolean).join("\n").slice(0, 2600);
}

// ---------- 콘보방 ----------
const CONVO_LINES = 60;
const WEEKDAY = "일월화수목금토";
const dayText = (d) => `${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEKDAY[d.getDay()]}요일`;
const clockText = (d) => d.toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" });
const dateOf = (v) => {
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};
/** 목록에 보이는 시각. 오늘이면 몇 시, 어제면 "어제", 그 전이면 날짜. */
const daysAgo = (d, now = Date.now()) => Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 86_400_000);
function agoText(d) {
  const days = daysAgo(d);
  return days <= 0 ? clockText(d) : days === 1 ? "어제" : `${d.getMonth() + 1}월 ${d.getDate()}일`;
}

/** 내가 가진 콘보방과 롤플방, 거기 나오는 캐릭터 이름. 내용은 아직 읽지 않는다. */
async function readConvos() {
  const all = await api("/chats").catch(() => []);
  const rooms = list(all, 100_000)
    .filter((c) => ["conversation", "roleplay"].includes(c?.mode) && c.lastMessageAt)
    .map((c) => ({ id: c.id, mode: c.mode, name: str(c.name, 60), ids: idList(c.characterIds), groupId: c.groupId || "", persona: c.personaId || "", as: c.personaCharacterId || "", linkedTo: [c.connectedChatId, obj(cardOf({ data: c.metadata })).dmOriginChatId].filter(Boolean), at: String(c.lastMessageAt) }))
    .filter((c) => c.ids.length)
    .sort((a, b) => b.at.localeCompare(a.at));
  const ids = [...new Set(rooms.flatMap((c) => [...c.ids, c.as]).filter(Boolean))];
  const found = ids.length ? await api("/characters/summaries", { method: "POST", body: JSON.stringify({ ids }) }).catch(() => []) : [];
  return { chats: rooms.filter((c) => c.mode === "conversation"), stories: rooms.filter((c) => c.mode === "roleplay"), faces: new Map(list(found, 100_000).map((c) => [c?.id, picture(c?.avatarUrl)])), names: new Map(list(found, 100_000).map((c) => [c?.id, str(c?.name ?? cardOf(c)?.name, 60)]).filter(([, n]) => n)) };
}
/** 그 사람이 나오는 콘보방 전부. 이 방과 이어진 방이 맨 앞이다. */
function convosWith(here, key, name, from = here.convos.chats) {
  const linked = (c) => c.id === here.chatId || c.id === here.linkedTo || c.linkedTo.includes(here.chatId);
  return from
    .filter((c) => c.ids.includes(key) || (name && c.ids.some((id) => here.convos.names.get(id) === name)))
    .map((c) => ({ ...c, linked: linked(c), same: linked(c) || (c.as === here.as && (!c.persona || !here.personaId || c.persona === here.personaId)) }))
    .sort((a, b) => Number(b.linked) - Number(a.linked));
}
/** 휴대폰에 넣을 콘보방. 둘만의 방 하나와 단체방 둘까지. 다른 페르소나로 말한 방은 직접 고를 때만 쓴다. */
function chooseConvos(here, key, name) {
  const picked = obj(settings.convos)[`${here.chatId}|${key}`] ?? "";
  if (picked === "none") return [];
  const rooms = convosWith(here, key, name);
  const mine = rooms.filter((c) => c.same);
  const main = rooms.find((c) => c.id === picked) ?? mine.find((c) => c.ids.length === 1);
  const groups = [];
  for (const c of mine) if (c !== main && c.ids.length > 1 && !groups.some((g) => g.groupId && g.groupId === c.groupId)) groups.push(c);
  return [main, ...groups.slice(0, 2)].filter(Boolean);
}

/**
 * 휴대폰에 이어질 롤플방. 롤플방에서 열면 그 방이고, 콘보방에서 열면 이어 둔 방이나 가장 최근 방이다.
 * 같은 사람이 나와도 서로 다른 이야기일 수 있어서, 롤플방에 다른 롤플방을 더하는 것은 직접 고를 때만 한다.
 */
const storiesWith = (here, key, name) => convosWith(here, key, name, here.convos.stories).filter((c) => c.id !== here.chatId);
function chooseStory(here, key, name) {
  const picked = obj(settings.stories)[`${here.chatId}|${key}`] ?? "";
  const rooms = storiesWith(here, key, name);
  if (picked) return rooms.find((c) => c.id === picked) ?? null;
  return here.talk ? (rooms.find((c) => c.same) ?? null) : null;
}

// ---------- 모든 방의 인물 ----------
let world = { chats: [], stories: [], names: new Map(), faces: new Map() }; // 내 방 전부. 창을 열 때 읽는다.
let atRoom = null; // 마리나라 화면에 열려 있는 방. 홈 화면이면 없다.
let everyRoom = []; // 열려 있는 방이 맨 앞이고, 그다음은 최근에 이야기한 순서다.
let crowd = []; // 고를 수 있는 사람들 { id, key, name, avatar, near, mob, rooms }. mob은 카드가 없는 엑스트라다.
let casts = {}; // 방마다 찾아 둔 카드 없는 NPC { 방: { at, npcs: [[이름, 얼굴]] } }
const roomCalled = (name) => name || "이름 없는 방";
/** 모든 방의 인물을 한 사람에 한 칸씩 모은다. 카드 없는 NPC는 같은 캐릭터들이 나오는 방끼리만 같은 사람으로 본다. */
function gather() {
  const all = [...world.stories, ...world.chats].sort((a, b) => b.at.localeCompare(a.at));
  const now = atRoom && { id: atRoom.chatId, mode: atRoom.talk ? "conversation" : "roleplay", name: atRoom.name, ids: atRoom.characterIds, at: all.find((c) => c.id === atRoom.chatId)?.at ?? new Date().toISOString() };
  everyRoom = now ? [now, ...all.filter((c) => c.id !== now.id)] : all;
  const typed = peeksOf().filter((p) => p.key.startsWith("*"));
  const found = new Map();
  for (const r of everyRoom) {
    const near = r === now;
    const cast = near ? atRoom.people : r.ids.map((id) => ({ key: id, name: world.names.get(id), avatar: world.faces.get(id) }));
    const npcs = [...(near ? atRoom.npcs : list(casts[r.id]?.npcs, 12).map(([name, avatar]) => ({ key: `*${name}`, name, avatar: picture(avatar) }))), ...typed.filter((p) => p.chatId === r.id).map((p) => ({ key: p.key, name: p.name, avatar: "" }))];
    const mark = [...r.ids].sort().join();
    for (const p of [...cast, ...npcs]) {
      if (!p.name) continue;
      const id = p.key.startsWith("*") ? `${p.key}|${mark}` : p.key;
      const one = found.get(id) ?? { id, key: p.key, name: p.name, avatar: "", near, mob: id !== p.key, rooms: [] };
      one.avatar ||= p.avatar || "";
      if (one.rooms.at(-1) !== r) one.rooms.push(r);
      found.set(id, one);
    }
  }
  crowd = [...found.values()].sort((a, b) => Number(b.near) - Number(a.near) || Number(a.mob) - Number(b.mob));
}
/** 이 방에 나오는 캐릭터. 엑스트라는 이 사람 밑에 펼쳐진다. */
const hostOf = (chatId) => crowd.find((p) => !p.mob && p.rooms.some((r) => r.id === chatId))?.id ?? "";
const looking = new Map(); // 엑스트라를 찾는 중이거나 차례를 기다리는 방
const myNames = new Map();
let scouts = 0, hasMemory = true, castChanged = false;
/** 롤플방을 들여다보고 엑스트라 이름을 모은다. 찾은 것은 저장해 두고, 다음부터는 새 글이 올라온 방만 다시 읽는다. */
function scout(stories) {
  for (const r of stories) if (r.mode === "roleplay" && r.id !== atRoom?.chatId && casts[r.id]?.at !== r.at && !looking.has(r.id)) looking.set(r.id, { r, busy: false });
  for (let n = scouts; n < 2; n++) void look();
}
async function look() {
  scouts++;
  const nameOf = (id) => myNames.get(id) ?? myNames.set(id, api(`/characters/personas/${encodeURIComponent(id)}`).then((p) => str(p?.name, 60) || str(cardOf(p)?.name, 60), () => "")).get(id);
  for (let job; !root.hidden && (job = [...looking.values()].find((x) => !x.busy)); ) {
    job.busy = true;
    const { r } = job;
    const path = `/chats/${encodeURIComponent(r.id)}`;
    let ok = true;
    const missing = (e) => { if (e.status !== 404) ok = false; return null; };
    const [state, memo, myName] = await Promise.all([
      api(`${path}/game-state`).catch(missing),
      hasMemory ? api(`/memory-module${path}/scenes`).catch((e) => { if (e.status === 404) hasMemory = false; return missing(e); }) : null,
      r.persona ? nameOf(r.persona) : "",
    ]);
    looking.delete(r.id);
    if (ok) {
      casts = { ...casts, [r.id]: { at: r.at, npcs: npcsIn(state, memo, [myName, world.names.get(r.as), ...r.ids.map((id) => world.names.get(id))]).map((p) => [p.name, p.avatar.length < 300 ? p.avatar : ""]) } };
      castChanged = true;
    }
    gather();
    showCrowd();
  }
  if (--scouts) return;
  looking.clear();
  if (!castChanged) return;
  castChanged = false;
  const kept = Object.fromEntries(everyRoom.filter((r) => casts[r.id]).slice(0, 80).map((r) => [r.id, casts[r.id]]));
  store(() => ({ cast: kept })).catch(() => {});
}

// 별표 안은 서술과 속마음이라 메신저에는 안 보낸 말이다. 한 단어만 강조한 별표는 글자로 남긴다.
const cleanLine = (text) => {
  const t = text.replace(/\*\*([^*\n]+)\*\*/g, "$1").trim();
  if (/^\*[^*]+\*$/.test(t)) return "";
  return t.replace(/\*([^*\n]+)\*/g, (_, x) => (/\s/.test(x.trim()) || x.length > 6 ? "" : x)).replace(/\bsticker:\w+:/gi, "(스티커)").replace(/(^|\s):[a-z0-9_]{2,40}:(?=\s|$)/gi, "$1").replace(/\s{2,}/g, " ").trim();
};
/** 콘보방의 진짜 대화를 말풍선으로 바꾼다. me는 휴대폰 주인이 한 말이다. */
async function readConvo(here, chat, owner, limit = 60, keep = CONVO_LINES) {
  const raw = await api(`/chats/${encodeURIComponent(chat.id)}/messages?limit=${limit}`).catch(() => null);
  const rows = list(Array.isArray(raw) ? raw : (raw?.items ?? raw?.messages), 200).filter((m) => m && typeof m.content === "string").sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  const cast = chat.ids.map((id) => here.convos.names.get(id) || (id === owner.key ? owner.name : "")).filter(Boolean);
  const lines = [];
  const calls = [];
  for (const m of rows) {
    const extra = obj(cardOf({ data: m.extra }));
    const at = dateOf(m.createdAt);
    const stamp = at ? { time: clockText(at), day: dayText(at), at: at.getTime() } : { time: "", day: "", at: 0 };
    const call = obj(extra.conversationCallEvent);
    if (call.status) {
      const minutes = Math.round((Number(call.durationMs) || 0) / 60_000);
      const kind = { ended: "in", missed: "missed", declined: "cancelled" }[call.status];
      if (kind && at) calls.push({ kind, at: at.getTime(), length: kind === "in" ? (minutes >= 60 ? `${Math.floor(minutes / 60)}시간 ${minutes % 60}분` : `${Math.max(1, minutes)}분`) : "" });
      continue;
    }
    if (m.role === "system" || extra.hiddenFromUser) continue;
    const user = m.role === "user";
    let who = user ? here.me.name : here.convos.names.get(m.characterId) || cast[0] || owner.name;
    const push = (more) => lines.push({ me: !user && who === owner.name, who, text: "", tr: "", deleted: false, ...stamp, ...more });
    const body = cleanMessage(m.content.replace(/<speaker="([^"]+)">([\s\S]*?)<\/speaker>/gi, "\n$1: $2\n")).replace(/^[^\S\n]*(?:\[[\d.:\s]+(?:[ap]m)?\]\s*)+/gim, "");
    const first = lines.length;
    for (const part of body.split(/\n+/)) {
      let text = part;
      const named = !user && /^([^:\n]{1,60}):\s*(.*)$/.exec(part);
      if (named && cast.includes(named[1].trim())) [who, text] = [named[1].trim(), named[2]];
      text = cleanLine(text);
      if (text) push({ text: text.slice(0, 600) });
    }
    if (typeof extra.translation === "string" && !extra.translationHidden && lines.length > first) {
      const tr = cleanMessage(extra.translation).split(/\n+/).map(cleanLine).filter(Boolean);
      const own = lines.slice(first);
      if (tr.length === own.length) own.forEach((l, i) => { l.tr = tr[i]; });
      else own.at(-1).tr = tr.join("\n").slice(0, 900);
    }
    for (const a of list(extra.attachments, 4)) {
      const url = picture(a?.url);
      if (url && !url.startsWith("data:") && /^image/.test(a.type ?? "")) push({ img: url });
    }
  }
  const group = chat.ids.length > 1;
  return { chatId: chat.id, title: chat.name, group, lines: lines.slice(-keep), calls: calls.slice(-4).reverse() };
}
/** AI에게 보여 줄 글. 오래된 말부터 줄인다. */
function convoText(convo, here, budget) {
  const out = [];
  let used = 0;
  for (let i = convo.lines.length - 1; i >= 0; i--) {
    const l = convo.lines[i];
    const day = l.day !== convo.lines[i - 1]?.day ? `(${l.day})\n` : "";
    const line = `${day}[${l.who}] ${l.text || "(사진을 보냄)"}${l.time ? ` ${l.time}` : ""}`;
    if (used + line.length > budget) break;
    used += line.length + 1;
    out.push(line);
  }
  return `${convo.id}, ${convo.group ? `group room "${convo.title}" with ${here.me.name}` : `only the owner and ${here.me.name}, lead:true`}:\n${out.reverse().join("\n")}`;
}

// ---------- AI에게 부탁할 글 ----------
const DRAW_RULES = `- draw: for the wallpaper and every photo without pic, 8 to 14 English Danbooru-style tags for an image generator: how many people (1boy, 2boys, 1girl, no humans), what is seen, framing, light, place, era. It is what the lens saw and shows exactly what the caption says: whoever took it is not in it, except in a selfie or when the other one touches or leans on them. Leave the hair, eyes and usual clothes of the two leads out of it; name clothes only when they differ from usual, and describe anyone else who is seen. Everyone is fully dressed; nothing sexual or gory.
- who: which of "owner" and "lead" have any part of their body in it. The lead asleep on the owner's shoulder is both, even in a secret picture.`;
const ALBUM_RULES = `- About half are the owner's OWN camera roll: 8 to 10 pictures from a life of their own without the lead, always there, whatever the tie and however many pictures REAL CHATS has. Pick what THIS person would stop to shoot: a mirror shot or selfie, work and tools, a meal alone, a street or sky, a pet, friends or family, a thing they might buy, a document or label kept for later, a blurred accident. Some come from places in the story. kind "own"; "" for a screenshot or a picture someone else sent.
- The other half follows the tie: lovers 8 to 10 that touch the lead, of five or more kinds; someone pining mostly "got", "secret" and "show"; friends and family a few; work or enemies dry proof; strangers none, so all of it is their own life. After a break-up the same ones, older, thinned out or in the trash. They come from different moments of the story and the chats.
- kind is how it got there. "own": the owner took it for themself. "got": the lead sent it and it was saved (their selfie, their lunch). "sent": the owner sent it to the lead. "together": both are in it. "of": the owner took the lead. "secret": taken without the lead noticing (dozing on a bus, a back in the rain). "show": taken only to show the lead. "by": the lead took it on this phone, maybe unknown to the owner (a selfie left behind, the owner asleep at a desk). Pictures sent in REAL CHATS are added by the app on top of these: leave them out, and never write fewer because of them.
- albums: 2 to 4 folders the owner made, named their way (a nickname, one letter, "현장", the cat). Whoever keeps pictures of the lead gives those a folder of their own, locked:true if it is hidden. One may stand empty after being cleared out. album is a photo's folder, "" for about half of them.
- Nobody undressed, bathing, changing or watched inside their home. Minors only in plain everyday pictures.`;

const SYSTEM = `You invent the private phone of ONE character from an ongoing roleplay, at the exact moment the latest message leaves off, as someone who has secretly picked it up would find it. Return one JSON object and nothing else.

What makes it good
- It must read like a real phone that this person uses, never like a story about them. Short, messy, specific, unexplained. Nobody explains their feelings in full sentences in a search box.
- The feelings show in traces: an unsent draft, a deleted photo, the same thing searched twice, a name saved oddly, a call cancelled after one second, an alarm label.
- Much of it is ordinary life that has nothing to do with the romance or plot: work, family, deliveries, spam, verification codes, bills, hobbies. Give them people of their own.
- Everything must fit the card, the world, the era and the log. Use what really happened in the log and the real time of day in it. Never contradict the log. Do not invent large facts (marriage, crime, illness, a death, a secret lover) that the card or log does not support.
- Write messages the way this character types: their punctuation, spacing, emoji habit (many people use none), how they change tone between a boss, a friend and family. Other people type in their own ways.
- No character who is or might be under 18 may appear in anything sexual or romantic with an adult. If the owner is a minor, keep the whole phone free of sexual content.

The tie (decide it first)
Work out from the card, MEMORY, REAL CHATS and the log what the owner and the other lead are to each other right now. Put it in tie.now (Korean, under 40 characters, such as "사귄 지 반년, 어젯밤 다툼") and what the owner would never say aloud in tie.hidden. The WHOLE phone follows it: saved name, pin, ring, how fast they answer, calls, drafts, searches, pages, videos, notes, payments, plans and pictures.
- How much of the phone touches the lead: a stranger nothing; a boss, client or coworker one or two dry traces; a friend or relative a few everyday ones; someone loved, missed, hated, hunted or owed about a third.
- What kind of traces: dating: gifts, places to go, a show they follow together, an anniversary. Pining: things the lead once mentioned, reading signs, a video the lead sent, watched again. After a fight: how to say sorry, or a hard silence. Broken up: old pages reopened, or everything wiped. Rival or enemy: looking into them, proof kept in a note. Family or guardian: meals, health, fares, the weather where they are. Employer and staff: orders, schedules, complaints to a friend.
- The same trace must not turn up in two apps in the same words.

THE STORY (LOG, and EARLIER STORY when given)
- This is the roleplay the two of them are living, and all of it happened to the phone's owner. Go through it and MEMORY for what leaves a trace on a phone: somewhere they went or ate (places, pay, a photo), a gift, an injury, a date or promise (calendar, alarm), a thing one of them mentioned (search, web, video), a quarrel or a touch (draft, note, a deleted line), someone they met (a thread, a call). At least six things on the phone come from different moments of it, at times that fit, and a few of them from well before the last scene.
- What the log describes in prose nobody typed: show the trace, never retell the scene. The owner knows only what they saw or were told.
- Texts and calls that the log itself shows going through this phone are in messages and calls in the same words.

REAL CHATS (only when they are given)
- The owner really had these conversations in their messenger, and the app prints the real lines by itself. Return one thread for each with its "real" id, lines [], and name (as the owner saved that person or room), lead, pinned, unread, draft. Never repeat, rewrite or continue the lines. lines may hold only two things: texts that the LOG shows the two sending by phone and the real chat lacks, each with "story":true, and one {"me":true,"deleted":true} text the owner sent last and took back.
- What was said there happened. The rest of the phone knows it: a place mentioned, a promise, a joke, a link or a quarrel comes back in searches, pages, videos, notes, plans or a thread with a friend.
- If no real chat with the lead is given, invent that thread yourself, both sides, 8 to 14 lines over a few days, in the tone their tie calls for. The lead writes the way they talk in the log, but must not confess, promise or reveal anything there that would change the story.

The device
Choose what THIS person would really carry. iPhone and Galaxy are both everyday phones: neither is the default, and neither means rich, young, cold or important. Weigh both sides from job, age, money, temper, taste and era, put the deciding fact in why, then choose to match it. People in one story need not carry the same one.
- "slab" iPhone: minds how things look, uses what friends use, shares photos, student or twenties, art, fashion, music, lived abroad.
- "galaxy" top Galaxy: phone as a tool, records calls, pays by tapping, big screen, pen, many windows, changes every setting; office, sales, executive, police, soldier, doctor, engineer, driver, shop owner; has always used one.
- "flip" folding Galaxy: stylish, sociable, performer, likes to be noticed. "grid" mid-range Galaxy: thrifty, practical, does not care about phones.
- "home" old iPhone with a home button, kept for years. "gaming" gaming phone. "budget" cheap plastic Android, burner or senior phone. "qwerty" old business phone with keys. "folder" 2000s clamshell phone. "letters" only for a world without phones and never with REAL CHATS: a private letter box (messages become letters, notes a diary, photos small sketches, pay a ledger; no numbers, spam, web, videos or app words there).
- color is the body colour; case one of "none","clear","silicone","leather","bumper","glitter"; crack true only for a careless or rough owner; strap is a short name of a hanging charm, or "".
- tone is the plain pastel colour that stands in until a picture is drawn; choose its hue by this person's taste.

The settings
Work out every value from who this person is; two different people never end up with the same setup.
- setup.lock "pin","pattern" (never on an iPhone),"face","none". Private, careful or guilty people lock it well; trusting, careless or elderly ones may not lock it at all.
- setup.sound "ring","vibrate","silent". setup.dnd true for someone who shuts people out, works, or sleeps on schedule. setup.preview false hides message text on the lock screen (secretive, or careful at work).
- setup.text "small","normal","large","huge" (eyesight, age). setup.clock24 for military, precise or technical people. setup.clockFont "plain","round","serif","digital" by taste.
- setup.home "tidy","minimal" (cannot stand clutter),"folder" (sorts things; setup.folderName is what they typed as its name),"easy" (big icons, not good with phones).
- setup.badges false for someone who cannot stand red dots; someone who ignores people has huge unread numbers instead. setup.saver when they live on a low battery. setup.airplane true only if they are cutting everyone off right now.
- settings: 6 to 8 other rows as they stand in the settings app of that phone, name and value, under 20 characters each. Most are dull and true to type; two or three give the owner away (one chat with its own sound, location shared with a single person, messages erased after a day, a blocked list, a Wi-Fi name).

The pictures
- The wallpaper shows the tie. Dating or married: a photo of the two together, who ["owner","lead"]: a selfie side by side (couple, heads together) or a snapshot someone took, at a place or moment from the log; a shy owner may use the lead alone, from behind, with hide:true. Pining: the lead, or something only the owner would understand, with hide:true, which keeps the lock screen plain. Just fought: still the old photo, or freshly changed to something empty. Broken up: something empty. Friends, family, teammates: a group or everyday snapshot if this person is the type. Anyone else: nothing of the lead, only the owner's taste. wallpaper.why gives the reason in one short Korean sentence.
- pic: PICTURES lists images that already exist. Give the id of every one that could really be on this phone, for the wallpaper or up to 8 photos, each once; never one this person could not have. Those marked IN ALBUM are on it already: keep them as they are, or with trash:true if the owner would have deleted them by now.
${DRAW_RULES}
- looks.owner and looks.lead: 12 to 24 English tags each, starting with 1boy or 1girl, then age, build, hair (length, style, colour), eyes, skin, marks and usual clothes. LOOKS OF and IMAGE TAGS OF decide: turn every trait they state into a tag and never contradict one. Only where they are missing use the card, the log, then PICTURES.

The album
- photos: 16 to 20, one or two of them trash:true. Never skip or shorten this list.
${ALBUM_RULES}

Amounts
- messages: 5 or 6 threads, the other lead one of them with lead:true. Two or three have 5 to 9 lines, the rest 1 to 4. me:true is the phone's owner. deleted:true marks a line that was unsent but can still be recovered; at most twice.
- notes 4 or 5, of the kinds THIS person keeps: shopping list, minutes, training record, recipe, lyrics, a budget, a password hint, a letter never sent, a list about someone. A line starting with "[ ] " or "[x] " is a checkbox. One may be locked:true.
- calls 5 or 6, notifications 2 or 3.
- search 8 to 10, in the owner's own typing, with chains (searched, reworded, searched again).
- web: visits 8 to 10 pages, title as that site would write it, site a plain Korean site name or short address; a few follow from the searches, most are this person's work, hobby, shopping, news or community; n when opened many times. tabs 3 to 5 left open, secret:true for one in private mode if this person would. marks 3 or 4 bookmarks.
- videos: their YouTube. history 7 to 9: title as an uploader would write it, channel, length like "12:04", time, seen 0 to 100 (closed after a minute, or watched to the end), n when watched again and again. subs 4 to 6 channel names, later 2 or 3.  Make titles and channels up; never pin an invented video on a real person.
- sns: their social media. accounts: the main one with 3 or 4 posts, the way they want to be seen; and, if this person would keep one, a hidden second one (secret:true, a handle nobody would link to them, 0 to 30 followers) with 3 to 5 short posts in the voice they use when nobody who matters is reading. Someone who never posts has one account with posts [] that they only look from. photo is the number of the item in "photos" that was posted (the first is 1), 0 for words only. comments 0 to 3, from their own people. liked: 3 or 4 posts of others. visited: 3 to 5 accounts they looked up without following, n how often. The tie shows most here: hinted at on the main one, said on the hidden one, never with the lead's full name.
- voice: 1 to 3 recordings this person would really make: a meeting, a tune or an idea, a sleepy ramble, a message recorded for someone (to) and never sent. body is what is heard, one breath per line, 3 to 8 lines, with pauses and sounds in brackets such as (한숨) or (빗소리).
- Leave web, videos, sns and voice out when this person or device would have none.
- Then choose only THREE or FOUR of calendar, music, pay, alarms, places that this person really uses (3 to 5 items each).
- extra: TWO to FOUR more apps that this person, and few others, would have installed (job tool, bank, game, pet log, training log, fan club, secondhand market, dating app never opened, guild board...) with 3 to 5 items. glyph is one of: ${EXTRA_GLYPHS.join(", ")}.
- usage: 4 to 6 apps with the time spent today, true to type.
- lock.pin is four digits that mean something to the owner, and lock.hint says in under 25 characters what they mean. For "pattern" it is 4 to 6 different digits from 1 to 9 drawn on a 3x3 grid laid out like phone keys, and the hint describes the shape or letter it makes.
- incoming is one message that arrives while the phone is being looked at, from anyone except the other lead.
- search, notes, me:true lines and photo captions are the owner's own words. A caption says plainly what is in the picture, under 25 characters.

Language
- Every label, name, note and message is in Korean, unless LANGUAGE below says otherwise.

JSON shape. Write it on one line with no spaces between fields, in this order. Leave out empty strings and empty lists. Add these only where they apply: real, pinned:true, lead:true, deleted:true, story:true, secret:true, locked:true, trash:true, crack:true, hide:true, on:false, n (above 1), seen (below 100), pic, album. In a thread, give time only on the last of the lines sent together.
{"tie":{"now":"","hidden":""},
"device":{"why":"one short Korean sentence","model":"","color":"#rrggbb","case":"none","caseColor":"#rrggbb","strap":"","dark":false,"wallpaper":{"tone":"#rrggbb","why":"","draw":"","who":[]}},
"looks":{"owner":"","lead":""},
"setup":{"lock":"pin","sound":"ring","dnd":false,"preview":true,"text":"normal","clock24":false,"clockFont":"plain","home":"tidy","folderName":"","badges":true,"saver":false,"airplane":false},
"settings":[{"name":"","value":""}],
"status":{"time":"HH:MM","date":"M월 D일 X요일","battery":57},
"lock":{"pin":"0000","hint":""},
"notifications":[{"from":"","text":"","time":""}],
"incoming":{"from":"","text":""},
"messages":[{"name":"","time":"","unread":0,"draft":"","lines":[{"text":"","time":""},{"me":true,"text":""}]}],
"calls":[{"name":"","kind":"out|in|missed|cancelled","time":"","length":""}],
"albums":[{"name":""}],
"photos":[{"kind":"","tone":"#rrggbb","caption":"","time":"","draw":"","who":[]}],
"search":[{"q":"","time":""}],
"web":{"visits":[{"title":"","site":"","time":""}],"tabs":[{"title":"","site":""}],"marks":[{"title":"","site":""}]},
"videos":{"history":[{"title":"","channel":"","length":"","time":""}],"subs":[""],"later":[{"title":"","channel":"","length":""}]},
"sns":{"accounts":[{"handle":"","name":"","bio":"","followers":0,"following":0,"posts":[{"text":"","time":"","likes":0,"photo":0,"comments":[{"name":"","text":""}]}]}],"liked":[{"name":"","text":"","time":""}],"visited":[{"name":"","time":""}]},
"voice":[{"title":"","time":"","length":"0:42","to":"","body":""}],
"notes":[{"title":"","body":"","time":""}],
"calendar":[{"date":"","title":"","memo":""}],
"music":{"playlist":"","tracks":[{"title":"","artist":""}]},
"pay":[{"place":"","amount":"","time":""}],
"alarms":[{"time":"","label":""}],
"places":[{"name":"","note":"","time":""}],
"usage":[{"app":"","time":""}],
"extra":[{"app":"","glyph":"star","color":"#rrggbb","items":[{"title":"","sub":"","body":""}]}]}`;

const REPLY = `You are the other side of one messenger thread, for one turn. Someone has secretly picked up a phone and is typing as its owner; the person at the other end has not been told. Return one JSON object and nothing else: {"read":true,"lines":[{"who":"","text":""}]}

- Answer as the person the thread is with, in their own way of typing from THREAD: length, spacing, punctuation, emoji habit, how formally they speak to the owner. 1 to 4 short bubbles, the way people really text. Nobody explains themselves in full paragraphs.
- React to what NEW LINES say, from what this person knows and wants. They may joke, get curious, get worried, ask back, or bring up something from THREAD.
- If NEW LINES do not sound like the owner (wrong level of politeness, words the owner never uses, something the owner would never say), this person notices the way people do: teasing, asking who this is, asking if the owner is drunk. Only when it really stands out.
- They know only what they could know. Do not invent large facts, do not decide anything for the owner or for THE OTHER LEAD, and never write as either of them.
- NEW LINES may be in Korean inside a thread in another language. Read them as if typed in the language of the thread, and add "mine": the last of them as the owner would type it in that language.
- In a group the members answer; who is the name of the one speaking. Otherwise leave who out.
- Delivery notices, banks and other automatic senders do not chat: lines [], or their one fixed line.
- Someone who would not answer now (asleep, offended, avoiding the owner) gives lines [], with read true or false.
- Nothing sexual, and no romance between a minor and an adult.
- LANGUAGE is the language of the lines. When they are not in Korean, each line also has "tr", a natural Korean translation.`;
const ALBUM = `You fill the photo app on ONE character's private phone in an ongoing roleplay. The rest of the phone is already written. Return one JSON object on one line and nothing else: {"albums":[{"name":""}],"photos":[{"kind":"","album":"","tone":"#rrggbb","caption":"","time":"","draw":"","who":[]}]}

- Write as many new photos as WANTED says. ALBUM NOW lists what is already there: never repeat or rewrite those.
- Everything must fit the card, the world, the era, the log and what the phone already says. Never contradict them and do not invent large facts.
${ALBUM_RULES}
${DRAW_RULES}
- pic: PICTURES lists images that already exist. Give the id (pic) for each one that could really be on this phone, each once; never one this person could not have.
- tone is a plain pastel colour that stands in until the picture is drawn. time is how a photo app shows it (오전 8:12, 어제, 11월 3일), from today back over several months.
- caption: the owner's own words, saying plainly what is in the picture, under 25 characters.
- Leave out empty strings and empty lists.`;
const cardText = (room, p, max) => [p?.card?.description, p?.card?.personality && `Personality: ${p.card.personality}`].filter(Boolean).join("\n").replace(/\{\{char\}\}/gi, p?.name ?? "").replace(/\{\{user\}\}/gi, room.me.name).slice(0, max);
const SHOTS = `You direct the pictures on ONE character's private phone: each one becomes an exact order for an anime image generator that reads Danbooru tags. Return one JSON object on one line and nothing else: {"shots":[{"n":1,"shape":"tall","scene":"","owner":{"does":"","wears":"","at":[0.5,0.5]},"lead":{"does":"","wears":"","at":[0.5,0.5]}}]}

- One entry for every number in PICTURES, n copied, in that order. The caption and HOW IT GOT THERE decide what is in it. DRAFT is only a rough idea: where it disagrees with the caption or leaves someone out, it is wrong.
- Imagine the photo first: who holds the phone, how far away, from which side, what fits in the frame, what each body is doing. Then write only what that frame shows. Someone who sees nothing but the picture should come up with the same caption.
- owner, lead: an entry for each of the two who has any part of the body in the frame, also when only a neck, a shoulder or a hand shows. Leave the key out when that person is not in it. "Dozed off on my shoulder" has both, taken at arm's length by the one who is awake. Food, rooms, things, streets and screens have neither, and scene starts with "no humans".
- does: 4 to 10 tags for that one body: pose, what head, arms and hands do, where the eyes go, expression. When the two touch, both entries say how, with source#, target# or mutual# (source#leaning on, target#leaning on, mutual#hug). Someone asleep: sleeping, closed eyes, and how they lie or lean. Only partly seen: "head out of frame", "from behind", "out of frame".
- wears: tags for the clothes that show in this frame at that moment. The usual clothes only if the moment fits them; in bed, at home, off duty or years ago it is something else, always fully dressed. Nothing below the waist unless it is in the frame.
- at: the middle of that person, x from 0 left to 1 right, y from 0 top to 1 bottom. Bodies that touch are close together.
- scene: 8 to 16 tags for the picture as a whole: how many people, shot size (close-up, upper body, cowboy shot, full body), camera (selfie, outstretched arm, pov, from above, from side, dutch angle, blurry, flash), place, things, light, time of day. A close or secret moment is a close-up or upper body, never full body. Anyone else in it is described here by age, hair and clothes.
- Never write the names, hair, eyes or build of owner and lead. The app adds them.
- shape: "wide" for people lying down, groups, tables and landscapes, "tall" for one person, someone standing, a mirror, "square" for a thing from close by or two faces side by side.
- Everyone is fully dressed. Nothing sexual or gory. A child only appears in plain everyday pictures.`;
const HOW = { own: "taken by the owner, for themself", got: "sent by the lead", sent: "taken by the owner, sent to the lead", together: "both are in it", of: "the owner took it of the lead", secret: "the owner took it without the lead noticing", show: "taken by the owner to show the lead", by: "the lead took it on this phone" };
function shotPrompt({ mine, base, cards, bodies, items, log, memory }) {
  const { data } = mine;
  const about = (who, i, w) => [`${who}`, looksText(i ? "THE LEAD" : "THE OWNER", bodies[i]) || (data.looks[w] ? `LOOKS: ${data.looks[w]}` : str(cards[i]?.description, 1200))].join("\n");
  return [
    about(`THE OWNER OF THE PHONE: ${mine.name}`, 0, "owner"),
    about(`THE LEAD: ${base.me.name}`, 1, "lead"),
    `BETWEEN THEM: ${data.tie.now || "see LOG"}`,
    `NOW: ${data.status.date} ${data.status.time}${data.device.model === "letters" ? ". A world without phones: every picture is a small drawing made by hand, not a photo" : ""}`,
    memory ? `MEMORY:\n${memory}` : "",
    log ? `LOG of the story, oldest first:\n${log}` : "",
    `PICTURES:\n${items.map((p, k) => `${k + 1}. ${p === data.device.wallpaper ? `the wallpaper: ${p.why}` : `"${p.caption}"${p.tr ? ` (${p.tr})` : ""}`}${p.kind ? ` | HOW IT GOT THERE: ${HOW[p.kind]}` : ""}${p.time ? ` | WHEN: ${p.time}` : ""} | DRAFT: ${p.draw}`).join("\n")}`,
  ].filter(Boolean).join("\n\n");
}
function albumPrompt({ room, person, data, log, memory, lore, pictures, want }) {
  const typed = data.messages.flatMap((t) => t.lines.filter((l) => l.me && l.text && !l.sly).slice(-3).map((l) => l.text)).slice(0, 8);
  const lead = data.messages.find((t) => t.lead);
  return [
    `PHONE OWNER: ${person.name}`,
    cardText(room, person, 4000),
    lore ? `LOREBOOK:\n${lore}` : "",
    `THE OTHER LEAD: ${room.me.name}. Between the two of them: ${data.tie.now || "see LOG"}`,
    cardText(room, room.me, 800),
    memory ? `MEMORY:\n${memory}` : "",
    `NOW: ${data.status.date} ${data.status.time}`,
    data.looks.owner || data.looks.lead ? `SEEN IN PICTURES: owner is ${str(data.looks.owner, 120) || "see above"}; lead is ${str(data.looks.lead, 120) || "see above"}` : "",
    `PHONE: ${deviceLabel(data.device.model)}${data.device.model === "letters" ? " (a world without phones: photos are small sketches)" : ""}`,
    `LANGUAGE of captions: ${settings.language === "ko" ? "Korean" : "the one this person types in below. When that is not Korean, give every photo \"tr\" too, a natural Korean translation of its caption"}. Folder names are in Korean.`,
    typed.length ? `HOW THEY TYPE:\n${typed.join("\n")}` : "",
    lead ? `LATEST WITH ${room.me.name}:\n${lead.lines.slice(-14).map((l) => `[${l.me ? person.name : l.who || lead.name}] ${l.text || "(a photo)"}`).join("\n").slice(0, 1800)}` : "",
    `ELSEWHERE ON THE PHONE: ${JSON.stringify({ calendar: data.calendar.map((x) => x.title), places: data.places.map((x) => x.name), pay: data.pay.map((x) => x.place), notes: data.notes.map((x) => x.title), apps: data.extra.map((x) => x.app), folders: data.albums }).slice(0, 1200)}`,
    `ALBUM NOW:\n${data.photos.map((p) => `- ${p.caption || "a picture from the chat"}${p.kind ? ` (${p.kind})` : ""}`).join("\n") || "empty"}`,
    pictures.length ? `PICTURES:\n${pictures.map((p) => `${p.id}: ${p.about}`).join("\n")}` : "",
    log ? `LOG of the story, oldest first:\n${log}` : "",
    `WANTED: ${want} new photos, at least ${Math.ceil(want * 0.6)} of them "own".`,
  ].filter(Boolean).join("\n\n");
}
const OLDER = `You write the OLDER part of one messenger thread on a character's private phone, what shows up when someone scrolls up past the top. Return one JSON object on one line and nothing else: {"lines":[{"me":true,"text":"","day":"12월 3일 수요일","time":"오후 3:12"}]}

- Everything you write was sent BEFORE the first line of THREAD. Never continue THREAD, never answer it, never repeat it. Nobody in your lines knows anything that happened later: no hint of what THREAD, MEMORY or LOG only reach afterwards.
- 18 to 26 lines over two to four earlier days, oldest first, and the last of them leads up to the first line of THREAD. At least one of those days is about nothing important.
- day is the date it was sent, on every line, the same day as the start of THREAD or earlier, never later. time is the clock time, also before THREAD when it is the same day.
- me:true is the phone's owner. Both sides type as they do in THREAD: length, spacing, punctuation, emoji habit, level of politeness. If the two were less close back then, let it show.
- Short, messy, real: errands, plans, jokes, a question left unanswered, a photo mentioned in words. Use what the card, MEMORY and LOG say happened before THREAD; never contradict them, and do not invent large facts.
- deleted:true on at most one line. In a group, who is the name of the one speaking; otherwise leave who out. Automatic senders (banks, deliveries) only send their notices.
- If these two cannot have written to each other before THREAD (they had only just met or swapped numbers), return {"lines":[],"first":true}.
- Nothing sexual, and no romance between a minor and an adult.
- LANGUAGE is the language of the lines. When they are not in Korean, each line also has "tr", a natural Korean translation.`;
function olderPrompt({ room, person, data, thread, log, memory, lore, start }) {
  const other = thread.group ? null : knownAs(thread.name, room);
  const say = (l) => `[${l.me ? person.name : l.who || thread.name}] ${l.deleted ? "(deleted) " : ""}${l.text || "(a photo)"}${l.time || l.day ? ` (${[l.day, l.time].filter(Boolean).join(" ")})` : ""}`;
  return [
    `PHONE OWNER: ${person.name}`,
    cardText(room, person, 3000),
    `THE OTHER LEAD: ${room.me.name}. Between the two of them now: ${data.tie.now || "see LOG"}`,
    `THREAD IS WITH: ${thread.name}${thread.group ? " (a group)" : " (the name as the owner saved it)"}${thread.lead ? `, who is ${room.me.name}` : ""}`,
    thread.lead ? cardText(room, room.me, 1500) : other?.card ? `WHO THAT IS:\n${cardText(room, other, 2500)}` : "",
    lore ? `LOREBOOK:\n${lore}` : "",
    memory ? `MEMORY:\n${memory}` : "",
    log ? `LOG of the story, later than what you write, for facts and tone only:\n${log}` : "",
    data.device.model === "letters" ? "This world has no phones: the lines are letters and notes, longer and fewer (6 to 10)." : "",
    `TODAY: ${data.status.date || dayText(new Date())}`,
    `LANGUAGE: ${settings.language === "ko" ? "Korean" : "the one this person uses in THREAD"}`,
    `THREAD, from its first line (${start}):\n${thread.lines.slice(0, 24).map(say).join("\n").slice(0, 3500)}`,
    `Now write what came before "${str(thread.lines[0]?.text, 60) || "(a photo)"}".`,
  ].filter(Boolean).join("\n\n");
}
const slyText = (sly) => sly.map((x) => `To ${x.to}: "${x.sent}"${x.got ? ` / they answered: "${x.got}"` : " / no answer"}`).join("\n");
function replyPrompt({ room, person, data, thread, log, now }) {
  const other = thread.group ? null : knownAs(thread.name, room);
  const from = thread.lines.findLastIndex((l) => !l.sly) + 1;
  const say = (l) => `[${l.me ? person.name : l.who || thread.name}] ${l.deleted ? "(deleted) " : ""}${l.text || "(a photo)"}${l.time ? ` ${l.time}` : ""}`;
  return [
    `PHONE OWNER: ${person.name}`,
    cardText(room, person, 2500),
    `THE OTHER LEAD: ${room.me.name}. Between the two of them: ${data.tie.now || "see LOG"}`,
    `THREAD IS WITH: ${thread.name}${thread.group ? " (a group)" : " (the name as the owner saved it)"}`,
    other?.card ? `WHO THAT IS:\n${cardText(room, other, 2500)}` : "",
    `NOW: ${data.status.date} ${now}`,
    `LANGUAGE: ${settings.language === "ko" ? "Korean" : "the one this person uses in THREAD"}`,
    log ? `LOG of the story, for background only:\n${log}` : "",
    `THREAD:\n${thread.lines.slice(0, from).slice(-30).map(say).join("\n")}`,
    `NEW LINES, typed by the intruder as ${person.name}:\n${thread.lines.slice(from).map((l) => l.text).join("\n")}`,
  ].filter(Boolean).join("\n\n");
}

const LANG_AUTO = `Korean, unless the log shows this character speaking another language. Then what they or their own people write or read (messages, drafts, notification and incoming texts, searches, page and video titles, posts, comments, recordings, notes, captions) is in that language, and every such object also carries "tr", a natural Korean translation of its text, q, title, body or caption; a draft uses "draftTr" and a note title "titleTr". Never leave foreign text without its translation. Everything else (app names, settings, saved names, calendar, alarms, places, payments, extra, tie) stays in Korean.`;

function buildPrompt({ room, person, log, memory, lore, scene, pictures, convos, earlier, device, setup, last, sly, language }, scale = 1) {
  const fill = (text) => String(text ?? "").replace(/\{\{char\}\}/gi, person.name).replace(/\{\{user\}\}/gi, room.me.name).replace(/\n{3,}/g, "\n\n").trim();
  const c = person.card ?? {};
  const ext = obj(c.extensions);
  const card = [c.description, c.personality && `Personality: ${c.personality}`, c.scenario && `Scenario: ${c.scenario}`, ext.backstory && `Backstory: ${ext.backstory}`, c.mes_example && `How they talk:\n${str(c.mes_example, 1200)}`]
    .filter(Boolean).map(fill).join("\n\n").slice(0, 4500 * scale);
  const me = [room.me.card.description, room.me.card.personality].filter((v) => typeof v === "string" && v).map(fill).join("\n").slice(0, 1200 * scale);
  const world = person.card ? "" : room.people.map((p) => fill(p.card.description).slice(0, 2500)).join("\n\n").slice(0, 3500 * scale);
  const others = room.people.filter((p) => p.name !== person.name).map((p) => p.name);
  const { wallpaper, ...shell } = device ?? {};
  const wall = wallpaper && JSON.stringify({ why: wallpaper.why, hide: wallpaper.hide, draw: wallpaper.draw || undefined });
  const now = new Date();
  const parts = [
    `PHONE OWNER: ${person.name}${person.card ? "" : " (a supporting character with no card: work out who they are from LOREBOOK, MEMORY, WORLD and the log, and keep it modest where those say nothing)"}`,
    `THE OTHER LEAD (the person secretly looking): ${room.me.name}`,
    others.length ? `OTHERS IN THE STORY: ${others.join(", ")}` : "",
    `LANGUAGE: ${language === "ko" ? "Korean only, no tr fields." : LANG_AUTO}`,
    `REAL DATE: ${dayText(now)} ${clockText(now)}. Use this date when neither the log nor SCENE NOW gives one.`,
    device ? `DEVICE: already decided, copy it as it is: ${JSON.stringify(shell)}` : "",
    wall ? `WALLPAPER LAST TIME: ${wall}. If things between the two have not changed since, repeat it and add "same":true to wallpaper; otherwise give a new one.` : "",
    pictures.length ? `PICTURES:\n${pictures.slice(0, scale < 1 ? 10 : 16).map((p) => `${p.id}: ${p.about}`).join("\n")}` : "",
    setup ? `SETUP LAST TIME: ${JSON.stringify(setup)}. Keep what still fits; change a setting only where what has happened since would make this person change it.` : "",
    card ? `CARD:\n${card}` : "",
    looksText(person.name, bodyOf(person.card, room.chatId), scale),
    lore ? `LOREBOOK:\n${fill(lore).slice(0, 5000 * scale)}` : "",
    scene ? `SCENE NOW:\n${scene}` : "",
    world ? `WORLD:\n${world}` : "",
    me ? `ABOUT ${room.me.name}:\n${me}` : "",
    looksText(room.me.name, bodyOf(room.me.card, room.chatId), scale),
    memory ? `MEMORY:\n${memory.slice(0, 2600 * scale)}` : "",
    earlier ? `EARLIER STORY, oldest first (another room of the same two, before or beside the LOG):\n${earlier.slice(-3000 * scale)}` : "",
    sly?.length ? `SENT BEHIND THE OWNER'S BACK (last time someone held this phone and wrote as the owner; by now the owner may have found the lines, or been asked about them. Let it show where it fits: a puzzled thread, a new pin, a changed setting, a note):\n${slyText(sly).slice(0, 900)}` : "",
    last ? `THE SAME PHONE WHEN IT WAS LAST SEEN (keep people, saved names, pin and habits; time has moved on, so add new things instead of repeating these): ${last}` : "",
  ].filter(Boolean).join("\n\n");
  // 콘보방 대화와 롤플레이 글이 남은 자리를 나눠 쓴다. 자리가 너무 좁으면 설정 글부터 줄인다.
  const left = PROMPT_LIMIT - SYSTEM.length - parts.length - 300;
  if (scale === 1 && left < 6500) return buildPrompt({ room, person, log, memory, lore, scene, pictures, convos, earlier, device, setup, last, sly, language }, 0.6);
  const share = convos.length ? Math.min(5200, left * 0.5) : 0;
  const real = convos.length
    ? `\n\nREAL CHATS:\n${convos.map((c, i) => convoText(c, room, share * (convos.length === 1 ? 1 : i ? 0.4 / (convos.length - 1) : 0.6))).join("\n\n")}`
    : "\n\nREAL CHATS: none.";
  const room4log = Math.max(2000, left - real.length);
  if (!log) return `${parts}${real}\n\nLOG: none. The real chats above are all that has happened; the phone is picked up right after the last of them.\n\nNow write the JSON for ${person.name}'s phone.`;
  return `${parts}${real}\n\nLOG, oldest first (the phone is picked up right after the last line):\n${log.slice(-room4log)}\n\nNow write the JSON for ${person.name}'s phone.`;
}

const lastSeen = (data) =>
  JSON.stringify({
    tie: data.tie.now || undefined,
    pin: data.lock.pin,
    hint: data.lock.hint,
    contacts: data.messages.map((t) => ({ name: t.name, lead: t.lead || undefined, last: t.real ? undefined : str(t.lines.at(-1)?.text, 40) })),
    notes: data.notes.map((x) => x.title),
    search: data.search.slice(0, 4).map((x) => x.q),
    videos: data.videos.history.slice(0, 3).map((x) => x.title),
    sns: data.sns.accounts.map((a) => ({ handle: a.handle, secret: a.secret || undefined, last: str(a.posts[0]?.text, 40) })),
    voice: data.voice.map((x) => x.title),
    albums: data.albums,
    subs: data.videos.subs,
    extra: data.extra.map((x) => x.app),
  }).slice(0, 1500);

/** 답이 중간에 끊겨도 앞에서 다 쓴 부분은 살린다. */
function parseLoose(text) {
  let body = String(text ?? "").replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  const start = body.indexOf("{");
  if (start < 0) throw new Error("AI가 알맞은 답을 보내지 않았어요");
  body = body.slice(start);
  const end = body.lastIndexOf("}");
  try {
    return JSON.parse(body.slice(0, end + 1));
  } catch {}
  const stack = [];
  let quoted = false;
  let safe = null;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (quoted) {
      if (ch === "\\") i++;
      else if (ch === '"') quoted = false;
      continue;
    }
    if (ch === '"') quoted = true;
    else if (ch === "{" || ch === "[") stack.push(ch === "{" ? "}" : "]");
    else if (ch === "}" || ch === "]") {
      stack.pop();
      safe = { at: i + 1, close: [...stack].reverse().join("") };
      if (!stack.length) break;
    }
  }
  if (!safe) throw new Error("AI의 답이 너무 일찍 끊겼어요");
  const cut = body.slice(0, safe.at).replace(/,\s*([}\]])/g, "$1");
  try {
    return JSON.parse(cut + safe.close);
  } catch {
    throw new Error("AI가 보낸 내용의 모양이 깨져 있어요");
  }
}

const cleanTone = (v, seed) => {
  const base = NAME_TONES[hash(seed) % NAME_TONES.length];
  return [hex(Array.isArray(v) ? v[0] : v, base)];
};
/** 그림에 넣기 어려운 태그만 뺀다. */
const decent = (tags, max = 700) => str(tags, max).split(",").filter((t) => !UNFIT.test(t)).join(",");
const cleanPicture = (raw, pictures) => {
  const who = /\bno humans\b/i.test(String(raw.draw ?? "")) ? [] : ["owner", "lead"].filter((w) => list(raw.who, 4).includes(w));
  return { img: pictures.find((p) => p.id === raw.pic)?.url ?? "", draw: UNFIT.test(String(raw.draw ?? "")) ? "" : str(raw.draw, 600), who, scene: who.length === 1 ? { owner: "me", lead: "you" }[who[0]] : "" };
};
function cleanDevice(raw, forced, pictures) {
  const d = obj(raw);
  const color = hex(d.color, "#2b2d33");
  const w = obj(d.wallpaper);
  return {
    model: forced || oneOf(d.model, DEVICE_KEYS, "galaxy"),
    why: str(d.why, 160),
    color,
    case: oneOf(d.case, CASES, "none"),
    caseColor: hex(d.caseColor, color),
    crack: d.crack === true,
    strap: str(d.strap, 24),
    dark: d.dark === true,
    wallpaper: { tone: cleanTone(w.tone, `${color}${d.why ?? ""}`), why: str(w.why, 120), hide: w.hide === true, same: w.same === true, ...cleanPicture(w, pictures) },
  };
}
function cleanSetup(raw) {
  const d = obj(raw);
  const pickOne = (key) => oneOf(d[key], Object.keys(SETUP[key]), Object.keys(SETUP[key])[key === "text" ? 1 : 0]);
  return { lock: pickOne("lock"), sound: pickOne("sound"), text: pickOne("text"), clockFont: pickOne("clockFont"), home: pickOne("home"), folderName: str(d.folderName, 16), dnd: d.dnd === true, preview: d.preview !== false, clock24: d.clock24 === true, badges: d.badges !== false, saver: d.saver === true, airplane: d.airplane === true };
}
/** 1에서 3으로 그으면 2를 지나가므로, 손으로 그린 길과 같아지게 가운데 점을 채운다. */
function patternPath(digits) {
  const out = [];
  for (const n of digits) {
    const last = out.at(-1);
    if (last) {
      const [r1, c1, r2, c2] = [Math.floor((last - 1) / 3), (last - 1) % 3, Math.floor((n - 1) / 3), (n - 1) % 3];
      const between = (r1 + r2) % 2 === 0 && (c1 + c2) % 2 === 0 ? ((r1 + r2) / 2) * 3 + (c1 + c2) / 2 + 1 : 0;
      if (between && !out.includes(between)) out.push(between);
    }
    if (!out.includes(n)) out.push(n);
  }
  return out;
}
const cleanPhoto = (x, pictures) => ({ kind: oneOf(x.kind, KINDS, ""), album: str(x.album, 24), tone: cleanTone(x.tone, x.caption), caption: str(x.caption, 100), tr: str(x.tr, 1500), time: str(x.time, 30), trash: x.trash === true, ...cleanPicture(x, pictures) });
/** 이야기 속 날짜가 휴대폰을 만든 날(now)과 다르면, 그날 나눈 말이 그 날짜에 오도록 모두 같은 만큼 옮긴다. */
function storyDays(date, now = Date.now()) {
  const today = date && dayOf(date);
  const on = (at) => {
    const ago = daysAgo(at, now);
    if (!today) return { ago, d: new Date(at), week: WEEKDAY[new Date(at).getDay()] };
    const d = new Date(new Date(now).getFullYear(), today.month - 1, today.day - ago);
    return { ago, d, week: WEEKDAY[today.week ? (((WEEKDAY.indexOf(today.week) - ago) % 7) + 7) % 7 : d.getDay()] };
  };
  return {
    dayAt: (at) => { const { d, week } = on(at); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${week}요일`; },
    timeAt: (at) => { const { ago, d } = on(at); return ago <= 0 ? clockText(new Date(at)) : ago === 1 ? "어제" : `${d.getMonth() + 1}월 ${d.getDate()}일`; },
  };
}
/** 콘보방의 진짜 대화를 메신저에 끼운다. AI는 저장한 이름, 고정, 안 읽은 수, 쓰다 만 글만 정한다. */
function putConvos(phone, rawThreads, convos, me) {
  const { dayAt, timeAt } = storyDays(phone.status.date);
  const made = new Map(list(rawThreads, 12).map((t) => [str(obj(t).real), obj(t)]));
  const real = convos.filter((c) => c.lines.length).map((c) => {
    const t = made.get(c.id) ?? (c.group ? {} : (list(rawThreads, 12).map(obj).find((x) => x.lead === true) ?? {}));
    const end = c.lines.at(-1);
    const gone = list(t.lines, 4).map(obj).filter((l) => l.me === true && l.deleted === true && str(l.text)).slice(0, 1).map((l) => ({ me: true, text: str(l.text, 600), tr: str(l.tr, 1500), time: "", deleted: true }));
    // 롤플 글 속에서 주고받은 문자는 콘보방에 없으므로 뒤에 잇는다.
    const told = list(t.lines, 12).map(obj).filter((l) => l.story === true && !l.deleted && str(l.text) && !c.lines.some((x) => x.text === str(l.text, 600))).slice(0, 8).map((l) => ({ me: l.me === true, who: l.me === true ? "" : me, text: str(l.text, 600), tr: str(l.tr, 1500), time: str(l.time, 24), deleted: false }));
    return {
      name: str(t.name, 40) || (c.group ? c.title : me) || "대화방", time: end.at ? timeAt(end.at) : "", unread: end.me ? 0 : clamp(Math.round(Number(t.unread) || 0), 0, 999),
      pinned: t.pinned === true, lead: !c.group, group: c.group, real: true, chat: c.chatId, draft: str(t.draft, 500), draftTr: str(t.draftTr, 1500),
      lines: [...c.lines.map(({ at, ...l }) => ({ ...l, day: at ? dayAt(at) : "" })), ...told, ...gone],
    };
  });
  if (!real.length) return;
  const lead = real.find((t) => t.lead);
  phone.messages = [...real, ...phone.messages.filter((t) => !t.real && !(lead && t.lead))];
  const calls = convos.flatMap((c) => c.calls.map(({ at, ...x }) => ({ name: real.find((t) => t.lead === !c.group)?.name ?? me, ...x, time: timeAt(at) })));
  if (calls.length) phone.calls = [...calls, ...phone.calls.filter((x) => x.name !== lead?.name)].slice(0, 10);
  // 콘보방에서 진짜로 주고받은 사진은 앨범에도 그대로 있다.
  const kept = new Set(phone.photos.map((p) => p.img).filter(Boolean));
  const tally = new Map();
  for (const p of phone.photos) if (p.album && ["got", "of", "together"].includes(p.kind)) tally.set(p.album, (tally.get(p.album) ?? 0) + 1);
  const home = [...tally].sort((a, b) => b[1] - a[1]).map(([name]) => name).find((name) => !phone.albums.some((a) => a.locked && a.name === name)) ?? "";
  for (const c of convos) {
    for (const l of c.lines.filter((x) => x.img && !kept.has(x.img)).slice(-8)) {
      kept.add(l.img);
      const got = !l.me && l.who === me;
      phone.photos.push({ scene: "", tone: cleanTone([], l.img), caption: "", tr: "", time: l.at ? timeAt(l.at) : "", trash: false, kind: got ? "got" : l.me && !c.group ? "sent" : "", album: got ? home : "", from: c.group ? c.title : "", chat: true, img: l.img, draw: "", who: [] });
    }
  }
}
function cleanPhone(raw, forced, pictures, convos = [], me = "") {
  const d = obj(raw);
  const tr = (o, key = "tr") => str(o?.[key], 1500);
  const items = (v, max, fn) => list(v, max).map((x) => fn(obj(x))).filter(Boolean);
  const status = obj(d.status);
  const lock = obj(d.lock);
  const setup = cleanSetup(d.setup);
  const device = cleanDevice(d.device, forced, pictures);
  let pin = str(lock.pin).replace(/\D/g, "");
  // 아이폰에는 패턴 잠금이 없고, 홈버튼 아이폰에는 얼굴 인식이 없다.
  if ((setup.lock === "pattern" && MAKER[device.model] === "iphone") || (setup.lock === "face" && device.model === "home")) {
    setup.lock = "pin";
    pin = pin.slice(0, 4);
  }
  const pinOk = setup.lock === "pattern" ? /^[1-9]{4,9}$/.test(pin) : /^\d{4}$/.test(pin);
  if (!pinOk) setup.lock = "none";
  const incoming = obj(d.incoming);
  const music = obj(d.music);
  const messages = items(d.messages, 9, (t) => {
    const lines = items(t.lines, 16, (l) => (str(l.text, 600) ? { me: l.me === true, text: str(l.text, 600), tr: tr(l), time: str(l.time, 24), deleted: l.deleted === true } : null));
    const name = str(t.name, 40);
    if (str(t.real) || !name || (!lines.length && !str(t.draft))) return null;
    return { name, time: str(t.time, 24), unread: clamp(Math.round(Number(t.unread) || 0), 0, 999), pinned: t.pinned === true, lead: t.lead === true, draft: str(t.draft, 500), draftTr: tr(t, "draftTr"), lines };
  });
  const web = obj(d.web);
  const sns = obj(d.sns);
  const videos = obj(d.videos);
  const page1 = (x) => (str(x.title) ? { title: str(x.title, 140), site: str(x.site, 40), tr: tr(x), time: str(x.time, 24), n: clamp(Math.round(Number(x.n) || 1), 1, 999), secret: x.secret === true } : null);
  const video = (x) => (str(x.title) ? { title: str(x.title, 140), channel: str(x.channel, 40), tr: tr(x), length: str(x.length, 10), time: str(x.time, 24), seen: clamp(Math.round(Number(x.seen ?? 100) || 0), 0, 100), n: clamp(Math.round(Number(x.n) || 1), 1, 999) } : null);
  const phone = {
    tie: { now: str(obj(d.tie).now, 80), hidden: str(obj(d.tie).hidden, 200) },
    device,
    looks: { owner: decent(obj(d.looks).owner), lead: decent(obj(d.looks).lead) },
    setup,
    settings: items(d.settings, 10, (x) => (str(x.name) ? { name: str(x.name, 40), value: str(x.value, 60), tr: tr(x) } : null)),
    status: { time: /^\d{1,2}:\d{2}$/.test(str(status.time)) ? str(status.time) : "23:41", date: str(status.date, 30), battery: clamp(Math.round(Number(status.battery) || 57), 1, 100) },
    lock: { pin: pinOk ? pin : "", hint: str(lock.hint, 60) },
    notifications: items(d.notifications, 4, (x) => (str(x.text) ? { from: str(x.from, 40), text: str(x.text, 160), tr: tr(x), time: str(x.time, 24) } : null)),
    incoming: str(incoming.text) && str(incoming.from) ? { from: str(incoming.from, 40), text: str(incoming.text, 300), tr: tr(incoming) } : null,
    messages,
    calls: items(d.calls, 10, (x) => (str(x.name) ? { name: str(x.name, 40), kind: oneOf(x.kind, ["out", "in", "missed", "cancelled"], "in"), time: str(x.time, 24), length: str(x.length, 24) } : null)),
    search: items(d.search, 14, (x) => (str(x.q) ? { q: str(x.q, 140), tr: tr(x), time: str(x.time, 24) } : null)),
    web: { visits: items(web.visits, 14, page1), tabs: items(web.tabs, 7, page1), marks: items(web.marks, 7, page1) },
    videos: { history: items(videos.history, 12, video), subs: list(videos.subs, 8).map((x) => str(x, 30)).filter(Boolean), later: items(videos.later, 5, video) },
    notes: items(d.notes, 8, (x) => (str(x.title) || str(x.body) ? { title: str(x.title, 80) || str(x.body, 24), body: str(x.body, 1500), tr: tr(x), titleTr: tr(x, "titleTr"), time: str(x.time, 30), locked: x.locked === true } : null)),
    photos: items(d.photos, PHOTO_MAX, (x) => cleanPhoto(x, pictures)),
    albums: items(d.albums, 5, (x) => (str(x.name) ? { name: str(x.name, 24), locked: x.locked === true } : null)),
    calendar: items(d.calendar, 8, (x) => (str(x.title) ? { date: str(x.date, 24), title: str(x.title, 80), memo: str(x.memo, 160), tr: tr(x) } : null)),
    music: { playlist: str(music.playlist, 60), tracks: items(music.tracks, 8, (x) => (str(x.title) ? { title: str(x.title, 80), artist: str(x.artist, 60) } : null)) },
    pay: items(d.pay, 9, (x) => (str(x.place) ? { place: str(x.place, 60), amount: str(x.amount, 30), time: str(x.time, 24) } : null)),
    alarms: items(d.alarms, 7, (x) => (str(x.time) ? { time: str(x.time, 16), label: str(x.label, 60), tr: tr(x), on: x.on !== false } : null)),
    places: items(d.places, 8, (x) => (str(x.name) ? { name: str(x.name, 60), note: str(x.note, 120), tr: tr(x), time: str(x.time, 24) } : null)),
    sns: {
      accounts: items(sns.accounts, 2, (a) => {
        const handle = str(a.handle, 30).replace(/^@+/, "").replace(/\s+/g, "_");
        if (!handle) return null;
        const posts = items(a.posts, 8, (p) => {
          const at = Math.round(Number(p.photo) || 0) - 1;
          const photo = at >= 0 && at < list(d.photos, PHOTO_MAX).length ? at : -1;
          if (!str(p.text) && photo < 0) return null;
          return { text: str(p.text, 600), tr: tr(p), time: str(p.time, 24), likes: clamp(Math.round(Number(p.likes) || 0), 0, 9_999_999), photo, comments: items(p.comments, 5, (c) => (str(c.text) ? { name: str(c.name, 30), text: str(c.text, 200), tr: tr(c) } : null)) };
        });
        return { handle, name: str(a.name, 40), bio: str(a.bio, 120), tr: tr(a), secret: a.secret === true, followers: clamp(Math.round(Number(a.followers) || 0), 0, 99_999_999), following: clamp(Math.round(Number(a.following) || 0), 0, 99_999), posts };
      }).sort((a, b) => Number(a.secret) - Number(b.secret)),
      liked: items(sns.liked, 6, (x) => (str(x.text) ? { name: str(x.name, 40), text: str(x.text, 200), tr: tr(x), time: str(x.time, 24) } : null)),
      visited: items(sns.visited, 8, (x) => (str(x.name) ? { name: str(x.name, 40), time: str(x.time, 24), n: clamp(Math.round(Number(x.n) || 1), 1, 999) } : null)),
    },
    voice: items(d.voice, 4, (x) => (str(x.body) ? { title: str(x.title, 60) || "새로운 녹음", titleTr: tr(x, "titleTr"), time: str(x.time, 24), length: /^\d{1,2}:\d{2}$/.test(str(x.length)) ? str(x.length) : "0:34", to: str(x.to, 40), body: str(x.body, 1200), tr: tr(x) } : null)),
    sly: [],
    usage: items(d.usage, 6, (x) => (str(x.app) ? { app: str(x.app, 30), time: str(x.time, 20) } : null)),
    extra: items(d.extra, 5, (x) => {
      const rows = items(x.items, 8, (i) => (str(i.title) ? { title: str(i.title, 100), sub: str(i.sub, 120), body: str(i.body, 1200), tr: tr(i) } : null));
      return str(x.app) && rows.length ? { app: str(x.app, 20), glyph: oneOf(x.glyph, EXTRA_GLYPHS, "star"), color: hex(x.color, toneOf(x.app)), items: rows } : null;
    }),
  };
  const used = new Set();
  for (const p of phone.photos) {
    if (used.has(p.img)) p.img = "";
    else if (p.img) used.add(p.img);
  }
  putConvos(phone, d.messages, convos, me);
  if (phone.device.model === "letters") Object.assign(phone, { web: BLANK.web, videos: BLANK.videos, sns: BLANK.sns, voice: [] });
  if (!phone.messages.length && !phone.notes.length && !phone.search.length) throw new Error("AI가 빈 휴대폰을 보냈어요");
  return phone;
}

let running = null;
const runs = new Set();
async function ask(connectionId, user, { system = SYSTEM, max = MAX_OUTPUT, side = false, signal } = {}) {
  const runId = `phone-${uid()}`;
  const controller = new AbortController();
  const run = { stopped: false, late: false };
  run.stop = () => {
    run.stopped = true;
    controller.abort();
    void api("/generate/raw/abort", { method: "POST", body: JSON.stringify({ runId }) }).catch(() => {});
  };
  runs.add(run);
  signal?.addEventListener("abort", run.stop, { once: true });
  if (!side) running = run;
  const timer = marinara.setTimeout(() => {
    run.late = true;
    run.stop();
  }, ASK_TIMEOUT);
  try {
    const res = await api("/generate/raw", {
      method: "POST",
      signal: controller.signal,
      body: JSON.stringify({ connectionId, runId, streaming: false, parameters: { maxTokens: max }, messages: [{ role: "system", content: system }, { role: "user", content: user }] }),
    });
    if (res?.aborted) throw new Error("멈췄어요");
    return String(res?.content ?? "");
  } catch (e) {
    if (run.late) throw new Error("답이 너무 오래 걸려서 멈췄어요. 시작 화면에서 더 빠른 연결을 골라 보세요");
    if (run.stopped) throw Object.assign(new Error("멈췄어요"), { quiet: true });
    throw e instanceof TypeError ? new Error("마리나라와 연결이 끊겼어요. 다른 앱으로 나가 있으면 끊길 수 있어요") : e;
  } finally {
    marinara.clearTimeout(timer);
    runs.delete(run);
    if (running === run) running = null;
  }
}

// ---------- 저장 ----------
const DEFAULTS = { connectionId: "", imageId: "", language: "auto", showTr: true, paint: true, paintShots: true, convos: {}, stories: {} };
let saved = {}; // 휴대폰 창을 열 때 읽는다. 마리나라를 켤 때는 아무것도 읽지 않는다.
const settings = { ...DEFAULTS };
// 유튜브와 인터넷이 없던 때 저장한 휴대폰도 열리게 빈 자리를 채운다.
const BLANK = { tie: { now: "", hidden: "" }, web: { visits: [], tabs: [], marks: [] }, videos: { history: [], subs: [], later: [] }, sns: { accounts: [], liked: [], visited: [] }, voice: [], sly: [], albums: [] };
const PEEK = "peek:"; // 휴대폰마다 따로 저장해서, 하나가 바뀌면 그것만 보낸다.
const peeksOf = () =>
  Object.entries(saved).filter(([key, p]) => key.startsWith(PEEK) && p).map(([, p]) => ({ ...p, data: { ...BLANK, ...p.data } })).sort((a, b) => b.at - a.at);
/** 고급폰이 아이폰뿐이던 때(0.7.0까지) 고른 아이폰은 다음에 새로 볼 때 인물에 맞게 다시 고른다. */
const settled = (p) => Boolean(p && (p.fit || p.data.device.model !== "slab"));
const personPeeks = (chatId, key) => peeksOf().filter((p) => p.chatId === chatId && p.key === key);
let saving = Promise.resolve();
/** 저장은 차례로 하나씩 한다. 답에 저장된 것 전부가 오므로 따로 다시 읽지 않는다. */
function store(make) {
  const job = saving.then(async () => {
    const patch = make();
    if (patch) saved = await marinara.storage.patch(patch);
  });
  saving = job.catch((e) => marinara.log.warn("저장 실패", e));
  return job;
}
async function readSaved() {
  await saving;
  saved = await marinara.storage.get().catch(() => saved);
  Object.assign(settings, DEFAULTS, obj(saved.settings));
  casts = obj(saved.cast);
}
const saveSettings = () => void store(() => ({ settings })).catch(() => {});
const waiting = new Map();
/** 이미 저장된 휴대폰을 고친다. 차례를 기다리는 동안 또 바뀌면 한 번에 저장하고, 그사이 지웠으면 되살리지 않는다. */
function savePeek(peek) {
  const queued = waiting.has(peek.id);
  waiting.set(peek.id, peek);
  if (queued) return;
  store(() => {
    const { paintError, ...now } = waiting.get(peek.id);
    waiting.delete(peek.id);
    return saved[PEEK + peek.id] && { [PEEK + peek.id]: now };
  }).catch(() => {});
}
const forgetPeek = (id) => store(() => ({ [PEEK + id]: null }));
/** 새 휴대폰을 넣고, 한 사람당 개수와 전체 크기를 넘으면 오래된 것부터 지운다. */
const keepPeek = (peek) =>
  store(() => {
    const size = (p) => new Blob([JSON.stringify(p)]).size;
    const all = peeksOf();
    const gone = new Set(all.filter((p) => p.chatId === peek.chatId && p.key === peek.key).slice(KEEP_PER_PERSON - 1));
    const left = all.filter((p) => !gone.has(p));
    let total = left.reduce((n, p) => n + size(p), size(peek));
    while (left.length && total > KEEP_BYTES) {
      const old = left.pop();
      gone.add(old);
      total -= size(old);
    }
    return { [PEEK + peek.id]: peek, ...Object.fromEntries([...gone].map((p) => [PEEK + p.id, null])) };
  });

// ---------- 그림 뽑기 ----------
const joinTags = (...parts) => parts.map((p) => str(p, 4000).replace(/^[,\s]+|[,\s]+$/g, "")).filter(Boolean).join(", ");
const PAINT_NAME = "phone-peek";
function paintBody(art, prompt, cast, [width, height] = SHAPES.tall) {
  // 인물 칸이 따로 없는 그림 AI에는 한 글로 보낸다. 둘이면 태그가 섞이지 않게 줄을 나눈다.
  const inline = art.separate !== false || !cast.length ? "" : cast.length === 1 ? `, ${cast[0].prompt}` : cast.map((c) => `\n${c.name}'s Appearance: ${c.prompt}`).join("");
  const full = joinTags(art.positive, prompt) + inline;
  return {
    connectionId: art.connectionId, purpose: "avatar", name: PAINT_NAME, appearance: full, width, height,
    promptOverrides: [{ id: `avatar:${PAINT_NAME}`, prompt: full, negativePrompt: joinTags(art.negative, "nsfw, nude, text, watermark, signature, speech bubble, phone screenshot, user interface") }],
    // NovelAI의 인물 칸은 숫자 없이 girl, boy로 시작한다.
    ...(art.separate !== false && cast.length ? { characterPrompts: cast.map((c) => ({ ...c, prompt: c.prompt.replace(/(^|, )1(boy|girl|other)(?=,|$)/i, "$1$2") })) } : {}),
  };
}
/** 이 방의 삽화가 쓰는 연결과 그림체. 미리보기만 부르므로 돈이 들지 않는다. */
async function artOf(here) {
  const preview = await api(`/gallery/${encodeURIComponent(here.chatId)}/generate-image/preview`, { method: "POST", body: JSON.stringify({ items: [{ id: "phone", title: "phone", prompt: "phone photo" }] }) }).catch(() => null);
  const connectionId = settings.imageId || preview?.connection?.id || (await apiList("/connections")).find((c) => c?.provider === "image_generation")?.id;
  if (!connectionId) throw new Error("마리나라에 그림 연결이 없어요");
  const ui = await api("/app-settings/ui").then((r) => obj(cardOf({ data: r?.value })), () => ({}));
  const style = list(obj(ui.imageStyleProfiles).profiles, 200).find((p) => p?.id === preview?.styleProfile?.id) ?? {};
  const art = { connectionId, positive: joinTags(style.positiveTags, style.styleText), negative: str(style.negativeTags, 3000) };
  const probe = await api("/characters/avatar-generation/preview", { method: "POST", body: JSON.stringify(paintBody(art, "1girl", [{ name: "probe", prompt: "1girl", position: { x: 0.5, y: 0.5 } }])) }).catch(() => null);
  return { ...art, separate: (probe?.items?.[0]?.characterPrompts?.length ?? 0) > 0 };
}
const WEAR = /\b(clothes|clothing|outfit|shirt|t-shirt|blouse|suit|jacket|coat|blazer|hoodie|sweater|cardigan|vest|dress|skirt|pants|trousers|jeans|shorts|uniform|apron|necktie|tie|scarf|gloves|hat|cap|beanie|boots|shoes|sneakers|heels|socks|stockings|pajamas|robe|kimono|hanbok|armor|cloak|cape|turtleneck|collared|sleeves)\b/i;
const tagList = (tags) => tags.split(",").map((t) => t.trim()).filter(Boolean);
const LOOKS = `You turn written descriptions of characters into image tags. Return one JSON object on one line and nothing else: {"owner":"","lead":""}
- Each value is one line of Danbooru-style tags: lowercase English, comma separated. Start with 1boy, 1girl or 1other, then age, build, hair (length, style, colour), eyes, skin, face, marks, then the clothes they usually wear.
- Put in every visible trait the description states, 12 to 30 tags. Never guess, never change a colour or a length, never add what it does not say. Leave out personality, actions, places, underwear and anything sexual.
- Leave a value empty when there is nothing about that person.`;
/** 카드의 외모 글이 태그에 아직 안 담겼으면(옛 휴대폰이거나 카드를 고쳤으면) AI에게 한 번만 옮겨 받아 둔다. */
async function refreshLooks(mine, here, cards, bodies, need, signal) {
  const { looks } = mine.data;
  const from = bodies.map((b) => hash(b.prose));
  const about = cards.map((c, i) => bodies[i].prose || (looks[WHO[i]] ? "" : str(c?.description, 2500)));
  const stale = WHO.some((w, i) => need.includes(w) && about[i] && !(enough(bodies[i].tags) && WEAR.test(bodies[i].tags)) && (!looks[w] || (bodies[i].prose && looks.from?.[i] !== from[i])));
  if (!stale) return;
  const connectionId = writerId(here);
  if (!connectionId) throw new Error("생김새를 읽을 AI 연결이 없어요");
  const raw = obj(parseLoose(await ask(connectionId, WHO.map((w, i) => `${w.toUpperCase()}:\n${about[i] || "(nothing)"}`).join("\n\n"), { system: LOOKS, max: 6000, side: true, signal })));
  for (const w of WHO) looks[w] = decent(raw[w]) || looks[w];
  looks.from = from;
  void savePeek(mine);
}
const WHO = ["owner", "lead"];
/** 로라 이름 하나만 적어 둔 태그로는 생김새를 알 수 없다. */
const enough = (tags) => tagList(tags).length >= 5;
/** 사진 설명을 그림 주문으로 바꾼다. 누가 어디까지 보이는지, 무엇을 하는지, 그때 무엇을 입었는지가 여기서 정해진다. 한 번 부를 때 아직 안 정한 사진을 모두 받아 둔다. */
async function planShots(mine, here, base, cards, bodies, item, signal) {
  const { data } = mine, wall = data.device.wallpaper;
  const connectionId = writerId(here);
  if (!connectionId) throw new Error("사진 장면을 정할 AI 연결이 없어요");
  const items = [item, ...[wall, ...data.photos].filter((p) => p !== item && p.draw && !p.shot && (!p.img || p.made))].slice(0, 26);
  const log = base.talk ? "" : await recentLog(base, 6000).catch(() => "");
  const raw = obj(parseLoose(await ask(connectionId, shotPrompt({ mine, base, cards, bodies, items, log, memory: memoryOf(base, mine.name).slice(0, 1800) }), { system: SHOTS, max: 14_000, side: true, signal })));
  for (const x of list(raw.shots, 40).map(obj)) {
    const p = items[Number(x.n) - 1], scene = decent(x.scene, 500);
    if (!p || !scene) continue;
    const empty = /\bno humans\b/i.test(scene);
    const part = (w) => {
      const { does, wears, at } = obj(x[w]);
      return !empty && str(does) ? { does: decent(does, 300), wears: decent(wears, 240), at: [0, 1].map((k) => clamp(Number(list(at, 2)[k] ?? 0.5) || 0.5, 0.1, 0.9)) } : null;
    };
    p.shot = { shape: p === wall ? "tall" : oneOf(x.shape, Object.keys(SHAPES), "tall"), scene, owner: part("owner"), lead: part("lead") };
    // 둘이 찍은 사진인데 한 사람이 빠져 왔으면 채운다.
    if (p.kind === "together" && !empty) WHO.forEach((w, i) => (p.shot[w] ??= { does: "", wears: "", at: [p.shot[WHO[1 - i]]?.at[0] > 0.5 ? 0.3 : 0.7, 0.5] }));
  }
  if (!item.shot) throw new Error("AI가 사진 장면을 보내지 않았어요");
  void savePeek(mine);
  showPaint(mine);
}
const HEADS = /^(\d+)\+?\s*(boy|girl|other|male|female|man|woman|men|women)s?$/i;
/** 사람 수 태그가 말하는 성별. 1male처럼 적은 것도 알아본다. */
const sexOf = (tag) => {
  const x = HEADS.exec(tag)?.[2]?.toLowerCase();
  return x && ({ male: "boy", man: "boy", men: "boy", female: "girl", woman: "girl", women: "girl" }[x] ?? x);
};
const LOOK = /\b(black|white|grey|gray|silver|brown|blonde?|red|orange|pink|purple|blue|green|yellow|golden|amber|dark|light|long|short|medium|curly|wavy|straight)\b.*\b(hair|eyes)\b/i;
const COLORS = /\b(black|white|gr[ae]y|silver|brown|blonde?|red|orange|pink|purple|blue|green|yellow|golden|amber)\b/gi;
/** 카드에 적힌 자세, 구도, 배경. 사진마다 다르므로 사진 글을 따른다. */
const POSE = /^(solo|standing|sitting|lying|full body|upper body|lower body|cowboy shot|portrait|close-up|looking at viewer|facing viewer|from (front|side|behind|above|below)|crossed arms|arms crossed|hands? in pockets?|.*\bbackground|character sheet|reference sheet|multiple views)$/i;
const UNSEEN = /\b(closed eyes|eyes closed|sleeping|asleep|from behind|facing away|(head|face) out of frame)\b/i;
const LOWER = /\b(pants|trousers|slacks|jeans|shorts|skirt|boots|shoes|sneakers|heels|socks|stockings)\b/i;
/** 두 사람만 있는 사진이면 사람 수와 성별을 카드에 맞추고, 사진 글에 끼어든 머리·눈 색을 뺀다. */
function sceneTags(scene, cast) {
  const tags = tagList(scene);
  // 2boys와 1boy를 같이 적기도 하므로 성별마다 큰 수만 센다.
  const heads = ["boy", "girl", "other"].reduce((n, x) => n + Math.max(0, ...tags.filter((t) => sexOf(t) === x).map((t) => Number(HEADS.exec(t)[1]))), 0);
  const sexes = cast.map((c) => tagList(c.prompt).map(sexOf).find(Boolean));
  if (!cast.length || heads > cast.length || sexes.some((x) => !x) || /\b(people|group|crowd|multiple|friends|family)\b/i.test(scene)) return scene;
  const count = ["boy", "girl", "other"].map((x) => [x, sexes.filter((y) => y === x).length]).filter(([, n]) => n).map(([x, n]) => `${n}${x}${n > 1 ? "s" : ""}`);
  return [...count, ...(cast.length === 1 ? ["solo"] : []), ...tags.filter((t) => !HEADS.test(t) && !LOOK.test(t) && !/^solo$/i.test(t))].join(", ");
}
/** 한 사람의 그림 태그. 하는 일은 사진에서, 생김새는 카드에서 온다. 감은 눈이나 안 보이는 얼굴에는 눈 태그를, 가까이 찍은 사진에는 바지와 신발을 빼야 그 장면대로 나온다. */
function bodyTags(tags, looks, part, scene) {
  const own = tagList(decent(tags, 1500)), read = tagList(decent(looks));
  const sex = [...own, ...read].map(sexOf).find(Boolean);
  const body = [...own, ...(enough(tags) ? [] : read.filter((t) => !own.includes(t)))].filter((t) => !WEAR.test(t) && !HEADS.test(t) && !POSE.test(t) && !(UNSEEN.test(part.does) && /\b(eyes?|eyelashes)\b/i.test(t)));
  const near = /\b(close-up|upper body|portrait|selfie|face)\b/i.test(scene) && !/\bfull body\b/i.test(scene);
  const usual = own.some((t) => WEAR.test(t)) ? own : read;
  const worn = (part.wears ? tagList(part.wears) : usual.filter((t) => WEAR.test(t))).filter((t) => !near || !LOWER.test(t));
  return [...(sex ? [`1${sex}`] : []), ...tagList(part.does).filter((t) => !HEADS.test(t)), ...body, ...worn].join(", ");
}
/** 머리와 눈의 색. 둘이 나오는 그림에서 서로의 색이 옮지 않게 상대의 색을 빼 달라고 적는다. */
const huesOf = (prompt) => tagList(prompt).filter((t) => !t.startsWith("-")).flatMap((t) => {
  const part = /\b(hair|eyes)\b/i.exec(t)?.[1].toLowerCase();
  return part ? [...t.matchAll(COLORS)].map((m) => `${m[0].toLowerCase()} ${part}`) : [];
});
async function castOf(here, mine, item, signal) {
  const base = await storyOf(here, mine.key, mine.name);
  const cards = [here.people.find((p) => p.key === mine.key)?.card ?? null, base.me.card];
  const bodies = cards.map((c) => bodyOf(c, here.chatId, base.chatId));
  if (!item.shot) await planShots(mine, here, base, cards, bodies, item, signal);
  const { shot } = item;
  const seen = WHO.filter((w) => shot[w]);
  if (!seen.length) return [];
  signal.throwIfAborted();
  await refreshLooks(mine, here, cards, bodies, seen, signal);
  const looks = WHO.map((w, i) => (enough(bodies[i].tags) ? bodies[i].tags : `${bodies[i].tags}, ${mine.data.looks[w]}`));
  return seen.map((w) => {
    const i = WHO.indexOf(w), mineHues = huesOf(looks[i]);
    const others = seen.length > 1 ? [...new Set(huesOf(looks[1 - i]))].filter((x) => !mineHues.includes(x)) : [];
    return { name: i ? base.me.name : mine.name, prompt: bodyTags(bodies[i].tags, mine.data.looks[w], shot[w], shot.scene), negativePrompt: others.join(", "), position: { x: shot[w].at[0], y: shot[w].at[1] } };
  });
}
async function drawPicture(here, mine, item, signal) {
  const cast = await castOf(here, mine, item, signal);
  signal.throwIfAborted();
  const art = await artOf(here);
  const scene = sceneTags(item.shot.scene, cast), size = SHAPES[item.shot.shape];
  const body = paintBody(art, scene, cast, size);
  const res = await api("/characters/avatar-generation", { method: "POST", signal, body: JSON.stringify(body) });
  const [, type, data] = /^data:(image\/[\w.+-]+);base64,(.+)$/s.exec(String(res?.image ?? "")) ?? [];
  if (!data) throw new Error("그림이 아닌 답이 왔어요");
  const form = new FormData();
  for (const [k, v] of Object.entries({ prompt: joinTags(scene, ...cast.map((c) => c.prompt)), provider: res.provider ?? "", model: res.model ?? "", width: res.width ?? size[0], height: res.height ?? size[1] })) form.append(k, String(v));
  form.append("file", new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], { type }), `phone.${{ "image/jpeg": "jpg", "image/webp": "webp" }[type] ?? "png"}`);
  const saved = await api(`/gallery/${encodeURIComponent(here.chatId)}/upload`, { method: "POST", body: form });
  return picture(saved?.url);
}

let painting = null; // 지금 그리는 일 { item, left, stop(), stopped }
/** 하나씩 차례로 그린다. 휴대폰을 내려놓아도 끝까지 그려서 저장한다. */
async function paint(items, mine = peek, here = room) {
  if (painting || !items.length) return;
  const controller = new AbortController();
  const job = { mine, item: null, left: items.length, stopped: false, stop: () => { job.stopped = true; controller.abort(); } };
  painting = job;
  mine.paintError = "";
  if (ui && peek === mine) ui.restPaint = false;
  try {
    for (const item of items) {
      if (job.stopped) break;
      job.item = item;
      showPaint(mine);
      item.img = await drawPicture(here, mine, item, controller.signal);
      item.made = true;
      job.left--;
      void savePeek(mine);
    }
  } catch (e) {
    if (!job.stopped) {
      mine.paintError = `그림을 뽑지 못했어요. ${e.message}`;
      marinara.log.warn(e);
    }
  } finally {
    painting = null;
    if (ui && peek === mine && job.left > 0) ui.restPaint = true;
    showPaint(mine);
  }
}
/** 그림 상태가 바뀌었을 때, 읽던 글의 위치를 흐트러뜨리지 않고 화면을 고친다. */
function showPaint(mine) {
  if (root.hidden || peek !== mine || !ui) return;
  applyWall();
  const view = top()?.view;
  if (!ui.unlocked ? !ui.pad : !view || ["photo", "photos", "album", "sns", "settings"].includes(view)) draw();
  showTitle();
}
function paintButton(items, label) {
  const todo = items.filter((x) => x.draw);
  if (!todo.length) return null;
  const busy = painting && todo.includes(painting.item);
  return h("button", { type: "button", class: "pp-paint", disabled: Boolean(painting) && !busy, onclick: () => (busy ? painting.stop() : void paint(todo)) }, busy ? `${painting.item.shot ? "그리는" : "장면을 정하는"} 중… 눌러서 그만두기${painting.left > 1 ? ` (${painting.left}장 남음)` : ""}` : label);
}

/** 콘보방에서 열었으면 설정, 기억, 롤플 글은 이어진 롤플방 것을 본다. */
async function storyOf(here, key, name) {
  const other = here.talk ? chooseStory(here, key, name) : null;
  const tale = other && (await readRoom(other.id, here.convos).catch(() => null));
  return tale ? { ...tale, me: here.personaId || here.as ? here.me : tale.me } : here;
}

// ---------- 앨범 채우기 ----------
const fills = new Map(); // 앨범을 채우는 중이거나 실패한 휴대폰 { mine, busy, error }
const albumLacks = (data) => Math.max(0, (data.device.model === "letters" ? 5 : ALBUM_MIN) - data.photos.filter((p) => !p.chat && !p.trash).length);
/** 앨범에 주인이 찍은 사진이 모자라면 AI를 한 번 더 불러 사진만 채운다. 휴대폰을 내려놓아도 끝까지 채워서 저장한다. */
async function fillAlbum(mine, here, owner) {
  if (fills.get(mine.id)?.busy) return;
  const job = { mine, busy: true, error: "" };
  fills.set(mine.id, job);
  showAlbum(mine);
  try {
    const { data, key, name } = mine;
    const connectionId = writerId(here);
    if (!connectionId) throw new Error("방에 정해 둔 연결이 없어요");
    const base = await storyOf(here, key, name);
    const there = new Set(data.photos.map((p) => p.img).filter(Boolean));
    const [log, lore, pictures] = await Promise.all([
      base.talk ? "" : recentLog(base, 6000).catch(() => ""),
      owner.card ? "" : loreOf(base, name, 3000),
      picturesOf([base.chatId, here.chatId, ...chooseConvos(here, key, name).map((c) => c.id)], [], [...there, data.device.wallpaper.img].filter(Boolean)),
    ]);
    const want = clamp(18 - data.photos.filter((p) => !p.chat).length, 8, 18);
    const raw = obj(parseLoose(await ask(connectionId, albumPrompt({ room: base, person: owner, data, log, lore, memory: memoryOf(base, name).slice(0, 1800), pictures, want }), { system: ALBUM, max: 12_000, side: true })));
    const fresh = [];
    for (const p of list(raw.photos, want + 4).map((x) => cleanPhoto(obj(x), pictures))) {
      if (p.img && there.has(p.img)) p.img = "";
      if (p.img) there.add(p.img);
      if (p.img || p.caption || p.draw) fresh.push(p);
    }
    if (!fresh.length) throw new Error("AI가 사진을 보내지 않았어요");
    data.photos.push(...fresh);
    for (const x of list(raw.albums, 5).map(obj)) if (str(x.name) && data.albums.length < 6 && !data.albums.some((a) => a.name === str(x.name, 24))) data.albums.push({ name: str(x.name, 24), locked: x.locked === true });
    fills.delete(mine.id);
    savePeek(mine);
  } catch (e) {
    if (!e.quiet) marinara.log.warn(e);
    Object.assign(job, { busy: false, error: e.quiet ? "" : `사진을 더 넣지 못했어요. ${e.message}` });
  }
  showAlbum(mine);
}
function showAlbum(mine) {
  if (!root.hidden && peek === mine && ui?.unlocked && ["photos", "album"].includes(top()?.view)) draw();
}
/** 앨범이 허전할 때 사진첩 아래에 붙는 단추 */
function fillButton() {
  const job = fills.get(peek.id);
  const thing = isLetters() ? "그림" : "사진";
  if (job?.busy) return h("p", { class: "pp-empty", role: "status" }, `${thing}을 더 찾는 중…`);
  if (!albumLacks(peek.data)) return null;
  return [
    job?.error && h("p", { class: "pp-empty", role: "alert" }, job.error),
    h("button", { type: "button", class: "pp-paint", onclick: () => void fillAlbum(peek, room, person) }, `${josa(peek.name, "이", "가")} ${isLetters() ? "그린" : "찍은"} ${thing} 더 넣기 (AI 1번)`),
  ];
}

// ---------- 창 ----------
const launcher = h("button", { class: "pp-launcher", type: "button", title: "휴대폰 훔쳐보기", hidden: true }, "휴대폰");
const stage = h("div", { class: "pp-stage" });
const topTitle = h("span", { class: "pp-top-title" });
const topActions = h("div", { class: "pp-top-actions" });
const root = h("div", { class: "pp-root", role: "dialog", "aria-label": "캐릭터 휴대폰 훔쳐보기", hidden: true }, h("header", { class: "pp-top" }, topTitle, topActions), stage);
const notice = h("div", { class: "pp-notice", role: "status", hidden: true });
document.body.append(launcher, root, notice);

/** 창을 화이트 모드나 다크 모드로 바꾼다. 휴대폰 속 화면은 주인이 정한 대로 둔다. */
function setLook(light) {
  for (const el of [launcher, root, notice]) el.toggleAttribute("data-look", light) && el.setAttribute("data-look", "light");
}
const isLight = () => root.hasAttribute("data-look");
try {
  setLook(localStorage.getItem(LOOK_KEY) === "light");
} catch {}
function lookButton() {
  const button = h("button", { type: "button", class: "pp-top-btn pp-top-look", onclick: () => {
    setLook(!isLight());
    try { localStorage.setItem(LOOK_KEY, isLight() ? "light" : "dark"); } catch {}
    show();
  } });
  const show = () => {
    button.replaceChildren(line(isLight() ? "moon" : "sun"));
    button.setAttribute("aria-label", isLight() ? "다크 모드로 바꾸기" : "화이트 모드로 바꾸기");
  };
  show();
  return button;
}

let room = null; // 지금 고른 사람의 방
const roomsRead = new Map(); // 창을 연 동안 읽은 방. 사람을 바꿔 골라도 다시 읽지 않는다.
let links = []; // 마리나라에 있는 연결들. 창을 열 때 읽는다.
let person = null;
let pick = { id: "", key: "", other: "", model: "", chatId: "", under: "" }; // under는 엑스트라를 펼쳐 둔 캐릭터
let showCrowd = () => {}; // 시작 화면의 사람 목록을 다시 그린다.
let peek = null; // 지금 들고 있는 휴대폰
let ui = null; // { folded, unlocked, nav, screen, minutes }
let tickTimer = 0;
let incomingTimer = 0;
let noticeTimer = 0;
// 휴대폰은 창을 닫아도 뒤에서 계속 만든다.
let making = null; // 지금 만드는 휴대폰 { name, roomName, model, writer, began, box, stopped, stop() }
let ready = null; // 다 만들었지만 아직 안 본 휴대폰 { roomName, peek }
let failed = ""; // 창을 닫은 사이에 못 만든 이유

const topButton = (label, onclick, extra = "") => h("button", { type: "button", class: `pp-top-btn ${extra}`.trim(), onclick }, label);
function close() {
  stopClock();
  peek = null;
  ui = null;
  root.hidden = true;
  stage.replaceChildren();
}
function stopClock() {
  marinara.clearInterval(tickTimer);
  marinara.clearTimeout(incomingTimer);
}

function roomFor(chatId, all = world) {
  if (!roomsRead.has(chatId)) roomsRead.set(chatId, readRoom(chatId, all).catch((e) => { roomsRead.delete(chatId); throw e; }));
  return roomsRead.get(chatId);
}
async function open() {
  hideNotice();
  root.hidden = false;
  topTitle.textContent = "휴대폰 훔쳐보기";
  topActions.replaceChildren(topButton("닫기", close));
  stage.replaceChildren(h("p", { class: "pp-note" }, "방을 살펴보는 중…"));
  roomsRead.clear();
  const chatId = activeChatId();
  const reading = readConvos();
  try {
    const [all, now, wires] = await Promise.all([reading, chatId && roomFor(chatId, reading).catch((e) => e), apiList("/connections").catch(() => []), readSaved()]);
    if (root.hidden) return;
    world = all;
    links = wires.filter((c) => c?.id);
    if (now instanceof Error && !all.names.size) throw now;
    atRoom = now && !(now instanceof Error) && !now.game ? now : null;
    gather();
    if (!everyRoom.length) return stage.replaceChildren(h("p", { class: "pp-note" }, "아직 이야기한 방이 없어요. 캐릭터와 이야기를 나눈 뒤에 다시 열어 주세요."));
    const kept = atRoom ? pick.chatId === atRoom.chatId : everyRoom.some((r) => r.id === pick.chatId);
    if (!kept || (pick.id !== "*" && !crowd.some((p) => p.id === pick.id))) {
      const first = atRoom && !crowd[0]?.near ? null : crowd[0];
      pick = { id: first?.id ?? "*", key: first?.key ?? "*", other: "", model: "", chatId: (first?.rooms ?? everyRoom)[0].id, under: "" };
    } else if (!crowd.find((p) => p.id === pick.id)?.mob) pick.under = "";
    showHere();
  } catch (e) {
    stage.replaceChildren(h("p", { class: "pp-note" }, `방을 읽지 못했어요. ${e.message}`));
  }
}

/** 다 된 휴대폰이나 만들던 휴대폰이 있으면 그것부터 보여 준다. */
function showHere() {
  if (ready) return void openPhone(ready.peek);
  if (making) return showWait();
  const text = failed;
  failed = "";
  showStart(text);
}
/** 휴대폰을 집어 든다. 다른 방 사람의 것이면 그 방부터 읽는다. */
async function openPhone(p) {
  if (room?.chatId !== p.chatId) {
    try {
      const next = await roomFor(p.chatId);
      if (root.hidden) return;
      room = next;
    } catch (e) {
      if (ready?.peek === p) ready = null;
      return showStart(`${josa(thingOf(p), "을", "를")} 열지 못했어요. ${e.message}`);
    }
  }
  holdPhone(p);
}
const thingOf = (p) => `${p.name}의 ${p.data.device.model === "letters" ? "편지함" : "휴대폰"}`;
const jobBox = h("div", { class: "pp-jobs" });
/** 만드는 중이거나 다 된 휴대폰을 화면 가장자리 단추와 시작 화면에 알린다. */
function showJob() {
  const state = ready ? "ready" : making ? "making" : "";
  launcher.dataset.job = state;
  launcher.textContent = { ready: "다 됐어요", making: "만드는 중" }[state] ?? "휴대폰";
  launcher.title = state === "ready" ? `${thingOf(ready.peek)} 열기` : state ? `${making.name}의 휴대폰을 만드는 중` : "휴대폰 훔쳐보기";
  jobBox.replaceChildren(...[ready, making].filter(Boolean).map((job) =>
    h("div", { class: "pp-job" },
      h("span", {}, h("b", {}, job === ready ? `${josa(thingOf(job.peek), "이", "가")} 다 됐어요` : `${job.name}의 휴대폰을 만드는 중이에요`), h("small", {}, `'${job.roomName}' 방`)),
      h("button", { type: "button", class: "pp-top-btn", onclick: () => (job === ready ? void openPhone(job.peek) : showWait()) }, job === ready ? "열기" : "보기"))));
  const go = stage.querySelector(".pp-start .pp-go");
  if (go) Object.assign(go, { disabled: Boolean(making), textContent: making ? "다른 휴대폰을 만드는 중이에요" : "몰래 집어 들기" });
}
/** 화면 위에서 내려오는 알림. 어느 방에 있든 누르면 바로 그 휴대폰이 열린다. */
function notify(title) {
  marinara.clearTimeout(noticeTimer);
  notice.replaceChildren(h("button", { type: "button", onclick: () => {
    hideNotice();
    if (root.hidden) void open();
    else showHere();
  } }, h("b", {}, title), h("small", {}, "눌러서 보기")));
  notice.hidden = false;
  noticeTimer = marinara.setTimeout(hideNotice, 10_000);
}
function hideNotice() {
  marinara.clearTimeout(noticeTimer);
  notice.hidden = true;
}

const face = (p, cls = "pp-face") =>
  p.avatar ? h("span", { class: cls, vars: { "background-image": cssUrl(thumb(p.avatar)) } }) : h("span", { class: cls, vars: { "--c": pastel(toneOf(p.name)), "--c-ink": mix(toneOf(p.name), "#20242c", 0.45) } }, [...p.name][0] ?? "?");

const linkName = (c) => c.name || c.model || "이름 없는 연결";
/** 글을 쓸 AI 연결. 고른 연결이 지워졌으면 이 방의 연결로 돌아간다. */
const writerId = (here) => (!links.length || links.some((c) => c.id === settings.connectionId) ? settings.connectionId : "") || here.connectionId;
function writerBox() {
  const own = links.find((c) => c.id === room.connectionId);
  const tell = (c) => (c.model && c.model !== c.name ? `${linkName(c)} · ${c.model}` : linkName(c));
  const box = h("select", { class: "pp-input", onchange: (e) => { settings.connectionId = e.target.value; saveSettings(); } },
    h("option", { value: "" }, own ? `방에 정해 둔 연결 (${linkName(own)})` : "방에 정해 둔 연결"),
    links.filter((c) => !NON_CHAT_PROVIDERS.has(c.provider)).map((c) => h("option", { value: c.id }, tell(c))));
  box.value = settings.connectionId;
  if (box.selectedIndex < 0) box.value = "";
  return h("label", { class: "pp-field" }, "글을 쓸 AI 연결", box);
}

function showStart(message = "") {
  stopClock();
  peek = null;
  ui = null;
  topTitle.textContent = "휴대폰 훔쳐보기";
  topActions.replaceChildren(lookButton(), topButton("설정", showSettings), topButton("닫기", close));
  gather();
  // 이름을 써서 본 사람은 다음부터 목록에 한 칸이 생긴다.
  const typed = pick.id === "*" && pick.other.trim() && crowd.find((p) => p.key === `*${pick.other.trim()}` && p.rooms.some((r) => r.id === pick.chatId));
  if (typed) pick = { ...pick, id: typed.id, key: typed.key, other: "", under: hostOf(pick.chatId) };
  const anyone = () => ({ id: "*", key: "*", name: "다른 사람", avatar: "", rooms: everyRoom.slice(0, 100) });
  const chosen = () => crowd.find((p) => p.id === pick.id) ?? anyone();
  const key = () => (pick.key === "*" ? `*${pick.other.trim()}` : pick.key);
  const history = h("div", { class: "pp-history" });
  const drawHistory = () => {
    const homes = pick.key === "*" ? [room.chatId] : chosen().rooms.map((r) => r.id);
    const old = peeksOf().filter((p) => p.key === key() && homes.includes(p.chatId));
    const seenIn = (p) => (homes.length > 1 ? `'${roomCalled(everyRoom.find((r) => r.id === p.chatId)?.name)}' · ` : "");
    history.replaceChildren(
      ...(old.length ? [h("h3", {}, "전에 본 휴대폰")] : []),
      ...old.map((p) =>
        h("div", { class: "pp-old" },
          h("button", { type: "button", class: "pp-old-open", onclick: () => void openPhone(p) },
            h("span", { class: "pp-old-thumb", vars: p.data.device.wallpaper.img ? { "background-image": photoUrl(p.data.device.wallpaper.img, true) } : { "background-color": pastel(p.data.device.wallpaper.tone[0], ["gaming", "qwerty"].includes(p.data.device.model)) } }),
            h("span", {}, h("b", {}, `${p.data.status.date || ""} ${p.data.status.time}`.trim()), h("small", {}, `${seenIn(p)}${deviceLabel(p.data.device.model)} · ${new Date(p.at).toLocaleString("ko-KR", { month: "long", day: "numeric", hour: "numeric", minute: "2-digit" })}에 봄`))),
          h("button", { type: "button", class: "pp-top-btn", onclick: async () => { await forgetPeek(p.id).catch(() => {}); if (ready?.peek.id === p.id) ready = null; drawHistory(); showJob(); } }, "지우기"))),
    );
  };
  const known = () => settled(personPeeks(room.chatId, key())[0]);
  const models = h("div", { class: "pp-models", role: "radiogroup", "aria-label": "기종" });
  const drawModels = () =>
    models.replaceChildren(
      ...[...(known() ? [["", "쓰던 폰 그대로"], ["new", "다시 고르게"]] : [["", "인물에 맞게"]]), ...DEVICES].map(([value, label]) =>
        h("button", { type: "button", role: "radio", class: "pp-model", "aria-checked": String(pick.model === value), onclick: () => { pick.model = value; drawModels(); } },
          value && value !== "new" ? h("span", { class: `pp-mini pp-mini-${value}`, "aria-hidden": "true" }) : h("span", { class: "pp-mini pp-mini-auto", "aria-hidden": "true" }, "?"), h("span", {}, label))),
    );
  const other = h("input", { class: "pp-input", type: "text", maxlength: "40", placeholder: "이름 쓰기 (목록에 없는 NPC도 돼요)", oninput: (e) => { pick.other = e.target.value; drawHistory(); drawModels(); drawLink(); } });
  const link = h("div", { class: "pp-link" });
  const drawLink = () => {
    const name = pick.key === "*" ? pick.other.trim() : chosen().name;
    const at = `${room.chatId}|${key()}`;
    const rooms = name ? convosWith(room, pick.key, name) : [];
    const used = chooseConvos(room, key(), name);
    const tell = (c) => `${c.name || "이름 없는 방"} · ${c.ids.length > 1 ? "단체방" : "둘만의 방"} · ${agoText(new Date(c.at))}`;
    const box = rooms.length > 0 && h("select", { class: "pp-input", "aria-label": "이을 콘보방", onchange: (e) => { settings.convos = { ...obj(settings.convos), [at]: e.target.value }; saveSettings(); drawLink(); } },
      h("option", { value: "" }, "알아서 고르기"), rooms.map((c) => h("option", { value: c.id }, tell(c))), h("option", { value: "none" }, "잇지 않고 지어내기"));
    if (box) box.value = obj(settings.convos)[at] ?? "";
    if (box && box.selectedIndex < 0) box.value = "";
    const main = used.some((c) => c.ids.length === 1);
    const said = (c) => `'${roomCalled(c.name)}'`;
    const others = name ? storiesWith(room, pick.key, name) : [];
    const story = chooseStory(room, key(), name);
    const pickStory = others.length > 0 && h("select", { class: "pp-input", "aria-label": "이을 롤플방", onchange: (e) => { settings.stories = { ...obj(settings.stories), [at]: e.target.value }; saveSettings(); drawLink(); } },
      h("option", { value: "" }, room.talk ? "알아서 고르기" : "고른 방만"), others.map((c) => h("option", { value: c.id }, `${room.talk ? "" : "고른 방 + "}${c.name || "이름 없는 방"} · ${agoText(new Date(c.at))}`)), room.talk && h("option", { value: "none" }, "잇지 않기"));
    if (pickStory) pickStory.value = obj(settings.stories)[at] ?? "";
    if (pickStory && pickStory.selectedIndex < 0) pickStory.value = "";
    const tales = [!room.talk && said(room), story && said(story)].filter(Boolean).join(", ");
    const talks = used.map(said).join(", ");
    const more = (box || pickStory) && h("details", { class: "pp-more", open: link.querySelector("details")?.open }, h("summary", {}, "이을 방 바꾸기"),
      pickStory && h("label", { class: "pp-field" }, "롤플방", pickStory), box && h("label", { class: "pp-field" }, "콘보방", box));
    link.replaceChildren(
      h("h3", {}, "이어지는 내용"),
      h("ul", { class: "pp-ties" },
        h("li", {}, h("b", {}, "롤플"), h("span", {}, tales ? `${tales}에서 있었던 일` : "이은 방이 없어요")),
        h("li", {}, h("b", {}, "콘보"), h("span", {}, talks ? `${talks}에서 나눈 대화${main ? "" : " (둘만의 대화는 지어내요)"}` : rooms.length ? "잇지 않고 지어내요" : "콘보방이 없어서 관계에 맞게 지어내요"))),
      more || "");
  };
  // 사람 목록. 지금 방 사람은 모두, 다른 방 사람은 최근 순서로 몇 명만 보이고 찾거나 펼치면 다 나온다.
  let seek = "", spread = false, allMobs = false;
  const people = h("div", { class: "pp-crowd", role: "radiogroup", "aria-label": "누구의 휴대폰" });
  const set = (next) => {
    pick = { ...pick, model: "", ...next };
    showCrowd();
    void drawRest();
  };
  const storiesOf = (p) => p.rooms.filter((r) => r.mode === "roleplay");
  /** 캐릭터를 누르면 같이 나온 엑스트라가 펼쳐지고, 한 번 더 누르면 접힌다. */
  const choose = (p) => {
    if (p.id === "*") return set({ id: "*", key: "*", chatId: p.rooms[0].id, under: "" });
    if (p.mob) {
      const open = crowd.find((x) => x.id === pick.under && x.rooms.some((r) => p.rooms.includes(r)));
      return set({ id: p.id, key: p.key, chatId: (p.rooms.find((r) => r.id === pick.chatId) ?? p.rooms[0]).id, under: open?.id ?? hostOf(p.rooms[0].id) });
    }
    const under = pick.id === p.id && pick.under ? "" : p.id;
    allMobs = false;
    if (under) scout(storiesOf(p).slice(0, MOB_ROOMS));
    if (pick.id !== p.id) return set({ id: p.id, key: p.key, chatId: p.rooms[0].id, under });
    pick.under = under;
    showCrowd();
  };
  const tile = (p) => {
    const where = p.id !== "*" && !p.near && (p.rooms.length > 1 ? `방 ${p.rooms.length}개` : roomCalled(p.rooms[0].name));
    return h("button", { type: "button", role: "radio", class: "pp-person", "aria-checked": String(pick.id === p.id), "data-open": pick.under === p.id ? "" : null, onclick: () => choose(p) },
      p.id === "*" ? h("span", { class: "pp-face pp-face-add" }, "+") : face(p), h("span", { class: "pp-person-name" }, p.name), where && h("small", {}, where));
  };
  const mobBox = (host) => {
    const at = new Set(storiesOf(host).map((r) => r.id));
    if (!at.size) return null;
    const mobs = crowd.filter((p) => p.mob && p.rooms.some((r) => at.has(r.id)));
    const shown = allMobs ? mobs : mobs.slice(0, MOB_FIRST);
    const mine = mobs.find((p) => p.id === pick.id);
    if (mine && !shown.includes(mine)) shown.splice(-1, 1, mine);
    const searching = [...at].some((id) => looking.has(id));
    return h("div", { class: "pp-mobs" },
      h("small", {}, mobs.length ? "같이 나온 사람" : searching ? "같이 나온 사람을 찾는 중…" : "같이 나온 엑스트라가 없어요"),
      shown.map((p) => h("button", { type: "button", role: "radio", class: "pp-mob", "aria-checked": String(pick.id === p.id), onclick: () => choose(p) }, p.name)),
      mobs.length > shown.length && h("button", { type: "button", class: "pp-mob pp-mob-more", onclick: () => { allMobs = true; showCrowd(); } }, `${mobs.length - shown.length}명 더`));
  };
  const group = (label, rows) => (rows.length ? [label && h("h3", {}, label), h("div", { class: "pp-people" }, rows.flatMap((p) => [tile(p), pick.under === p.id && mobBox(p)]))] : []);
  const find = h("input", { class: "pp-input", type: "search", maxlength: "40", placeholder: "이름이나 방 이름으로 찾기", "aria-label": "이름이나 방 이름으로 찾기", oninput: (e) => { seek = e.target.value.trim().toLowerCase(); if (seek) scout(world.stories.slice(0, SCOUT_ROOMS)); showCrowd(); } });
  showCrowd = () => {
    // 엑스트라는 여기 안 나온다. 지금 방에 캐릭터가 하나도 없을 때만 대신 보여 준다.
    const cards = crowd.filter((p) => !p.mob || (p.near && !atRoom.people.length));
    find.hidden = cards.length <= CROWD_FIRST;
    if (seek) {
      const has = (text) => text.toLowerCase().includes(seek);
      const hits = crowd.filter((p) => has(p.name) || (!p.mob && p.rooms.some((r) => has(r.name)))).sort((a, b) => Number(has(b.name)) - Number(has(a.name)));
      return people.replaceChildren(...group("", [...hits.slice(0, 60), anyone()]), hits.length ? "" : h("p", { class: "pp-note" }, looking.size ? "찾는 중…" : "찾는 이름이 없어요. '다른 사람'을 눌러 이름을 직접 쓸 수 있어요."));
    }
    const near = cards.filter((p) => p.near), far = cards.filter((p) => !p.near);
    const first = spread ? far : far.slice(0, CROWD_FIRST);
    const mine = far.find((p) => p.id === (pick.under || pick.id));
    if (mine && !first.includes(mine)) first.splice(-1, 1, mine);
    people.replaceChildren(
      ...group(near.length ? `지금 방 · ${roomCalled(atRoom.name)}` : "", far.length ? near : [...near, anyone()]),
      ...(far.length ? group(near.length ? "다른 방" : "", [...first, anyone()]) : []),
      far.length > first.length ? h("button", { type: "button", class: "pp-top-btn pp-spread", onclick: () => { spread = true; showCrowd(); } }, `모두 보기 (${far.length}명)`) : "");
  };
  const rest = h("div", { class: "pp-rest" });
  /** 고른 사람의 방을 읽고 그 아래 화면을 그린다. 읽는 동안에는 앞에 보이던 것을 흐리게 둔다. */
  const drawRest = async (text = "") => {
    const mine = pick;
    if (room?.chatId !== pick.chatId) {
      rest.inert = true;
      if (!rest.childElementCount) rest.replaceChildren(h("p", { class: "pp-note" }, "방을 살펴보는 중…"));
      let next = null;
      try {
        next = await roomFor(mine.chatId);
      } catch (e) {
        text = `방을 읽지 못했어요. ${e.message}`;
      }
      if (pick !== mine || !rest.isConnected) return;
      rest.inert = false;
      if (!next) return rest.replaceChildren(h("p", { class: "pp-error", role: "alert" }, text));
      room = next;
    }
    rest.inert = false;
    const { rooms } = chosen();
    const where = rooms.length > 1 && h("select", { class: "pp-input", onchange: (e) => set({ chatId: e.target.value }) },
      rooms.map((r) => h("option", { value: r.id }, `${roomCalled(r.name)} · ${r.mode === "conversation" ? "콘보" : "롤플"} · ${r.id === atRoom?.chatId ? "지금 방" : agoText(new Date(r.at))}`)));
    if (where) where.value = room.chatId;
    drawModels();
    drawHistory();
    drawLink();
    rest.replaceChildren(
      ...[pick.key === "*" && other, where && h("label", { class: "pp-field" }, pick.key === "*" ? "어느 방에 나오는 사람인가요?" : `어느 방의 ${josa(chosen().name, "을", "를")} 볼까요?`, where)].filter(Boolean),
      link,
      h("h3", {}, "기종"), models,
      writerBox(),
      h("label", { class: "pp-check" }, h("input", { type: "checkbox", checked: settings.paint, onchange: (e) => { settings.paint = e.target.checked; saveSettings(); } }), h("span", {}, "관계에 맞는 배경화면을 그림으로 뽑기", h("small", {}, "방에 정해 둔 삽화 연결로 새 그림을 한 장 그려요. 어울리는 삽화가 이미 있으면 그걸 써요."))),
      h("label", { class: "pp-check" }, h("input", { type: "checkbox", checked: settings.paintShots, onchange: (e) => { settings.paintShots = e.target.checked; saveSettings(); } }), h("span", {}, "앨범 사진도 열어 볼 때 그림으로 뽑기", h("small", {}, "사진을 누르면 그 한 장만 삽화 연결로 그려요. 휴대폰마다 처음 한 번은 장면을 정하려고 글 AI도 불러요. 이미 있는 삽화와 콘보방에서 주고받은 사진은 그대로 나와요."))),
      ...(text ? [h("p", { class: "pp-error", role: "alert" }, text)] : []),
      h("button", { type: "button", class: "pp-go", onclick: () => void makePhone() }, "몰래 집어 들기"),
      h("p", { class: "pp-note" }, "새로 볼 때마다 AI를 한 번 불러요. 앨범 사진이 모자라게 오면 한 번 더 불러서 채워요. 대화방 맨 위에서 이전 대화를 더 볼 때도 한 번 불러요. 전에 본 휴대폰은 다시 봐도 무료예요."),
      history,
    );
    showJob();
  };
  stage.replaceChildren(h("div", { class: "pp-start" }, h("h2", {}, "누구 휴대폰을 볼까요?"), jobBox, find, people, rest));
  const host = crowd.find((p) => p.id === pick.under);
  if (host) scout(storiesOf(host).slice(0, MOB_ROOMS));
  showCrowd();
  void drawRest(message);
  showJob();
}

function showSettings() {
  topActions.replaceChildren(lookButton(), topButton("돌아가기", () => showStart()));
  const choose = (key, rows) => {
    const box = h("select", { class: "pp-input", onchange: (e) => { settings[key] = e.target.value; saveSettings(); } }, rows.map(([value, label]) => h("option", { value }, label)));
    box.value = settings[key];
    if (box.selectedIndex < 0) box.value = rows[0][0];
    return box;
  };
  const painters = links.filter((c) => c.provider === "image_generation").map((c) => [c.id, linkName(c)]);
  stage.replaceChildren(h("div", { class: "pp-start" }, h("h2", {}, "설정"),
    h("label", { class: "pp-field" }, "그림을 그릴 연결", choose("imageId", [["", "방에 정해 둔 삽화 연결"], ...painters])),
    h("label", { class: "pp-field" }, "휴대폰 속 언어", choose("language", [["auto", "캐릭터가 쓰는 언어 + 한국어 번역"], ["ko", "모두 한국어"]]))));
}

const WAIT_LINES = ["숨을 죽이고 집어 드는 중…", "발소리가 나지 않는지 듣는 중…", "화면이 켜지길 기다리는 중…", "밝기를 줄이는 중…", "조금만 더…"];
/** 만드는 중인 휴대폰을 기다리는 화면. 닫았다가 다시 들어와도 이어서 보인다. */
function showWait() {
  const job = making;
  stopClock();
  peek = null;
  ui = null;
  topTitle.textContent = `${job.name}의 휴대폰`;
  topActions.replaceChildren(topButton("처음으로", () => showStart()), topButton("그만두기", job.stop));
  const line = h("p", { class: "pp-note", role: "status" });
  const clock = h("p", { class: "pp-note" });
  job.box = h("div", { class: "pp-wait" },
    h("div", { class: `pp-mini pp-mini-big pp-mini-${job.model || "slab"}` }),
    h("div", { class: "pp-wait-text" }, line, clock),
    h("div", { class: "pp-wait-away" },
      h("button", { type: "button", class: "pp-go", onclick: close }, "내려놓고 딴짓하기"),
      h("p", { class: "pp-note" }, "창을 닫아도 계속 만들고, 다 되면 알려 줘요. 마리나라 화면은 열어 두세요.")));
  stage.replaceChildren(job.box);
  const box = job.box;
  const tick = () => {
    if (!box.isConnected) return marinara.clearInterval(timer);
    const seconds = Math.round((Date.now() - job.began) / 1000);
    const text = WAIT_LINES[Math.min(Math.floor(seconds / 9), WAIT_LINES.length - 1)];
    if (line.textContent !== text) line.textContent = text;
    clock.textContent = [job.writer, `${seconds}초`].filter(Boolean).join(" · ");
  };
  const timer = marinara.setInterval(tick, 1000);
  tick();
}

async function makePhone() {
  if (making) return;
  const card = room.people.find((p) => p.key === pick.key);
  const name = card?.name ?? (pick.key === "*" ? pick.other.trim() : pick.key.slice(1));
  if (!name) return showStart("누구의 휴대폰인지 이름을 써 주세요.");
  const connectionId = writerId(room);
  if (!connectionId) return showStart("방에 정해 둔 연결이 없어요. 글을 쓸 AI 연결을 골라 주세요.");
  const key = card ? pick.key : `*${name}`;
  const here = room;
  const who = card ?? room.npcs.find((p) => p.key === key) ?? { key, name, card: null, avatar: "" };
  const cardMark = card ? hash([card.card.description, card.card.personality, card.card.scenario].join("|")) : 0;
  const before = personPeeks(room.chatId, key)[0];
  // 카드 설정이 바뀌었거나 다시 고르라고 하면 기종부터 새로 정한다.
  const keep = before && before.card === cardMark && (pick.model ? pick.model === before.data.device.model : settled(before)) ? before.data.device : null;
  const forced = pick.model === "new" ? "" : pick.model || keep?.model || "";
  const writer = links.find((c) => c.id === connectionId);
  const picked = pick.key;
  const job = { name, roomName: roomCalled(here.name), model: forced, writer: writer && linkName(writer), began: Date.now(), box: null, stopped: false };
  const done = () => { if (making === job) making = null; };
  job.stop = () => {
    job.stopped = true;
    running?.stop();
    done();
    if (job.box.isConnected) showStart();
    showJob();
  };
  making = job;
  failed = "";
  hideNotice();
  showWait();
  showJob();
  try {
    // 콘보방에서 열었으면 설정, 기억, 삽화는 이어진 롤플방 것을 쓴다.
    const other = chooseStory(here, key, name);
    const tale = other && (await readRoom(other.id, here.convos).catch(() => null));
    const base = here.talk && tale ? { ...tale, me: here.personaId || here.as ? here.me : tale.me } : here;
    const chosen = await Promise.all(chooseConvos(here, key, name).map((c) => readConvo(base, c, who)));
    const convos = chosen.filter((c) => c.lines.length).map((c, i) => ({ ...c, id: `c${i + 1}` }));
    const onlyTalk = here.talk && !tale && convos.some((c) => c.chatId === here.chatId);
    const earlier = tale && !here.talk ? await recentLog(tale, 3000).catch(() => "") : "";
    const shown = convos.flatMap((c) => c.lines.map((l) => l.img).filter(Boolean));
    const memory = memoryOf(base, name), scene = sceneOf(base, name);
    const [log, lore, pictures] = await Promise.all([onlyTalk ? "" : recentLog(base, 12_000), loreOf(base, name, card ? 1800 : 5000), picturesOf([base.chatId, here.chatId, ...(tale ? [tale.chatId] : []), ...convos.map((c) => c.chatId)], before?.data.photos, shown)]);
    const device = keep ?? (forced ? { model: forced, note: "keep this model, choose the rest" } : null);
    if (job.stopped) return;
    const raw = parseLoose(await ask(connectionId, buildPrompt({ room: base, person: who, log, memory, lore, scene, pictures, convos, earlier, device, setup: keep && before.data.setup, last: before ? lastSeen(before.data) : "", sly: before?.data.sly, language: settings.language })));
    const data = cleanPhone(raw, forced, pictures, convos, base.me.name);
    data.looks.from = [who.card, base.me.card].map((c) => hash(bodyOf(c, base.chatId, here.chatId).prose));
    if (keep) data.device = { ...keep, wallpaper: data.device.wallpaper.same ? keep.wallpaper : data.device.wallpaper };
    const next = { id: uid(), chatId: here.chatId, key, name, at: Date.now(), seen: false, fit: true, card: cardMark, data };
    await keepPeek(next).catch((e) => marinara.log.warn("휴대폰 저장 실패", e));
    if (job.stopped) return;
    done();
    if (pick.key === picked) pick.model = "";
    if (job.box.isConnected) void openPhone(next);
    else {
      ready = { roomName: job.roomName, peek: next };
      notify(`${josa(thingOf(next), "이", "가")} 다 됐어요`);
    }
    const wall = data.device.wallpaper;
    if (settings.paint && !wall.img && wall.draw && data.device.model !== "letters") void paint([wall], next, here);
    if (albumLacks(data)) void fillAlbum(next, here, who);
  } catch (e) {
    if (job.stopped || e.quiet) return;
    marinara.log.warn(e);
    done();
    const text = `${name}의 휴대폰을 열지 못했어요. ${e.message}.`;
    if (job.box.isConnected) return showStart(text);
    failed = text;
    notify(`${name}의 휴대폰을 열지 못했어요`);
  } finally {
    done();
    showJob();
  }
}

// ---------- 휴대폰 ----------
const isLetters = () => peek.data.device.model === "letters";
const FOLDS = new Set(["flip", "folder", "letters"]);
/** 최신 아이폰에는 지문 자리가 없다. */
const byFace = () => peek.data.setup.lock === "face" || peek.data.device.model === "slab";
const maker = () => MAKER[peek.data.device.model] ?? "";
const OS = { slab: "new", galaxy: "one", flip: "one", grid: "one", gaming: "one", budget: "one", home: "old", qwerty: "keys", folder: "keys", letters: "paper" };
const labelOf = (app) => {
  const model = peek.data.device.model;
  if (app.startsWith("extra:")) return peek.data.extra[Number(app.slice(6))]?.app ?? "";
  return { letters: LETTER_LABELS, folder: FOLDER_LABELS }[model]?.[app] ?? { iphone: IPHONE_LABELS, galaxy: GALAXY_LABELS }[maker()]?.[app] ?? LABELS[app];
};
function appsOf(data) {
  const has = { messages: data.messages, calls: data.calls, search: [...data.search, ...data.web.visits], videos: data.videos.history, sns: [...data.sns.accounts, ...data.sns.liked, ...data.sns.visited], voice: data.voice, notes: data.notes, photos: data.photos, calendar: data.calendar, music: data.music.tracks, pay: data.pay, alarms: data.alarms, places: data.places };
  return [...Object.keys(has).filter((k) => has[k].length || (k === "photos" && data.device.model !== "letters")), ...data.extra.map((_, i) => `extra:${i}`), "settings"];
}

function holdPhone(old) {
  stopClock();
  const p = [ready?.peek, painting?.mine, fills.get(old.id)?.mine, [...olds.values()].find((x) => x.mine.id === old.id)?.mine].find((x) => x?.id === old.id) ?? old;
  if (ready?.peek === p) {
    ready = null;
    hideNotice();
  }
  peek = p;
  const owner = crowd.find((x) => x.key === p.key && x.rooms.some((r) => r.id === p.chatId));
  if (pick.chatId !== p.chatId || pick.id !== owner?.id) pick = { id: owner?.id ?? "*", key: owner?.key ?? "*", other: owner ? "" : p.name, model: "", chatId: p.chatId, under: owner?.mob ? hostOf(p.chatId) : "" };
  person = [...room.people, ...room.npcs].find((x) => x.key === p.key) ?? { key: p.key, name: p.name, card: null, avatar: "" };
  const d = p.data.device;
  const [hh, mm] = p.data.status.time.split(":").map(Number);
  ui = { folded: FOLDS.has(d.model), unlocked: false, nav: [], minutes: hh * 60 + mm, arrived: p.seen, banner: null, opened: new Set(), typed: "", write: null, said: new Map(), retry: -1, sent: "", heard: new Map(), restPaint: false, roll: null };
  showTitle();
  const hasTr = /"\w*tr":"[^"]/i.test(JSON.stringify(p.data));
  const trButton = hasTr && topButton(settings.showTr ? "번역 끄기" : "번역 켜기", () => { settings.showTr = !settings.showTr; saveSettings(); trButton.textContent = settings.showTr ? "번역 끄기" : "번역 켜기"; draw(); });
  topActions.replaceChildren(...[trButton, topButton("들키기", caught, "pp-top-hot"), topButton("내려놓기", () => showStart())].filter(Boolean));
  buildBody();
  draw();
  tickTimer = marinara.setInterval(() => {
    ui.minutes = (ui.minutes + 1) % 1440;
    for (const el of stage.querySelectorAll("[data-clock]")) el.textContent = clock(el.dataset.clock);
  }, 60_000);
  showJob();
}
function showTitle() {
  const { data, paintError } = peek;
  topTitle.textContent = `${thingOf(peek)}${painting?.item === data.device.wallpaper ? " · 배경화면 그리는 중" : paintError ? ` · ${paintError}` : ""}`;
}
const photoUrl = (url, small) => cssUrl(small ? thumb(url) : url);
/** 잠금 화면과 홈 화면의 배경. 남에게 보이기 싫은 배경이면 잠금 화면에는 단색만 둔다. */
function applyWall() {
  const w = peek.data.device.wallpaper;
  const shown = Boolean(w.img) && (ui.unlocked || !w.hide);
  body.style.setProperty("--wall", shown ? photoUrl(w.img) : "none");
  body.toggleAttribute("data-picture", shown);
}
/** part를 주면 시("h")나 분("m")만 두 자리로 쓴다. */
const clock = (part) => {
  const hour = Math.floor(ui.minutes / 60);
  const two = (n) => String(n).padStart(2, "0");
  const h12 = peek.data.setup.clock24 ? two(hour) : hour % 12 || 12;
  return part === "h" ? two(h12) : part === "m" ? two(ui.minutes % 60) : `${h12}:${two(ui.minutes % 60)}`;
};
const clockEl = (cls, part = "") => h("span", { class: cls, "data-clock": part }, clock(part));

let body = null;
let screen = null;
function buildBody() {
  const d = peek.data.device;
  const [a] = d.wallpaper.tone;
  const black = d.model === "gaming" || d.model === "qwerty";
  const dark = d.dark || black;
  screen = h("div", { class: "pp-screen" });
  const parts = [];
  if (d.model === "home") parts.push(h("div", { class: "pp-ear", "aria-hidden": "true" }), screen, h("button", { type: "button", class: "pp-homekey", "aria-label": "홈 버튼", onclick: goHome }));
  else if (d.model === "qwerty") parts.push(h("div", { class: "pp-ear", "aria-hidden": "true" }), screen, qwertyKeys());
  else if (d.model === "folder") parts.push(h("div", { class: "pp-lid" }, h("div", { class: "pp-ear", "aria-hidden": "true" }), screen), h("div", { class: "pp-hinge", "aria-hidden": "true" }), folderKeys());
  else parts.push(screen, d.model !== "letters" && h("i", { class: "pp-cam", "aria-hidden": "true" }), d.model === "flip" && h("i", { class: "pp-crease", "aria-hidden": "true" }));
  body = h("div", {
    class: "pp-phone", "data-device": d.model, "data-os": OS[d.model], "data-maker": MAKER[d.model] ?? null, "data-case": d.case, "data-dark": dark ? "" : null, "data-crack": d.crack ? "" : null, "data-home": peek.data.setup.home, "data-clock-font": peek.data.setup.clockFont, "data-nobadge": peek.data.setup.badges ? null : "",
    vars: { "--zoom": TEXT_ZOOM[peek.data.setup.text], "--body": d.color, "--body-hi": mix(d.color, "#ffffff", 0.35), "--body-lo": mix(d.color, "#000000", 0.4), "--body-ink": inkOn(d.color), "--case": d.caseColor, "--wall-color": pastel(a, black), "--wall-ink": black ? "#f4f5f7" : mix(a, "#1b1e25", 0.78) },
  }, ...parts.filter(Boolean), d.crack && d.model !== "letters" && crack(), d.strap && d.model !== "letters" && h("span", { class: "pp-strap", title: d.strap }, h("i", {}), h("b", {}, d.strap)));
  stage.replaceChildren(body);
}
function crack() {
  const el = h("span", { class: "pp-crack", "aria-hidden": "true" });
  const lines = "M172 26l-22 18-22 8-32 26M172 26l-12 32 3 30-13 36M172 26l10 26-1 32 9 28M172 26l-34 2-34-8-34 6M172 26l28 12M172 26l18-18 2-8M172 26l-16-16-6-10M138 28l12 16 10 14 20-2 14-21M104 20l8 25 16 7 10 26 25 10 18-4";
  el.innerHTML = `<svg viewBox="0 0 200 200" fill="none" stroke-linejoin="round"><path stroke="#20242c" stroke-width="1.500" opacity=".28" transform="translate(.7 .9)" d="${lines}"/><path stroke="#fff" stroke-width=".9" d="${lines}"/></svg>`;
  return el;
}

function qwertyKeys() {
  const rows = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
  return h("div", { class: "pp-qkeys" },
    h("div", { class: "pp-qnav" }, h("button", { type: "button", onclick: goHome, "aria-label": "메뉴" }, "메뉴"), h("button", { type: "button", class: "pp-track", onclick: pressOk, "aria-label": "고르기" }), h("button", { type: "button", onclick: goBack, "aria-label": "뒤로" }, "뒤로"),
      h("span", { class: "pp-qarrows" }, h("button", { type: "button", onclick: () => moveFocus(-1), "aria-label": "위로" }, "▲"), h("button", { type: "button", onclick: () => moveFocus(1), "aria-label": "아래로" }, "▼"))),
    ...rows.map((r) => h("div", { class: "pp-qrow", "aria-hidden": "true" }, [...r].map((k) => h("i", {}, k)))));
}
function folderKeys() {
  const key = (label, onclick, cls = "", sub = "") => h("button", { type: "button", class: `pp-key ${cls}`.trim(), onclick, "aria-label": label }, h("b", {}, label), sub && h("small", {}, sub));
  const subs = ["", "ㄱㅋ", "ㄴㄹ", "ㄷㅌ", "ㅂㅍ", "ㅅㅎ", "ㅈㅊ", "ㅁㅇ", "ㅡㅣ"];
  return h("div", { class: "pp-pad" },
    h("div", { class: "pp-padtop" },
      key("메뉴", goHome, "pp-soft"),
      h("div", { class: "pp-dpad" }, h("button", { type: "button", class: "up", "aria-label": "위로", onclick: () => moveFocus(-1) }, "▲"), h("button", { type: "button", class: "left", "aria-label": "왼쪽", onclick: () => moveFocus(-1) }, "◀"), h("button", { type: "button", class: "ok", "aria-label": "확인", onclick: pressOk }, "확인"), h("button", { type: "button", class: "right", "aria-label": "오른쪽", onclick: () => moveFocus(1) }, "▶"), h("button", { type: "button", class: "down", "aria-label": "아래로", onclick: () => moveFocus(1) }, "▼")),
      key("뒤로", goBack, "pp-soft")),
    h("div", { class: "pp-nums" }, ...["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"].map((n, i) => key(n, () => pressNumber(n), "", subs[i] ?? ""))),
    h("button", { type: "button", class: "pp-fold", onclick: () => { ui.folded = true; ui.nav = []; draw(); } }, "접기"));
}

const navItems = () => [...(screen?.querySelectorAll("button:not([data-skip])") ?? [])];
function moveFocus(step) {
  const all = navItems();
  if (!all.length) return screen.querySelector(".pp-scroll")?.scrollBy({ top: step * 60, behavior: "smooth" });
  const at = all.findIndex((el) => el.classList.contains("pp-on"));
  for (const el of all) el.classList.remove("pp-on");
  const next = all[at < 0 ? (step > 0 ? 0 : all.length - 1) : (at + step + all.length) % all.length];
  next.classList.add("pp-on");
  next.scrollIntoView({ block: "nearest" });
}
function pressOk() {
  const on = screen.querySelector(".pp-on");
  if (on) on.click();
  else if (!ui.nav.length && !screen.querySelector(".pp-home")) goHome();
  else moveFocus(1);
}
function pressNumber(n) {
  const i = Number(n) - 1;
  if (i >= 0) navItems().filter((el) => !el.classList.contains("pp-back"))[i]?.click();
}

const top = () => ui.nav.at(-1);
const scroller = () => screen?.querySelector(".pp-scroll");
function go(view, arg) {
  if (top()) top().y = scroller()?.scrollTop ?? 0;
  ui.nav.push({ view, arg });
  draw("in");
}
function goBack() {
  if (!ui.unlocked) return;
  if (ui.nav.length) {
    ui.nav.pop();
    draw("out");
  } else if (ui.folder) {
    ui.folder = false;
    draw("out");
  }
}
function goHome() {
  if (!ui.unlocked) {
    if (peek.data.device.model === "folder") {
      ui.unlocked = true;
      ui.menu = true;
      draw();
    }
    return;
  }
  ui.menu = true;
  ui.folder = false;
  ui.nav = [];
  draw("out");
}

function draw(motion = "") {
  const d = peek.data.device;
  body.classList.toggle("pp-folded", ui.folded);
  applyWall();
  const keepBanner = ui.banner;
  const typing = document.activeElement?.classList.contains("pp-c-input");
  const was = scroller();
  const atEnd = !was || was.scrollHeight - was.scrollTop - was.clientHeight < 60;
  const y = motion === "in" ? 0 : motion ? top()?.y : was?.scrollTop;
  let view;
  if (ui.folded) view = coverView();
  else if (!ui.unlocked) view = lockView();
  else if (!ui.nav.length) view = homeView();
  else view = VIEWS[top().view](top().arg);
  view.classList.add("pp-view");
  if (motion) view.classList.add(`pp-${motion}`);
  const inApp = ui.unlocked && !ui.folded && ui.nav.length > 0;
  screen.classList.toggle("pp-inapp", inApp);
  screen.replaceChildren(...[!ui.folded && d.model !== "letters" && statusBar(), view, !ui.folded && navBar(), keepBanner].filter(Boolean));
  if (typing) screen.querySelector(".pp-c-input")?.focus();
  const now = scroller();
  if (now?.hasAttribute("data-end") && (motion || atEnd || ui.toEnd)) now.scrollTop = now.scrollHeight;
  else if (now && y && d.model !== "folder") now.scrollTop = y;
  ui.toEnd = false;
  if (d.model === "folder" && !ui.folded) moveFocus(1);
  if (ui.unlocked && !ui.arrived && peek.data.incoming) scheduleIncoming();
}

function statusBar() {
  const { status: { battery }, setup, notifications } = peek.data;
  const kind = maker();
  const bars = h("span", { class: "pp-bars" }, h("i", {}), h("i", {}), h("i", {}), h("i", {}));
  const cell = h("span", { class: `pp-batt${battery <= 20 ? " low" : ""}${setup.saver ? " saver" : ""}`, "data-n": battery, vars: { "--level": `${battery}%` } }, h("i", {}));
  const net = kind === "iphone" ? [bars, line("wifi")] : kind === "galaxy" ? [line("wifi"), bars] : [bars, h("span", { class: "pp-net" }, "LTE")];
  // 갤럭시는 시계 옆에 온 알림이 작은 그림으로 쌓인다.
  const left = kind === "galaxy" ? h("span", { class: "pp-sleft" }, clockEl("pp-sclock"), notifications.length > 0 && [glyph("messages"), h("i", {})]) : clockEl("pp-sclock");
  return h("div", { class: "pp-status" }, left, h("span", { class: "pp-sright" }, setup.dnd && glyph("moon"), setup.sound === "silent" && glyph("mute"), setup.sound === "vibrate" && glyph("vibrate"), ...(setup.airplane ? [glyph("plane")] : net), cell, h("span", { class: "pp-pct" }, `${battery}%`)));
}
function navBar() {
  const { model } = peek.data.device;
  if (!ui.unlocked && model !== "folder") return null;
  if (OS[model] === "one") {
    const back = h("button", { type: "button", "data-skip": "", "aria-label": "뒤로", class: "pp-n-back", onclick: goBack });
    const home = h("button", { type: "button", "data-skip": "", "aria-label": "홈", class: "pp-n-home", onclick: goHome });
    const recent = h("i", { class: "pp-n-recent", "aria-hidden": "true" });
    return h("div", { class: "pp-nav3" }, maker() === "galaxy" ? [recent, home, back] : [back, home, recent]);
  }
  if (model === "folder") return h("div", { class: "pp-softbar", "aria-hidden": "true" }, h("span", {}, ui.unlocked ? "메뉴" : "메뉴"), h("span", {}, "확인"), h("span", {}, "뒤로"));
  if (model === "slab") return h("button", { type: "button", "data-skip": "", class: "pp-homebar", "aria-label": "홈으로", onclick: goHome }, h("i", {}));
  return null;
}

const readable = (text, tr) => (settings.showTr && tr) || text;
const trText = (text) => (settings.showTr && text ? h("span", { class: "pp-tr" }, text) : null);
// 잠금 화면에서 내용을 숨겨 둔 사람이면 누가 보냈는지만 보인다.
const hushed = (n) => (peek.data.setup.preview ? n : { ...n, text: "새로운 알림", tr: "" });

// ---------- 앱 아이콘 ----------
const ICONS = {
  calls: { tone: ["#62dd7c", "#1fc04a"], mark: (c) => `<g transform="translate(14 14) scale(1.333)" fill="${c}">${GLYPHS.calls}</g>` },
  messages: { tone: ["#ffe256", "#fcca0c"], ink: "#3a2818", mark: (c) => `<path fill="${c}" d="M30 15c-10.300 0-18.500 6.500-18.500 14.500 0 5.100 3.300 9.600 8.400 12.200l-1.600 5.900c-.2.900.7 1.500 1.400 1l7-4.700c1.100.1 2.200.2 3.300.2 10.300 0 18.500-6.500 18.500-14.600S40.300 15 30 15z"/>` },
  search: { tone: ["#5fbcff", "#2479f5"], mark: (c) => `<circle cx="30" cy="30" r="16.500" fill="none" stroke="${c}" stroke-width="2.600"/><path fill="${c}" d="M38.500 21.500 33.200 33.200 21.500 38.500l5.300-11.700z"/>` },
  music: { tone: ["#ff6f86", "#f2304e"], mark: (c) => `<path fill="${c}" d="M25.500 41.500c0 3-2.700 5.300-5.900 5.300-2.700 0-4.700-1.600-4.700-4 0-2.700 2.600-4.800 5.800-4.800.7 0 1.300.1 1.800.2V21c0-1.200.8-2.200 2-2.400l15.400-3.500c1.400-.3 2.600.7 2.600 2.100v19.700c0 3-2.700 5.300-5.900 5.300-2.700 0-4.700-1.600-4.700-4 0-2.700 2.600-4.800 5.800-4.800.7 0 1.300.1 1.800.2v-9.300l-14 3.100z"/>` },
  pay: { tone: ["#4bb5a6", "#1f8f80"], mark: (c) => `<g transform="translate(14 14) scale(1.333)" fill="${c}">${GLYPHS.pay}</g>` },
  places: { tone: ["#7fd08a", "#3da45a"], mark: (c) => `<g transform="translate(14 14) scale(1.333)" fill="${c}">${GLYPHS.places}</g>` },
  sns: { tone: ["#ff9a5a", "#d8469c"], mark: (c) => `<rect x="15.5" y="15.5" width="29" height="29" rx="8.5" fill="none" stroke="${c}" stroke-width="3"/><circle cx="30" cy="30" r="7" fill="none" stroke="${c}" stroke-width="3"/><circle cx="38.3" cy="21.700" r="1.900" fill="${c}"/>` },
  voice: { tone: ["#9b8af5", "#6a55dc"], mark: (c) => `<path fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" d="M13.500 27.500v5M19 22.500v15M24.500 17v26M30 24v12M35.500 19.500v21M41 25v10M46.500 28v4"/>` },
  settings: { tone: ["#a9aeb8", "#757b86"], mark: (c) => `<g transform="translate(14 14) scale(1.333)" fill="${c}">${GLYPHS.settings}</g>` },
};
/** 갤럭시의 아이콘: 무늬 없는 한 가지 색에 흰 기호 */
const big = (name) => (c) => `<g transform="translate(14 14) scale(1.333)" fill="${c}">${GLYPHS[name]}</g>`;
const FLAT = {
  calls: ["#2fbe6c"], messages: ["#ffd83a", ICONS.messages.mark, "#3a2818"], sns: ["#e4548c", ICONS.sns.mark], music: ["#8b5cf0", ICONS.music.mark], pay: ["#3b7cf0"], places: ["#2fae86"], settings: ["#7a869a"], voice: ["#f0564f", big("mic")],
  search: ["#6f63ee", (c, bg) => `<circle cx="30" cy="30" r="11.5" fill="${c}"/><g transform="rotate(-28 30 30)" fill="none"><path stroke="${bg}" stroke-width="7" d="M17 31.500c6 4 20 4 26 0"/><ellipse cx="30" cy="30" rx="20" ry="6" stroke="${c}" stroke-width="2.800" stroke-dasharray="46 22 60"/></g>`],
  photos: ["#f0527e", (c, bg) => `${[0, 72, 144, 216, 288].map((r) => `<ellipse cx="30" cy="20.500" rx="6.800" ry="8.500" fill="${c}" transform="rotate(${r} 30 30)"/>`).join("")}<circle cx="30" cy="30" r="4.200" fill="${bg}"/>`],
  notes: ["#ff7d48", (c, bg) => `<rect x="17" y="14" width="26" height="32" rx="5" fill="${c}"/><path stroke="${bg}" stroke-width="2.600" stroke-linecap="round" d="M23 24h14M23 30.500h14M23 37h8"/>`],
  alarms: ["#46568f", (c) => `<circle cx="30" cy="30" r="15" fill="none" stroke="${c}" stroke-width="3"/><path fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M30 21.500V30l6 4"/>`],
};
let iconCount = 0;
/** 앱 아이콘 하나. look: color(아이폰), flat(갤럭시), dark(어두운 화면), white(흰 바탕에 색 기호) */
function iconArt(app, look, extra) {
  const id = `pp-i${iconCount++}`;
  const fade = (key, [a, b]) => `<linearGradient id="${key}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const svg = (tone, inner, more = "") => `<svg viewBox="0 0 60 60" aria-hidden="true"><defs>${fade(id, tone)}${more}</defs><path fill="url(#${id})" d="M0 0h60v60H0z"/>${inner}</svg>`;
  const night = look === "dark";
  const paper = night ? ["#2d2f35", "#1a1b1f"] : ["#ffffff", "#f6f6f8"];
  const ink = night ? "#ffffff" : "#1d1e22";
  if (look === "flat" && app !== "videos") {
    if (app === "calendar") return svg(["#21b3a0", "#21b3a0"], `<path fill="#ffffff" d="M16 13h28a5 5 0 0 1 5 5v26a5 5 0 0 1-5 5H16a5 5 0 0 1-5-5V18a5 5 0 0 1 5-5z"/><text x="30" y="40.500" text-anchor="middle" font-size="25" font-weight="600" fill="#21b3a0">${dayOf(peek.data.status.date)?.day ?? 1}</text>`);
    const [bg, mark = big(GLYPHS[app] ? app : GLYPHS[extra?.glyph] ? extra.glyph : "star"), on = "#ffffff"] = FLAT[app] ?? [extra?.color ?? "#7c8aa5"];
    return svg([bg, bg], mark(on, bg));
  }
  if (app === "calendar") {
    const day = dayOf(peek.data.status.date);
    return svg(paper, `<text x="30" y="18" text-anchor="middle" font-size="10.500" font-weight="700" fill="#f2554b">${day?.week ? `${day.week}요일` : "일정"}</text><text x="30" y="46.500" text-anchor="middle" font-size="29" font-weight="400" fill="${ink}">${day?.day ?? 1}</text>`);
  }
  if (app === "videos") return svg(paper, `<rect x="11" y="17.500" width="38" height="26" rx="7.500" fill="#f93232"/><path fill="#fff" d="M26 24.700v11.600l9.800-5.800z"/>`);
  if (app === "notes") return svg(paper, `<path fill="#ffce3d" d="M0 0h60v16H0z"/><path stroke="${night ? "#70747d" : "#c9ccd2"}" stroke-width="2.400" stroke-linecap="round" d="M12 27h36M12 36.500h36M12 46h21"/>`);
  if (app === "photos") {
    const petals = ["#ffb13d", "#ff7a59", "#f45c8c", "#b36be0", "#6b7ff0", "#45b4ee", "#4ccb92", "#b9d34a"];
    return svg(paper, petals.map((c, i) => `<rect x="24.500" y="10.500" width="11" height="18.500" rx="5.500" fill="${c}" opacity=".86" transform="rotate(${i * 45} 30 30)"/>`).join(""));
  }
  if (app === "alarms") {
    const turn = (deg, len) => `${(30 + Math.sin((deg * Math.PI) / 180) * len).toFixed(1)} ${(30 - Math.cos((deg * Math.PI) / 180) * len).toFixed(1)}`;
    return svg(look === "white" ? paper : ["#34363c", "#1b1c20"], `<circle cx="30" cy="30" r="20" fill="${look === "white" ? "#5b6ee0" : "#ffffff"}"/><path stroke="${look === "white" ? "#ffffff" : "#1b1c20"}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none" d="M${turn((ui.minutes % 720) / 2, 9.500)}L30 30L${turn((ui.minutes % 60) * 6, 14.500)}"/>`);
  }
  const color = extra?.color ?? "#7c8aa5";
  const icon = ICONS[app] ?? { tone: [mix(color, "#ffffff", 0.25), color], mark: (c) => `<g transform="translate(14 14) scale(1.333)" fill="${c}" color="${c}">${GLYPHS[extra?.glyph] ?? GLYPHS.star}</g>` };
  if (look === "color") return svg(icon.tone, icon.mark(icon.ink ?? "#ffffff"));
  return svg(paper, icon.mark(`url(#${id}m)`), fade(`${id}m`, icon.tone));
}
const WEEK = "일월화수목금토";
function dayOf(text) {
  const m = /(\d{1,2})\s*월\s*(\d{1,2})\s*일(?:\s*\(?([일월화수목금토])(?:요일|\)|$))?/.exec(text ?? "");
  return m ? { month: Number(m[1]), day: Number(m[2]), week: m[3] ?? "" } : null;
}

// 선으로 그린 작은 단추 그림
const LINES = {
  wifi: "M3 9.200a13 13 0 0 1 18 0M6.200 12.800a8.400 8.400 0 0 1 11.600 0M9.500 16.300a3.800 3.800 0 0 1 5 0M12 19.300v.1",
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400",
  moon: "M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z",
  plus: "M12 5v14M5 12h14", smile: "M12 3.500a8.500 8.500 0 1 1 0 17 8.500 8.500 0 0 1 0-17zM8.500 14c1.800 2.300 5.200 2.300 7 0M9 9.800v.4M15 9.800v.4", send: "M12 19V5.500M6 11l6-6 6 6", menu: "M4.500 7h15M4.500 12h15M4.500 17h15", more: "M5.500 12h.1M12 12h.1M18.500 12h.1",
  pen: "M11 5H6.500A2.500 2.500 0 0 0 4 7.500v10A2.500 2.500 0 0 0 6.500 20h10a2.500 2.500 0 0 0 2.500-2.500V13M10 14l.6-2.800L18.500 3.300a1.500 1.500 0 0 1 2.200 2.200l-7.900 7.900z", find: "M10.500 4a6.500 6.500 0 1 1 0 13 6.500 6.500 0 0 1 0-13zM15.500 15.500 20.500 20.500", clock: "M12 3.500a8.500 8.500 0 1 1 0 17 8.500 8.500 0 0 1 0-17zM12 7.500V12l3 2", right: "M9.500 5.500 16 12l-6.500 6.500",
  bell: "M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10 20.500h4", lockline: "M7 10.500V8a5 5 0 0 1 10 0v2.500M6.500 10.500h11a1.500 1.500 0 0 1 1.500 1.500v7a1.500 1.500 0 0 1-1.500 1.500h-11A1.500 1.500 0 0 1 5 19v-7a1.500 1.500 0 0 1 1.500-1.500z", share: "M12 14.500V3.500M8 7l4-4 4 4M7 10.500H5.500v10h13v-10H17", heartline: "M12 20S3.500 14.800 3.500 9A4.600 4.600 0 0 1 12 6.700 4.600 4.600 0 0 1 20.500 9C20.500 14.800 12 20 12 20z",
  torch: "M8 3.500h8v3.500l-2 3.500v10h-4v-10L8 7zM8 7h8M12 13v2", shutter: "M4 7.500h3.500L9 5h6l1.500 2.500H20a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8.500a1 1 0 0 1 1-1zM12 9.500a3.600 3.600 0 1 1 0 7.200 3.600 3.600 0 0 1 0-7.200z", out: "M7 17 17 7M9 7h8v8", in: "M17 7 7 17M15 17H7V9", cancelled: "M7 7l10 10M17 7 7 17", image: "M5 4.500h14A1.500 1.500 0 0 1 20.500 6v12a1.500 1.500 0 0 1-1.500 1.500H5A1.500 1.500 0 0 1 3.500 18V6A1.500 1.500 0 0 1 5 4.500zM4 17l5-5.500 4 4 2.500-2.500L20 17M15.500 8.500v.1",
  battery: "M4 8h13.500a1.500 1.500 0 0 1 1.500 1.500v5a1.500 1.500 0 0 1-1.500 1.500H4a1.500 1.500 0 0 1-1.500-1.500v-5A1.500 1.500 0 0 1 4 8zM21.500 10.800v2.400M5.500 11v2M8.500 11v2", text: "M4 18.500 9 6l5 12.500M5.700 14.500h6.600M15.500 18.500l2.700-7 2.800 7M16.500 16h3.400", sound: "M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a7.500 7.500 0 0 1 0 11", globe: "M12 3.500a8.500 8.500 0 1 1 0 17 8.500 8.500 0 0 1 0-17zM3.500 12h17M12 3.500c5 5 5 12 0 17M12 3.500c-5 5-5 12 0 17", mask: "M3.500 13.500h17M6.500 13.500l1.300-7.300a1.500 1.500 0 0 1 2.200-1l2 1 2-1a1.500 1.500 0 0 1 2.200 1l1.300 7.300M7.500 16a2.200 2.200 0 1 1 0 4.400 2.200 2.200 0 0 1 0-4.400zM16.500 16a2.200 2.200 0 1 1 0 4.400 2.200 2.200 0 0 1 0-4.400zM9.700 18.200h4.600", play: "M8.500 6v12l10-6z", pause: "M9 6v12M15 6v12", talk: "M12 4.500c-5 0-8.500 3-8.500 7 0 2.300 1.300 4.300 3.300 5.600L6 20.500l3.800-2.200c.700.100 1.400.200 2.200.200 5 0 8.500-3 8.500-7s-3.500-7-8.500-7z", moonline: "M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z",
};
function line(name, cls = "") {
  const el = h("span", { class: `pp-g ${cls}`.trim(), "aria-hidden": "true" });
  el.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round"><path d="${LINES[name]}"/></svg>`;
  return el;
}
const tools = (...names) => h("span", { class: "pp-tools", "aria-hidden": "true" }, names.map((n) => line(n)));

// ---------- 얼굴 사진 ----------
/** 저장된 이름이 방에 있는 누구인지 찾는다. */
function knownAs(name, here = room) {
  const clean = name.replace(/\s*[([].*$/, "").trim();
  return [...here.people, ...here.npcs].find((p) => p.name === clean || (clean.length > 1 && p.name.length > 1 && (clean.includes(p.name) || p.name.includes(clean))));
}
/** 방 사람이면 그 얼굴, 아니면 파스텔 색에 첫 글자. */
function avatar(name, lead, group = false) {
  const clean = name.replace(/\s*[([].*$/, '').trim();
  const friend = !group && !lead && knownAs(name);
  const known = !group && lead && room.me.avatar ? room.me : friend?.avatar ? friend : null;
  if (known) return face(known, "pp-ava");
  const tone = toneOf(name);
  const vars = { "--c": pastel(tone), "--c-ink": mix(tone, "#20242c", 0.45) };
  if (group || /\(\d+\)|단톡|단체|모임/.test(name)) return h("span", { class: "pp-ava pp-ava-group" }, [0, 1, 2, 3].map((i) => h("i", { vars: { "background-color": pastel(NAME_TONES[(hash(name) + i) % NAME_TONES.length]) } })));
  return h("span", { class: "pp-ava", vars }, /^[\d\-X*]+$/i.test(clean) ? glyph("visitor") : [...name.replace(/^[^\p{L}\p{N}]+/u, "")][0] ?? "?");
}
const noteCard = (n, onclick) =>
  h(onclick ? "button" : "div", { type: onclick ? "button" : null, class: "pp-notif", onclick }, avatar(n.from || "알림"), h("span", { class: "pp-notif-text" }, h("b", {}, n.from || "알림"), h("span", {}, n.text), trText(n.tr)), n.time && h("small", {}, n.time));

// ---------- 잠금 화면 ----------
function coverView() {
  const { device, status, notifications } = peek.data;
  const openIt = () => {
    ui.folded = false;
    if (device.model !== "flip") ui.unlocked = true;
    draw("in");
  };
  if (device.model === "letters")
    return h("button", { type: "button", class: "pp-cover", onclick: openIt }, h("span", { class: "pp-box-name" }, peek.name), h("span", { class: "pp-seal", "aria-hidden": "true" }, [...peek.name][0]), h("span", { class: "pp-cover-tip" }, "살짝 열기"));
  return h("button", { type: "button", class: "pp-cover", onclick: openIt }, h("span", { class: "pp-cover-date" }, status.date), clockEl("pp-cover-clock"), notifications[0] && h("span", { class: "pp-cover-note" }, `${notifications[0].from} · ${device.model === "folder" ? "문자 왔어요" : hushed(notifications[0]).text}`), h("span", { class: "pp-cover-tip" }, "눌러서 펼치기"));
}

function lockView() {
  const { device, setup, status, lock, notifications } = peek.data;
  const unlock = () => {
    ui.unlocked = true;
    ui.typed = "";
    ui.pad = false;
    draw("in");
  };
  if (device.model === "folder") return homeView();
  const kind = maker();
  const tip = { pin: "눌러서 열기", pattern: "눌러서 패턴 그리기", face: "얼굴로 잠겨 있어요", none: "잠겨 있지 않아요" }[setup.lock];
  const locked = setup.lock !== "none";
  const foot = kind === "galaxy"
    ? [h("i", { "aria-hidden": "true" }, glyph("calls")), h("span", { class: "pp-lock-tip" }, locked && glyph(setup.lock === "face" ? "visitor" : "finger"), tip), h("i", { "aria-hidden": "true" }, glyph("camera"))]
    : [h("i", { "aria-hidden": "true" }, line("torch")), h("span", { class: "pp-lock-tip" }, locked && kind !== "iphone" && glyph("lock"), tip), h("i", { "aria-hidden": "true" }, line("shutter"))];
  if (!ui.pad)
    return h("div", { class: "pp-lock" },
      h("button", { type: "button", class: "pp-lock-face", "aria-label": "잠금 화면 열기", onclick: () => { if (setup.lock === "none") return unlock(); ui.pad = true; draw("in"); } },
        kind === "iphone" && locked && h("span", { class: "pp-lock-shut", "aria-hidden": "true" }, glyph("lock")), h("span", { class: "pp-lock-date" }, status.date),
        device.model === "galaxy" ? h("span", { class: "pp-lock-clock pp-stack" }, clockEl("", "h"), clockEl("", "m")) : clockEl("pp-lock-clock"),
        h("span", { class: "pp-lock-notes" }, notifications.map((n) => noteCard(hushed(n)))), h("span", { class: "pp-lock-foot" }, foot)));
  const borrow = h("button", { type: "button", class: "pp-finger", onclick: unlock }, glyph(byFace() ? "visitor" : "finger"), byFace() ? `잠든 ${peek.name}의 얼굴에 비추기` : `잠든 ${peek.name}의 손가락 빌리기`);
  if (setup.lock === "pattern")
    return h("div", { class: "pp-lock pp-pin" }, h("p", { class: "pp-pin-title" }, ui.wrong ? "패턴이 맞지 않아요" : "패턴을 그려서 잠금 풀기"), lock.hint && h("p", { class: "pp-pin-hint" }, `액정에 남은 손자국: ${lock.hint}`), patternPad(lock.pin, unlock), borrow);
  const pass = "비밀번호";
  const dots = h("div", { class: "pp-dots", role: "status", "aria-label": `${ui.typed.length}자리 입력함` }, [0, 1, 2, 3].map((i) => h("i", { class: i < ui.typed.length ? "on" : null })));
  const press = (n) => {
    ui.typed += n;
    if (ui.typed.length < 4) return draw();
    if (ui.typed === lock.pin) return unlock();
    ui.typed = "";
    ui.wrong = true;
    draw();
    screen.querySelector(".pp-dots")?.classList.add("pp-shake");
  };
  return h("div", { class: "pp-lock pp-pin" },
    h("p", { class: "pp-pin-title" }, ui.wrong ? `${pass}가 아니에요` : setup.lock === "face" ? `얼굴을 알아보지 못했어요. ${pass} 입력` : `${pass} 입력`), dots,
    lock.hint && h("p", { class: "pp-pin-hint" }, `짐작 가는 숫자: ${lock.hint}`),
    h("div", { class: "pp-pins" }, ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "←"].map((n) => (n ? h("button", { type: "button", class: n === "←" ? "pp-del" : null, onclick: () => { if (n === "←") { ui.typed = ui.typed.slice(0, -1); draw(); } else press(n); }, "aria-label": n === "←" ? "지우기" : n }, n === "←" ? "지우기" : n) : h("i", {})))),
    borrow);
}
function patternPad(pin, unlock) {
  const answer = patternPath([...pin].map(Number)).join("");
  let path = [];
  let dragged = false;
  const dots = Array.from({ length: 9 }, (_, i) => h("button", { type: "button", "data-n": i + 1, "aria-label": `${i + 1}번 점`, onclick: (e) => { if (e.detail === 0) { add(i + 1); check(); } } }, h("i", {})));
  const line = h("span", { class: "pp-trace", "aria-hidden": "true" });
  const pad = h("div", { class: "pp-pattern" }, line, dots);
  const spot = (n) => [((n - 1) % 3) * 33.33 + 16.67, Math.floor((n - 1) / 3) * 33.33 + 16.67];
  const add = (n) => {
    if (path.includes(n)) return;
    path = patternPath([...path, n]);
    for (const el of dots) el.classList.toggle("on", path.includes(Number(el.dataset.n)));
    line.innerHTML = `<svg viewBox="0 0 100 100"><polyline points="${path.map((p) => spot(p).join(",")).join(" ")}"/></svg>`;
  };
  const check = (done = false) => {
    if (path.join("") === answer) return unlock();
    if (!done && path.length < answer.length) return;
    ui.wrong = true;
    draw();
    screen.querySelector(".pp-pattern")?.classList.add("pp-shake");
  };
  const touch = (e) => {
    const n = Number(document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-n]")?.dataset.n);
    if (n) {
      dragged ||= path.length > 0 && e.type === "pointermove" && !path.includes(n);
      add(n);
    }
  };
  pad.addEventListener("pointerdown", (e) => { dragged = false; touch(e); });
  pad.addEventListener("pointermove", (e) => { if (e.buttons) touch(e); });
  pad.addEventListener("pointerup", () => path.length && check(dragged));
  return pad;
}

// ---------- 홈 화면 ----------
function iconBox(app) {
  const extra = app.startsWith("extra:") ? peek.data.extra[Number(app.slice(6))] : null;
  const { model } = peek.data.device;
  const box = h("span", { class: "pp-icon" });
  if (model === "qwerty" || model === "letters") box.append(glyph(extra?.glyph ?? ((isLetters() && LETTER_GLYPHS[app]) || app)));
  else box.innerHTML = iconArt(app, model === "gaming" ? "dark" : model === "budget" ? "white" : maker() === "galaxy" ? "flat" : "color", extra);
  return box;
}
function appIcon(app) {
  const extra = app.startsWith("extra:");
  const unread = app === "messages" ? peek.data.messages.reduce((n, t) => n + t.unread, 0) : app === "calls" ? peek.data.calls.filter((c) => c.kind === "missed").length : 0;
  return h("button", { type: "button", class: "pp-app", onclick: () => go(extra ? "extra" : app, extra ? Number(app.slice(6)) : undefined) },
    h("span", { class: "pp-icon-wrap" }, iconBox(app), unread > 0 && h("em", {}, unread > 99 ? "99+" : unread)), h("span", { class: "pp-app-name" }, labelOf(app)));
}

function homeView() {
  const { data } = peek;
  const { model } = data.device;
  const apps = appsOf(data);
  if (model === "folder" && !ui.menu)
    return h("div", { class: "pp-fhome" }, clockEl("pp-fclock"), h("span", {}, data.status.date), data.notifications[0] && h("button", { type: "button", class: "pp-fnote", onclick: () => { ui.unlocked = true; ui.menu = true; go("messages"); } }, `새 문자 ${data.messages.reduce((n, t) => n + t.unread, 0) || data.notifications.length}건`));
  if (model === "folder") return h("div", { class: "pp-home pp-fmenu" }, apps.map(appIcon));
  if (model === "letters")
    return h("div", { class: "pp-home pp-drawer" }, h("p", { class: "pp-drawer-title" }, `${peek.name}의 편지함`), h("div", { class: "pp-things" }, apps.map(appIcon)));
  if (model === "qwerty")
    return h("div", { class: "pp-home pp-qhome" }, h("div", { class: "pp-qtop" }, clockEl("pp-qclock"), h("span", {}, data.status.date)), h("div", { class: "pp-apps" }, apps.map(appIcon)));
  const dock = ["calls", "messages", "search", "music", "photos"].filter((k) => apps.includes(k)).slice(0, 4);
  let rest = apps.filter((k) => !dock.includes(k));
  const { home, folderName } = data.setup;
  const sorted = home === "folder" ? rest.filter((k) => !k.startsWith("extra:") && !["photos", "videos", "sns", "settings"].includes(k)) : [];
  if (ui.folder && sorted.length)
    return h("div", { class: "pp-home pp-folder-open", onclick: (e) => { if (e.target === e.currentTarget) { ui.folder = false; draw("out"); } } }, h("b", {}, folderName || "폴더"), h("div", { class: "pp-apps" }, sorted.map(appIcon)));
  rest = rest.filter((k) => !sorted.includes(k));
  const folder = sorted.length > 0 && h("button", { type: "button", class: "pp-app", onclick: () => { ui.folder = true; draw("in"); } }, h("span", { class: "pp-icon-wrap" }, h("span", { class: "pp-icon pp-folder" }, sorted.slice(0, 9).map(iconBox))), h("span", { class: "pp-app-name" }, folderName || "폴더"));
  const event = data.calendar[0];
  const day = dayOf(data.status.date);
  const shot = shelves().open.map((i) => data.photos[i]).find((p) => p.img);
  const kind = maker();
  const widget =
    model === "slab"
      ? h("div", { class: "pp-widgets" },
          h("button", { type: "button", class: "pp-widget", onclick: () => go(data.calendar.length ? "calendar" : "settings") }, h("small", {}, day?.week ? `${day.week}요일` : data.status.date), day && h("strong", {}, day.day), h("span", {}, event ? [h("b", {}, event.title), event.date] : "오늘은 일정이 없어요")),
          shot
            ? photoOn(h("button", { type: "button", class: "pp-widget pp-w-photo", "aria-label": `사진: ${shot.caption}`, onclick: () => go("photos") }), shot, true)
            : h("button", { type: "button", class: "pp-widget", onclick: () => go("notes") }, h("small", {}, "메모"), h("em", {}, data.notes.find((n) => !n.locked)?.title ?? `배터리 ${data.status.battery}%`), h("span", {}, data.notes.find((n) => !n.locked)?.body.split("\n")[0] ?? "")))
      : kind === "galaxy"
        ? h("button", { type: "button", class: "pp-gcard", onclick: () => go(event ? "calendar" : "settings") }, h("span", {}, clockEl(""), h("small", {}, data.status.date)), h("span", {}, event ? [h("small", {}, event.date), h("b", {}, event.title)] : h("small", {}, "오늘은 일정이 없어요")))
        : model !== "home" && h("div", { class: "pp-bigclock" }, clockEl(""), h("span", {}, data.status.date));
  const above = model === "slab" ? h("span", { class: "pp-isearch", "aria-hidden": "true" }, line("find"), "검색") : kind === "galaxy" && h("span", { class: "pp-gpages", "aria-hidden": "true" }, h("i", {}), h("i", {}), h("i", {}));
  return h("div", { class: "pp-home pp-decked" },
    h("div", { class: "pp-deck" }, home !== "minimal" && widget, home !== "minimal" && kind === "galaxy" && h("div", { class: "pp-gsearch", "aria-hidden": "true" }, line("find"), h("span", {}, "검색"), glyph("mic")), h("div", { class: "pp-apps" }, folder, rest.map(appIcon))),
    above, h("div", { class: "pp-dock" }, dock.map(appIcon)));
}

// ---------- 앱 화면 ----------
const onceMore = () => (byFace() ? "얼굴에 한 번 더 비추기" : "손가락 한 번 더 빌리기");
const page = (title, kids, { cls = "", end = false, foot = null, sub = "", big = false, right = null } = {}) =>
  h("div", { class: `pp-page ${cls}${big ? " pp-has-big" : ""}`.trim() },
    h("div", { class: "pp-bar" }, h("button", { type: "button", class: "pp-back", "aria-label": "뒤로", onclick: goBack }, glyph("back")), h("span", { class: "pp-bar-title" }, title), right ?? h("i", {})),
    h("div", { class: "pp-scroll", "data-end": end ? "" : null }, big && h("h3", { class: "pp-big" }, title, sub && h("small", {}, sub)), kids), foot);
const row = ({ lead, title, sub, tr, end, badge, onclick, cls = "" }) =>
  h(onclick ? "button" : "div", { type: onclick ? "button" : null, class: `pp-row ${cls}`.trim(), onclick }, lead, h("span", { class: "pp-row-main" }, h("span", { class: "pp-row-title" }, title), tr, sub && h("span", { class: "pp-row-sub" }, sub)), (end || badge) && h("span", { class: "pp-row-end" }, end, badge));
const inset = (rows, cls = "") => h("div", { class: `pp-list ${cls}`.trim() }, rows);
/** 아직 안 그린 셀카 한 장은 프로필 사진으로 대신한다. 여러 장이 똑같아 보이지 않게 첫 장에만 쓴다. */
const realPhoto = (p) => {
  if (p.img || !p.scene) return p.img;
  const first = peek.data.photos.find((x) => !x.trash && x.scene === p.scene && (p.scene === "me" || x.kind === "got"));
  return first !== p && peek.data.photos.includes(p) ? "" : p.scene === "me" ? person.avatar : room.me.avatar;
};
/** el의 배경에 사진을 깐다. 아직 그림이 없으면 파스텔 단색이다. */
function photoOn(el, p, small = false) {
  const real = realPhoto(p);
  el.style.setProperty(real ? "background-image" : "background-color", real ? photoUrl(real, small) : pastel(p.tone[0]));
  if (!real) el.style.setProperty("--c-ink", mix(p.tone[0], "#20242c", 0.6));
  return el;
}
const round = (kid, tone) => h("span", { class: "pp-round", vars: tone ? { "--c": pastel(tone), "--c-ink": mix(tone, "#20242c", 0.45) } : null }, kid);

/** "[ ] "나 "[x] "로 시작하는 줄은 체크 상자로 보인다. */
const noteBody = (text) =>
  h("div", { class: "pp-body" }, text.split("\n").map((t) => {
    const box = /^\s*(?:[-•]\s*)?\[([ xX])\]\s*(.*)$/.exec(t);
    return box ? h("p", { class: `pp-todo${box[1] === " " ? "" : " done"}` }, h("i", { "aria-hidden": "true" }), h("span", {}, box[2])) : h("p", {}, t || "\u00a0");
  }));
// ---------- 앨범 ----------
/** 사진이 어떻게 이 휴대폰에 들어왔는지 */
function kindText(p) {
  const n = room.me.name;
  if (isLetters())
    return { own: "직접 그린 그림", got: `${josa(n, "이", "가")} 보내 준 그림`, sent: `${n}에게 보낸 그림`, together: `${josa(n, "과", "와")} 함께 있는 그림`, of: `${josa(n, "을", "를")} 그린 그림`, secret: `${n} 몰래 그린 그림`, show: `${n}에게 보여 주려고 그린 그림`, by: `${josa(n, "이", "가")} 여기에 그려 둔 그림` }[p.kind] ?? "";
  return { own: "직접 찍은 사진", got: `${josa(n, "이", "가")} 보낸 사진`, sent: `${n}에게 보낸 사진`, together: `${josa(n, "과", "와")} 함께 찍은 사진`, of: `${josa(n, "을", "를")} 찍은 사진`, secret: `${n} 몰래 찍은 사진`, show: `${n}에게 보여 주려고 찍은 사진`, by: `${josa(n, "이", "가")} 이 휴대폰으로 찍어 둔 사진` }[p.kind] ?? (p.from ? `'${p.from}' 방의 사진` : "");
}
/** 사진에 적힌 때가 며칠 전인지. 알 수 없으면 null이다. */
function ageOf(time, today) {
  const t = String(time ?? "");
  const [, n, unit] = /(\d+)\s*(일|주|개월|달|년)\s*전/.exec(t) ?? [];
  if (n) return n * { 일: 1, 주: 7, 개월: 30, 달: 30, 년: 365 }[unit];
  const month = Number(/(\d{1,2})\s*월/.exec(t)?.[1]);
  if (month && today) {
    const past = (today.month - month) * 30.4 + today.day - (dayOf(t)?.day ?? 15);
    return (past < 0 ? past + 365 : past) + (/작년|지난해/.test(t) ? 365 : /\d{4}\s*년/.test(t) ? 400 : 0);
  }
  if (/작년|지난해|\d{4}\s*년/.test(t)) return 365;
  if (/지난달/.test(t)) return 30;
  if (/지난주/.test(t)) return 8;
  if (/그저께|그제/.test(t)) return 2;
  if (/어제|어젯밤/.test(t)) return 1;
  const week = /([일월화수목금토])요일/.exec(t)?.[1];
  if (week && today?.week) return (WEEKDAY.indexOf(today.week) - WEEKDAY.indexOf(week) + 7) % 7 || 7;
  return /오늘|방금|오전|오후|새벽|아침|점심|저녁|\d:\d{2}/.test(t) ? 0 : null;
}
/** 최근 사진이 앞에 오는 순서 */
function photoOrder() {
  const today = dayOf(peek.data.status.date);
  let age = 0;
  return peek.data.photos.map((p, i) => ({ i, age: (age = ageOf(p.time, today) ?? age) })).sort((a, b) => a.age - b.age || a.i - b.i).map((x) => x.i);
}
/** 주인이 만든 앨범이 먼저, 저절로 생기는 앨범이 뒤에 온다. */
function shelves() {
  const { photos, albums } = peek.data;
  const order = photoOrder();
  const live = order.filter((i) => !photos[i].trash);
  const made = [...albums, ...[...new Set(live.map((i) => photos[i].album))].filter((name) => name && !albums.some((a) => a.name === name)).map((name) => ({ name, locked: false }))];
  const hidden = new Set(made.filter((a) => a.locked).map((a) => a.name));
  const open = live.filter((i) => !hidden.has(photos[i].album));
  const own = made.map((a) => ({ key: `=${a.name}`, name: a.name, locked: a.locked, items: live.filter((i) => photos[i].album === a.name) }));
  const auto = [
    { key: "own", name: isLetters() ? "직접 그린 그림" : "직접 찍은 사진", items: open.filter((i) => ["own", "of", "secret", "show"].includes(photos[i].kind)) },
    { key: "talk", name: isLetters() ? "주고받은 그림" : "주고받은 사진", items: open.filter((i) => ["got", "sent"].includes(photos[i].kind) || photos[i].from) },
    { key: "trash", name: isLetters() ? "찢어 둔 그림" : "최근 삭제된 항목", items: order.filter((i) => photos[i].trash) },
  ].filter((a) => a.items.length);
  return { open, folders: [...own, ...auto] };
}
const photoGrid = (roll) =>
  h("div", { class: "pp-grid" }, roll.map((i) => {
    const p = peek.data.photos[i];
    const name = p.caption || kindText(p) || "사진";
    return photoOn(h("button", { type: "button", class: "pp-shot", "aria-label": name, onclick: () => { ui.roll = roll; go("photo", i); } }, !realPhoto(p) && h("span", {}, name)), p, true);
  }));
const drawAll = (roll) => {
  const left = roll.map((i) => peek.data.photos[i]).filter((p) => !p.img);
  return paintButton(left, `남은 ${isLetters() ? "그림" : "사진"} ${left.filter((p) => p.draw).length}장 모두 뽑기`);
};
/** 열어 본 사진에 아직 그림이 없으면 그 한 장만 그린다. 실패하거나 멈추면 단추를 누를 때까지 저절로 그리지 않는다. */
function paintOnLook(p) {
  if (!settings.paintShots || painting || ui.restPaint || p.img || !p.draw) return;
  queueMicrotask(() => void paint([p]));
}

const snsAccount = () => peek.data.sns.accounts[clamp(ui.account ?? 0, 0, Math.max(0, peek.data.sns.accounts.length - 1))];
const count = (n) => (n >= 10_000 ? `${(n / 10_000).toFixed(n >= 100_000 ? 0 : 1).replace(/\.0$/, "")}만` : n.toLocaleString("ko-KR"));
/** 음성 메모의 소리 모양. 제목이 같으면 늘 같은 모양이다. */
function wave(seed, bars) {
  let x = hash(seed) || 1;
  return h("span", { class: "pp-wave", "aria-hidden": "true" }, Array.from({ length: bars }, (_, i) => {
    x = (x * 16807) % 2147483647;
    return h("i", { vars: { "--h": `${Math.round(18 + (x % 60) * (0.55 + 0.45 * Math.sin(i / 3)))}%` } });
  }));
}
const VIEWS = {
  messages() {
    const sorted = peek.data.messages.map((t, i) => [t, i]).sort((a, b) => Number(b[0].pinned) - Number(a[0].pinned));
    return page(labelOf("messages"), h("div", { class: "pp-chats" }, sorted.map(([t, i]) =>
      row({ lead: avatar(t.name, t.lead, t.group), title: h("span", {}, t.name, t.pinned && h("i", { class: "pp-pin-mark", title: "맨 위에 고정함" }, "고정")), sub: t.draft ? h("span", {}, h("b", { class: "pp-draft" }, "쓰다 만 글 "), readable(t.draft, t.draftTr)) : t.lines.at(-1)?.deleted ? "삭제된 메시지입니다" : t.lines.at(-1)?.img ? "사진을 보냈습니다" : readable(t.lines.at(-1)?.text, t.lines.at(-1)?.tr), end: h("small", {}, t.time), badge: t.unread > 0 && h("em", {}, t.unread > 300 ? "300+" : t.unread), onclick: () => go("thread", i) }))), { cls: "pp-talk", big: true, right: tools("find", "pen") });
  },
  thread(i) {
    const t = peek.data.messages[i];
    t.unread = 0;
    const talk = !isLetters();
    const lines = t.lines.map((l, k) => {
      const id = `${i}:${k}`;
      const before = t.lines[k - 1], after = t.lines[k + 1];
      const fresh = Boolean(l.day) && l.day !== before?.day;
      const first = fresh || !before || before.me !== l.me || before.who !== l.who;
      const name = t.group && l.who ? l.who : t.name;
      const last = !after || after.me !== l.me || after.who !== l.who || Boolean(after.time && l.time && after.time !== l.time);
      const hiddenLine = l.deleted && !ui.opened.has(id);
      const bubble = hiddenLine ? h("button", { type: "button", class: "pp-bubble pp-gone", onclick: () => { ui.opened.add(id); draw(); } }, "삭제된 메시지입니다", h("small", {}, "눌러서 되살리기")) : l.img ? h("img", { class: "pp-bubble-img", src: thumb(l.img), alt: "보낸 사진", loading: "lazy", decoding: "async" }) : h("span", { class: `pp-bubble${l.deleted ? " pp-revived" : ""}` }, l.text, trText(l.tr));
      return [talk && fresh && h("p", { class: "pp-daypill" }, l.day), h("div", { class: `pp-line${l.me ? " me" : ""}${first ? " first" : ""}` }, !l.me && talk && (first ? avatar(name, t.lead || name === room.me.name) : h("i", { class: "pp-ava-gap" })), h("span", { class: "pp-said" }, first && !l.me && talk && h("span", { class: "pp-who" }, name), bubble), last && (l.time || l.read != null) && h("small", { class: "pp-time" }, l.read != null && h("b", {}, l.read ? "읽음" : "1"), l.time))];
    });
    if (replies.has(t)) lines.push(h("div", { class: "pp-line first" }, avatar(t.name, false, t.group), h("span", { class: "pp-bubble pp-dots", role: "status", "aria-label": "답을 쓰는 중" }, h("i", {}), h("i", {}), h("i", {}))));
    if (ui.said.get(i)) lines.push(h("p", { class: "pp-c-note" }, ui.said.get(i), ui.retry === i && h("button", { type: "button", onclick: () => void answer(i) }, "다시 물어보기")));
    const when = /오전|오후|방금|:/.test(t.time) ? peek.data.status.date : t.time;
    const view = page(t.name, [olderButton(i), talk && when && !t.lines[0]?.day && h("p", { class: "pp-daypill" }, when), ...lines], { cls: "pp-thread", end: true, right: tools("find", "menu"), foot: composer(i) });
    // 콘보방에 남은 말은 공짜라서, 맨 위까지 올리면 저절로 이어진다.
    const scroll = view.querySelector(".pp-scroll");
    let y = 0;
    scroll.addEventListener("scroll", () => {
      const up = scroll.scrollTop < y;
      y = scroll.scrollTop;
      if (up && y < 10 && t.real && !t.begun && !olds.get(t) && t.lines.length < OLDER_MAX) void pullOlder(peek, i, room, person);
    }, { passive: true });
    return view;
  },
  calls: () => page(labelOf("calls"), inset(peek.data.calls.map((c) =>
    row({ cls: c.kind === "missed" ? "pp-missed" : "", lead: avatar(c.name, peek.data.messages.some((t) => t.lead && t.name === c.name)), title: c.name, sub: h("span", { class: "pp-kind" }, !isLetters() && line(c.kind === "missed" ? "in" : c.kind), [isLetters() ? { out: "찾아감", in: "찾아옴", missed: "만나지 않음", cancelled: "돌아섬" }[c.kind] : { out: "건 전화", in: "받은 전화", missed: "부재중", cancelled: "걸다가 끊음" }[c.kind], c.length].filter(Boolean).join(" · ")), end: h("small", {}, c.time) }))), { big: true, right: tools("find", "more") }),
  search() {
    const { search, web } = peek.data;
    const end = (x) => h("small", {}, x.time);
    const site = (x) => h("span", { class: "pp-fav", vars: { "--c": pastel(toneOf(x.site || x.title)), "--c-ink": mix(toneOf(x.site || x.title), "#20242c", 0.45) } }, [...(x.site || x.title)][0]);
    const lists = {
      search: () => inset(search.map((x) => row({ lead: line("clock", "pp-lead-ic"), title: x.q, tr: trText(x.tr), end: end(x) }))),
      visits: () => inset(web.visits.map((x) => row({ lead: site(x), title: x.title, tr: trText(x.tr), sub: [x.site, x.n > 1 && `${x.n}번 열어 봄`].filter(Boolean).join(" · "), end: end(x) }))),
      tabs: () => h("div", { class: "pp-tabs" }, web.tabs.map((x) => h("div", { class: `pp-tab${x.secret ? " pp-secret" : ""}` }, h("small", {}, x.secret ? line("mask") : site(x), x.secret ? "시크릿 탭" : x.site), h("b", {}, x.title, trText(x.tr)), x.secret && x.site && h("span", {}, x.site)))),
      marks: () => inset(web.marks.map((x) => row({ lead: site(x), title: x.title, tr: trText(x.tr), sub: x.site }))),
    };
    const names = { search: "검색 기록", visits: "방문 기록", tabs: "열린 탭", marks: "즐겨찾기" };
    const open = Object.keys(names).filter((k) => (k === "search" ? search : web[k]).length);
    if (!open.includes(ui.web)) ui.web = open[0];
    return page(labelOf("search"), [
      !isLetters() && h("div", { class: "pp-omni", "aria-hidden": "true" }, line("find"), h("span", {}, "검색 또는 주소 입력")),
      open.length > 1 && h("div", { class: "pp-seg", role: "tablist" }, open.map((k) => h("button", { type: "button", role: "tab", "aria-selected": String(k === ui.web), onclick: () => { ui.web = k; draw(); } }, names[k]))),
      lists[ui.web](),
    ], { big: true });
  },
  sns() {
    const { accounts, liked, visited } = peek.data.sns;
    const me = snsAccount();
    const mark = (a) => (a.secret ? h("span", { class: "pp-ava", vars: { "--c": pastel(toneOf(a.handle)), "--c-ink": mix(toneOf(a.handle), "#20242c", 0.45) } }, [...a.handle.replace(/^[^\p{L}\p{N}]+/u, "")][0] ?? "?") : face(person, "pp-ava"));
    const num = (label, n) => h("span", {}, h("b", {}, count(n)), label);
    const post = (p) => {
      const shot = peek.data.photos[p.photo];
      return h("article", { class: "pp-post" },
        shot && photoOn(h("div", { class: `pp-post-photo${realPhoto(shot) ? "" : " plain"}` }, !realPhoto(shot) && h("span", {}, shot.caption)), shot),
        p.text && h("p", {}, p.text, trText(p.tr)),
        h("small", {}, line("heartline"), count(p.likes), p.comments.length > 0 && [line("talk"), p.comments.length], h("span", {}, p.time)),
        p.comments.map((c) => h("p", { class: "pp-comment" }, h("b", {}, c.name), c.text, trText(c.tr))));
    };
    const lists = {
      posts: () => (me?.posts.length ? me.posts.map(post) : h("p", { class: "pp-empty" }, "올린 글이 없어요")),
      liked: () => inset(liked.map((x) => row({ lead: round([...x.name][0] ?? "?", toneOf(x.name)), title: x.name, sub: readable(x.text, x.tr), end: h("small", {}, x.time) }))),
      visited: () => inset(visited.map((x) => row({ lead: round([...x.name][0], toneOf(x.name)), title: x.name, sub: x.n > 1 ? `${x.n}번 들어가 봄` : "한 번 들어가 봄", end: h("small", {}, x.time) }))),
    };
    const names = { posts: "게시물", liked: "좋아요", visited: "찾아본 계정" };
    const open = Object.keys(names).filter((k) => (k === "posts" ? me : peek.data.sns[k].length));
    if (!open.includes(ui.feed)) ui.feed = open[0];
    return page(labelOf("sns"), [
      accounts.length > 1 && h("div", { class: "pp-accounts" }, accounts.map((a, i) => h("button", { type: "button", "aria-pressed": String(a === me), onclick: () => { ui.account = i; ui.feed = "posts"; draw(); } }, mark(a), h("span", {}, a.handle), a.secret && line("lockline")))),
      me && h("div", { class: "pp-profile" }, mark(me), h("div", { class: "pp-counts" }, num("게시물", me.posts.length), num("팔로워", me.followers), num("팔로잉", me.following)),
        h("p", {}, h("b", {}, me.name || me.handle), me.secret && h("small", {}, "비공개 계정"), me.bio && h("span", {}, me.bio, trText(me.tr)))),
      open.length > 1 && h("div", { class: "pp-seg", role: "tablist" }, open.map((k) => h("button", { type: "button", role: "tab", "aria-selected": String(k === ui.feed), onclick: () => { ui.feed = k; draw(); } }, names[k]))),
      lists[ui.feed](),
    ], { cls: "pp-sns", right: tools("heartline", "menu") });
  },
  voice: () => page(labelOf("voice"), inset(peek.data.voice.map((v, i) =>
    row({ lead: round(line("play"), "#8f7bf0"), title: h("span", {}, v.title, trText(v.titleTr)), sub: [v.time, v.to && `${v.to}에게 · 보내지 않음`].filter(Boolean).join(" · "), end: h("small", {}, v.length), onclick: () => go("clip", i) }))), { big: true, sub: `${peek.data.voice.length}개`, right: tools("find", "more") }),
  clip(i) {
    const v = peek.data.voice[i];
    const said = v.body.split("\n").map((t) => t.trim()).filter(Boolean);
    const trs = v.tr.split("\n").map((t) => t.trim()).filter(Boolean);
    const paired = trs.length === said.length;
    const [mm, ss] = v.length.split(":").map(Number);
    const mine = ui;
    let heard = ui.heard.get(i) ?? 0;
    let timer = 0;
    const rows = said.map((t, k) => h("p", {}, t, paired && trText(trs[k])));
    const bars = wave(v.title + v.length, 46);
    const now = h("small", {});
    const button = h("button", { type: "button", class: "pp-play", onclick: () => (timer ? stop() : play()) });
    const all = h("button", { type: "button", class: "pp-all", onclick: () => { stop(); heard = said.length; show(); } }, "글로 바로 보기");
    const show = () => {
      mine.heard.set(i, heard);
      rows.forEach((el, k) => { el.hidden = k >= heard; });
      const part = heard / said.length;
      bars.childNodes.forEach((el, k) => el.classList.toggle("on", k / bars.childNodes.length < part));
      const at = Math.round((mm * 60 + ss) * part);
      now.textContent = `${Math.floor(at / 60)}:${String(at % 60).padStart(2, "0")}`;
      all.hidden = heard >= said.length;
      button.replaceChildren(line(timer ? "pause" : "play"));
      button.setAttribute("aria-label", timer ? "멈추기" : "듣기");
    };
    const stop = () => { marinara.clearTimeout(timer); timer = 0; show(); };
    const step = () => {
      if (ui !== mine || !button.isConnected) return;
      if (heard >= said.length) return stop();
      heard += 1;
      show();
      rows[heard - 1].scrollIntoView({ block: "nearest" });
      timer = marinara.setTimeout(step, clamp(said[heard - 1].length * 110, 1200, 4200));
    };
    const play = () => { if (heard >= said.length) heard = 0; timer = marinara.setTimeout(step, 350); show(); };
    show();
    return page(labelOf("voice"), [
      h("div", { class: "pp-clip-head" }, h("h4", {}, v.title, trText(v.titleTr)), h("small", {}, [v.time, v.to && `${v.to}에게 · 보내지 않음`].filter(Boolean).join(" · "))),
      bars, h("div", { class: "pp-clock-row" }, now, h("small", {}, v.length)), h("div", { class: "pp-play-row" }, button), all,
      h("div", { class: "pp-heard" }, rows, !paired && v.tr && settings.showTr && h("p", { class: "pp-tr" }, v.tr)),
    ], { cls: "pp-voice", right: tools("share", "more") });
  },
  videos() {
    const { history, subs, later } = peek.data.videos;
    const clip = (v) => h("div", { class: "pp-clip" },
      h("span", { class: "pp-thumb", vars: { "--c": pastel(toneOf(v.title)), "--c-ink": mix(toneOf(v.title), "#20242c", 0.35) } }, line("play"), v.length && h("small", {}, v.length), v.time && v.seen > 0 && h("i", { vars: { "--seen": `${v.seen}%` } })),
      h("span", { class: "pp-clip-text" }, h("b", {}, v.title), trText(v.tr), h("small", {}, v.channel), v.time && h("small", {}, [v.time, v.n > 1 && `${v.n}번 봄`].filter(Boolean).join(" · "))));
    return page(labelOf("videos"), [
      subs.length > 0 && h("div", { class: "pp-subs" }, subs.map((c) => h("span", {}, round([...c][0], toneOf(c)), h("small", {}, c)))),
      h("h5", {}, "시청 기록"), history.map(clip), later.length > 0 && h("h5", {}, "나중에 볼 동영상"), later.map(clip),
    ], { big: true, cls: "pp-tube", right: tools("find", "more") });
  },
  notes: () => page(labelOf("notes"), h("div", { class: "pp-notes" }, peek.data.notes.map((n, i) =>
    h("button", { type: "button", class: "pp-note-card", onclick: () => go("note", i) }, h("b", {}, n.title, trText(n.titleTr)), h("span", {}, n.locked ? [glyph("lock"), " 잠긴 메모"] : readable(n.body, n.tr).replace(/^\s*(?:[-•]\s*)?\[[ xX]\]\s*/gm, "· ")), n.time && h("small", {}, n.time)))), { big: true, sub: `${peek.data.notes.length}개`, right: tools("find", "pen") }),
  note(i) {
    const n = peek.data.notes[i];
    if (n.locked && !ui.opened.has(`n${i}`))
      return page(labelOf("notes"), h("div", { class: "pp-locked" }, glyph("lock"), h("b", {}, isLetters() ? "끈으로 묶여 있어요" : "이 메모는 잠겨 있어요"), h("button", { type: "button", onclick: () => { ui.opened.add(`n${i}`); draw(); } }, isLetters() ? "끈 풀기" : onceMore())));
    return page(labelOf("notes"), h("article", { class: "pp-paper" }, h("h4", {}, n.title, trText(n.titleTr)), n.time && h("small", {}, n.time), noteBody(n.body), n.tr && settings.showTr && h("div", { class: "pp-tr" }, noteBody(n.tr))), { cls: "pp-notepage", right: tools("share", "more") });
  },
  photos() {
    const { open, folders } = shelves();
    const names = isLetters() ? { all: "모든 그림", folders: "묶음" } : { all: "모든 사진", folders: "앨범" };
    const tab = folders.length ? (ui.shelf ?? "all") : "all";
    const card = (a) => {
      const shut = a.locked && !ui.opened.has(`a${a.name}`);
      const first = a.items.map((i) => peek.data.photos[i]);
      const cover = !shut && (first.find(realPhoto) ?? first[0]);
      const pane = h("span", { class: "pp-cover-shot" }, shut ? line("lockline") : !cover && line("image"));
      return h("button", { type: "button", class: "pp-shelf", onclick: () => go("album", a.key) }, cover ? photoOn(pane, cover, true) : pane, h("b", {}, a.name), h("small", {}, shut ? "잠김" : a.items.length ? `${a.items.length}장` : "비어 있음"));
    };
    return page(labelOf("photos"), [
      folders.length > 0 && h("div", { class: "pp-seg", role: "tablist" }, Object.keys(names).map((k) => h("button", { type: "button", role: "tab", "aria-selected": String(k === tab), onclick: () => { ui.shelf = k; draw(); } }, names[k]))),
      tab === "folders" ? h("div", { class: "pp-shelves" }, folders.map(card)) : [open.length ? photoGrid(open) : h("p", { class: "pp-empty" }, isLetters() ? "그림이 없어요" : "사진이 없어요"), drawAll(open), fillButton()],
    ], { cls: "pp-album", big: true, sub: `${open.length}장`, right: tools("find", "more") });
  },
  album(key) {
    const a = shelves().folders.find((x) => x.key === key);
    if (!a) return page(labelOf("photos"), h("p", { class: "pp-empty" }, "앨범이 없어요"));
    if (a.locked && !ui.opened.has(`a${a.name}`))
      return page(a.name, h("div", { class: "pp-locked" }, glyph("lock"), h("b", {}, isLetters() ? "끈으로 묶여 있어요" : "이 앨범은 잠겨 있어요"), h("button", { type: "button", onclick: () => { ui.opened.add(`a${a.name}`); draw(); } }, isLetters() ? "끈 풀기" : onceMore())));
    return page(a.name, a.items.length ? [photoGrid(a.items), drawAll(a.items)] : h("p", { class: "pp-empty" }, isLetters() ? "그림이 없어요" : "사진이 없어요"), { cls: "pp-album", right: tools("more") });
  },
  photo(i) {
    const p = peek.data.photos[i];
    const roll = ui.roll?.includes(i) ? ui.roll : [i];
    const at = roll.indexOf(i);
    const turn = (k) => { if (k === undefined || k === i) return; top().arg = k; draw(); };
    const strip = roll.length > 1 && h("div", { class: "pp-strip" }, roll.map((k) => photoOn(h("button", { type: "button", "aria-label": peek.data.photos[k].caption || "사진", "aria-current": k === i ? "true" : null, onclick: () => turn(k) }), peek.data.photos[k], true)));
    if (strip) requestAnimationFrame(() => { const on = strip.children[at]; strip.scrollLeft = on.offsetLeft - strip.offsetLeft - (strip.clientWidth - on.clientWidth) / 2; });
    let from = 0;
    const swipe = { ontouchstart: (e) => { from = e.touches[0].clientX; }, ontouchend: (e) => { const dx = e.changedTouches[0].clientX - from; if (Math.abs(dx) > 45) turn(roll[at + (dx < 0 ? 1 : -1)]); } };
    const gone = p.trash && (isLetters() ? "찢었다가 다시 붙인 자국이 있어요" : "삭제한 사진 · 아직 남아 있어요");
    paintOnLook(p);
    return page(p.time || labelOf("photos"), [
      photoOn(h("div", { class: "pp-full", ...swipe }, !realPhoto(p) && line("image")), p),
      h("div", { class: "pp-caption" }, p.caption, trText(p.tr), h("small", {}, [kindText(p), gone].filter(Boolean).join(" · ")), paintButton([p], p.img ? "다시 뽑기" : "그림으로 뽑기")),
      strip,
    ], { cls: "pp-photo", right: tools("share", "heartline") });
  },
  calendar() {
    const { calendar, status } = peek.data;
    const today = dayOf(status.date);
    const marks = new Set(calendar.map((c) => dayOf(c.date)).filter((d) => d && d.month === today?.month).map((d) => d.day));
    const blank = today?.week ? (((WEEK.indexOf(today.week) - (today.day - 1)) % 7) + 7) % 7 : 0;
    const month = !isLetters() && today?.week && h("div", { class: "pp-month" }, [...WEEK].map((w) => h("i", {}, w)), Array.from({ length: blank }, () => h("span", {})), Array.from({ length: [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][today.month - 1] }, (_, k) => h("span", { class: [k + 1 === today.day && "now", marks.has(k + 1) && "has", (k + blank) % 7 === 0 && "sun"].filter(Boolean).join(" ") || null }, h("b", {}, k + 1))));
    return page(today && !isLetters() ? `${today.month}월` : labelOf("calendar"), [month, inset(calendar.map((c) => row({ lead: h("span", { class: "pp-day" }, c.date), title: c.title, tr: trText(c.tr), sub: c.memo })))], { big: true, right: tools("find", "plus") });
  },
  music() {
    const { playlist, tracks } = peek.data.music;
    const [first, ...rest] = tracks;
    const art = (t, cls) => h("span", { class: cls, vars: { "--c": pastel(toneOf(t.title)), "--c-ink": mix(toneOf(t.title), "#20242c", 0.35) } }, glyph("music"));
    return page(playlist || labelOf("music"), [h("div", { class: "pp-now" }, art(first, "pp-cover-art"), h("b", {}, first.title), h("small", {}, first.artist), !isLetters() && h("i", { class: "pp-progress", "aria-hidden": "true" }), !isLetters() && h("span", { class: "pp-knobs", "aria-hidden": "true" }, h("i", { class: "prev" }), h("i", { class: "pause" }), h("i", { class: "next" }))), inset(rest.map((t) => row({ lead: art(t, "pp-track-art"), title: t.title, sub: t.artist })))]);
  },
  pay: () => page(labelOf("pay"), inset(peek.data.pay.map((p) => row({ lead: !isLetters() && round([...p.place.replace(/^[^\p{L}\p{N}]+/u, "")][0] ?? "₩", toneOf(p.place)), title: p.place, sub: p.time, end: h("b", { class: "pp-amount" }, p.amount) }))), { big: true }),
  alarms: () => page(labelOf("alarms"), inset(peek.data.alarms.map((a) => row({ cls: `pp-alarm${a.on ? "" : " off"}`, title: a.time, tr: trText(a.tr), sub: a.label, end: !isLetters() && h("i", { class: `pp-switch${a.on ? " on" : ""}`, title: a.on ? "켜짐" : "꺼짐" }) }))), { big: true, right: tools("plus") }),
  places: () => page(labelOf("places"), inset(peek.data.places.map((p, i) => row({ lead: h("span", { class: "pp-stop" }, i + 1), title: p.name, tr: trText(p.tr), sub: p.note, end: h("small", {}, p.time) })), "pp-stops"), { big: true }),
  extra(i) {
    const x = peek.data.extra[i];
    return page(x.app, inset(x.items.map((it, k) => row({ lead: round(glyph(x.glyph), x.color), title: it.title, tr: trText(it.body ? "" : it.tr), sub: it.sub, end: it.body ? line("right", "pp-chev") : null, onclick: it.body ? () => go("extraItem", [i, k]) : null }))), { big: true, right: tools("plus") });
  },
  extraItem([i, k]) {
    const it = peek.data.extra[i].items[k];
    return page(peek.data.extra[i].app, h("article", { class: "pp-paper" }, h("h4", {}, it.title), it.sub && h("small", {}, it.sub), h("p", {}, it.body), it.tr && settings.showTr && h("p", { class: "pp-tr" }, it.tr)), { cls: "pp-notepage" });
  },
  settings() {
    const { device, setup, settings: rows, usage, status } = peek.data;
    const kind = maker();
    const value = (v) => (kind === "galaxy" ? { sub: h("span", { class: "pp-gval" }, v) } : { end: h("small", {}, v, kind === "iphone" && line("right")) });
    const say = (title, v, icon, color) => row({ lead: icon && h("span", { class: "pp-chip", vars: { "background-color": color } }, line(icon)), title, ...value(v) });
    const [sound, dnd, lock, preview, text, saver] = {
      iphone: ["사운드 및 햅틱", "집중 모드", device.model === "home" ? "지문과 비밀번호" : "얼굴 인식과 비밀번호", "알림 미리보기", "텍스트 크기", "저전력 모드"],
      galaxy: ["소리 및 진동", "방해 금지", "잠금화면 및 보안", "잠금화면 알림 내용", "글자 크기", "절전 모드"],
    }[kind] ?? ["소리", "방해 금지", "화면 잠금", "잠금 화면 알림 내용", "글자 크기", "절전 중"];
    return page(labelOf("settings"), [
      h("div", { class: "pp-list pp-about" }, face(person, "pp-ava"), h("span", {}, h("b", {}, isLetters() ? `${peek.name}의 편지함` : `${peek.name}의 ${deviceLabel(device.model)}`), device.why && h("small", {}, device.why))),
      !isLetters() && inset([say(sound, SETUP.sound[setup.sound], "sound", "#f2556f"), say(dnd, setup.dnd ? "켜짐" : "꺼짐", "moonline", "#6a68dc"), say(lock, SETUP.lock[setup.lock], "lockline", "#41b96a"), say(preview, setup.preview ? "보이기" : "숨기기", "bell", "#f29a38"), say(text, SETUP.text[setup.text], "text", "#3f8df0"), setup.airplane && say("비행기 모드", "켜짐", "send", "#f29a38"), say("배터리", `${status.battery}%${setup.saver ? ` · ${saver}` : ""}`, "battery", "#41b96a")]),
      !isLetters() && inset([row({ lead: photoOn(h("span", { class: "pp-wallthumb" }), device.wallpaper, true), title: "배경화면", sub: [device.wallpaper.why, device.wallpaper.hide && "잠금 화면에는 안 보이게 해 둠"].filter(Boolean).join(" · ") }), paintButton([device.wallpaper], device.wallpaper.img ? "배경화면 다시 뽑기" : "배경화면 그림으로 뽑기")]),
      rows.length > 0 && inset(rows.map((x) => row({ title: x.name, tr: trText(x.tr), ...value(x.value) }))),
      usage.length > 0 && h("h5", {}, isLetters() ? "자주 꺼내 본 것" : "오늘 사용한 시간"),
      usage.length > 0 && inset(usage.map((u) => say(u.app, u.time))),
      device.strap && inset([say(isLetters() ? "함께 든 것" : "달려 있는 것", device.strap)]),
    ], { cls: "pp-settings", big: true });
  },
};

/** 보는 동안 도착하는 메시지 한 통. */
/** 대화방에 새 말이 온다. 보고 있는 방이면 그 자리에, 아니면 위에서 내려오는 알림으로. */
function arrive(mine, i, said) {
  const { messages, device, setup } = mine.data;
  const t = messages[i];
  t.lines.push(said);
  t.time = "방금";
  if (peek !== mine || !ui) return void (t.unread += 1);
  if (top()?.view === "thread" && top().arg === i) {
    ui.banner = null;
    return draw();
  }
  t.unread += 1;
  if (device.model === "letters" || ui.folded) return;
  if (setup.dnd || setup.airplane) return void (ui.unlocked && !ui.nav.length && draw());
  ui.banner?.remove();
  const banner = h("button", { type: "button", "data-skip": "", class: "pp-banner", onclick: () => { ui.banner = null; ui.unlocked = true; ui.menu = true; ui.nav = [{ view: "messages" }]; go("thread", i); } }, avatar(said.who || t.name, false), h("span", {}, h("b", {}, t.name), h("span", {}, said.text), trText(said.tr)));
  ui.banner = banner;
  screen.append(banner);
  if (setup.sound !== "silent") body.classList.add("pp-buzz");
  marinara.setTimeout(() => body?.classList.remove("pp-buzz"), 700);
  marinara.setTimeout(() => { banner.remove(); if (ui?.banner === banner) ui.banner = null; }, 7000);
}
function scheduleIncoming() {
  ui.arrived = true;
  if (peek.data.setup.airplane) return;
  const mine = peek;
  incomingTimer = marinara.setTimeout(() => {
    if (peek !== mine || !ui) return;
    const { incoming, messages } = mine.data;
    const line = { me: false, text: incoming.text, tr: incoming.tr, time: clock(), deleted: false };
    let i = messages.findIndex((t) => t.name === incoming.from);
    if (i < 0) i = messages.push({ name: incoming.from, time: "", unread: 0, pinned: false, lead: false, draft: "", draftTr: "", lines: [] }) - 1;
    mine.seen = true;
    line.time = stamp(messages[i]);
    arrive(mine, i, line);
    void savePeek(mine);
  }, 14_000);
}

// ---------- 몰래 답장하기 ----------
const replies = new Set(); // 상대가 답을 쓰고 있는 대화
/** 대화방에 찍히는 지금 시각. 그 방이 쓰던 모양을 따른다. */
function stamp(t) {
  if (t.lines.some((l) => /\b[AP]M\b/i.test(l.time))) return clock();
  const hour = Math.floor(ui.minutes / 60);
  return `${hour < 12 ? "오전" : "오후"} ${hour % 12 || 12}:${String(ui.minutes % 60).padStart(2, "0")}`;
}
/** 대화방 아래 입력칸. 누르면 휴대폰 주인인 척 쓸 수 있다. */
function composer(i) {
  const t = peek.data.messages[i];
  const plus = h("i", { class: "pp-c-plus", "aria-hidden": "true" }, line("plus"));
  const typed = h("span", { class: t.draft ? `pp-typed${t.draftTr && settings.showTr ? " pp-two" : ""}` : "pp-c-hint" }, t.draft || (isLetters() ? "" : `${peek.name}인 척 답장하기`), t.draft && trText(t.draftTr));
  if (isLetters()) return h("div", { class: "pp-compose" }, plus, h("span", { class: "pp-c-box" }, typed), h("i", { class: `pp-c-send${t.draft ? " on" : ""}`, "aria-hidden": "true" }, line("send")));
  if (ui.write?.i !== i) {
    const start = () => {
      ui.write = { i, text: t.draft };
      ui.said.delete(i);
      draw();
      const box = screen.querySelector(".pp-c-input");
      box?.focus();
      box?.setSelectionRange(box.value.length, box.value.length);
    };
    return h("div", { class: "pp-compose" }, plus, h("button", { type: "button", class: "pp-c-box", "aria-label": `${peek.name}인 척 답장하기`, onclick: start }, typed), h("button", { type: "button", class: `pp-c-send${t.draft ? " on" : ""}`, "data-skip": "", "aria-label": "쓰다 만 글 열기", onclick: start }, line("send")));
  }
  const alone = t.lead && !t.group;
  const go2 = h("button", { type: "button", class: "pp-c-send on", "data-skip": "", "aria-label": "보내기", disabled: !ui.write.text.trim() || replies.has(t), onclick: () => send(i) }, line("send"));
  const grow = (el) => { el.style.height = "auto"; el.style.height = `${Math.min(el.scrollHeight, 110)}px`; };
  const box = h("textarea", { class: "pp-c-box pp-c-input", rows: "1", maxlength: "400", placeholder: "메시지 입력", "aria-label": `${peek.name}인 척 쓰는 글`, value: ui.write.text, oninput: (e) => { ui.write.text = e.target.value; go2.disabled = !e.target.value.trim() || replies.has(t); grow(e.target); } });
  queueMicrotask(() => box.isConnected && grow(box));
  return h("div", {}, h("p", { class: "pp-c-note" }, alone ? "내 휴대폰으로 보내는 말이에요. AI는 안 불러요." : "보내면 상대가 답해요. AI를 한 번 불러요."), h("div", { class: "pp-compose" }, plus, box, go2));
}
function send(i) {
  const mine = peek;
  const t = mine.data.messages[i];
  const text = ui.write.text.trim();
  if (!text || replies.has(t)) return;
  t.lines.push({ me: true, who: "", text, tr: "", time: stamp(t), day: t.lines.at(-1)?.day ? mine.data.status.date : "", deleted: false, sly: true });
  Object.assign(t, { time: "방금", unread: 0, draft: "", draftTr: "" });
  mine.data.sly = [...mine.data.sly, { to: t.name, sent: text, got: "" }].slice(-8);
  ui.write = null;
  ui.sent = t.name;
  ui.toEnd = true;
  if (t.lead && !t.group) {
    ui.said.set(i, "내 휴대폰에서 알림이 울렸어요.");
    void savePeek(mine);
    return draw();
  }
  void answer(i);
}
/** 상대의 답을 받아 온다. 그사이 휴대폰을 내려놓아도 답은 저장된다. */
async function answer(i) {
  const mine = peek, here = room, who = person;
  const t = mine.data.messages[i];
  if (replies.has(t)) return;
  const tell = (text, retry = -1) => {
    if (peek !== mine || !ui) return;
    if (text) ui.said.set(i, text);
    else ui.said.delete(i);
    ui.retry = retry;
    if (top()?.view === "thread" && top().arg === i) draw();
  };
  replies.add(t);
  tell("");
  void savePeek(mine);
  const last = t.lines.findLast((l) => l.sly);
  const now = stamp(t);
  let got = [];
  try {
    const connectionId = writerId(here);
    if (!connectionId) throw new Error("이 방에 연결이 없어요");
    const log = here.talk ? "" : await recentLog(here, 3000).catch(() => "");
    const raw = obj(parseLoose(await ask(connectionId, replyPrompt({ room: here, person: who, data: mine.data, thread: t, log, now }), { system: REPLY, max: 8_000, side: true })));
    got = list(raw.lines, 6).map(obj).filter((l) => str(l.text)).map((l) => ({ me: false, who: t.group ? str(l.who, 40) || t.name : t.name, text: str(l.text, 600), tr: str(l.tr, 1500), deleted: false }));
    last.read = got.length > 0 ? undefined : raw.read !== false;
    if (str(raw.mine) && /[가-힣]/.test(last.text) && !/[가-힣]/.test(str(raw.mine))) Object.assign(last, { tr: last.text, text: str(raw.mine, 600) });
  } catch (e) {
    replies.delete(t);
    if (!e.quiet) marinara.log.warn(e);
    return tell(`답이 오지 않았어요. ${e.message}.`, i);
  }
  for (const [k, l] of got.entries()) {
    await new Promise((done) => marinara.setTimeout(done, k ? 900 : 200));
    if (k === got.length - 1) replies.delete(t);
    arrive(mine, i, { ...l, time: peek === mine && ui ? stamp(t) : now, day: t.lines.at(-1)?.day ?? "" });
  }
  replies.delete(t);
  const note = mine.data.sly.findLast((x) => x.to === t.name);
  if (note && got.length) note.got = got.map((l) => l.text).join(" / ").slice(0, 200);
  if (!got.length) tell("");
  void savePeek(mine);
}

// ---------- 예전 대화 ----------
const OLDER_STEP = 40, OLDER_MAX = 400;
const olds = new Map(); // 예전 대화를 찾는 대화방 { mine, busy, error }
/** 대화방 맨 위에 보이는 날짜 */
const startOf = (t, data) => t.lines[0]?.day || (/오전|오후|방금|:/.test(t.time) ? data.status.date : t.time);
/** 콘보방에 남아 있는 더 옛날 말. 공짜다. 지금 보이는 첫 말을 찾아 그 앞을 가져온다. */
async function olderReal(mine, t, here, owner) {
  const rooms = chooseConvos(here, mine.key, mine.name);
  const chat = rooms.find((c) => c.id === t.chat) ?? rooms.find((c) => c.ids.length > 1 === Boolean(t.group));
  if (!chat) return [];
  const { lines } = await readConvo(here, chat, owner, t.lines.length + OLDER_STEP * 2, 100_000);
  const head = t.lines.slice(0, 3);
  const at = lines.findIndex((_, k) => head.every((x, n) => { const y = lines[k + n]; return y ? y.me === x.me && y.text === x.text && (y.img ?? "") === (x.img ?? "") : !x.day; }));
  const { dayAt } = storyDays(mine.data.status.date, mine.at);
  return at < 1 ? [] : lines.slice(Math.max(0, at - OLDER_STEP), at).map(({ at: when, ...l }) => ({ ...l, day: when ? dayAt(when) : "" }));
}
/** AI가 지어낸 예전 대화. 지금 보이는 첫 말보다 뒤의 날짜는 버리고 옛날 것부터 놓는다. */
async function olderMade(mine, t, here, owner) {
  const { data } = mine;
  const connectionId = writerId(here);
  if (!connectionId) throw new Error("방에 정해 둔 연결이 없어요");
  const start = startOf(t, data);
  const base = await storyOf(here, mine.key, mine.name);
  const [log, lore] = await Promise.all([base.talk ? "" : recentLog(base, 4000).catch(() => ""), owner.card ? "" : loreOf(base, mine.name, 2500)]);
  const raw = obj(parseLoose(await ask(connectionId, olderPrompt({ room: base, person: owner, data, thread: t, log, lore, memory: memoryOf(base, mine.name), start }), { system: OLDER, max: 10_000, side: true })));
  const today = dayOf(data.status.date);
  const from = ageOf(start, today) ?? 0;
  let age = null;
  const lines = list(raw.lines, 40).map(obj).filter((l) => str(l.text)).map((l) => {
    age = ageOf(l.day, today) ?? age;
    return { age, line: { me: l.me === true, ...(t.group && l.me !== true ? { who: str(l.who, 40) || t.name } : {}), text: str(l.text, 600), tr: str(l.tr, 1500), time: str((data.device.model === "letters" && l.day) || l.time, 24), day: str(l.day, 30), deleted: l.deleted === true } };
  });
  // 오늘보다 뒤의 날짜는 작년으로 계산되어 나온다.
  const past = lines.filter((x) => x.age === null || (x.age >= from && (x.age < 330 || /년/.test(x.line.day)))).map((x, i) => ({ ...x, i })).sort((a, b) => (b.age ?? 0) - (a.age ?? 0) || a.i - b.i).map((x) => x.line);
  if (!past.length && raw.first !== true) throw new Error(lines.length ? "AI가 예전이 아닌 대화를 보냈어요" : "AI가 대화를 보내지 않았어요");
  return past;
}
/** 대화방의 맨 앞에 예전 대화를 붙인다. 휴대폰을 내려놓아도 끝까지 찾아서 저장한다. */
async function pullOlder(mine, i, here, owner) {
  const t = mine.data.messages[i];
  if (olds.get(t)?.busy) return;
  const job = { mine, busy: true, error: "" };
  olds.set(t, job);
  const seen = () => !root.hidden && peek === mine && ui?.unlocked && top()?.view === "thread" && top().arg === i;
  if (seen()) draw();
  try {
    const real = t.real && !t.begun;
    const past = real ? await olderReal(mine, t, here, owner) : await olderMade(mine, t, here, owner);
    if (!past.length) t[real ? "begun" : "top"] = true;
    else {
      if (t.lines[0] && !t.lines[0].day) t.lines[0].day = startOf(t, mine.data);
      t.lines.unshift(...past);
      if (!real) t.made = true;
      // 눌러서 되살린 말은 자리 번호로 기억하므로 같이 민다.
      if (peek === mine && ui) ui.opened = new Set([...ui.opened].map((id) => { const [, a, b] = /^(\d+):(\d+)$/.exec(id) ?? []; return Number(a) === i && b ? `${i}:${Number(b) + past.length}` : id; }));
    }
    olds.delete(t);
    savePeek(mine);
  } catch (e) {
    if (!e.quiet) marinara.log.warn(e);
    Object.assign(job, { busy: false, error: e.quiet ? "" : `예전 대화를 찾지 못했어요. ${e.message}` });
  }
  if (!seen()) return;
  // 읽던 말이 그 자리에 있게 하고, 새로 붙은 말 끝이 조금 보이게 한다.
  const was = scroller(), below = was.scrollHeight - was.scrollTop, tall = was.scrollHeight;
  draw();
  const now = scroller();
  now.scrollTop = now.scrollHeight - below - (now.scrollHeight > tall + 60 ? 70 : 0);
}
/** 대화방 맨 위에 붙는 단추. 콘보방에 남은 말은 공짜로, 그보다 옛날은 AI가 지어낸다. */
function olderButton(i) {
  const t = peek.data.messages[i];
  const job = olds.get(t);
  const thing = isLetters() ? "편지" : "대화";
  if (job?.busy) return h("p", { class: "pp-older-note", role: "status" }, `예전 ${thing}를 찾는 중…`);
  if (t.top) return h("p", { class: "pp-older-note" }, `여기가 첫 ${thing}예요`);
  if (!t.lines.length || t.lines.length >= OLDER_MAX) return null;
  const free = t.real && !t.begun;
  return h("div", { class: "pp-older" }, t.real && t.begun && !t.made && h("p", { class: "pp-older-note" }, "콘보방에서 나눈 대화는 여기까지예요"), job?.error && h("p", { class: "pp-older-note", role: "alert" }, job.error), h("button", { type: "button", class: "pp-older-btn", onclick: () => void pullOlder(peek, i, room, person) }, `이전 ${thing} 더 보기${free ? "" : " (AI 1번)"}`));
}

// ---------- 들키기 ----------
function caughtText() {
  const { name, data } = peek;
  const thing = isLetters() ? "편지함" : "휴대폰";
  const at = ui.unlocked && !ui.folded ? top() : null;
  const quote = (s) => `'${s.replace(/\*/g, "").replace(/\s+/g, " ").slice(0, 40)}'`;
  const seen = {
    thread: () => `${quote(data.messages[at.arg].name)}${hasBatchim(data.messages[at.arg].name) ? "과" : "와"} ${isLetters() ? "주고받은 편지" : "나눈 대화"}`,
    sns: () => `${labelOf("sns")} ${snsAccount()?.secret ? "비공개 계정" : "화면"}`,
    clip: () => `${quote(readable(data.voice[at.arg].title, data.voice[at.arg].titleTr))} 녹음`,
    note: () => (data.notes[at.arg].locked && !ui.opened.has(`n${at.arg}`) ? "잠긴 메모" : `${quote(readable(data.notes[at.arg].title, data.notes[at.arg].titleTr))}라고 적힌 ${isLetters() ? "일기" : "메모"}`),
    album: () => { const a = shelves().folders.find((x) => x.key === at.arg); return `${quote(a?.name ?? "")} ${a?.locked && !ui.opened.has(`a${a.name}`) ? "잠긴 " : ""}${isLetters() ? "그림 묶음" : "앨범"}`; },
    photo: () => {
      const p = data.photos[at.arg];
      const thing = isLetters() ? "그림" : "사진";
      const told = p.caption && quote(readable(p.caption, p.tr));
      return kindText(p) ? [kindText(p), told].filter(Boolean).join(" ") : told ? `${told} ${thing}` : `${thing} 한 장`;
    },
    search: () => ({ search: isLetters() ? labelOf("search") : "인터넷 검색 기록", visits: "인터넷 방문 기록", tabs: "열어 둔 인터넷 탭", marks: "인터넷 즐겨찾기" })[ui.web] ?? "인터넷 화면",
    videos: () => `${labelOf("videos")} 시청 기록`,
    extra: () => `${quote(data.extra[at.arg].app)} 화면`,
    extraItem: () => quote(data.extra[at.arg[0]].items[at.arg[1]].title),
  }[at?.view]?.() ?? (at ? `${labelOf(at.view)}` : "");
  const tail = ui.sent ? ` ${name}인 척 ${quote(ui.sent)}에게 보낸 답장이 화면에 그대로 남아 있었다.` : !seen ? "" : isLetters() ? ` 손에는 ${josa(seen, "이", "가")} 들려 있었다.` : ` 화면에는 ${josa(seen, "이", "가")} 그대로 떠 있었다.`;
  return `*${name}의 ${josa(thing, "을", "를")} 몰래 들여다보다가, 어느새 앞에 서 있던 ${josa(name, "과", "와")} 눈이 마주쳤다.${tail}*`;
}
/** 그 휴대폰 방의 입력창. 다른 화면에 있으면 먼저 그 방으로 간다. */
async function composerOf(chatId) {
  const look = () => [...document.querySelectorAll('textarea[data-chat-composer="true"]')].find((el) => el.dataset.chatId === chatId && !el.disabled && !el.readOnly);
  if (look()) return look();
  const chat = globalThis.__MARINARA_HOST__?.stores?.chat?.getState?.();
  if (activeChatId() === chatId || !chat?.setActiveChatId) return null;
  chat.setActiveChatId(chatId);
  for (let i = 0; i < 50; i++) {
    await new Promise((r) => marinara.setTimeout(r, 120));
    // 방을 옮기면 쓰다 만 글이 먼저 채워지므로 한 박자 뒤에 넣는다.
    if (look()) return new Promise((r) => marinara.setTimeout(() => r(look()), 250));
  }
  return null;
}
async function caught(e) {
  const text = caughtText(), mine = peek;
  e.currentTarget.disabled = true;
  const box = await composerOf(mine.chatId);
  if (peek !== mine) return;
  if (!box) {
    const area = h("textarea", { class: "pp-input", rows: "4", readonly: true, value: text });
    stage.replaceChildren(h("div", { class: "pp-start" }, h("h2", {}, "들켰어요"), h("p", { class: "pp-note" }, `아래 글을 복사해서 '${roomCalled(room.name)}' 방에 보내 주세요.`), area));
    area.select();
    return;
  }
  const value = box.value.trim() ? `${box.value.trimEnd()}\n\n${text}` : text;
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(box, value);
  box.dispatchEvent(new Event("input", { bubbles: true }));
  close();
  box.focus();
}

// ---------- 열고 닫기 ----------
launcher.addEventListener("click", () => void open());
const onKey = (e) => {
  if (root.hidden || e.key !== "Escape") return;
  e.stopPropagation();
  if (ui?.unlocked && ui.nav.length) goBack();
};
window.addEventListener("keydown", onKey, true);

const rooms = new Map();
let watched; // 지금 열려 있는 방. 게임 방에서만 단추를 숨긴다.
async function watchRoom() {
  const id = activeChatId();
  if (document.hidden || id === watched) return;
  watched = id;
  if (!id) return void (launcher.hidden = false);
  launcher.hidden = true;
  if (!rooms.has(id)) rooms.set(id, api(`/chats/${encodeURIComponent(id)}`).then((c) => c?.mode !== "game", () => { rooms.delete(id); return false; }));
  const show = await rooms.get(id);
  if (watched === id) launcher.hidden = !show;
}
void watchRoom();
marinara.setInterval(() => void watchRoom(), 1500);

marinara.onCleanup(() => {
  if (making) making.stopped = true;
  for (const run of runs) run.stop();
  painting?.stop();
  stopClock();
  hideNotice();
  window.removeEventListener("keydown", onKey, true);
  launcher.remove();
  root.remove();
  notice.remove();
});
