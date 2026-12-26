// 國小 3～6 年級統一英文單詞／片語中文膠囊對照模組
// 原則：
// 1. 原英文維持純淨句子，不包框、不畫虛線、不顯示整句中文翻譯。
// 2. 疑問詞不帶語氣詞（Who → 誰，不翻「誰呢」）。
// 3. 區分兩種 to：
//    - 不定詞 to + V（want to / like to / need to 等）：合在動詞片語裡或留白，不單獨翻。
//    - 對象／方向介系詞 to（write ... to / give ... to / talk to / 句尾 to?）：翻成「給」或「到」。
//    - 移動／感官片語：go to → 去、listen to → 聽。
// 4. 冠詞 a / an / the 一律留白；助動詞 do / does / did 僅在單純 Yes/No 問句句首翻「嗎」，其餘留白。

const EN_PHRASES = [
  // 3-word phrases
  [["in", "front", "of"], "在…前面"],
  [["a", "lot", "of"], "很多"],
  [["what", "kind", "of"], "哪一種"],
  [["on", "my", "desk"], "在書桌上"],
  [["in", "my", "bag"], "在書包裡"],
  [["at", "the", "same"], "在同一"],
  [["be", "careful", "with"], "小心"],
  [["take", "care", "of"], "照顧"],
  [["how", "much", "change"], "多少找零"],
  // 2-word infinitive & verb-to phrases (never split `to` alone!)
  [["want", "to"], "想"],
  [["wants", "to"], "想"],
  [["wanted", "to"], "想"],
  [["like", "to"], "喜歡"],
  [["likes", "to"], "喜歡"],
  [["need", "to"], "需要"],
  [["needs", "to"], "需要"],
  [["love", "to"], "愛"],
  [["loves", "to"], "愛"],
  [["try", "to"], "試著"],
  [["tries", "to"], "試著"],
  [["have", "to"], "必須"],
  [["has", "to"], "必須"],
  [["going", "to"], "將要"],
  [["ready", "to"], "準備好"],
  [["learn", "to"], "學著"],
  [["forget", "to"], "忘記"],
  [["remember", "to"], "記得"],
  [["plan", "to"], "計畫"],
  [["time", "to"], "該…了"],
  [["happy", "to"], "開心"],
  [["nice", "to"], "很高興"],
  [["easy", "to"], "容易"],
  [["how", "to"], "如何"],
  [["used", "to"], "過去常"],
  [["listen", "to"], "聽"],
  [["listens", "to"], "聽"],
  [["go", "to"], "去"],
  [["goes", "to"], "去"],
  [["went", "to"], "去"],
  [["back", "to"], "回到"],
  [["welcome", "to"], "歡迎來到"],
  [["belong", "to"], "屬於"],
  [["next", "to"], "在旁邊"],
  // 2-word question & fixed phrases (NO 呢!)
  [["what", "color"], "什麼顏色"],
  [["what", "time"], "幾點"],
  [["how", "much"], "多少錢"],
  [["how", "many"], "多少"],
  [["how", "old"], "幾歲"],
  [["how", "often"], "多久一次"],
  [["how", "long"], "多久"],
  [["how", "far"], "多遠"],
  [["after", "school"], "放學後"],
  [["every", "day"], "每天"],
  [["good", "morning"], "早安"],
  [["good", "afternoon"], "午安"],
  [["good", "night"], "晚安"],
  [["good", "job"], "做得好"],
  [["great", "job"], "超棒"],
  [["nice", "job"], "做得好"],
  [["well", "done"], "做得好"],
  [["thank", "you"], "謝謝"],
  [["excuse", "me"], "不好意思"],
  [["of", "course"], "當然"],
  [["right", "now"], "現在"],
  [["each", "other"], "彼此"],
  [["over", "there"], "在那邊"],
  [["by", "bus"], "搭公車"],
  [["by", "bike"], "騎單車"],
  [["by", "train"], "搭火車"],
  [["by", "car"], "搭車"],
  [["on", "foot"], "走路"],
  [["wake", "up"], "起床"],
  [["sit", "down"], "坐下"],
  [["stand", "up"], "站起來"],
  [["put", "on"], "穿上"],
  [["turn", "on"], "打開"],
  [["turn", "off"], "關掉"],
  [["pick", "up"], "撿起"],
  [["throw", "away"], "丟掉"],
  [["look", "at"], "看"],
  [["look", "for"], "找"],
  [["wait", "for"], "等"],
  [["ask", "for"], "尋求"],
  [["come", "back"], "回來"],
  [["go", "home"], "回家"],
  [["say", "hi"], "打招呼"],
  [["give", "up"], "放棄"],
  [["kind", "of"], "有點"],
  [["so", "fast"], "這麼快"],
  [["deep", "breath"], "深呼吸"],
  [["deep", "breaths"], "深呼吸"],
  [["all", "day"], "一整天"],
  [["at", "night"], "在晚上"],
  [["at", "home"], "在家"],
  [["at", "school"], "在學校"],
  [["do", "not"], "不要"],
  [["ice", "cream"], "冰淇淋"],
  [["post", "office"], "郵局"],
  [["zip", "code"], "郵遞區號"],
  [["on", "board"], "上車"],
  [["make", "up"], "和好"],
  [["loosen", "up"], "放鬆"],
  [["left", "and", "right"], "左和右"],
  [["turn", "left"], "左轉"],
  [["turn", "right"], "右轉"],
  [["your", "change"], "你的零錢"],
  [["after", "class"], "下課後"],
  [["in", "class"], "上課時"],
  [["music", "class"], "音樂課"],
  [["english", "class"], "英文課"],
  [["art", "class"], "美術課"],
  [["math", "class"], "數學課"],
  [["pe", "class"], "體育課"],
  [["gym", "class"], "體育課"],
  [["science", "class"], "自然課"],
  [["social", "class"], "社會課"],
  [["chinese", "class"], "國語課"],
];

// 用來判斷單獨的 `to` 是否為不定詞記號（後接原形動詞 → 留白，不翻成「給」）
const INFINITIVE_NEXT_VERBS = new Set([
  "be", "eat", "drink", "go", "come", "play", "read", "write", "buy", "sell",
  "see", "look", "watch", "hear", "listen", "sleep", "wake", "run", "walk",
  "jump", "swim", "fly", "ride", "drive", "cook", "bake", "make", "take",
  "give", "get", "put", "keep", "hold", "open", "close", "clean", "wash",
  "help", "share", "learn", "study", "work", "live", "stay", "visit", "meet",
  "talk", "speak", "say", "tell", "ask", "answer", "check", "find", "choose",
  "pick", "bring", "carry", "send", "mail", "pass", "draw", "paint", "sing",
  "dance", "build", "fix", "save", "protect", "recycle", "reuse", "reduce",
  "plant", "grow", "water", "feed", "care", "try", "use", "stop", "start",
  "finish", "enjoy", "smile", "cheer", "celebrate", "pack", "fold", "count",
  "breathe", "inhale", "stretch", "rest", "relax", "sit", "stand", "wait",
  "follow", "respect", "understand", "remember", "forget", "know", "think",
  "feel", "do", "have", "turn", "hang", "wrap", "dig", "climb", "cross",
  "exit", "enter", "return", "borrow", "spend", "change", "prevent", "avoid",
  "type", "practice", "move", "focus", "calm", "loosen", "admire", "press",
  "catch", "board",
]);

const DIRECTION_PREV_WORDS = new Set([
  "from", "walk", "walks", "walked", "drive", "drives", "drove", "run", "runs",
  "ride", "rides", "move", "moves", "moved", "close", "near", "road", "way",
  "path", "bridge", "train", "bus", "subway", "bike", "right", "left", "next",
  "add", "added", "point", "get", "got", "head", "hurry", "rush", "fly",
]);

const WH_WORDS = new Set(["who", "what", "what's", "where", "when", "why", "which", "how"]);
const ARTICLES = new Set(["a", "an", "the"]);
const AUX_DO = new Set(["do", "does", "did"]);
const BE_VERBS = new Set(["is", "am", "are"]);

// 涵蓋遊戲內全部 915+ 國小英語核心單字與常見 AI 回覆字彙
const EN_DICT = {
  // 疑問詞（不帶「呢」）
  who: "誰", what: "什麼", "what's": "是什麼", where: "哪裡", when: "什麼時候",
  why: "為什麼", which: "哪個", how: "怎麼",
  // 代名詞／所有格／指示詞
  i: "我", "i'm": "我是", me: "我", my: "我的", we: "我們", us: "我們", our: "我們的",
  you: "你", your: "你的", he: "他", him: "他", his: "他的",
  she: "她", her: "她的", it: "它", "it's": "它是", its: "它的",
  they: "他們", them: "他們", their: "他們的",
  this: "這個", that: "那個", these: "這些", those: "那些",
  there: "那裡", here: "這裡", someone: "有人", something: "某件事",
  everyone: "大家", everything: "一切", both: "兩者", other: "其他", others: "其他人",
  any: "任何", some: "一些", all: "全部", every: "每個", own: "自己的",
  // Be／助動詞／情態動詞／否定
  is: "是", am: "是", are: "是", was: "是", were: "是", be: "成為", being: "保持",
  "don't": "不", "doesn't": "不", "didn't": "沒有", "won't": "不會", "can't": "不能",
  not: "不", no: "不", yes: "是的",
  can: "會", will: "會", should: "應該", must: "必須", may: "可以", let: "讓", "let's": "我們一起",
  // 連接詞／副詞／時間
  and: "和", or: "或", but: "但是", because: "因為", so: "所以", if: "如果",
  then: "然後", while: "當…時", as: "像", than: "比",
  always: "總是", often: "常常", usually: "通常", sometimes: "有時", never: "從不",
  today: "今天", tomorrow: "明天", tonight: "今晚", yesterday: "昨天", now: "現在",
  later: "稍後", early: "早", soon: "很快", still: "仍然", already: "已經",
  just: "只是", only: "只", even: "甚至", also: "也", too: "也", very: "很",
  really: "真的", truly: "真正", quite: "頗", more: "更多", less: "更少",
  most: "最", much: "很多", many: "很多", well: "好好地",
  again: "再一次", together: "一起", alone: "獨自", away: "離開", back: "回來",
  down: "向下", up: "向上", out: "出去", outside: "外面", inside: "裡面",
  far: "遠", near: "靠近", straight: "直直地", clearly: "清楚地",
  carefully: "小心地", gently: "輕輕地", softly: "輕柔地", kindly: "友善地",
  nicely: "好好地", happily: "開心地", safely: "安全地", properly: "正確地",
  regularly: "規律地", strictly: "嚴格地", wisely: "聰明地", securely: "牢牢地",
  slowly: "慢慢地", fast: "快", daily: "每天", twice: "兩次", once: "一次",
  // 介系詞
  in: "在", on: "在…上", under: "在…下", at: "在", with: "和", without: "沒有",
  for: "給", from: "從", by: "搭／用", of: "的", about: "關於", into: "進入",
  across: "穿過", through: "穿過", behind: "在…後", before: "在…前",
  after: "在…後", during: "在…期間", between: "在…之間", over: "在…上方",
  off: "離開", instead: "反而",
  // 稱讚／禮貌／招呼
  hi: "嗨", hello: "哈囉", goodbye: "再見", bye: "掰掰", hey: "嘿",
  please: "請", thank: "謝謝", thanks: "謝謝", sorry: "抱歉", dear: "親愛的",
  awesome: "太棒了", wonderful: "太棒了", super: "超級", yay: "耶",
  // 動詞
  absorb: "吸收", add: "加", admire: "欣賞", answer: "回答", answers: "回答",
  appreciate: "感謝", arriving: "抵達", ask: "問", asks: "問",
  bake: "烘焙", baked: "烤好的", bakes: "烘焙", balance: "平衡",
  bark: "吠叫", bloom: "開花", blooms: "開花", blow: "吹", blows: "吹",
  boarding: "上車", borrow: "借", borrowed: "借的", bought: "買了",
  break: "休息", breathe: "呼吸", bring: "帶來", brings: "帶來",
  brush: "刷", brushing: "刷", builds: "建造", bump: "撞到",
  buy: "買", buying: "買", buys: "買", calm: "冷靜", calming: "讓人放鬆的",
  care: "照顧", carry: "提", carrying: "提著", catch: "接住",
  celebrate: "慶祝", change: "改變", check: "檢查", cheer: "加油",
  chew: "嚼", clean: "乾淨", climb: "爬", close: "關", closing: "關閉",
  comes: "來", come: "來", cook: "煮", cooking: "煮飯", count: "數",
  cross: "過", crossing: "過馬路", dance: "跳舞", dig: "挖",
  draw: "畫", drink: "喝", drinking: "喝", drinks: "飲料",
  drives: "駕駛", drop: "丟", dropping: "掉", drops: "水滴",
  eat: "吃", eating: "吃", enjoy: "享受", exit: "離開", exiting: "下車",
  fall: "落下", feed: "餵", feel: "覺得", fight: "吵架",
  find: "找到", finish: "完成", fires: "點燃", fix: "修理",
  fold: "摺", forget: "忘記", gave: "給了", get: "拿／得到", getting: "變得",
  give: "給", gives: "給", glides: "滑翔", go: "去", goes: "去",
  got: "拿到", grab: "抓", graduate: "畢業", grow: "長大／種",
  growing: "成長", grows: "長出", guards: "守護", hang: "掛",
  has: "有", have: "有", help: "幫忙", helping: "幫忙", helps: "幫忙",
  hold: "拿住", hopping: "跳", hops: "跳", hurt: "受傷",
  inhale: "吸氣", jump: "跳", jumps: "跳", keep: "保持", keeping: "保持", keeps: "保持",
  know: "知道", lasts: "持續", learn: "學習", learned: "學到", learning: "學習",
  leave: "離開", leaves: "葉子", leaving: "離開", left: "留下／左",
  like: "喜歡", likes: "喜歡", listen: "聽", live: "住", lives: "住", living: "活著",
  look: "看", looks: "看起來", loosen: "放鬆", lose: "弄丟",
  love: "愛", loves: "愛", made: "做了", mail: "寄信", mailing: "寄",
  make: "做", makes: "使／做", mark: "標記", meet: "遇見",
  move: "動", need: "需要", needs: "需要", offer: "提供",
  open: "開", opens: "開門", pack: "收拾", paint: "畫",
  pass: "經過／通過", pick: "挑／摘", plans: "計畫", plant: "種",
  play: "玩", playing: "玩", plays: "玩", prep: "準備", prevent: "預防",
  protect: "保護", push: "推", put: "放", puts: "放",
  rain: "下雨", raining: "下雨", rang: "響了", read: "讀", reading: "閱讀", reads: "讀",
  recycle: "回收", recycling: "回收", reduce: "減少", remember: "記得",
  rest: "休息", return: "歸還", reuse: "再利用", ride: "騎", riding: "騎",
  ring: "響", run: "跑", runs: "跑", rush: "衝",
  sang: "唱了", save: "節省／拯救", saves: "節省", say: "說",
  see: "看到", send: "寄", sends: "寄", set: "設定",
  share: "分享", sharing: "分享", shining: "閃耀", show: "展示", showed: "展示", shows: "展示",
  sing: "唱", sip: "小口喝", sit: "坐", sits: "坐", skipped: "跳過",
  sleep: "睡覺", sleeping: "睡覺", sleeps: "睡覺", smells: "聞起來",
  smile: "微笑", smiling: "微笑", snows: "下雪", sort: "分類",
  speak: "說", speaks: "說", spend: "花", spins: "旋轉", spotted: "發現",
  spread: "傳播", sprouts: "發芽", stand: "站", standing: "站著",
  start: "開始", starts: "開始", stay: "待著", stayed: "待過", stays: "保持",
  step: "踏", stick: "貼", stomp: "踩踏", stop: "停", stops: "停",
  stretch: "伸展", study: "讀書", swim: "游泳", swims: "游泳",
  take: "拿／搭", takes: "花／帶", taking: "拿", tell: "告訴",
  think: "想", thinking: "思考", throw: "丟", treat: "對待",
  trick: "欺騙", try: "試", turn: "轉／輪到", turns: "輪到",
  typed: "打了", typing: "打字", type: "打字", use: "使用", using: "使用",
  visited: "拜訪", wags: "搖", wait: "等", waiting: "等",
  wake: "醒來", walk: "走", walks: "散步", want: "想要", wants: "想要",
  wash: "洗", waste: "浪費", watched: "看", watches: "看",
  water: "水", wave: "揮手", waves: "波浪", wear: "穿", wears: "穿",
  work: "工作", working: "運作", works: "有效", wrap: "包",
  write: "寫", writing: "寫", zip: "拉上",
  // 顏色／形容詞
  airy: "通風的", balanced: "均衡的", best: "最好", better: "更好",
  big: "大", bigger: "更大", bit: "一點點", black: "黑色", blue: "藍色",
  brave: "勇敢", bright: "明亮", broken: "壞掉的", busy: "忙碌",
  chilly: "微涼", clear: "清楚", cold: "冷", colorful: "繽紛的",
  comfortable: "舒服", comfy: "舒服", cool: "涼爽", cute: "可愛",
  dark: "暗", dead: "枯死", deep: "深", dirty: "髒", double: "雙倍",
  easy: "簡單", eco: "環保", extra: "額外的", fair: "公平",
  famous: "有名的", first: "第一", flat: "平的", fragile: "易碎",
  fresh: "新鮮", fried: "炸的", friendly: "友善", fun: "好玩",
  funny: "好笑", gentle: "溫柔", gold: "金色", golden: "金黃",
  good: "好", grateful: "感謝的", great: "超棒", green: "綠色",
  handy: "方便的", happy: "開心", hard: "努力／難", hardworking: "勤勞",
  healthier: "更健康", healthy: "健康", helpful: "樂於助人", high: "高",
  higher: "更高", hot: "熱", huge: "巨大", hydrated: "補水充足",
  impressive: "厲害", kind: "友善", leafy: "多葉的", light: "光線／輕",
  little: "小", local: "當地的", long: "長", loud: "大聲", lovely: "可愛",
  magic: "魔法", magical: "神奇", neat: "整潔", nervous: "緊張",
  new: "新", next: "下一個", nice: "好／親切", old: "舊／老", older: "較年長",
  online: "網路上", orange: "橘色", pink: "粉紅", polite: "有禮貌",
  precious: "珍貴", pretty: "漂亮", private: "隱私的", proud: "驕傲",
  quiet: "安靜", ready: "準備好", real: "真的", red: "紅色",
  right: "正確／右", ripe: "成熟", round: "圓形", safe: "安全", safest: "最安全",
  short: "短", sick: "生病", simple: "簡單", single: "單一",
  slow: "慢", small: "小", smart: "聰明", soft: "柔軟", solar: "太陽能",
  sparkling: "閃亮", striped: "條紋", strong: "強壯", sunny: "晴朗",
  sweet: "甜", tall: "高", tidy: "整齊", tight: "緊", tiny: "很小",
  tired: "累", true: "真的", upset: "難過", useful: "有用",
  warm: "溫暖", white: "白色", whole: "整個", wide: "寬",
  yellow: "黃色", young: "年輕", yummy: "好吃",
  // 數字／星期／月份
  zero: "零", one: "一", three: "三", five: "五", eight: "八",
  ten: "十", fifteen: "十五", thirty: "三十", fifty: "五十", half: "一半",
  monday: "星期一", friday: "星期五", sunday: "星期日", july: "七月",
  "o'clock": "點鐘",
  // 名詞（生活／學校／食物／自然／郵局／車站／小鎮）
  // 補齊複合詞與常見名詞
  "high-speed": "高速", "one-dollar": "一元", "cheer-up": "加油",
  "double-check": "再檢查", "ding-ding": "叮叮", "eco-friendly": "環保",
  shiny: "閃亮", history: "歷史", way: "路／方式", oven: "烤箱",
  bird: "鳥", birds: "鳥",
  address: "地址", air: "空氣", alarm: "鬧鐘", animal: "動物", animals: "動物",
  ant: "螞蟻", apple: "蘋果", apples: "蘋果", arms: "手臂", art: "美術",
  baby: "寶寶", backpack: "書包", backpacks: "書包", bag: "袋子", bags: "袋子",
  bakery: "麵包店", bank: "銀行", batteries: "電池", beach: "海灘",
  bed: "床", bee: "蜜蜂", bees: "蜜蜂", bells: "鈴聲", berries: "莓果",
  bike: "腳踏車", bin: "垃圾桶", birthday: "生日", blossoms: "花朵",
  board: "板子", body: "身體", bones: "骨頭", book: "書", bookmark: "書籤",
  books: "書", booth: "攤位", boots: "靴子", bottle: "瓶子", bottles: "瓶子",
  bowl: "碗", box: "箱子", bread: "麵包", breakfast: "早餐", breath: "呼吸",
  breaths: "呼吸", breeze: "微風", bridge: "橋", brother: "兄弟",
  bubble: "泡泡", bug: "蟲子", bugs: "蟲子", bulbs: "燈泡", bus: "公車",
  butter: "奶油", cans: "罐子", car: "車子", carbon: "碳", card: "卡片",
  cards: "卡片", cartoons: "卡通", cat: "貓", chair: "椅子", chairs: "椅子",
  chess: "西洋棋", children: "孩子", choir: "合唱團", class: "班級",
  classmates: "同學", classroom: "教室", cloth: "布", clouds: "雲",
  club: "社團", coat: "外套", code: "密碼", coin: "硬幣", coins: "硬幣",
  color: "顏色", cookies: "餅乾", corner: "角落", corners: "角落",
  cream: "鮮奶油", crops: "作物", crosswalk: "斑馬線", cup: "杯子",
  dad: "爸爸", date: "日期", day: "天", days: "天", delivery: "寄送",
  desk: "書桌", diary: "日記", ding: "叮", dinner: "晚餐", distance: "距離",
  dog: "狗", dogs: "狗", dollar: "元", dollars: "元", dolphin: "海豚",
  door: "門", doors: "門", drivers: "司機", earth: "地球", earthworms: "蚯蚓",
  electricity: "電", elephant: "大象", end: "結束", energy: "能源",
  english: "英文", envelope: "信封", exercise: "運動", experiments: "實驗",
  exploring: "探索", expression: "表達", eyes: "眼睛", family: "家人",
  farm: "農場", farmer: "農夫", farmers: "農夫", favorite: "最喜歡",
  feeling: "感覺", feelings: "感受", fish: "魚", floor: "地板",
  flower: "花", flowers: "花", flute: "直笛", focus: "專注", food: "食物",
  fountain: "噴水池", fox: "狐狸", fridge: "冰箱", friend: "朋友",
  "friend's": "朋友的", friends: "朋友", frog: "青蛙", front: "前面",
  fruit: "水果", game: "遊戲", games: "遊戲", garden: "花園", gas: "汽油",
  gate: "大門", gift: "禮物", gifts: "禮物", goal: "目標", grain: "穀物",
  grandma: "阿嬤", grandpa: "阿公", grass: "草地", greeting: "問候",
  gym: "體育館", habit: "習慣", habits: "習慣", hall: "大廳", hand: "手",
  hands: "手", hare: "野兔", hat: "帽子", head: "頭", health: "健康",
  helpers: "小幫手", hero: "英雄", holders: "支架", home: "家",
  homework: "功課", hours: "小時", ice: "冰", idea: "想法", ink: "墨水",
  iron: "鐵", items: "物品", jacket: "外套", jar: "罐子", jars: "罐子",
  juice: "果汁", key: "鑰匙", kids: "小朋友", kindness: "善意", kite: "風箏",
  lake: "湖", lanterns: "燈籠", leaders: "隊長", letter: "信", letters: "信件",
  library: "圖書館", lights: "燈", line: "隊伍", lion: "獅子", list: "清單",
  lot: "很多", lunch: "午餐", lunchbox: "餐盒", maps: "地圖",
  markets: "市集", math: "數學", meal: "餐點", meals: "餐點",
  memories: "回憶", mess: "亂糟糟", message: "訊息", meteor: "流星",
  milk: "牛奶", mill: "風車", minutes: "分鐘", mistake: "錯誤", mistakes: "錯誤",
  mom: "媽媽", money: "錢", monster: "怪獸", months: "個月", moon: "月亮",
  morning: "早上", music: "音樂", nails: "指甲", name: "名字", naps: "午睡",
  nature: "大自然", neck: "脖子", news: "消息", night: "晚上", noodles: "麵",
  note: "紙條", number: "號碼", page: "頁", painter: "畫家", painting: "畫作",
  paper: "紙", park: "公園", parks: "公園", party: "派對", pen: "筆",
  pencil: "鉛筆", people: "人們", "people's": "別人的", period: "句號",
  pet: "寵物", pets: "寵物", picnic: "野餐", picture: "圖片", pie: "派",
  planet: "地球", plants: "植物", plastic: "塑膠", platform: "月台",
  plaza: "廣場", pocket: "口袋", pond: "池塘", pool: "水池",
  postman: "郵差", postmen: "郵差", posture: "姿勢", power: "電力",
  practice: "練習", price: "價格", problem: "問題", puppy: "小狗",
  puzzle: "拼圖", question: "問題", questions: "問題", rail: "鐵軌",
  rails: "鐵軌", rice: "米飯", rider: "騎士", riders: "騎士", road: "道路",
  room: "房間", rose: "玫瑰", rule: "規則", rules: "規則", safety: "安全",
  school: "學校", science: "自然", screens: "螢幕", sea: "大海", seal: "封好",
  seat: "座位", seed: "種子", semester: "學期", sentence: "句子",
  shade: "樹蔭", shoes: "鞋子", shop: "商店", shopkeeper: "店長",
  shoppers: "顧客", shopping: "買東西", side: "旁邊", sign: "標誌",
  sky: "天空", snack: "點心", snacks: "點心", soap: "肥皂", soda: "汽水",
  sofa: "沙發", soil: "土壤", someday: "有一天", song: "歌", soup: "湯",
  speed: "速度", sport: "運動", spring: "春天", square: "廣場", stage: "舞台",
  stamp: "郵票", stamps: "郵票", star: "星星", stories: "故事", storm: "暴風雨",
  story: "故事", student: "學生", students: "學生", success: "成功",
  summer: "夏天", sun: "太陽", table: "桌子", tag: "標籤", tape: "膠帶",
  tasks: "任務", teacher: "老師", teachers: "老師", team: "團隊", teeth: "牙齒",
  telescope: "望遠鏡", test: "測驗", things: "東西", ticket: "車票",
  time: "時間", times: "次", top: "頂端", tortoise: "烏龜", tourists: "遊客",
  town: "小鎮", toys: "玩具", train: "火車", trains: "火車", trash: "垃圾",
  traveler: "旅人", travelers: "旅人", travels: "旅行", tree: "樹", trees: "樹",
  trip: "旅行", tummy: "肚子", tv: "電視", veggies: "蔬菜", vehicle: "車輛",
  view: "風景", vines: "藤蔓", voice: "聲音", volunteers: "志工",
  warmth: "溫暖", warning: "警告", weather: "天氣", week: "週",
  wheat: "小麥", wind: "風", windmill: "風車", windmills: "風車",
  wool: "羊毛", word: "單字", words: "單字", world: "世界", worms: "蟲子",
  wrists: "手腕", year: "年", zoo: "動物園",
  // 國小 300 核心補充（涵蓋 G3～G6 全部課本填空字彙）
  chinese: "國語", pe: "體育", "t-shirt": "T恤", taipei: "臺北",
  autumn: "秋天", winter: "冬天", noon: "中午", seven: "七", nine: "九", twelve: "十二",
  ball: "球", banana: "香蕉", baseball: "棒球", basket: "籃子",
  bathroom: "浴室", bedroom: "臥室", kitchen: "廚房",
  bear: "熊", giraffe: "長頸鹿", monkey: "猴子", panda: "熊貓",
  pig: "豬", cow: "乳牛", duck: "鴨子", rabbit: "兔子", sheep: "綿羊", tiger: "老虎",
  berry: "莓果", pear: "水梨", pizza: "披薩", cookie: "餅乾", cake: "蛋糕",
  egg: "蛋", hamburger: "漢堡", coffee: "咖啡", tea: "茶",
  fork: "叉子", plate: "盤子", spoon: "湯匙",
  beside: "旁邊", boat: "船", brown: "棕色", gray: "灰色",
  call: "打電話", ceiling: "天花板", cheap: "便宜", clap: "拍手",
  clock: "時鐘", cloud: "雲", doctor: "醫生", nurse: "護理師", vet: "獸醫",
  dress: "洋裝", glasses: "眼鏡", shirt: "襯衫", sock: "襪子", watch: "手錶",
  eraser: "橡皮擦", notebook: "筆記本", ruler: "尺",
  face: "臉", tail: "尾巴", fly: "飛", glad: "高興",
  hungry: "餓", thirsty: "口渴", sad: "難過",
  lamp: "檯燈", map: "地圖", office: "辦公室", post: "郵政",
  rainy: "下雨的", windy: "多風的", raise: "舉起",
  running: "跑步", sister: "姊妹", station: "車站",
  toy: "玩具", umbrella: "雨傘", wall: "牆壁", window: "窗戶",
  // Phase 4 英語商業港（english_harbor_v1）主題詞彙
  harbor: "海港", port: "港口", sailor: "水手",
  explore: "探索", explores: "探索",
  design: "設計", sentence: "句子", sentences: "句子",
  lantern: "燈籠", lanterns: "燈籠", compass: "指南針",
  bilingual: "雙語的", menu: "菜單", postcard: "明信片",
  exciting: "令人興奮的", adventure: "冒險", guidebook: "導覽手冊",
  sail: "航行", sailing: "航行", guest: "客人", guests: "客人",
  ship: "船", ships: "船隻", arrive: "抵達",
  treasure: "寶藏", treasures: "寶藏",
  trade: "貿易", spice: "香料", spices: "香料",
  ocean: "海洋", glow: "發光", warmly: "溫暖地", dusk: "黃昏",
  welcome: "歡迎", brave: "勇敢的", gentle: "溫柔的",
  wind: "風", winds: "微風", breeze: "微風", daily: "每天",
  carry: "搬運", bright: "明亮的", colorful: "繽紛的",
  together: "一起", every: "每一個", stories: "故事",
  visits: "拜訪", brings: "帶來", build: "建造", builds: "建造",
  paper: "紙雕", town: "小鎮",
  fresh: "新鮮的", note: "紙條", nice: "親切的",
  sweet: "香甜的", friendly: "友善的", golden: "金色的",
  wonderful: "精彩的", practice: "練習",
};

function cleanWord(tok) {
  return String(tok || "")
    .toLowerCase()
    .replace(/^[^a-z0-9']+|[^a-z0-9']+$/gi, "")
    .replace(/[’]/g, "'");
}

function lookupWord(rawKey) {
  const k = cleanWord(rawKey);
  if (!k) return "";
  if (EN_DICT[k]) return EN_DICT[k];
  if (k.endsWith("'s")) {
    const base = k.slice(0, -2);
    if (EN_DICT[base]) return `${EN_DICT[base]}的`;
  }
  if (k.endsWith("ies") && k.length > 4) {
    const base = `${k.slice(0, -3)}y`;
    if (EN_DICT[base]) return EN_DICT[base];
  }
  if (k.endsWith("ing") && k.length > 5) {
    const b1 = k.slice(0, -3);
    if (EN_DICT[b1]) return EN_DICT[b1];
    if (EN_DICT[`${b1}e`]) return EN_DICT[`${b1}e`];
  }
  if (k.endsWith("ed") && k.length > 4) {
    const b1 = k.slice(0, -2);
    if (EN_DICT[b1]) return EN_DICT[b1];
    if (EN_DICT[`${b1}e`]) return EN_DICT[`${b1}e`];
  }
  if (k.endsWith("es") && k.length > 4 && EN_DICT[k.slice(0, -2)]) return EN_DICT[k.slice(0, -2)];
  if (k.endsWith("s") && k.length > 3 && EN_DICT[k.slice(0, -1)]) return EN_DICT[k.slice(0, -1)];
  return "";
}

const CJK_OR_FW_RE = /[\u3000-\u303F\u4E00-\u9FFF\uFF00-\uFFEF]/;
const CJK_SPLIT_RE = /([\u3000-\u303F\u4E00-\u9FFF\uFF00-\uFFEF]+)/g;

function tokenizeForGloss(text) {
  const wsTokens = text.split(/\s+/).filter(Boolean);
  if (!CJK_OR_FW_RE.test(text)) return wsTokens;
  const tokens = [];
  for (const tok of wsTokens) {
    if (!CJK_OR_FW_RE.test(tok)) {
      tokens.push(tok);
      continue;
    }
    for (const part of tok.split(CJK_SPLIT_RE)) {
      if (part) tokens.push(part);
    }
  }
  return tokens;
}

/**
 * 將任意英文句子轉成 `[{ en, zh, isBlank?, isCjk? }, ...]` 逐詞／片語中文膠囊對照陣列。
 */
export function buildEnGlossPairs(sentence, opts = {}) {
  const text = String(sentence || "").trim();
  if (!text) return [];
  const blankGloss = String(opts?.blankGloss || "").trim().replace(/[？?！!。，]+$/, "");
  const rawTokens = tokenizeForGloss(text);
  if (!rawTokens.length) return [];

  const lowerTokens = rawTokens.map((t) => (CJK_OR_FW_RE.test(t) ? "" : cleanWord(t)));
  const endsWithQ = /\?\s*$/.test(text);
  const hasWh = lowerTokens.some((w) => WH_WORDS.has(w));
  const hasOr = lowerTokens.includes("or");
  const isWeatherLike =
    lowerTokens[0] === "what's" && lowerTokens.includes("weather") && lowerTokens.includes("like");
  const isHowAreYou =
    lowerTokens[0] === "how" && lowerTokens[1] === "are" && lowerTokens[2] === "you";

  const out = [];
  let i = 0;
  while (i < rawTokens.length) {
    if (CJK_OR_FW_RE.test(rawTokens[i])) {
      out.push({ en: rawTokens[i], zh: "", isCjk: true });
      i += 1;
      continue;
    }

    // 1. 優先比對 3 詞、2 詞片語（包含 want to / go to / listen to / what color / after school）
    let matched = false;
    for (const len of [3, 2]) {
      if (i + len > rawTokens.length) continue;
      // 不要跨句號／問號／驚嘆號合併片語
      let crossesSent = false;
      for (let k = i; k < i + len - 1; k++) {
        if (/[.!?。！？]$/.test(rawTokens[k])) { crossesSent = true; break; }
      }
      if (crossesSent) continue;
      const slice = lowerTokens.slice(i, i + len);
      const hit = EN_PHRASES.find(([pat]) => pat.length === len && pat.every((p, idx) => p === slice[idx]));
      if (hit) {
        out.push({ en: rawTokens.slice(i, i + len).join(" "), zh: hit[1] });
        i += len;
        matched = true;
        break;
      }
    }
    if (matched) continue;

    const raw = rawTokens[i];
    const w = lowerTokens[i];
    const prev = i > 0 ? lowerTokens[i - 1] : "";
    const next = i + 1 < lowerTokens.length ? lowerTokens[i + 1] : "";
    const isSentStart = i === 0 || /[.!?。！？]$/.test(rawTokens[i - 1]);

    // 2. 填空底線：若有提供該單字中文翻譯，直接顯示在底線正下方！
    if (/^[_＿]+[.!?,;:"']*$/.test(raw)) {
      out.push({ en: raw, zh: blankGloss, isBlank: Boolean(blankGloss) });
      i += 1;
      continue;
    }

    // 3. 特殊問句
    if (isWeatherLike && w === "what's") {
      out.push({ en: raw, zh: "怎麼樣" });
      i += 1;
      continue;
    }
    if (isWeatherLike && w === "like") {
      out.push({ en: raw, zh: "" });
      i += 1;
      continue;
    }
    if (isHowAreYou && w === "how") {
      out.push({ en: raw, zh: "好嗎" });
      i += 1;
      continue;
    }
    if (isHowAreYou && w === "are") {
      out.push({ en: raw, zh: "" });
      i += 1;
      continue;
    }

    // 4. 冠詞一律留白
    if (ARTICLES.has(w)) {
      out.push({ en: raw, zh: "" });
      i += 1;
      continue;
    }

    // 5. 助動詞 vs 實義動詞 do / does / did
    if (AUX_DO.has(w)) {
      const auxNextSet = new Set(["you", "we", "they", "he", "she", "it", "i", "not"]);
      const isMainDo = !isSentStart && (
        (["you", "we", "they", "i", "should", "can", "will", "would"].includes(prev) && !auxNextSet.has(next))
        || /^[_＿]+/.test(rawTokens[i + 1] || "")
      );
      if (isMainDo) {
        out.push({ en: raw, zh: "做" });
      } else {
        const gloss = isSentStart && endsWithQ && !hasWh && !hasOr ? "嗎" : "";
        out.push({ en: raw, zh: gloss });
      }
      i += 1;
      continue;
    }

    // 5b. 連詞 when（「當」）vs 疑問詞 when（「什麼時候」）
    if (w === "when") {
      const isQuestionWhen = isSentStart && endsWithQ && ["do", "does", "did", "is", "am", "are", "was", "were", "can", "will", "would", "should"].includes(next);
      out.push({ en: raw, zh: isQuestionWhen ? "什麼時候" : "當" });
      i += 1;
      continue;
    }

    // 5c. 介系詞 like（「像」）vs 動詞 like（「喜歡」）
    if (w === "like") {
      const subjLike = new Set(["i", "you", "we", "they", "don't", "do", "doesn't", "did", "to", "also", "really", "very", "would", "he", "she", "it"]);
      const prevIsBlank = /^[_＿]+/.test(rawTokens[i - 1] || "");
      const isPrepLike = (next === "a" || next === "an") && (prevIsBlank || (prev && !subjLike.has(prev)));
      if (isPrepLike) {
        out.push({ en: raw, zh: "像" });
        i += 1;
        continue;
      }
    }

    // 5d. light（關燈／電燈語境）& class（科目＿＿課）& left/right（方向）& change（購物找零語境）
    if (w === "change") {
      const hasMoneyCtx = lowerTokens.some((t) =>
        ["dollar", "dollars", "coin", "coins", "money", "pay", "paid", "buy", "cost", "price", "shop", "market", "count"].includes(t)
      );
      if (hasMoneyCtx || prev === "much" || prev === "get" || prev === "check") {
        out.push({ en: raw, zh: "找零" });
        i += 1;
        continue;
      }
    }
    if (w === "light" && (prev === "the" || prev === "green" || prev === "red")) {
      out.push({ en: raw, zh: "燈" });
      i += 1;
      continue;
    }
    if (w === "class" && (/^[_＿]+/.test(rawTokens[i - 1] || ""))) {
      out.push({ en: raw, zh: "課" });
      i += 1;
      continue;
    }
    if (w === "right" && prev === "your") {
      out.push({ en: raw, zh: "右邊" });
      i += 1;
      continue;
    }
    if (w === "clean" && isSentStart && ["your", "the", "up", "out", "it", "this", "my"].includes(next)) {
      out.push({ en: raw, zh: "清潔" });
      i += 1;
      continue;
    }

    // 5e. so：後接形容詞／副詞翻「這麼」，連接子句才翻「所以」
    if (w === "so") {
      const soAdjAdv = new Set([
        "pretty", "cute", "good", "nice", "happy", "glad", "sad", "big", "small",
        "fast", "slow", "cold", "hot", "warm", "cool", "fun", "funny", "yummy",
        "sweet", "tall", "short", "kind", "easy", "hard", "much", "many",
        "helpful", "brave", "bright", "clean", "dirty", "loud", "quiet", "safe",
        "tired", "hungry", "thirsty", "smart", "strong", "soft", "fresh", "high",
        "early", "busy", "proud", "warm", "chilly", "far", "near", "long",
        "healthy", "polite", "gentle", "wonderful", "great", "tiny", "huge",
      ]);
      out.push({ en: raw, zh: soAdjAdv.has(next) ? "這麼" : "所以" });
      i += 1;
      continue;
    }

    // 6. Be 動詞：在 How much is / V-ing / 進行式時留白，否則翻「是」或「在」
    if (BE_VERBS.has(w)) {
      let gloss = "是";
      if (prev === "much" || prev === "many" || prev === "old") gloss = "";
      else if (next.endsWith("ing")) gloss = "正在";
      else if (["in", "on", "under", "at", "here", "there", "near", "behind"].includes(next)) gloss = "在";
      else if (isSentStart && endsWithQ && !hasWh && !hasOr) gloss = "嗎";
      out.push({ en: raw, zh: gloss });
      i += 1;
      continue;
    }

    // 7. 獨立的 `to`（核心原則！）
    if (w === "to") {
      const recentFrom = lowerTokens.slice(Math.max(0, i - 5), i).includes("from");
      const nextAfterArt = (ARTICLES.has(next) && i + 2 < lowerTokens.length) ? lowerTokens[i + 2] : next;
      const toDest = new Set(["work", "school", "home", "bed", "class", "town", "park", "zoo", "page", "ten", "lake", "sea", "shop", "market", "library", "station"]);
      let gloss = "給";
      if (recentFrom || (prev === "one" && next === "ten") || next === "page") {
        gloss = "到";
      } else if (/^[_＿]+/.test(rawTokens[i + 1] || "")) {
        const objPrev = new Set(["say", "send", "give", "write", "talk", "speak", "listen", "kind", "nice", "friendly", "read"]);
        gloss = objPrev.has(prev) ? "給" : "";
      } else if (next && INFINITIVE_NEXT_VERBS.has(next)) {
        // 不定詞記號：不單獨翻
        gloss = "";
      } else if (!/\?\s*$/.test(raw) && (DIRECTION_PREV_WORDS.has(prev) || toDest.has(nextAfterArt))) {
        gloss = "到";
      }
      out.push({ en: raw, zh: gloss });
      i += 1;
      continue;
    }

    out.push({ en: raw, zh: lookupWord(w) });
    i += 1;
  }

  return out;
}
