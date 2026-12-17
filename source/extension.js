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
const KEEP_BYTES = 900_000; // 저장할 수 있는 1MB 가운데 여기까지만 쓴다.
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
// 음악 앱. 색은 그 앱을 떠올리게 하는 정도로만 쓰고, 그림은 직접 그린 것이다.
const word = (text, size, color = "#ffffff") => `<text x="30" y="${30 + size * 0.36}" text-anchor="middle" font-size="${size}" font-weight="800" letter-spacing="-.5" fill="${color}">${text}</text>`;
const SONG_APPS = {
  melon: { name: "멜론", accent: "#00b843", tone: ["#19d65c", "#00c443"], mark: '<circle cx="28.5" cy="33" r="12" fill="none" stroke="#fff" stroke-width="6.5"/><circle cx="43" cy="17.5" r="4.2" fill="#fff"/>' },
  genie: { name: "지니", accent: "#1495e0", tone: ["#3ec1f7", "#1796ea"], mark: word("genie", 18) },
  bugs: { name: "벅스", accent: "#f0432f", tone: ["#ff6a4d", "#f23a26"], mark: word("bugs!", 17.5) },
  flo: { name: "플로", accent: "#4a43f0", tone: ["#5b58ff", "#3a30e8"], mark: word("FLO", 20) },
  spotify: { name: "스포티파이", accent: "#1ed760", night: true, tone: ["#1c1c1c", "#101010"], mark: '<circle cx="30" cy="30" r="18.5" fill="#1ed760"/><g fill="none" stroke="#101010" stroke-linecap="round"><path stroke-width="3.6" d="M19.5 24.5c7-2 15-1.4 21.5 2"/><path stroke-width="3.1" d="M20.5 30.8c6-1.6 12.5-1 18 1.8"/><path stroke-width="2.6" d="M21.5 36.6c5-1.2 10-.8 14.5 1.5"/></g>' },
  applemusic: { name: "애플 뮤직", accent: "#f2304e" },
  ytmusic: { name: "유튜브 뮤직", accent: "#ff4141", night: true, tone: ["#ffffff", "#f6f6f8"], mark: '<circle cx="30" cy="30" r="18.5" fill="#f93232"/><circle cx="30" cy="30" r="10.5" fill="none" stroke="#fff" stroke-width="2"/><path fill="#fff" d="M27 24.7v10.6l8.6-5.3z"/>' },
  soundcloud: { name: "사운드클라우드", accent: "#f2600c", tone: ["#ff8a3c", "#f95a00"], mark: '<g fill="#fff"><path d="M30 20.5v19h14.5a6.5 6.5 0 0 0 .8-12.95A9.5 9.5 0 0 0 30 20.5z"/><rect x="25" y="23" width="2.8" height="16.5" rx="1.4"/><rect x="20" y="27" width="2.8" height="12.5" rx="1.4"/><rect x="15" y="25" width="2.8" height="14.5" rx="1.4"/><rect x="10" y="30" width="2.8" height="8.5" rx="1.4"/></g>' },
  mp3: { name: "MP3", accent: "#6b7280", tone: ["#8d95a3", "#626a78"], mark: word("MP3", 17) },
};
const songApp = (data = peek.data) => (["letters", "folder"].includes(data.device.model) ? null : SONG_APPS[data.music.app] ?? null);
const LETTER_GLYPHS = { messages: "envelope", calls: "visitor", search: "book", notes: "quill", pay: "coins", settings: "drawer" };
const GLYPHS = {
  messages: '<path d="M12 3.4C6.7 3.4 2.6 6.8 2.6 11c0 2.6 1.6 4.8 3.9 6.2l-.8 3.5 4-2.2c.8.1 1.5.2 2.3.2 5.3 0 9.4-3.4 9.4-7.7S17.3 3.4 12 3.4z"/>',
  calls: '<path d="M6.6 3.2 9.2 3a1.1 1.1 0 0 1 1.1.8l1 3.2a1.1 1.1 0 0 1-.3 1.1L9.2 9.7a12.5 12.5 0 0 0 5.1 5.1l1.6-1.8a1.1 1.1 0 0 1 1.1-.3l3.2 1a1.1 1.1 0 0 1 .8 1.1l-.2 2.6a3.4 3.4 0 0 1-3.6 3.2C9.7 20.1 3.9 14.3 3.4 6.8a3.4 3.4 0 0 1 3.2-3.6z"/>',
  search: '<path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" d="M16 16l5 5M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13z"/>',
  notes: '<path d="M5.5 3h9L20 8.5V19a2 2 0 0 1-2 2H5.5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm2 8v1.6h8.5V11zm0 4v1.6h6V15z"/>',
  photos: '<path d="M4.5 4h15A1.5 1.5 0 0 1 21 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5v-13A1.5 1.5 0 0 1 4.5 4zm4 3.2a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8zM5 17.5h14l-4.8-6.3-3.6 4.6-2-2.3z"/>',
  calendar: '<path d="M7 2.5h2V5h6V2.5h2V5h2.5A1.5 1.5 0 0 1 21 6.5v13a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 19.5v-13A1.5 1.5 0 0 1 4.5 5H7zM5 10v9h14v-9z"/>',
  music: '<path d="M9 4.5 20 2.5v13.2a3.3 2.7 0 1 1-2-2.5V7.3L11 8.6v9.6a3.3 2.7 0 1 1-2-2.5z"/>',
  pay: '<path d="M4 5h16a1.5 1.5 0 0 1 1.5 1.5V8h-19V6.5A1.5 1.5 0 0 1 4 5zM2.5 10.5h19v7A1.5 1.5 0 0 1 20 19H4a1.5 1.5 0 0 1-1.5-1.5zM5 14.5V16h5v-1.5z"/>',
  alarms: '<path d="M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zm-1.1 4v5.6l4.2 2.6 1.1-1.8-3.1-1.9V7z"/>',
  places: '<path d="M12 2.5a7 7 0 0 1 7 7c0 5-7 12-7 12s-7-7-7-12a7 7 0 0 1 7-7zm0 4.3a2.7 2.7 0 1 0 0 5.4 2.7 2.7 0 0 0 0-5.4z"/>',
  settings: '<path d="M10.3 2.5h3.4l.5 2.6 1.8 1 2.5-.9 1.7 2.9-2 1.8v2.2l2 1.8-1.7 2.9-2.5-.9-1.8 1-.5 2.6h-3.4l-.5-2.6-1.8-1-2.5.9-1.7-2.9 2-1.8v-2.2l-2-1.8 1.7-2.9 2.5.9 1.8-1zM12 8.7a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6z"/>',
  videos: '<path fill-rule="evenodd" d="M6 4.5h12A3.5 3.5 0 0 1 21.5 8v8a3.5 3.5 0 0 1-3.5 3.5H6A3.5 3.5 0 0 1 2.5 16V8A3.5 3.5 0 0 1 6 4.5zm4 4v7l6-3.5z"/>',
  cart: '<path d="M2.5 4H6l.7 2.8h14.8l-2.3 8.7H7.8L4.5 6H2.5zM9.3 17.3a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6zm8 0a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6z"/>',
  food: '<path d="M4.5 3H6v6h.8V3h1.4v6H9V3h1.5v6.5A3 3 0 0 1 8.6 12v9H6.4v-9a3 3 0 0 1-1.9-2.5zM18 3v18h-2.2v-7h-2.3V8c0-2.8 1.8-4.8 4.5-5z"/>',
  car: '<path fill-rule="evenodd" d="M6 5.5h12l2 5.8a2 2 0 0 1 1.5 2V18H19v2.2h-2.5V18h-9v2.2H5V18H2.5v-4.7a2 2 0 0 1 1.5-2zm1.5 2.2-1.2 3.6h11.4l-1.2-3.6zm-1 5.6a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6zm11 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z"/>',
  chart: '<path d="M4 13h4v7.5H4zM10 8h4v12.5h-4zM16 3.5h4v17h-4z"/>',
  run: '<path fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" d="M13 8.8 9.8 12.5l3.7 2.7-1 5.3M9.5 13 7.3 16.5H4M13 8.8 9.3 7.7 6.8 10.3M13 8.8l2.3 3h3.5"/><circle cx="15.5" cy="4.6" r="2.2"/>',
  mic: '<path d="M12 2.5A3.5 3.5 0 0 1 15.5 6v5.5a3.5 3.5 0 0 1-7 0V6A3.5 3.5 0 0 1 12 2.5zM5 11h2a5 5 0 0 0 10 0h2a7 7 0 0 1-6 6.9v3.1h-2v-3.1A7 7 0 0 1 5 11z"/>',
  tool: '<path d="M20.8 6.5a5 5 0 0 1-6.8 6l-7 7a2 2 0 0 1-2.9-2.9l7-7a5 5 0 0 1 6-6.8l-3.1 3.1.6 3 3 .6z"/>',
  house: '<path d="M12 3 2.5 11H5v9.5h5.3v-6h3.4v6H19V11h2.5z"/>',
  cup: '<path fill-rule="evenodd" d="M4 8h13v2h1.5a3 3 0 0 1 0 6h-1.9A5 5 0 0 1 12 19.5H9a5 5 0 0 1-5-5zm13 4v2h1.5a1 1 0 0 0 0-2zM7 2.5h1.6V6H7zm4.5 0h1.6V6h-1.6z"/>',
  star: '<path d="m12 2.8 2.8 6 6.5.8-4.8 4.5 1.3 6.5L12 17.4l-5.8 3.2 1.3-6.5L2.7 9.6l6.5-.8z"/>',
  sword: '<path d="M20.5 3.5 20 8l-9 9-1.5-1.5-2 2 1 1-1.5 1.5-1.7-1.7-2 2-1.3-1.3 2-2-1.5-1.5L4 14l1 1 2-2L5.5 11.5l9-9z" transform="translate(1.5 1)"/>',
  book: '<path d="M3 4.5c3-1 6-.8 8.2.9v14c-2.2-1.5-5.2-1.8-8.2-.9zm18 0c-3-1-6-.8-8.2.9v14c2.2-1.5 5.2-1.8 8.2-.9z"/>',
  heart: '<path d="M12 20.5S3 15 3 8.8A4.8 4.8 0 0 1 12 6.5a4.8 4.8 0 0 1 9 2.3C21 15 12 20.5 12 20.5z"/>',
  medal: '<path d="M7 2.5h4l1 3 1-3h4l-3 6.2a6.5 6.5 0 1 1-4 0zM12 11l-1.2 2.5-2.6.3 2 1.9-.6 2.6 2.4-1.3 2.4 1.3-.6-2.6 2-1.9-2.6-.3z"/>',
  game: '<path d="M7.5 7h9A5.5 5.5 0 0 1 22 12.5c0 3-1.2 5-3 5-1.6 0-2.2-2-3.5-2h-7c-1.3 0-1.9 2-3.5 2-1.8 0-3-2-3-5A5.5 5.5 0 0 1 7.5 7zM7 9.5v1.7H5.3v1.6H7v1.7h1.6v-1.7h1.7v-1.6H8.6V9.5zm9 .2a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zm2 2.6a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z"/>',
  flask: '<path d="M9 2.5h6v2h-1v5l5.5 9.3a1.8 1.8 0 0 1-1.6 2.7H6.1a1.8 1.8 0 0 1-1.6-2.7L10 9.5v-5H9z"/>',
  briefcase: '<path d="M9 4h6a1.5 1.5 0 0 1 1.5 1.5V7H20a1.5 1.5 0 0 1 1.5 1.5V12h-19V8.5A1.5 1.5 0 0 1 4 7h3.5V5.5A1.5 1.5 0 0 1 9 4zm.5 2v1h5V6zM2.5 13.5h7.3V15h4.4v-1.5h7.3V19a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 19z"/>',
  shield: '<path d="m12 2.5 8 3v5.7c0 5-3.3 8.6-8 10.3-4.7-1.7-8-5.3-8-10.3V5.5z"/>',
  paw: '<path d="M12 11.5c3 0 6 3.2 6 6 0 2-1.5 3-3 3-1.2 0-2-.6-3-.6s-1.8.6-3 .6c-1.5 0-3-1-3-3 0-2.8 3-6 6-6zM8.5 4a2 2.6 0 1 1 0 5.2 2 2.6 0 0 1 0-5.2zm7 0a2 2.6 0 1 1 0 5.2 2 2.6 0 0 1 0-5.2zM4.3 9a1.8 2.3 0 1 1 0 4.6 1.8 2.3 0 0 1 0-4.6zm15.4 0a1.8 2.3 0 1 1 0 4.6 1.8 2.3 0 0 1 0-4.6z"/>',
  leaf: '<path d="M20.5 3.5c.8 9-3 15-10 15-1.6 0-3-.4-4-1.2L4.2 20.5 2.8 19l3-3.4C3 9 9 3.5 20.5 3.5z"/>',
  lock: '<path d="M12 2.5a4.5 4.5 0 0 1 4.5 4.5v3H18a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 18 21H6a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 6 10h1.5V7A4.5 4.5 0 0 1 12 2.5zm0 2A2.5 2.5 0 0 0 9.5 7v3h5V7A2.5 2.5 0 0 0 12 4.5z"/>',
  camera: '<path d="M8.5 4h7l1.5 2.5h3A1.5 1.5 0 0 1 21.5 8v10.5A1.5 1.5 0 0 1 20 20H4a1.5 1.5 0 0 1-1.5-1.5V8A1.5 1.5 0 0 1 4 6.5h3zM12 8.7a4.3 4.3 0 1 0 0 8.6 4.3 4.3 0 0 0 0-8.6z"/>',
  envelope: '<path d="M3 5h18a1 1 0 0 1 .9.6L12 12.8 2.1 5.6A1 1 0 0 1 3 5zM2 8l10 7.2L22 8v10a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z"/>',
  visitor: '<path d="M12 3a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zM3.5 21c0-4.7 3.6-7.5 8.5-7.5s8.5 2.8 8.5 7.5z"/>',
  quill: '<path d="M21 2.5c-8 .3-14.5 5-15.5 13.2L3 21l1.5.7 2.2-4.4c6.5.2 11-3.3 12.3-8.3l-3 .3 3.8-2.8c.7-1.3 1.1-2.7 1.2-4z"/>',
  coins: '<path d="M9 4c3.9 0 7 1.3 7 3s-3.1 3-7 3-7-1.3-7-3 3.1-3 7-3zm-7 5.5C3.4 11 6 11.8 9 11.8s5.6-.8 7-2.3V12c0 1.7-3.1 3-7 3s-7-1.3-7-3zm0 5C3.4 16 6 16.8 9 16.8c.7 0 1.3 0 2-.1V20c-.6.1-1.3.1-2 .1-3.9 0-7-1.3-7-3zM18 12c2.3.3 4 1.3 4 2.6s-2.2 2.6-5 2.6-5-1.2-5-2.6 0-.6.3-.9C15 13.7 17 13 18 12zm-6 5.5c1.2.9 3 1.4 5 1.4s3.8-.5 5-1.4v1.7c0 1.4-2.2 2.6-5 2.6s-5-1.2-5-2.6z"/>',
  drawer: '<path d="M3 4h18v7H3zm6 2.7v1.6h6V6.7zM3 13h18v7H3zm6 2.7v1.6h6v-1.6z"/>',
  mute: '<path d="M12 3a6 6 0 0 1 6 6v4.5l2 3V18H8.5L18 8.5 16.5 7 5 18.5 3.5 20 2 18.5 20.5 1.5 22 3zM6 9.5V13.5L4 16.5V17l7-7.5A6 6 0 0 1 6 9.5zM9.5 19.5h5a2.5 2.5 0 0 1-5 0z"/>',
  vibrate: '<path d="M8 3h8a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 8 3zM3 8h1.7v8H3zm16.3 0H21v8h-1.7z"/>',
  moon: '<path d="M14.5 2.5a9.6 9.6 0 1 0 7 13.5A8.5 8.5 0 0 1 14.5 2.5z"/>',
  plane: '<path d="M12 2c1 0 1.6 1.2 1.6 2.6v5l8 5v2l-8-2.5v4.5l2.4 1.8V22L12 21l-4 1v-1.6l2.4-1.8v-4.5l-8 2.5v-2l8-5v-5C10.4 3.2 11 2 12 2z"/>',
  back: '<path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M14.5 5 8 12l6.5 7"/>',
  finger: '<path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" d="M5 10a7 7 0 0 1 14 0v3M8 20c1-2.5 1-5 1-9.5a3 3 0 0 1 6 0c0 4 0 6-1 9.5M12 10.5c0 5 0 7-1.2 10M5.3 16c.6-1.5.7-3 .7-5M18.5 16.5c-.2 1-.4 2-.8 3"/>',
};
const EXTRA_GLYPHS = ["star", "sword", "book", "heart", "medal", "game", "flask", "briefcase", "shield", "paw", "leaf", "lock", "camera", "cart", "food", "car", "chart", "run", "mic", "tool", "house", "cup"];

// ---------- 눌러 담은 글 ----------
// 규칙 글, 아이콘, 창의 모양은 길어서 등록할 때 build.cjs가 PACK 하나로 눌러 담고, 창을 처음 열 때 한 번만 푼다. 이 파일을 그대로 쓰면 PACK은 비어 있고 아래 글이 그대로 쓰인다.
let PACK = "", PACK_SIZE = 0;
let TEXT = {}, skin = null, unpacking = null;
const unpack = () => (unpacking ??= (async () => {
  if (!PACK) return;
  const bytes = new Uint8Array(PACK.length), value = (i) => { const c = PACK.charCodeAt(i); return c - 32 - (c > 34) - (c > 92); };
  for (let i = 0, at = 0, bits = 0, left = 0; i < PACK.length; i += 2) { // 글자 2개가 13비트다.
    bits = (bits << 13) | (value(i) * 93 + value(i + 1));
    for (left += 13; left >= 8; ) bytes[at++] = bits >> (left -= 8);
    bits &= (1 << left) - 1;
  }
  TEXT = JSON.parse(await new Response(new Blob([bytes.subarray(0, PACK_SIZE)]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text());
  skin = document.createElement("style");
  skin.textContent = TEXT.css;
  document.head.append(skin);
})().catch((e) => { unpacking = null; throw e; }));

// ---------- 작은 도구 ----------
const str = (v, max = 400) => (typeof v === "string" || typeof v === "number" ? String(v).replace(/\u0000/g, "").trim().slice(0, max) : "");
const list = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);
const hex = (v, fallback) => (/^#[0-9a-f]{6}$/i.test(String(v ?? "").trim()) ? String(v).trim().toLowerCase() : fallback);
const oneOf = (v, keys, fallback) => (keys.includes(v) ? v : fallback);
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
const bare = (v) => v.replace(/[”’」』]\s*[“‘「『]/g, " ").replace(/^["'“”‘’「『\s]+|["'“”‘’」』\s]+$/g, "");
/** AI가 쓴 말과 번역. 롤플처럼 「말」 뒤에 (번역)을 붙여 한 덩어리로 보냈으면 둘로 나눈다. */
function spoken(text, tr, max) {
  const whole = str(text, max * 3), notes = /\s*[(（]([^()（）]*[가-힣][^()（）]*)[)）]/g;
  const rest = whole.replace(notes, "");
  if (rest === whole || !/\p{L}/u.test(rest) || /[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(rest)) return { text: whole.slice(0, max), tr: str(tr, 1500) };
  return { text: bare(rest).slice(0, max), tr: bare(str(tr, 1500) || [...whole.matchAll(notes)].map((m) => m[1].trim()).join(" ")) };
}

/** 화면 조각을 만든다. 단추는 저절로 type="button"이다. "div pp-x"처럼 태그 뒤에 클래스를 붙여도 된다(build.cjs가 그렇게 줄인다). */
const TAGS = { S: "span", B: "button", D: "div", M: "small", L: "label", O: "option" }; // build.cjs가 자주 쓰는 태그를 한 글자로 줄인다.
const h = (tag, props = {}, ...kids) => {
  const [name, ...cls] = tag.split(" ");
  const el = document.createElement(TAGS[name] ?? name);
  if (el.type === "submit") el.type = "button";
  if (cls[0]) el.className = cls.join(" ");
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

/** 여러 태그를 한 묶음으로 강조했으면 하나씩 나눈다. 사진에 맞지 않는 태그를 빼도 괄호가 안 깨진다. */
const eachTag = (inner, a, b) => inner.split(",").map((t) => t.trim()).filter(Boolean).map((t) => a + t + b).join(", ");
const loosen = (tags) => tags
  .replace(/(-?\d+(?:\.\d+)?::)([^:]*,[^:]*?)::/g, (_, weight, inner) => eachTag(inner, weight, "::"))
  .replace(/([([{]+)([^()[\]{}]*,[^()[\]{}]*?)(:-?\d+(?:\.\d+)?)?([)\]}]+)/g, (_, open, inner, weight = "", shut) => eachTag(inner, open, weight + shut));
/** 카드의 외모 칸. 마리나라의 삽화처럼 켜 둔 이미지 태그가 먼저이고, 이 방에서만 쓰는 외모가 있으면 그것을 본다. 캐릭터는 extensions에, 페르소나는 겉에 적혀 있다. */
function bodyOf(card, ...chatIds) {
  const bag = { ...obj(card), ...obj(obj(card).extensions) };
  const others = list(typeof bag.cardFieldAlternatives === "string" ? cardOf({ data: bag.cardFieldAlternatives }) : bag.cardFieldAlternatives, 200);
  const here = others.find((x) => x?.field === "appearance" && list(x.chatIds, 1000).some((id) => chatIds.includes(id)));
  const from = here ? { ...here, appearance: here.value } : bag;
  const clean = (v, max) => str(str(v, 8000).replace(/\{\{\/\/[\s\S]*?\}\}/g, "").replace(/\{\{(char|user)\}\}/gi, str(bag.name, 60)), max);
  return { prose: clean(from.appearance, 5000), tags: String(from.imageAppearanceEnabled) === "true" ? loosen(clean(from.imageAppearance, 1500).replace(/\s*\n+\s*/g, ", ")) : "" };
}
/** 둘의 관계를 적은 글에 나오는 말 */
const TIED = /관계|사이|호감|애정|친밀|신뢰|감정|연애|연인|부부|결혼|질투|집착|relation|affection|trust|bond|love|intima|romance|feeling/i;
/** 긴 글을 max 글자로 줄인다. 앞부분을 남기되, 뒤쪽에서 상대나 둘의 관계를 말하는 문장은 건져 온다. */
function keepBest(text, max, other) {
  if (text.length <= max) return text;
  const bits = text.match(/[^\n.!?]+[.!?\n]*\s*|[\n.!?]+\s*/g) ?? [];
  const keep = new Set();
  let left = max;
  const take = (i) => { if (!keep.has(i) && bits[i].length + 2 <= left) { keep.add(i); left -= bits[i].length + 2; return true; } return keep.has(i); };
  let head = 0;
  for (const room = max * 0.6; head < bits.length && max - left < room && take(head); head++);
  const told = (b) => (other.length > 1 && b.includes(other) ? 2 : 0) + (TIED.test(b) ? 1 : 0);
  const rest = bits.map((b, i) => i).slice(head);
  for (const i of rest.filter((i) => told(bits[i])).sort((a, b) => told(bits[b]) - told(bits[a]) || a - b)) take(i);
  for (const i of rest) if (!take(i)) break;
  return keep.size ? bits.map((b, i) => (keep.has(i) ? (i && !keep.has(i - 1) ? "… " : "") + b : "")).join("").trim().slice(0, max) : text.slice(0, max);
}
/** 카드에서 어떤 사람인지 적힌 칸과, 자리가 모자랄 때 나눠 갖는 비율 */
const CARD_ROWS = [["description", "", 5], ["personality", "Personality: ", 4], ["backstory", "Backstory: ", 2], ["scenario", "Scenario: ", 1], ["mes_example", "How they talk:\n", 1.5]];
/** 카드의 칸을 max 글자 안에 모두 담는다. 칸마다 자리를 나눠 가지므로 설명이 길어도 성격이 잘려 나가지 않는다. 이 방에서만 쓰는 칸이 있으면 그것을 본다. */
function cardOut(card, max, fill, ...chatIds) {
  const bag = { ...obj(card), ...obj(obj(card).extensions) };
  const others = list(typeof bag.cardFieldAlternatives === "string" ? cardOf({ data: bag.cardFieldAlternatives }) : bag.cardFieldAlternatives, 200);
  const own = (field) => {
    const value = others.find((x) => x?.field === field && list(x.chatIds, 1000).some((id) => chatIds.includes(id)))?.value ?? bag[field];
    return typeof value === "string" ? fill(value.replace(/\{\{\/\/[\s\S]*?\}\}/g, "")).replace(/\n{3,}/g, "\n\n").trim() : "";
  };
  const rows = CARD_ROWS.map(([field, label, weight]) => ({ label, weight, text: own(field).slice(0, field === "mes_example" ? 1200 : 20_000) })).filter((x) => x.text);
  const share = shareOut(rows.map((x) => x.text.length), max - rows.reduce((n, x) => n + x.label.length + 2, 0), rows.map((x) => x.weight));
  const other = ["{{user}}", "{{char}}"].map(fill).find((n) => n && !n.startsWith("{{") && n !== bag.name) ?? "";
  return rows.map((x, i) => x.label + keepBest(x.text, share[i], shortName(other))).join("\n\n");
}
const LOOKS_MAX = 1200; // 휴대폰을 만드는 AI에게 보여 주는 서술문의 길이
const looksText = (who, body) =>
  [body.prose && `LOOKS OF ${who}: ${body.prose.slice(0, LOOKS_MAX)}`, body.tags && `IMAGE TAGS OF ${who}: ${body.tags.slice(0, 900)}`].filter(Boolean).join("\n");
/** 어느 서술문을 태그로 옮긴 것인지 */
const proseMark = (body) => hash(`2${body.prose}`);

/** 카드가 없는 NPC. 트래커와 기억 서재에 이름이 나온 사람들이다. */
function npcsIn(state, memo, known) {
  const around = list(state?.presentCharacters, 30);
  const taken = new Set(known.filter(Boolean).map((n) => n.trim()));
  const heard = [...around.map((c) => c?.name), ...list(memo?.scenes, 10_000).slice(-60).reverse().flatMap((x) => list(x?.present, 20)), ...list(memo?.facts, 10_000).slice(-200).reverse().map((x) => x?.about)];
  return [...new Set(heard.map((n) => str(n, 40)).filter((n) => n && !taken.has(n)))].slice(0, 12)
    .map((name) => ({ key: `*${name}`, name, card: null, avatar: picture(around.find((c) => c?.name === name)?.avatarPath) }));
}

/** 마리나라가 방마다 만들어 둔 요약. 롤플방은 줄거리 요약, 콘보방은 주와 날의 요약이다. 최근 대화보다 오래된 일이 여기 있다. */
function recapOf(meta) {
  const dayKey = (k) => k.split(".").reverse().join("");
  const rows = (v, max) => Object.entries(obj(v)).sort(([a], [b]) => dayKey(a).localeCompare(dayKey(b))).slice(-max).map(([k, x]) => `${k}: ${[str(x?.summary, 1500), ...list(x?.keyDetails, 8).map((d) => str(d, 160))].filter(Boolean).join(" / ")}`);
  const whole = [str(meta.groupScenarioText, 800), str(meta.summary, 30_000), ...rows(meta.weekSummaries, 3), ...rows(meta.daySummaries, 5)].filter(Boolean).join("\n");
  return whole ? [whole] : [];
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
  return { chatId, name: str(chat.name, 60), connectionId: chat.connectionId || "", personaId: chat.personaId || "", as: chat.personaCharacterId || "", game: chat.mode === "game", talk: chat.mode === "conversation", linkedTo: chat.connectedChatId || meta.dmOriginChatId || "", convos: found, characterIds: idList(chat.characterIds), books: idList(meta.activeLorebookIds), people, me, npcs, state, store, recap: recapOf(meta) };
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
const shortName = (name) => { const first = /^[가-힣]{3}$/.test(name) ? name.slice(1) : name.split(/\s+/)[0]; return first.length > 1 ? first : name; };
async function loreOf(room, name, budget) {
  const short = shortName(name), my = shortName(room.me.name);
  // 카드가 한 장인 방에서는 이름 대신 {{char}}로 적은 항목도 그 사람 이야기다.
  const only = room.people.length === 1 && room.people[0].name === name;
  const find = (q) => api(`/lorebooks/search/entries?q=${encodeURIComponent(q)}`);
  const query = new URLSearchParams({ active: "true", activeLorebookIds: room.books.join(","), characterIds: room.characterIds.join(","), personaId: room.personaId, chatId: room.chatId });
  const [books, named, macro] = await Promise.all([apiList(`/lorebooks?${query}`), find(short), only ? find("{{char}}") : []]).catch(() => [[], [], []]);
  const inUse = new Set(books.filter((b) => b?.enabled !== false).map((b) => b.id));
  const found = [...new Map([...list(named, 10_000), ...list(macro, 10_000)].map((e) => [e?.id, e])).values()];
  const has = (text, word) => word.length > 1 && String(text).includes(word);
  const about = (e) => [e.name, ...list(e.keys, 50)].some((k) => has(k, short)) || (only && /\{\{char\}\}/i.test(e.content));
  // 그 사람의 항목이 먼저이고, 그중에서도 둘의 이름이 같이 나오는 것이 앞이다.
  const rank = (e) => (about(e) ? 2 : 0) + ([e.name, e.content, ...list(e.keys, 50)].some((k) => has(k, my) || /\{\{user\}\}/i.test(k)) ? 3 : 0);
  const out = [];
  let left = budget;
  for (const e of found.filter((x) => x?.content && x.enabled !== false && inUse.has(x.lorebookId)).sort((a, b) => rank(b) - rank(a))) {
    if (left < 120) break;
    const text = `- ${str(e.name, 60)}: ${str(e.content, rank(e) ? 2500 : 500)}`.slice(0, out.length || left < 900 ? left : Math.max(900, left * 0.75));
    left -= text.length;
    out.push(text);
  }
  return out.join("\n");
}

/** 이 방과 이어진 방 갤러리의 삽화. 거의 모든 그림에 붙는 그림체 태그는 빼고 무엇을 그린 것인지만 남긴다. */
const UNFIT = /\b(nsfw|nude|nudity|naked|nipples?|topless|bottomless|sex|penis|pussy|vagina|anus|cum|ejaculation|hetero|fellatio|masturbation|erection|explicit|erotic|orgasm|bondage|underwear|lingerie|panties|boxers|boxer shorts|briefs|bra|thong|gore)\b/i;
async function picturesOf(chatIds, skip = []) {
  const out = new Set(skip);
  const rooms = await Promise.all([...new Set(chatIds)].map(async (id) => {
    const all = await api(`/gallery/${encodeURIComponent(id)}`).catch(() => []);
    const rows = list(all, 10_000)
      .filter((x) => x?.url && x.prompt)
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
      .slice(0, 40)
      .map((x) => {
        const cast = list(obj(typeof x.generation === "string" ? cardOf({ data: x.generation }) : x.generation).characterPrompts, 6).map((c) => str(c?.prompt, 160));
        return { url: picture(x.url), at: String(x.createdAt), tags: [x.prompt, ...cast].join(", ").split(/[,\n|]+/).map((t) => t.trim()).filter(Boolean) };
      })
      .filter((x) => x.url && !out.has(x.url) && !UNFIT.test(x.tags.join(", ")));
    const count = new Map();
    for (const x of rows) for (const t of new Set(x.tags)) count.set(t, (count.get(t) ?? 0) + 1);
    const common = (t) => rows.length >= 4 && count.get(t) > rows.length * 0.7;
    return rows.map((x) => ({ url: x.url, at: x.at, about: x.tags.filter((t) => !common(t)).join(", ").slice(0, 190) }));
  }));
  const seen = new Set();
  return rooms.flat()
    .filter((x) => !seen.has(x.url) && seen.add(x.url))
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 16)
    .map(({ url, about }, i) => ({ id: `p${i + 1}`, url, about }));
}

/** 트래커에 적힌 지금 장면과 그 사람의 상태. */
function sceneOf({ state }, name) {
  if (!state) return "";
  const people = list(state.presentCharacters, 30).filter((c) => str(c?.name));
  const mine = people.find((c) => c.name === name) ?? people.find((c) => c.name.includes(shortName(name)));
  const pairs = (o, keys) => keys.map((k) => (str(o?.[k], 200) ? `${k}: ${str(o[k], 200)}` : "")).filter(Boolean).join(", ");
  // 사용자가 직접 만든 칸. 둘의 관계를 적은 것이 앞에 온다.
  const own = (rows, max) => rows.map(([k, v]) => [str(k, 40), str(String(v ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " "), 160)]).filter(([k, v]) => k && v).sort((a, b) => Number(TIED.test(b.join(" "))) - Number(TIED.test(a.join(" ")))).map((x) => x.join(": ")).join(", ").slice(0, max);
  const stats = list(mine?.stats, 12).map((x) => [x?.name, `${x?.value}${x?.max ? `/${x.max}` : ""}`]);
  const board = own(list(state.playerStats?.customTrackerFields, 60).map((x) => [x?.name, x?.value]), 500);
  return [pairs(state, ["date", "time", "location", "weather"]), pairs(mine, ["mood", "outfit", "appearance", "thoughts"]), own([...Object.entries(obj(mine?.customFields)), ...stats], 500), board && `Kept by the user for this story: ${board}`].filter(Boolean).join("\n");
}

/** 글이 길면 처음과 끝을 남긴다. 어떻게 시작됐는지와 지금 어디까지 왔는지가 거기 있다. */
const bothEnds = (text, max) => (text.length <= max ? text : max < 300 ? text.slice(-Math.max(0, max)) : `${text.slice(0, Math.floor(max * 0.3))} … ${text.slice(-Math.floor(max * 0.7 - 3))}`);
/** 그 사람과 둘 사이에 대해 남아 있는 것: 기억 서재의 사실과 최근 장면, 방의 요약. 셋이 max 글자를 나눠 쓴다. */
function memoryOf({ store, recap = [], me }, name, max = 2600) {
  const facts = list(store?.facts, 100_000), ids = new Set(facts.map((f) => f?.id));
  const known = facts.filter((f) => f?.text && !(f.replacedBy && ids.has(f.replacedBy)) && (f.about === name || list(f.knownBy, 50).includes(name)));
  const my = shortName(me.name);
  const ours = (f) => f.about === me.name || (my.length > 1 && String(f.text).includes(my)) || (name === me.name && f.about !== name);
  // 둘 사이의 일이 앞이다. 자리가 모자라면 뒤에서부터 빠진다.
  const mine = [...known.filter(ours).slice(-12).reverse(), ...known.filter((f) => !ours(f)).slice(-8).reverse()].map((f) => `- ${f.about ? `${f.about}: ` : ""}${str(f.text, 220)}`);
  const scenes = list(store?.scenes, 10_000).filter((x) => x?.summary).slice(-8).reverse().map((x) => `- ${x.title ? `${str(x.title, 60)}: ` : ""}${str(x.summary, 260)}`);
  const whole = (rows, room) => { const out = []; for (const x of rows) { if (room < x.length + 1) break; room -= x.length + 1; out.push(x); } return out; };
  const size = (rows) => rows.reduce((n, x) => n + x.length + 1, 0);
  const [a, b, c] = shareOut([size(mine), size(recap), size(scenes)], max - 90, [4, 5, 3]);
  const parts = shareOut(recap.map((x) => x.length), b - recap.length);
  const kept = [whole(mine, a), whole(scenes, c).reverse()];
  return fillNames([
    kept[0].length ? `Facts, newest first:\n${kept[0].join("\n")}` : "",
    recap.length && b > 60 ? `The story so far:\n${recap.map((x, i) => bothEnds(x, parts[i])).join("\n")}` : "",
    kept[1].length ? `Earlier scenes, oldest first:\n${kept[1].join("\n")}` : "",
  ].filter(Boolean).join("\n"), name, me.name);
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
const tiedTo = (here, c) => c.id === here.chatId || c.id === here.linkedTo || c.linkedTo.includes(here.chatId);
const sameMe = (here, c) => tiedTo(here, c) || (c.as === here.as && (!c.persona || !here.personaId || c.persona === here.personaId));
/** 그 사람이 나오는 콘보방 전부. 이 방과 이어진 방이 맨 앞이다. */
function convosWith(here, key, name, from = here.convos.chats) {
  return from
    .filter((c) => c.ids.includes(key) || (name && c.ids.some((id) => here.convos.names.get(id) === name)))
    .map((c) => ({ ...c, linked: tiedTo(here, c), same: sameMe(here, c) }))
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
const placeOf = (r) => `${roomCalled(r.name)} · ${r.mode === "conversation" ? "콘보" : "롤플"}`;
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
/** 그 사람의 장면이 이어질 방. 내 휴대폰을 뺏길 때는 지금 방, 전에 고른 방, 롤플방 차례로 고른다. */
const homeOf = (p) => {
  const at = (fn) => p.rooms.find(fn)?.id;
  return (taking && (at((r) => r.id === atRoom?.chatId) ?? at((r) => r.id === obj(settings.homes)[p.id]) ?? at((r) => r.mode === "roleplay"))) || p.rooms[0].id;
};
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
/** 콘보방의 진짜 대화를 말풍선으로 바꾼다. me는 휴대폰 주인이 한 말이다. owner가 null이면 내 휴대폰이다. */
async function readConvo(here, chat, owner, limit = 60, keep = CONVO_LINES) {
  const raw = await api(`/chats/${encodeURIComponent(chat.id)}/messages?limit=${limit}`).catch(() => null);
  const rows = list(Array.isArray(raw) ? raw : (raw?.items ?? raw?.messages), 200).filter((m) => m && typeof m.content === "string").sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  const cast = chat.ids.map((id) => here.convos.names.get(id) || (id === owner?.key ? owner.name : "")).filter(Boolean);
  const lines = [];
  const calls = [];
  for (const m of rows) {
    const extra = obj(cardOf({ data: m.extra }));
    const at = dateOf(m.createdAt);
    const stamp = at ? { time: clockText(at), day: dayText(at), at: at.getTime() } : { time: "", day: "", at: 0 };
    const call = obj(extra.conversationCallEvent);
    if (call.status) {
      const minutes = Math.round((Number(call.durationMs) || 0) / 60_000);
      const kind = { ended: "in", missed: "missed", declined: owner ? "cancelled" : "missed" }[call.status];
      if (kind && at) calls.push({ kind, at: at.getTime(), length: kind === "in" ? (minutes >= 60 ? `${Math.floor(minutes / 60)}시간 ${minutes % 60}분` : `${Math.max(1, minutes)}분`) : "" });
      continue;
    }
    if (m.role === "system" || extra.hiddenFromUser) continue;
    const user = m.role === "user";
    let who = user ? here.me.name : here.convos.names.get(m.characterId) || cast[0] || owner?.name || "상대";
    const push = (more) => lines.push({ me: owner ? !user && who === owner.name : user, who, text: "", tr: "", deleted: false, ...stamp, ...more });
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
const DRAW_RULES = `- draw: for the wallpaper and every photo without pic, 8 to 14 English Danbooru-style tags for an image generator: how many people (1boy, 2boys, 1girl, no humans), what is seen, framing, light, place, era. It is what the lens saw and shows exactly what the caption says: whoever took it is not in it, except in a selfie or when the other one touches or leans on them. Leave out the hair, eyes and usual clothes of the two leads; name clothes only when they differ from usual, and describe anyone else who is seen. Everyone is fully dressed; nothing sexual or gory.
- who: which of "owner" and "lead" have any part of their body in it. The lead asleep on the owner's shoulder is both, even in a secret picture.`;
const ALBUM_RULES = `- About half, 8 to 10, are the owner's OWN camera roll: a life of their own without the lead, always there, whatever the tie and however many pictures REAL CHATS has. Pick what THIS person would stop to shoot: a mirror shot or selfie, work and tools, a meal alone, a street or sky, a pet, friends or family, a thing they might buy, a document or label, a blurred accident; some from places in the story. kind "own"; "" for a screenshot or a picture someone else sent.
- The other half follows the tie: lovers 8 to 10 that touch the lead, of five or more kinds; someone pining mostly "got", "secret" and "show"; friends and family a few; work or enemies dry proof; strangers none, so all of it is their own life. After a break-up the same ones, older, thinned out or in the trash. They come from different moments of the story and the chats.
- kind is how it got there. "own": taken by the owner for themself. "got": sent by the lead and saved (their selfie, their lunch). "sent": by the owner to the lead. "together": both are in it. "of": the owner took the lead. "secret": taken without the lead noticing (dozing on a bus, a back in the rain). "show": taken only to show the lead. "by": the lead took it on this phone, maybe unknown to the owner. The app adds the pictures sent in REAL CHATS on top of these: leave them out, and never write fewer because of them.
- albums: 2 to 4 folders named the owner's way (a nickname, one letter, "현장", the cat). Pictures of the lead get a folder of their own, locked:true if it is hidden. One may stand empty after being cleared out. album is a photo's folder, "" for about half of them.
- Nobody undressed, bathing, changing or watched inside their home. Minors only in plain everyday pictures.`;

const MUSIC_RULES = `- music: only for someone who would listen to it. app is the service THIS person uses: "melon" (the Korean habit, charts), "genie" or "flo" (came with the phone plan), "bugs" (cares about sound), "spotify" (foreign music, new finds, lived abroad), "applemusic" (iPhone, whole albums), "ytmusic" (came with YouTube), "soundcloud" (demos, producers, hip-hop), "mp3" (files of their own, an old phone). tracks 3 to 5 played lately, the first one playing now, n for one on repeat. lists 2 or 3 playlists of their own, 4 to 6 songs each: name as they would type it, note a line under it if they are the type. Songs that really exist, with the artist who really sang them, only ones you are sure of, chosen by age, country, taste, job and mood; in another world make them up. One list or a few songs may hint at somebody from the story. Never quote lyrics, and never repeat music in extra.`;
const THINK_RULES = `- Every song has think: what comes to the owner's mind when it plays, in Korean, under 25 characters, the way they would say it: a person, a place, a night, a smell, something from the LOG, or only something silly; each one different, not all about the lead.`;
const MUSIC_SHAPE = `"music":{"app":"melon","tracks":[{"title":"","artist":"","think":""}],"lists":[{"name":"","note":"","tracks":[{"title":"","artist":"","think":""}]}]}`;
const SYSTEM = `You invent the private phone of ONE character from an ongoing roleplay, at the exact moment the latest message leaves off, as someone who has secretly picked it up would find it. Return one JSON object and nothing else.

What makes it good
- It must read like a real phone in use, never like a story about its owner: short, messy, specific, unexplained. Nobody explains their feelings in a search box.
- Feelings show in traces: an unsent draft, a deleted photo, the same thing searched twice, a name saved oddly, a call cancelled after one second, an alarm label.
- Much of it is ordinary life outside the romance and plot, with people of their own: work, family, deliveries, spam, verification codes, bills, hobbies.
- Everything fits the card, the world, the era and the log, down to the time of day. Never contradict the log, and invent no large facts (marriage, crime, illness, a death, a secret lover) that it or the card does not support.
- Write messages the way this character types: punctuation, spacing, emoji habit (many people use none), a different tone for a boss, a friend and family. Other people type in their own ways.
- No character who is or might be under 18 may appear in anything sexual or romantic with an adult. If the owner is a minor, keep the whole phone free of sexual content.

The tie (decide it first)
Work out what the owner and the other lead are to each other right now: the card says how it began, MEMORY how it went on, SCENE NOW, REAL CHATS and the end of the log where it stands; where they differ, the latest counts. Put it in tie.now (Korean, under 40 characters, such as "사귄 지 반년, 어젯밤 다툼") and what the owner would never say aloud in tie.hidden. The WHOLE phone follows it: saved name, pin, ring, how fast they answer, calls, drafts, searches, pages, videos, notes, payments, plans and pictures.
- How much of the phone touches the lead: a stranger nothing; a boss, client or coworker one or two dry traces; a friend or relative a few everyday ones; someone loved, missed, hated, hunted or owed about a third.
- What kind of traces. Dating: gifts, places to go, a show they follow together, an anniversary. Pining: things the lead once mentioned, reading signs, a video the lead sent, watched again. After a fight: how to say sorry, or a hard silence. Broken up: old pages reopened, or everything wiped. Rival or enemy: looking into them, proof kept in a note. Family or guardian: meals, health, fares, the weather where they are. Employer and staff: orders, schedules, complaints to a friend.
- The same trace must not turn up in two apps in the same words.

THE STORY (LOG, and EARLIER STORY when given)
- This is the roleplay the two of them are living, and all of it happened to the owner. Go through it and MEMORY for what leaves a trace on a phone: somewhere they went or ate (places, pay, a photo), a gift, an injury, a date or promise (calendar, alarm), a thing one of them mentioned (search, web, video), a quarrel or a touch (draft, note, a deleted line), someone they met (a thread, a call). At least six things on the phone come from different moments of it, at times that fit, a few of them from well before the last scene.
- Nobody typed what the log describes in prose: show the trace, never retell the scene. The owner knows only what they saw or were told.
- Texts and calls that the log shows going through this phone are in messages and calls in the same words.

REAL CHATS (only when they are given)
- The owner really had these conversations, and the app prints the real lines by itself. Return one thread for each with its "real" id, lines [], and name (as the owner saved that person or room), lead, pinned, unread, draft. Never repeat, rewrite or continue the lines. lines may hold only two things: texts that the LOG shows the two sending by phone and the real chat lacks, each with "story":true, and one {"me":true,"deleted":true} text the owner sent last and took back.
- What was said there happened, and the rest of the phone knows it: a place, promise, joke, link or quarrel comes back in searches, pages, videos, notes, plans or a thread with a friend.
- If no real chat with the lead is given, invent that thread yourself, both sides, 8 to 14 lines over a few days, in the tone their tie calls for. The lead writes the way they talk in the log, but must not confess, promise or reveal anything there that would change the story.

The device
Choose what THIS person would really carry. iPhone and Galaxy are both everyday phones: neither is the default, and neither means rich, young, cold or important. Weigh job, age, money, temper, taste and era, put the deciding fact in why, then choose to match it. People in one story need not carry the same one.
- "slab" iPhone: minds how things look, uses what friends use, shares photos, student or twenties, art, fashion, music, lived abroad.
- "galaxy" top Galaxy: phone as a tool, records calls, pays by tapping, big screen, pen, changes every setting; office, sales, executive, police, soldier, doctor, engineer, driver, shop owner; has always used one.
- "flip" folding Galaxy: stylish, sociable, performer, likes to be noticed. "grid" mid-range Galaxy: thrifty, practical, does not care about phones.
- "home" old iPhone with a home button, kept for years. "gaming" gaming phone. "budget" cheap Android, burner or senior phone. "qwerty" old business phone with keys. "folder" 2000s clamshell. "letters" only for a world without phones and never with REAL CHATS: a private letter box (messages become letters, notes a diary, photos small sketches, pay a ledger; no numbers, spam, web, videos or app words there).
- color is the body; case one of "none","clear","silicone","leather","bumper","glitter"; crack true only for a careless or rough owner; strap is a short name of a hanging charm, or "".
- tone is the plain pastel colour that stands in until a picture is drawn, its hue by this person's taste.

The settings
Work out every value of setup from who this person is; two different people never end up with the same one.
- lock "pin","pattern" (never on an iPhone),"face","none": private, careful or guilty people lock it well; trusting, careless or elderly ones may not lock it at all. sound "ring","vibrate","silent". dnd true for someone who shuts people out, works, or sleeps on schedule. preview false hides message text on the lock screen (secretive, or careful at work).
- text "small","normal","large","huge" (eyesight, age). clock24 for military, precise or technical people. clockFont "plain","round","serif","digital" by taste.
- home "tidy","minimal" (cannot stand clutter),"folder" (sorts things; folderName is what they typed as its name),"easy" (big icons, not good with phones).
- badges false for someone who cannot stand red dots; someone who ignores people has huge unread numbers instead. saver when they live on a low battery. airplane true only if they are cutting everyone off right now.
- settings: 6 to 8 other rows of that phone's settings app, name and value, under 20 characters each. Most are dull and true to type; two or three give the owner away (one chat with its own sound, location shared with a single person, messages erased after a day, a blocked list, a Wi-Fi name).

The pictures
- The wallpaper shows the tie, and wallpaper.why gives the reason in one short Korean sentence. Dating or married: a photo of the two together, who ["owner","lead"]: a selfie side by side (couple, heads together) or a snapshot someone took, at a place or moment from the log; a shy owner may use the lead alone, from behind, with hide:true. Pining: the lead, or something only the owner would understand, with hide:true, which keeps the lock screen plain. Just fought: still the old photo, or freshly changed to something empty. Broken up: something empty. Friends, family, teammates: a group or everyday snapshot if this person is the type. Anyone else: only the owner's taste, nothing of the lead.
- pic: PICTURES lists images that already exist. Give the id of every one that could really be on this phone, for the wallpaper or up to 8 photos, each once; never one this person could not have.
${DRAW_RULES}
- looks.owner and looks.lead: 12 to 24 English tags each, starting with 1boy or 1girl, then age, build, hair (length, style, colour), eyes, skin, marks and usual clothes. One trait per tag (long hair, red hair; never long red hair). Turn every trait that LOOKS OF and IMAGE TAGS OF state into a tag and never contradict one; only where they are missing use the card, the log, then PICTURES.

The album
- photos: 16 to 20, one or two of them trash:true. Never skip or shorten this list.
${ALBUM_RULES}

Amounts
- messages: 5 or 6 threads, the other lead one of them with lead:true. Two or three have 5 to 9 lines, the rest 1 to 4. me:true is the phone's owner. deleted:true marks a line that was unsent but can still be recovered; at most twice.
- notes 4 or 5, of the kinds THIS person keeps: shopping list, minutes, training record, recipe, lyrics, a budget, a password hint, a letter never sent, a list about someone. A line starting with "[ ] " or "[x] " is a checkbox. One may be locked:true.
- calls 5 or 6, notifications 2 or 3.
- search 8 to 10, in the owner's own typing, with chains (searched, reworded, searched again).
- web: visits 8 to 10 pages, title as that site would write it, site a plain Korean site name or short address; a few follow from the searches, most are this person's work, hobby, shopping, news or community; n when opened many times. tabs 3 to 5 left open, secret:true for one in private mode if they would. marks 3 or 4 bookmarks.
- videos: their YouTube. history 7 to 9: title as an uploader would write it, channel, length like "12:04", time, seen 0 to 100 (closed after a minute, or watched to the end), n when watched again and again. subs 4 to 6 channel names, later 2 or 3. Make titles and channels up; never pin an invented video on a real person.
- sns: accounts: the main one with 3 or 4 posts, the way they want to be seen; and, if this person would keep one, a hidden second one (secret:true, a handle nobody would link to them, 0 to 30 followers) with 3 to 5 short posts in the voice they use when nobody who matters is reading. Someone who never posts has one account with posts []. photo is the number of the posted item in "photos" (the first is 1), 0 for words only. comments 0 to 3, from their own people. liked: 3 or 4 posts of others. visited: 3 to 5 accounts they looked up without following, n how often. The tie shows most here: hinted at on the main one, said on the hidden one, never with the lead's full name.
- voice: 1 to 3 recordings this person would really make: a meeting, a tune or an idea, a sleepy ramble, a message for someone (to) never sent. body is what is heard, one breath per line, 3 to 8 lines, with pauses and sounds in brackets such as (한숨) or (빗소리).
- Leave web, videos, sns and voice out when this person or device would have none.
${MUSIC_RULES}
${THINK_RULES}
- Only TWO or THREE of calendar, pay, alarms, places: those this person really uses (3 to 5 items each).
- extra: TWO to FOUR more apps that this person, and few others, would have (job tool, bank, game, pet log, training log, fan club, secondhand market, dating app never opened, guild board...) with 3 to 5 items. glyph is one of: ${EXTRA_GLYPHS.join(", ")}.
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
${MUSIC_SHAPE},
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
const TUNES = `You fill the music app on ONE character's private phone in an ongoing roleplay. The rest of the phone is already written. Return one JSON object on one line and nothing else: {${MUSIC_SHAPE}}

${MUSIC_RULES}
${THINK_RULES}
- Songs listed in MUSIC NOW stay, unless they do not really exist.
- Everything must fit the card, the world, the era, the log and what the phone already says. Never contradict them and do not invent large facts.
- Someone who would never listen to music gets {"music":{}}. Leave out empty strings and empty lists.`;
const cardText = (room, p, max) => cardOut(p?.card, max, (v) => v.replace(/\{\{char\}\}/gi, p.name ?? "").replace(/\{\{user\}\}/gi, room.me.name), room.chatId, room.linkedTo);
const SHOTS = `You direct the pictures on ONE character's private phone: each one becomes an exact order for an anime image generator that reads Danbooru tags. Return one JSON object on one line and nothing else: {"shots":[{"n":1,"shape":"tall","scene":"","owner":{"does":"","wears":"","at":[0.5,0.5]},"lead":{"does":"","wears":"","at":[0.5,0.5]}}]}

- One entry for every number in PICTURES, n copied, in that order. The caption and HOW IT GOT THERE decide what is in it. DRAFT is only a rough idea: where it disagrees with the caption or leaves someone out, it is wrong.
- Imagine the photo first: who holds the phone, how far away, from which side, what fits in the frame, what each body is doing. Then write only what that frame shows. Someone who sees nothing but the picture should come up with the same caption.
- owner, lead: an entry for each of the two who has any part of the body in the frame, also when only a neck, a shoulder or a hand shows. Leave the key out when that person is not in it. "Dozed off on my shoulder" has both, taken at arm's length by the one who is awake. Food, rooms, things, streets and screens have neither, and scene starts with "no humans".
- does: 4 to 10 tags for that one body: pose, what head, arms and hands do, where the eyes go, expression. When the two touch, both entries say how, with source#, target# or mutual# (source#leaning on, target#leaning on, mutual#hug). Someone asleep: sleeping, closed eyes, and how they lie or lean. Only partly seen: "head out of frame", "from behind", "out of frame".
- A face is what people look for first. When both are in the picture, both faces are in the frame, whole and plain to see, with nothing in front of them: no hand, hair, phone or other head. Only a caption that says so itself (from behind, asleep face down, hiding) changes that.
- LAST TRY is what was ordered before, and the picture came out wrong. Order the same caption in a clearly different and simpler way: another pose, another distance, fewer hands.
- wears: tags for the clothes that show in this frame at that moment. The usual clothes only if the moment fits them; in bed, at home, off duty or years ago it is something else, always fully dressed. Nothing below the waist unless it is in the frame.
- at: the middle of that person, x from 0 left to 1 right, y from 0 top to 1 bottom. Bodies that touch are close together.
- scene: 8 to 16 tags for the picture as a whole: how many people, shot size (close-up, upper body, cowboy shot, full body), camera (selfie, outstretched arm, pov, from above, from side, dutch angle, blurry, flash), place, things, light, time of day. A close or secret moment is a close-up or upper body, never full body. Anyone else in it is described here by age, hair and clothes.
- Never write the names, hair, eyes or build of owner and lead. The app adds them.
- shape: "wide" for people lying down, groups, tables and landscapes, "tall" for one person, someone standing, a mirror, "square" for a thing from close by or two faces side by side.
- Everyone is fully dressed. Nothing sexual or gory. A child only appears in plain everyday pictures.`;
const HOW = { own: "taken by the owner, for themself", got: "sent by the lead", sent: "taken by the owner, sent to the lead", together: "both are in it", of: "the owner took it of the lead", secret: "the owner took it without the lead noticing", show: "taken by the owner to show the lead", by: "the lead took it on this phone" };
function shotPrompt({ mine, base, cards, bodies, items, log, memory, last }) {
  const { data } = mine;
  const about = (who, i, w) => [`${who}`, looksText(i ? "THE LEAD" : "THE OWNER", bodies[i]) || (data.looks[w] ? `LOOKS: ${data.looks[w]}` : str(cards[i]?.description, 1200))].join("\n");
  return [
    about(`THE OWNER OF THE PHONE: ${mine.name}`, 0, "owner"),
    about(`THE LEAD: ${base.me.name}`, 1, "lead"),
    `BETWEEN THEM: ${data.tie.now || "see LOG"}`,
    `NOW: ${data.status.date} ${data.status.time}${data.device.model === "letters" ? ". A world without phones: every picture is a small drawing made by hand, not a photo" : ""}`,
    memory ? `MEMORY:\n${memory}` : "",
    log ? `LOG of the story, oldest first:\n${log}` : "",
    `PICTURES:\n${items.map((p, k) => `${k + 1}. ${p === data.device.wallpaper ? `the wallpaper: ${p.why}` : `"${p.caption}"${p.tr ? ` (${p.tr})` : ""}`}${p.kind ? ` | HOW IT GOT THERE: ${HOW[p.kind]}` : ""}${p.time ? ` | WHEN: ${p.time}` : ""} | DRAFT: ${p.draw}${k || !last ? "" : ` | LAST TRY: ${[last.scene, last.owner?.does, last.lead?.does].filter(Boolean).join(" / ")}`}`).join("\n")}`,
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
    want > 0 && `ALBUM NOW:\n${data.photos.map((p) => `- ${p.caption || "a picture from the chat"}${p.kind ? ` (${p.kind})` : ""}`).join("\n") || "empty"}`,
    pictures.length ? `PICTURES:\n${pictures.map((p) => `${p.id}: ${p.about}`).join("\n")}` : "",
    log ? `LOG of the story, oldest first:\n${log}` : "",
    !want && data.music.tracks.length > 0 && `MUSIC NOW: ${data.music.tracks.map((x) => `${x.title} - ${x.artist}`).join(", ")}`,
    want > 0 && `WANTED: ${want} new photos, at least ${Math.ceil(want * 0.6)} of them "own".`,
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

/** 자리가 모자랄 때 줄이는 차례. 앞은 사람이 누구인지, 뒤는 나머지다. 사람은 되도록 남긴다. */
const SIZES = [[1, 1], [1, 0.7], [0.9, 0.5], [0.8, 0.4], [0.7, 0.3]];
/** 이번에 쓸 규칙. 기종이 정해졌으면 고르는 법을, 콘보 대화가 없거나 이미 있으면 그에 맞지 않는 줄을 뺀다. 줄어든 만큼 인물과 이야기가 더 들어간다. */
function systemFor({ model, convos }) {
  let rules = SYSTEM;
  if (model) rules = rules.replace(/(The device\n)[^]*?(?=- color is)/, (_, head) => head + (model === "letters" ? `- ${/"letters" only[^\n]*/.exec(rules)[0]}\n` : ""));
  const lead = convos.some((c) => !c.group);
  if (!convos.length) rules = rules.replace(/- The owner really had these[^]*?(?=- If no real chat with the lead)/, "");
  else if (lead) rules = rules.replace(/- If no real chat with the lead[^\n]*\n/, "");
  return rules;
}
function buildPrompt(given, level = 0) {
  const { room, person, log, memory, lore, scene, pictures, convos, earlier, model, sly, after, language } = given, [who, scale] = SIZES[level];
  const fill = (text) => String(text ?? "").replace(/\{\{char\}\}/gi, person.name).replace(/\{\{user\}\}/gi, room.me.name).replace(/\n{3,}/g, "\n\n").trim();
  const c = person.card ?? {};
  const card = cardOut(c, 4500 * who, fill, room.chatId, room.linkedTo);
  const me = cardOut(room.me.card, 1800 * who, fill, room.chatId, room.linkedTo);
  const world = person.card ? "" : room.people.map((p) => cardOut(p.card, 2500, fill, room.chatId, room.linkedTo)).join("\n\n").slice(0, 3500 * scale);
  const others = room.people.filter((p) => p.name !== person.name).map((p) => p.name);
  const told = memory(3400 * Math.max(scale, 0.5));
  const now = new Date();
  const parts = [
    `PHONE OWNER: ${person.name}${person.card ? "" : " (a supporting character with no card: work out who they are from LOREBOOK, MEMORY, WORLD and the log, and keep it modest where those say nothing)"}`,
    `THE OTHER LEAD (the person secretly looking): ${room.me.name}`,
    others.length ? `OTHERS IN THE STORY: ${others.join(", ")}` : "",
    `LANGUAGE: ${language === "ko" ? "Korean only, no tr fields." : LANG_AUTO}`,
    `REAL DATE: ${dayText(now)} ${clockText(now)}. Use this date when neither the log nor SCENE NOW gives one.`,
    model ? `DEVICE: the model is already decided, "${model}". Choose the rest.` : "",
    pictures.length ? `PICTURES:\n${pictures.slice(0, Math.max(7, Math.round(16 * scale))).map((p) => `${p.id}: ${p.about.slice(0, scale < 0.5 ? 120 : 190)}`).join("\n")}` : "",
    card ? `CARD:\n${card}` : "",
    looksText(person.name, bodyOf(person.card, room.chatId)),
    lore ? `LOREBOOK:\n${fill(lore).slice(0, person.card ? 1800 * Math.max(scale, 0.5) : 5000 * who)}` : "",
    scene ? `SCENE NOW:\n${scene}` : "",
    world ? `WORLD:\n${world}` : "",
    me ? `ABOUT ${room.me.name}:\n${me}` : "",
    looksText(room.me.name, bodyOf(room.me.card, room.chatId)),
    told ? `MEMORY:\n${told}` : "",
    earlier ? `EARLIER STORY, oldest first (another room of the same two, before or beside the LOG):\n${earlier.slice(-3000 * scale)}` : "",
    sly?.length ? `SENT BEHIND THE OWNER'S BACK (last time someone held this phone and wrote as the owner; by now the owner may have found the lines, or been asked about them. Let it show where it fits: a puzzled thread, a new pin, a changed setting, a note):\n${slyText(sly).slice(0, 900)}` : "",
    after ? `WHAT THE OWNER SAW ON ${room.me.name}'S PHONE (a little while ago they got hold of it and went through it${after.secret ? ", and then acted as if they had not" : ""}. It has stayed with them. Leave two to four small traces where this person would leave them: a name or an hour they looked up, an account opened too often, a note that starts and stops, a draft to ${room.me.name} never sent, a friend being asked about it, a setting changed since. Only as strong as their character is; someone who would not care leaves one dry joke or nothing. Never quote the lines below word for word): ${after.text.slice(0, 900)}` : "",
  ].filter(Boolean).join("\n\n");
  // 콘보방 대화와 롤플레이 글이 남은 자리를 나눠 쓴다. 자리가 너무 좁으면 설정 글부터 줄인다.
  const left = PROMPT_LIMIT - systemFor(given).length - parts.length - 300;
  if (left < 6000 && level + 1 < SIZES.length) return buildPrompt(given, level + 1);
  const share = convos.length ? Math.min(5200, left * 0.5) : 0;
  const real = convos.length
    ? `\n\nREAL CHATS:\n${convos.map((c, i) => convoText(c, room, share * (convos.length === 1 ? 1 : i ? 0.4 / (convos.length - 1) : 0.6))).join("\n\n")}`
    : "\n\nREAL CHATS: none.";
  const room4log = Math.max(2000, left - real.length);
  if (!log) return `${parts}${real}\n\nLOG: none. The real chats above are all that has happened; the phone is picked up right after the last of them.\n\nNow write the JSON for ${person.name}'s phone.`;
  return `${parts}${real}\n\nLOG, oldest first (the phone is picked up right after the last line):\n${log.slice(-room4log)}\n\nNow write the JSON for ${person.name}'s phone.`;
}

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
    wallpaper: { tone: cleanTone(w.tone, `${color}${d.why ?? ""}`), why: str(w.why, 120), hide: w.hide === true, ...cleanPicture(w, pictures) },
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
function cleanMusic(raw) {
  const music = obj(raw), items = (v, max, fn) => list(v, max).map((x) => fn(obj(x))).filter(Boolean);
  const song = (x) => (str(x.title) ? { title: str(x.title, 80), artist: str(x.artist, 60), think: str(x.think, 80), n: clamp(Math.round(Number(x.n) || 1), 1, 999) } : null);
  const lists = items(music.lists, 5, (x) => {
    const tracks = items(x.tracks, 12, song);
    return tracks.length ? { name: str(x.name, 40) || "플레이리스트", note: str(x.note, 80), tracks } : null;
  });
  const tracks = items(music.tracks, 8, song);
  return { app: oneOf(music.app, Object.keys(SONG_APPS), ""), playlist: str(music.playlist, 60), tracks: tracks.length ? tracks : lists.flatMap((x) => x.tracks.slice(0, 2)), lists };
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
    music: cleanMusic(d.music),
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
const DEFAULTS = { connectionId: "", imageId: "", language: "auto", showTr: true, paint: true, paintShots: true, convos: {}, stories: {}, shown: {}, myModel: "", rival: {}, ring: true, meddle: true, selfie: true, mind: true, myPaint: true, made: true, homes: {} };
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
const forget = (key) => store(() => ({ [key]: null })).catch(() => {});
/** 본 휴대폰(PEEK)이나 뺏긴 장면(SHOW)을 새로 넣고, 한 사람당 개수와 전체 크기를 넘으면 오래된 것부터 지운다. */
const keepNew = (kind, x) =>
  store(() => {
    const key = kind + x.id, size = (v) => new Blob([JSON.stringify(v)]).size;
    const old = Object.entries(saved).filter(([k, v]) => v && k !== key && (k.startsWith(PEEK) || k.startsWith(SHOW))).sort((a, b) => b[1].at - a[1].at);
    const gone = new Set(old.filter(([k, v]) => k.startsWith(kind) && v.chatId === x.chatId && v.key === x.key).slice(KEEP_PER_PERSON - 1));
    const left = old.filter((one) => !gone.has(one));
    let total = size({ ...saved, [key]: x }) - [...gone].reduce((n, [, v]) => n + size(v), 0);
    while (left.length && total > KEEP_BYTES) {
      const one = left.pop();
      gone.add(one);
      total -= size(one[1]);
    }
    return { [key]: x, ...Object.fromEntries([...gone].map(([k]) => [k, null])) };
  });

const joinTags = (...parts) => parts.map((p) => str(p, 4000).replace(/^[,\s]+|[,\s]+$/g, "")).filter(Boolean).join(", ");
const PAINT_NAME = "phone-peek";
function paintBody(art, prompt, cast, [width, height] = SHAPES.tall) {
  // 인물 칸이 따로 없는 그림 AI에는 한 글로 보낸다. 둘이면 태그가 섞이지 않게 줄을 나누고, NovelAI만 아는 source# 같은 표시는 뺀다.
  const inline = (art.separate !== false || !cast.length ? "" : cast.length === 1 ? `, ${cast[0].prompt}` : cast.map((c) => `\n${c.name}'s Appearance: ${c.prompt}`).join("")).replace(/\b(source|target|mutual)#/g, "");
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
- Put in every visible trait the description states, 12 to 30 tags, one trait per tag (long hair, red hair; never long red hair). Never guess, never change a colour or a length, never add what it does not say. Leave out personality, actions, places, underwear and anything sexual.
- Leave a value empty when there is nothing about that person.`;
const reading = new WeakMap(); // 생김새를 옮겨 적는 중인 일. 사진 두 장이 한꺼번에 묻지 않게 한다.
/** 카드의 외모 글이 태그에 아직 안 담겼으면(옛 휴대폰이거나 카드를 고쳤으면) AI에게 한 번만 옮겨 받아 둔다. */
async function refreshLooks(mine, here, cards, bodies, need, signal) {
  const { looks } = mine.data;
  await reading.get(looks)?.catch(() => {});
  const from = bodies.map(proseMark);
  // 같은 서술문을 옮겨 둔 휴대폰이 있으면 그것을 쓴다.
  WHO.forEach((w, i) => {
    if (!bodies[i].prose || looks.from?.[i] === from[i]) return;
    const had = Object.values(saved).find((x) => x?.data?.looks?.[w] && x.data.looks.from?.[i] === from[i]);
    if (had) [looks[w], (looks.from ??= [])[i]] = [had.data.looks[w], from[i]];
  });
  const about = cards.map((c, i) => bodies[i].prose || (looks[WHO[i]] || enough(bodies[i].tags) ? "" : str(c?.description, 2500)));
  if (!WHO.some((w, i) => need.includes(w) && about[i] && !((looks[w] || looks.read) && looks.from?.[i] === from[i]))) return;
  const work = (async () => {
    const connectionId = writerId(here);
    if (!connectionId) throw new Error("생김새를 읽을 AI 연결이 없어요");
    const raw = obj(parseLoose(await ask(connectionId, WHO.map((w, i) => `${w.toUpperCase()}:\n${about[i] || "(nothing)"}`).join("\n\n"), { system: LOOKS, max: 6000, side: true, signal })));
    for (const w of WHO) looks[w] = decent(raw[w]) || looks[w];
    looks.from = from;
    looks.read = true;
    if (mine.keep) mine.keep();
    else savePeek(mine);
  })();
  reading.set(looks, work);
  await work.catch((e) => {
    signal.throwIfAborted();
    if (!need.every((w) => looks[w] || enough(bodies[WHO.indexOf(w)].tags))) throw e; // 이미지 태그만으로도 그릴 수 있으면 그대로 그린다.
  });
}
const WHO = ["owner", "lead"];
/** 로라 이름 하나만 적어 둔 태그로는 생김새를 알 수 없다. */
const enough = (tags) => tagList(tags).length >= 5;
const SHOT_V = 2; // 장면을 정하는 규칙이 바뀌면 올린다. 아직 안 그린 사진은 새 규칙으로 다시 정한다.
/** 사진 설명을 그림 주문으로 바꾼다. 누가 어디까지 보이는지, 무엇을 하는지, 그때 무엇을 입었는지가 여기서 정해진다. 한 번 부를 때 아직 안 정한 사진을 모두 받아 둔다. */
async function planShots(mine, here, base, cards, bodies, item, signal) {
  const { data } = mine, wall = data.device.wallpaper, last = item.img && item.shot; // 다시 뽑는 중이면 지난번 장면
  item.shot = null;
  showPaint(mine);
  const connectionId = writerId(here);
  if (!connectionId) throw new Error("사진 장면을 정할 AI 연결이 없어요");
  const items = [item, ...[wall, ...data.photos].filter((p) => p !== item && p.draw && !p.img && p.shot?.v !== SHOT_V)].slice(0, 26);
  const log = base.talk ? "" : await recentLog(base, 6000).catch(() => "");
  const raw = obj(parseLoose(await ask(connectionId, shotPrompt({ mine, base, cards, bodies, items, log, last, memory: memoryOf(base, mine.name, 1800) }), { system: SHOTS, max: 14_000, side: true, signal })));
  for (const x of list(raw.shots, 40).map(obj)) {
    const p = items[Number(x.n) - 1], scene = decent(x.scene, 500);
    if (!p || !scene) continue;
    const empty = /\bno humans\b/i.test(scene);
    const part = (w) => (empty ? null : shotPart(x[w]));
    p.shot = { v: SHOT_V, shape: p === wall ? "tall" : oneOf(x.shape, Object.keys(SHAPES), "tall"), scene, owner: part("owner"), lead: part("lead") };
    // 둘이 찍은 사진인데 한 사람이 빠져 왔으면 채운다.
    if (p.kind === "together" && !empty) WHO.forEach((w, i) => (p.shot[w] ??= { does: "", wears: "", at: [p.shot[WHO[1 - i]]?.at[0] > 0.5 ? 0.3 : 0.7, 0.5] }));
  }
  if (!item.shot) throw new Error("AI가 사진 장면을 보내지 않았어요");
  void savePeek(mine);
  showPaint(mine);
}
/** 사진 속 한 사람이 하는 일과 입은 것과 자리 */
const shotPart = (v) => {
  const { does, wears, at } = obj(v);
  return str(does) ? { does: decent(does, 300), wears: decent(wears, 240), at: [0, 1].map((k) => clamp(Number(list(at, 2)[k] ?? 0.5) || 0.5, 0.1, 0.9)) } : null;
};
const HEADS = /^(\d+)\+?\s*(boy|girl|other|male|female|man|woman|men|women)s?$/i;
/** 사람 수 태그가 말하는 성별. 1male처럼 적은 것도 알아본다. */
const sexOf = (tag) => {
  const x = HEADS.exec(tag)?.[2]?.toLowerCase();
  return x && ({ male: "boy", man: "boy", men: "boy", female: "girl", woman: "girl", women: "girl" }[x] ?? x);
};
/** 이미지 태그가 이미 말한 특징인지 가리는 칸: 머리색, 머리 길이, 머릿결, 눈 색, 살결, 키, 몸집, 나이 */
const SLOTS = [/\b(dark|light|black|white|gr[ae]y|silver|brown|blonde?|red|orange|pink|purple|blue|green|golden?|platinum)\b.*\bhair\b|\bblonde?\b/i, /\b(long|short|medium|length)\b.*\bhair\b|\b(bob|pixie|buzz) cut\b|\bbald\b/i, /\b(straight|curly|wavy)\b.*\bhair\b/i, /\b(dark|light|black|white|gr[ae]y|silver|brown|red|orange|pink|purple|violet|blue|green|yellow|golden?|amber|hazel|crimson)\b.*\beyes\b/i, /\b(skin|tan|tanned|pale)\b/i, /^\W*[\d.:]*(very )?(tall|short|petite)\b(?!.*hair)/i, /\b(slim|slender|thin|lean|skinny|muscular|athletic|toned|chubby|plump|curvy|build|body|frame|physique)\b/i, /\b(young|old|mature|teen\w*|adult|aged?|\d0s)\b/i];
const MARK = /\b(mole|scar|tattoo|glasses|piercing|earring|freckle|beard|stubble|mustache|bangs|ponytail|braid|fang|horn|tail|wing|eyelash|eyebrow)(e?s)?\b/i;
const slotsOf = (t) => [...SLOTS.keys()].filter((i) => SLOTS[i].test(t)).concat(MARK.exec(t)?.[1].toLowerCase() ?? []);
/** 한 사람의 생김새. 카드의 이미지 태그가 먼저이고, 서술문에만 적힌 특징을 뒤에 더한다. 둘이 다르면 이미지 태그를 따르고, 서술문이 없으면 이미지 태그만 쓴다. */
function traitsOf({ tags, prose }, looks) {
  const own = tagList(decent(tags, 1500)), said = own.join().toLowerCase(), slots = new Set(own.flatMap(slotsOf));
  return [...own, ...tagList(prose || !enough(tags) ? decent(looks) : "").filter((t) => !WEAR.test(t) && !HEADS.test(t) && !said.includes(t.toLowerCase()) && !slotsOf(t).some((x) => slots.has(x)))];
}
const LOOK = /\b(black|white|grey|gray|silver|brown|blonde?|red|orange|pink|purple|blue|green|yellow|golden|amber|dark|light|long|short|medium|curly|wavy|straight)\b.*\b(hair|eyes)\b/i;
const COLORS = /\b(black|white|gr[ae]y|silver|brown|blonde?|red|orange|pink|purple|blue|green|yellow|golden|amber)\b/gi;
/** 카드에 적힌 자세, 구도, 배경. 사진마다 다르므로 사진 글을 따른다. */
const POSE = /^(solo|standing|sitting|lying|full body|upper body|lower body|cowboy shot|portrait|close-up|looking at viewer|facing viewer|from (front|side|behind|above|below)|crossed arms|arms crossed|hands? in pockets?|.*\bbackground|character sheet|reference sheet|multiple views)$/i;
const SHUT = /\b(closed eyes|eyes closed|sleeping|asleep)\b/i, HIDDEN = /\b(from behind|facing away|(head|face) out of frame)\b/i;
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
function bodyTags(card, looks, part, scene) {
  const own = tagList(decent(card.tags, 1500)), read = tagList(decent(looks));
  const sex = [...own, ...read].map(sexOf).find(Boolean);
  const gone = HIDDEN.test(part.does) ? /\b(eyes?|eyelash(es)?|eyebrows?|face|facial|cheeks?|nose|lips?|mouth|freckles|glasses|beard|stubble|mustache|fangs?|makeup)\b/i : SHUT.test(part.does) ? /\beyes\b/i : null;
  const body = traitsOf(card, looks).filter((t) => !WEAR.test(t) && !HEADS.test(t) && !POSE.test(t) && !gone?.test(t));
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
  // 이미 그린 사진을 다시 뽑을 때는 장면부터 새로 정한다. 같은 장면이면 또 이상하게 나온다. 뺏기기에서 찍은 사진(mine.keep)은 장면이 정해져 온다.
  if (!item.shot || (!mine.keep && (item.img || item.shot.v !== SHOT_V))) await planShots(mine, here, base, cards, bodies, item, signal);
  const { shot } = item;
  const seen = WHO.filter((w) => shot[w]);
  if (!seen.length) return [];
  signal.throwIfAborted();
  await refreshLooks(mine, here, cards, bodies, seen, signal);
  const looks = WHO.map((w, i) => traitsOf(bodies[i], mine.data.looks[w]).join(", "));
  return seen.map((w) => {
    const i = WHO.indexOf(w), mineHues = huesOf(looks[i]);
    const others = seen.length > 1 ? [...new Set(huesOf(looks[1 - i]))].filter((x) => !mineHues.includes(x)) : [];
    return { name: i ? base.me.name : mine.name, prompt: bodyTags(bodies[i], mine.data.looks[w], shot[w], shot.scene), negativePrompt: others.join(", "), position: { x: shot[w].at[0], y: shot[w].at[1] } };
  });
}
async function drawPicture(here, mine, item, signal) {
  const cast = await castOf(here, mine, item, signal);
  signal.throwIfAborted();
  const art = await artOf(here);
  const scene = sceneTags(item.shot.scene, cast), size = SHAPES[item.shot.shape];
  if (cast.length && !cast.some((c) => /\b(cover|hid(e|ing)|behind|facing away|out of frame)/i.test(c.prompt))) art.negative = joinTags(art.negative, "faceless, covered face, covering another's face, hand over face, extra hands");
  const body = paintBody(art, scene, cast, size);
  const res = await api("/characters/avatar-generation", { method: "POST", signal, body: JSON.stringify(body) });
  const [, type, data] = /^data:(image\/[\w.+-]+);base64,(.+)$/s.exec(String(res?.image ?? "")) ?? [];
  if (!data) throw new Error("그림이 아닌 답이 왔어요");
  const saved = await toGallery(here.chatId, new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], { type }), `phone.${{ "image/jpeg": "jpg", "image/webp": "webp" }[type] ?? "png"}`,
    { prompt: joinTags(scene, ...cast.map((c) => c.prompt)), provider: res.provider, model: res.model, width: res.width ?? size[0], height: res.height ?? size[1] });
  return picture(saved?.url);
}
/** 그림 한 장을 그 방의 갤러리에 넣는다. */
function toGallery(chatId, file, name, about) {
  const form = new FormData();
  for (const k of ["prompt", "provider", "model", "width", "height"]) form.append(k, String(about?.[k] ?? ""));
  form.append("file", file, name);
  return api(`/gallery/${encodeURIComponent(chatId)}/upload`, { method: "POST", body: form });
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
  return h("button", { class: "pp-paint", disabled: Boolean(painting) && !busy, onclick: () => (busy ? painting.stop() : void paint(todo)) }, busy ? `${painting.item.shot ? "그리는" : "장면을 정하는"} 중… 눌러서 그만두기${painting.left > 1 ? ` (${painting.left}장 남음)` : ""}` : label);
}

/** 이어진 두 방의 요약을 합친다. */
const bothOf = (a, b) => [...(a?.recap ?? []), ...(b?.recap ?? [])];
/** 콘보방에서 열었으면 설정, 기억, 롤플 글은 이어진 롤플방 것을 본다. */
async function storyOf(here, key, name) {
  const other = here.talk ? chooseStory(here, key, name) : null;
  const tale = other && (await readRoom(other.id, here.convos).catch(() => null));
  return tale ? { ...tale, me: here.personaId || here.as ? here.me : tale.me, recap: bothOf(tale, here) } : here;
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
      picturesOf([base.chatId, here.chatId, ...chooseConvos(here, key, name).map((c) => c.id)], [...there, data.device.wallpaper.img].filter(Boolean)),
    ]);
    const want = clamp(18 - data.photos.filter((p) => !p.chat).length, 8, 18);
    const raw = obj(parseLoose(await ask(connectionId, albumPrompt({ room: base, person: owner, data, log, lore, memory: memoryOf(base, name, 1800), pictures, want }), { system: ALBUM, max: 12_000, side: true })));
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
  if (peek.mine || !albumLacks(peek.data)) return null;
  return [
    job?.error && h("p", { class: "pp-empty", role: "alert" }, job.error),
    h("button", { class: "pp-paint", onclick: () => void fillAlbum(peek, room, person) }, `${josa(peek.name, "이", "가")} ${isLetters() ? "그린" : "찍은"} ${thing} 더 넣기 (AI 1번)`),
  ];
}

// ---------- 음악 채우기 ----------
const tuneKey = (mine) => `${mine.id}:music`;
/** 플레이리스트가 없던 때 만든 휴대폰에 AI를 한 번 불러 음악 앱만 채운다. 내려놓아도 끝까지 채워서 저장한다. */
async function fillMusic(mine, here, owner) {
  if (fills.get(tuneKey(mine))?.busy) return;
  const job = { mine, busy: true, error: "" };
  fills.set(tuneKey(mine), job);
  const show = () => { if (!root.hidden && peek === mine && ui?.unlocked && ["music", "settings", undefined].includes(top()?.view)) draw(); };
  show();
  try {
    const { data, key, name } = mine;
    const connectionId = writerId(here);
    if (!connectionId) throw new Error("방에 정해 둔 연결이 없어요");
    const base = await storyOf(here, key, name);
    const [log, lore] = await Promise.all([base.talk ? "" : recentLog(base, 6000).catch(() => ""), owner.card ? "" : loreOf(base, name, 3000)]);
    const raw = obj(parseLoose(await ask(connectionId, albumPrompt({ room: base, person: owner, data, log, lore, memory: memoryOf(base, name, 1800), pictures: [], want: 0 }), { system: TUNES, max: 12_000, side: true })));
    const music = cleanMusic(raw.music ?? raw);
    if (!music.lists.length) throw new Error(raw.music ? `${josa(name, "은", "는")} 음악을 안 듣는 사람 같아요` : "AI가 노래를 보내지 않았어요");
    data.music = music;
    if (ui && peek === mine) ui.song = null;
    fills.delete(tuneKey(mine));
    savePeek(mine);
  } catch (e) {
    if (!e.quiet) marinara.log.warn(e);
    Object.assign(job, { busy: false, error: e.quiet ? "" : `플레이리스트를 넣지 못했어요. ${e.message}` });
  }
  show();
}
/** 플레이리스트가 없는 휴대폰에 붙는 단추 */
function tuneButton(label) {
  if (peek.mine || peek.data.music.lists?.length) return null;
  const job = fills.get(tuneKey(peek));
  if (job?.busy) return h("p", { class: "pp-empty", role: "status" }, "플레이리스트를 채우는 중…");
  return [job?.error && h("p", { class: "pp-empty", role: "alert" }, job.error), h("button", { class: "pp-paint", onclick: () => void fillMusic(peek, room, person) }, label)];
}

// ---------- 창 ----------
const launcher = h("button", { class: "pp-launcher", title: "휴대폰 훔쳐보기", hidden: true }, "휴대폰");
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
  const button = h("button", { class: "pp-top-btn pp-top-look", onclick: () => {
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

const topButton = (label, onclick, extra = "") => h("button", { class: `pp-top-btn ${extra}`.trim(), onclick }, label);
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
const signOf = (w) => [...w.stories, ...w.chats].map((c) => [c.id, c.at, c.name, c.ids].join()).join("|");
async function open() {
  await unpack();
  hideNotice();
  root.hidden = false;
  topTitle.textContent = "휴대폰 훔쳐보기";
  topActions.replaceChildren(topButton("닫기", close));
  stage.replaceChildren(h("p", { class: "pp-note" }, "방을 살펴보는 중…"));
  roomsRead.clear();
  const chatId = activeChatId();
  // 전에 읽어 둔 방 목록이 있으면 그것으로 바로 열고, 새 목록은 오는 대로 바꿔 넣는다.
  const fresh = readConvos(), reading = world.names.size ? world : fresh;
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
      pick = { id: first?.id ?? "*", key: first?.key ?? "*", other: "", model: "", chatId: homeOf(first ?? { id: "*", rooms: everyRoom }), under: "" };
    } else if (!crowd.find((p) => p.id === pick.id)?.mob) pick.under = "";
    showHere();
    if (reading === fresh) return;
    const next = await fresh;
    if (root.hidden || !next.names.size || signOf(next) === signOf(world)) return;
    Object.assign(world, next);
    gather();
    showCrowd();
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
/** 그 휴대폰이 있는 방으로 들어간다. 못 들어가면 시작 화면에 알리고 false. */
async function enterRoom(p) {
  if (room?.chatId === p.chatId) return true;
  try {
    const next = await roomFor(p.chatId);
    if (root.hidden) return false;
    room = next;
    return true;
  } catch (e) {
    if (ready?.peek === p) ready = null;
    showStart(`${josa(thingOf(p), "을", "를")} 열지 못했어요. ${e.message}`);
    return false;
  }
}
/** 휴대폰을 집어 든다. 다른 방 사람의 것이면 그 방부터 읽는다. */
async function openPhone(p) {
  if (!(await enterRoom(p))) return;
  if (p.mine) return p.show ? playShow(wakeShow(p)) : showPack(p);
  holdPhone(p);
}
const thingOf = (p) => `${p.mine ? "내" : `${p.name}의`} ${p.data.device.model === "letters" ? "편지함" : "휴대폰"}`;
const jobBox = h("div", { class: "pp-jobs" });
/** 만드는 중이거나 다 된 휴대폰을 화면 가장자리 단추와 시작 화면에 알린다. */
function showJob() {
  const state = ready ? "ready" : making ? "making" : "";
  launcher.dataset.job = state;
  launcher.textContent = { ready: "다 됐어요", making: "만드는 중" }[state] ?? "휴대폰";
  launcher.title = state === "ready" ? ready.title : state ? making.text : "휴대폰 훔쳐보기";
  jobBox.replaceChildren(...[ready, making].filter(Boolean).map((job) =>
    h("div", { class: "pp-job" },
      h("span", {}, h("b", {}, job === ready ? job.title : job.text), h("small", {}, `'${job.roomName}' 방`)),
      h("button", { class: "pp-top-btn", onclick: () => (job === ready ? void openPhone(job.peek) : showWait()) }, job === ready ? "열기" : "보기"))));
  const go = stage.querySelector(".pp-start .pp-go");
  if (go) Object.assign(go, { disabled: Boolean(making), textContent: making ? making.text : go.dataset.label });
}
/** 화면 위에서 내려오는 알림. 어느 방에 있든 누르면 바로 그 휴대폰이 열린다. */
function notify(title) {
  marinara.clearTimeout(noticeTimer);
  notice.replaceChildren(h("button", { onclick: () => {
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

const thumbOf = ({ device: { wallpaper, model } }) => h("span", { class: "pp-old-thumb", vars: wallpaper.img ? { "background-image": photoUrl(wallpaper.img, true) } : { "background-color": pastel(wallpaper.tone[0], ["gaming", "qwerty"].includes(model)) } });
let allMines = false; // 만들어 둔 내 휴대폰을 모두 펼쳤는지
/** 뺏기기 화면 맨 아래. 만들어 둔 내 휴대폰과 캐릭터가 그것을 본 장면을 다시 열거나 지운다. 다른 방 것은 눌러서 펼친다. */
function mineBox(changed) {
  const box = h("div", { class: "pp-history" });
  const scenes = showsOf(), phones = Object.entries(saved).filter(([k, x]) => k.startsWith(MINE) && x?.data).map(([k, x]) => ({ ...x, chatId: k.slice(MINE.length) }));
  const drop = async (key, isIt) => {
    await forget(key);
    if (ready?.peek.mine && isIt(ready.peek)) ready = null;
    changed();
  };
  const line = (lead, title, sub, doors, cut) => h("div", { class: "pp-old" }, h("span", { class: "pp-old-open" }, lead, h("span", {}, h("b", {}, title), h("small", {}, sub))),
    h("span", { class: "pp-old-doors" }, doors.map(([label, go]) => h("button", { class: "pp-top-btn", onclick: (e) => void go(e.currentTarget) }, label)), h("button", { class: "pp-top-btn", "aria-label": `${title} 지우기`, onclick: cut }, "지우기")));
  const roomOf = (x) => `'${roomCalled(everyRoom.find((r) => r.id === x.chatId).name)}' 방`;
  /** 이 휴대폰을 마지막으로 보고 간 장면. 있으면 보고 간 뒤의 모습을 보여 준다. */
  const lastOf = (x) => x && scenes.find((s) => s.chatId === x.chatId && s.made === x.at && s.show.seen);
  const phoneRow = (x) => {
    const last = lastOf(x), wall = last && seenOf(last).findLast((s) => s.deed?.what === "wall" && s.deed.pic.img);
    return line(thumbOf(wall ? { device: { ...x.data.device, wallpaper: { ...x.data.device.wallpaper, img: wall.deed.pic.img } } } : (last ?? x).data), [x.name, deviceLabel(x.data.device.model)].filter(Boolean).join(" · "),
      [roomOf(x), last && `${josa(last.taker.name, "이", "가")} 보고 간 뒤`].filter(Boolean).join(" · "), [[`내 ${myThing(x)} 보기`, (button) => (last ? viewLeft(last, button) : viewMine(x.chatId, button))]],
      () => void drop(MINE + x.chatId, (p) => !p.show && p.chatId === x.chatId));
  };
  const sceneRow = (x, phone) => {
    const all = x.show.steps.length, seen = x.show.seen ?? 0;
    return line(face(x.taker, "pp-ava"), `${josa(x.taker.name, "이", "가")} 본 장면`, [!phone && roomOf(x), `${all}장면${seen === all ? "" : seen ? ` 중 ${seen}장면까지 봤어요` : " · 아직 다 안 봤어요"}`, agoText(new Date(x.at))].filter(Boolean).join(" · "),
      [[seen ? "다시 보기" : "보기", () => openPhone(x)], seen && x !== lastOf(phone) && [`그때 ${myThing(x)}`, (button) => viewLeft(x, button)]].filter(Boolean),
      () => { shows.delete(x.id); void drop(SHOW + x.id, (p) => p.show && p.id === x.id); });
  };
  const newest = (id) => (id === room.chatId ? Infinity : Math.max(...[...phones, ...scenes].filter((x) => x.chatId === id).map((x) => x.at)));
  const groups = [...new Set([...phones, ...scenes].map((x) => x.chatId))].filter((id) => everyRoom.some((r) => r.id === id)).sort((a, b) => newest(b) - newest(a)).map((id) => {
    const phone = phones.find((x) => x.chatId === id);
    return [...(phone ? [() => phoneRow(phone)] : []), ...scenes.filter((x) => x.chatId === id).map((x) => () => sceneRow(x, phone))];
  });
  const rows = groups.flat(), few = (groups[0] ?? []).slice(0, 3);
  const draw = () => box.replaceChildren(...[
    h("h3", {}, "만들어 둔 내 휴대폰"),
    ...(allMines ? rows : few).map((make) => make()),
    rows.length > few.length && h("button", { class: "pp-top-btn pp-more-mine", "aria-expanded": String(allMines), onclick: () => { allMines = !allMines; draw(); } }, allMines ? "접기" : `모두 보기 (${rows.length}개)`),
  ].filter(Boolean));
  draw();
  return rows.length > 0 && box;
}

function showStart(message = "") {
  stopClock();
  peek = null;
  ui = null;
  topTitle.textContent = taking ? "내 휴대폰 뺏기기" : "휴대폰 훔쳐보기";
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
          h("button", { class: "pp-old-open", onclick: () => void openPhone(p) },
            thumbOf(p.data),
            h("span", {}, h("b", {}, `${p.data.status.date || ""} ${p.data.status.time}`.trim()), h("small", {}, `${seenIn(p)}${deviceLabel(p.data.device.model)} · ${new Date(p.at).toLocaleString("ko-KR", { month: "long", day: "numeric", hour: "numeric", minute: "2-digit" })}에 봄`))),
          h("button", { class: "pp-top-btn", onclick: async () => { await forget(PEEK + p.id); if (ready?.peek.id === p.id) ready = null; drawHistory(); showJob(); } }, "지우기"))),
    );
  };
  const known = () => settled(personPeeks(room.chatId, key())[0]);
  const models = h("div", { class: "pp-models", role: "radiogroup", "aria-label": "기종" });
  const drawModels = () =>
    models.replaceChildren(
      ...[...(known() ? [["", "쓰던 폰 그대로"], ["new", "다시 고르게"]] : [["", "인물에 맞게"]]), ...DEVICES].map(([value, label]) =>
        h("button", { role: "radio", class: "pp-model", "aria-checked": String(pick.model === value), onclick: () => { pick.model = value; drawModels(); } },
          value && value !== "new" ? h("span", { class: `pp-mini pp-mini-${value}`, "aria-hidden": "true" }) : h("span", { class: "pp-mini pp-mini-auto", "aria-hidden": "true" }, "?"), h("span", {}, label))),
    );
  const other = h("input", { class: "pp-input", type: "text", maxlength: "40", placeholder: "이름 쓰기 (목록에 없는 NPC도 돼요)", oninput: (e) => { pick.other = e.target.value; if (taking) return void taleHint(); drawHistory(); drawModels(); drawLink(); } });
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
  const people = h("div", { class: "pp-crowd", role: "radiogroup", "aria-label": taking ? "가져갈 사람" : "누구의 휴대폰" });
  const set = (next) => {
    pick = { ...pick, model: "", ...next };
    showCrowd();
    void drawRest();
  };
  const storiesOf = (p) => p.rooms.filter((r) => r.mode === "roleplay");
  /** 캐릭터를 누르면 같이 나온 엑스트라가 펼쳐지고, 한 번 더 누르면 접힌다. */
  const choose = (p) => {
    if (p.id === "*") return set({ id: "*", key: "*", chatId: homeOf(p), under: "" });
    if (p.mob) {
      const open = crowd.find((x) => x.id === pick.under && x.rooms.some((r) => p.rooms.includes(r)));
      return set({ id: p.id, key: p.key, chatId: (p.rooms.find((r) => r.id === pick.chatId) ?? p.rooms[0]).id, under: open?.id ?? hostOf(p.rooms[0].id) });
    }
    const under = pick.id === p.id && pick.under ? "" : p.id;
    allMobs = false;
    if (under) scout(storiesOf(p).slice(0, MOB_ROOMS));
    if (pick.id !== p.id) return set({ id: p.id, key: p.key, chatId: homeOf(p), under });
    pick.under = under;
    showCrowd();
  };
  const tile = (p) => {
    const where = p.id !== "*" && !p.near && (p.rooms.length > 1 ? `방 ${p.rooms.length}개` : roomCalled(p.rooms[0].name));
    return h("button", { role: "radio", class: "pp-person", "aria-checked": String(pick.id === p.id), "data-open": pick.under === p.id ? "" : null, onclick: () => choose(p) },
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
      shown.map((p) => h("button", { role: "radio", class: "pp-mob", "aria-checked": String(pick.id === p.id), onclick: () => choose(p) }, p.name)),
      mobs.length > shown.length && h("button", { class: "pp-mob pp-mob-more", onclick: () => { allMobs = true; showCrowd(); } }, `${mobs.length - shown.length}명 더`));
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
      far.length > first.length ? h("button", { class: "pp-top-btn pp-spread", onclick: () => { spread = true; showCrowd(); } }, `모두 보기 (${far.length}명)`) : "");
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
    const where = rooms.length > 1 && h("select", { class: "pp-input", onchange: (e) => { if (taking) { settings.homes = { ...obj(settings.homes), [pick.id]: e.target.value }; saveSettings(); } set({ chatId: e.target.value }); } },
      rooms.map((r) => h("option", { value: r.id }, `${placeOf(r)} · ${r.id === atRoom?.chatId ? "지금 방" : agoText(new Date(r.at))}`)));
    if (where) where.value = room.chatId;
    const whose = [pick.key === "*" && other, where && h("label", { class: "pp-field" }, pick.key === "*" ? "어느 방에 나오는 사람인가요?" : taking ? `어느 방의 ${josa(chosen().name, "이", "가")} 가져갈까요?` : `어느 방의 ${josa(chosen().name, "을", "를")} 볼까요?`, where)].filter(Boolean);
    const error = text && h("p", { class: "pp-error", role: "alert" }, text);
    if (taking) {
      rest.replaceChildren(...whose, ...takeRest(error, () => void drawRest()));
      return showJob();
    }
    drawModels();
    drawHistory();
    drawLink();
    rest.replaceChildren(
      ...whose,
      link,
      h("h3", {}, "기종"), models,
      writerBox(),
      h("label", { class: "pp-check" }, h("input", { type: "checkbox", checked: settings.paint, onchange: (e) => { settings.paint = e.target.checked; saveSettings(); } }), h("span", {}, "관계에 맞는 배경화면을 그림으로 뽑기", h("small", {}, "방에 정해 둔 삽화 연결로 새 그림을 한 장 그려요. 어울리는 삽화가 이미 있으면 그걸 써요."))),
      h("label", { class: "pp-check" }, h("input", { type: "checkbox", checked: settings.paintShots, onchange: (e) => { settings.paintShots = e.target.checked; saveSettings(); } }), h("span", {}, "앨범 사진도 열어 볼 때 그림으로 뽑기", h("small", {}, "사진을 누르면 그 한 장만 삽화 연결로 그려요. 휴대폰마다 처음 한 번은 장면을 정하려고 글 AI도 불러요. 이미 있는 삽화와 콘보방에서 주고받은 사진은 그대로 나와요."))),
      error || "",
      afterOf([room.chatId, room.linkedTo, chooseStory(room, key(), chosen().name)?.id], key()) ? h("p", { class: "pp-after" }, `${chosen().name}에게 뒤끝이 남아 있어요. 새로 집어 들면 휴대폰에 흔적이 보여요.`) : "",
      h("button", { class: "pp-go", "data-label": "몰래 집어 들기", onclick: () => void makePhone() }, "몰래 집어 들기"),
      h("p", { class: "pp-note" }, "새로 볼 때마다 AI를 한 번 불러요. 앨범 사진이 모자라게 오면 한 번 더 불러서 채워요. 대화방 맨 위에서 이전 대화를 더 볼 때도 한 번 불러요. 전에 본 휴대폰은 다시 봐도 무료예요."),
      history,
    );
    showJob();
  };
  const modes = h("div", { class: "pp-modes", role: "radiogroup", "aria-label": "무엇을 할까요" }, [["훔쳐보기", false], ["내 휴대폰 뺏기기", true]].map(([label, on]) =>
    h("button", { role: "radio", "aria-checked": String(taking === on), onclick: () => { if (taking === on) return; taking = on; pick = { ...pick, chatId: homeOf(chosen()) }; showStart(); } }, label)));
  stage.replaceChildren(h("div", { class: "pp-start" }, modes, h("h2", {}, taking ? "누구한테 뺏길까요?" : "누구 휴대폰을 볼까요?"), jobBox, find, people, rest));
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
  topTitle.textContent = job.title;
  topActions.replaceChildren(topButton("처음으로", () => showStart()), topButton("그만두기", job.stop));
  const line = h("p", { class: "pp-note", role: "status" });
  const clock = h("p", { class: "pp-note" });
  job.box = h("div", { class: "pp-wait" },
    h("div", { class: `pp-mini pp-mini-big pp-mini-${job.model || "slab"}` }),
    h("div", { class: "pp-wait-text" }, line, clock),
    h("div", { class: "pp-wait-away" },
      h("button", { class: "pp-go", onclick: close }, "내려놓고 딴짓하기"),
      h("p", { class: "pp-note" }, "창을 닫아도 계속 만들고, 다 되면 알려 줘요. 마리나라 화면은 열어 두세요.")));
  stage.replaceChildren(job.box);
  const box = job.box;
  const tick = () => {
    if (!box.isConnected) return marinara.clearInterval(timer);
    const seconds = Math.round((Date.now() - job.began) / 1000);
    const text = job.lines[Math.min(Math.floor(seconds / 9), job.lines.length - 1)];
    if (line.textContent !== text) line.textContent = text;
    clock.textContent = [job.writer, `${seconds}초`].filter(Boolean).join(" · ");
  };
  const timer = marinara.setInterval(tick, 1000);
  tick();
}

/** 뒤에서 도는 일 하나를 시작하고 기다리는 화면을 띄운다. back은 그만두거나 실패했을 때 돌아갈 화면이다. */
function beginJob({ connectionId, here, back = showStart, ...props }) {
  const writer = links.find((c) => c.id === connectionId);
  const job = { lines: WAIT_LINES, ...props, roomName: roomCalled(here.name), writer: writer && linkName(writer), began: Date.now(), box: null, stopped: false };
  job.done = () => { if (making === job) making = null; };
  job.stop = () => {
    job.stopped = true;
    running?.stop();
    job.done();
    if (job.box.isConnected) back();
    showJob();
  };
  making = job;
  failed = "";
  hideNotice();
  showWait();
  showJob();
  return job;
}
/** 다 됐으면 바로 열고, 창을 닫아 두었으면 알려 준다. */
function deliver(job, p, title) {
  job.done();
  if (job.box.isConnected) return void openPhone(p);
  ready = { roomName: job.roomName, peek: p, title };
  notify(title);
}
function jobFailed(job, e, what, back = showStart) {
  if (job.stopped || e.quiet) return;
  marinara.log.warn(e);
  job.done();
  const text = `${what}. ${e.message}.`;
  if (job.box.isConnected) return back(text);
  failed = text;
  notify(what);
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
  const picked = pick.key;
  const job = beginJob({ connectionId, here, model: forced, title: `${name}의 휴대폰`, text: `${name}의 휴대폰을 만드는 중이에요` });
  try {
    // 콘보방에서 열었으면 설정, 기억, 삽화는 이어진 롤플방 것을 쓴다.
    const other = chooseStory(here, key, name);
    const tale = other && (await readRoom(other.id, here.convos).catch(() => null));
    const base = here.talk && tale ? { ...tale, me: here.personaId || here.as ? here.me : tale.me, recap: bothOf(tale, here) } : { ...here, recap: bothOf(tale, here) };
    const talks = chooseConvos(here, key, name);
    const [chosen, recaps] = await Promise.all([
      Promise.all(talks.map((c) => readConvo(base, c, who))),
      Promise.all(talks.filter((c) => c.id !== here.chatId && c.id !== tale?.chatId).map((c) => api(`/chats/${encodeURIComponent(c.id)}`).then((x) => recapOf(obj(cardOf({ data: x?.metadata })))).catch(() => []))),
    ]);
    base.recap = [...base.recap, ...recaps.flat()];
    const convos = chosen.filter((c) => c.lines.length).map((c, i) => ({ ...c, id: `c${i + 1}` }));
    const onlyTalk = here.talk && !tale && convos.some((c) => c.chatId === here.chatId);
    const earlier = tale && !here.talk ? await recentLog(tale, 3000).catch(() => "") : "";
    const shown = convos.flatMap((c) => c.lines.map((l) => l.img).filter(Boolean));
    const memory = (max) => memoryOf(base, name, max), scene = sceneOf(base, name);
    const [log, lore, pictures] = await Promise.all([onlyTalk ? "" : recentLog(base, 12_000), loreOf(base, name, card ? 1800 : 5000), picturesOf([base.chatId, here.chatId, ...(tale ? [tale.chatId] : []), ...convos.map((c) => c.chatId)], shown)]);
    const grudge = afterOf([base.chatId, here.chatId, here.linkedTo, tale?.chatId, ...convos.map((c) => c.chatId)], key);
    if (job.stopped) return;
    const raw = parseLoose(await ask(connectionId, buildPrompt({ room: base, person: who, log, memory, lore, scene, pictures, convos, earlier, model: forced, sly: before?.data.sly, after: grudge?.[1], language: settings.language }), { system: systemFor({ model: forced, convos }) }));
    const data = cleanPhone(raw, forced, pictures, convos, base.me.name);
    // 서술문이 길어서 잘렸으면 첫 그림을 그릴 때 끝까지 다시 읽는다.
    data.looks.from = [who.card, base.me.card].map((c) => bodyOf(c, base.chatId)).map((b) => (b.prose.length > LOOKS_MAX ? 0 : proseMark(b)));
    if (keep) data.device = { ...keep, wallpaper: data.device.wallpaper };
    const next = { id: uid(), chatId: here.chatId, key, name, at: Date.now(), seen: false, fit: true, card: cardMark, data };
    await keepNew(PEEK, next).catch((e) => marinara.log.warn("휴대폰 저장 실패", e));
    if (grudge) void store(() => ({ [grudge[0]]: null })).catch(() => {}); // 뒤끝은 새 휴대폰 하나에만 남는다.
    if (job.stopped) return;
    if (pick.key === picked) pick.model = "";
    deliver(job, next, `${josa(thingOf(next), "이", "가")} 다 됐어요`);
    const wall = data.device.wallpaper;
    if (settings.paint && !wall.img && wall.draw && data.device.model !== "letters") void paint([wall], next, here);
    if (albumLacks(data)) void fillAlbum(next, here, who);
  } catch (e) {
    jobFailed(job, e, `${name}의 휴대폰을 열지 못했어요`);
  } finally {
    job.done();
    showJob();
  }
}

// ---------- 휴대폰 ----------
const isLetters = () => peek.data.device.model === "letters";
const FOLDS = new Set(["flip", "folder", "letters"]);
/** 최신 아이폰에는 지문 자리가 없다. */
const byFace = () => peek.data.setup.lock === "face" || peek.data.device.model === "slab";
const maker = (data = peek.data) => MAKER[data.device.model] ?? "";
const OS = { slab: "new", galaxy: "one", flip: "one", grid: "one", gaming: "one", budget: "one", home: "old", qwerty: "keys", folder: "keys", letters: "paper" };
const labelOf = (app, data = peek.data) => {
  const { model } = data.device;
  if (app.startsWith("extra:")) return data.extra[Number(app.slice(6))]?.app ?? "";
  if (app === "music" && songApp(data)) return songApp(data).name;
  return { letters: LETTER_LABELS, folder: FOLDER_LABELS }[model]?.[app] ?? { iphone: IPHONE_LABELS, galaxy: GALAXY_LABELS }[maker(data)]?.[app] ?? LABELS[app];
};
function appsOf(data) {
  const has = { messages: data.messages, calls: data.calls, search: [...data.search, ...data.web.visits], videos: data.videos.history, sns: [...data.sns.accounts, ...data.sns.liked, ...data.sns.visited], voice: data.voice, notes: data.notes, photos: data.photos, calendar: data.calendar, music: data.music.tracks, pay: data.pay, alarms: data.alarms, places: data.places };
  return [...Object.keys(has).filter((k) => has[k].length || (k === "photos" && data.device.model !== "letters")), ...data.extra.map((_, i) => `extra:${i}`), "settings"];
}

/** 시작 화면으로 돌아왔을 때 이 사람이 골라져 있게 한다. */
function pickOwner(p, name) {
  const owner = crowd.find((x) => x.key === p.key && x.rooms.some((r) => r.id === p.chatId));
  if (pick.chatId !== p.chatId || pick.id !== owner?.id) pick = { id: owner?.id ?? "*", key: owner?.key ?? "*", other: owner ? "" : name, model: "", chatId: p.chatId, under: owner?.mob ? hostOf(p.chatId) : "" };
  taking = Boolean(p.mine);
}
function freshUi(p) {
  const [hh, mm] = p.data.status.time.split(":").map(Number);
  return { folded: FOLDS.has(p.data.device.model), unlocked: false, nav: [], minutes: hh * 60 + mm, arrived: p.seen, banner: null, opened: new Set(), typed: "", write: null, said: new Map(), retry: -1, sent: "", heard: new Map(), restPaint: false, roll: null };
}
function holdPhone(old) {
  stopClock();
  const p = [ready?.peek, painting?.mine, fills.get(old.id)?.mine, fills.get(tuneKey(old))?.mine, [...olds.values()].find((x) => x.mine.id === old.id)?.mine].find((x) => x?.id === old.id) ?? old;
  if (ready?.peek === p) {
    ready = null;
    hideNotice();
  }
  peek = p;
  pickOwner(p, p.name);
  person = [...room.people, ...room.npcs].find((x) => x.key === p.key) ?? { key: p.key, name: p.name, card: null, avatar: "" };
  ui = freshUi(p);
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
  if (d.model === "home") parts.push(h("div", { class: "pp-ear", "aria-hidden": "true" }), screen, h("button", { class: "pp-homekey", "aria-label": "홈 버튼", onclick: goHome }));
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
    h("div", { class: "pp-qnav" }, h("button", { onclick: goHome, "aria-label": "메뉴" }, "메뉴"), h("button", { class: "pp-track", onclick: pressOk, "aria-label": "고르기" }), h("button", { onclick: goBack, "aria-label": "뒤로" }, "뒤로"),
      h("span", { class: "pp-qarrows" }, h("button", { onclick: () => moveFocus(-1), "aria-label": "위로" }, "▲"), h("button", { onclick: () => moveFocus(1), "aria-label": "아래로" }, "▼"))),
    ...rows.map((r) => h("div", { class: "pp-qrow", "aria-hidden": "true" }, [...r].map((k) => h("i", {}, k)))));
}
function folderKeys() {
  const key = (label, onclick, cls = "", sub = "") => h("button", { class: `pp-key ${cls}`.trim(), onclick, "aria-label": label }, h("b", {}, label), sub && h("small", {}, sub));
  const subs = ["", "ㄱㅋ", "ㄴㄹ", "ㄷㅌ", "ㅂㅍ", "ㅅㅎ", "ㅈㅊ", "ㅁㅇ", "ㅡㅣ"];
  return h("div", { class: "pp-pad" },
    h("div", { class: "pp-padtop" },
      key("메뉴", goHome, "pp-soft"),
      h("div", { class: "pp-dpad" }, h("button", { class: "up", "aria-label": "위로", onclick: () => moveFocus(-1) }, "▲"), h("button", { class: "left", "aria-label": "왼쪽", onclick: () => moveFocus(-1) }, "◀"), h("button", { class: "ok", "aria-label": "확인", onclick: pressOk }, "확인"), h("button", { class: "right", "aria-label": "오른쪽", onclick: () => moveFocus(1) }, "▶"), h("button", { class: "down", "aria-label": "아래로", onclick: () => moveFocus(1) }, "▼")),
      key("뒤로", goBack, "pp-soft")),
    h("div", { class: "pp-nums" }, ...["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"].map((n, i) => key(n, () => pressNumber(n), "", subs[i] ?? ""))),
    h("button", { class: "pp-fold", onclick: () => { ui.folded = true; ui.nav = []; draw(); } }, "접기"));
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
  if (ui.zoom) return ui.zoom.shut();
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
  if (ui.zoom?.held) return ui.zoom.shut();
  ui.zoom = null;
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
  if (ui.zoom) return; // 크게 보는 동안 뒤에서 바뀐 것은 닫을 때 그린다.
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
  else if (ui.over) view = OVERS[ui.over.kind](ui.over);
  else if (!ui.unlocked) view = lockView();
  else if (!ui.nav.length) view = homeView();
  else view = VIEWS[top().view](top().arg);
  view.classList.add("pp-view");
  if (motion) view.classList.add(`pp-${motion}`);
  const inApp = ui.unlocked && !ui.folded && (ui.nav.length > 0 || Boolean(ui.over));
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
    const back = h("button", { "data-skip": "", "aria-label": "뒤로", class: "pp-n-back", onclick: goBack });
    const home = h("button", { "data-skip": "", "aria-label": "홈", class: "pp-n-home", onclick: goHome });
    const recent = h("i", { class: "pp-n-recent", "aria-hidden": "true" });
    return h("div", { class: "pp-nav3" }, maker() === "galaxy" ? [recent, home, back] : [back, home, recent]);
  }
  if (model === "folder") return h("div", { class: "pp-softbar", "aria-hidden": "true" }, h("span", {}, ui.unlocked ? "메뉴" : "메뉴"), h("span", {}, "확인"), h("span", {}, "뒤로"));
  if (model === "slab") return h("button", { "data-skip": "", class: "pp-homebar", "aria-label": "홈으로", onclick: goHome }, h("i", {}));
  return null;
}

const readable = (text, tr) => (settings.showTr && tr) || text;
const trText = (text) => (settings.showTr && text ? h("span", { class: "pp-tr" }, text) : null);
// 잠금 화면에서 내용을 숨겨 둔 사람이면 누가 보냈는지만 보인다.
const hushed = (n) => (peek.data.setup.preview ? n : { ...n, text: "새로운 알림", tr: "" });

// ---------- 앱 아이콘 ----------
const ICONS = {
  calls: { tone: ["#62dd7c", "#1fc04a"], mark: (c) => `<g transform="translate(14 14) scale(1.333)" fill="${c}">${GLYPHS.calls}</g>` },
  messages: { tone: ["#ffe256", "#fcca0c"], ink: "#3a2818", mark: (c) => `<path fill="${c}" d="M30 15c-10.3 0-18.5 6.5-18.5 14.5 0 5.1 3.3 9.6 8.4 12.2l-1.6 5.9c-.2.9.7 1.5 1.4 1l7-4.7c1.1.1 2.2.2 3.3.2 10.3 0 18.5-6.5 18.5-14.6S40.3 15 30 15z"/>` },
  search: { tone: ["#5fbcff", "#2479f5"], mark: (c) => `<circle cx="30" cy="30" r="16.500" fill="none" stroke="${c}" stroke-width="2.600"/><path fill="${c}" d="M38.5 21.5 33.2 33.2 21.5 38.5l5.3-11.7z"/>` },
  music: { tone: ["#ff6f86", "#f2304e"], mark: (c) => `<path fill="${c}" d="M25.5 41.5c0 3-2.7 5.3-5.9 5.3-2.7 0-4.7-1.6-4.7-4 0-2.7 2.6-4.8 5.8-4.8.7 0 1.3.1 1.8.2V21c0-1.2.8-2.2 2-2.4l15.4-3.5c1.4-.3 2.6.7 2.6 2.1v19.7c0 3-2.7 5.3-5.9 5.3-2.7 0-4.7-1.6-4.7-4 0-2.7 2.6-4.8 5.8-4.8.7 0 1.3.1 1.8.2v-9.3l-14 3.1z"/>` },
  pay: { tone: ["#4bb5a6", "#1f8f80"], mark: (c) => `<g transform="translate(14 14) scale(1.333)" fill="${c}">${GLYPHS.pay}</g>` },
  places: { tone: ["#7fd08a", "#3da45a"], mark: (c) => `<g transform="translate(14 14) scale(1.333)" fill="${c}">${GLYPHS.places}</g>` },
  sns: { tone: ["#ff9a5a", "#d8469c"], mark: (c) => `<rect x="15.5" y="15.5" width="29" height="29" rx="8.5" fill="none" stroke="${c}" stroke-width="3"/><circle cx="30" cy="30" r="7" fill="none" stroke="${c}" stroke-width="3"/><circle cx="38.3" cy="21.700" r="1.900" fill="${c}"/>` },
  voice: { tone: ["#9b8af5", "#6a55dc"], mark: (c) => `<path fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" d="M13.5 27.5v5M19 22.5v15M24.5 17v26M30 24v12M35.5 19.5v21M41 25v10M46.5 28v4"/>` },
  settings: { tone: ["#a9aeb8", "#757b86"], mark: (c) => `<g transform="translate(14 14) scale(1.333)" fill="${c}">${GLYPHS.settings}</g>` },
};
/** 갤럭시의 아이콘: 무늬 없는 한 가지 색에 흰 기호 */
const big = (name) => (c) => `<g transform="translate(14 14) scale(1.333)" fill="${c}">${GLYPHS[name]}</g>`;
const FLAT = {
  calls: ["#2fbe6c"], messages: ["#ffd83a", ICONS.messages.mark, "#3a2818"], sns: ["#e4548c", ICONS.sns.mark], music: ["#8b5cf0", ICONS.music.mark], pay: ["#3b7cf0"], places: ["#2fae86"], settings: ["#7a869a"], voice: ["#f0564f", big("mic")],
  search: ["#6f63ee", (c, bg) => `<circle cx="30" cy="30" r="11.5" fill="${c}"/><g transform="rotate(-28 30 30)" fill="none"><path stroke="${bg}" stroke-width="7" d="M17 31.5c6 4 20 4 26 0"/><ellipse cx="30" cy="30" rx="20" ry="6" stroke="${c}" stroke-width="2.800" stroke-dasharray="46 22 60"/></g>`],
  photos: ["#f0527e", (c, bg) => `${[0, 72, 144, 216, 288].map((r) => `<ellipse cx="30" cy="20.500" rx="6.800" ry="8.500" fill="${c}" transform="rotate(${r} 30 30)"/>`).join("")}<circle cx="30" cy="30" r="4.200" fill="${bg}"/>`],
  notes: ["#ff7d48", (c, bg) => `<rect x="17" y="14" width="26" height="32" rx="5" fill="${c}"/><path stroke="${bg}" stroke-width="2.600" stroke-linecap="round" d="M23 24h14M23 30.5h14M23 37h8"/>`],
  alarms: ["#46568f", (c) => `<circle cx="30" cy="30" r="15" fill="none" stroke="${c}" stroke-width="3"/><path fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M30 21.5V30l6 4"/>`],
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
  const brand = app === "music" && songApp();
  if (brand?.mark) return svg(brand.tone, brand.mark);
  if (look === "flat" && app !== "videos") {
    if (app === "calendar") return svg(["#21b3a0", "#21b3a0"], `<path fill="#ffffff" d="M16 13h28a5 5 0 0 1 5 5v26a5 5 0 0 1-5 5H16a5 5 0 0 1-5-5V18a5 5 0 0 1 5-5z"/><text x="30" y="40.500" text-anchor="middle" font-size="25" font-weight="600" fill="#21b3a0">${dayOf(peek.data.status.date)?.day ?? 1}</text>`);
    const [bg, mark = big(GLYPHS[app] ? app : GLYPHS[extra?.glyph] ? extra.glyph : "star"), on = "#ffffff"] = FLAT[app] ?? [extra?.color ?? "#7c8aa5"];
    return svg([bg, bg], mark(on, bg));
  }
  if (app === "calendar") {
    const day = dayOf(peek.data.status.date);
    return svg(paper, `<text x="30" y="18" text-anchor="middle" font-size="10.500" font-weight="700" fill="#f2554b">${day?.week ? `${day.week}요일` : "일정"}</text><text x="30" y="46.500" text-anchor="middle" font-size="29" font-weight="400" fill="${ink}">${day?.day ?? 1}</text>`);
  }
  if (app === "videos") return svg(paper, `<rect x="11" y="17.500" width="38" height="26" rx="7.500" fill="#f93232"/><path fill="#fff" d="M26 24.7v11.6l9.8-5.8z"/>`);
  if (app === "notes") return svg(paper, `<path fill="#ffce3d" d="M0 0h60v16H0z"/><path stroke="${night ? "#70747d" : "#c9ccd2"}" stroke-width="2.400" stroke-linecap="round" d="M12 27h36M12 36.5h36M12 46h21"/>`);
  if (app === "photos") {
    const petals = ["#ffb13d", "#ff7a59", "#f45c8c", "#b36be0", "#6b7ff0", "#45b4ee", "#4ccb92", "#b9d34a"];
    return svg(paper, petals.map((c, i) => `<rect x="24.500" y="10.500" width="11" height="18.500" rx="5.500" fill="${c}" opacity=".86" transform="rotate(${i * 45} 30 30)"/>`).join(""));
  }
  if (app === "alarms") {
    const turn = (deg, len) => `${(30 + Math.sin((deg * Math.PI) / 180) * len).toFixed(1)} ${(30 - Math.cos((deg * Math.PI) / 180) * len).toFixed(1)}`;
    return svg(look === "white" ? paper : ["#34363c", "#1b1c20"], `<circle cx="30" cy="30" r="20" fill="${look === "white" ? "#5b6ee0" : "#ffffff"}"/><path stroke="${look === "white" ? "#ffffff" : "#1b1c20"}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none" d="M${turn((ui.minutes % 720) / 2, 9.5)}L30 30L${turn((ui.minutes % 60) * 6, 14.5)}"/>`);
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
  wifi: "M3 9.2a13 13 0 0 1 18 0M6.2 12.8a8.4 8.4 0 0 1 11.6 0M9.5 16.3a3.8 3.8 0 0 1 5 0M12 19.3v.1",
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4",
  moon: "M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z",
  back: "M14.5 5 8 12l6.5 7", home: "M4 11l8-7 8 7v8.5a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z", save: "M12 4v11M7.5 10.5l4.5 4.5 4.5-4.5M4.5 19.5h15", plus: "M12 5v14M5 12h14", cross: "M6.5 6.5l11 11M17.5 6.5l-11 11", send: "M12 19V5.5M6 11l6-6 6 6", menu: "M4.5 7h15M4.5 12h15M4.5 17h15", more: "M5.5 12h.1M12 12h.1M18.5 12h.1",
  pen: "M11 5H6.5A2.5 2.5 0 0 0 4 7.5v10A2.5 2.5 0 0 0 6.5 20h10a2.5 2.5 0 0 0 2.5-2.5V13M10 14l.6-2.8L18.5 3.3a1.5 1.5 0 0 1 2.2 2.2l-7.9 7.9z", find: "M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM15.5 15.5 20.5 20.5", clock: "M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17zM12 7.5V12l3 2", right: "M9.5 5.5 16 12l-6.5 6.5",
  bell: "M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5h4", lockline: "M7 10.5V8a5 5 0 0 1 10 0v2.5M6.5 10.5h11a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19v-7a1.5 1.5 0 0 1 1.5-1.5z", share: "M12 14.5V3.5M8 7l4-4 4 4M7 10.5H5.5v10h13v-10H17", heartline: "M12 20S3.5 14.8 3.5 9A4.6 4.6 0 0 1 12 6.7 4.6 4.6 0 0 1 20.5 9C20.5 14.8 12 20 12 20z",
  torch: "M8 3.5h8v3.5l-2 3.5v10h-4v-10L8 7zM8 7h8M12 13v2", shutter: "M4 7.5h3.5L9 5h6l1.5 2.5H20a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8.5a1 1 0 0 1 1-1zM12 9.5a3.6 3.6 0 1 1 0 7.2 3.6 3.6 0 0 1 0-7.2z", out: "M7 17 17 7M9 7h8v8", in: "M17 7 7 17M15 17H7V9", cancelled: "M7 7l10 10M17 7 7 17", image: "M5 4.5h14A1.5 1.5 0 0 1 20.5 6v12a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18V6A1.5 1.5 0 0 1 5 4.5zM4 17l5-5.5 4 4 2.5-2.5L20 17M15.5 8.5v.1",
  battery: "M4 8h13.5a1.5 1.5 0 0 1 1.5 1.5v5a1.5 1.5 0 0 1-1.5 1.5H4a1.5 1.5 0 0 1-1.5-1.5v-5A1.5 1.5 0 0 1 4 8zM21.5 10.8v2.4M5.5 11v2M8.5 11v2", text: "M4 18.5 9 6l5 12.5M5.7 14.5h6.6M15.5 18.5l2.7-7 2.8 7M16.5 16h3.4", sound: "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11", mask: "M3.5 13.5h17M6.5 13.5l1.3-7.3a1.5 1.5 0 0 1 2.2-1l2 1 2-1a1.5 1.5 0 0 1 2.2 1l1.3 7.3M7.5 16a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4zM16.5 16a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4zM9.7 18.2h4.6", play: "M8.5 6v12l10-6z", pause: "M9 6v12M15 6v12", talk: "M12 4.5c-5 0-8.5 3-8.5 7 0 2.3 1.3 4.3 3.3 5.6L6 20.5l3.8-2.2c.7.1 1.4.2 2.2.2 5 0 8.5-3 8.5-7s-3.5-7-8.5-7z", moonline: "M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z",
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
  const mine = !group && peek?.mine && peek.data.messages.find((t) => !t.group && (t.name === name || t.real === name));
  if (mine) return face({ name: mine.real, avatar: mine.face }, "pp-ava");
  const friend = !group && !lead && !peek?.mine && knownAs(name);
  const known = !group && lead && you().avatar ? you() : friend?.avatar ? friend : null;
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
    return h("button", { class: "pp-cover", onclick: openIt }, h("span", { class: "pp-box-name" }, peek.name), h("span", { class: "pp-seal", "aria-hidden": "true" }, [...peek.name][0]), h("span", { class: "pp-cover-tip" }, "살짝 열기"));
  return h("button", { class: "pp-cover", onclick: openIt }, h("span", { class: "pp-cover-date" }, status.date), clockEl("pp-cover-clock"), notifications[0] && h("span", { class: "pp-cover-note" }, `${notifications[0].from} · ${device.model === "folder" ? "문자 왔어요" : hushed(notifications[0]).text}`), h("span", { class: "pp-cover-tip" }, "눌러서 펼치기"));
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
      h("button", { class: "pp-lock-face", "aria-label": "잠금 화면 열기", onclick: () => { if (setup.lock === "none") return unlock(); ui.pad = true; draw("in"); } },
        kind === "iphone" && locked && h("span", { class: "pp-lock-shut", "aria-hidden": "true" }, glyph("lock")), h("span", { class: "pp-lock-date" }, status.date),
        device.model === "galaxy" ? h("span", { class: "pp-lock-clock pp-stack" }, clockEl("", "h"), clockEl("", "m")) : clockEl("pp-lock-clock"),
        h("span", { class: "pp-lock-notes" }, notifications.map((n) => noteCard(hushed(n)))), h("span", { class: "pp-lock-foot" }, foot)));
  const borrow = h("button", { class: "pp-finger", onclick: unlock }, glyph(byFace() ? "visitor" : "finger"), byFace() ? `잠든 ${peek.name}의 얼굴에 비추기` : `잠든 ${peek.name}의 손가락 빌리기`);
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
    h("div", { class: "pp-pins" }, ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "←"].map((n) => (n ? h("button", { class: n === "←" ? "pp-del" : null, onclick: () => { if (n === "←") { ui.typed = ui.typed.slice(0, -1); draw(); } else press(n); }, "aria-label": n === "←" ? "지우기" : n }, n === "←" ? "지우기" : n) : h("i", {})))),
    borrow);
}
function patternPad(pin, unlock) {
  const answer = patternPath([...pin].map(Number)).join("");
  let path = [];
  let dragged = false;
  const dots = Array.from({ length: 9 }, (_, i) => h("button", { "data-n": i + 1, "aria-label": `${i + 1}번 점`, onclick: (e) => { if (e.detail === 0) { add(i + 1); check(); } } }, h("i", {})));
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
  return h("button", { class: "pp-app", "data-app": app, onclick: () => go(extra ? "extra" : app, extra ? Number(app.slice(6)) : undefined) },
    h("span", { class: "pp-icon-wrap" }, iconBox(app), unread > 0 && h("em", {}, unread > 99 ? "99+" : unread)), h("span", { class: "pp-app-name" }, labelOf(app)));
}

function homeView() {
  const { data } = peek;
  const { model } = data.device;
  const apps = appsOf(data);
  if (model === "folder" && !ui.menu)
    return h("div", { class: "pp-fhome" }, clockEl("pp-fclock"), h("span", {}, data.status.date), data.notifications[0] && h("button", { class: "pp-fnote", onclick: () => { ui.unlocked = true; ui.menu = true; go("messages"); } }, `새 문자 ${data.messages.reduce((n, t) => n + t.unread, 0) || data.notifications.length}건`));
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
  const folder = sorted.length > 0 && h("button", { class: "pp-app", onclick: () => { ui.folder = true; draw("in"); } }, h("span", { class: "pp-icon-wrap" }, h("span", { class: "pp-icon pp-folder" }, sorted.slice(0, 9).map(iconBox))), h("span", { class: "pp-app-name" }, folderName || "폴더"));
  const event = data.calendar[0];
  const day = dayOf(data.status.date);
  const shot = shelves().open.map((i) => data.photos[i]).find((p) => p.img);
  const kind = maker();
  const widget =
    model === "slab"
      ? h("div", { class: "pp-widgets" },
          h("button", { class: "pp-widget", onclick: () => go(data.calendar.length ? "calendar" : "settings") }, h("small", {}, day?.week ? `${day.week}요일` : data.status.date), day && h("strong", {}, day.day), h("span", {}, event ? [h("b", {}, event.title), event.date] : "오늘은 일정이 없어요")),
          shot
            ? photoOn(h("button", { class: "pp-widget pp-w-photo", "aria-label": `사진: ${shot.caption}`, onclick: () => go("photos") }), shot, true)
            : h("button", { class: "pp-widget", onclick: () => go("notes") }, h("small", {}, "메모"), h("em", {}, data.notes.find((n) => !n.locked)?.title ?? `배터리 ${data.status.battery}%`), h("span", {}, data.notes.find((n) => !n.locked)?.body.split("\n")[0] ?? "")))
      : kind === "galaxy"
        ? h("button", { class: "pp-gcard", onclick: () => go(event ? "calendar" : "settings") }, h("span", {}, clockEl(""), h("small", {}, data.status.date)), h("span", {}, event ? [h("small", {}, event.date), h("b", {}, event.title)] : h("small", {}, "오늘은 일정이 없어요")))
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
    h("div", { class: "pp-bar" }, h("button", { class: "pp-back", "aria-label": "뒤로", onclick: goBack }, glyph("back")), h("span", { class: "pp-bar-title" }, title), right ?? h("i", {})),
    h("div", { class: "pp-scroll", "data-end": end ? "" : null }, big && h("h3", { class: "pp-big" }, title, sub && h("small", {}, sub)), kids), foot);
const row = ({ lead, title, sub, tr, end, badge, onclick, at, cls = "" }) =>
  h(onclick ? "button" : "div", { type: onclick ? "button" : null, class: `pp-row ${cls}`.trim(), "data-k": at, onclick }, lead, h("span", { class: "pp-row-main" }, h("span", { class: "pp-row-title" }, title), tr, sub && h("span", { class: "pp-row-sub" }, sub)), (end || badge) && h("span", { class: "pp-row-end" }, end, badge));
const inset = (rows, cls = "") => h("div", { class: `pp-list ${cls}`.trim() }, rows);
/** 아직 안 그린 셀카 한 장은 프로필 사진으로 대신한다. 여러 장이 똑같아 보이지 않게 첫 장에만 쓴다. */
const realPhoto = (p) => {
  if (p.img || !p.scene) return p.img;
  const first = peek.data.photos.find((x) => !x.trash && x.scene === p.scene && (p.scene === "me" || x.kind === "got"));
  return first !== p && peek.data.photos.includes(p) ? "" : p.scene === "me" ? person.avatar : you().avatar;
};
/** el의 배경에 사진을 깐다. 아직 그림이 없으면 파스텔 단색이다. */
function photoOn(el, p, small = false) {
  const real = realPhoto(p);
  el.style.setProperty(real ? "background-image" : "background-color", real ? photoUrl(real, small) : pastel(p.tone[0]));
  if (!real) el.style.setProperty("--c-ink", mix(p.tone[0], "#20242c", 0.6));
  return el;
}
/** 누르면 크게 보이는 그림에 붙인다. 누르는 것은 zoom이 받는다. */
const zoomOf = (img, name) => img && { "data-big": img, role: "button", tabindex: 0, "aria-label": `${name || "사진"} 크게 보기` };
/** 옆으로 밀면 turn(1)이나 turn(-1)을 부른다. 두 손가락으로 벌리거나 벌려 둔 동안에는 안 부른다. */
const swiping = (turn) => {
  let from = 0;
  return { ontouchstart: (e) => { from = e.touches[1] || visualViewport.scale > 1 ? NaN : e.touches[0].clientX; }, ontouchend: (e) => { const dx = e.changedTouches[0].clientX - from; if (Math.abs(dx) > 45) turn(dx < 0 ? 1 : -1); } };
};
const keptIn = new Map(); // 그림이 들어 있는 방들. 마리나라를 새로 고칠 때까지만 기억한다.
/** 휴대폰의 사진 앱처럼 그림을 화면 가득 연다. 아래에 뒤로, 홈, 저장 버튼이 있다. leave는 뒤로 갈 때 할 일이다. */
function zoom(img, leave) {
  const [, from, file] = /^\/api\/gallery\/file\/([^/?]+)\/([^/?]+)/.exec(img) ?? [];
  const held = body.classList.contains("pp-taken"); // 캐릭터가 들고 있는 동안에는 보고 닫기만 한다.
  const foot = h("div", { class: "pp-lens-foot" });
  const key = (icon, label, onclick) => h("button", { onclick }, line(icon), label);
  const keys = (text) => foot.replaceChildren(h("div", { class: "pp-lens-keys" }, text && h("p", { role: "status" }, text),
    key("back", "뒤로", goBack), !held && key("home", isLetters() ? "편지함" : "홈", goHome), from && key("save", "갤러리에 저장", () => ask())));
  const ask = (error) => {
    const has = keptIn.get(img) ?? keptIn.set(img, new Set([decodeURIComponent(from)])).get(img);
    const near = (r) => r.id === room?.chatId || r.ids.some((id) => room?.characterIds.includes(id));
    const group = (label, rooms) => rooms.length > 0 && h("optgroup", { label }, rooms.map((r) => h("option", { value: r.id, disabled: has.has(r.id) }, `${placeOf(r)}${has.has(r.id) ? " · 들어 있음" : ""}`)));
    const pick = h("select", { class: "pp-input", onchange: () => { save.disabled = !pick.value; } }, h("option", { value: "" }, "방을 골라 주세요"), group("이 인물이 나오는 방", everyRoom.filter(near)), group("다른 방", everyRoom.filter((r) => !near(r))));
    const save = h("button", { class: "pp-go", disabled: true, onclick: async () => {
      const to = everyRoom.find((r) => r.id === pick.value);
      save.disabled = pick.disabled = true;
      save.textContent = "저장하는 중…";
      try {
        const [blob, all] = await Promise.all([marinara.fetch(img).then((r) => { if (!r.ok) throw new Error(`서버 오류 ${r.status}`); return r.blob(); }), api(`/gallery/${from}`).catch(() => [])]);
        await toGallery(to.id, blob, file, all.find((x) => x.url === img));
        has.add(to.id);
        keys(`'${roomCalled(to.name)}' 방 갤러리에 저장했어요. 방금 열어 본 갤러리라면 마리나라를 새로 고쳐야 보여요.`);
      } catch (e) {
        ask(`저장하지 못했어요. ${e.message}`);
      }
    } }, "저장");
    foot.replaceChildren(h("div", { class: "pp-lens-ask" }, h("label", { class: "pp-field" }, "어느 방 갤러리에 저장할까요?", pick), error && h("p", { class: "pp-error", role: "alert" }, error),
      h("div", { class: "pp-take-done" }, save, h("button", { class: "pp-top-btn", onclick: () => keys() }, "취소"))));
  };
  keys();
  // 그림을 누르면 누른 자리를 두 배로 키운다. 두 번 톡톡 눌러도 한 번 누른 것과 같다.
  let last = 0;
  const pic = h("img", { src: img, alt: "", onclick: (e) => {
    if (e.timeStamp - last < 350) return;
    last = e.timeStamp;
    const r = pic.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    pic.classList.toggle("pp-near");
    pane.scrollTo(pic.offsetWidth * x - pane.clientWidth / 2, pic.offsetHeight * y - pane.clientHeight / 2);
  } });
  // 앨범에서 열었으면 옆으로 밀어 다음 사진으로 넘어간다.
  const { photos } = peek.data, roll = !held && top()?.view === "photo" ? list(ui.roll, 1000).filter((k) => realPhoto(photos[k])) : [];
  const pane = h("div", { class: "pp-lens-pic", ...swiping((step) => {
    const k = roll[roll.indexOf(top()?.arg) + step];
    if (k === undefined || pic.classList.contains("pp-near")) return;
    top().arg = k;
    zoom(realPhoto(photos[k]));
  }) }, pic);
  const at = scroller(), y = at?.scrollTop, el = h("div", { class: `pp-over pp-lens${ui.zoom ? "" : " pp-in"}` }, pane, foot);
  ui.zoom?.el.remove();
  ui.zoom = { el, held, shut: () => {
    ui.zoom = null;
    el.remove();
    body.inert = held;
    if (at) at.scrollTop = y;
    leave ? leave() : draw();
  } };
  body.inert = false;
  screen.append(el);
}
root.addEventListener("click", (e) => { const el = e.target.closest("[data-big]"); if (el && ui) zoom(el.dataset.big); });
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
  if (p.note) return isLetters() ? p.note.replace(/사진$/, "그림") : p.note;
  const n = you().name;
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
    return photoOn(h("button", { class: "pp-shot", "aria-label": name, onclick: () => { ui.roll = roll; go("photo", i); } }, !realPhoto(p) && h("span", {}, name)), p, true);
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
// ---------- 음악 ----------
/** 지금 듣는 노래. 다른 노래를 누르면 그 노래로 바뀐다(소리는 안 난다). */
const nowSong = () => ui.song || peek.data.music.tracks[0];
const songArt = (t, cls) => h("span", { class: cls, vars: { "--c": pastel(toneOf(t.title)), "--c-ink": mix(toneOf(t.title), "#20242c", 0.35) } }, glyph("music"));
function coverOf(x) {
  const { lists } = peek.data.music, tone = NAME_TONES[(hash(lists[0].name) + lists.indexOf(x)) % NAME_TONES.length]; // 이웃한 표지끼리 색이 안 겹친다.
  return h("span", { class: "pp-set-cover", "aria-hidden": "true", vars: { "--c": pastel(tone), "--c-ink": mix(tone, "#20242c", 0.35) } }, glyph("music"));
}
const thinkOf = (t) => t.think && h("q", { class: "pp-think" }, t.think);
function songRow(t, at) {
  const on = nowSong().title === t.title && nowSong().artist === t.artist;
  return h("button", { class: `pp-row pp-song${on ? " on" : ""}`, "data-k": at, "aria-pressed": String(on), onclick: () => { ui.song = t; draw(); } },
    songArt(t, "pp-track-art"), h("span", { class: "pp-row-main" }, h("span", { class: "pp-row-title" }, t.title), h("span", { class: "pp-row-sub" }, [t.artist, t.n > 1 && `${t.n}번 ${isLetters() ? "연주함" : "들음"}`].filter(Boolean).join(" · ")), thinkOf(t)),
    on && h("i", { class: "pp-beat", "aria-label": "듣는 중" }, h("i", {}), h("i", {}), h("i", {})));
}
/** 음악 앱마다 다른 색을 입힌 화면 */
function songPage(title, kids, { big = false } = {}) {
  const brand = songApp();
  const el = page(title, kids, { cls: `pp-music${brand?.night ? " pp-night" : ""}`, big, right: isLetters() ? null : tools("find", "more") });
  if (brand) el.style.setProperty("--accent", brand.accent);
  return el;
}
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
    return page(labelOf("messages"), h("div", { class: "pp-chats" }, peek.data.posted && row({ lead: face(room.me, "pp-ava"), title: "내 프로필", sub: "프로필 사진이 바뀌었어요", onclick: () => go("mypage") }), sorted.map(([t, i]) =>
      row({ at: i, lead: avatar(t.name, t.lead, t.group), title: h("span", {}, t.name, t.pinned && h("i", { class: "pp-pin-mark", title: "맨 위에 고정함" }, "고정")), sub: t.blocked ? "차단한 상대" : t.draft ? h("span", {}, h("b", { class: "pp-draft" }, "쓰다 만 글 "), readable(t.draft, t.draftTr)) : t.lines.at(-1)?.deleted ? "삭제된 메시지입니다" : t.lines.at(-1)?.img ? "사진을 보냈습니다" : readable(t.lines.at(-1)?.text, t.lines.at(-1)?.tr), end: h("small", {}, t.time), badge: t.unread > 0 && h("em", {}, t.unread > 300 ? "300+" : t.unread), onclick: () => go("thread", i) }))), { cls: "pp-talk", big: true, right: tools("find", "pen") });
  },
  mypage: () => OVERS.post(peek.data.posted),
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
      const shot = l.pic && !l.pic.img && photoOn(h("span", { class: "pp-bubble-img pp-bubble-wait" }, l.pic.error ? l.pic.caption : "사진이 나오는 중…"), l.pic);
      const bubble = shot ? shot : hiddenLine ? h("button", { class: "pp-bubble pp-gone", onclick: () => { ui.opened.add(id); draw(); } }, "삭제된 메시지입니다", h("small", {}, "눌러서 되살리기")) : l.img || l.pic ? h("img", { class: `pp-bubble-img${l.pic ? ` pp-${l.pic.shot.shape}` : ""}`, src: thumb(l.pic?.img || l.img), ...zoomOf(l.pic?.img || l.img, l.pic?.caption || "보낸 사진"), loading: "lazy", decoding: "async" }) : h("span", { class: `pp-bubble${l.deleted ? " pp-revived" : ""}` }, l.text, trText(l.tr));
      return [talk && fresh && h("p", { class: "pp-daypill" }, l.day), h("div", { class: `pp-line${l.me ? " me" : ""}${first ? " first" : ""}`, "data-k": k }, !l.me && talk && (first ? avatar(name, t.lead || name === you().name) : h("i", { class: "pp-ava-gap" })), h("span", { class: "pp-said" }, first && !l.me && talk && h("span", { class: "pp-who" }, name), bubble), last && (l.time || l.read != null) && h("small", { class: "pp-time" }, l.read != null && h("b", {}, l.read ? "읽음" : "1"), l.time))];
    });
    if (replies.has(t)) lines.push(h("div", { class: "pp-line first" }, avatar(t.name, false, t.group), h("span", { class: "pp-bubble pp-dots", role: "status", "aria-label": "답을 쓰는 중" }, h("i", {}), h("i", {}), h("i", {}))));
    if (ui.said.get(i)) lines.push(h("p", { class: "pp-c-note" }, ui.said.get(i), ui.retry === i && h("button", { onclick: () => void answer(i) }, "다시 물어보기")));
    if (t.blocked) lines.push(h("p", { class: "pp-c-note" }, "차단한 상대예요. 메시지를 받을 수 없어요."));
    const when = /오전|오후|방금|:/.test(t.time) ? peek.data.status.date : t.time;
    const view = page(t.name, [olderButton(i), talk && when && !t.lines[0]?.day && h("p", { class: "pp-daypill" }, when), ...lines], { cls: "pp-thread", end: true, right: tools("find", "menu"), foot: composer(i) });
    // 콘보방에 남은 말은 공짜라서, 맨 위까지 올리면 저절로 이어진다.
    const scroll = view.querySelector(".pp-scroll");
    let y = 0;
    scroll.addEventListener("scroll", () => {
      const up = scroll.scrollTop < y;
      y = scroll.scrollTop;
      if (up && y < 10 && !peek?.mine && t.real && !t.begun && !olds.get(t) && t.lines.length < OLDER_MAX) void pullOlder(peek, i, room, person);
    }, { passive: true });
    return view;
  },
  calls: () => page(labelOf("calls"), inset(peek.data.calls.map((c, i) =>
    row({ at: i, cls: c.kind === "missed" ? "pp-missed" : "", lead: avatar(c.name, peek.data.messages.some((t) => t.lead && t.name === c.name)), title: c.name, sub: h("span", { class: "pp-kind" }, !isLetters() && line(c.kind === "missed" ? "in" : c.kind), [isLetters() ? { out: "찾아감", in: "찾아옴", missed: "만나지 않음", cancelled: "돌아섬" }[c.kind] : { out: "건 전화", in: "받은 전화", missed: "부재중", cancelled: "걸다가 끊음" }[c.kind], c.length].filter(Boolean).join(" · ")), end: h("small", {}, c.time) }))), { big: true, right: tools("find", "more") }),
  search() {
    const { search, web } = peek.data;
    const end = (x) => h("small", {}, x.time);
    const site = (x) => h("span", { class: "pp-fav", vars: { "--c": pastel(toneOf(x.site || x.title)), "--c-ink": mix(toneOf(x.site || x.title), "#20242c", 0.45) } }, [...(x.site || x.title)][0]);
    const lists = {
      search: () => inset(search.map((x, i) => row({ at: i, lead: line("clock", "pp-lead-ic"), title: x.q, tr: trText(x.tr), end: end(x) }))),
      visits: () => inset(web.visits.map((x, i) => row({ at: i, lead: site(x), title: x.title, tr: trText(x.tr), sub: [x.site, x.n > 1 && `${x.n}번 열어 봄`].filter(Boolean).join(" · "), end: end(x) }))),
      tabs: () => h("div", { class: "pp-tabs" }, web.tabs.map((x) => h("div", { class: `pp-tab${x.secret ? " pp-secret" : ""}` }, h("small", {}, x.secret ? line("mask") : site(x), x.secret ? "시크릿 탭" : x.site), h("b", {}, x.title, trText(x.tr)), x.secret && x.site && h("span", {}, x.site)))),
      marks: () => inset(web.marks.map((x) => row({ lead: site(x), title: x.title, tr: trText(x.tr), sub: x.site }))),
    };
    const names = { search: "검색 기록", visits: "방문 기록", tabs: "열린 탭", marks: "즐겨찾기" };
    const open = Object.keys(names).filter((k) => (k === "search" ? search : web[k]).length);
    if (!open.includes(ui.web)) ui.web = open[0];
    return page(labelOf("search"), [
      !isLetters() && h("div", { class: "pp-omni", "aria-hidden": "true" }, line("find"), h("span", {}, "검색 또는 주소 입력")),
      open.length > 1 && h("div", { class: "pp-seg", role: "tablist" }, open.map((k) => h("button", { role: "tab", "aria-selected": String(k === ui.web), onclick: () => { ui.web = k; draw(); } }, names[k]))),
      lists[ui.web](),
    ], { big: true });
  },
  sns() {
    const { accounts, liked, visited } = peek.data.sns;
    const me = snsAccount();
    const mark = (a) => (a.secret ? h("span", { class: "pp-ava", vars: { "--c": pastel(toneOf(a.handle)), "--c-ink": mix(toneOf(a.handle), "#20242c", 0.45) } }, [...a.handle.replace(/^[^\p{L}\p{N}]+/u, "")][0] ?? "?") : face(person, "pp-ava"));
    const num = (label, n) => h("span", {}, h("b", {}, count(n)), label);
    const first = accounts.slice(0, accounts.indexOf(me)).reduce((n, a) => n + 1 + a.posts.length, 0); // 이 계정의 첫 줄이 모두 세어 몇 번째인지
    const post = (p, i) => {
      const shot = peek.data.photos[p.photo];
      return h("article", { class: "pp-post", "data-k": first + 1 + i },
        shot && photoOn(h("div", { class: `pp-post-photo${realPhoto(shot) ? "" : " plain"}`, ...zoomOf(realPhoto(shot), shot.caption) }, !realPhoto(shot) && h("span", {}, shot.caption)), shot),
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
      accounts.length > 1 && h("div", { class: "pp-accounts" }, accounts.map((a, i) => h("button", { "aria-pressed": String(a === me), onclick: () => { ui.account = i; ui.feed = "posts"; draw(); } }, mark(a), h("span", {}, a.handle), a.secret && line("lockline")))),
      me && h("div", { class: "pp-profile", "data-k": first }, mark(me), h("div", { class: "pp-counts" }, num("게시물", me.posts.length), num("팔로워", me.followers), num("팔로잉", me.following)),
        h("p", {}, h("b", {}, me.name || me.handle), me.secret && h("small", {}, "비공개 계정"), me.bio && h("span", {}, me.bio, trText(me.tr)))),
      open.length > 1 && h("div", { class: "pp-seg", role: "tablist" }, open.map((k) => h("button", { role: "tab", "aria-selected": String(k === ui.feed), onclick: () => { ui.feed = k; draw(); } }, names[k]))),
      lists[ui.feed](),
    ], { cls: "pp-sns", right: tools("heartline", "menu") });
  },
  voice: () => page(labelOf("voice"), inset(peek.data.voice.map((v, i) =>
    row({ at: i, lead: round(line("play"), "#8f7bf0"), title: h("span", {}, v.title, trText(v.titleTr)), sub: [v.time, v.to && `${v.to}에게 · 보내지 않음`].filter(Boolean).join(" · "), end: h("small", {}, v.length), onclick: () => go("clip", i) }))), { big: true, sub: `${peek.data.voice.length}개`, right: tools("find", "more") }),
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
    const button = h("button", { class: "pp-play", onclick: () => (timer ? stop() : play()) });
    const all = h("button", { class: "pp-all", onclick: () => { stop(); heard = said.length; show(); } }, "글로 바로 보기");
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
    const clip = (v) => h("div", { class: "pp-clip", "data-k": history.includes(v) ? history.indexOf(v) : null },
      h("span", { class: "pp-thumb", vars: { "--c": pastel(toneOf(v.title)), "--c-ink": mix(toneOf(v.title), "#20242c", 0.35) } }, line("play"), v.length && h("small", {}, v.length), v.time && v.seen > 0 && h("i", { vars: { "--seen": `${v.seen}%` } })),
      h("span", { class: "pp-clip-text" }, h("b", {}, v.title), trText(v.tr), h("small", {}, v.channel), v.time && h("small", {}, [v.time, v.n > 1 && `${v.n}번 봄`].filter(Boolean).join(" · "))));
    return page(labelOf("videos"), [
      subs.length > 0 && h("div", { class: "pp-subs" }, subs.map((c) => h("span", {}, round([...c][0], toneOf(c)), h("small", {}, c)))),
      h("h5", {}, "시청 기록"), history.map(clip), later.length > 0 && h("h5", {}, "나중에 볼 동영상"), later.map(clip),
    ], { big: true, cls: "pp-tube", right: tools("find", "more") });
  },
  notes: () => page(labelOf("notes"), h("div", { class: "pp-notes" }, peek.data.notes.map((n, i) =>
    h("button", { class: "pp-note-card", onclick: () => go("note", i) }, h("b", {}, n.title, trText(n.titleTr)), h("span", {}, n.locked ? [glyph("lock"), " 잠긴 메모"] : readable(n.body, n.tr).replace(/^\s*(?:[-•]\s*)?\[[ xX]\]\s*/gm, "· ")), n.time && h("small", {}, n.time)))), { big: true, sub: `${peek.data.notes.length}개`, right: tools("find", "pen") }),
  note(i) {
    const n = peek.data.notes[i];
    if (n.locked && !ui.opened.has(`n${i}`))
      return page(labelOf("notes"), h("div", { class: "pp-locked" }, glyph("lock"), h("b", {}, isLetters() ? "끈으로 묶여 있어요" : "이 메모는 잠겨 있어요"), h("button", { onclick: () => { ui.opened.add(`n${i}`); draw(); } }, isLetters() ? "끈 풀기" : onceMore())));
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
      return h("button", { class: "pp-shelf", onclick: () => go("album", a.key) }, cover ? photoOn(pane, cover, true) : pane, h("b", {}, a.name), h("small", {}, shut ? "잠김" : a.items.length ? `${a.items.length}장` : "비어 있음"));
    };
    return page(labelOf("photos"), [
      folders.length > 0 && h("div", { class: "pp-seg", role: "tablist" }, Object.keys(names).map((k) => h("button", { role: "tab", "aria-selected": String(k === tab), onclick: () => { ui.shelf = k; draw(); } }, names[k]))),
      tab === "folders" ? h("div", { class: "pp-shelves" }, folders.map(card)) : [open.length ? photoGrid(open) : h("p", { class: "pp-empty" }, isLetters() ? "그림이 없어요" : "사진이 없어요"), drawAll(open), fillButton()],
    ], { cls: "pp-album", big: true, sub: `${open.length}장`, right: tools("find", "more") });
  },
  album(key) {
    const a = shelves().folders.find((x) => x.key === key);
    if (!a) return page(labelOf("photos"), h("p", { class: "pp-empty" }, "앨범이 없어요"));
    if (a.locked && !ui.opened.has(`a${a.name}`))
      return page(a.name, h("div", { class: "pp-locked" }, glyph("lock"), h("b", {}, isLetters() ? "끈으로 묶여 있어요" : "이 앨범은 잠겨 있어요"), h("button", { onclick: () => { ui.opened.add(`a${a.name}`); draw(); } }, isLetters() ? "끈 풀기" : onceMore())));
    return page(a.name, a.items.length ? [photoGrid(a.items), drawAll(a.items)] : h("p", { class: "pp-empty" }, isLetters() ? "그림이 없어요" : "사진이 없어요"), { cls: "pp-album", right: tools("more") });
  },
  photo(i) {
    const p = peek.data.photos[i];
    const roll = ui.roll?.includes(i) ? ui.roll : [i];
    const at = roll.indexOf(i);
    const turn = (k) => { if (k === undefined || k === i) return; top().arg = k; draw(); };
    const strip = roll.length > 1 && h("div", { class: "pp-strip" }, roll.map((k) => photoOn(h("button", { "aria-label": peek.data.photos[k].caption || "사진", "aria-current": k === i ? "true" : null, onclick: () => turn(k) }), peek.data.photos[k], true)));
    if (strip) requestAnimationFrame(() => { const on = strip.children[at]; strip.scrollLeft = on.offsetLeft - strip.offsetLeft - (strip.clientWidth - on.clientWidth) / 2; });
    const gone = p.trash && (isLetters() ? "찢었다가 다시 붙인 자국이 있어요" : "삭제한 사진 · 아직 남아 있어요");
    paintOnLook(p);
    return page(p.time || labelOf("photos"), [
      photoOn(h("div", { class: "pp-full", ...swiping((step) => turn(roll[at + step])), ...zoomOf(realPhoto(p), p.caption) }, !realPhoto(p) && line("image")), p),
      h("div", { class: "pp-caption" }, p.caption, trText(p.tr), h("small", {}, [kindText(p), gone].filter(Boolean).join(" · ")), paintButton([p], p.img ? "다시 뽑기 (장면도 새로 정해요)" : "그림으로 뽑기")),
      strip,
    ], { cls: "pp-photo", right: tools("share", "heartline") });
  },
  calendar() {
    const { calendar, status } = peek.data;
    const today = dayOf(status.date);
    const marks = new Set(calendar.map((c) => dayOf(c.date)).filter((d) => d && d.month === today?.month).map((d) => d.day));
    const blank = today?.week ? (((WEEK.indexOf(today.week) - (today.day - 1)) % 7) + 7) % 7 : 0;
    const month = !isLetters() && today?.week && h("div", { class: "pp-month" }, [...WEEK].map((w) => h("i", {}, w)), Array.from({ length: blank }, () => h("span", {})), Array.from({ length: [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][today.month - 1] }, (_, k) => h("span", { class: [k + 1 === today.day && "now", marks.has(k + 1) && "has", (k + blank) % 7 === 0 && "sun"].filter(Boolean).join(" ") || null }, h("b", {}, k + 1))));
    return page(today && !isLetters() ? `${today.month}월` : labelOf("calendar"), [month, inset(calendar.map((c, i) => row({ at: i, lead: h("span", { class: "pp-day" }, c.date), title: c.title, tr: trText(c.tr), sub: c.memo })))], { big: true, right: tools("find", "plus") });
  },
  music() {
    const { playlist, tracks, lists = [] } = peek.data.music, now = nowSong();
    return songPage(labelOf("music"), [
      h("div", { class: "pp-now", "data-k": lists.length }, songArt(now, "pp-cover-art"), h("span", { class: "pp-now-text" }, h("b", {}, now.title), h("small", {}, now.artist), thinkOf(now)),
        !isLetters() && h("i", { class: "pp-progress", "aria-hidden": "true" }), !isLetters() && h("span", { class: "pp-knobs", "aria-hidden": "true" }, h("i", { class: "prev" }), h("i", { class: "pause" }), h("i", { class: "next" }))),
      lists.length > 0 && [h("h5", {}, isLetters() ? "묶어 둔 악보" : "내 플레이리스트"), h("div", { class: "pp-sets" }, lists.map((x, i) => h("button", { class: "pp-set", "data-k": i, onclick: () => go("playlist", i) }, coverOf(x), h("b", {}, x.name), h("small", {}, `${x.tracks.length}곡`))))],
      tracks.length > 1 && [h("h5", {}, playlist || (isLetters() ? "자주 펴 본 악보" : "최근 들은 곡")), inset(tracks.map((t, i) => songRow(t, i ? lists.length + i : null)))],
      tuneButton(isLetters() ? "악보 묶음도 채우기 (AI 1번)" : "플레이리스트 채우기 (AI 1번)"),
    ], { big: true });
  },
  playlist(i) {
    const x = peek.data.music.lists[i];
    return songPage(x.name, [
      h("div", { class: "pp-set-head" }, coverOf(x), h("b", {}, x.name), x.note && h("p", {}, x.note), h("small", {}, `${peek.name} · ${x.tracks.length}곡`)),
      inset(x.tracks.map((t, k) => songRow(t, k))),
    ]);
  },
  pay: () => page(labelOf("pay"), inset(peek.data.pay.map((p, i) => row({ at: i, lead: !isLetters() && round([...p.place.replace(/^[^\p{L}\p{N}]+/u, "")][0] ?? "₩", toneOf(p.place)), title: p.place, sub: p.time, end: h("b", { class: "pp-amount" }, p.amount) }))), { big: true }),
  alarms: () => page(labelOf("alarms"), inset(peek.data.alarms.map((a, i) => row({ at: i, cls: `pp-alarm${a.on ? "" : " off"}`, title: a.time, tr: trText(a.tr), sub: a.label, end: !isLetters() && h("i", { class: `pp-switch${a.on ? " on" : ""}`, title: a.on ? "켜짐" : "꺼짐" }) }))), { big: true, right: tools("plus") }),
  places: () => page(labelOf("places"), inset(peek.data.places.map((p, i) => row({ at: i, lead: h("span", { class: "pp-stop" }, i + 1), title: p.name, tr: trText(p.tr), sub: p.note, end: h("small", {}, p.time) })), "pp-stops"), { big: true }),
  extra(i) {
    const x = peek.data.extra[i];
    return page(x.app, inset(x.items.map((it, k) => row({ at: k, lead: round(glyph(x.glyph), x.color), title: it.title, tr: trText(it.body ? "" : it.tr), sub: it.sub, end: it.body ? line("right", "pp-chev") : null, onclick: it.body ? () => go("extraItem", [i, k]) : null }))), { big: true, right: tools("plus") });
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
      !isLetters() && inset([row({ lead: photoOn(h("span", { class: "pp-wallthumb", ...zoomOf(device.wallpaper.img, "배경화면") }), device.wallpaper, true), title: "배경화면", sub: [device.wallpaper.why, device.wallpaper.hide && "잠금 화면에는 안 보이게 해 둠"].filter(Boolean).join(" · ") }), paintButton([device.wallpaper], device.wallpaper.img ? "배경화면 다시 뽑기 (장면도 새로 정해요)" : "배경화면 그림으로 뽑기")]),
      rows.length > 0 && inset(rows.map((x) => row({ title: x.name, tr: trText(x.tr), ...value(x.value) }))),
      usage.length > 0 && h("h5", {}, isLetters() ? "자주 꺼내 본 것" : "오늘 사용한 시간"),
      usage.length > 0 && inset(usage.map((u) => say(u.app, u.time))),
      device.strap && inset([say(isLetters() ? "함께 든 것" : "달려 있는 것", device.strap)]),
      !peek.data.music.tracks.length && tuneButton(isLetters() ? "악보 찾아보기 (AI 1번)" : "음악 앱 깔아 보기 (AI 1번)"),
    ], { cls: "pp-settings", big: true });
  },
};

/** 내 휴대폰을 뺏겼을 때 보던 화면 위를 덮는 것 */
const CALLING = { in: "전화가 왔어요", dial: "전화 거는 중…", on: "통화 중", end: "통화가 끝났어요" };
const OVERS = {
  /** 찍기 전에는 둘의 얼굴이 잡힌 화면, 찍은 뒤에는 나온 사진 */
  camera: ({ pic, shut, flash }) => h("div", { class: `pp-over pp-shoot${flash ? " pp-flash" : ""}` },
    shut && pic.img ? photoOn(h("div", { class: `pp-shoot-lens pp-${pic.shot.shape}`, role: "img", "aria-label": pic.caption }), pic)
      : h("div", { class: `pp-shoot-lens pp-${pic.shot.shape}`, vars: { "background-color": pastel(pic.tone[0]), "--c-ink": mix(pic.tone[0], "#20242c", 0.6) } },
        shut ? h("p", { role: "status" }, pic.error ? pic.caption : "사진이 나오는 중…", !pic.error && h("small", {}, "누르면 안 기다리고 넘어가요")) : [peek.taker, room.me].map((x) => h("span", { class: "pp-shoot-face" }, face(x, "pp-ava")))),
    h("i", { class: "pp-shoot-shutter", "aria-hidden": "true" })),
  call: ({ name, who, state, said }) => h("div", { class: "pp-over pp-callon" },
    h("div", { class: "pp-callon-head" }, face(who, "pp-ava"), h("b", {}, name), h("small", { role: "status" }, CALLING[state])),
    state === "in" && h("div", { class: "pp-callon-keys", "aria-hidden": "true" }, h("i", {}, glyph("calls")), h("i", {}, glyph("calls"))),
    h("div", { class: "pp-scroll" }, said.map((l, k) => h("p", { class: `pp-callon-line${l.me ? " me" : ""}`, "data-k": k }, h("small", {}, l.me ? peek.taker.name : l.who), h("span", {}, l.text, trText(l.tr)))))),
  post: ({ pic, text, tr, said }) => page("내 프로필", [
    h("div", { class: "pp-mypage-head" }, face(room.me, "pp-ava"), h("span", {}, h("b", {}, peek.name), h("small", {}, "방금 프로필 사진을 바꿨어요"))),
    photoOn(h("div", { class: "pp-mypage-pic", role: "img", "aria-label": pic.caption, ...zoomOf(pic.img, pic.caption) }, !pic.img && h("span", {}, pic.caption)), pic),
    text && h("p", { class: "pp-mypage-text" }, text, trText(tr)),
    said.map((l, k) => h("div", { class: "pp-chimed", "data-k": k }, avatar(l.who, false), h("span", {}, h("b", {}, l.who), h("span", {}, l.text), trText(l.tr)))),
  ], { cls: "pp-mypage" }),
};
/** 보는 동안 도착하는 메시지 한 통. */
/** 대화방에 새 말이 온다. 보고 있는 방이면 그 자리에, 아니면 위에서 내려오는 알림으로. */
/** stay면 알림이 저절로 사라지지 않는다. */
function arrive(mine, i, said, stay = false) {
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
  const banner = h("button", { "data-skip": "", class: "pp-banner", onclick: () => { ui.banner = null; ui.unlocked = true; ui.menu = true; ui.nav = [{ view: "messages" }]; go("thread", i); } }, avatar(said.who || t.name, false), h("span", {}, h("b", {}, t.name), h("span", {}, said.text), trText(said.tr)));
  ui.banner = banner;
  screen.append(banner);
  if (setup.sound !== "silent") body.classList.add("pp-buzz");
  marinara.setTimeout(() => body?.classList.remove("pp-buzz"), 700);
  if (!stay) marinara.setTimeout(() => { banner.remove(); if (ui?.banner === banner) ui.banner = null; }, 7000);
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
  const typed = h("span", { class: t.draft ? `pp-typed${t.draftTr && settings.showTr ? " pp-two" : ""}` : "pp-c-hint" }, t.draft || (isLetters() ? "" : peek.mine ? "메시지 입력" : `${peek.name}인 척 답장하기`), t.draft && trText(t.draftTr));
  if (isLetters() || peek.mine) return h("div", { class: "pp-compose" }, plus, h("span", { class: "pp-c-box" }, typed), h("i", { class: `pp-c-send${t.draft ? " on" : ""}`, "aria-hidden": "true" }, line("send")));
  if (ui.write?.i !== i) {
    const start = () => {
      ui.write = { i, text: t.draft };
      ui.said.delete(i);
      draw();
      const box = screen.querySelector(".pp-c-input");
      box?.focus();
      box?.setSelectionRange(box.value.length, box.value.length);
    };
    return h("div", { class: "pp-compose" }, plus, h("button", { class: "pp-c-box", "aria-label": `${peek.name}인 척 답장하기`, onclick: start }, typed), h("button", { class: `pp-c-send${t.draft ? " on" : ""}`, "data-skip": "", "aria-label": "쓰다 만 글 열기", onclick: start }, line("send")));
  }
  const alone = t.lead && !t.group;
  const go2 = h("button", { class: "pp-c-send on", "data-skip": "", "aria-label": "보내기", disabled: !ui.write.text.trim() || replies.has(t), onclick: () => send(i) }, line("send"));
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
    got = list(raw.lines, 6).map(obj).filter((l) => str(l.text)).map((l) => ({ me: false, who: t.group ? str(l.who, 40) || t.name : t.name, ...spoken(l.text, l.tr, 600), deleted: false }));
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
    return { age, line: { me: l.me === true, ...(t.group && l.me !== true ? { who: str(l.who, 40) || t.name } : {}), ...spoken(l.text, l.tr, 600), time: str((data.device.model === "letters" && l.day) || l.time, 24), day: str(l.day, 30), deleted: l.deleted === true } };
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
  if (peek.mine) return null;
  const t = peek.data.messages[i];
  const job = olds.get(t);
  const thing = isLetters() ? "편지" : "대화";
  if (job?.busy) return h("p", { class: "pp-older-note", role: "status" }, `예전 ${thing}를 찾는 중…`);
  if (t.top) return h("p", { class: "pp-older-note" }, `여기가 첫 ${thing}예요`);
  if (!t.lines.length || t.lines.length >= OLDER_MAX) return null;
  const free = t.real && !t.begun;
  return h("div", { class: "pp-older" }, t.real && t.begun && !t.made && h("p", { class: "pp-older-note" }, "콘보방에서 나눈 대화는 여기까지예요"), job?.error && h("p", { class: "pp-older-note", role: "alert" }, job.error), h("button", { class: "pp-older-btn", onclick: () => void pullOlder(peek, i, room, person) }, `이전 ${thing} 더 보기${free ? "" : " (AI 1번)"}`));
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
    music: () => (isLetters() ? "악보" : `${labelOf("music")}에서 듣던 ${quote(nowSong().title)}`),
    playlist: () => `${quote(data.music.lists[at.arg].name)} ${isLetters() ? "악보 묶음" : "플레이리스트"}`,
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
  e.currentTarget.disabled = true;
  await putText(caughtText(), peek, "들켰어요");
}
/** 장면을 그 방의 입력창에 넣고 창을 닫는다. 보내지는 않는다. */
async function putText(text, mine, title) {
  const box = await composerOf(mine.chatId);
  if (peek !== mine) return;
  if (!box) {
    const area = h("textarea", { class: "pp-input", rows: "4", readonly: true, value: text });
    stage.replaceChildren(h("div", { class: "pp-start" }, h("h2", {}, title), h("p", { class: "pp-note" }, `아래 글을 복사해서 '${roomCalled(room.name)}' 방에 보내 주세요.`), area));
    area.select();
    return;
  }
  const value = box.value.trim() ? `${box.value.trimEnd()}\n\n${text}` : text;
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(box, value);
  box.dispatchEvent(new Event("input", { bubbles: true }));
  close();
  box.focus();
}

// ---------- 내 휴대폰 뺏기기 ----------
// 거꾸로 캐릭터가 내 휴대폰을 넘겨 본다. 대화와 사진은 콘보방에 있는 진짜이고, 검색 기록과 메모만 지어낸다.
const MINE = "mine:"; // 방마다 하나씩, 지어낸 검색 기록과 메모와 저장한 이름을 담아 둔다.
const KEEP_MINE = 12;
const SHOWN_MAX = 8;
const MINE_SYSTEM = `You fill in the parts of one phone that nobody can look up. The phone belongs to PHONE OWNER, the person the user plays in an ongoing roleplay, and in a moment someone they know will take it and look through it. Their real chats and pictures are put in by the app; you write only what is around them. Return one JSON object on one line and nothing else.

- It must read like a real phone: short, messy, specific, unexplained. Nobody explains their feelings in a search box.
- This is the user's own character. Build on ABOUT, CHATS, LOG and MEMORY. Never decide a large fact for them (a lover, a crime, an illness, a lie, a plan to leave) and never state how they feel about anyone. Leave small traces instead: a thing looked up right after a chat, a gift compared in three shops, a place somebody mentioned.
- About half is ordinary life with nobody else in it. The rest follows what was really said in CHATS and what happened in the LOG, and some of that is harmless but embarrassing to have seen, or easy for a curious or jealous person to misread.
- Never quote or repeat a chat line.
- names: how the owner saved each contact in CONTACTS, by its id: the plain name, a nickname, a joke, a name with a short note. It suits how the two talk to each other; most people keep most names plain. A group keeps its title.
- search: 8 to 10, newest first, in the owner's own typing, with one or two chains (searched, reworded, searched again).
- notes: 4 or 5 of the kinds this person keeps: a shopping list, a thing to say later, a budget, a recipe, a password hint, a list about someone. A line starting with "[ ] " or "[x] " is a checkbox.
- status: the time and date of the latest scene; battery.
- device: what this person would carry. "slab" iPhone, "galaxy" top Galaxy, "flip" folding Galaxy, "grid" mid-range Galaxy, "home" old iPhone with a home button, "gaming", "budget" cheap Android, "qwerty" old business phone, "folder" 2000s clamshell, "letters" only for a world without phones: then it is a private letter box, search is what they looked up or asked about, notes a diary, and no word of phones or apps appears. color is the body colour, case one of "none","clear","silicone","leather","bumper","glitter", strap a short name of a hanging charm or "", wallpaper.tone a plain pastel colour.
- Nothing sexual. If anyone is or might be under 18, nothing romantic between them and an adult.
- Everything is in Korean.

{"device":{"model":"","color":"#rrggbb","case":"none","caseColor":"#rrggbb","strap":"","dark":false,"wallpaper":{"tone":"#rrggbb"}},"status":{"time":"HH:MM","date":"M월 D일 X요일","battery":57},"names":{"c1":""},"search":[{"q":"","time":""}],"notes":[{"title":"","body":"","time":""}]}`;
const TAKE_SYSTEM = `You direct one short scene. THE TAKER has just picked up the phone of PHONE OWNER, the person the user plays, and goes through it while the owner stands beside them. You decide what the taker opens, where they stop and what they say. Return one JSON object on one line and nothing else.

Who they are
- Work out from the card, MEMORY, SCENE NOW and the LOG what the two are to each other right now (the card says how it began; what happened last counts), and let that decide how they go about it. A lover is jealous or hurt; a friend teases; a parent worries; a boss is embarrassed; an enemy looks for something to use.
- Without a RIVAL never make them jealous, possessive or angry unless this person would be. With a RIVAL the user has asked for jealousy: the taker feels it, whoever they are, and everything about how is theirs.
- say is what they say out loud, in their own voice and the way they really speak to the owner: short, spoken, unfinished. Not every step has one. Sometimes they go quiet and only act shows it.
- ABOUT tells you who the owner is, and it counts as much as the card. The same find lands differently on somebody who cannot lie and on a born liar, on the shy and on the shameless. What the taker teases them with, lets pass, asks and is afraid of fits this owner and no other. What ABOUT says and the story has never shown is for you to know, not for the taker.
- act is one short Korean sentence about the taker's hand, face, breath or silence, in the past tense, ending in "다.". It never explains what they feel.

How this person is jealous
- First fill in "inner", a note to yourself in Korean that nobody is shown: tie, what the two are to each other and how sure of it the taker is; sting, what in this person's own life, pride or past makes this hurt; mask, how they cover it; crack, what gets through the mask and what it makes them do. Then write the scene out of it.
- The tie decides what they may ask for. A spouse is owed an answer and may be calm about it. New lovers are still careful. After a fight it lands on a sore spot. Someone whose love is unspoken or one-sided has no right to be jealous and knows it, so it comes out crooked. A friend is afraid of being replaced, family thinks nobody is good enough, an ex pretends it is over, an enemy cannot bear that somebody else has the owner's attention.
- The temper decides the shape: sulking, icy manners, interrogation, showing off, laughing too loudly, sudden sweetness, running themselves down, making a game of it, going quiet and doing something with their hands, looking after the owner harder than before.
- The setting decides the details: their work, rank, age, world and what has happened in the LOG. Whoever checks facts for a living puts two times side by side; whoever cooks is hurt by a dinner; whoever is always obeyed is not used to waiting; whoever was left once goes very still. Use what only this person would notice, say or do.
- Jealousy has more than one side. At least three show in turn, each brought on by what has just happened, and two of them pull against each other: hard on RIVAL and gentle with the owner, proud and then caught asking again, laughing with a hand that will not let go, almost liking RIVAL. They are allowed to be wrong, childish, funny, and sorry about it.
- "mind" is the thought they keep to themselves, a few words in Korean in their own voice, in 4 to 6 steps after the turn and only where it differs from what shows.
- Many will claim the owner sooner or later, to the owner's face or to whoever is on the other end, in the words this person would really use for this tie: "제 아내인데요", "내 마누라니까", "제 남자친구거든요", "내 거야", a bluff if they are not together yet, "우리 애" in a family, "얘 절친인데요" between friends. Mind who is a man and who is a woman. Never the same line twice; and the one who would rather bite their tongue off does it without words.

What they see
- PHONE is everything that is on it. They open only what is listed there and react only to what is written there. Never invent a message, a picture, a name or a search.
- [GLAD] and [RIVAL] are notes to you. They are not on the phone and never in what you write.
- They know only what the story has told them. People in the chats may be strangers to them: they wonder, guess wrong, or ask. Of a picture they see only what its line says.
- Never write words, thoughts or actions of the owner, and never say that the owner answered.

How it moves
- The scene begins well. The first 3 or 4 steps, "mood":"good", are things the taker is glad to come across: what the two wrote to each other, how they are saved, a picture they know, something looked up or written down because of them, anything marked [GLAD]. They are pleased the way this person is pleased: a corner of the mouth, teasing, a softer silence, pretending not to care. Nothing has soured yet: no suspicion, no question about anybody else, nothing marked [RIVAL] opened or hinted at.
- Then one step turns it, "mood":"turn": a small thing that does not fit, caught by accident on the way to something nicer: a time, a name, a number. They almost let it pass.
- From there on, "mood":"after", it climbs. In every step something happens to somebody: a line read out loud, a question the owner cannot dodge, a hand doing something. Never two steps in a row that only look and go quiet. It need not only get louder: a drop into quiet, a joke or a kindness in the middle makes the next thing hit harder. Something that pleased them at the start comes back and sounds different.
- If nothing in PHONE would bother this person, the scene stays good to the end and has no turn. Someone hostile or a stranger is not pleased at the start, only curious or entertained, and has "mood":"".

The steps
- 8 to 12 steps, 16 to 20 when there is a RIVAL; 4 or 5 for someone who would not really pry, the first two of them good. The order is how a hand really moves: something catches the eye, they stay in one chat for two or three steps, go on, come back to the one they could not let go of. In a chat the last line is the newest, so they usually start near the bottom and scroll up.
- open is one of: messages, chat1 (and so on), calls, search, photos, photo1, notes, note1, or any other name that heads a part of PHONE (videos, music, sns, web, calendar, pay, alarms, places, voice, app1, home for the wallpaper). Two or three steps stop at something in the apps that is just like the owner, or not like them at all.
- at is the number of the line they stop at in a chat, in calls, in search or in an app; with messages it is the number of the chat whose saved name they notice. Leave it out elsewhere.
- From the turn on, pick lines worth stopping at: a line that sounds different from how the owner talks to the taker, a time of day, a joke they are not part of, their own name.
- If their own chat is there they usually begin in it: how they are saved, a line of the owner's they like.
- end is how it closes once they have seen enough, and shows what is under the mask for a moment: they ask, joke, sulk, hand it back without a word. With "secret":true they have seen it all and act as if they had not, and their words give nothing away.
- early and back are for the owner who does get the phone away: early while everything is still good, back from the turn on. Losing the phone is not the end of it for the taker. They do not resign themselves or pretend that nothing happened: they want it back, or they want to know, and go after it the way only this person would. Nothing is laid down for you here either. early holds 2 of these and back 3, each going about it differently, each fitting after any of those steps, each stopping before the phone has changed hands again.
- act of end, early and back begins with the taker's name.
- Nothing sexual. If either of them is or might be under 18, nothing romantic between them and an adult.`;

// 질투 거리: 질투 나게 할 사람의 흔적을 지어내 내 휴대폰에 섞는다. [값, 이름, 설명]
const HEATS = [
  ["", "없음", "지금 있는 콘보와 검색 기록, 메모만 보여 줘요."],
  ["some", "살짝", "늦은 통화 한 번, 둘만 아는 농담처럼 사소한 흔적이 섞여요."],
  ["lots", "꽤", "새벽 통화, 선물 검색, 둘만의 약속이 이어져요."],
  ["huge", "큰일 남", "누가 봐도 수상해요. 그래도 사귄다는 증거까지는 안 나와요."],
];
const PLANT_RULES = `RIVAL is somebody other than the one who will take the phone. Put traces of RIVAL on it, as "plant", so that the taker has something to be jealous of.
- HEAT "some": 3 or 4 traces, each harmless by itself: one late call, a small present looked up, a joke only the two share. "lots": 6 or 7 that make a pattern: calls at hours when nobody calls, a plan for two, a note of what RIVAL likes. "huge": 9 or 10, so that anyone would ask who this is.
- However high the HEAT, nothing proves anything: no confession, no kiss, no word that they are together, nothing sexual. The owner can still explain every single item in one sentence. Never state what the owner feels.
- It hangs together. The same days and places turn up in several apps: a call at 1:12, a search ten minutes later, a line in a note. Real details, not hints: a dish, a song, a bus stop, a size.
- who: RIVAL's real name. When RIVAL is "invented", make up one full person who belongs in this world and is not in PEOPLE or CONTACTS. name: how the owner saved them, a little warmer than the other contacts.
- chat: when CHAT WITH RIVAL says "write it", 8 to 14 short lines between the owner ("me":true) and RIVAL, oldest first, the last ones late last night or today; RIVAL says the warmer things, the owner stays friendly and brief, in the way the owner writes in CHATS. ago is how many days ago the line was sent (0 today). Otherwise [].
- calls: kind is out, in or missed; length like "1시간 12분", empty for missed. search and notes as on any phone. In a letter box a chat line is a short letter and a call is a visit.
- glad: 2 searches and 1 note that would please THE ONE WHO WILL TAKE THE PHONE if they came across them, for they see these first: something looked up because of what they once said, a present or a dish compared for them, a small thing about them worth remembering. True to what the two are to each other, shown and never declared, and nothing of RIVAL in them.
- time is "오전 1:12" for today, "어제" or "12월 14일" for older ones, counted from the date on the phone. A chat line always has a clock time.
- If any of these people is or might be under 18, RIVAL is a close friend and nothing more.`;
const PLANT_SHAPE = `"plant":{"who":"","name":"","chat":[{"me":false,"text":"","time":"오전 1:12","ago":0}],"calls":[{"kind":"out","time":"","length":""}],"search":[{"q":"","time":""}],"notes":[{"title":"","body":"","time":""}],"glad":{"search":[{"q":"","time":""}],"notes":[{"title":"","body":"","time":""}]}}`;
const KIT = ["web", "videos", "sns", "voice", "calendar", "music", "pay", "alarms", "places", "usage", "extra"];
const KIT_RULES = `"kit" is the rest of the phone: its apps, its settings, its wallpaper. It must be recognisable as THIS owner's phone and nobody else's. Work it out from ABOUT first: their job or school, age, money, temper, habits, hobbies, what worries them, the era and world they live in. Two owners never have the same apps.
- self: who this owner is, a note in Korean that nobody is shown, 6 or 7 short sentences taken from all of ABOUT and adding nothing: their work and place in the world, their temper, how they talk, what they are like with the people close to them, what they hide or are sore about, what they do when they are cornered, teased or caught.
- setup: home "tidy","minimal" (cannot stand clutter),"folder" (sorts things; folderName is what they typed as its name),"easy" (big icons, not good with phones); text "small","normal","large","huge"; clockFont "plain","round","serif","digital"; clock24; badges false for someone who cannot stand red dots; saver when they live on a low battery; sound "ring","vibrate","silent".
- extra: THREE to FIVE apps that this owner, and few others, would have installed, each with 3 to 5 items: the tool of their job, what they are a fan of, what they collect, play, train, raise, save for or worry about, something opened once and never again. In another world it is what that world would have: a guild board, a duty roster, a spell index. glyph is one of: ${EXTRA_GLYPHS.join(", ")}.
- Then the FOUR to SIX of these that this owner really uses, and no others: videos (history 5 to 7, subs 3 to 5, titles and channels made up), music (as below), sns (one account the way they want to be seen, with 2 or 3 posts; a hidden second one, secret:true, for the type who would), web (visits 5 to 7, tabs 2 or 3), calendar (3 to 5), pay (3 to 6), alarms (2 to 4, labels in their own voice), places (3 to 5), voice (1 or 2).
- usage: 4 or 5 apps with the time spent today, true to type.
- Most of it is a life of their own: work, hobbies, money, family, sleep, silly things. A few follow from the LOG or from somebody they know. Some are sweet, some harmless but embarrassing to be caught with. Never quote a chat.
- wallpaper: what this owner would want to look at every day; why says it in one short Korean sentence. Their own taste comes first: a pet, a place, a hobby, a thing they love, the sky from their window, a drawing, themselves. Somebody from the story only when the two are close enough for it; then "with" is that person's name exactly as in PEOPLE.
- wallpaper.photo is that picture as an order for an anime image generator that reads Danbooru tags. scene: 8 to 16 English tags for the whole: what is seen, framing, place, light, colours, style of the picture, starting with "no humans" when nobody is in it. me (the owner) and other only for those who are in it: does (pose, hands, where the eyes go, expression), wears, at (x and y from 0 to 1). Never the names, hair, eyes or build of either one; the app adds them. Fully dressed, nothing sexual or gory.
${MUSIC_RULES}
- A letter box has no apps and no wallpaper: there extra is what that world would have in its place, and calendar, pay, places and music only if they fit.`;
const KIT_SHAPE = `"kit":{"self":"","setup":{"home":"tidy","folderName":"","text":"normal","clockFont":"plain","clock24":false,"badges":true,"saver":false,"sound":"ring"},"wallpaper":{"why":"","with":"","photo":{"scene":"","me":{"does":"","wears":"","at":[0.5,0.5]},"other":{"does":"","wears":"","at":[0.5,0.5]}}},"extra":[{"app":"","glyph":"star","color":"#rrggbb","items":[{"title":"","sub":"","body":""}]}],"videos":{"history":[{"title":"","channel":"","length":"12:04","time":"","seen":100,"n":1}],"subs":[""]},"music":{"app":"melon","tracks":[{"title":"","artist":"","n":1}],"lists":[{"name":"","note":"","tracks":[{"title":"","artist":""}]}]},"sns":{"accounts":[{"handle":"","name":"","bio":"","followers":0,"following":0,"posts":[{"text":"","time":"","likes":0,"comments":[{"name":"","text":""}]}]}]},"web":{"visits":[{"title":"","site":"","time":""}],"tabs":[{"title":"","site":""}]},"calendar":[{"date":"","title":"","memo":""}],"pay":[{"place":"","amount":"","time":""}],"alarms":[{"time":"","label":"","on":true}],"places":[{"name":"","note":"","time":""}],"voice":[{"title":"","time":"","length":"0:42","body":""}],"usage":[{"app":"","time":""}]}`;
const ADD_SYSTEM = `You add a few things to one phone in an ongoing roleplay. It belongs to PHONE OWNER, the person the user plays, and in a moment someone they know will take it and look through it. The rest of the phone is already written. Return one JSON object on one line and nothing else. It must read like a real phone: short, messy, specific, unexplained. Everything is in Korean.`;
const MADE_MAX = 4;
const MADE_RULES = `WRITE CHATS WITH lists people from the story who have no chat on this phone yet. Write what the owner and each of them have been sending each other, as "made", one chat for each.
- True to LOG and MEMORY and to what the two are to each other there: setting a time, going back over what happened, an answer that came too late, a joke from a scene. Nothing large that did not happen, nothing that contradicts it.
- 8 to 14 short lines for the first person, 4 to 8 for the others, oldest first ("me":true is the owner), the last one a little before the latest scene. Each types in their own way, the owner as they talk in the LOG. Between people who are fond of each other some lines are worth smiling at again.
- who is the name exactly as listed, name how the owner saved them. time is a clock time ("오후 9:12"), ago how many days ago the line was sent (0 today). In a letter box a line is a short letter.
- Nothing sexual. If anyone is or might be under 18, nothing romantic between them and an adult.`;
const MADE_SHAPE = `"made":[{"who":"","name":"","chat":[{"me":false,"text":"","time":"오후 9:12","ago":0}]}]`;
const RING_RULES = `

A message comes in
- One step, or two at most, carries "ring": while the taker is holding the phone, a new message arrives from somebody in PHONE who is not the taker. The first comes about halfway, at the worst moment, never while the mood is good. If there is a RIVAL, it comes from RIVAL. "from" is the number of the chat (in a group add "who"). text is one short line in that person's own voice, harmless if you know them and terrible if you do not.
- That step stays on the screen the taker was already on. act is the moment they go still; say is empty or two or three words.
- grab is for the owner who tries to snatch the phone back at exactly that moment. The taker does not give up because of it: whatever happens in between, the phone ends up with them again and they go on looking. How is left open on purpose. Do not reach for a stock gesture; ask what THIS person, with this tie and after what they have just seen, would really do to keep it, or to get it back once it is gone. act and say are that moment, "keep" is how they come to be looking at it again. Both acts begin with the taker's name. Never how the owner answers. Nothing that hurts, nothing beyond a kiss, nothing romantic unless the two are together or on the edge of it. Two rings never go the same way.
- Whether the owner tried or let it be, the scene opens up here, and the steps after it fit both. It does not wind down: 8 to 11 more steps follow. The next one opens that chat, without "at", and from there one thing leads to another between the taker, the phone and the person on the other end. It has to go somewhere the taker did not expect: the other one says too much, or asks who this is, or brings up something only the two of them know, or turns out to be harmless and leaves the taker standing there with somebody else's phone.
- end grows out of what came of it.`;
const CALL_RULES = `
- The second ring may be a call: "call":true in place of text, from one person, never a group. The step right after it picks up, with "do":{"what":"call"}.`;
const DEED_RULES = `

They touch something
- "do" is what they do on the owner's phone with their own thumb. What follows is a box of tools, not a list to go through: take only what THIS person would reach for in THIS scene, in whatever order one thing leads to the next. With a RIVAL that is usually three to six steps with a "do", of two to four kinds; without one, or for somebody truly polite or distant, one or none. Somebody sure of the owner sends one friendly line and is done; somebody with no right to be jealous looks things up instead of asking; a controlling one blocks; a shy one only changes how they themselves are saved. When there are LAST TIMES, choose differently from them.
- "reply": they answer somebody in the owner's place, usually whoever has just written. "to" is the number of the chat, text one short line the way this person would type it, or their clumsy copy of how the owner types. "answer" is what comes back at once: one or two short lines in that other person's own voice. That person does not know at first that it is not the owner.
- Once somebody starts replying it is a talk, not a single joke: 2 to 4 steps carry a reply, each one answering what has just come back, with act and say showing how it lands on them. It may begin as an excuse ("얘 자요"), as the owner's voice badly copied, as plain good manners; then the other one notices, or says something careless, and it turns into something else.
- "call": they talk to that person on the phone, picking up the call that has just come in or ringing them up themselves. answer is what is said, 5 to 8 short spoken lines in order, "me":true for the taker. It moves like a real call: somebody is caught off guard, nobody explains themselves, and it ends with one of them hanging up. At most once.
- "search": they type something into the owner's search box, text being what they type: what they would never ask out loud, or what the owner is meant to find. "note": they leave a line or two in the owner's notes to be found later, text being the note. At most one of each.
- "rename": they change how a chat is saved, usually their own, text being the new name. "block": they block that person. At most one of each.
- act is the hand doing it, say is what they say out loud to the owner meanwhile. The same step never has both "do" and "ring".`;
const SHOT_RULES = `

They take a picture
- "do":{"what":"shot"}: they open the camera of the owner's phone, pull the owner in beside them, take a picture of the two of them right there, and send it. People in love often get there, once words have not been enough; never before the turn, and not at all for somebody who would not. "to" is the number of the chat it goes to, the RIVAL's if there is one (leave it out if there is nobody to send it to), text the line sent under it, which says whose the owner is, "answer" what comes back: stunned, too polite, or not believing it. A second shot, closer and bolder, only when the other one will not believe the first.
- act and say of that step are the moment before the shutter: an arm round the shoulder, "이리 와 봐", "웃어". then is what they do and say once it has been sent.
- photo is exactly what the lens saw, for an anime image generator that reads Danbooru tags. caption: what it shows, in Korean, under 25 characters. shape: "square" for two faces side by side, "tall" for half a body. scene: 8 to 14 English tags for the whole: selfie, shot size (close-up, upper body), camera (outstretched arm, from above, dutch angle), and the place, things and light where they are right now. taker and owner: does, 4 to 10 tags for that one body: pose, hands, where the eyes go, expression; where they touch both say how, with source#, target# or mutual# (source#arm around shoulder, target#arm around shoulder, mutual#cheek-to-cheek). wears: what they have on in the scene. at: the middle of that person, x from 0 left to 1 right, y from 0 top to 1 bottom.
- The pose is this person's way of claiming: cheek against cheek, chin on the other's head, two hands with rings held up, a kiss on the cheek between lovers, a bored face and an arm that holds on tight, a shot so quick that it is blurred. The owner is caught the way the LOG would have them: startled, laughing, rolling their eyes. Both faces are whole and plain to see, with no hand, hair or phone in front of them.
- Never write the names, hair, eyes or build of either one; the app adds them. looks only when THE TAKER has no CARD: one line of tags, 1boy or 1girl first, then age, hair and eyes.
- Both are fully dressed and nothing is sexual. If either is or might be under 18 it is two friends side by side with a grin and a V sign.
- "wall": they make that picture the owner's wallpaper. "post": they put it up as the owner's profile picture, text being the line under it, "answer" the 3 to 5 short comments that pour in, each with "who", from people in PHONE or in the story, RIVAL's last. At most one of each, in steps after the shot.`;
const ASK_RULES = `

The owner may answer
- One or two steps after the turn end in something the owner cannot just ignore: a question, or a silence that waits for one. Give such a step "ask", with what the taker does for each way the owner may take it: "soothe" (the owner is gentle with them), "tease" (the owner laughs and makes it worse on purpose), "dodge" (the owner looks away and does not answer). They go three different ways, each done as this owner would do it, and each shows another side of the taker. Never write what the owner says. The steps after it fit whichever it was. Never in a step that has "ring" or "do".`;
const takeSystem = ({ ring, meddle, shot }) => `${TAKE_SYSTEM}${ring ? RING_RULES + (meddle ? CALL_RULES : "") : ""}${meddle ? DEED_RULES : "\n- The taker only looks and talks. They never type, answer, rename or block anything on the phone."}${shot ? SHOT_RULES : ""}${ASK_RULES}

act and mind are always in Korean. say is in LANGUAGE; when it is not Korean, add "tr", a natural Korean translation. say holds the spoken words alone: no quotation marks, no brackets, no translation after them, even where the LOG writes them together.${ring || meddle ? " The text of a ring, a reply or an answer is in the language of that chat, with \"tr\" beside it in the same way." : ""}

{"inner":{"tie":"","sting":"","mask":"","crack":""},"steps":[{"mood":"good","open":"chat1","at":1,"act":"","say":""},{"mood":"turn","open":"messages","at":2,"act":"","say":""},{"mood":"after","open":"chat2","at":3,"act":"","say":"","mind":"","ask":{"soothe":{"act":"","say":""},"tease":{"act":"","say":""},"dodge":{"act":"","say":""}}}${ring ? `,{"mood":"after","open":"chat2","act":"","say":"","ring":{"from":2,"text":"","grab":{"act":"","say":"","keep":{"act":"","say":""}}}}` : ""}${meddle ? `,{"mood":"after","open":"chat1","act":"","say":"","do":{"what":"reply","to":2,"text":"","answer":[{"text":""}]}},{"mood":"after","act":"","say":"","do":{"what":"call","to":2,"answer":[{"me":true,"text":""},{"me":false,"text":""}]}}` : ""}${shot ? `,{"mood":"after","act":"","say":"","do":{"what":"shot","to":2,"text":"","answer":[{"text":""}],"then":{"act":"","say":""},"photo":{"caption":"","shape":"square","scene":"","taker":{"does":"","wears":"","at":[0.35,0.5]},"owner":{"does":"","wears":"","at":[0.65,0.5]},"looks":""}}},{"mood":"after","act":"","say":"","do":{"what":"wall"}},{"mood":"after","act":"","say":"","do":{"what":"post","text":"","answer":[{"who":"","text":""}]}}` : ""}${meddle ? `,{"mood":"after","open":"chat1","act":"","say":"","do":{"what":"rename","to":1,"text":""}}` : ""}],"end":{"act":"","say":"","secret":false},"early":[{"act":"","say":""}],"back":[{"act":"","say":""}]}`;

let taleHint = () => {}; // 이름을 직접 쓰는 동안 안내 글을 다시 쓴다.
let taking = false; // 시작 화면에서 '내 휴대폰 뺏기기'를 고른 동안 참이다.
/** 지금 휴대폰을 보는 사람의 상대. 내 휴대폰이면 가져간 사람, 아니면 나다. */
const you = () => (peek?.mine ? peek.taker : room.me);
const myThing = (p) => (p.data.device.model === "letters" ? "편지함" : "휴대폰");

/** 같은 페르소나로 나눈 콘보방. 이 방과 이어진 방이 맨 앞이고, 갈라져 나온 방은 가장 최근 것 하나만 남긴다. */
function myRooms(here) {
  const seen = new Set();
  return here.convos.chats.filter((c) => sameMe(here, c)).sort((a, b) => Number(tiedTo(here, b)) - Number(tiedTo(here, a))).filter((c) => !(c.groupId && (seen.has(c.groupId) || !seen.add(c.groupId))))
    .map((c) => ({ ...c, cast: c.ids.map((id) => ({ id, name: here.convos.names.get(id) ?? "", avatar: here.convos.faces.get(id) ?? "" })).filter((p) => p.name) })).filter((c) => c.cast.length);
}
/** 보여 줄 방. 고른 적이 없으면 사람마다 가장 최근 방 하나씩이다. */
function shownRooms(here, rooms = myRooms(here)) {
  const picked = obj(settings.shown)[here.chatId];
  if (Array.isArray(picked)) return rooms.filter((c) => picked.includes(c.id)).slice(0, SHOWN_MAX);
  const seen = new Set();
  return rooms.filter((c) => { const mark = [...c.ids].sort().join(); return !seen.has(mark) && seen.add(mark); }).slice(0, 6);
}
const hasArt = () => Boolean(settings.imageId) || links.some((c) => c.provider === "image_generation");
function roomChecks(changed) {
  const all = myRooms(room);
  const tales = h("label", { class: "pp-check" }, h("input", { type: "checkbox", checked: settings.made, onchange: (e) => { settings.made = e.target.checked; saveSettings(); changed(); } }), h("span", {}, "콘보가 없는 롤플 사람들과의 문자도 지어내기", h("small", {}, "롤플에서 있었던 일에 맞춰서 지어내요. 넘겨주기 전에 지울 수 있어요.")));
  const box = h("div", { class: "pp-shown" });
  let spread = false;
  const show = () => {
    const on = shownRooms(room, all);
    const few = spread || all.length <= 8 ? all : all.filter((c, i) => i < 6 || on.includes(c));
    const flip = (c) => {
      const next = on.includes(c) ? on.filter((x) => x !== c) : [...on, c];
      settings.shown = { ...obj(settings.shown), [room.chatId]: next.map((x) => x.id) };
      saveSettings();
      show();
    };
    box.replaceChildren(...few.map((c) => h("label", { class: "pp-shown-row" },
      h("input", { type: "checkbox", checked: on.includes(c), disabled: !on.includes(c) && on.length >= SHOWN_MAX, onchange: () => flip(c) }),
      face(c.cast[0], "pp-ava"),
      h("span", {}, h("b", {}, c.cast.length > 1 ? roomCalled(c.name) : c.cast[0].name), h("small", {}, [c.cast.length > 1 ? c.cast.map((p) => p.name).join(", ") : c.name !== c.cast[0].name && c.name, agoText(new Date(c.at))].filter(Boolean).join(" · "))))),
      few.length < all.length ? h("button", { class: "pp-top-btn pp-spread", onclick: () => { spread = true; show(); } }, `모두 보기 (${all.length}개)`) : "");
  };
  show();
  return all.length
    ? [h("h3", {}, "보여 줄 대화방"), box, h("p", { class: "pp-note" }, `숨기고 싶은 방은 체크를 빼세요. 고른 방의 대화는 반응을 쓰려고 글 AI에게 보내요.${all.length > SHOWN_MAX ? ` ${SHOWN_MAX}개까지 고를 수 있어요.` : ""}`), tales]
    : [h("h3", {}, "보여 줄 대화방"), h("p", { class: "pp-note" }, "이 페르소나로 나눈 콘보가 없어요. 없어도 괜찮아요."), tales];
}
/** 전에 쓰던 내 휴대폰. 편지함과 휴대폰을 서로 바꾸면 적힌 말이 안 맞으므로 새로 지어낸다. */
function oldMine(here) {
  const old = mineOf(here), model = settings.myModel;
  return old && !(model && (model === "letters") !== (old.data.device.model === "letters")) ? old : null;
}
/** 이 방에서 고른 질투 거리. 안 넣기로 했으면 null이다. 가져갈 사람과 같은 사람을 골랐으면 AI가 지어낸 사람으로 친다. */
function rivalOf(here, takerKey) {
  const { heat = "", id = "", name = "" } = obj(obj(settings.rival)[here.chatId]);
  if (!HEATS.some(([value]) => value && value === heat)) return null;
  const known = crowd.find((p) => p.id === id && !p.mob && p.key !== takerKey);
  if (known) return { heat, id, name: known.name, avatar: known.avatar };
  const typed = id === "*" ? str(name, 40) : "";
  return { heat, id: typed && "*", name: typed, avatar: "" };
}
const markOf = (rival) => `${rival.heat}|${rival.id}|${rival.name}`;
/** 고른 상대가 내 캐릭터일 때 그 사람이 누구인지 */
async function aboutRival(here, rival) {
  if (!rival?.id || rival.id === "*") return "";
  const card = cardOf(await api(`/characters/${encodeURIComponent(rival.id)}`).catch(() => null));
  return cardOut(card, 900, (v) => fillNames(v, rival.name, here.me.name), here.chatId);
}
/** 시작 화면에서 질투 거리와 장난을 고르는 칸 */
function spiceBox(changed) {
  const box = h("div", { class: "pp-link" });
  const others = crowd.filter((p) => !p.mob && p.key !== pick.key && p.name !== room.me.name);
  const check = (key, label, about) => h("label", { class: "pp-check" }, h("input", { type: "checkbox", checked: settings[key], onchange: (e) => { settings[key] = e.target.checked; saveSettings(); if (key === "meddle") draw(); } }), h("span", {}, label, h("small", {}, about)));
  const draw = () => {
    const now = { heat: "", id: "", name: "", ...obj(obj(settings.rival)[room.chatId]) };
    const set = (x) => {
      settings.rival = { ...obj(settings.rival), [room.chatId]: { ...now, ...x } };
      saveSettings();
      draw();
      changed();
    };
    const who = h("select", { class: "pp-input", onchange: (e) => set({ id: e.target.value }) },
      h("option", { value: "" }, "AI가 지어낸 사람"), others.map((p) => h("option", { value: p.id }, p.near ? p.name : `${p.name} · ${roomCalled(p.rooms[0].name)}`)), h("option", { value: "*" }, "이름 직접 쓰기"));
    who.value = now.id;
    if (who.selectedIndex < 0) who.value = "";
    box.replaceChildren(...[
      h("h3", {}, "질투 거리"),
      h("div", { class: "pp-modes pp-heats", role: "radiogroup", "aria-label": "질투 거리" }, HEATS.map(([value, label]) => h("button", { role: "radio", "aria-checked": String(now.heat === value), onclick: () => set({ heat: value }) }, label))),
      h("p", { class: "pp-note" }, HEATS.find(([value]) => value === now.heat)?.[2]),
      now.heat && h("label", { class: "pp-field" }, "누구와 수상해 보일까요?", who),
      now.heat && who.value === "*" && h("input", { class: "pp-input", type: "text", maxlength: "40", placeholder: "이름 쓰기", "aria-label": "질투 나게 할 사람 이름", value: now.name, onchange: (e) => set({ name: e.target.value.trim() }) }),
      check("ring", "보는 중에 다른 사람한테서 연락 오기", "알림이 뜨면 그냥 두거나 얼른 뺏어 볼 수 있어요. 순순히 내주지는 않아요."),
      check("meddle", "캐릭터가 내 휴대폰에 손대기", "관계와 성격에 따라 대신 답장하거나, 전화를 받거나, 이름을 바꾸거나, 메모를 남겨요. 진짜 콘보방은 그대로예요."),
      settings.meddle && check("selfie", "둘이 사진 찍어서 보내기", hasArt() ? "그럴 만한 사람이면 나를 끌어당겨 찍은 사진을 질투 상대에게 보내요. 방에 정해 둔 삽화 연결로 한두 장 그려요." : "그럴 만한 사람이면 나를 끌어당겨 찍은 사진을 질투 상대에게 보내요. 지금은 그림 연결이 없어서 설명만 보여요."),
      check("mind", "속마음도 보기", "겉으로 하는 말과 다른 생각이 가끔 보여요."),
    ].filter(Boolean));
  };
  draw();
  return box;
}
/** 시작 화면에서 사람을 고른 다음에 나오는 아래쪽 */
function takeRest(error, changed) {
  const old = oldMine(room);
  const hint = h("p", { class: "pp-note" });
  const tell = () => {
    const had = oldMine(room), rival = rivalOf(room, pick.key);
    const name = room.people.find((p) => p.key === pick.key)?.name ?? (pick.key === "*" ? pick.other.trim() : pick.key.slice(1));
    const want = wantMade(room, room, { name }, rival, had);
    const news = [rival && had?.plant?.mark !== markOf(rival) && "질투 거리", want.length && "롤플 사람들과의 문자", had && !had.data.kit && "앱과 배경화면"].filter(Boolean);
    hint.textContent = !had ? `앱과 배경화면, 검색 기록과 메모${news.length ? `, ${news.join(", ")}` : ""}는 AI를 한 번 불러서 지어내요. 넘겨주기 전에 마음에 안 드는 건 지울 수 있어요. 넘겨줄 때 AI를 한 번 더 불러요.`
      : news.length ? `전에 지어낸 것은 그대로 두고, ${news.join(", ")}만 AI를 한 번 불러서 지어내요. 넘겨줄 때 AI를 한 번 더 불러요.`
      : "전에 지어낸 것을 이어서 써요. 넘겨줄 때만 AI를 한 번 불러요.";
    if (had?.data.kit && had.card !== myMark(room)) hint.textContent += " 이 휴대폰은 지금 페르소나 설정을 다 보고 만든 게 아니에요. 꺼낸 다음 '" + (had.data.device.model === "letters" ? "담긴 물건만 새로" : "앱과 배경화면만 새로") + "'를 누르면 지금 설정에 맞춰져요.";
  };
  taleHint = tell;
  const models = h("div", { class: "pp-models", role: "radiogroup", "aria-label": "내 기종" });
  const drawModels = () => {
    tell();
    models.replaceChildren(...[["", old ? "쓰던 폰 그대로" : "나에게 맞게"], ...DEVICES].map(([value, label]) =>
    h("button", { role: "radio", class: "pp-model", "aria-checked": String((settings.myModel ?? "") === value), onclick: () => { settings.myModel = value; saveSettings(); drawModels(); } },
      h("span", { class: `pp-mini pp-mini-${value || "auto"}`, "aria-hidden": "true" }, !value && "?"), h("span", {}, label))));
  };
  drawModels();
  return [
    h("p", { class: "pp-note" }, `'${roomCalled(room.name)}' ${room.talk ? "콘보" : "롤플"}방에서 바로 이어지는 장면이에요. 다 보면 그 방 입력창에 넣을 수 있어요.`),
    h("div", { class: "pp-link" }, roomChecks(tell)),
    spiceBox(tell),
    h("h3", {}, "내 기종"), models,
    hasArt() && h("label", { class: "pp-check" }, h("input", { type: "checkbox", checked: settings.myPaint, onchange: (e) => { settings.myPaint = e.target.checked; saveSettings(); } }), h("span", {}, "내 배경화면을 그림으로 뽑기", h("small", {}, "내 페르소나의 성격과 취향에 맞는 그림을 삽화 연결로 한 장 그려요. 앱도 페르소나에 맞게 골라요."))),
    writerBox(),
    error,
    h("button", { class: "pp-go", "data-label": "내 휴대폰 꺼내기", onclick: () => void makeMine() }, "내 휴대폰 꺼내기"),
    hint,
    mineBox(changed),
  ].filter(Boolean);
}

/** AI에게 보여 줄 대화. 최근 말부터 자리가 되는 만큼 담고, 번호는 휴대폰 화면의 줄과 같다. */
function threadText(t, me, budget, numbered = true) {
  const out = [];
  let used = 0;
  for (let i = t.lines.length - 1; i >= 0; i--) {
    const l = t.lines[i];
    const line = `${l.day && l.day !== t.lines[i - 1]?.day ? `(${l.day})\n` : ""}${numbered ? `${i + 1}. ` : ""}[${l.me ? me : l.who}] ${l.text.slice(0, 300) || "(사진을 보냄)"}${l.time ? ` ${l.time}` : ""}`;
    if (used + line.length > budget) break;
    used += line.length + 1;
    out.push(line);
  }
  return out.reverse().join("\n");
}
/** 여러 글이 자리를 나눠 쓴다. 짧은 글이 남긴 자리는 긴 글이 쓴다. */
function shareOut(sizes, total, weights = sizes.map(() => 1)) {
  const out = sizes.map(() => 0);
  let open = sizes.map((_, i) => i), left = total;
  while (open.length && left > 0) {
    const sum = open.reduce((n, i) => n + weights[i], 0), each = (i) => Math.floor((left * weights[i]) / sum);
    const small = open.filter((i) => sizes[i] <= each(i));
    if (!small.length) { for (const i of open) out[i] = each(i); break; }
    for (const i of small) { out[i] = sizes[i]; left -= sizes[i]; }
    open = open.filter((i) => !small.includes(i));
  }
  return out;
}
const sizeOf = (t) => t.lines.reduce((n, l) => n + Math.min(l.text.length, 300) + 34, 40);

const fillNames = (text, name, me) => String(text ?? "").replace(/\{\{char\}\}/gi, name).replace(/\{\{user\}\}/gi, me).replace(/\n{3,}/g, "\n\n").trim();
/** 내 페르소나. name은 그 카드의 {{char}} 자리에 들어갈 사람이다. */
const aboutMe = (here, max, name = here.people[0]?.name ?? "") => cardOut(here.me.card, max, (v) => fillNames(v, name, here.me.name), here.chatId, here.linkedTo);
/** 내 페르소나를 고쳤는지 알아보는 표시 */
const myMark = (here) => hash(aboutMe(here, 100_000, ""));
const ownerOf = (here) => here.as || here.personaId;
/** 이 방에 저장된 내 휴대폰. 페르소나를 바꿨으면 남의 것이므로 없는 셈 친다. */
function mineOf(here) {
  const old = saved[MINE + here.chatId];
  return old && (old.owner ? old.owner === ownerOf(here) : !old.name || old.name === here.me.name) ? old : null;
}
function minePrompt({ base, here, taker, threads, log, memory, scene, model, rival, want, old, system }) {
  const now = new Date();
  const write = (room4me) => [
    `PHONE OWNER: ${here.me.name} (the user's own character)`,
    `REAL DATE: ${dayText(now)} ${clockText(now)}. Use this date when neither the log nor SCENE NOW gives one.`,
    old ? `ALREADY ON THE PHONE (do not repeat): date ${old.status.date}, time ${old.status.time}; search: ${old.search.map((x) => x.q).join(" / ").slice(0, 500)}; notes: ${old.notes.map((n) => n.title).join(" / ").slice(0, 300)}` : model ? `DEVICE: the model is already decided, "${model}". Choose the rest.` : "",
    old?.device.model === "letters" ? "IT IS A LETTER BOX, not a phone: chats are letters, calls are visits, notes a diary. No word of phones or apps." : "",
    aboutMe(here, room4me) && `ABOUT ${here.me.name}:\n${aboutMe(here, room4me)}`,
    base.people.length ? `PEOPLE IN THE STORY:\n${base.people.map((p) => `- ${p.name}: ${cardOut(p.card, 600, (v) => fillNames(v, p.name, here.me.name), base.chatId).replace(/\s+/g, " ")}`).join("\n").slice(0, 2500)}` : "",
    scene ? `SCENE NOW:\n${scene}` : "",
    memory(2400) && `MEMORY:\n${memory(2400)}`,
    threads.length ? `CONTACTS:\n${threads.map((t, i) => `c${i + 1}: ${t.group ? `group "${t.title}" with ${t.cast}` : t.real}`).join("\n")}` : "CONTACTS: none.",
    want.length ? `WRITE CHATS WITH: ${want.map((p) => p.name).join(", ")}` : "",
    rival && [`THE ONE WHO WILL TAKE THE PHONE: ${taker.name}`, `RIVAL: ${rival.name || "invented"}`, `HEAT: ${rival.heat}`, `CHAT WITH RIVAL: ${rival.has ? "already in CHATS, so chat is []" : "write it"}`, rival.about && `WHO RIVAL IS:\n${rival.about}`].filter(Boolean).join("\n"),
  ].filter(Boolean).join("\n\n");
  let parts = write(9000);
  for (const max of [6500, 4500, 3000]) if (PROMPT_LIMIT - system.length - parts.length < 7000) parts = write(max);
  const left = PROMPT_LIMIT - system.length - parts.length - 300;
  const room4chat = shareOut(threads.map(sizeOf), Math.min(left * 0.6, 11_000));
  const chats = threads.map((t, i) => `c${i + 1}\n${threadText(t, here.me.name, room4chat[i], false)}`).join("\n\n");
  return `${parts}\n\nCHATS:\n${chats || "none"}\n\nLOG, oldest first:\n${log.slice(-Math.max(1500, left - chats.length)) || "none"}\n\nNow write the JSON for ${here.me.name}'s phone.`;
}
/** AI가 지어낸 질투 거리. has는 그 사람과의 진짜 대화가 이미 휴대폰에 있다는 뜻이다. */
function cleanPlant(raw, rival, has, key) {
  const d = obj(raw), glad = obj(d.glad), items = (v, max, fn) => list(v, max).map((x) => fn(obj(x))).filter(Boolean);
  const looked = (v, max) => items(v, max, (x) => (str(x.q) ? { q: str(x.q, 140), tr: "", time: str(x.time, 24) } : null));
  const noted = (v, max) => items(v, max, (x) => (str(x.title) || str(x.body) ? { title: str(x.title, 80) || str(x.body, 24), body: str(x.body, 1500), tr: "", titleTr: "", time: str(x.time, 30), locked: false } : null));
  const who = rival.name || str(d.who, 40) || str(d.name, 40);
  const plant = {
    mark: markOf(rival), heat: rival.heat, who, name: str(d.name, 40) || who, avatar: rival.avatar,
    chat: has ? [] : items(d.chat, 16, (l) => (str(l.text) ? { me: l.me === true, text: str(l.text, 300), time: str(l.time, 24), ago: clamp(Math.round(Number(l.ago) || 0), 0, 60) } : null)),
    calls: items(d.calls, 6, (x) => (str(x.time) ? { kind: oneOf(x.kind, ["out", "in", "missed"], "in"), time: str(x.time, 24), length: x.kind === "missed" ? "" : str(x.length, 24) } : null)),
    search: looked(d.search, 6),
    notes: noted(d.notes, 4),
    glad: { key, search: looked(glad.search, 3), notes: noted(glad.notes, 2) }, // 가져갈 사람이 먼저 보고 좋아할 것
  };
  if (!who || !(plant.chat.length + plant.calls.length + plant.search.length + plant.notes.length)) throw new Error("AI가 질투 거리를 보내지 않았어요");
  return plant;
}
/** 앱마다 든 것을 [제목, [덧붙는 말]]로 적은 것. 넘겨 보는 AI에게 보내는 글과 훑어보는 화면이 같이 쓴다. */
const BARE = { videos: { history: [], subs: [], later: [] }, music: { app: "", playlist: "", tracks: [], lists: [] }, sns: { accounts: [], liked: [], visited: [] }, web: { visits: [], tabs: [], marks: [] }, calendar: [], pay: [], alarms: [], places: [], voice: [] }; // 지운 앱
const APP_ROWS = {
  videos: (d) => d.videos.history.map((x) => [x.title, [x.channel, x.time, x.n > 1 && `${x.n}번 봄`]]),
  music: (d) => [...list(d.music.lists, 5).map((x) => [x.name, ["플레이리스트", x.tracks.slice(0, 4).map((t) => `${t.title}(${t.artist})`).join(", ")]]), ...d.music.tracks.map((x) => [x.title, [x.artist, x.n > 1 && `${x.n}번 들음`]])],
  sns: (d) => d.sns.accounts.flatMap((a) => [[`@${a.handle}`, [a.secret && "숨긴 계정", a.bio]], ...a.posts.map((x) => [x.text || "사진만 올린 글", [x.time, a.secret && "숨긴 계정"]])]),
  web: (d) => d.web.visits.map((x) => [x.title, [x.site, x.time]]),
  calendar: (d) => d.calendar.map((x) => [x.title, [x.date, x.memo]]),
  pay: (d) => d.pay.map((x) => [x.place, [x.amount, x.time]]),
  alarms: (d) => d.alarms.map((x) => [x.time, [x.label, !x.on && "꺼짐"]]),
  places: (d) => d.places.map((x) => [x.name, [x.note, x.time]]),
  voice: (d) => d.voice.map((x) => [x.title, [x.time, x.to && `${x.to}에게, 보내지 않음`]]),
};
const appLine = ([title, more]) => [title, ...more].filter(Boolean).join(", ").replace(/\s*\n+\s*/g, " / ");
const extraRows = (x) => x.items.map((it) => [it.title, [it.sub, it.body]]);
const KIT_PART = { music: (d) => d.music.tracks, web: (d) => d.web.visits, videos: (d) => d.videos.history, sns: (d) => d.sns.accounts };
/** AI가 정한 앱, 설정, 배경화면을 내 휴대폰에 넣는다. 넣을 것이 없었으면 false. */
function addKit(data, raw, base) {
  // 메모 한 장은 빈 휴대폰으로 걸러지지 않게 넣는 것이고 쓰지 않는다.
  const kit = obj(raw), full = cleanPhone({ ...Object.fromEntries(KIT.map((k) => [k, kit[k]])), notes: [{ title: "-" }], setup: { ...data.setup, ...obj(kit.setup), lock: "none", dnd: false, airplane: false } }, data.device.model, []);
  if (!KIT.some((k) => KIT_PART[k]?.(full).length ?? full[k].length) && !obj(kit.wallpaper).photo) return false; // 빼먹은 답이면 전에 있던 것을 그대로 둔다.
  for (const k of KIT) data[k] = full[k];
  data.setup = full.setup;
  data.self = str(kit.self, 900);
  const wall = data.device.wallpaper, w = obj(kit.wallpaper), x = obj(w.photo), scene = decent(x.scene, 500);
  const other = [...base.people, ...base.npcs].find((p) => p.name === str(w.with)), empty = /\bno humans\b/i.test(scene);
  if (scene && !wall.img && data.device.model !== "letters") Object.assign(wall, { why: str(w.why, 120), shot: { shape: "tall", scene, owner: empty || !other ? null : shotPart(x.other), lead: empty ? null : shotPart(x.me) }, with: other ? { key: other.key, name: other.name } : null });
  return (data.kit = true);
}
/** 콘보가 없어서 문자를 지어낼 롤플 사람들. 가져갈 사람이 맨 앞이다. 이미 지어낸 사람과 지운 사람은 빠진다. */
function wantMade(here, base, taker, rival, pack) {
  if (!settings.made) return [];
  const out = [here.me.name, rival?.name, ...myRooms(here).filter((c) => c.cast.length === 1).map((c) => c.cast[0].name), ...list(pack?.data.made, 20).map((x) => x.who)];
  const all = [taker, ...base.people, ...base.npcs].filter((p, i, every) => p.name && !out.includes(p.name) && every.findIndex((x) => x.name === p.name) === i).slice(0, MADE_MAX);
  // 전에 지어낸 적이 있으면 가져갈 사람의 것이 없을 때만 더 부른다.
  return !pack?.data.made || all[0]?.name === taker.name ? all : [];
}
const cleanMade = (raw, want) => want.map((p) => {
  const x = list(raw, 8).map(obj).find((t) => str(t.who) === p.name) ?? (want.length === 1 ? obj(list(raw, 1)[0]) : {});
  const chat = list(x.chat, 16).map(obj).filter((l) => str(l.text)).map((l) => ({ me: l.me === true, text: str(l.text, 300), time: str(l.time, 24), ago: clamp(Math.round(Number(l.ago) || 0), 0, 60) }));
  return { who: p.name, name: str(x.name, 40) || p.name, avatar: p.avatar || "", chat };
}).filter((x) => x.chat.length);
/** 지어낸 대화를 메신저의 대화방으로 바꾼다. */
function madeThread({ who, name, avatar: pic, chat }, date, me) {
  const { dayAt } = storyDays(date), end = chat.at(-1), on = (ago) => dayAt(Date.now() - ago * 86_400_000);
  return {
    name, real: who, title: who, cast: who, face: pic, time: end.ago ? (end.ago === 1 ? "어제" : on(end.ago).replace(/\s\S요일$/, "")) : end.time || "오늘", unread: 0, pinned: false, lead: false, group: false, chat: "", draft: "", draftTr: "",
    lines: chat.map((l) => ({ me: l.me, who: l.me ? me : who, text: l.text, tr: "", deleted: false, time: l.time, day: on(l.ago) })),
  };
}
function takePrompt({ base, here, taker, data, digest, plant, about, past, can, log, memory, lore, scene, language }) {
  const c = taker.card ?? {}, me = here.me.name;
  const letters = data.device.model === "letters", tag = (x) => (x.tag ? ` [${x.tag}]` : "");
  // who는 사람 설정, scale은 나머지를 얼마나 줄일지다.
  const build = (who, scale) => {
    const card = cardOut(c, 4500 * who, (v) => fillNames(v, taker.name, me), base.chatId, here.chatId), self = aboutMe(here, 2200 * who, taker.name), told = memory(2600 * Math.max(scale, 0.45));
    const parts = [
      `THE TAKER: ${taker.name}${taker.card ? "" : " (a supporting character with no card: work out who they are from LOREBOOK, MEMORY and the log)"}`,
      `PHONE OWNER: ${me} (the user's own character)`,
      letters ? "IT IS A LETTER BOX, not a phone: chats are letters, notes a diary, pictures small drawings. Never mention phones, screens or apps." : "",
      `LANGUAGE: ${language === "ko" ? "Korean only, no tr." : "Korean, unless the log shows the taker speaking another language to the owner; then that language, each say with tr."}`,
      card && `CARD OF ${taker.name}:\n${card}`,
      lore && `LOREBOOK:\n${fillNames(lore, taker.name, me).slice(0, (taker.card ? 1500 : 4000) * scale)}`,
      scene && `SCENE NOW:\n${scene}`,
      self && `ABOUT ${me}:\n${self}${digest && aboutMe(here, 100_000, taker.name).length > self.length ? `\n\nIn short, with what was cut off above: ${digest}` : ""}`,
      plant && `RIVAL: ${plant.who}. HEAT: ${plant.heat}. Traces of this person are marked [RIVAL] in PHONE. The taker picks the phone up in a good mood and does not expect them: the good steps come first and stay clear of them. The list of chats shows this person at once, so "messages" is opened at the turn at the earliest. From the turn on the scene is about them, one trace after another, put together. How hard it hits still depends on who the taker is.${about ? `\nWHO ${plant.who} IS:\n${about}` : ""}`,
      past.length && `LAST TIMES ${taker.name} went through the phone, newest first:\n${past.map((x) => `- ${x.text}`).join("\n")}`,
      told && `MEMORY:\n${told}`,
    ].filter(Boolean).join("\n\n");
    const other = [
      data.calls.length && `calls\n${data.calls.map((x, i) => `${i + 1}. ${x.name}, ${{ out: "called", in: "answered", missed: "missed", cancelled: "hung up" }[x.kind]} ${x.time} ${x.length}`.trim() + tag(x)).join("\n")}`,
      data.photos.length && `photos\n${data.photos.slice(0, scale < 1 ? 12 : 20).map((p, i) => `photo${i + 1}. ${p.note}${p.time ? `, ${p.time}` : ""}${p.about ? `. What it shows: ${p.about}` : ""}${tag(p)}`).join("\n")}`,
        data.home && `home\nthe wallpaper: ${data.device.wallpaper.why}${data.device.wallpaper.with ? ` (${data.device.wallpaper.with.name} is in the picture)` : ""}`,
      ...Object.entries(APP_ROWS).map(([app, rows]) => [app, rows(data)]).filter(([, rows]) => rows.length).map(([app, rows]) => `${app}\n${rows.slice(0, scale < 0.6 ? 4 : 6).map((x, i) => `${i + 1}. ${appLine(x).slice(0, 90 * Math.max(scale, 0.5))}`).join("\n")}`),
      ...data.extra.map((x, i) => `app${i + 1} "${x.app}"\n${extraRows(x).map((r, k) => `${k + 1}. ${appLine(r).slice(0, 90 * scale)}`).join("\n")}`),
      data.search.length && `search, newest first\n${data.search.map((x, i) => `${i + 1}. ${x.q} ${x.time}`.trim() + tag(x)).join("\n")}`,
      data.notes.length && `notes\n${data.notes.map((n, i) => `note${i + 1}. ${n.title}: ${n.body.replace(/\n+/g, " / ").slice(0, 400 * scale)}${tag(n)}`).join("\n")}`,
    ].filter(Boolean).join("\n\n");
    return { parts, other, left: PROMPT_LIMIT - takeSystem(can).length - parts.length - other.length - 500 };
  };
  let { parts, other, left } = build(1, 1);
  // 자리가 모자라면 앱과 세계 설정부터 줄이고, 두 사람이 어떤 사람인지는 되도록 남긴다.
  for (const [who, scale] of [[1, 0.7], [0.85, 0.5], [0.7, 0.4], [0.6, 0.3]]) if (left < 5500) ({ parts, other, left } = build(who, scale));
  const room4chat = shareOut(data.messages.map(sizeOf), Math.max(2600, Math.min(left * 0.65, 12_000)));
  const chats = data.messages.map((t, i) => `chat${i + 1}, saved as "${t.name}"${t.group ? `, group with ${t.cast}` : t.lead ? `. TAKER'S OWN CHAT` : t.name === t.real ? "" : `, really ${t.real}`}${t.time ? `, last ${t.time}` : ""}${tag(t)}\n${threadText(t, me, room4chat[i])}`).join("\n\n");
  return `${parts}\n\nLOG, oldest first (the phone is taken right after the last line):\n${log.slice(-Math.max(1500, left - chats.length)) || "none"}\n\nPHONE\n\n${[chats, other].filter(Boolean).join("\n\n")}\n\nNow write the JSON: ${taker.name} goes through ${me}'s ${letters ? "letter box" : "phone"}.`;
}

/** 고른 콘보방을 내 휴대폰의 대화방으로 바꾼다. names는 방마다 저장해 둔 이름이다. */
function myThreads(here, taker, talks, date, names = {}) {
  const { dayAt, timeAt } = storyDays(date);
  return talks.map(({ chat, talk }) => {
    const one = chat.cast[0], group = chat.cast.length > 1, end = talk.lines.at(-1);
    return {
      name: str(names[chat.id], 40) || (group ? roomCalled(chat.name) : one.name), real: one.name, title: roomCalled(chat.name), cast: chat.cast.map((p) => p.name).join(", "), face: group ? "" : one.avatar,
      time: end.at ? timeAt(end.at) : "", unread: 0, pinned: false, lead: !group && (one.id === taker.key || one.name === taker.name), group, chat: chat.id, draft: "", draftTr: "",
      lines: talk.lines.map(({ at, ...l }) => ({ ...l, day: at ? dayAt(at) : "" })),
    };
  });
}
/** 지어낸 부분(pack)에 진짜 대화, 통화, 사진을 얹는다. */
function myPhone(here, taker, talks, pack, about) {
  const { timeAt } = storyDays(pack.data.status.date);
  const made = list(pack.data.made, 20).filter((x) => x.chat.length).map((x) => ({ ...madeThread(x, pack.data.status.date, here.me.name), lead: x.who === taker.name, made: true }));
  const messages = [...made, ...myThreads(here, taker, talks, pack.data.status.date, pack.names)].sort((a, b) => Number(b.lead) - Number(a.lead));
  const photos = talks.flatMap(({ chat, talk }) => {
    const group = chat.cast.length > 1;
    return talk.lines.filter((l) => l.img).map((l) => ({ at: l.at, scene: "", kind: "", note: l.me ? `${group ? `'${roomCalled(chat.name)}' 방에` : `${chat.cast[0].name}에게`} 보낸 사진` : `${josa(l.who, "이", "가")} 보낸 사진`, about: about.get(l.img) ?? "", tone: cleanTone([], l.img), caption: "", tr: "", time: l.at ? timeAt(l.at) : "", trash: false, album: "", from: roomCalled(chat.name), chat: true, img: l.img, draw: "", who: [] }));
  }).concat(pack.shots.map((x) => ({ ...photoOf(x.by, x), at: x.at, time: timeAt(x.at).replace(/^(오전|오후).*/, "오늘"), shot: true, tag: x.key === taker.key ? "GLAD" : "" }))).sort((a, b) => b.at - a.at).filter((p, i, all) => all.findIndex((x) => x.img === p.img) === i).slice(0, 20);
  const calls = talks.filter(({ chat }) => chat.cast.length === 1).flatMap(({ chat, talk }) => talk.calls.map((x) => ({ ...x, name: messages.find((t) => t.chat === chat.id).name }))).sort((a, b) => b.at - a.at).slice(0, 8).map(({ at, ...x }) => ({ ...x, time: timeAt(at) }));
  return { ...structuredClone(pack.data), messages, photos, calls };
}
/** 전에 쓰던 휴대폰을 다시 꺼내면 시계를 지금으로 맞춘다. 이야기 속 날짜를 알 수 없으면 그대로 둔다. */
function setClock(status, here, made) {
  const { date, time } = obj(here.state);
  const now = new Date(), day = dayOf(str(date, 40));
  if (day) status.date = `${day.month}월 ${day.day}일${day.week ? ` ${day.week}요일` : ""}`;
  else if (status.date === dayText(new Date(made))) status.date = dayText(now);
  if (/^\d{1,2}:\d{2}$/.test(str(time))) status.time = str(time);
  else if (!day) status.time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}
/** 콘보방에서 주고받은 그림이 무엇을 그린 것인지. 갤러리에 남은 주문 글에서 가져오고, 알 수 없으면 비워 둔다. */
async function picturesAbout(talks) {
  const about = new Map();
  await Promise.all(talks.filter(({ talk }) => talk.lines.some((l) => l.img)).map(async ({ chat }) => {
    for (const x of list(await api(`/gallery/${encodeURIComponent(chat.id)}`).catch(() => []), 10_000)) if (x?.url && typeof x.prompt === "string" && !UNFIT.test(x.prompt)) about.set(x.url, str(x.prompt.replace(/\s+/g, " "), 160));
  }));
  return about;
}
/** 적힌 때가 지금부터 몇 분쯤 전인지. 알 수 없으면 맨 뒤로 보낸다. */
function minutesAgo(time, status) {
  const age = ageOf(time, dayOf(status.date));
  if (age !== 0) return age === null ? Infinity : age * 1440;
  const [, half, hh, mm] = /(오전|오후)?\s*(\d{1,2}):(\d{2})/.exec(time) ?? [];
  if (!hh) return 0;
  const [h0, m0] = status.time.split(":").map(Number);
  return (h0 * 60 + m0 - ((half ? (Number(hh) % 12) + (half === "오후" ? 12 : 0) : Number(hh)) * 60 + Number(mm)) + 1440) % 1440;
}
/** 먼저 보고 좋아할 것은 그 사람에게 뺏길 때만 쓴다. */
const gladOf = (p) => (p.plant?.glad?.key === p.key ? p.plant.glad : { search: [], notes: [] });
/** 질투 거리를 섞은 휴대폰. 넘겨줄 때만 섞으므로 p는 그대로 남는다. */
function withPlant(p) {
  const { plant } = p;
  const data = structuredClone(p.data);
  if (!plant) return data;
  const blend = (rows, more, max) => [...more, ...rows].map((x) => [minutesAgo(x.time, data.status), x]).sort((a, b) => (a[0] === b[0] ? 0 : a[0] - b[0])).map(([, x]) => x).slice(0, max);
  let thread = data.messages.find((t) => !t.group && t.real === plant.who);
  if (!thread && plant.chat.length) {
    thread = madeThread(plant, data.status.date, p.name);
    data.messages.unshift(thread);
  }
  if (thread) thread.tag = "RIVAL";
  const marked = (rows, tag) => rows.map((x) => ({ ...x, tag })), glad = gladOf(p);
  data.calls = blend(data.calls, marked(plant.calls.map((x) => ({ ...x, name: thread?.name ?? plant.name })), "RIVAL"), 12);
  data.search = blend(data.search, [...marked(plant.search, "RIVAL"), ...marked(glad.search, "GLAD")], 19);
  data.notes = blend(data.notes, [...marked(plant.notes, "RIVAL"), ...marked(glad.notes, "GLAD")], 14);
  return data;
}
/** 이 갈래에서 최근 것 KEEP_MINE개만 남기고 나머지를 지우는 글 */
const oldest = (prefix, key) => Object.fromEntries(Object.entries(saved).filter(([k, x]) => k.startsWith(prefix) && x && k !== key).sort((a, b) => b[1].at - a[1].at).slice(KEEP_MINE - 1).map(([k]) => [k, null]));
const SHOTS_MAX = 6;
/** 그 사람이 지난번에 한 일. 다음에는 다르게 하라고 AI에게 알려 준다. */
const keepPast = (p) => store(() => {
  const key = MINE + p.chatId, mine = saved[key];
  return mine && { [key]: { ...mine, past: [{ key: p.key, text: p.show.recap }, ...list(mine.past, 20)].slice(0, 8) } };
}).catch(() => {});
/** 생김새를 적은 태그만 고쳐 둔다. */
const keepLooks = (p) => store(() => {
  const key = MINE + p.chatId, mine = saved[key];
  return mine && { [key]: { ...mine, data: { ...mine.data, looks: p.data.looks } } };
}).catch(() => {});
const keepMine = (p) => {
  const { messages, photos, calls, ...data } = p.data, key = MINE + p.chatId, was = saved[key]?.owner && saved[key].owner !== p.owner ? null : saved[key];
  return store(() => ({ [key]: { at: p.made, name: p.name, owner: p.owner, card: p.card, names: { ...obj(was?.names), ...Object.fromEntries(messages.filter((t) => t.chat).map((t) => [t.chat, t.name])) }, plant: p.plant ?? was?.plant ?? null, shots: p.shots ?? [], past: was?.past ?? [], data: { ...data, messages: [], photos: [], calls: [] } }, ...oldest(MINE, key) })).catch(() => {});
};

const SHOW = "show:"; // 캐릭터가 내 휴대폰을 넘겨 본 장면. 새로고침해도 남아서 공짜로 다시 본다.
const SHOW_LINES = 24; // 장면에 안 나온 대화방에 남겨 두는 줄 수
const shows = new Map(); // 이번에 연 장면 { 번호: 장면 }. 그리는 중인 사진이 여기에 붙어 있다.
const showsOf = () => Object.entries(saved).filter(([k, x]) => x && k.startsWith(SHOW)).map(([, x]) => shows.get(x.id) ?? x).sort((a, b) => b.at - a.at);
const seenOf = (p) => p.show.steps.slice(0, p.show.seen ?? 0);
/** 저장할 모양. 대화방마다 장면에 나온 데까지만 남기고 앞쪽은 잘라 낸다. */
function packShow(p) {
  const cuts = p.data.messages.map((t, i) => Math.max(0, Math.min(t.lines.length - SHOW_LINES, ...p.show.steps.filter((s) => s.open === "chat" && s.i === i).map((s) => s.at - 8))));
  const x = JSON.parse(JSON.stringify({ ...p, taker: { ...p.taker, card: null } }, (key, v) => (key === "job" ? undefined : v)));
  x.data.messages.forEach((t, i) => t.lines.splice(0, cuts[i]));
  for (const s of x.show.steps) if (s.open === "chat") s.at -= cuts[s.i];
  return x;
}
/** 이미 저장된 장면을 고친다. 그사이 지웠으면 되살리지 않는다. */
const saveShow = (p) => store(() => saved[SHOW + p.id] && { [SHOW + p.id]: packShow(p) }).catch(() => {});
/** 저장해 둔 장면을 다시 쓸 수 있게 한다. 한 사진을 보내고 깔고 올린 것은 같은 사진으로 다시 묶는다. */
function wakeShow(x) {
  if (shows.has(x.id)) return shows.get(x.id);
  const p = structuredClone(x);
  p.taker = [...room.people, ...room.npcs].find((y) => y.key === p.key) ?? p.taker;
  let pic = null;
  for (const { deed } of p.show.steps) if (deed?.pic) pic = deed.pic = deed.what === "shot" || !pic ? deed.pic : pic;
  shows.set(p.id, p);
  return p;
}

const AFTER = "after:"; // 내 휴대폰에서 본 것. 그 사람의 휴대폰을 새로 집어 들 때 한 번 쓰고 지운다.
const afterOf = (chatIds, key) => Object.entries(saved).filter(([k, x]) => x && k.startsWith(AFTER) && x.key === key && chatIds.includes(x.chatId)).sort((a, b) => b[1].at - a[1].at)[0];
/** 캐릭터가 내 메모장에 적어 둔 것 */
const noteOf = ({ text, tr }, time) => ({ title: text.split("\n")[0].slice(0, 40), body: text, tr, titleTr: "", time, locked: false });
/** 캐릭터가 내 휴대폰으로 찍어서 앨범에 남은 사진 */
const photoOf = (by, { img, caption }) => ({ at: Date.now(), scene: "", kind: "", note: `${josa(by, "이", "가")} 내 휴대폰으로 찍은 둘의 사진`, about: caption, tone: cleanTone([], caption), caption: "", tr: "", time: "", trash: false, album: "", from: "", img, draw: "", who: [] });
const wallBy = (by, { img, caption }) => ({ img, hide: false, shot: null, with: null, why: `${caption} (${josa(by, "이", "가")} 이 휴대폰으로 찍어 깔아 둔 둘의 사진)` });
/** 캐릭터(by)가 한 일을 휴대폰에 남긴다. put은 대화방에 내 이름으로 말을 넣는 법이다. */
function leave(data, by, deed, put) {
  const { what, to, text, tr, pic } = deed, t = data.messages[to];
  ({
    rename() {
      for (const c of data.calls) if (c.name === t.name) c.name = text;
      t.name = text;
    },
    block() { t.blocked = true; },
    reply() { put({ text, tr }); },
    shot() {
      data.photos.push({ ...photoOf(by, pic), time: "방금" });
      if (!t) return;
      put({ pic });
      if (text) put({ text, tr });
    },
    wall() { data.device.wallpaper = { ...data.device.wallpaper, ...wallBy(by, pic) }; },
    post() { data.posted = { pic, text, tr, said: deed.answer }; },
    search() { data.search.unshift({ q: text, tr, time: "방금" }); },
    note() { data.notes.unshift(noteOf(deed, "방금")); },
    call() { data.calls.unshift({ name: t.name, kind: deed.in ? "in" : "out", time: "방금", length: "" }); },
  })[what]();
}
/** 캐릭터가 여기까지(steps) 보고 돌려준 내 휴대폰. 그사이 온 연락과 저지른 일이 모두 남아 있다. */
function leftBy(p, steps) {
  const data = structuredClone(p.data);
  const add = (to, l) => {
    const t = data.messages[to];
    t.lines.push({ who: "", tr: "", deleted: false, time: "방금", day: t.lines.at(-1)?.day ? data.status.date : "", ...l });
    t.time = "방금";
  };
  steps.forEach(({ open, i, ring, deed }, k) => {
    const looking = open === "chat" ? i : -1;
    if (looking >= 0) data.messages[looking].unread = 0;
    if (ring?.call) {
      if (!steps[k + 1]?.deed?.in) data.calls.unshift({ name: data.messages[ring.from].name, kind: "missed", time: "방금", length: "" });
    } else if (ring) {
      add(ring.from, { me: false, who: ring.who, text: ring.text, tr: ring.tr });
      if (ring.from !== looking) data.messages[ring.from].unread += 1;
    }
    if (!deed) return;
    leave(data, p.taker.name, deed, (l) => add(deed.to, { me: true, text: "", ...l }));
    if (["reply", "shot"].includes(deed.what) && deed.to >= 0) for (const l of deed.answer) add(deed.to, l);
  });
  data.messages.sort((a, b) => Number(b.time === "방금") - Number(a.time === "방금")); // 방금 말이 오간 방이 위로 온다.
  return data;
}
/** 입력창에 넣은 장면은 있었던 일이 된다. 바꿔 놓은 이름은 내 휴대폰에, 본 것은 그 사람에게 남는다. */
function keepScene(p, steps, text, secret) {
  store(() => {
    const key = MINE + p.chatId, after = `${AFTER}${p.chatId}|${p.key}`;
    const mine = saved[key]?.at === p.made && structuredClone(saved[key]); // 그사이 새로 지어낸 휴대폰은 건드리지 않는다.
    for (const { deed } of mine ? steps : []) {
      if (deed?.what === "note") mine.data.notes = [noteOf(deed, ""), ...mine.data.notes.filter((x) => x.body !== deed.text)].slice(0, 14);
      if (deed?.what === "search") mine.data.search = [{ q: deed.text, tr: deed.tr, time: "" }, ...mine.data.search.filter((x) => x.q !== deed.text)].slice(0, 19);
      if (deed?.what !== "rename") continue;
      const t = p.data.messages[deed.to];
      if (t.chat) mine.names[t.chat] = deed.text;
      else if (mine.plant?.who === t.real) mine.plant.name = deed.text;
      else for (const x of list(mine.data.made, 20)) if (x.who === t.real) x.name = deed.text;
    }
    if (mine) {
      const pics = picsOf({ show: { steps } }).filter((x) => x.img), had = list(mine.shots, 20);
      mine.shots = [...pics.filter((x) => !had.some((y) => y.img === x.img)).map((x) => ({ img: x.img, caption: x.caption, by: p.taker.name, key: p.key, at: Date.now() })).reverse(), ...had].slice(0, SHOTS_MAX);
      const wall = steps.find(({ deed }) => deed?.what === "wall" && deed.pic.img)?.deed.pic;
      if (wall) mine.data.device.wallpaper = { ...mine.data.device.wallpaper, ...wallBy(p.taker.name, wall) };
    }
    return { ...(mine && { [key]: mine }), [after]: { at: Date.now(), chatId: p.chatId, key: p.key, text: text.replace(/^\*|\*$/g, ""), secret }, ...oldest(AFTER, after) };
  }).catch(() => {});
}

/** 내 휴대폰을 꺼낸다. 지어낸 것이 모자라면 AI를 한 번 부른다. from은 다시 지어내 달라고 한 휴대폰이고, only가 "plant"면 질투 거리만, "kit"이면 앱과 배경화면만 새로 짓는다. */
async function makeMine(from = null, only = "") {
  if (making) return;
  const here = room;
  const card = here.people.find((p) => p.key === pick.key);
  const name = card?.name ?? (pick.key === "*" ? pick.other.trim() : pick.key.slice(1));
  if (!name) return showStart("누구에게 뺏기는지 이름을 써 주세요.");
  const key = card ? pick.key : `*${name}`;
  const taker = card ?? here.npcs.find((p) => p.key === key) ?? { key, name, card: null, avatar: "" };
  const connectionId = writerId(here);
  if (!connectionId) return showStart("방에 정해 둔 연결이 없어요. 글을 쓸 AI 연결을 골라 주세요.");
  const model = settings.myModel ?? "";
  const back = from ? (text) => showPack(from, text) : showStart;
  const names = obj(mineOf(here)?.names);
  const same = only === "kit" ? { ...from.data, kit: false, device: { ...from.data.device, wallpaper: { tone: from.data.device.wallpaper.tone, img: "", why: "", draw: "", who: [], hide: false } } } : from?.data;
  const old = only ? { at: from.made, card: from.card, data: same, plant: only === "kit" && from.plant, shots: from.shots, names: { ...names, ...Object.fromEntries(from.data.messages.map((t) => [t.chat, t.name])) } } : !from && oldMine(here);
  const rival = rivalOf(here, key);
  const had = rival && old?.plant?.mark === markOf(rival) && old.plant;
  const job = beginJob({ connectionId, here, model: model || old?.data?.device.model, title: "내 휴대폰", text: "내 휴대폰을 챙기는 중이에요", lines: ["주머니를 뒤지는 중…", "화면을 켜는 중…", "검색 기록을 떠올리는 중…", rival ? "수상한 흔적을 남기는 중…" : "메모를 정리하는 중…", "조금만 더…"], back });
  try {
    const talks = (await Promise.all(shownRooms(here).map(async (chat) => ({ chat, talk: await readConvo(here, chat, null) })))).filter((x) => x.talk.lines.length);
    const about = await picturesAbout(talks);
    let pack = old ? structuredClone({ at: old.at, card: old.card, names: obj(old.names), shots: list(old.shots, SHOTS_MAX), data: old.data }) : null;
    let plant = had ? structuredClone(had) : null;
    if (pack) {
      setClock(pack.data.status, here, pack.at);
      if (model) pack.data.device.model = model;
    }
    const base = await storyOf(here, key, name);
    const want = wantMade(here, base, taker, rival, pack);
    const sow = rival && !plant, kit = !pack?.data.kit;
    if (!pack || sow || want.length || kit) {
      const threads = myThreads(here, taker, talks, dayText(new Date()), pack?.names);
      const log = base.talk ? "" : await recentLog(base, 6000).catch(() => "");
      const more = [sow && [PLANT_RULES, PLANT_SHAPE], want.length && [MADE_RULES, MADE_SHAPE], kit && [KIT_RULES, KIT_SHAPE]].filter(Boolean);
      const shapes = more.map(([, shape]) => shape).join(",");
      const system = [pack ? ADD_SYSTEM : MINE_SYSTEM, ...more.map(([rules]) => rules), shapes && (pack ? `{${shapes}}` : `Add to the same JSON object: ${shapes}`)].filter(Boolean).join("\n\n");
      const has = Boolean(rival?.name) && (threads.some((t) => !t.group && t.real === rival.name) || list(pack?.data.made, 20).some((x) => x.who === rival.name && x.chat.length));
      const told = sow ? await aboutRival(here, rival) : "";
      if (job.stopped) return;
      const raw = obj(parseLoose(await ask(connectionId, minePrompt({ base, here, taker, threads, log, memory: (max) => memoryOf(base, here.me.name, max), scene: sceneOf(base, here.me.name), model, rival: sow && { ...rival, has, about: told }, want, old: pack?.data, system }), { system, max: 24_000 })));
      if (sow) {
        try {
          plant = cleanPlant(raw.plant ?? (pack && more.length === 1 ? raw : null), rival, has, key);
        } catch (e) {
          if (pack && more.length === 1) throw e;
          marinara.log.warn(e); // 나머지는 왔으니 버리지 않는다. 훑어보는 화면에서 질투 거리만 다시 부를 수 있다.
        }
      }
      if (!pack) {
        const data = cleanPhone({ device: raw.device, setup: { ...obj(raw.setup), lock: "none", home: "tidy" }, status: raw.status, search: raw.search, notes: list(raw.notes, 8).map((n) => ({ ...obj(n), locked: false })) }, model, []);
        pack = { at: Date.now(), data, names: Object.fromEntries(talks.map(({ chat }, i) => [chat.id, str(obj(raw.names)[`c${i + 1}`], 40)]).filter(([, n]) => n)) };
        pack.shots = list((from ?? mineOf(here))?.shots, SHOTS_MAX);
        if (from) Object.assign(pack.names, names); // 고쳐 둔 이름은 그대로 둔다.
        const left = from?.data.device.wallpaper;
        if (left?.img && !left.shot) pack.data.device.wallpaper = left; // 캐릭터가 찍어 깔아 둔 사진도 그대로 둔다.
      }
      if (kit && !addKit(pack.data, raw.kit ?? (more.length === 1 ? raw : null), base) && only === "kit") throw new Error("AI가 앱을 빼먹고 답했어요");
      if (kit) pack.card = myMark(here);
      if (want.length) pack.data.made = [...list(pack.data.made, 20), ...cleanMade(raw.made, want)].slice(-20);
    }
    if (job.stopped) return;
    const p = { id: uid(), chatId: here.chatId, key, name: here.me.name, owner: ownerOf(here), card: pack.card, made: pack.at, mine: true, taker, heat: rival?.heat ?? "", plant, shots: pack.shots, data: myPhone(here, taker, talks, pack, about) };
    void keepMine(p);
    if (settings.myPaint && hasArt()) drawWall(p, here);
    deliver(job, p, "내 휴대폰을 다 챙겼어요");
  } catch (e) {
    jobFailed(job, e, { plant: "질투 거리를 지어내지 못했어요", kit: "앱과 배경화면을 지어내지 못했어요" }[only] ?? "내 휴대폰을 꺼내지 못했어요", back);
  } finally {
    job.done();
    showJob();
  }
}

/** 넘겨주기 전에 훑어보는 화면. 여기서 지우거나 고친 것은 다음에도 그대로다. */
function showPack(p, message = "") {
  stopClock();
  if (ready?.peek === p) {
    ready = null;
    hideNotice();
  }
  pickOwner(p, p.taker.name);
  peek = null;
  ui = null;
  topTitle.textContent = p.data.device.model === "letters" ? "내 편지함" : "내 휴대폰";
  topActions.replaceChildren(lookButton(), topButton("처음으로", () => showStart()), topButton("닫기", close));
  const { data, taker } = p;
  const keep = () => void keepMine(p);
  const bin = (items, x, label) => h("button", { class: "pp-bin", "aria-label": `${label} 지우기`, onclick: () => { items.splice(items.indexOf(x), 1); keep(); draw(); } }, line("cross"));
  const body = h("div", { class: "pp-pack" });
  /** 그림을 누르면 내 휴대폰에서 크게 열고, 뒤로 가면 보던 데로 돌아온다. */
  const see = (img, name) => img && { ...zoomOf(img, name), onclick: (e) => {
    const box = () => stage.querySelector(".pp-start"), { scrollTop } = box();
    e.stopPropagation();
    browseMine(p);
    zoom(img, () => { showPack(p); box().scrollTop = scrollTop; });
  } };
  /** 지어낸 질투 거리. 하나씩 지울 수 있고, 이것만 새로 지어낼 수도 있다. */
  const planted = () => {
    const { plant } = p;
    if (!p.heat) return [];
    const again = h("button", { class: "pp-top-btn pp-spread", onclick: () => void makeMine(p, "plant") }, `질투 거리만 ${plant ? "새로" : "다시"} 지어내기 (AI 1번)`);
    if (!plant) return [h("h3", {}, "질투 거리"), h("p", { class: "pp-note" }, "AI가 질투 거리를 빼먹었어요. 나머지는 그대로 있어요."), again];
    const one = (items, x, title, sub) => h("div", { class: "pp-pack-row" }, h("span", {}, h("b", {}, title), sub && h("small", { class: "pp-pack-body" }, sub)), bin(items, x, title));
    const said = plant.chat.slice(-3).map((l) => `${l.me ? "나" : plant.who}: ${l.text}`).join("\n");
    const glad = gladOf(p);
    return [
      ...(glad.search.length + glad.notes.length ? [h("h3", {}, `${josa(p.taker.name, "이", "가")} 보면 좋아할 것`), h("div", { class: "pp-pack-list" },
        glad.search.map((x) => one(glad.search, x, x.q, ["검색", x.time].filter(Boolean).join(" · "))),
        glad.notes.map((x) => one(glad.notes, x, x.title, x.body.replace(/^\s*\[[ xX]\]\s*/gm, "· "))))] : []),
      h("h3", {}, `질투 거리 · ${plant.who} (${HEATS.find(([value]) => value === plant.heat)?.[1]})`),
      h("div", { class: "pp-pack-list" },
        !data.messages.some((t) => !t.group && t.real === plant.who) && h("label", { class: "pp-pack-row" }, face({ name: plant.who, avatar: plant.avatar }, "pp-ava"), h("span", {}, h("small", {}, plant.who), h("input", { class: "pp-pack-name", type: "text", maxlength: "40", value: plant.name, "aria-label": `${josa(plant.who, "을", "를")} 저장한 이름`, onchange: (e) => { plant.name = e.target.value.trim() || plant.who; e.target.value = plant.name; keep(); } })), h("i", { class: "pp-bin", "aria-hidden": "true" }, line("pen"))),
        plant.chat.length > 0 && h("div", { class: "pp-pack-row" }, h("span", {}, h("b", {}, `나눈 대화 ${plant.chat.length}줄`), h("small", { class: "pp-pack-body" }, said)), h("button", { class: "pp-bin", "aria-label": "나눈 대화 지우기", onclick: () => { plant.chat = []; keep(); draw(); } }, line("cross"))),
        plant.calls.map((x) => one(plant.calls, x, (data.device.model === "letters" ? { out: "찾아감", in: "찾아옴", missed: "만나지 않음" } : { out: "건 전화", in: "받은 전화", missed: "부재중 전화" })[x.kind], [x.time, x.length].filter(Boolean).join(" · "))),
        plant.search.map((x) => one(plant.search, x, x.q, ["검색", x.time].filter(Boolean).join(" · "))),
        plant.notes.map((x) => one(plant.notes, x, x.title, x.body.replace(/^\s*\[[ xX]\]\s*/gm, "· ")))),
      again,
    ];
  };
  const madeOf = (t) => data.made.find((x) => x.who === t.real) ?? {};
  const cut = (label, drop) => h("button", { class: "pp-bin", "aria-label": `${label} 지우기`, onclick: () => { drop(); keep(); draw(); } }, line("cross"));
  /** 배경화면과 앱. 내 페르소나를 보고 정한 것이다. */
  const kit = () => {
    const wall = data.device.wallpaper, pic = walls.get(p.id);
    const state = pic?.job ? "그림을 그리는 중이에요" : pic?.error ? `그리지 못했어요. ${pic.error}` : "";
    const paintIt = !wall.img && wall.shot && !pic?.job && hasArt() && h("button", { class: "pp-take-again", onclick: (e) => { e.preventDefault(); drawWall(p); } }, "그림으로 뽑기 (그림 AI 1번)");
    const apps = [
      ...Object.entries(APP_ROWS).map(([app, rows]) => ({ name: app === "web" ? "방문 기록" : labelOf(app, data), rows: rows(data), drop: () => Object.assign(data, { [app]: BARE[app] }) })),
      ...data.extra.map((x) => ({ name: x.app, rows: extraRows(x), drop: () => data.extra.splice(data.extra.indexOf(x), 1) })),
    ].filter((x) => x.rows.length);
    return [
      h("h3", {}, `내 ${myThing(p)}`),
      h("div", { class: "pp-pack-list" },
        data.device.model !== "letters" && h("div", { class: "pp-pack-row" }, photoOn(h("span", { class: "pp-pack-pic pp-pack-wall", ...see(wall.img, "배경화면") }), wall, true), h("span", {}, h("b", {}, "배경화면"), h("small", { class: "pp-pack-why" }, [wall.why, state].filter(Boolean).join("\n") || "단색이에요"), paintIt),
          wall.img && cut("배경화면", () => Object.assign(wall, { img: "", why: "", shot: null }))),
        apps.map((x) => h("div", { class: "pp-pack-row" }, h("span", {}, h("b", {}, x.name), h("small", { class: "pp-pack-body" }, x.rows.slice(0, 3).map(([title]) => title).join("\n"))), cut(x.name, x.drop)))),
      h("div", { class: "pp-pack-two" },
        h("button", { class: "pp-top-btn", onclick: () => browseMine(p) }, "직접 둘러보기"),
        h("button", { class: "pp-top-btn", onclick: () => void makeMine(p, "kit") }, data.device.model === "letters" ? "담긴 물건만 새로 (AI 1번)" : "앱과 배경화면만 새로 (AI 1번)")),
    ];
  };
  /** 지난번에 캐릭터가 찍어 둔 것 */
  const left = () => (p.shots.length ? [h("h3", {}, "지난번에 찍힌 사진"), h("div", { class: "pp-pack-list" }, p.shots.map((x) =>
    h("div", { class: "pp-pack-row" }, h("span", { class: "pp-pack-pic", ...see(x.img, x.caption), vars: { "background-image": photoUrl(x.img, true) } }), h("span", {}, h("b", {}, x.caption), h("small", { class: "pp-pack-body" }, `${josa(x.by, "이", "가")} 찍은 사진`)),
      cut(x.caption, () => { p.shots.splice(p.shots.indexOf(x), 1); data.photos = data.photos.filter((y) => y.img !== x.img); }))))] : []);
  onWalls = (done) => { if (done.id === p.id && body.isConnected) draw(); };
  const draw = () => body.replaceChildren(
    ...kit(),
    ...planted(),
    ...(data.messages.length ? [h("h3", {}, "저장해 둔 이름"), h("div", { class: "pp-pack-list" }, data.messages.map((t) => h("label", { class: "pp-pack-row" },
      t.group ? avatar(t.title, false, true) : face({ name: t.real, avatar: t.face }, "pp-ava"),
      h("span", {}, h("small", {}, t.group ? t.cast : t.real), h("input", { class: "pp-pack-name", type: "text", maxlength: "40", value: t.name, "aria-label": `${t.group ? t.title : josa(t.real, "을", "를")} 저장한 이름`, onchange: (e) => { const call = t.name; t.name = e.target.value.trim() || (t.group ? t.title : t.real); e.target.value = t.name; for (const c of data.calls) if (c.name === call) c.name = t.name; if (t.made) madeOf(t).name = t.name; keep(); } }), t.made && h("small", { class: "pp-pack-body" }, `지어낸 문자 ${t.lines.length}줄\n${t.lines.slice(-2).map((l) => `${l.me ? "나" : t.real}: ${l.text}`).join("\n")}`)),
      t.made ? h("button", { class: "pp-bin", "aria-label": `${josa(t.real, "과", "와")} 나눈 지어낸 문자 지우기`, onclick: (e) => { e.preventDefault(); madeOf(t).chat = []; data.messages.splice(data.messages.indexOf(t), 1); keep(); draw(); } }, line("cross")) : h("i", { class: "pp-bin", "aria-hidden": "true" }, line("pen")))))] : []),
    ...left(),
    h("h3", {}, `검색 기록 ${data.search.length}개`),
    h("div", { class: "pp-pack-list" }, data.search.map((x) => h("div", { class: "pp-pack-row" }, h("span", {}, h("b", {}, x.q), x.time && h("small", {}, x.time)), bin(data.search, x, x.q)))),
    h("h3", {}, `메모 ${data.notes.length}개`),
    h("div", { class: "pp-pack-list" }, data.notes.map((n) => h("div", { class: "pp-pack-row" }, h("span", {}, h("b", {}, n.title), n.body && h("small", { class: "pp-pack-body" }, n.body.replace(/^\s*\[[ xX]\]\s*/gm, "· "))), bin(data.notes, n, n.title)))),
  );
  draw();
  const chats = data.messages.filter((t) => !t.made).length;
  const real = [chats && `대화방 ${chats}개`, data.photos.length && `사진 ${data.photos.length}장`, data.calls.length && `통화 ${data.calls.length}개`].filter(Boolean).join(", ");
  stage.replaceChildren(h("div", { class: "pp-start" },
    h("h2", {}, "뺏기기 전에 지울 게 있나요?"),
    h("p", { class: "pp-note" }, `${real ? `${josa(real, "은", "는")} 진짜 기록이에요. ` : ""}아래는 지어낸 것이라 마음에 안 들면 지우거나 고쳐도 돼요.`),
    message && h("p", { class: "pp-error", role: "alert" }, message),
    body,
    h("button", { class: "pp-go pp-go-stay", "data-label": `${taker.name}에게 뺏기기`, onclick: () => void giveMine(p) }, `${taker.name}에게 뺏기기`),
    h("p", { class: "pp-note" }, settings.meddle && settings.selfie && hasArt() && data.device.model !== "letters" ? "글 AI를 한 번 불러요. 둘이 사진을 찍는 장면이 나오면 그림 AI도 한두 번 불러요." : "AI를 한 번 불러요."),
    h("button", { class: "pp-top-btn pp-spread", onclick: () => void makeMine(p) }, "모두 새로 지어내기 (AI 1번)")));
  showJob();
}

const OPENS = { ...Object.fromEntries(Object.keys(APP_ROWS).map((app) => [app, [app === "web" ? "search" : app]])), app: ["extra"], home: [], messages: ["messages"], calls: ["calls"], search: ["search"], photos: ["photos"], notes: ["notes"], chat: ["messages", "thread"], photo: ["photos", "photo"], note: ["notes", "note"] };
const WAYS = { soothe: ["달래 주기", "달래 주자"], tease: ["놀리기", "놀리자"], dodge: ["모르는 척", "모르는 척하자"] }; // 물어 왔을 때 내가 하는 일 [단추, 글]
/** 둘이 찍은 사진 한 장. shot의 owner는 가져간 사람이고 lead는 나다. 장면을 빼먹고 왔으면 흔한 셀카로 채운다. */
function cleanPic(v) {
  const x = obj(v), caption = str(x.caption, 40) || "둘이 붙어서 찍은 사진";
  return {
    caption, img: "", error: "", job: null, tone: cleanTone([], caption), looks: decent(x.looks, 400),
    shot: {
      shape: oneOf(x.shape, Object.keys(SHAPES), "square"), scene: decent(x.scene, 500) || "selfie, upper body, outstretched arm, indoors",
      owner: shotPart(x.taker) ?? { does: "source#arm around shoulder, looking at viewer, smirk", wears: "", at: [0.35, 0.5] },
      lead: shotPart(x.owner) ?? { does: "target#arm around shoulder, looking at viewer, surprised", wears: "", at: [0.65, 0.5] },
    },
  };
}
/** AI가 정한 장면에서 휴대폰에 없는 것을 열거나 아무 일도 없는 장면을 뺀다. 장면이 나아가면서 늘어나는 말과 차단한 사람도 같이 센다. */
function cleanShow(raw, data, can, name) {
  const saidOf = (v) => { const x = obj(v), { text, tr } = spoken(x.say, x.tr, 400); return { act: str(x.act, 300), say: bare(text), tr, mind: bare(str(x.mind, 160)) }; };
  /** 도로 뺏겼을 때 하는 말. 뺏길 때마다 다르게 하려고 여러 개를 둔다. */
  const lostOf = (v) => {
    const rows = (Array.isArray(v) ? v : [v]).slice(0, 4).map(saidOf).filter((x) => x.act || x.say);
    return rows.length ? rows : [{ ...saidOf(null), act: `${josa(name, "이", "가")} 휴대폰을 쥔 손에서 눈을 떼지 않았다.` }];
  };
  /** 얼른 뺏으려 할 때. 처음은 막는 말, keep은 다시 들고 보는 말이다. */
  const grabOf = (v) => {
    const or = (said, act) => (said.act || said.say ? said : { ...said, act: `${josa(name, "이", "가")} ${act}` });
    return { ...or(saidOf(v), "휴대폰을 놓아주지 않았다."), keep: or(saidOf(obj(v).keep), "다시 화면을 내려다보았다.") };
  };
  const lists = { messages: data.messages, calls: data.calls, search: data.search, photos: data.photos, notes: data.notes, chat: data.messages, photo: data.photos, note: data.notes, home: [0], app: data.extra, ...Object.fromEntries(Object.entries(APP_ROWS).map(([app, rows]) => [app, rows(data)])) };
  const size = data.messages.map((t) => t.lines.length), blocked = new Set();
  const chatAt = (v) => { const i = Number(/\d+/.exec(str(v))?.[0]) - 1; return data.messages[i] && !blocked.has(i) ? i : -1; };
  const left = { ring: 2, ask: 2, reply: 6, call: 1, shot: 2, wall: 1, post: 1, search: 1, note: 1, rename: 1, block: 1 };
  const logged = { calls: 0, search: 0, note: 0 }; // 장면이 나아가며 맨 위에 새로 쌓인 줄의 수
  let pic = null; // 마지막으로 찍은 사진
  const answers = (v, max, who, me = false) => (Array.isArray(v) ? v : [v]).map((a) => (typeof a === "string" ? { text: a } : obj(a))).filter((a) => str(a.text)).slice(0, max).map((a) => ({ ...spoken(a.text, a.tr, 300), me: me && a.me === true, who: who(a) }));
  /** 캐릭터가 휴대폰에 하는 일. 할 수 없는 일이면 null이다. */
  const deedOf = (d) => {
    const { what } = d;
    if (!can.meddle || ["ring", "ask"].includes(what) || !left[what] || (["shot", "wall", "post"].includes(what) && !can.shot)) return null;
    const to = chatAt(d.to), t = data.messages[to], said = spoken(d.text, d.tr, 300);
    const who = (a) => (t?.group ? str(a.who, 40) || t.cast.split(", ")[0] : t?.real);
    if (what === "wall") return pic && { what, to: -1, pic, text: "", tr: "" };
    if (what === "post") return pic && { what, to: -1, pic, ...said, answer: answers(d.answer, 6, (a) => str(a.who, 40) || "친구") };
    if (what === "search" || what === "note") return said.text && data[what === "note" ? "notes" : what].length ? { what, to: -1, ...said } : null;
    if (what === "shot") {
      const sent = t && !t.lead;
      return { what, to: sent ? to : -1, pic: cleanPic(d.photo), ...said, then: saidOf(d.then), answer: sent ? answers(d.answer, 2, who) : [] };
    }
    if (!t || (what !== "rename" && t.lead) || (what === "call" && t.group)) return null;
    if (what === "block") return { what, to, ...said };
    if (what === "rename") return str(d.text) && str(d.text) !== t.name ? { what, to, text: str(d.text, 40), tr: "" } : null;
    if (what === "reply") return str(d.text) ? { what, to, ...said, answer: answers(d.answer, 2, who) } : null;
    const talk = answers(d.answer, 10, who, true);
    return talk.length ? { what, to, in: Boolean(prev?.ring?.call && prev.ring.from === to), text: "", tr: "", answer: talk } : null;
  };
  // 좋은 장면이 먼저다. 순서를 어긴 답이면 좋은 장면을 앞으로 옮긴다.
  let rows = list(obj(raw).steps, 30).map(obj);
  const sour = (x) => { const [, what = "", n] = /^\s*([a-z]+)(\d*)/i.exec(str(x.open)) ?? []; return lists[what.toLowerCase()]?.[(n || x.at) - 1]?.tag === "RIVAL"; };
  const good = (x) => x.mood === "good" && !sour(x) && !str(obj(x.ring).text) && !obj(x.ring).call && !obj(x.do).what;
  if (rows.length && !good(rows[0])) rows = [...rows.filter(good), ...rows.filter((x) => !good(x))];
  const turn = rows.findIndex((x) => !good(x)), rival = data.messages.some((t) => t.tag === "RIVAL");
  let prev = null;
  const steps = rows.map((s, k) => {
    const x = obj(s), step = saidOf(x), d = obj(x.do), b = obj(x.ring);
    const deed = deedOf(d);
    // 답장에 돌아온 말을 새 연락으로 적어 보냈으면 앞의 답장에 붙인다.
    const late = !deed && ["reply", "shot"].includes(prev?.deed?.what) && prev.deed.to >= 0 && !prev.deed.answer.length && str(b.text) && chatAt(b.from) === prev.deed.to;
    if (late) {
      prev.deed.answer.push({ ...spoken(b.text, b.tr, 300), me: false, who: str(b.who, 40) || data.messages[prev.i].real });
      size[prev.i] += 1;
    }
    const from = !deed && !late && can.ring && left.ring ? chatAt(b.from) : -1, caller = data.messages[from];
    const call = b.call === true && !str(b.text) && !caller?.group;
    const bell = caller && !caller.lead && (call || str(b.text)) ? { from, call, ...(call ? { text: "", tr: "" } : spoken(b.text, b.tr, 300)), who: caller.group ? str(b.who, 40) || caller.cast.split(", ")[0] : caller.real, grab: grabOf(b.grab) } : null;
    if ((d.what && !deed) || ((b.text || b.call) && !bell && !late)) return null; // 일어나지 않을 일을 말하는 장면은 뺀다.
    const [, what = "", n] = /^\s*(home|messages|chat|calls|search|photos|photo|notes|note|videos|music|sns|web|calendar|pay|alarms|places|voice|app)\s*(\d*)/i.exec(str(x.open)) ?? [];
    let open = what.toLowerCase(), i = { chat: 1, photo: 1, note: 1, app: 1 }[open] ? Number(n) - 1 : -1, at = Math.round(Number(x.at)) - 1;
    const glad = turn < 0 || k < turn;
    if (glad && rival && open === "messages" && data.messages[at]) [open, i, at] = ["chat", at, -1]; // 목록에는 질투할 사람이 먼저 보인다.
    if (open === "home" && !data.home) open = "";
    if (late) [open, i, at] = ["chat", prev.i, -1];
    if (deed) [open, i, at] = ["call", "post"].includes(deed.what) && prev ? [prev.open, prev.i, -1] : deed.to >= 0 && deed.what !== "call" ? ["chat", deed.to, -1] : [{ search: "search", note: "notes" }[deed.what] ?? "home", -1, -1];
    if (bell && prev) [open, i, at] = [prev.open, prev.i, -1]; // 연락은 보고 있던 화면 위로 온다.
    if (!lists[open]?.length || (["chat", "photo", "note", "app"].includes(open) && !lists[open][i])) return null;
    const inside = open === "app" ? extraRows(lists.app[i]) : APP_ROWS[open] ? lists[open] : null;
    const ref = open === "note" ? lists.note[i].title : open === "search" && !deed ? lists.search[at]?.q : inside ? inside[at]?.[0] : ""; // 나중에 줄이 밀려도 무엇을 봤는지 남는다.
    const ways = Object.entries(WAYS).map(([way]) => [way, saidOf(obj(x.ask)[way])]).filter(([, v]) => v.act || v.say);
    const ask = !deed && !bell && !glad && left.ask && ways.length > 1 ? Object.fromEntries(ways) : null;
    if (ask) left.ask -= 1;
    if (open === "note") i += logged.note;
    if (bell && !step.act && !step.say) step.act = "화면을 넘기던 손이 멈췄다.";
    if (!deed && !step.act && !step.say) return null;
    if (bell) {
      left.ring -= 1;
      if (!bell.call) size[bell.from] += 1;
      if (!bell.call && open === "chat" && i === bell.from) at = size[i] - 1;
    } else if (deed) {
      left[deed.what] -= 1;
      if (deed.what === "block") blocked.add(i);
      if (deed.what === "shot") pic = deed.pic;
      if (deed.what === "call") logged.calls += 1;
      if (["search", "note"].includes(deed.what)) {
        at = deed.what === "search" ? 0 : -1;
        logged[deed.what] += 1;
      }
      if (deed.to >= 0 && ["reply", "shot"].includes(deed.what)) {
        at = size[i];
        size[i] += (deed.text ? 1 : 0) + (deed.what === "shot" ? 1 : 0) + deed.answer.length;
      }
    } else if (open === "chat") at = at >= 0 && at < size[i] ? at : size[i] - 1;
    else if (!(inside ?? (["messages", "calls", "search"].includes(open) ? lists[open] : []))[at]) at = -1;
    else at += logged[open] ?? 0;
    prev = { ...step, open, i, at, glad, ...(ref && { ref }), ...(ask && { ask }), ...(bell && { ring: bell }), ...(deed && { deed }) };
    return prev;
  }).filter(Boolean);
  if (!steps.length) throw new Error("AI가 장면을 보내지 않았어요");
  const inner = obj(obj(raw).inner), did = [...new Set(steps.map((s) => s.deed?.what).filter(Boolean))];
  const recap = [did.join(", ") || "only looked and talked", str(inner.mask, 120)].filter(Boolean).join("; ");
  return { steps, recap, end: { ...saidOf(obj(raw).end), secret: obj(obj(raw).end).secret === true }, early: lostOf(obj(raw).early), back: lostOf(obj(raw).back) };
}
const picsOf = (p) => p.show.steps.filter((s) => s.deed?.what === "shot").map((s) => s.deed.pic);
const shooting = new Set();
/** 캐릭터가 찍은 둘의 사진을 그린다. 생김새는 두 사람의 카드에서 온다. 다 되면 보고 있던 화면에도 나타난다. */
function develop(p, pic, here = room, who = p.taker) {
  if (pic.img || pic.job) return pic.job;
  const stop = new AbortController();
  shooting.add(stop);
  pic.error = "";
  // 카드에서 옮겨 적은 생김새는 다음에 같은 사람이 찍을 때 또 쓴다.
  const old = obj(p.data.looks);
  if (old.by !== who.key) p.data.looks = { owner: who.card ? "" : pic.looks, lead: old.lead || "", from: ["", old.from?.[1]], by: who.key };
  const stand = { key: who.key, name: who.name, data: { looks: p.data.looks }, keep: () => void keepLooks(p) };
  pic.job = drawPicture(here, stand, pic, stop.signal).then((img) => {
    if (!img) throw new Error("그림 주소가 오지 않았어요");
    pic.img = img;
  }).catch((e) => {
    pic.error = e.message || "알 수 없는 문제예요";
    marinara.log.warn(e);
  }).finally(() => {
    pic.job = null;
    shooting.delete(stop);
    if (!p.show) return;
    void saveShow(p);
    if (ui && peek?.show === p.show) ui.onPic?.(pic);
  });
  return pic.job;
}
const walls = new Map(); // 그리는 중이거나 못 그린 내 배경화면 { 휴대폰 번호: 그림 }
/** 내 배경화면을 그린다. 무엇을 그릴지는 페르소나를 보고 이미 정해 두었다. */
function drawWall(p, here = room) {
  const wall = p.data.device.wallpaper;
  if (!wall.shot || wall.img || walls.get(p.id)?.job) return;
  const pic = { shot: wall.shot, img: "", error: "", job: null, looks: "" };
  const found = [...here.people, ...here.npcs].find((x) => x.key === wall.with?.key);
  walls.set(p.id, pic);
  void develop(p, pic, here, found ?? wall.with ?? p.taker).then(() => {
    if (pic.img) {
      walls.delete(p.id);
      wall.img = pic.img;
      store(() => {
        const key = MINE + p.chatId, mine = structuredClone(saved[key] ?? null), w = mine?.data.device.wallpaper;
        if (!w || w.img || w.shot?.scene !== wall.shot.scene) return null; // 그사이 다른 배경화면으로 바뀌었다.
        w.img = pic.img;
        return { [key]: mine };
      }).catch(() => {});
      const given = shows.get(p.id); // 그사이 넘겨준 휴대폰에도 건다.
      if (given) {
        given.data.device.wallpaper.img ||= pic.img;
        void saveShow(given);
      }
      if (ui && peek?.id === p.id) ui.onWall?.(pic.img);
    }
    onWalls(p);
  });
  onWalls(p);
}
let onWalls = () => {}; // 훑어보는 화면이 떠 있으면 배경화면 칸을 다시 그린다.
/** 만들어 둔 내 휴대폰을 AI 없이 꺼내 본다. 진짜 대화와 사진은 지금 콘보방에 있는 대로 새로 얹는다. */
async function viewMine(chatId, button) {
  const old = structuredClone(saved[MINE + chatId]);
  button.disabled = true;
  button.textContent = "여는 중…";
  if (!(await enterRoom({ chatId, mine: true, data: old.data }))) return;
  const here = room, key = old.plant?.glad?.key ?? list(old.past, 1)[0]?.key ?? "";
  const taker = [...here.people, ...here.npcs].find((x) => x.key === key) ?? here.people[0] ?? { key, name: "", card: null, avatar: "" };
  const talks = (await Promise.all(shownRooms(here).map(async (chat) => ({ chat, talk: await readConvo(here, chat, null) })))).filter((x) => x.talk.lines.length);
  const about = await picturesAbout(talks);
  if (root.hidden || !button.isConnected) return; // 기다리는 사이에 다른 것을 골랐다.
  room = here;
  setClock(old.data.status, here, old.at);
  const pack = { at: old.at, names: obj(old.names), shots: list(old.shots, SHOTS_MAX), data: old.data };
  browseMine({ id: uid(), chatId, key: taker.key, name: here.me.name, made: old.at, mine: true, taker, plant: old.plant, shots: pack.shots, data: myPhone(here, taker, talks, pack, about) }, () => showStart());
}
/** 캐릭터가 보고 돌려준 그때 모습 그대로 연다. */
async function viewLeft(x, button) {
  button.disabled = true;
  button.textContent = "여는 중…";
  if (!(await enterRoom(x)) || !button.isConnected) return;
  const p = wakeShow(x);
  browseMine({ ...p, data: leftBy(p, seenOf(p)) }, () => showStart());
}
/** 내 휴대폰을 직접 둘러본다. 뺏기기 전이면 질투 거리도 섞인 모습이고, 뺏긴 다음이면(p.show) 돌려받은 모습이다. */
function browseMine(p, back = () => showPack(p)) {
  stopClock();
  peek = { ...p, data: p.show ? p.data : withPlant(p) };
  person = { key: "", name: p.name, card: null, avatar: room.me.avatar };
  ui = { ...freshUi(p), folded: false, unlocked: true, menu: true, arrived: true };
  ui.onWall = (img) => { peek.data.device.wallpaper.img ||= img; draw(); };
  ui.onPic = () => draw();
  topTitle.textContent = p.show ? `${josa(p.taker.name, "이", "가")} 보고 간 내 ${myThing(p)}` : `내 ${myThing(p)} 둘러보기`;
  topActions.replaceChildren(topButton("돌아가기", back), topButton("닫기", close));
  buildBody();
  draw();
  showJob();
}
/** 휴대폰을 넘겨준다. AI를 한 번 불러 무엇을 보고 뭐라고 하는지 한꺼번에 받는다. */
async function giveMine(p) {
  if (making) return;
  const here = room, { taker } = p, data = withPlant(p), letters = data.device.model === "letters", wall = data.device.wallpaper;
  data.home = Boolean(wall.why && (wall.img || walls.get(p.id)?.job)); // 그림이 있거나 나오는 중일 때만 배경화면을 보고 말한다.
  const can = { ring: settings.ring && !letters && data.messages.some((t) => !t.lead), meddle: settings.meddle && !letters && data.messages.length > 0 };
  can.shot = can.meddle && settings.selfie;
  const connectionId = writerId(here);
  if (!connectionId) return showPack(p, "방에 정해 둔 연결이 없어요. 처음으로 돌아가 글을 쓸 AI 연결을 골라 주세요.");
  const who = josa(taker.name, "이", "가");
  const job = beginJob({ connectionId, here, model: data.device.model, title: "내 휴대폰", text: `${who} 내 ${josa(myThing(p), "을", "를")} 보는 중이에요`, lines: [`${who} ${josa(myThing(p), "을", "를")} 가져가는 중…`, "화면을 켜는 중…", "무엇부터 볼지 고르는 중…", "말없이 넘겨 보는 중…", "표정이 조금 바뀌는 중…"], back: () => showPack(p) });
  try {
    const base = await storyOf(here, p.key, taker.name);
    const rival = rivalOf(here, p.key);
    const [log, lore, about] = await Promise.all([base.talk ? "" : recentLog(base, 8000).catch(() => ""), loreOf(base, taker.name, taker.card ? 1500 : 4000), p.plant && rival && markOf(rival) === p.plant.mark ? aboutRival(here, rival) : ""]);
    if (job.stopped) return;
    const raw = parseLoose(await ask(connectionId, takePrompt({ base, here, taker, data, digest: p.card === myMark(here) ? str(data.self, 900) : "", plant: p.plant, about, past: list(saved[MINE + p.chatId]?.past, 20).filter((x) => x.key === p.key).slice(0, 3), can, log, lore, memory: (max) => memoryOf(base, taker.name, max), scene: sceneOf(base, taker.name), language: settings.language }), { system: takeSystem(can), max: 20_000 }));
    const next = { ...p, at: Date.now(), data, plant: null, show: cleanShow(raw, data, can, taker.name) };
    if (job.stopped) return;
    shows.set(next.id, next);
    keepNew(SHOW, packShow(next)).catch(() => {});
    keepPast(next);
    const first = picsOf(next)[0];
    if (first) void develop(next, first, here); // 찍는 순간에 바로 나오게 미리 그려 둔다.
    deliver(job, next, `${who} 내 ${josa(myThing(p), "을", "를")} 가져갔어요`);
  } catch (e) {
    jobFailed(job, e, `${josa(myThing(p), "을", "를")} 넘겨주지 못했어요`, (text) => showPack(p, text));
  } finally {
    job.done();
    showJob();
  }
}

/** 캐릭터가 넘겨 보는 장면. 휴대폰은 저절로 움직이고, 누르면 다음으로 넘어간다. 통화는 처음 한 번은 끝까지 들어야 넘어간다. */
function playShow(p) {
  stopClock();
  if (ready?.peek === p) {
    ready = null;
    hideNotice();
  }
  pickOwner(p, p.taker.name);
  // 보는 동안 이름이 바뀌고 새 말이 들어오므로 베껴 둔 것으로 보여 준다. 다시 볼 때는 처음 모습부터다.
  const live = { ...p, data: structuredClone(p.data) };
  Object.assign(live.data.setup, { dnd: false, airplane: false });
  peek = live;
  person = { key: "", name: p.name, card: null, avatar: room.me.avatar };
  ui = { ...freshUi(p), folded: false, unlocked: true, menu: true, arrived: true };
  const { steps, end, early, back } = p.show;
  const mine = ui, who = josa(p.taker.name, "이", "가");
  let at = -1, busy = false, fast = false, asking = "", wake = () => {}, over = "";
  let heard = 0; // 대신 보낸 답장에 지금까지 돌아온 말의 수. 아직이면 busy여도 답장은 이미 보낸 것이다.
  let sent = false, listening = false; // listening이면 통화가 끝날 때까지 못 넘긴다.
  /** 어디까지 봤는지 적어 둔다. 움직이는 중이면 그 장면의 일은 아직 안 일어났다. */
  const reach = () => {
    const n = busy && !sent ? at : at + 1;
    if (n > (p.show.seen ?? 0)) {
      p.show.seen = n;
      void saveShow(p);
    }
    return n;
  };
  const heading = () => {
    topTitle.textContent = `${who} 내 ${josa(myThing(p), "을", "를")} 보는 중`;
    topActions.replaceChildren(topButton("도로 뺏기", () => finish("back"), "pp-top-hot"), topButton("그만 보기", () => { reach(); showStart(); }));
  };
  heading();
  buildBody();
  body.inert = true;
  body.classList.add("pp-taken");
  draw();
  const panel = h("section", { class: "pp-take", role: "status", hidden: true });
  // 멈춰 있을 때 그림을 누르면 넘어가지 않고 그 그림을 크게 본다.
  const tap = h("button", { class: "pp-take-tap", "aria-label": "다음", tabindex: "-1", onclick: ({ clientX: x, clientY: y }) => {
    const pic = !panel.hidden && [...screen.querySelectorAll("[data-big]")].find((el) => { const r = el.getBoundingClientRect(); return x > r.left && x < r.right && y > r.top && y < r.bottom; });
    pic ? zoom(pic.dataset.big) : void next();
  } });
  stage.append(tap, panel);
  showJob();
  const alive = () => ui === mine && !over;
  const rest = (ms) => new Promise((done) => {
    if (fast) return done();
    const timer = marinara.setTimeout(done, ms);
    wake = () => { marinara.clearTimeout(timer); done(); };
  });
  const press = async (el) => {
    if (!el) return;
    el.scrollIntoView?.({ block: "nearest" });
    el.classList.add("pp-press");
    await rest(340);
  };
  const doorTo = (view, arg) => (view === "thread" ? screen.querySelector(`[data-k="${arg}"]`) : view === "note" ? screen.querySelectorAll(".pp-note-card")[arg] : view === "photo" ? screen.querySelectorAll(".pp-shot")[shelves().open.indexOf(arg)] : screen.querySelector(`[data-app="${view === "extra" ? `extra:${arg}` : view}"]`));
  /** 카메라, 통화, 프로필이 보던 화면을 덮었다가 걷힌다. */
  const cover = (x) => { ui.over = x; draw(); };
  const uncover = () => ui?.over && cover(null);
  // 늦게 나온 사진은 나오는 대로 그 자리에 채운다.
  ui.onPic = () => { if (ui.over?.kind !== "camera") draw(); };
  ui.onWall = (img) => { live.data.device.wallpaper.img ||= img; if (!ui.over) draw(); };
  const call = (to, state) => cover({ kind: "call", name: live.data.messages[to].name, who: { name: live.data.messages[to].real, avatar: live.data.messages[to].face }, state, said: [] });
  /** 손으로 누르는 순서대로 그 화면까지 간다. */
  const moveTo = async (step) => {
    const path = OPENS[step.open].map((view, k) => ({ view, arg: k || step.open === "app" ? step.i : undefined }));
    const tab = { web: "visits", search: "search" }[step.open];
    let same = 0;
    while (same < path.length && ui.nav[same]?.view === path[same].view && ui.nav[same].arg === path[same].arg) same += 1;
    if (ui.nav.length > same) {
      if (same) while (ui.nav.length > same) goBack();
      else goHome();
      await rest(460);
    }
    for (const { view, arg } of path.slice(same)) {
      if (!alive()) return;
      await press(doorTo(view, arg));
      if (!alive()) return;
      if (tab) ui.web = tab;
      go(view, arg);
      await rest(460);
    }
    if (!alive()) return;
    let n = step.at;
    const account = step.open === "sns" && n >= 0 ? live.data.sns.accounts.findIndex((a) => (n -= a.posts.length + 1) < 0) : -1;
    if ((tab && ui.web !== tab) || (account >= 0 && (ui.account ?? 0) !== account)) {
      if (tab) ui.web = tab;
      else Object.assign(ui, { account, feed: "posts" });
      draw();
    }
  };
  /** 멈춘 줄을 말풍선 위쪽 빈자리의 가운데로 올리고 표시한다. */
  const lookAt = (step) => {
    screen.querySelector(".pp-eye")?.classList.remove("pp-eye");
    const el = step.at >= 0 && screen.querySelector(`.pp-scroll [data-k="${step.at}"]`);
    if (!el) return;
    el.classList.add("pp-eye");
    const box = scroller(), here = box.getBoundingClientRect(), it = el.getBoundingClientRect();
    const open = Math.min(here.bottom, panel.getBoundingClientRect().top) - here.top;
    box.scrollTo({ top: box.scrollTop + it.top - here.top - Math.max(12, (open - it.height) / 2), behavior: fast ? "auto" : "smooth" });
  };
  const newLine = (t, l) => ({ who: "", tr: "", deleted: false, time: stamp(t), day: t.lines.at(-1)?.day ? live.data.status.date : "", ...l });
  const hush = () => {
    ui?.banner?.remove();
    if (ui) ui.banner = null;
  };
  /** 캐릭터가 들고 있는 동안 다른 사람의 말이 들어온다. */
  const bell = ({ from, text, tr, who: sender, call: rings }) => {
    const t = live.data.messages[from];
    if (rings) return call(from, "in");
    arrive(live, from, newLine(t, { me: false, who: sender, text, tr }), true);
    if (top()?.view === "messages") draw();
  };
  /** 캐릭터가 내 휴대폰에 손을 댄다. 무슨 일을 했는지 돌려준다. */
  const touch = (deed) => {
    const { what, to, text, tr, pic } = deed, t = live.data.messages[to], was = t?.name;
    const put = (l) => { t.lines.push(newLine(t, { me: true, text: "", ...l })); t.time = "방금"; };
    leave(live.data, p.taker.name, deed, put);
    const note = {
      rename: () => `'${was}' → '${text}'`,
      block: () => `${josa(was, "을", "를")} 차단했어요`,
      reply: () => `${was}에게 대신 답장했어요`,
      shot: () => (t ? `${was}에게 둘이 찍은 사진을 보냈어요` : "둘이 사진을 찍었어요"),
      wall: () => "그 사진을 배경화면으로 바꿨어요",
      post: () => { ui.over = { kind: "post", pic, text, tr, said: [] }; return "그 사진을 내 프로필에 올렸어요"; },
      search: () => { ui.web = "search"; return "내 검색창에 쳐 봤어요"; },
      note: () => "내 메모장에 적어 뒀어요",
      call: () => {
        if (!deed.in) call(to, "dial");
        else {
          if (!ui.over) call(to, "in"); // 도로 뺏었다가 다시 내준 뒤다.
          ui.over.state = "on";
        }
        return deed.in ? "전화를 대신 받았어요" : `${was}에게 전화를 걸었어요`;
      },
    }[what]();
    ui.toEnd = ["block", "reply", "shot"].includes(what);
    draw();
    sent = true;
    return note;
  };
  /** 카메라를 켜고, 같이 찍을지 고르면 찍는다. 그 전에 뺏으면 false다. */
  const snap = async (step) => {
    const { pic } = step.deed;
    if (!pic.error) void develop(p, pic);
    cover({ kind: "camera", pic, shut: false });
    asking = "shot";
    speak(step, [h("div", { class: "pp-take-choice" },
      h("button", { class: "pp-take-next", onclick: () => { asking = ""; wake(); } }, "같이 찍기"),
      h("button", { class: "pp-take-next pp-take-hot", onclick: () => finish("back") }, "도로 뺏기"))]);
    await new Promise((done) => (wake = done));
    if (!alive()) return false;
    panel.hidden = true;
    cover({ kind: "camera", pic, shut: true, flash: true });
    ui.over.flash = false;
    fast = false;
    for (let i = 0; i < 225 && !pic.img && !pic.error && !fast; i += 1) await rest(400); // 길어도 1분 30초
    if (!alive()) return false;
    if (pic.img) {
      draw();
      fast = false;
      await rest(2200);
      if (!alive()) return false;
    }
    const later = picsOf(p).find((x) => !x.img && !x.error && x !== pic);
    if (later) void develop(p, later);
    ui.over = null;
    return true;
  };
  /** 사진을 못 그렸을 때. 장면은 그대로 이어지고, 원하면 다시 그린다. */
  const trouble = (pic) => {
    if (!pic?.error) return null;
    const box = h("p", { class: "pp-note" }, `사진을 그리지 못했어요. ${pic.error} `, h("button", { class: "pp-take-again", onclick: () => { void develop(p, pic); box.replaceChildren("다시 그리는 중이에요. 다 되면 대화방에 나타나요."); draw(); } }, "다시 그리기"));
    return box;
  };
  const speak = (said, kids = [], done = "") => {
    panel.replaceChildren(
      h("header", {}, face(p.taker, "pp-ava"), h("b", {}, p.taker.name), over ? null : h("small", {}, `${at + 1} / ${steps.length}`)),
      h("div", { class: "pp-take-text" }, said.act && h("p", { class: "pp-take-act" }, said.act), said.say && h("p", { class: "pp-take-say" }, said.say, trText(said.tr)), settings.mind && said.mind && h("p", { class: "pp-take-mind" }, h("small", {}, "속마음"), said.mind), done && h("p", { class: "pp-take-deed" }, done)),
      ...kids);
    panel.hidden = false;
    panel.classList.remove("pp-up");
    void panel.offsetWidth;
    panel.classList.add("pp-up");
  };
  const more = () => h("button", { class: `pp-take-next${listening ? " pp-take-wait" : ""}`, disabled: listening, onclick: () => void next() }, listening ? "통화 중…" : "다음");
  const listen = (on) => {
    listening = tap.disabled = on;
    if (!on) panel.querySelector(".pp-take-wait")?.replaceWith(more());
  };
  const choice = () => h("div", { class: "pp-take-choice" },
    h("button", { class: "pp-take-next", onclick: () => { asking = ""; void next(); } }, steps[at + 1]?.deed?.in ? "받게 두기" : "그냥 두기"),
    h("button", { class: "pp-take-next pp-take-hot", onclick: resist }, "얼른 뺏기"));
  /** 얼른 뺏으려 했지만 순순히 내주지 않는다. 막고, 다시 들고 보고, 장면은 그대로 이어진다. */
  const tried = new Set();
  let after = null;
  function resist() {
    const { grab } = steps[at].ring;
    asking = "";
    tried.add(at);
    after = () => speak(grab.keep, [more()]);
    speak(grab, [more()]);
    body.classList.add("pp-tug");
    marinara.setTimeout(() => body.classList.remove("pp-tug"), 700);
  }
  /** 물어 왔을 때 내가 어떻게 하는지 고른다. 고른 대로 반응이 달라진다. */
  const picks = new Map();
  const ways = (ask) => h("div", { class: "pp-take-choice pp-take-ways" }, Object.keys(ask).map((way) =>
    h("button", { class: "pp-take-next", onclick: () => { asking = ""; picks.set(at, way); speak(ask[way], [more()]); } }, WAYS[way][0])));
  async function next() {
    if (over || asking) return; // 연락이 왔을 때는 고를 때까지 기다린다.
    if (listening) return;
    if (busy) { // 움직이는 중에 누르면 건너뛴다.
      fast = true;
      return wake();
    }
    if (after) {
      const go = after;
      after = null;
      return go();
    }
    if (at + 1 >= steps.length) return finish("end");
    busy = true;
    fast = false;
    sent = false;
    heard = 0;
    at += 1;
    const step = steps[at];
    panel.hidden = true;
    hush();
    const { deed } = step;
    if (!deed?.in) uncover();
    if (!deed?.in) await moveTo(step);
    if (!alive()) return;
    let done = "", said = step;
    if (deed) {
      await rest(420);
      if (!alive()) return;
      if (deed.what === "shot") {
        if (!(await snap(step))) return;
        said = deed.then;
      }
      done = touch(deed);
    }
    if (step.ring) {
      await rest(300);
      if (!alive()) return;
      bell(step.ring);
      asking = "ring";
    }
    const answer = deed?.answer ?? [], onCall = ui.over?.kind === "call" && answer.length > 0;
    if (step.ask) asking = "ask";
    listen(onCall && !step.heard);
    speak(said, [trouble(deed?.pic), step.ask ? ways(step.ask) : asking ? choice() : more()].filter(Boolean), done);
    lookAt(step);
    fast = false;
    let last = 0; // 앞의 말을 읽을 시간을 준다.
    for (const line of answer) {
      // 통화와 댓글은 덮은 화면에, 답장은 대화방에 하나씩 나타난다.
      const { over: on } = ui;
      const long = (line.tr || line.text).length;
      await rest(onCall ? 900 + Math.max(last, long) * 35 : heard ? 900 : 1300);
      if (!alive()) return;
      last = long;
      if (on) {
        if (on.state) on.state = "on";
        on.said.push(line);
        draw();
      } else {
        ui.toEnd = true;
        arrive(live, deed.to, newLine(live.data.messages[deed.to], line), true);
      }
      heard += 1;
      lookAt({ at: (on ? on.said : live.data.messages[deed.to].lines).length - 1 });
    }
    if (onCall) {
      await rest(900 + last * 35);
      if (!alive()) return;
      ui.over.state = "end";
      draw();
      lookAt({ at: answer.length - 1 });
      step.heard = true; // 끝까지 들은 통화는 다시 볼 때 넘길 수 있다.
      listen(false);
    }
    busy = false;
    if (!asking) panel.querySelector(".pp-take-next")?.focus({ preventScroll: true });
  }
  const lost = []; // 도로 뺏었다가 다시 내준 때. n은 그때까지 본 장면 수다.
  const cuts = new Map(); // 뺏는 바람에 끝까지 못 들은 장면의 말 수
  /** 다 봤거나("end"), 내가 도로 뺏었다("back"). 뺏겨도 포기하지 않으므로 이어서 보게 둘 수 있다. */
  function finish(how) {
    if (over) return;
    ui.zoom?.shut();
    over = how;
    const aimed = ui.over?.kind === "camera"; // 찍기 전이나 보내기 전에 뺏었다.
    const n = reach(), redo = n <= at; // 움직이는 중에 뺏었으면 하다 만 장면이 있다.
    fast = true; // 하던 움직임을 모두 끝낸다.
    wake();
    tap.remove();
    hush();
    uncover();
    if (at >= 0 && !redo) cuts.set(at, heard);
    const seen = steps.slice(0, n).map((s, i) => ({ ...s, ...(picks.has(i) && { way: picks.get(i) }), ...(tried.has(i) && { tried: true }), ...(s.deed?.answer && { deed: { ...s.deed, answer: s.deed.answer.slice(0, cuts.get(i)) } }) }));
    const pool = seen.every((x) => x.glad) ? early : back;
    const last = how === "end" ? end : pool[lost.filter((x) => x.pool === pool).length % pool.length];
    const text = takenText(p, live, seen, how, last, aimed, lost);
    topTitle.textContent = how !== "end" ? `내 ${josa(myThing(p), "을", "를")} 도로 뺏었어요` : end.secret ? `${who} 안 본 척해요` : `${who} 다 봤어요`;
    topActions.replaceChildren(topButton("처음부터 다시", () => playShow(p)), topButton("닫기", close));
    screen.querySelector(".pp-eye")?.classList.remove("pp-eye");
    body.classList.add("pp-asleep");
    const again = how === "back" && seen.length < steps.length && h("button", { class: "pp-go pp-take-back", onclick: () => { lost.push({ n: seen.length, pool, said: last, aimed }); resume(redo); } }, "계속 보게 두기");
    speak(last, [
      again,
      h("div", { class: "pp-take-done" }, h("button", { class: again ? "pp-top-btn" : "pp-go", onclick: (e) => { e.currentTarget.disabled = true; keepScene(p, seen, text, how === "end" && end.secret); void putText(text, live, "뺏겼어요"); } }, "입력창에 넣기"), h("button", { class: "pp-top-btn", onclick: () => showStart() }, "그냥 두기")),
      seen.length > 0 && h("button", { class: "pp-top-btn pp-take-see", onclick: () => lookBack(seen) }, `내 ${myThing(p)} 보기`),
      h("p", { class: "pp-note" }, `바로 보내지는 않아요. 넣으면 ${p.taker.name}의 ${myThing(p)}에 뒤끝이 남고, 그냥 두면 없던 일이 돼요. 장면은 첫 화면 맨 아래에 남아서 언제든 다시 볼 수 있어요.`)].filter(Boolean));
  }
  /** 돌려받은 휴대폰을 둘러보고 이 화면으로 돌아온다. */
  function lookBack(seen) {
    const kids = [...stage.childNodes], title = topTitle.textContent, buttons = [...topActions.childNodes], y = scroller()?.scrollTop ?? 0, was = [person, body, screen];
    browseMine({ ...p, data: leftBy(p, seen) }, () => {
      peek = live;
      ui = mine;
      [person, body, screen] = was;
      topTitle.textContent = title;
      topActions.replaceChildren(...buttons);
      stage.replaceChildren(...kids);
      scroller()?.scrollTo(0, y);
      showJob();
    });
  }
  /** 도로 뺏었던 휴대폰이 다시 넘어갔다. 보던 데서 이어 간다. redo면 하다 만 장면부터다. */
  function resume(redo) {
    const { deed } = steps[at] ?? {};
    if (redo) at -= 1;
    else if (["reply", "shot"].includes(deed?.what) && deed.to >= 0) { // 그사이에 온 답장은 와 있다.
      for (const line of deed.answer.slice(heard)) arrive(live, deed.to, newLine(live.data.messages[deed.to], line), true);
      hush();
      cuts.delete(at);
    }
    over = asking = "";
    busy = fast = false;
    after = null;
    listen(false);
    heading();
    body.classList.remove("pp-asleep");
    panel.before(tap);
    draw();
    void next();
  }
  marinara.setTimeout(() => alive() && at < 0 && void next(), 700);
}
/** 어디까지 봤는지 입력창에 넣을 글. p는 처음 모습, live는 본 만큼 바뀐 휴대폰, steps는 본 장면이다. */
function takenText(p, live, steps, how, last, aimed = false, lost = []) {
  const { messages, photos } = live.data;
  const quote = (s) => `'${s.replace(/\*/g, "").replace(/\s+/g, " ").trim().slice(0, 40)}'`;
  const called = (s) => quote(s) + (hasBatchim(s) ? "이라고" : "라고");
  const letters = p.data.device.model === "letters";
  const stops = (part) => {
    const seen = new Map();
    for (const s of part) {
      if (s.ring || s.deed) continue;
      const key = `${s.open}${s.i}`, old = seen.get(key) ?? { ...s, quotes: [] };
      // 보는 동안 온 말은 아래에서 따로 적는다.
      const words = s.open === "chat" ? p.data.messages[s.i].lines[s.at]?.text : s.open === "search" || s.open === "app" || APP_ROWS[s.open] ? s.ref : "";
      if (words && old.quotes.length < 2 && !old.quotes.includes(quote(words))) old.quotes.push(quote(words));
      seen.set(key, old);
    }
    return [...seen.values()];
  };
  const told = (s) => {
    const t = messages[s.i], name = p.data.messages[s.i]?.name, said = s.quotes.length ? `(${s.quotes.join(", ")})` : "";
    if (s.open === "chat") return `${t.group ? `'${t.title}' 방` : t.lead ? "자기" : name === t.real ? name : `${called(name)} 저장된 ${t.real}`}${t.group ? "에서" : hasBatchim(t.lead ? "자기" : t.real) ? "과" : "와"} ${letters ? "주고받은 편지" : "나눈 대화"}${said}`;
    if (s.open === "search") return `${letters ? "찾아본 것" : "검색 기록"}${said}`;
    if (s.open === "note") return `${called(s.ref)} 적힌 ${letters ? "일기" : "메모"}`;
    if (s.open === "photo") return letters ? photos[s.i].note.replace(/사진$/, "그림") : photos[s.i].note;
    if (s.open === "home") return "배경화면";
    if (s.open === "app") return `'${p.data.extra[s.i].app}' 앱${said}`;
    if (APP_ROWS[s.open]) return `${s.open === "web" ? "방문 기록" : labelOf(s.open, p.data)}${said}`;
    return s.open === "calls" ? (letters ? "찾아온 사람들" : "통화 기록") : "";
  };
  // 목록만 훑고 끝났을 때
  const glance = letters ? { messages: "편지 묶음", photos: "그림 묶음", notes: "일기장" } : { messages: "대화 목록", photos: "사진첩", notes: "메모 목록" };
  const listed = (part, max) => {
    const rows = stops(part), all = rows.map(told).filter((x, i, every) => x && every.indexOf(x) === i).slice(0, max);
    return all.length ? all : rows.map((s) => glance[s.open]).filter(Boolean);
  };
  // 기분 좋게 본 것과 그 뒤에 본 것을 나눈다. 아직 바뀌기 전이면 한데 적는다.
  const turn = steps.findIndex((s) => !s.glad), later = turn > 0 ? listed(steps.slice(turn), 5) : [];
  const nice = later.length ? listed(steps.slice(0, turn), 5) : [], what = later.length ? later : listed(steps, 5);
  const who = josa(p.taker.name, "이", "가"), my = `${p.name === "나" ? "내" : `${p.name}의`} ${myThing(p)}`, me = p.name === "나" ? "내가" : josa(p.name, "이", "가"), it = josa(myThing(p), "을", "를");
  // 보는 동안 온 연락과 캐릭터가 저지른 일
  const real = (t) => (t.group ? `'${t.title}' 방` : t.real);
  const talked = new Map();
  const snatched = (aimed) => `${aimed ? `${who} 둘의 사진을 찍으려고 카메라를 켠 참에` : "그러다"} ${me} ${it} 도로 빼앗았다.`;
  const spokenOf = (rows) => rows.flatMap(({ act, say, tr }) => [act, say && `"${readable(say, tr)}"`]).filter(Boolean).join(" ");
  const flow = [...steps, null].flatMap((s, i) => [...lost.filter((x) => x.n === i), ...(s ? [s] : [])]);
  const events = flow.filter((s) => s.ring || s.deed || s.way || s.pool).map(({ ring, deed, ask, way, tried, pool, said, aimed: shot }) => {
    if (pool) return { done: `${snatched(shot)} ${spokenOf([said])} ${josa(myThing(p), "은", "는")} 다시 ${p.taker.name}의 손에 들어갔다.` };
    if (way) {
      const { act, say, tr } = ask[way], words = readable(say, tr);
      return { done: `${me} ${WAYS[way][1]} ${words ? `${who} ${quote(words)}라고 했다.` : act}` };
    }
    const saved = tried && spokenOf([ring.grab, ring.grab.keep]);
    if (ring?.call) return { rang: `${ring.who}에게서 전화가 왔`, saved };
    if (ring) return { saved, rang: `${messages[ring.from].group ? `'${messages[ring.from].title}' 방의 ` : ""}${ring.who}에게서 ${quote(readable(ring.text, ring.tr))}라는 메시지가 왔` };
    const t = messages[deed.to], my = p.name === "나" ? "나를" : josa(p.name, "을", "를");
    const words = (rows, max = 2) => rows.slice(0, max).map((a) => quote(readable(a.text, a.tr))).join(", ");
    return { done: { shot: () => {
      const back = words(deed.answer), line = readable(deed.text, deed.tr);
      return `${who} ${my} 끌어당겨 ${letters ? "" : "그 휴대폰으로 "}둘의 사진을 찍${t ? `어 ${real(t)}에게 ${line ? `${quote(line)}라는 말과 함께 ` : ""}보냈${back ? `고, ${back}라는 답이 왔다.` : "다."}` : "었다."}`;
    }, wall: () => `${who} 둘이 찍은 그 사진을 배경화면으로 바꿔 놓았다.`, post: () => {
      const line = readable(deed.text, deed.tr);
      return `${who} 그 사진을 ${line ? `${quote(line)}라는 말과 함께 ` : ""}프로필에 올렸${deed.answer.length ? `고, ${words(deed.answer)} 같은 댓글이 달렸다.` : "다."}`;
    }, call: () => {
      const mine = words(deed.answer.filter((a) => a.me), 3), theirs = words(deed.answer.filter((a) => !a.me));
      return `${who} ${deed.in ? "그 전화를 대신 받아" : `${t.real}에게 전화를 걸어`} ${mine ? `${mine}라고 말했` : "한참 듣고만 있었"}${theirs ? `고, 전화 너머에서 ${theirs}라는 말이 들렸다.` : "다."}`;
    }, search: () => `${who} 검색창에 ${called(readable(deed.text, deed.tr))} 쳐 보았다.`, note: () => `${who} 메모장에 ${called(readable(deed.text, deed.tr))} 적어 놓았다.`, rename: () => `${who} ${t.lead ? "자기" : `${real(t)}의`} 저장 이름을 ${called(deed.text)} 고쳐 놓았다.`, block: () => `${who} ${josa(real(t), "을", "를")} 차단했다.`, reply: () => {
      const again = talked.get(deed.to) ?? 0, back = deed.answer.map((a) => quote(readable(a.text, a.tr))).join(", ");
      talked.set(deed.to, again + 1);
      if (again > 1 && back) return `${quote(readable(deed.text, deed.tr))}라고 보내자 ${back}라는 답이 돌아왔다.`; // 세 번째부터는 짧게
      return `${again ? `${who} 다시` : `${who} ${real(t)}에게`} ${quote(readable(deed.text, deed.tr))}라고 ${again ? "보냈" : "대신 답장을 보냈"}${back ? `고, ${back}라는 답이 왔다.` : "다."}`;
    } }[deed.what]() };
  });
  const went = `${who} ${josa(my, "을", "를")} 가져가${nice.length ? ` ${nice.join(", ")}까지는 기분 좋게 보다가,` : ""}`;
  const parts = [];
  if (!events.length && how !== "end" && !aimed) parts.push(what.length ? `${went} ${what.join(", ")}까지 넘겨 보던 참에, ${me} ${it} 도로 빼앗았다.` : `${who} ${josa(my, "을", "를")} 집어 들자마자, ${me} 도로 빼앗았다.`);
  else {
    parts.push(what.length ? `${went} ${what.join(", ")}까지 넘겨 보았다.` : `${went} 대충 넘겨 보았다.`);
    // 같은 사람이 한 일이 이어지면 누구인지는 처음에만 적는다.
    events.forEach((e, i) => parts.push((e.done && events[i - 1]?.done?.startsWith(who) && e.done.startsWith(`${who} `) ? e.done.slice(who.length + 1) : e.done) ?? `${events.findIndex((x) => x.rang) === i ? "그때" : "이어서"} ${e.rang}${e.saved ? `고, ${me} 얼른 ${it} 빼앗으려 했다. ${e.saved}` : "다."}`));
    if (how === "back") parts.push(snatched(aimed));
  }
  const words = readable(last.say, last.tr);
  return `*${[...parts, last.act, words && `"${words}"`].filter(Boolean).join(" ").replace(/\*/g, "")}*`;
}

// ---------- 열고 닫기 ----------
launcher.addEventListener("click", () => void open());
const onKey = (e) => {
  if (!root.hidden && e.key === "Enter" && e.target.dataset?.big) e.target.click();
  if (root.hidden || e.key !== "Escape") return;
  e.stopPropagation();
  if (ui?.zoom) goBack();
  else if (ui?.unlocked && ui.nav.length && !peek?.mine) goBack();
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
  for (const stop of shooting) stop.abort();
  painting?.stop();
  stopClock();
  hideNotice();
  window.removeEventListener("keydown", onKey, true);
  skin?.remove();
  launcher.remove();
  root.remove();
  notice.remove();
});
