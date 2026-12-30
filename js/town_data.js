// 紙雕小鎮：打字物語 — 商店老闆（伴讀動態立繪）、真實建築座標、道具、任務與分級句庫
// 座標對齊 js/default_plaza_scene.json（會考網管理員預設佈局）
import {
  TEXTBOOK_CLOZE_ZH,
  TEXTBOOK_CLOZE_EN,
  getClozePoolForShop,
  buildZhClozeGoal,
  buildEnClozeGoal,
  hydrateTextbookClozeGrade,
} from "./textbook_cloze_db.js";
import {
  EDU_SCENARIOS_ZH,
  EDU_SCENARIOS_EN,
  EDU_RHETORIC_G56,
  hydrateEduScenarios,
} from "./edu_scenarios_g46.js";
import {
  ZH_PATTERN_SENTENCES,
  ZH_PATTERN_PHRASES,
  ZH_FIX_TYPOS,
  ZH_ZHUYIN_TO_HANZI,
  getZhPracticePool,
  hydrateZhPractice,
} from "./zh_practice_db.js";

export const DIFFICULTY_META = {
  1: { label: "L1 入門", desc: "2～3 字生活單詞", baseCoins: 8, baseXp: 7, energyCost: 4 },
  2: { label: "L2 基礎", desc: "4～6 字簡單詞組", baseCoins: 11, baseXp: 10, energyCost: 5 },
  3: { label: "L3 進階", desc: "7～10 字生活短句", baseCoins: 15, baseXp: 14, energyCost: 6 },
  4: { label: "L4 熟練", desc: "11～15 字完整短句", baseCoins: 20, baseXp: 19, energyCost: 8 },
  5: { label: "L5 大師", desc: "16～22 字敘述長句", baseCoins: 26, baseXp: 25, energyCost: 9 },
};

export const FARM_PLOT_PRICES = [50, 90, 140, 200, 280];

export const FARM_PLOT_COORDS = [
  { idx: 0, label: "穀倉旁農地", x: -59, z: 13, w: 12.6, h: 12.6, r: 8.8 },
  { idx: 1, label: "市政廳後農地", x: -52, z: -9.5, w: 13.6, h: 8.6, r: 8.4 },
  { idx: 2, label: "麵包店東農地", x: -16, z: 26, w: 12.6, h: 8.6, r: 8.2 },
  { idx: 3, label: "麵包店南農地", x: -16, z: 39, w: 12.6, h: 8.6, r: 8.2 },
  { idx: 4, label: "教堂前農地", x: 48, z: 20, w: 13.6, h: 9.6, r: 8.6 },
];

export function resolveFarmPlotByPos(px, pz) {
  let best = null;
  for (const fp of FARM_PLOT_COORDS) {
    const dist = Math.hypot(px - fp.x, pz - fp.z);
    if (dist <= fp.r && (!best || dist < best.dist)) {
      best = { plot: fp, dist };
    }
  }
  return best ? best.plot : null;
}

export const TOWN_LANDMARKS = [
  {
    key: "townhall",
    icon: "🏛️",
    nameZh: "小鎮市政廳",
    nameEn: "Town Hall",
    npcNameZh: "熊博士",
    npcNameEn: "Dr. Bear",
    portrait: { type: "grid2x2", sheet: "assets/pets/npc_townhall_bear.webp?v=388" },
    coords: { x: -38.64, z: -7.0, r: 9.2, roofY: 7.4, dx: 4.2, dy: 0.0 },
    roleDescZh: "生活禮儀・任務",
    lessonTheme: "生活禮儀與公民素養（排隊、有禮貌打招呼、準時守規矩）",
    persona: "熊博士，戴眼鏡、親切簡短、喜歡引導三年級學生學生活禮儀的市政廳小熊。",
    bonusType: "quest",
    shopItems: [],
    greetings: {
      zh: {
        1: "早安！歡迎來到市政廳，今天想先接什麼任務領原料呢？",
        2: "早安小朋友！去各間商店幫忙聊天打字採集原料，回知識城鎮蓋建築就會自動收稅金幣喔！",
        3: "早安啊小勇者！記得隨時看看任務表與知識城鎮，運作中的產線每回合都會自動產出金幣稅收！",
      },
      en: {
        1: { en: "Good morning! Ready to start today?", zh: "早安！準備好開始今天了嗎？" },
        2: { en: "Welcome to Town Hall! Check your quests to gather materials and trigger town tax.", zh: "歡迎來到市政廳！看看任務可以領取原料、促進城鎮稅收喔。" },
        3: { en: "Good morning! Visit every shop in town and collect great rewards!", zh: "早安！去拜訪小鎮的每間商店拿超棒獎勵吧！" },
      },
    },
    typingGoals: {
      zh: {
        1: [
          "排隊守規矩", "準時做功課", "一起去幫忙", "小鎮真熱鬧", "我要解任務", "過馬路看路",
          "笑一笑問好", "借東西先問", "輕聲說清楚", "整理好書包", "守信用最棒", "走斑馬線過",
          "記得要說請", "扶同學一把", "安靜聽講話", "按順序排隊", "小朋友們好",
        ],
        2: [
          "排隊的時候不插隊最有禮貌。", "我每天都會先把書包整理好。", "見到鄰居笑一笑，小鎮更溫暖。", "答應別人的事情一定要做到喔。",
          "過馬路時要左右看清楚再走。", "不小心撞到別人會立刻說抱歉。", "跟同學借的東西用完馬上歸還。", "在教室裡輕聲說話大家更舒服。",
          "做完功課再去玩耍感覺特別安心。", "看到有人掉東西會幫忙撿起來。", "大家一起分工合作事情做得快。", "把椅子輕輕靠好走道才不會擋。",
          "小朋友排隊上二樓教室很整齊。",
        ],
        3: [
          "今天我要先認真完成市政廳的任務，再帶著金幣去小鎮四處探險！", "有禮貌的小朋友會先排隊、輕聲說話，大家都會喜歡跟他做朋友！",
          "出門過馬路時一定要走斑馬線，而且要看清楚左右都沒有車子才安全。", "借別人的文具或故事書以前要先問一聲，用完記得小心保管並準時還。",
          "看到同學跌倒或找不到東西時，主動過去伸出援手會讓人非常感動！", "每天睡前自己把課本和鉛筆盒收進書包，隔天早上出門就不慌不忙了。",
          "答應老師和父母的事情要努力做到，當一個守信用的孩子最讓人放心。", "大家一起維護小鎮廣場的整潔和秩序，這座紙雕小鎮就會變得越來越美。",
        ],
      },
      en: {
        1: [
          { en: "Wait in line.", zh: "排隊等候。" }, { en: "Check my quests.", zh: "看看我的任務。" }, { en: "Follow the rules.", zh: "遵守規矩。" },
          { en: "Say excuse me.", zh: "記得說不好意思。" }, { en: "Help a friend.", zh: "幫朋友一個忙。" }, { en: "Pack my bag.", zh: "整理我的書包。" },
        ],
        2: [
          { en: "I finish my homework first.", zh: "我先完成功課。" }, { en: "Let us help our friends.", zh: "我們一起幫朋友吧。" },
          { en: "Please stand neatly in line.", zh: "請整齊地排隊喔。" }, { en: "I keep my promises every day.", zh: "我每天都遵守約定。" },
          { en: "Look left and right first.", zh: "先看左邊和右邊。" },
        ],
        3: [
          { en: "I will finish my quests and earn shiny coins today!", zh: "我今天要完成任務並賺閃亮亮的金幣！" },
          { en: "Being polite and kind makes our little town shine brightly!", zh: "有禮貌又友善能讓我們的小鎮閃閃發亮！" },
          { en: "Always cross the street safely on the crosswalk!", zh: "過馬路時一定要安全地走斑馬線喔！" },
          { en: "Packing my schoolbag at night helps me feel ready every morning!", zh: "晚上先整理好書包讓我每天早上都能輕鬆出門！" },
        ],
      },
    },
  },
  {
    key: "bakery",
    icon: "🥐",
    nameZh: "香香麵包店",
    nameEn: "Cozy Bakery",
    npcNameZh: "奶霜兔",
    npcNameEn: "Cream Bunny",
    portrait: { type: "grid2x2", sheet: "assets/pets/npc_bakery_bunny.webp?v=388" },
    coords: { x: -28.78, z: 28.0, r: 9.2, roofY: 6.2, dx: 3.8, dy: 0.0 },
    roleDescZh: "營養教育・麵包",
    lessonTheme: "營養與飲食教育（六大類食物、全穀雜糧、少吃太甜的零食、飯前洗手）",
    persona: "奶霜兔，溫柔簡短、會順便教三年級學生營養小知識的兔兔烘焙師。",
    bonusType: "energy",
    shopItems: [
      { id: "croissant", nameZh: "奶油可頌", nameEn: "Butter Croissant", price: 30, emoji: "🥐", descZh: "補充 +30 ⚡ 能量", effect: { energy: 30 } },
      { id: "toast", nameZh: "鮮奶吐司", nameEn: "Milk Toast", price: 50, emoji: "🍞", descZh: "補充 +55 ⚡ 能量", effect: { energy: 55 } },
      { id: "puff", nameZh: "草莓泡芙", nameEn: "Berry Puff", price: 75, emoji: "🧁", descZh: "補充 +90 ⚡ 能量", effect: { energy: 90 } },
    ],
    greetings: {
      zh: {
        1: "歡迎光臨麵包店！剛烤好的可頌好香喔～",
        2: "嗨！打字累了嗎？可以到上方商店分頁打字買麵包補充能量喔！",
        3: "歡迎來到香香麵包店！練習打字會消耗能量，吃一個熱呼呼的麵包就能立刻恢復精神喔！",
      },
      en: {
        1: { en: "Fresh bread is ready!", zh: "新鮮麵包出爐囉！" },
        2: { en: "Hungry? Buy some warm bread to restore energy!", zh: "餓了嗎？買個熱麵包補充能量吧！" },
        3: { en: "Welcome to Cozy Bakery! Soft croissants give you lots of energy.", zh: "歡迎來到香香麵包店！鬆軟的可頌能給你滿滿能量。" },
      },
    },
    typingGoals: {
      zh: {
        1: [
          "剛烤好可頌", "吐司好鬆軟", "記得先洗手", "早餐真營養", "搭配溫牛奶", "飯後要刷牙",
          "多吃小番茄", "看有效日期", "慢慢咬才香", "點心少吃甜", "多喝白開水", "烤爐熱呼呼",
          "蘋果脆又甜", "洗手用肥皂", "吃營養早餐", "吃完了刷牙", "好吃的點心",
        ],
        2: [
          "吃東西前要用肥皂洗手才衛生。", "全麥麵包配上牛奶營養最均衡。", "細嚼慢嚥對肚子真的很好喔。", "剛出爐的草莓泡芙聞起來真香！",
          "每天吃早餐上課才會更有精神。", "買包裝食物記得看清楚有效日期。", "飯後刷牙漱口才不會長出蛀牙。", "甜甜的點心偶爾吃一點點就好。",
          "白開水比含糖飲料還要健康多了。", "搭配當季水果能幫我們補充維生素。", "麵包店裡飄著奶油和麥子的香氣。", "吃飯不挑食身體才會長得又高又壯。",
          "偶爾吃一塊小蛋糕當作點心吧。",
        ],
        3: [
          "我買了一塊鬆軟的鮮奶吐司，吃完之後能量滿滿，可以繼續快樂打字！", "每天吃營養的早餐再去上學，不只精神百倍，上課也會更加專心喔！",
          "拿到香香的麵包先不急著咬下去，記得用肥皂把雙手搓洗乾淨才安心。", "買食品時先看包裝上的有效日期，這樣才能吃到最新鮮又健康的食物。",
          "吃東西的時候放慢速度細嚼慢嚥，不只可以品嚐香味，肚子也更舒服！", "蔬菜、水果、牛奶和全穀麵包每天都要輪流吃，營養均衡最有活力。",
          "飯後記得乖乖刷牙或用清水漱口，把牙縫裡的小殘渣清理乾淨不蛀牙。", "比起喝甜甜的手搖飲料，多喝清涼的白開水才是照顧牙齒的好習慣喔。",
        ],
      },
      en: {
        1: [
          { en: "Warm toast!", zh: "熱騰騰的吐司！" }, { en: "Wash my hands.", zh: "先洗洗手。" }, { en: "Fresh milk.", zh: "新鮮牛奶。" },
          { en: "Eat breakfast.", zh: "記得吃早餐。" }, { en: "Brush my teeth.", zh: "飯後要刷牙。" }, { en: "Sweet berries.", zh: "甜甜的莓果。" },
        ],
        2: [
          { en: "This warm bread smells very good.", zh: "這塊熱麵包聞起來真香。" }, { en: "I always eat a healthy breakfast.", zh: "我每天都吃健康早餐。" },
          { en: "Wash your hands with soap first.", zh: "先用肥皂把雙手洗乾淨。" }, { en: "Plain water keeps my teeth strong.", zh: "白開水能讓牙齒保持健康。" },
          { en: "Fresh fruit gives us bright energy.", zh: "新鮮水果能給我們滿滿活力。" },
        ],
        3: [
          { en: "Eating a sweet puff gives me energy to keep typing!", zh: "吃一顆甜甜泡芙讓我充滿繼續打字的能量！" },
          { en: "Whole wheat bread and fruit help kids grow strong!", zh: "全麥麵包和水果能幫助小朋友健康長高！" },
          { en: "Remember to check the date on every food package!", zh: "記得檢查每個食品包裝上的有效日期喔！" },
          { en: "Chewing slowly helps us enjoy every yummy bite of toast!", zh: "細嚼慢嚥能讓我們享受每一口好吃的吐司！" },
        ],
      },
    },
  },
  {
    key: "bookshop",
    icon: "📚",
    nameZh: "紙雕書局",
    nameEn: "Paper Bookshop",
    npcNameZh: "咕咕博士",
    npcNameEn: "Prof. Owl",
    portrait: { type: "grid2x2", sheet: "assets/pets/pet_english_1.webp?v=388" },
    coords: { x: 45.48, z: -6.17, r: 9.5, roofY: 6.8, dx: 3.8, dy: 0.0 },
    roleDescZh: "國語閱讀・加成",
    lessonTheme: "國語閱讀與寫作常識（標點符號、查字典、愛護書本、造句技巧）",
    persona: "咕咕博士，溫柔簡短、會順便教三年級學生閱讀與標點符號的貓頭鷹店長。",
    bonusType: "buff",
    shopItems: [
      { id: "zhuyin_book", nameZh: "注音小字典", nameEn: "Zhuyin Dictionary", price: 70, emoji: "📘", descZh: "4 次對話 · XP ×1.5", effect: { xpBuffRounds: 4, mult: 1.5 } },
      { id: "coin_notebook", nameZh: "稅收筆記本", nameEn: "Tax Ledger", price: 75, emoji: "📒", descZh: "4 次結算 · 城鎮稅收 ×1.4", effect: { coinBuffRounds: 4, mult: 1.4 } },
      { id: "magic_storybook", nameZh: "魔法故事書", nameEn: "Magic Storybook", price: 130, emoji: "📕", descZh: "4 次結算 · XP×2 & 稅收×1.6", effect: { xpBuffRounds: 4, coinBuffRounds: 4, xpMult: 2, taxMult: 1.6, mult: 1.6 } },
    ],
    greetings: {
      zh: {
        1: "歡迎來到書局！今天想讀點什麼呢？",
        2: "嗨！店裡有神奇的小字典與稅收筆記本，能提升經驗值和城鎮稅收喔。",
        3: "歡迎光臨紙雕書局！跟我聊天打字可採集學科原料，也能在商店買道具強化城鎮稅收！",
      },
      en: {
        1: { en: "Welcome to the bookshop!", zh: "歡迎來到書局！" },
        2: { en: "Magic books boost your XP and town tax!", zh: "魔法書能提升你的經驗和城鎮稅收！" },
        3: { en: "Reading stories and typing carefully make your town thrive!", zh: "讀故事加上仔細打字能讓小鎮越來越繁榮！" },
      },
    },
    typingGoals: {
      zh: {
        1: [
          "愛護故事書", "查注音字典", "句子加句號", "打開閱讀燈", "使用小書籤", "每天讀書喔",
          "問題加問號", "中間用逗號", "輕輕翻書頁", "認識新詞語", "把書放整齊", "大聲唸故事",
          "寫出好句子", "不要折書角", "可愛的繪本", "看二十分鐘", "書裡好故事",
        ],
        2: [
          "寫完一句話記得要加上句號喔。", "遇到不會唸的字可以翻開字典。", "安靜的書局讓人很想慢慢讀書。", "用書籤夾好頁數才不會折到書。",
          "提出問題的句子末尾要加問號。", "句子中間停頓時可以放個逗號。", "看書時保持光線明亮保護眼睛。", "書本看完要輕輕放回原來的架子。",
          "多讀好故事可以認識很多新語詞。", "查字典先看注音或部首最快找到。", "我喜歡和好朋友一起分享故事書。", "讀書的時候坐姿挺直才不會累。",
          "這本兒童繪本畫著可愛的小花。",
        ],
        3: [
          "我用金幣買了一本魔法故事書，接下來打字就能獲得雙倍的經驗和金幣！", "每天睡前閱讀十五分鐘的故事書，不但能認識新詞語，作文也會更棒！",
          "把標點符號用清楚，句號、逗號和問號就能幫讀者更快懂你想說的話。", "翻閱圖書時動作輕輕的、用書籤記住頁數，大家才能一起愛護每一本書。",
          "遇到不認識的生字別急著跳過，試著用部首或注音查字典會很有成就感！", "書局裡有童話、動物和科學繪本，每翻開一頁都像走進新的冒險世界。",
          "在光線充足的書桌旁閱讀，而且不要趴在桌上，才能照顧好明亮的雙眼。", "讀完一個有趣的故事之後，試著用自己的話講給家人聽，表達力會變強！",
        ],
      },
      en: {
        1: [
          { en: "Read a story.", zh: "讀一個故事。" }, { en: "Turn the page.", zh: "輕輕翻頁。" }, { en: "Use a bookmark.", zh: "使用書籤。" },
          { en: "Check a word.", zh: "查一個單字。" }, { en: "Bright desk lamp.", zh: "明亮的檯燈。" }, { en: "Share a book.", zh: "分享一本書。" },
        ],
        2: [
          { en: "This dictionary helps me learn fast.", zh: "這本字典幫我學得很快。" }, { en: "Reading in bright light protects your eyes.", zh: "在明亮燈光下看書能保護眼睛。" },
          { en: "Do not fold the book corners.", zh: "不要把書本的角落折起來。" }, { en: "End a question with a question mark.", zh: "問句的結尾要加上問號。" },
          { en: "Stories help us imagine new worlds.", zh: "故事能幫我們想像新世界。" },
        ],
        3: [
          { en: "With my new storybook, every round gives me bonus coins!", zh: "有了新故事書，每一輪都能拿到額外金幣！" },
          { en: "Every good story teaches us new words and fun ideas!", zh: "每本好故事都能教我們新單字和有趣的想法！" },
          { en: "Reading for fifteen minutes every day makes writing feel easy!", zh: "每天閱讀十五分鐘會讓寫作變得更容易！" },
          { en: "Using a bookmark keeps every library book neat and clean!", zh: "使用書籤能讓每本圖書保持整齊又乾淨！" },
        ],
      },
    },
  },
  {
    key: "market",
    icon: "🛒",
    nameZh: "市集攤位",
    nameEn: "Market Stall",
    npcNameZh: "小龜吉",
    npcNameEn: "Kameji",
    portrait: { type: "grid2x2", sheet: "assets/pets/pet_social_1.webp?v=388" },
    coords: { x: 17.51, z: 5.64, r: 8.8, roofY: 4.8, dx: 0.0, dy: 0.6 },
    roleDescZh: "金錢理財・換裝",
    lessonTheme: "金錢計算與理財觀念（分辨需要與想要、認識硬幣找零、儲蓄好習慣）",
    persona: "小龜吉，陽光簡短、會順便教三年級學生理財與找零觀念的小烏龜老闆。",
    bonusType: "wardrobe",
    shopItems: [
      { id: "wardrobe_pass", nameZh: "造型禮包", nameEn: "Style Pack", price: 70, emoji: "🎁", descZh: "+25 XP · 順便逛衣櫥", effect: { openWardrobe: true, xp: 25 } },
      { id: "piggy_bank", nameZh: "豐收小豬撲滿", nameEn: "Harvest Piggy", price: 50, emoji: "🐷", descZh: "4 次採集 · 額外 +1 份原料", effect: { bonusCoinRounds: 4, bonusCoins: 1 } },
    ],
    greetings: {
      zh: {
        1: "嗨！今天市集超熱鬧喔！",
        2: "想買新衣服嗎？經營知識城鎮收稅金幣，隨時可以去衣櫥換裝喔！",
        3: "歡迎來到市集攤位！打字採集原料建設小鎮賺稅收，就能來衣櫥挑漂亮服裝！",
      },
      en: {
        1: { en: "Welcome to my stall!", zh: "歡迎來到我的攤位！" },
        2: { en: "Use your shiny coins to buy cool outfits!", zh: "用亮晶晶的金幣買超酷的衣服吧！" },
        3: { en: "Every word you type brings you closer to a brand-new outfit!", zh: "你打出的每個字都會讓你離新衣服更近一步！" },
      },
    },
    typingGoals: {
      zh: {
        1: [
          "帶環保提袋", "存錢買新衣", "看清楚標價", "先想需不需", "數清楚找零", "蘋果汁真甜",
          "把零錢存好", "學會記帳本", "比價再購買", "減少塑膠袋", "挑選好帽子", "裝進小錢包",
          "不亂買東西", "市集真熱鬧", "買兩顆蘋果", "存好零用錢", "慢慢挑選吧",
        ],
        2: [
          "買東西之前先看清楚標價喔。", "我把零用錢存起來想買新帽子。", "自己帶環保袋可以少用塑膠袋。", "市集裡的蜂蜜蘋果汁喝起來很甜。",
          "拿到找零記得當場慢慢數清楚。", "先想想是真正需要還是只是想要。", "十個一元硬幣加起來等於十元。", "買完東西回家記帳最不會亂花錢。",
          "比一比價錢和份量才知道哪個好。", "把省下來的金幣存進小豬撲滿裡。", "結帳時排隊等候不推擠很有禮貌。", "我喜歡挑一套亮眼又可愛的新衣服。",
        ],
        3: [
          "今天在市集學會了分辨需要與想要，我打算把賺來的金幣好好存起來！", "拿到找零的時候當場數清楚，再收進小錢包裡，才是聰明的小小管家！",
          "自己帶著可愛的環保布袋出門逛市集，不但好裝東西還能減少塑膠垃圾。", "付五十元買三十元的果汁要找回二十元，算對了就可以安心收進口袋囉！",
          "每次花金幣前先停下來思考三秒鐘，確認是真的需要就不會買回家放著。", "每天養成把花費記在小本子上的好習慣，就能清楚看見自己存了多少錢。",
          "把辛苦打字賺到的金幣慢慢累積起來，存夠就能到衣櫥換上喜歡的造型！", "跟朋友逛市集時互相提醒看清價錢和保存期限，買得開心又安心。",
        ],
      },
      en: {
        1: [
          { en: "Bring a tote bag.", zh: "帶環保袋。" }, { en: "Save my coins.", zh: "存起我的金幣。" }, { en: "Sweet apple juice.", zh: "甜甜的蘋果汁。" },
          { en: "Count the change.", zh: "數清楚找零。" }, { en: "Check the price.", zh: "看清楚價錢。" }, { en: "Keep a budget.", zh: "養成記帳習慣。" },
        ],
        2: [
          { en: "This apple juice tastes very sweet.", zh: "這杯蘋果汁喝起來好甜。" }, { en: "I check the price before buying.", zh: "買東西前我會先看價錢。" },
          { en: "Ten one-dollar coins make ten dollars.", zh: "十個一元硬幣等於十元。" }, { en: "Count your change carefully right away.", zh: "拿到找零馬上仔細數清楚。" },
          { en: "Saving coins helps me buy outfits.", zh: "存金幣能幫我買漂亮衣服。" },
        ],
        3: [
          { en: "I earned enough coins to buy a bright new outfit today!", zh: "我今天賺夠金幣可以買一套亮眼的新衣服了！" },
          { en: "Bringing my own cloth bag keeps our town clean and green!", zh: "自己帶布袋能讓小鎮保持乾淨又環保！" },
          { en: "Think twice before spending: do I need it or want it?", zh: "花錢前多想一次：這是需要還是想要呢？" },
          { en: "Writing down what I spend teaches me how to save well!", zh: "記下自己的花費能教我學會聰明存錢！" },
        ],
      },
    },
  },
  {
    key: "postoffice",
    icon: "📮",
    nameZh: "小鎮郵局",
    nameEn: "Post Office",
    npcNameZh: "赤尾郵差",
    npcNameEn: "Foxy Post",
    portrait: { type: "grid2x2", sheet: "assets/pets/npc_post_fox.webp?v=388" },
    coords: { x: 7.84, z: 28.0, r: 9.2, roofY: 6.2, dx: 3.8, dy: 0.0 },
    roleDescZh: "寄信教學・郵局",
    lessonTheme: "郵局與寄信常識（信封要寫收件人姓名地址、寄件人、郵遞區號與貼郵票）",
    persona: "赤尾郵差，有精神又簡短、會順便教三年級學生怎麼寫信封寄信的小狐狸郵差。",
    bonusType: "coins",
    shopItems: [
      { id: "lucky_stamp", nameZh: "幸運郵票", nameEn: "Lucky Stamp", price: 45, emoji: "📮", descZh: "4 次結算 · 城鎮稅收 ×1.3", effect: { coinBuffRounds: 4, mult: 1.3 } },
    ],
    greetings: {
      zh: {
        1: "郵局報到！幫忙寄信採原料吧！",
        2: "這張明信片等著你打完寄出，順便觸發城鎮產線收稅喔！",
        3: "嗨！幫我打完這段話寄出去，就能採集原料並結算本回合城鎮稅收！",
      },
      en: {
        1: { en: "Help send mail!", zh: "幫忙寄信吧！" },
        2: { en: "Type fast to deliver this happy postcard!", zh: "快打字把這張快樂明信片送出去！" },
        3: { en: "Thank you for helping at the post office! Your town tax is ready.", zh: "謝謝你在郵局幫忙！城鎮稅收結算完成囉。" },
      },
    },
    typingGoals: {
      zh: {
        1: [
          "貼上小郵票", "寫郵遞區號", "寄張明信片", "信封寫地址", "綠色普通筒", "紅色限時筒",
          "把信封黏好", "寫上收件人", "左下寄件人", "包好泡泡紙", "檢查再寄出", "祝福送朋友",
          "字要寫清楚", "蓋上小郵戳", "寫在第二行", "貼了小郵票", "收到信了喔",
        ],
        2: [
          "寄信時要把收件人地址寫清楚。", "貼上可愛的郵票就可以寄出囉。", "這張明信片要寄給班上的好朋友。", "普通信件記得投進綠色的郵筒。",
          "限時信件要投進紅色的郵筒裡。", "信封左下角要寫寄件人姓名地址。", "寫上郵遞區號能讓分類變更快喔。", "寄包裹以前一定要把箱子黏牢固。",
          "易碎的禮物要先包好幾層泡泡紙。", "寄完信回家記得看看有沒有回信。", "寫完地址要再仔細檢查一遍才對。", "收到同學的鼓勵信件心情特別好。",
        ],
        3: [
          "我把寫滿祝福的明信片投進郵筒裡，希望收到信的朋友也能笑得非常開心！", "在信封左下角寫上寄件人地址，萬一寄不到的時候才能順利退回來喔！",
          "郵遞區號就像是信件的小地圖，寫清楚就能幫郵差和機器快速分類信件。", "普通信件投進綠色郵筒、限時信件投進紅色郵筒，下次寄信可別投錯囉！",
          "寫一封溫柔的信寄給班上同學，記得要說好聽又有禮貌的鼓勵話語才貼心。", "如果要寄會摔破的小東西，記得先用泡泡紙包緊緊並把紙箱貼上膠帶。",
          "郵局可以寄出明信片和祝福卡片，讓遠方的好朋友也能感受到小鎮的溫暖。", "寫信時把每個國字都寫得端正又清楚，收信的人一眼就能看懂你的心意！",
        ],
      },
      en: {
        1: [
          { en: "Stick a stamp.", zh: "貼上一張郵票。" }, { en: "Write the address.", zh: "寫清楚地址。" }, { en: "Send a postcard.", zh: "寄一張明信片。" },
          { en: "Add the zip code.", zh: "寫上郵遞區號。" }, { en: "Seal the box.", zh: "把紙箱黏好。" }, { en: "Check my inbox.", zh: "看看收件匣。" },
        ],
        2: [
          { en: "Please deliver this letter to my friend.", zh: "請把這封信送到我朋友那裡。" }, { en: "Do not forget the zip code.", zh: "別忘了寫上郵遞區號。" },
          { en: "Check the address before mailing it.", zh: "寄出以前先檢查一次地址。" }, { en: "The green box is for regular mail.", zh: "綠色郵筒用來寄普通信件。" },
          { en: "Wrap fragile gifts with bubble wrap.", zh: "易碎的禮物要用泡泡紙包好。" },
        ],
        3: [
          { en: "My postcard carries a warm smile across the whole town!", zh: "我的明信片把溫暖的笑容送到整個小鎮！" },
          { en: "Writing a clear address helps the fox deliver mail fast!", zh: "把地址寫清楚能幫狐狸郵差更快送信喔！" },
          { en: "Do not forget to put your own address in the corner!", zh: "別忘了在左下角寫上自己的寄件人地址！" },
          { en: "Kind words in a letter can brighten a friend's whole day!", zh: "信裡溫暖的話語能點亮好朋友一整天的心情！" },
        ],
      },
    },
  },
  {
    key: "gazebo",
    icon: "🌸",
    nameZh: "櫻花涼亭",
    nameEn: "Sakura Gazebo",
    npcNameZh: "花茶團子",
    npcNameEn: "Sakura Panda",
    portrait: { type: "grid2x2", sheet: "assets/pets/npc_gazebo_panda.webp?v=388" },
    coords: { x: 25.53, z: 25.62, r: 9.2, roofY: 6.4, dx: -0.2, dy: 0.9 },
    roleDescZh: "健康護眼・茶屋",
    lessonTheme: "健康生活與情緒調節（深呼吸放鬆、用眼30分鐘休息10分鐘、多喝開水）",
    persona: "花茶團子，溫柔簡短、會提醒三年級學生護眼與多喝水的櫻花小熊貓。",
    bonusType: "calm",
    shopItems: [
      { id: "sakura_tea", nameZh: "櫻花溫茶", nameEn: "Sakura Tea", price: 20, emoji: "🍵", descZh: "4 次對話 · 耗能減半", effect: { energySaveRounds: 4 } },
      { id: "eye_mask", nameZh: "放鬆眼罩", nameEn: "Eye Mask", price: 30, emoji: "😌", descZh: "8 次對話 · 耗能減半", effect: { energySaveRounds: 8 } },
    ],
    greetings: {
      zh: {
        1: "花瓣飄下來了好美呀～",
        2: "累了嗎？來涼亭坐下來喝杯熱茶，順便跟我聊聊天吧。",
        3: "微風吹過櫻花樹真是太舒服了！你今天已經很努力囉，在這裡喝杯茶休息一下再出發吧。",
      },
      en: {
        1: { en: "Pretty pink petals!", zh: "漂亮的粉紅花瓣！" },
        2: { en: "Sit down and relax with a warm cup of tea.", zh: "坐下來喝杯熱茶放鬆一下吧。" },
        3: { en: "Taking a calm break makes typing feel much easier and happier.", zh: "平靜地休息一下會讓打字更輕鬆快樂。" },
      },
    },
    typingGoals: {
      zh: {
        1: [
          "看看遠方綠樹", "深呼吸放輕鬆", "打字坐姿挺直", "櫻花輕輕飄落", "喝杯櫻花溫茶", "閉眼歇十分",
          "早睡早起最棒", "肩膀放輕鬆點", "微笑心情更好", "多喝點白開水", "天冷要加外套", "睡前不滑平板",
          "流汗運動真好", "說出心中感受", "閉眼放輕鬆", "泡杯溫熱茶", "我們坐一坐",
        ],
        2: [
          "粉紅色的花瓣在微風中輕輕飛舞。", "看螢幕半小時要起來看看遠方。", "緊張的時候慢慢深呼吸會舒服點。", "挺直腰桿打字肩膀才不會痠痛。",
          "早睡早起隔天上學精神會特別好。", "心情不好可以找老師或家人聊聊。", "每天運動流一點汗身體會更強壯。", "天氣變冷記得多穿一件保暖外套。",
          "睡前把平板放下大腦才會睡得香。", "坐下來喝杯熱茶感覺全身都暖和。", "笑一笑不但能放鬆還容易交朋友。", "多吃蔬果多喝水每天都充滿活力。",
        ],
        3: [
          "春天的微風輕輕吹過涼亭，我和好朋友一起賞櫻花、喝熱茶，真幸福！", "每天早睡早起不熬夜，隔天上學才會精神飽滿、眼睛也更明亮喔！",
          "使用電腦或平板每三十分鐘，記得站起來伸伸懶腰、看看遠方綠樹十分鐘。", "覺得生氣或緊張的時候先停下來，閉上眼睛慢慢深呼吸三次就會好很多！",
          "練習打字時記得肩膀放鬆、雙腳平放地面，維持正確坐姿就不容易痠痛。", "心裡有煩惱或開心的事情，都可以勇敢跟父母、老師或好朋友說一說喔。",
          "每天下午到公園跑一跑流點汗，不但能讓身體更強壯，晚上也會睡得更好。", "微風吹動粉紅色的櫻花花瓣，坐在涼亭裡面休息一下真是太舒服了！",
        ],
      },
      en: {
        1: [
          { en: "Take a deep breath.", zh: "深呼吸一下。" }, { en: "Look far away.", zh: "看看遠方。" }, { en: "Sit up straight.", zh: "坐姿挺直。" },
          { en: "Go to bed early tonight.", zh: "今晚早點睡。" }, { en: "Drink warm tea.", zh: "喝杯溫熱茶。" }, { en: "Wear a jacket.", zh: "天冷加外套。" },
        ],
        2: [
          { en: "Pink petals dance in the soft wind.", zh: "粉紅花瓣在微風中飛舞。" }, { en: "Rest your eyes after thirty minutes.", zh: "看螢幕三十分鐘要休息一下。" },
          { en: "A warm smile helps me feel calm.", zh: "溫暖的微笑讓我覺得平靜。" }, { en: "Playing outside keeps my body strong.", zh: "到戶外運動讓身體保持強壯。" },
          { en: "Share your feelings with people you trust.", zh: "和信任的人分享你的心情。" },
        ],
        3: [
          { en: "Enjoying sweet tea under the cherry blossoms feels wonderful!", zh: "在櫻花樹下喝著甜茶感覺真是太棒了！" },
          { en: "A short break and warm tea help me stay calm and happy!", zh: "短暫休息加上溫熱的茶能讓我保持平靜快樂！" },
          { en: "Looking at green trees far away helps tired eyes feel fresh!", zh: "看看遠方的綠樹能讓疲憊的眼睛重新舒服起來！" },
          { en: "Going to bed early gives me bright energy for the next day!", zh: "早點睡覺能讓我隔天早上充滿明亮的活力！" },
        ],
      },
    },
  },
  {
    key: "fountain",
    icon: "⛲",
    nameZh: "噴水池廣場",
    nameEn: "Fountain Plaza",
    npcNameZh: "墨寶狸",
    npcNameEn: "Mobao",
    portrait: { type: "grid2x2", sheet: "assets/pets/pet_chinese_1.webp?v=388" },
    coords: { x: -8.8, z: 11.94, r: 8.4, roofY: 4.6, dx: -3.2, dy: 0.2 },
    roleDescZh: "環保愛水・廣場",
    lessonTheme: "愛護環境與珍惜水資源（不亂丟垃圾進噴水池、喝水補充活力、愛護魚兒與大自然）",
    persona: "墨寶狸，可愛簡短、站在戶外噴水池旁陪三年級學生學愛護環境與生態的小狸貓。",
    bonusType: "xp",
    shopItems: [],
    greetings: {
      zh: {
        1: "噴水池的水花好漂亮喔！",
        2: "嗨！站在水池邊吹風超舒服，順便一起聊聊環保吧！",
        3: "水花在陽光底下閃閃發亮呢！不要把垃圾丟進池子，小魚才會快樂喔！",
      },
      en: {
        1: { en: "Sparkling water!", zh: "閃閃發光的水花！" },
        2: { en: "Keep the pond clean for the little fish!", zh: "保持水池乾淨，讓小魚住得舒服喔！" },
        3: { en: "The fountain sings a happy song under the sunny sky.", zh: "噴水池在晴朗天空下唱著快樂的歌。" },
      },
    },
    typingGoals: {
      zh: {
        1: [
          "水花閃亮亮", "不亂丟垃圾", "保護小池魚", "愛護大樹木", "雨水來澆花", "自備環保壺",
          "用眼睛賞花", "寶特瓶回收", "紙屑丟進桶", "隨手關電燈", "不吵小動物", "地球真美麗",
          "喝水慢慢喝", "用漱口杯裝", "小魚在游水", "不踩路邊花", "帶了環保壺",
        ],
        2: [
          "噴水池的水珠在陽光下閃閃發亮。", "把垃圾撿起來丟進分類垃圾桶。", "不摘路邊小花，用眼睛欣賞最美。", "帶自己的水壺出門少喝瓶裝水。",
          "離開房間時記得隨手把燈關掉。", "刷牙用漱口杯裝水可以省好多水。", "寶特瓶和舊紙張都要做好回收。", "大樹能遮太陽還會製造新鮮空氣。",
          "慢慢喝水才不會嗆到，健康又安全。", "看到地上有紙屑順手撿起來丟掉。", "把廣場保持乾淨小魚才會很開心。", "少用免洗餐具改用環保筷最愛地球。",
          "小魚在乾淨的水池裡面快樂游泳。",
        ],
        3: [
          "清涼的微風帶著水花吹過來，我們要把廣場保持乾淨，小魚才會開心！", "如果把寶特瓶和紙類做好資源回收，就能讓地球一直像小鎮一樣漂亮！",
          "下完雨把乾淨的雨水收集起來澆花，既能讓花朵長高又可以節約用水喔！", "出門探險記得背著自己的水壺，口渴了慢慢喝水補充活力又減少垃圾。",
          "看到路邊開得漂亮的小花小草，用眼睛欣賞拍照就好，不要隨便摘下來。", "離開教室或房間以前看一眼電燈有沒有關，每個人都做到就能省好多電！",
          "噴水池旁邊是大家乘涼聊天的廣場，不亂丟果皮紙屑才能維持好環境。", "大樹不但能幫我們擋住炎熱陽光，還是許多小鳥和松鼠溫暖的家園喔！",
        ],
      },
      en: {
        1: [
          { en: "Clean blue water.", zh: "乾淨清澈的水。" }, { en: "Save the trees.", zh: "愛護大樹。" }, { en: "Bring my bottle.", zh: "自備水壺。" },
          { en: "Pick up trash.", zh: "撿起地上垃圾。" }, { en: "Turn off lights.", zh: "隨手關電燈。" }, { en: "Help the little fish.", zh: "保護小池魚。" },
        ],
        2: [
          { en: "I like chatting by the fountain.", zh: "我喜歡在噴水池邊聊天。" }, { en: "Do not throw trash into the pond.", zh: "不要把垃圾丟進水池。" },
          { en: "Rainwater helps our garden flowers grow.", zh: "雨水能幫花園的花朵長大。" }, { en: "Turn off the lights when leaving.", zh: "離開房間時隨手關上電燈。" },
          { en: "Look at the wildflowers, do not pick them.", zh: "用眼睛欣賞路邊小花就好。" },
        ],
        3: [
          { en: "Bright water drops jump into the air and sparkle like gems!", zh: "明亮的水珠跳到空中像寶石一樣閃耀！" },
          { en: "Recycling paper and bottles keeps our whole planet healthy!", zh: "做好紙類和瓶子回收能讓地球保持健康！" },
          { en: "Carrying a reusable water bottle saves plastic every single day!", zh: "攜帶環保水壺每天都能減少塑膠垃圾！" },
          { en: "Big green trees give us cool shade and fresh clean air!", zh: "翠綠的大樹給我們涼爽的樹蔭和新鮮空氣！" },
        ],
      },
    },
  },
  {
    key: "farm",
    icon: "🌾",
    nameZh: "種子商店",
    nameEn: "Seed Shop",
    npcNameZh: "柴柴農夫",
    npcNameEn: "Shiba Farmer",
    portrait: { type: "grid2x2", sheet: "assets/pets/pet_math_1.webp?v=388" },
    coords: { x: 28.14, z: -12.22, r: 9.2, roofY: 7.6, dx: 0.0, dy: 0.8 },
    roleDescZh: "食農教育・農田",
    lessonTheme: "食農與節約教育（愛惜食物不浪費、認識稻米怎麼長大、四季變化）",
    persona: "柴柴農夫，活潑簡短、會教三年級學生愛惜食物的柴犬農夫。",
    bonusType: "combo",
    isFarm: true,
    shopItems: [
      { id: "wheat_seed", nameZh: "小麥種子", nameEn: "Wheat Seed", price: 20, emoji: "🌾", descZh: "打字照顧每詞 +35%｜3次收成", isSeed: true, cropId: "wheat_crop", growSec: 60, typingBoostPct: 35 },
      { id: "corn_seed", nameZh: "玉米種子", nameEn: "Corn Seed", price: 32, emoji: "🌽", descZh: "打字照顧每詞 +25%｜4次收成", isSeed: true, cropId: "corn_crop", growSec: 90, typingBoostPct: 25 },
      { id: "berry_seed", nameZh: "草莓種子", nameEn: "Berry Seed", price: 45, emoji: "🍓", descZh: "打字照顧每詞 +20%｜5次收成", isSeed: true, cropId: "berry_crop", growSec: 120, typingBoostPct: 20 },
    ],
    greetings: {
      zh: {
        1: "汪汪！風車轉得真快！",
        2: "汪！跟我連續答對句子，連擊獎勵會加倍喔！",
        3: "汪汪～你今天來的正是時候！用穩定的速度完成打字，金黃色的稻田就會大豐收喔！",
      },
      en: {
        1: { en: "Woof! Hello!", zh: "汪！你好！" },
        2: { en: "Keep your combo up to gather bonus materials with the Blacksmith!", zh: "保持連擊搭配鐵匠工坊可多採集原料喔！" },
        3: { en: "Every careful word helps our golden farm grow tall and strong!", zh: "每個仔細打的字都能讓金黃農田長得又高又壯！" },
      },
    },
    typingGoals: {
      zh: {
        1: [
          "大風車轉轉", "金色稻穗晃", "小麥快長大", "把飯吃光光", "蔬菜先洗淨", "蚯蚓鬆泥土",
          "蜜蜂採花蜜", "春天來播種", "秋天大豐收", "需要好陽光", "細心來澆水", "當季水果甜",
          "紅紅小草莓", "甜玉米熟了", "小鳥飛過來", "種了兩排麥", "長出嫩芽了",
        ],
        2: [
          "風車轉啊轉，金色的稻穗好漂亮。", "農夫辛苦種的米飯要全部吃光光。", "蜜蜂會幫花朵傳粉結出香甜果子。", "自己種的草莓成熟後一定很甜美。",
          "稻子需要陽光空氣和水才會長大。", "蔬菜煮以前要先用清水洗乾淨喔。", "蚯蚓鑽進土裡能幫農夫把泥土翻鬆。", "不同季節會結出不同味道的水果。",
          "吃飯裝剛好的份量就不會浪費食物。", "風力發電是非常環保的綠色能源。", "記得常來農田看看作物有沒有熟。", "收成的作物可以吃掉也可以拿去賣。",
          "小鳥在稻田上空飛來飛去真熱鬧。",
        ],
        3: [
          "我幫柴柴農夫一起照顧小鎮農田，辛勤努力的結果一定會讓大家都笑開懷！", "春天播下種子、細心澆水等待陽光，到了收成的時候就能看到滿滿成果！",
          "碗裡的每一粒米飯都是農夫頂著太陽辛苦種出來的，要珍惜全部吃光光。", "蜜蜂在花朵之間飛來飛去採花蜜，也順便幫植物傳粉才能結出香甜果實。",
          "土裡小小的蚯蚓其實是大功臣，牠會幫泥土鬆土透氣讓作物長得更健康。", "吃當季在地種出來的水果不但便宜又新鮮，還特別香甜多汁營養豐富喔！",
          "大風車靠著吹過山谷的微風慢慢轉動，是既乾淨又愛護地球的自然能源。", "在五塊農田裡輪流種下小麥、玉米和草莓，看著它們發芽長大真有成就感！",
        ],
      },
      en: {
        1: [
          { en: "Big windmill.", zh: "大風車。" }, { en: "Plant a seed.", zh: "種下一顆種子。" }, { en: "Eat every bite.", zh: "把飯菜吃光。" },
          { en: "Water the plants.", zh: "幫植物澆水。" }, { en: "Sweet red berry.", zh: "甜甜紅草莓。" }, { en: "Golden wheat.", zh: "金黃色小麥。" },
        ],
        2: [
          { en: "The golden farm looks very bright.", zh: "金色農田看起來好明亮。" }, { en: "Bees help flowers grow sweet fruit.", zh: "蜜蜂能幫花朵長出甜果實。" },
          { en: "Wash vegetables well before cooking them.", zh: "煮菜以前要把蔬菜洗乾淨。" }, { en: "Earthworms keep farm soil soft.", zh: "蚯蚓能讓農田泥土保持鬆軟。" },
          { en: "Harvest crops when they turn ripe.", zh: "作物成熟了就趕快去收成吧。" },
        ],
        3: [
          { en: "Steady practice grows the happiest harvest in the whole valley!", zh: "穩定練習能種出山谷裡最快樂的豐收！" },
          { en: "Sunlight, water, and care turn tiny seeds into golden crops!", zh: "陽光、水和細心照顧能把小種子變成金黃作物！" },
          { en: "Every bowl of warm rice comes from a hardworking farmer!", zh: "每一碗熱騰騰的米飯都來自辛苦工作的農夫！" },
          { en: "Fresh fruit picked in its best season always tastes the sweetest!", zh: "在最對的季節採收的新鮮水果總是最好吃！" },
        ],
      },
    },
  },
  {
    key: "station",
    icon: "🚉",
    nameZh: "小鎮車站",
    nameEn: "Train Station",
    npcNameZh: "喵喵站長",
    npcNameEn: "Station Meow",
    portrait: { type: "grid2x2", sheet: "assets/pets/pet_science_1.webp?v=388" },
    coords: { x: 10.0, z: -31.0, r: 10.8, roofY: 8.8, dx: 3.8, dy: -0.2 },
    roleDescZh: "買票搭車・參訪",
    lessonTheme: "交通與搭車禮儀（排隊上車、禮讓座位、不跨越月台黃線、買票乘車）",
    persona: "喵站長，元氣滿滿又簡短、喜歡教三年級學生搭車安全與禮儀的橘貓站長。",
    bonusType: "travel",
    isStation: true,
    shopItems: [
      { id: "local_ticket", nameZh: "區間車票", nameEn: "Local Ticket", price: 30, emoji: "🚃", descZh: "可參訪 1 位同學", visits: 1 },
      { id: "express_ticket", nameZh: "自強號車票", nameEn: "Express Ticket", price: 55, emoji: "🚄", descZh: "可參訪 2 位同學", visits: 2 },
      { id: "tour_ticket", nameZh: "觀光列車票", nameEn: "Tour Ticket", price: 75, emoji: "🚂", descZh: "可參訪 3 位同學", visits: 3 },
      { id: "hsr_ticket", nameZh: "高鐵車票", nameEn: "HSR Ticket", price: 95, emoji: "🚅", descZh: "可參訪 4 位同學", visits: 4 },
    ],
    greetings: {
      zh: {
        1: "喵！歡迎來到小鎮車站！買車票就能去同學家玩囉！",
        2: "喵～想去看同學的小鎮嗎？去商店買車票，再到搭車分頁輸入姓名吧！",
        3: "歡迎來到小鎮車站！不同列車可以參訪的次數不同，高鐵一次可以去四個同學家喔！",
      },
      en: {
        1: { en: "Meow! Buy a ticket to visit friends!", zh: "喵！買車票去拜訪同學吧！" },
        2: { en: "Wait behind the yellow line while boarding!", zh: "上車時請站在黃線後面排隊喔！" },
        3: { en: "The bullet train ticket lets you visit four towns in one trip!", zh: "高鐵車票一次可以參訪四個小鎮喔！" },
      },
    },
    typingGoals: {
      zh: {
        1: [
          "站黃線後面", "先下再上車", "出發去旅行", "禮讓老奶奶", "車廂輕聲講", "檢查小水壺",
          "買票再乘車", "平交道停下", "準備好出發", "去同學家玩", "搭車真環保", "把包背前面",
          "小心月台縫", "坐好不奔跑", "往第二月台", "上車了坐好", "小貓咪站長",
        ],
        2: [
          "搭火車要站在月台黃線後面等待。", "高鐵跑得最快，一次能去很多站。", "離開座位時要記得帶走隨身包包。", "過平交道聽到噹噹聲要馬上停下。",
          "上下車時小心腳步注意月台空隙。", "看到老爺爺老奶奶可以主動讓座。", "在火車車廂裡不要大聲跑跳喧嘩。", "先買好車票就不會錯過發車時間。",
          "多搭火車少開車對地球非常環保。", "到同學小鎮參觀可以欣賞別人家。", "區間車雖然慢慢開可是風景很美。", "記得先讓車上乘客下來再排隊上。",
          "這班火車停靠在第二月台請去排隊。",
        ],
        3: [
          "我買了一張閃亮亮的高鐵車票，今天要去四位好朋友的小鎮走走參觀！", "上車前先讓下車的人走出來再排隊上車，大家搭火車就會既安全又順暢！",
          "在月台等火車一定要乖乖站在黃色安全線後面，絕對不可以跑到線外喔。", "經過鐵路平交道聽到噹噹響並看見柵欄放下時，必須安靜停在線外等待。",
          "搭火車旅行可以減少好多汽車排放的廢氣，又舒服又環保真是一舉兩得！", "列車快到站準備下車時，先低頭檢查隨身的水壺、外套和背包有沒有拿齊。",
          "區間車、自強號、觀光列車和高鐵速度都不同，挑張喜歡的車票出發吧！", "看到需要座位的小寶寶、孕婦或長輩時，主動讓座是很棒的小鎮公民表現！",
        ],
      },
      en: {
        1: [
          { en: "Buy a ticket.", zh: "買一張車票。" }, { en: "Wait in line.", zh: "排隊等候。" }, { en: "Check my bag.", zh: "檢查隨身包包。" },
          { en: "Stop at the gate.", zh: "在柵欄外停下。" }, { en: "Speak softly.", zh: "車廂輕聲說話。" }, { en: "Mind the gap.", zh: "注意月台空隙。" },
        ],
        2: [
          { en: "Please wait behind the yellow line.", zh: "請在黃線後面等待。" }, { en: "The fast train stops at four towns.", zh: "這班快車會停靠四個小鎮。" },
          { en: "Kindly offer your seat to elders.", zh: "親切地把座位讓給長輩。" }, { en: "Do not run inside the train car.", zh: "不要在火車車廂裡奔跑。" },
          { en: "Take your water bottle before leaving.", zh: "下車前記得帶走你的水壺。" },
        ],
        3: [
          { en: "I am ready to ride the train and visit my friends!", zh: "我準備好搭火車去拜訪朋友了！" },
          { en: "Riding the train together saves energy and protects nature!", zh: "一起搭火車能省下能源又能愛護大自然！" },
          { en: "Let people step off the train before you line up to board!", zh: "先讓車上的乘客下車，再整齊排隊上車喔！" },
          { en: "Always stop behind the crossing gate when the bells start ringing!", zh: "平交道響起鈴聲時一定要停在柵欄外面等待！" },
        ],
      },
    },
  },
  {
    key: "theater",
    icon: "🎭",
    nameZh: "紙雕大劇場",
    nameEn: "Paper Theater",
    npcNameZh: "波波館長",
    npcNameEn: "Director Bobo",
    portrait: { type: "grid2x2", sheet: "assets/pets/npc_theater_penguin.webp?v=388" },
    coords: { x: -20.0, z: -10.5, r: 8.6, roofY: 7.4, dx: 0.0, dy: 0.4 },
    roleDescZh: "寫劇本・紙偶演出",
    lessonTheme: "寫作創作、運鏡走位、句型與修辭運用（譬喻、擬人、排比、因果、轉折、五感摹寫）",
    persona: "戴著紅貝雷帽、手拿場記板的小企鵝劇場館長「波波」，擅長用運鏡、紙偶走位與五感摹寫引導學生編導超好笑又生動的短劇！",
    bonusType: "theater",
    isTheater: true,
    shopItems: [],
    greetings: { zh: { 1: "咔擦！歡迎來到紙雕大劇場，今天想拍什麼好戲呢？" }, en: { 1: { en: "Action! Welcome to the Paper Theater! What shall we direct today?", zh: "開麥拉！歡迎來到紙雕大劇場，今天想拍什麼好戲呢？" } } },
    typingGoals: { zh: { 1: [] }, en: { 1: [] } },
  },
];

export const CROP_ITEMS = [
  { id: "wheat_crop", nameZh: "金黃小麥", nameEn: "Golden Wheat", price: 0, sellPrice: 35, emoji: "🌾", descZh: "+30 ⚡ · 可賣 35🪙", effect: { energy: 30 } },
  { id: "corn_crop", nameZh: "甜玉米", nameEn: "Sweet Corn", price: 0, sellPrice: 65, emoji: "🌽", descZh: "+55 ⚡ · 可賣 65🪙", effect: { energy: 55 } },
  { id: "berry_crop", nameZh: "紅草莓", nameEn: "Sweet Berry", price: 0, sellPrice: 95, emoji: "🍓", descZh: "+85 ⚡ · 可賣 95🪙", effect: { energy: 85 } },
];

// 以下題庫與互動詞庫已分離至 /questions/town_prompts.json（啟動時由 initQuestionBanks() 載入）
export const GODZILLA_CHANTS = [];
export const GODZILLA_CHANTS_EN = [];
export const WATER_SAFETY_CHANTS = [];
export const WATER_SAFETY_CHANTS_EN = [];

export const HIDDEN_ITEMS = [
  {
    id: "adblock_shield",
    nameZh: "AdBlock",
    nameEn: "AdBlock",
    price: 35,
    emoji: "🛡️",
    isHidden: true,
    isAdBlock: true,
    descZh: "永久封鎖夜間外星廣告",
  },
];

export const ALL_SHOP_ITEMS = [
  ...TOWN_LANDMARKS.flatMap((l) => l.shopItems || []),
  ...CROP_ITEMS,
  ...HIDDEN_ITEMS,
];

// 自己蓋的建築採「打字推進營業進度＋每日每棟遞減收益」（比照種田模式，避免躺賺與狂刷金幣）
export const RENT_COOLDOWN_SEC = 300; // 相容保留
export const RENT_MAX_PER_TYPE = 1;
export const RENT_DIMINISH_TIERS = [
  { tier: "full", rentMult: 1.0, xpMult: 1.0, minCoins: 0, minXp: 0, label: "滿額 100%" },
  { tier: "half", rentMult: 0.5, xpMult: 1.0, minCoins: 0, minXp: 0, label: "半額 50%" },
  { tier: "low", rentMult: 0.25, xpMult: 0.75, minCoins: 6, minXp: 8, label: "鼓勵獎" },
];
export const BUILDING_RENT_MAP = {
  cart: { nameZh: "花車", emoji: "🛒", rent: 16, xp: 6, steps: 2 },
  house: { nameZh: "木屋", emoji: "🪵", rent: 28, xp: 8, steps: 3 },
  teahouse: { nameZh: "茶屋", emoji: "🍵", rent: 32, xp: 9, steps: 3 },
  cafe: { nameZh: "咖啡館", emoji: "☕", rent: 36, xp: 10, steps: 3 },
  observatory: { nameZh: "觀星塔", emoji: "🔭", rent: 44, xp: 11, steps: 4 },
  church: { nameZh: "教堂", emoji: "⛪", rent: 48, xp: 12, steps: 4 },
};
export const RENT_TASK_TERMS = {};
export const RENT_TASK_TERMS_EN = {};
export const RENT_TYPING_SENTENCES = [];
export const RENT_TYPING_SENTENCES_EN = [];

// 小鎮場景佈置商店（用打字購買，直接擺進 3D 紙雕小鎮！）
export const DECOR_SHOP_ITEMS = [
  // 非 NPC 裝飾建築（可收租！）
  { type: "house", nameZh: "木屋", emoji: "🪵", price: 280 },
  { type: "cafe", nameZh: "咖啡館", emoji: "☕", price: 320 },
  { type: "teahouse", nameZh: "茶屋", emoji: "🍵", price: 300 },
  { type: "church", nameZh: "教堂", emoji: "⛪", price: 420 },
  { type: "observatory", nameZh: "觀星塔", emoji: "🔭", price: 380 },
  { type: "cart", nameZh: "花車", emoji: "🛒", price: 150 },
  // 植栽
  { type: "sunflower", nameZh: "向日葵", emoji: "🌻", price: 35 },
  { type: "mushroom", nameZh: "蘑菇", emoji: "🍄", price: 30 },
  { type: "flowerA", nameZh: "野花叢", emoji: "🌼", price: 40 },
  { type: "flowerB", nameZh: "粉花叢", emoji: "🌺", price: 45 },
  { type: "bushA", nameZh: "花叢", emoji: "🌿", price: 40 },
  { type: "berry", nameZh: "漿果叢", emoji: "🍓", price: 50 },
  { type: "sakura", nameZh: "櫻花樹", emoji: "🌸", price: 95 },
  { type: "pine", nameZh: "松樹", emoji: "🌲", price: 85 },
  // 道具
  { type: "bench", nameZh: "長凳", emoji: "🪵", price: 65 },
  { type: "table", nameZh: "咖啡桌", emoji: "☕", price: 90 },
  { type: "crate", nameZh: "木箱", emoji: "📦", price: 45 },
  { type: "planter", nameZh: "花槽", emoji: "🪴", price: 55 },
  { type: "rock", nameZh: "青苔石", emoji: "🪨", price: 30 },
  { type: "signpost", nameZh: "路標", emoji: "🪧", price: 60 },
  { type: "fence", nameZh: "木柵欄", emoji: "🚧", price: 35 },
  { type: "hangLantern", nameZh: "吊燈架", emoji: "🏮", price: 75, lightDesc: "夜間中範圍照明" },
  { type: "lamp", nameZh: "街燈", emoji: "💡", price: 110, lightDesc: "夜間大範圍照明" },
  { type: "beehive", nameZh: "蜂窩", emoji: "🍯", price: 90 },
  // 動物
  { type: "rabbit", nameZh: "小兔子", emoji: "🐰", price: 110 },
  { type: "cat", nameZh: "三花貓", emoji: "🐱", price: 120 },
  { type: "dog", nameZh: "小花狗", emoji: "🐶", price: 120 },
  { type: "fox", nameZh: "小紅狐", emoji: "🦊", price: 140 },
  { type: "sheep", nameZh: "綿羊", emoji: "🐑", price: 130 },
  { type: "deer", nameZh: "小鹿", emoji: "🦌", price: 150 },
];

// 農田照顧詞彙庫（分離至 /questions/town_prompts.json）
export const FARM_CARE_TERMS = [];
export const STUDY_ZH_BY_GRADE = {};
export const STUDY_EN_BY_GRADE = {};

export const TOWN_QUESTS = [
  { id: "q_talk_3", titleZh: "和 3 位店長聊聊天", titleEn: "Chat 3 times with shopkeepers", target: 3, rewardCoins: 3, rewardMat: 2, rewardXp: 18, metric: "rounds" },
  { id: "q_en_3", titleZh: "用英文完成 3 句對話", titleEn: "Complete 3 English chats", target: 3, rewardCoins: 4, rewardMat: 3, rewardXp: 32, metric: "en_rounds" },
  { id: "q_chars_40", titleZh: "累積打出 40 個字", titleEn: "Type 40 characters", target: 40, rewardCoins: 3, rewardMat: 3, rewardXp: 28, metric: "chars" },
  { id: "q_combo_3", titleZh: "達成 3 次連擊", titleEn: "Reach a 3x combo", target: 3, rewardCoins: 3, rewardMat: 2, rewardXp: 22, metric: "combo" },
  { id: "q_plaza_placed", titleZh: "在主小鎮自建 1 件建築或擺設", titleEn: "Place 1 build or decor in Main Town", target: 1, rewardCoins: 3, rewardMat: 3, rewardXp: 24, metric: "plaza_placed", absolute: true },
  { id: "q_player_level", titleZh: "主鎮等級達 Lv.2（解鎖開拓新鎮）", titleEn: "Reach Lv.2 to unlock new towns", target: 2, rewardCoins: 4, rewardMat: 4, rewardXp: 30, metric: "player_level", absolute: true },
];

// Progressive dual-track daily quests:
// - Onboarding (!hasDistrict): guide players to level up & build in Main Town to unlock their first Knowledge Town.
// - District (hasDistrict): tie daily typing loops directly to building, relocating, upgrading, fog clearing, and bag bartering.
// Reward guardrail: primarily Tier-1 raw materials + XP + tiny symbolic coins (never bypassing town tax economy!).
export function buildDailyQuests(tier = 1, opts = {}) {
  const { hasDistrict = false } = opts || {};
  const t = Math.max(1, Math.floor(Number(tier) || 1));
  const xpMult = Math.min(2.2, 1 + (t - 1) * 0.25);
  const matBonus = Math.min(3, Math.floor((t - 1) / 2));
  const talkT = 3 + (t - 1) * 2;
  const enT = 3 + (t - 1) * 2;
  const charsT = 40 + (t - 1) * 35;
  const comboT = Math.min(15, 3 + (t - 1) * 2);

  const core = [
    { id: `q_t${t}_talk`,  titleZh: `和 ${talkT} 位店長聊聊天`, titleEn: `Chat ${talkT} times with shopkeepers`, target: talkT,  rewardCoins: 3, rewardMat: 2 + matBonus, rewardXp: Math.round(18 * xpMult), metric: "rounds" },
    { id: `q_t${t}_en`,    titleZh: `用英文完成 ${enT} 句對話`, titleEn: `Complete ${enT} English chats`,        target: enT,    rewardCoins: 4, rewardMat: 3 + matBonus, rewardXp: Math.round(32 * xpMult), metric: "en_rounds" },
    { id: `q_t${t}_chars`, titleZh: `累積打出 ${charsT} 個字`,  titleEn: `Type ${charsT} characters`,            target: charsT, rewardCoins: 3, rewardMat: 3 + matBonus, rewardXp: Math.round(28 * xpMult), metric: "chars" },
    { id: `q_t${t}_combo`, titleZh: `達成 ${comboT} 次連擊`,    titleEn: `Reach a ${comboT}x combo`,             target: comboT, rewardCoins: 3, rewardMat: 2 + matBonus, rewardXp: Math.round(22 * xpMult), metric: "combo" },
  ];

  if (!hasDistrict) {
    const plazaT = Math.min(3, t);
    const lvT = Math.min(5, t + 1);
    const lvTitle = lvT === 2 ? "主鎮等級達 Lv.2（解鎖開拓新鎮）" : `主鎮等級達 Lv.${lvT}`;
    return [
      ...core,
      { id: `q_t${t}_plaza_placed`, titleZh: `在主小鎮自建 ${plazaT} 件建築或擺設`, titleEn: `Place ${plazaT} builds in Main Town`, target: plazaT, rewardCoins: 3, rewardMat: 3 + matBonus, rewardXp: Math.round(24 * xpMult), metric: "plaza_placed", absolute: true },
      { id: `q_t${t}_player_level`, titleZh: lvTitle, titleEn: `Reach Lv.${lvT}`, target: lvT, rewardCoins: 4, rewardMat: 4 + matBonus, rewardXp: Math.round(30 * xpMult), metric: "player_level", absolute: true },
    ];
  }

  const bldT = Math.min(4, 1 + Math.floor((t - 1) / 2));
  const barterT = Math.min(3, 1 + Math.floor((t - 1) / 3));
  const expT = Math.min(3, 1 + Math.floor((t - 1) / 2));
  const rotatingQuest = t % 2 === 1
    ? { id: `q_t${t}_district_expand`, titleZh: `升星建築或開墾迷霧地塊 ${expT} 次`, titleEn: `Upgrade or clear fog ${expT} times`, target: expT, rewardCoins: 3, rewardMat: 3 + matBonus, rewardXp: Math.round(26 * xpMult), metric: "district_expand" }
    : { id: `q_t${t}_bag_barter`, titleZh: `在背包打字換料或補料 ${barterT} 次`, titleEn: `Barter or restock ${barterT} times in Bag`, target: barterT, rewardCoins: 2, rewardMat: 2 + matBonus, rewardXp: Math.round(18 * xpMult), metric: "bag_barter" };
  return [
    ...core,
    { id: `q_t${t}_district_build`, titleZh: `在知識城鎮建設或搬遷 ${bldT} 棟建築`, titleEn: `Build or move ${bldT} district buildings`, target: bldT, rewardCoins: 3, rewardMat: 2 + matBonus, rewardXp: Math.round(22 * xpMult), metric: "district_builds" },
    rotatingQuest,
  ];
}

export function resolveLandmarkByPos(px, pz, livePosFn = null) {
  let best = null;
  for (const lm of TOWN_LANDMARKS) {
    const live = typeof livePosFn === "function" ? livePosFn(lm.key) : null;
    const lx = live && Number.isFinite(live.x) ? live.x : lm.coords.x;
    const lz = live && Number.isFinite(live.z) ? live.z : lm.coords.z;
    const rad = live && Number.isFinite(live.scale) ? lm.coords.r * Math.max(0.75, Math.min(1.6, live.scale)) : lm.coords.r;
    const dist = Math.hypot(px - lx, pz - lz);
    if (dist <= rad && (!best || dist < best.dist)) {
      best = { landmark: lm, dist };
    }
  }
  return best ? best.landmark : null;
}

export function getLandmarkByKey(key) {
  return TOWN_LANDMARKS.find((l) => l.key === key) || TOWN_LANDMARKS[0];
}

// 中英文成對教學對話組：店主講生活知識／情境，練習句直接呼應重點（不重複洗牌袋抽取）
// 以下各店主題問答池已分離至 /questions/paired_edu.json（啟動時由 initQuestionBanks() 載入）
const PAIRED_EDU_ZH = {};
const PAIRED_EDU_EN = {};
const PRAISE_REPLY_POOL = { zh: [], en: [] };
const PAIRED_EDU_ZH_TIERS = {};
const PAIRED_EDU_EN_TIERS = {};
export const SOCIAL_QUIZ_BY_GRADE = {};
export const SCIENCE_QUIZ_BY_GRADE = {};
export const MATH_QUIZ_BY_GRADE = {};
export const PRINCIPAL_ZH_BY_GRADE = {};
export const PRINCIPAL_MATH_BY_GRADE = {};
export const PRINCIPAL_EN_BY_GRADE = {};
export const PRINCIPAL_IDIOM_PUNISHMENTS = [];
export const PRINCIPAL_IDIOM_PUNISHMENTS_BY_GRADE = {};
export const PRINCIPAL_MATH_FORMULAS = [];
export const PRINCIPAL_MATH_FORMULAS_BY_GRADE = {};
export const PRINCIPAL_EN_WORDS = [];
export const PRINCIPAL_EN_WORDS_BY_GRADE = {};
export const SAA_CONCEPT_BANKS = { zh: {}, math: {}, en: {}, science: {} };

function replaceObj(target, src) {
  for (const k of Object.keys(target)) delete target[k];
  if (src && typeof src === "object") Object.assign(target, src);
}

function replaceArr(target, src) {
  target.splice(0, target.length, ...(Array.isArray(src) ? src : []));
}

async function fetchQuestionJson(relPath) {
  const r = await fetch(relPath);
  if (!r.ok) throw new Error(`Failed to load ${relPath} (${r.status})`);
  return r.json();
}

let _sharedBanksPromise = null;
let _eduScenariosPromise = null;
const _gradeBanksPromises = new Map();

export function initQuestionBanks(initialGrade = null) {
  if (!_sharedBanksPromise) {
    _sharedBanksPromise = Promise.all([
      fetchQuestionJson("./questions/shared/paired_edu.json"),
      fetchQuestionJson("./questions/shared/town_prompts.json"),
      fetchQuestionJson("./questions/shared/zh_practice.json"),
      fetchQuestionJson("./questions/shared/principal_exam.json"),
      fetchQuestionJson("./questions/shared/study_vocab.json"),
    ])
      .then(([paired, prompts, zhPractice, principalExam, studyVocab]) => {
        hydrateZhPractice(zhPractice);
        replaceObj(STUDY_ZH_BY_GRADE, studyVocab?.zhByGrade);
        replaceObj(STUDY_EN_BY_GRADE, studyVocab?.enByGrade);
        replaceObj(PRINCIPAL_ZH_BY_GRADE, principalExam?.zhByGrade);
        replaceObj(PRINCIPAL_MATH_BY_GRADE, principalExam?.mathByGrade);
        replaceObj(PRINCIPAL_EN_BY_GRADE, principalExam?.enByGrade);
        replaceObj(PRINCIPAL_IDIOM_PUNISHMENTS_BY_GRADE, principalExam?.idiomPunishmentsByGrade);
        replaceObj(PRINCIPAL_MATH_FORMULAS_BY_GRADE, principalExam?.mathFormulaPunishmentsByGrade);
        replaceObj(PRINCIPAL_EN_WORDS_BY_GRADE, principalExam?.enWordPunishmentsByGrade);
        replaceArr(
          PRINCIPAL_IDIOM_PUNISHMENTS,
          Array.isArray(principalExam?.idiomPunishments) && principalExam.idiomPunishments.length
            ? principalExam.idiomPunishments
            : Object.values(principalExam?.idiomPunishmentsByGrade || {}).flat()
        );
        replaceArr(
          PRINCIPAL_MATH_FORMULAS,
          Array.isArray(principalExam?.mathFormulaPunishments) && principalExam.mathFormulaPunishments.length
            ? principalExam.mathFormulaPunishments
            : Object.values(principalExam?.mathFormulaPunishmentsByGrade || {}).flat()
        );
        replaceArr(
          PRINCIPAL_EN_WORDS,
          Array.isArray(principalExam?.enWordPunishments) && principalExam.enWordPunishments.length
            ? principalExam.enWordPunishments
            : Object.values(principalExam?.enWordPunishmentsByGrade || {}).flat()
        );
        replaceObj(PAIRED_EDU_ZH, paired?.zh);
        replaceObj(PAIRED_EDU_EN, paired?.en);
        replaceObj(PRAISE_REPLY_POOL, paired?.praise || { zh: [], en: [] });
        replaceObj(PAIRED_EDU_ZH_TIERS, paired?.zhTiers);
        replaceObj(PAIRED_EDU_EN_TIERS, paired?.enTiers);
        replaceArr(GODZILLA_CHANTS, prompts?.godzillaChantsZh);
        replaceArr(GODZILLA_CHANTS_EN, prompts?.godzillaChantsEn);
        replaceArr(WATER_SAFETY_CHANTS, prompts?.waterSafetyChantsZh);
        replaceArr(WATER_SAFETY_CHANTS_EN, prompts?.waterSafetyChantsEn);
        replaceArr(FARM_CARE_TERMS, prompts?.farmCareTerms);
        replaceObj(RENT_TASK_TERMS, prompts?.rentTaskTermsZh);
        replaceObj(RENT_TASK_TERMS_EN, prompts?.rentTaskTermsEn);
        replaceArr(RENT_TYPING_SENTENCES, prompts?.rentSentencesZh);
        replaceArr(RENT_TYPING_SENTENCES_EN, prompts?.rentSentencesEn);
        return true;
      })
      .catch((err) => {
        console.error("[questions] 載入共用題庫 JSON 失敗：", err);
        _sharedBanksPromise = null;
        return false;
      });
  }
  if ([3, 4, 5, 6].includes(Number(initialGrade))) {
    return ensureGradeQuestionBanks(Number(initialGrade));
  }
  return _sharedBanksPromise;
}

const _loadedGradeBanks = new Set();

export function isGradeQuestionBankLoaded(grade = 3) {
  const gKey = String([3, 4, 5, 6].includes(Number(grade)) ? Number(grade) : 3);
  return _loadedGradeBanks.has(gKey);
}

export function ensureGradeQuestionBanks(grade = 3) {
  const gNum = [3, 4, 5, 6].includes(Number(grade)) ? Number(grade) : 3;
  const gKey = String(gNum);
  const sharedP = initQuestionBanks();
  let gradeP = _gradeBanksPromises.get(gKey);
  if (!gradeP) {
    const tasks = [
      fetchQuestionJson(`./questions/zh/g${gKey}.json`),
      fetchQuestionJson(`./questions/en/g${gKey}.json`),
      fetchQuestionJson(`./questions/math/g${gKey}.json`),
      fetchQuestionJson(`./questions/social/g${gKey}.json`),
      fetchQuestionJson(`./questions/science/g${gKey}.json`),
    ];
    if (gNum >= 4 && !_eduScenariosPromise) {
      _eduScenariosPromise = fetchQuestionJson("./questions/shared/edu_scenarios_g46.json")
        .then((eduScenarios) => {
          hydrateEduScenarios(eduScenarios);
          return true;
        })
        .catch((err) => {
          console.error("[questions] 載入 4～6 年級情境題庫失敗：", err);
          _eduScenariosPromise = null;
          return false;
        });
    }
    gradeP = Promise.all([
      Promise.all(tasks),
      gNum >= 4 ? _eduScenariosPromise : Promise.resolve(true),
    ])
      .then(([[zhPack, enPack, mathPack, socialPack, sciencePack]]) => {
        hydrateTextbookClozeGrade(gKey, zhPack?.cloze || [], enPack?.cloze || []);
        SAA_CONCEPT_BANKS.zh[gKey] = Array.isArray(zhPack?.concepts) ? zhPack.concepts : [];
        SAA_CONCEPT_BANKS.en[gKey] = Array.isArray(enPack?.concepts) ? enPack.concepts : [];
        MATH_QUIZ_BY_GRADE[gKey] = Array.isArray(mathPack?.quiz) ? mathPack.quiz : [];
        SAA_CONCEPT_BANKS.math[gKey] = Array.isArray(mathPack?.concepts) ? mathPack.concepts : [];
        SOCIAL_QUIZ_BY_GRADE[gKey] = Array.isArray(socialPack?.quiz) ? socialPack.quiz : [];
        SCIENCE_QUIZ_BY_GRADE[gKey] = Array.isArray(sciencePack?.quiz) ? sciencePack.quiz : [];
        SAA_CONCEPT_BANKS.science[gKey] = Array.isArray(sciencePack?.concepts) ? sciencePack.concepts : [];
        _loadedGradeBanks.add(gKey);
        return true;
      })
      .catch((err) => {
        console.error(`[questions] 載入 ${gKey} 年級各科題庫失敗：`, err);
        _gradeBanksPromises.delete(gKey);
        return false;
      });
    _gradeBanksPromises.set(gKey, gradeP);
  }
  return Promise.all([sharedP, gradeP]).then(([sOk, gOk]) => Boolean(sOk && gOk));
}

function getPairedPoolForLevel(tableZhOrEn, extTable, key, lv) {
  const baseKey = extTable[key] ? key : "townhall";
  if (lv === 3) return tableZhOrEn[baseKey] || tableZhOrEn.townhall;
  const arr = extTable[baseKey]?.[lv];
  if (Array.isArray(arr) && arr.length > 0) return arr;
  return tableZhOrEn[baseKey] || tableZhOrEn.townhall;
}

function matchLocalQuickReply(userText, landmark, lang = "zh") {
  const t = String(userText || "").trim().toLowerCase();
  if (!t) return null;
  if (lang === "en") {
    if (/^(hi|hello|hey|good morning|good afternoon)\b/.test(t)) {
      return { en: `Hello! Welcome to ${landmark.nameEn}!`, zh: `嗨！歡迎來到${landmark.nameZh}！` };
    }
    if (/thank/.test(t)) {
      return { en: "You are welcome! Happy to help.", zh: "不客氣！很高興幫到你。" };
    }
    if (/bye|see you/.test(t)) {
      return { en: "Goodbye! Come visit again soon.", zh: "掰掰！歡迎下次再來玩。" };
    }
    if (/coin|money|gold/.test(t)) {
      return { en: "Typing gathers materials & triggers town tax! English gives +1 material.", zh: "打字採原料並結算城鎮稅收！英文題還能多採 1 份原料喔！" };
    }
    if (/energy|tired/.test(t)) {
      return { en: "Visit the bakery or eat crops for energy!", zh: "去麵包店或吃作物都能補能量喔！" };
    }
    return null;
  }
  if (/^(你好|哈囉|嗨|早安|午安|晚安|安安)/.test(t)) {
    return `你好呀！歡迎來到${landmark.nameZh}，我們來練習吧！`;
  }
  if (/謝謝|感謝|多謝/.test(t)) {
    return "不客氣喔！你真有禮貌～";
  }
  if (/掰掰|再見|拜拜/.test(t)) {
    return "再見啦！下次再來找我聊天喔！";
  }
  if (/金幣|賺錢|多少錢/.test(t)) {
    return "打字會採集學科原料，並由「🏗️ 知識城鎮」運作中的建築自動發放金幣稅收！英文題還能多採 1 份原料喔！";
  }
  if (/能量|累了|沒力/.test(t)) {
    return "能量不夠可以去麵包店買點心，或吃農田收成的作物補能量！";
  }
  if (/怎麼玩|規則|提示|幫忙/.test(t)) {
    return "看我給的小知識，把下方框框裡的句子照著打出來就能拿獎勵囉！";
  }
  return null;
}

export function resolveStudentGrade(className) {
  const s = String(className || "").trim();
  const m = s.match(/([3-6])/);
  if (m) return Number(m[1]);
  const zhMap = { "三": 3, "四": 4, "五": 5, "六": 6 };
  const zm = s.match(/([三四五六])/);
  return zm ? zhMap[zm[1]] : 3;
}

// 課本 660 題（國語 360 詞＋英語 300 詞）已獨立維護於 ./textbook_cloze_db.js

const _pairedBags = {};
const _praiseBags = {};
const _clozeBags = {};

function pickSubjectQuizReply({ subject, grade, isExactMatch, weakChars, meta, independent }) {
  const bank = subject === "social"
    ? SOCIAL_QUIZ_BY_GRADE
    : (subject === "math" ? MATH_QUIZ_BY_GRADE : SCIENCE_QUIZ_BY_GRADE);
  const gKey = String([3, 4, 5, 6].includes(Number(grade)) ? Number(grade) : 3);
  const pool = Array.isArray(bank?.[gKey]) && bank[gKey].length ? bank[gKey] : [];
  if (!pool.length) return null;
  const item = drawFromBag(_clozeBags, `${subject}:${gKey}`, pool);
  const praise = isExactMatch ? drawFromBag(_praiseBags, "zh", PRAISE_REPLY_POOL.zh) : "";
  const badgeMap = { social: "🏛️ 社會小挑戰", science: "🔬 自然小挑戰", math: "🧮 數學小挑戰" };
  const labelMap = { social: "社會", science: "自然", math: "數學" };
  const badge = badgeMap[subject] || "🔬 自然小挑戰";
  const label = labelMap[subject] || "自然";
  const prompt = independent
    ? `${badge}：${item.q}`
    : `${badge}：${item.q}${item.hint ? `（提示：${item.hint}）` : ""}`;
  const hasBlank = String(item.q || "").includes("＿＿");
  const filled = hasBlank ? String(item.q || "").replace("＿＿", item.answer).trim() : "";
  const knowledge = hasBlank
    ? (item.knowledge ? `${item.knowledge}（完整句：${filled}）` : `完整句：${filled}`)
    : (item.knowledge || "");
  if (independent) {
    return {
      source: "local",
      npcReply: praise ? `${praise} ${prompt}` : prompt,
      npcReplyZh: "",
      mood: "happy",
      typingGoal: {
        kind: "cloze",
        answer: item.answer,
        sentence: item.answer,
        hint: item.hint || "",
        zhSub: "",
        knowledge,
        focusChars: [],
      },
      bonusTip: `${label}${subject === "math" ? "挑戰" : "填空"} · +6 XP・採集收稅`,
    };
  }
  return {
    source: "local",
    npcReply: praise ? `${praise} ${prompt}` : prompt,
    npcReplyZh: "",
    mood: "happy",
    typingGoal: {
      sentence: item.answer,
      zhSub: "",
      knowledge,
      focusChars: weakChars.slice(0, 2),
    },
    bonusTip: `${meta.label} · 採集＋收稅`,
  };
}

function chooseSubjectForShop(shopKey) {
  const r = Math.random();
  if (["market", "station"].includes(shopKey)) return r < 0.6 ? "math" : (r < 0.9 ? "social" : "science");
  if (["townhall", "postoffice"].includes(shopKey)) return r < 0.6 ? "social" : (r < 0.85 ? "math" : "science");
  if (["fountain", "farm", "gazebo", "bakery"].includes(shopKey)) return r < 0.65 ? "science" : (r < 0.85 ? "math" : "social");
  return r < 0.34 ? "math" : (r < 0.67 ? "social" : "science");
}

function chooseConceptSubjectForShop(shopKey) {
  if (["market", "station"].includes(shopKey)) return Math.random() < 0.7 ? "math" : "zh";
  if (["fountain", "farm", "gazebo", "bakery"].includes(shopKey)) return Math.random() < 0.7 ? "science" : "zh";
  return Math.random() < 0.5 ? "zh" : (Math.random() < 0.5 ? "math" : "science");
}

function pickConceptQuizReply({ subject, grade, isExactMatch, weakChars, meta, independent }) {
  const bank = SAA_CONCEPT_BANKS[subject];
  const gKey = String([3, 4, 5, 6].includes(Number(grade)) ? Number(grade) : 3);
  const pool = Array.isArray(bank?.[gKey]) && bank[gKey].length ? bank[gKey] : [];
  if (!pool.length) return null;
  const item = drawFromBag(_clozeBags, `concept:${subject}:${gKey}`, pool);
  const isEnSubj = subject === "en";
  const praise = isExactMatch ? drawFromBag(_praiseBags, isEnSubj ? "en" : "zh", PRAISE_REPLY_POOL[isEnSubj ? "en" : "zh"]) : "";
  const labelMap = { zh: "國語概念題", math: "數學概念題", en: "英語概念題", science: "自然概念題" };
  const prompt = independent
    ? item.q
    : `${item.q}${item.hint ? `（提示：${item.hint}）` : ""}`;
  if (independent) {
    return {
      source: "local",
      npcReply: praise ? `${praise} ${prompt}` : prompt,
      npcReplyZh: "",
      mood: "happy",
      typingGoal: {
        kind: "cloze",
        answer: item.answer,
        sentence: item.answer,
        hint: item.hint || "",
        zhSub: item.blankGloss || "",
        knowledge: item.knowledge || "",
        focusChars: [],
      },
      bonusTip: `${labelMap[subject] || "概念題"} · +6 XP・${isEnSubj ? "英文+1" : "採集收稅"}`,
    };
  }
  return {
    source: "local",
    npcReply: praise ? `${praise} ${prompt}` : prompt,
    npcReplyZh: "",
    mood: "happy",
    typingGoal: {
      sentence: item.answer,
      zhSub: "",
      knowledge: item.knowledge || "",
      focusChars: weakChars.slice(0, 2),
    },
    bonusTip: `${labelMap[subject] || "概念題"} · ${isEnSubj ? "英文原料+1" : "採集＋收稅"}`,
  };
}

function drawFromBag(bags, key, list) {
  if (!Array.isArray(list) || list.length === 0) return null;
  if (!bags[key] || bags[key].length === 0 || bags[key]._len !== list.length) {
    const bag = list.map((_, i) => i);
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    bag._len = list.length;
    bags[key] = bag;
  }
  return list[bags[key].pop()];
}

export function buildLocalFallbackReply({ landmark, lang = "zh", difficulty = 1, grade = 3, userText = "", weakChars = [], isExactMatch = false, includeLegacyQuiz = false }) {
  const lv = [1, 2, 3, 4, 5].includes(Number(difficulty)) ? Number(difficulty) : 1;
  const g = [3, 4, 5, 6].includes(Number(grade)) ? Number(grade) : 3;
  const meta = DIFFICULTY_META[lv] || DIFFICULTY_META[1];
  const isEn = lang === "en";
  const quick = !isExactMatch ? matchLocalQuickReply(userText, landmark, lang) : null;

  // Phase 4 規格 §5.4 舊題庫隔離：
  // 主線商店對話維持純粹流暢的「生活禮儀／雙語打字採集心流」，絕不再隨機打斷塞入跨科測驗！
  // 所有 1,145+ 跨年段學科題庫皆完整保留於「📚 知識競技場（drawLegacyArenaQuestion）」。
  if (includeLegacyQuiz && !quick) {
    const subj = isEn ? "en" : chooseSubjectForShop(landmark.key);
    const legacy = drawLegacyArenaQuestion(subj, g);
    if (legacy) {
      return {
        source: "local",
        npcReply: `${legacy.badge}：${legacy.question}`,
        npcReplyZh: "",
        mood: "happy",
        typingGoal: {
          kind: legacy.kind || "cloze",
          answer: legacy.answer,
          sentence: legacy.answer,
          hint: legacy.hint || "",
          zhSub: "",
          knowledge: legacy.knowledge || "",
          focusChars: [],
        },
        bonusTip: `${legacy.subjectLabel}懸賞 · 知識競技場`,
      };
    }
  }

  if (isEn) {
    const poolEn = getPairedPoolForLevel(PAIRED_EDU_EN, PAIRED_EDU_EN_TIERS, landmark.key, lv);
    if (Array.isArray(poolEn) && poolEn.length) {
      const pair = drawFromBag(_pairedBags, `${landmark.key}:en:${lv}`, poolEn);
      const praise = isExactMatch ? drawFromBag(_praiseBags, "en", PRAISE_REPLY_POOL.en) : "";
      const leadEn = quick ? quick.en : praise;
      const leadZh = quick ? quick.zh : (praise ? "太棒了！" : "");
      return {
        source: "local",
        npcReply: leadEn ? `${leadEn} ${pair.npcEn}` : pair.npcEn,
        npcReplyZh: leadZh ? `${leadZh}${pair.npcZh}` : pair.npcZh,
        mood: "happy",
        typingGoal: { sentence: pair.goalEn, zhSub: pair.goalZh, focusChars: weakChars.slice(0, 2) },
        bonusTip: `${meta.label} · 英文+1・XP ×1.2`,
      };
    }
    const fallbackEn = landmark?.typingGoals?.en?.[Math.min(3, lv)] || landmark?.typingGoals?.en?.[1] || [{ en: "Welcome to our town!", zh: "歡迎來到我們的小鎮！" }];
    const pickedEn = fallbackEn[Math.floor(Math.random() * fallbackEn.length)];
    return {
      source: "local",
      npcReply: quick ? quick.en : `Welcome to ${landmark?.nameEn || "Town"}!`,
      npcReplyZh: quick ? quick.zh : `歡迎來到${landmark?.nameZh || "小鎮"}！`,
      mood: "happy",
      typingGoal: { sentence: pickedEn.en || String(pickedEn), zhSub: pickedEn.zh || "", focusChars: weakChars.slice(0, 2) },
      bonusTip: `${meta.label} · 英文+1・XP ×1.2`,
    };
  }

  const poolZh = getPairedPoolForLevel(PAIRED_EDU_ZH, PAIRED_EDU_ZH_TIERS, landmark.key, lv);
  if (Array.isArray(poolZh) && poolZh.length) {
    const pair = drawFromBag(_pairedBags, `${landmark.key}:zh:${lv}`, poolZh);
    const praise = isExactMatch ? drawFromBag(_praiseBags, "zh", PRAISE_REPLY_POOL.zh) : "";
    const lead = quick || praise;
    return {
      source: "local",
      npcReply: lead ? `${lead} ${pair.npc}` : pair.npc,
      npcReplyZh: "",
      mood: "happy",
      typingGoal: { sentence: pair.goal, zhSub: "", focusChars: weakChars.slice(0, 2) },
      bonusTip: `${meta.label} · 採原料＋收稅`,
    };
  }
  const fallbackZh = landmark?.typingGoals?.zh?.[Math.min(3, lv)] || landmark?.typingGoals?.zh?.[1] || ["歡迎來到紙雕小鎮！"];
  const pickedZh = fallbackZh[Math.floor(Math.random() * fallbackZh.length)];
  return {
    source: "local",
    npcReply: quick || `歡迎來到${landmark?.nameZh || "紙雕小鎮"}！一起來打字採集原料吧！`,
    npcReplyZh: "",
    mood: "happy",
    typingGoal: { sentence: String(pickedZh), zhSub: "", focusChars: weakChars.slice(0, 2) },
    bonusTip: `${meta.label} · 採原料＋收稅`,
  };
}

/**
 * Phase 4 規格 §5.4：獨立「📚 知識競技場（舊跨年段題庫懸賞）」題庫抽取引擎
 * 完整保留並統合既有 1,145+ 跨年段學科題庫（國語、英語、數學、社會、自然，涵蓋 3–6 年級），
 * 不再干擾主線商店打字採集心流！
 */
const ARENA_SUBJECT_META = {
  zh: { id: "zh", label: "國語", icon: "📖" },
  en: { id: "en", label: "英語", icon: "🔤" },
  math: { id: "math", label: "數學", icon: "🧮" },
  social: { id: "social", label: "社會", icon: "🏛️" },
  science: { id: "science", label: "自然", icon: "🔬" },
};

function buildArenaPoolFor(subject, grade) {
  const gNum = [3, 4, 5, 6].includes(Number(grade)) ? Number(grade) : 3;
  const gKey = String(gNum);
  const out = [];

  if (subject === "math") {
    (MATH_QUIZ_BY_GRADE[gKey] || []).forEach((it, idx) => {
      if (!it?.q || !it?.answer) return;
      out.push({
        id: `math_q_${gKey}_${idx}`,
        subject: "math",
        subjectLabel: "數學",
        badge: "🧮 數學懸賞題",
        question: it.q,
        answer: String(it.answer).trim(),
        hint: it.hint || "",
        knowledge: it.knowledge || "",
        kind: "cloze",
      });
    });
    (SAA_CONCEPT_BANKS.math[gKey] || []).forEach((it, idx) => {
      if (!it?.q || !it?.answer) return;
      out.push({
        id: `math_c_${gKey}_${idx}`,
        subject: "math",
        subjectLabel: "數學",
        badge: "🧮 數學概念題",
        question: it.q,
        answer: String(it.answer).trim(),
        hint: it.hint || "",
        knowledge: it.knowledge || "",
        kind: "cloze",
      });
    });
  } else if (subject === "social") {
    (SOCIAL_QUIZ_BY_GRADE[gKey] || []).forEach((it, idx) => {
      if (!it?.q || !it?.answer) return;
      out.push({
        id: `soc_q_${gKey}_${idx}`,
        subject: "social",
        subjectLabel: "社會",
        badge: "🏛️ 社會懸賞題",
        question: it.q,
        answer: String(it.answer).trim(),
        hint: it.hint || "",
        knowledge: it.knowledge || "",
        kind: "cloze",
      });
    });
  } else if (subject === "science") {
    (SCIENCE_QUIZ_BY_GRADE[gKey] || []).forEach((it, idx) => {
      if (!it?.q || !it?.answer) return;
      out.push({
        id: `sci_q_${gKey}_${idx}`,
        subject: "science",
        subjectLabel: "自然",
        badge: "🔬 自然懸賞題",
        question: it.q,
        answer: String(it.answer).trim(),
        hint: it.hint || "",
        knowledge: it.knowledge || "",
        kind: "cloze",
      });
    });
    (SAA_CONCEPT_BANKS.science[gKey] || []).forEach((it, idx) => {
      if (!it?.q || !it?.answer) return;
      out.push({
        id: `sci_c_${gKey}_${idx}`,
        subject: "science",
        subjectLabel: "自然",
        badge: "🔬 自然概念題",
        question: it.q,
        answer: String(it.answer).trim(),
        hint: it.hint || "",
        knowledge: it.knowledge || "",
        kind: "cloze",
      });
    });
  } else if (subject === "en") {
    (SAA_CONCEPT_BANKS.en[gKey] || []).forEach((it, idx) => {
      if (!it?.q || !it?.answer) return;
      out.push({
        id: `en_c_${gKey}_${idx}`,
        subject: "en",
        subjectLabel: "英語",
        badge: "🔤 英語概念題",
        question: it.q,
        answer: String(it.answer).trim(),
        hint: it.hint || it.blankGloss || "",
        knowledge: it.knowledge || "",
        kind: "cloze",
      });
    });
    const exactEn = Array.isArray(TEXTBOOK_CLOZE_EN[gKey]) ? TEXTBOOK_CLOZE_EN[gKey] : [];
    const seenEn = new Set();
    exactEn.forEach((it, idx) => {
      if (!it?.rawEn || !it?.goalEn || seenEn.has(it.rawEn)) return;
      seenEn.add(it.rawEn);
      const ans = String(it.goalEn).trim();
      const filled = String(it.rawEn).replace("___", ans).trim();
      const cleanZh = String(it.rawZh || String(it.npcZh || "").replace(/（提示：[^）]*）/, "")).trim();
      out.push({
        id: `en_cl_${gKey}_${idx}`,
        subject: "en",
        subjectLabel: "英語",
        badge: "🔤 英語課本填空",
        question: cleanZh ? `${it.rawEn}（中文語境：${cleanZh}）` : `${it.rawEn}（請填入空格英文單字）`,
        answer: ans,
        hint: it.goalZh
          ? `中文意思：${it.goalZh}（${ans.length} 個字母，首字母 ${ans[0]}）`
          : `共 ${ans.length} 個字母，首字母 ${ans[0]}`,
        knowledge: `完整例句：${filled}${cleanZh ? `（${cleanZh}）` : ""}`,
        kind: "cloze",
      });
    });
  } else {
    // 國語（概念題 + 改錯字 + 注音寫國字 + 修辭填空 + 課本詞彙填空）
    (SAA_CONCEPT_BANKS.zh[gKey] || []).forEach((it, idx) => {
      if (!it?.q || !it?.answer) return;
      out.push({
        id: `zh_c_${gKey}_${idx}`,
        subject: "zh",
        subjectLabel: "國語",
        badge: "📖 國語概念題",
        question: it.q,
        answer: String(it.answer).trim(),
        hint: it.hint || "",
        knowledge: it.knowledge || "",
        kind: "cloze",
      });
    });
    getZhPracticePool(ZH_FIX_TYPOS, gNum).forEach((it, idx) => {
      if (it?.kind !== "cloze" || !it?.q || !it?.answer) return;
      out.push({
        id: `zh_ft_${gKey}_${idx}`,
        subject: "zh",
        subjectLabel: "國語",
        badge: "✏️ 改錯字挑戰",
        question: it.q,
        answer: String(it.answer).trim(),
        hint: it.hint || "",
        knowledge: it.knowledge || "",
        kind: "cloze",
      });
    });
    getZhPracticePool(ZH_ZHUYIN_TO_HANZI, gNum).forEach((it, idx) => {
      if (it?.kind !== "cloze" || !it?.q || !it?.answer) return;
      out.push({
        id: `zh_zy_${gKey}_${idx}`,
        subject: "zh",
        subjectLabel: "國語",
        badge: "ㄅ 注音寫國字",
        question: it.q,
        answer: String(it.answer).trim(),
        hint: it.hint || "",
        knowledge: it.knowledge || "",
        kind: "cloze",
      });
    });
    if (gNum >= 5) {
      (EDU_RHETORIC_G56 || []).forEach((it, idx) => {
        if (it?.kind !== "cloze" || !it?.q || !it?.answer) return;
        out.push({
          id: `zh_rh_${gKey}_${idx}`,
          subject: "zh",
          subjectLabel: "國語",
          badge: "✨ 修辭小挑戰",
          question: it.q,
          answer: String(it.answer).trim(),
          hint: it.hint || "",
          knowledge: it.knowledge || "",
          kind: "cloze",
        });
      });
    }
    const exactZh = Array.isArray(TEXTBOOK_CLOZE_ZH[gKey]) ? TEXTBOOK_CLOZE_ZH[gKey] : [];
    const seenZh = new Set();
    exactZh.forEach((it, idx) => {
      if (!it?.rawSent || !it?.goal || seenZh.has(it.rawSent)) return;
      seenZh.add(it.rawSent);
      const ans = String(it.goal).trim();
      const filled = String(it.rawSent).replace("＿＿", ans).trim();
      const rawHint = String(it.rawHint || (String(it.npc || "").match(/（提示：([^）]+)）/)?.[1] || "")).trim();
      out.push({
        id: `zh_cl_${gKey}_${idx}`,
        subject: "zh",
        subjectLabel: "國語",
        badge: "📖 國語詞彙填空",
        question: `請填入空格詞彙：${it.rawSent}`,
        answer: ans,
        hint: rawHint ? `語義提示：${rawHint}（共 ${[...ans].length} 個字）` : `共 ${[...ans].length} 個字`,
        knowledge: `完整例句：${filled}`,
        kind: "cloze",
      });
    });
  }
  return out;
}

export function getLegacyArenaCounts(grade = 5) {
  const gNum = [3, 4, 5, 6].includes(Number(grade)) ? Number(grade) : 5;
  const counts = {};
  let total = 0;
  for (const key of Object.keys(ARENA_SUBJECT_META)) {
    const n = buildArenaPoolFor(key, gNum).length;
    counts[key] = n;
    total += n;
  }
  return { grade: gNum, counts, total, subjects: ARENA_SUBJECT_META };
}

export function drawLegacyArenaQuestion(subject = "math", grade = 5) {
  const subj = ARENA_SUBJECT_META[subject] ? subject : "math";
  const gNum = [3, 4, 5, 6].includes(Number(grade)) ? Number(grade) : 5;
  const pool = buildArenaPoolFor(subj, gNum);
  if (!pool.length) return null;
  const item = drawFromBag(_clozeBags, `arena:${subj}:${gNum}`, pool);
  return { ...item, grade: gNum };
}
