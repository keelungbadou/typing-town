// 紙雕小鎮：打字物語 — 商店老闆（伴讀動態立繪）、真實建築座標、道具、任務與分級句庫
// 座標對齊 js/default_plaza_scene.json（會考網管理員預設佈局）
import {
  getClozePoolForShop,
  buildZhClozeGoal,
  buildEnClozeGoal,
} from "./textbook_cloze_db.js";
import {
  EDU_SCENARIOS_ZH,
  EDU_SCENARIOS_EN,
  EDU_RHETORIC_G56,
} from "./edu_scenarios_g46.js";
import {
  ZH_PATTERN_SENTENCES,
  ZH_PATTERN_PHRASES,
  ZH_FIX_TYPOS,
  ZH_ZHUYIN_TO_HANZI,
  getZhPracticePool,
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
    portrait: { type: "grid2x2", sheet: "assets/pets/npc_townhall_bear.webp" },
    coords: { x: -38.64, z: -7.0, r: 9.2, roofY: 7.4, dx: 4.2, dy: 0.0 },
    roleDescZh: "生活禮儀・任務",
    lessonTheme: "生活禮儀與公民素養（排隊、有禮貌打招呼、準時守規矩）",
    persona: "熊博士，戴眼鏡、親切簡短、喜歡引導三年級學生學生活禮儀的市政廳小熊。",
    bonusType: "quest",
    shopItems: [],
    greetings: {
      zh: {
        1: "早安！歡迎來到市政廳，今天想先接什麼任務呢？",
        2: "早安小朋友！去各間商店幫忙聊天打字，就可以賺很多金幣喔！",
        3: "早安啊小勇者！記得隨時看看右上角的任務表，完成任務可以拿到超多經驗值和金幣喔！",
      },
      en: {
        1: { en: "Good morning! Ready to start today?", zh: "早安！準備好開始今天了嗎？" },
        2: { en: "Welcome to Town Hall! Check your quests to earn coins.", zh: "歡迎來到市政廳！看看任務可以賺金幣喔。" },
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
    portrait: { type: "grid2x2", sheet: "assets/pets/npc_bakery_bunny.webp" },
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
    portrait: { type: "grid2x2", sheet: "assets/pets/pet_english_1.webp" },
    coords: { x: 45.48, z: -6.17, r: 9.5, roofY: 6.8, dx: 3.8, dy: 0.0 },
    roleDescZh: "國語閱讀・加成",
    lessonTheme: "國語閱讀與寫作常識（標點符號、查字典、愛護書本、造句技巧）",
    persona: "咕咕博士，溫柔簡短、會順便教三年級學生閱讀與標點符號的貓頭鷹店長。",
    bonusType: "buff",
    shopItems: [
      { id: "zhuyin_book", nameZh: "注音小字典", nameEn: "Zhuyin Dictionary", price: 70, emoji: "📘", descZh: "4 次對話 · XP ×1.5", effect: { xpBuffRounds: 4, mult: 1.5 } },
      { id: "coin_notebook", nameZh: "金幣筆記本", nameEn: "Coin Notebook", price: 75, emoji: "📒", descZh: "4 次對話 · 金幣 ×1.6", effect: { coinBuffRounds: 4, mult: 1.6 } },
      { id: "magic_storybook", nameZh: "魔法故事書", nameEn: "Magic Storybook", price: 130, emoji: "📕", descZh: "4 次對話 · 雙倍 ×2", effect: { xpBuffRounds: 4, coinBuffRounds: 4, mult: 2.0 } },
    ],
    greetings: {
      zh: {
        1: "歡迎來到書局！今天想讀點什麼呢？",
        2: "嗨！店裡有神奇的小字典，用了之後經驗和金幣會變更多喔。",
        3: "歡迎光臨紙雕書局！跟我聊天可以練習好聽的句子，也可以到商店買書本道具獲得額外加成喔！",
      },
      en: {
        1: { en: "Welcome to the bookshop!", zh: "歡迎來到書局！" },
        2: { en: "Magic books help you earn extra XP and coins.", zh: "魔法書能幫你賺更多經驗和金幣。" },
        3: { en: "Reading stories and typing carefully make your brain stronger!", zh: "讀故事加上仔細打字會讓腦袋變得更聰明！" },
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
    portrait: { type: "grid2x2", sheet: "assets/pets/pet_social_1.webp" },
    coords: { x: 17.51, z: 5.64, r: 8.8, roofY: 4.8, dx: 0.0, dy: 0.6 },
    roleDescZh: "金錢理財・換裝",
    lessonTheme: "金錢計算與理財觀念（分辨需要與想要、認識硬幣找零、儲蓄好習慣）",
    persona: "小龜吉，陽光簡短、會順便教三年級學生理財與找零觀念的小烏龜老闆。",
    bonusType: "wardrobe",
    shopItems: [
      { id: "wardrobe_pass", nameZh: "造型禮包", nameEn: "Style Pack", price: 70, emoji: "🎁", descZh: "+25 XP · 順便逛衣櫥", effect: { openWardrobe: true, xp: 25 } },
      { id: "piggy_bank", nameZh: "招財撲滿", nameEn: "Piggy Bank", price: 50, emoji: "🐷", descZh: "4 次對話 · 多賺 +12 🪙", effect: { bonusCoinRounds: 4, bonusCoins: 12 } },
    ],
    greetings: {
      zh: {
        1: "嗨！今天市集超熱鬧喔！",
        2: "想買新衣服嗎？存夠金幣就能隨時去衣櫥換裝喔！",
        3: "歡迎來到市集攤位！我們每天都有超多好看的帽子和服裝，多練習打字賺金幣來挑吧！",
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
    portrait: { type: "grid2x2", sheet: "assets/pets/npc_post_fox.webp" },
    coords: { x: 7.84, z: 28.0, r: 9.2, roofY: 6.2, dx: 3.8, dy: 0.0 },
    roleDescZh: "寄信教學・郵局",
    lessonTheme: "郵局與寄信常識（信封要寫收件人姓名地址、寄件人、郵遞區號與貼郵票）",
    persona: "赤尾郵差，有精神又簡短、會順便教三年級學生怎麼寫信封寄信的小狐狸郵差。",
    bonusType: "coins",
    shopItems: [
      { id: "lucky_stamp", nameZh: "幸運郵票", nameEn: "Lucky Stamp", price: 45, emoji: "📮", descZh: "4 次對話 · 金幣 ×1.5", effect: { coinBuffRounds: 4, mult: 1.5 } },
    ],
    greetings: {
      zh: {
        1: "郵局報到！幫忙寄信吧！",
        2: "這張明信片等著你打完寄出，成功送達有額外金幣喔！",
        3: "嗨！今天郵袋裡裝滿了大家的祝福，幫我打完這段話寄出去，我就送你滿滿的金幣報酬！",
      },
      en: {
        1: { en: "Help send mail!", zh: "幫忙寄信吧！" },
        2: { en: "Type fast to deliver this happy postcard!", zh: "快打字把這張快樂明信片送出去！" },
        3: { en: "Thank you for helping at the post office! Here come bonus coins.", zh: "謝謝你在郵局幫忙！額外金幣來囉。" },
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
    portrait: { type: "grid2x2", sheet: "assets/pets/npc_gazebo_panda.webp" },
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
    portrait: { type: "grid2x2", sheet: "assets/pets/pet_chinese_1.webp" },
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
    portrait: { type: "grid2x2", sheet: "assets/pets/pet_math_1.webp" },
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
        2: { en: "Keep your combo up for bonus coins!", zh: "保持連擊可以拿額外金幣！" },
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
    portrait: { type: "grid2x2", sheet: "assets/pets/pet_science_1.webp" },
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
];

export const CROP_ITEMS = [
  { id: "wheat_crop", nameZh: "金黃小麥", nameEn: "Golden Wheat", price: 0, sellPrice: 35, emoji: "🌾", descZh: "+30 ⚡ · 可賣 35🪙", effect: { energy: 30 } },
  { id: "corn_crop", nameZh: "甜玉米", nameEn: "Sweet Corn", price: 0, sellPrice: 65, emoji: "🌽", descZh: "+55 ⚡ · 可賣 65🪙", effect: { energy: 55 } },
  { id: "berry_crop", nameZh: "紅草莓", nameEn: "Sweet Berry", price: 0, sellPrice: 95, emoji: "🍓", descZh: "+85 ⚡ · 可賣 95🪙", effect: { energy: 85 } },
];

export const GODZILLA_CHANTS = [
  "吉古拉快回家",
  "守護紙雕小鎮",
  "不要踩壞農田",
  "大家一起打字",
  "我們最勇敢",
  "保護草莓田",
  "還我香香麵包",
  "快回後山睡覺",
  "不准嚇唬小魚",
  "小鎮平安第一",
  "打字力量最強",
  "快去排隊買票",
];

export const GODZILLA_CHANTS_EN = [
  "Go home monster",
  "Save our town",
  "Do not stomp",
  "Type together",
  "We are brave",
  "Keep the farm",
  "Back to sleep",
  "Be nice today",
  "Town is safe",
  "Type so fast",
];

export const ALL_SHOP_ITEMS = [
  ...TOWN_LANDMARKS.flatMap((l) => l.shopItems || []),
  ...CROP_ITEMS,
];

// 自己蓋的建築採「打字推進營業進度＋每日每棟遞減收益」（比照種田模式，避免躺賺與狂刷金幣）
export const RENT_COOLDOWN_SEC = 300; // 相容保留
export const RENT_MAX_PER_TYPE = 2;
export const RENT_DIMINISH_TIERS = [
  { tier: "full", rentMult: 1.0, xpMult: 1.0, minCoins: 0, minXp: 0, label: "滿額 100%" },
  { tier: "half", rentMult: 0.5, xpMult: 1.0, minCoins: 0, minXp: 0, label: "半額 50%" },
  { tier: "low", rentMult: 0.15, xpMult: 0.5, minCoins: 4, minXp: 5, label: "鼓勵獎" },
];
export const BUILDING_RENT_MAP = {
  cart: { nameZh: "花車", emoji: "🛒", rent: 16, xp: 6, steps: 2 },
  house: { nameZh: "木屋", emoji: "🪵", rent: 28, xp: 8, steps: 3 },
  teahouse: { nameZh: "茶屋", emoji: "🍵", rent: 32, xp: 9, steps: 3 },
  cafe: { nameZh: "咖啡館", emoji: "☕", rent: 36, xp: 10, steps: 3 },
  observatory: { nameZh: "觀星塔", emoji: "🔭", rent: 44, xp: 11, steps: 4 },
  church: { nameZh: "教堂", emoji: "⛪", rent: 48, xp: 12, steps: 4 },
};
export const RENT_TASK_TERMS = {
  cart: [
    "整理花束", "插花擺盤", "修剪花莖", "噴水保鮮", "招呼路人", "綁上緞帶",
    "挑選花材", "包裝禮花", "擦拭推車", "更新價牌", "排列盆栽", "點綴滿天星",
    "檢查花瓣", "補滿清水", "整理包裝紙", "微笑結帳",
  ],
  house: [
    "清掃地板", "擦亮窗戶", "整理床鋪", "更換花瓶", "檢查門鎖", "晾曬棉被",
    "澆花除草", "修補木籬", "準備拖鞋", "點亮玄關", "通風換氣", "整理玄關",
    "擦拭桌椅", "鋪平桌布", "歡迎入住", "收好鑰匙",
  ],
  teahouse: [
    "溫壺燙杯", "挑選茶葉", "沖泡烏龍", "奉茶招待", "準備茶點", "擦拭茶几",
    "擺放茶具", "添水續壺", "調整水溫", "介紹茶香", "整理坐墊", "微笑送客",
    "補充熱水", "清洗茶杯", "檢查茶罐", "點燃茶香",
  ],
  cafe: [
    "研磨豆子", "沖泡拿鐵", "拉花出杯", "擦亮吧台", "烘焙甜點", "打包外帶",
    "清潔濾杯", "預熱機器", "補齊紙杯", "手寫黑板", "調整音樂", "親切結帳",
    "打發奶泡", "補充糖包", "擺放餐巾", "整理菜單",
  ],
  observatory: [
    "擦拭鏡片", "校準星圖", "打開天窗", "紀錄星象", "調整焦距", "檢查電源",
    "導覽星座", "準備講義", "清理階梯", "迎接遊客", "關燈觀星", "對準北極星",
    "檢查腳架", "記錄座標", "整理星盤", "核對星表",
  ],
  church: [
    "敲響鐘聲", "整理長椅", "擦亮彩窗", "擺放花籃", "清掃廣場", "調整音響",
    "準備歌譜", "點亮燭台", "打開大門", "引導座位", "檢查鐘擺", "微笑問候",
    "擦拭講台", "拉開布幔", "灑掃石階", "點燃暖燈",
  ],
};
export const RENT_TASK_TERMS_EN = {
  cart: ["fresh flowers", "tie a ribbon", "water the roses", "clean the cart", "nice smile", "flower shop"],
  house: ["clean the room", "open the window", "make the bed", "sweep the floor", "water the plants", "welcome home"],
  teahouse: ["make hot tea", "warm the cup", "clean the table", "serve sweet cake", "fresh green tea", "thank you"],
  cafe: ["make a latte", "bake fresh cake", "wipe the bar", "fresh hot coffee", "pack to go", "have a nice day"],
  observatory: ["clean the lens", "look at stars", "open the roof", "check the map", "bright night sky", "find the moon"],
  church: ["ring the bell", "clean the bench", "open the door", "bright glass", "welcome friends", "sweep the yard"],
};
export const RENT_TYPING_SENTENCES = [
  "謝謝客人光臨小店，祝你今天開心！",
  "每天把店門口掃乾淨，大家都會喜歡。",
  "收錢找零算清楚，人人都是好店長。",
  "微笑打招呼，小鎮的生意越做越旺！",
  "今天也努力打字，賺滿滿租金吧！",
  "把桌椅擦得亮晶晶，歡迎再來坐坐。",
  "小小店鋪用心經營，每天都有好心情。",
  "小鎮建築閃閃發亮，感謝大家來玩！",
];

export const RENT_TYPING_SENTENCES_EN = [
  "Thank you for coming!",
  "Have a happy day!",
  "Welcome to my shop!",
  "Keep our shop clean.",
  "Say hi with a smile!",
  "Good job typing today!",
];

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
  { type: "hangLantern", nameZh: "吊燈架", emoji: "🏮", price: 75 },
  { type: "lamp", nameZh: "街燈", emoji: "💡", price: 80 },
  { type: "beehive", nameZh: "蜂窩", emoji: "🍯", price: 90 },
  // 動物
  { type: "rabbit", nameZh: "小兔子", emoji: "🐰", price: 110 },
  { type: "cat", nameZh: "三花貓", emoji: "🐱", price: 120 },
  { type: "dog", nameZh: "小花狗", emoji: "🐶", price: 120 },
  { type: "fox", nameZh: "小紅狐", emoji: "🦊", price: 140 },
  { type: "sheep", nameZh: "綿羊", emoji: "🐑", price: 130 },
  { type: "deer", nameZh: "小鹿", emoji: "🦌", price: 150 },
];

// 農田照顧詞彙庫（純打字推進成長進度，洗牌抽取不重複）
export const FARM_CARE_TERMS = [
  "澆水", "灌溉", "鬆土", "除草", "施肥",
  "捉蟲", "播種", "培土", "修剪", "搭架",
  "疏果", "透氣", "曬太陽", "覆蓋稻草", "檢查土壤",
  "補充養分", "均勻灑水", "拔除雜草", "疏通水溝", "細心照料",
  "晨間澆灌", "傍晚補水", "翻鬆泥土", "整理田埂", "有機堆肥",
  "預防蟲害", "調整日照", "通風透氣", "滋養根部", "扶正嫩芽",
  "清除落葉", "保護幼苗", "插立竹竿", "引導藤蔓", "觀察發芽",
  "測試濕度", "排水防淹", "修剪枯葉", "輕輕覆土", "保持濕潤",
  "增加日照", "紀錄生長", "除掉枯枝", "細心灌溉", "愛護作物",
  "鬆開板結", "撒下花肥", "整理菜圃", "拍去蟲卵", "灌溉清泉",
];

export const TOWN_QUESTS = [
  { id: "q_talk_3", titleZh: "和 3 位店長聊聊天", titleEn: "Chat 3 times with shopkeepers", target: 3, rewardCoins: 18, rewardXp: 18, metric: "rounds" },
  { id: "q_en_3", titleZh: "用英文完成 3 句對話", titleEn: "Complete 3 English chats", target: 3, rewardCoins: 30, rewardXp: 32, metric: "en_rounds" },
  { id: "q_bakery", titleZh: "去麵包店買 1 個麵包", titleEn: "Buy 1 bread at the Bakery", target: 1, rewardCoins: 15, rewardXp: 14, metric: "bought_bakery" },
  { id: "q_bookshop", titleZh: "去書局買 1 本書", titleEn: "Buy 1 book at the Bookshop", target: 1, rewardCoins: 18, rewardXp: 16, metric: "bought_bookshop" },
  { id: "q_chars_40", titleZh: "累積打出 40 個字", titleEn: "Type 40 characters", target: 40, rewardCoins: 24, rewardXp: 28, metric: "chars" },
  { id: "q_combo_3", titleZh: "達成 3 次連擊", titleEn: "Reach a 3x combo", target: 3, rewardCoins: 20, rewardXp: 22, metric: "combo" },
];

// Progressive daily quests: tier 1 = base set; clearing all 6 dispatches tier 2, 3, ... with higher targets & rewards!
export function buildDailyQuests(tier = 1) {
  const t = Math.max(1, Math.floor(Number(tier) || 1));
  const mult = Math.min(2.5, 1 + (t - 1) * 0.25);
  const talkT = 3 + (t - 1) * 2;
  const enT = 3 + (t - 1) * 2;
  const bakeryT = 1 + Math.floor((t - 1) / 2);
  const bookT = 1 + Math.floor((t - 1) / 2);
  const charsT = 40 + (t - 1) * 35;
  const comboT = Math.min(15, 3 + (t - 1) * 2);
  return [
    { id: `q_t${t}_talk`,     titleZh: `和 ${talkT} 位店長聊聊天`,   titleEn: `Chat ${talkT} times with shopkeepers`, target: talkT,   rewardCoins: Math.round(18 * mult), rewardXp: Math.round(18 * mult), metric: "rounds" },
    { id: `q_t${t}_en`,       titleZh: `用英文完成 ${enT} 句對話`,   titleEn: `Complete ${enT} English chats`,        target: enT,     rewardCoins: Math.round(30 * mult), rewardXp: Math.round(32 * mult), metric: "en_rounds" },
    { id: `q_t${t}_bakery`,   titleZh: `去麵包店買 ${bakeryT} 個麵包`, titleEn: `Buy ${bakeryT} bread at the Bakery`,   target: bakeryT, rewardCoins: Math.round(15 * mult), rewardXp: Math.round(14 * mult), metric: "bought_bakery" },
    { id: `q_t${t}_bookshop`, titleZh: `去書局買 ${bookT} 本書`,     titleEn: `Buy ${bookT} book at the Bookshop`,    target: bookT,   rewardCoins: Math.round(18 * mult), rewardXp: Math.round(16 * mult), metric: "bought_bookshop" },
    { id: `q_t${t}_chars`,    titleZh: `累積打出 ${charsT} 個字`,    titleEn: `Type ${charsT} characters`,            target: charsT,  rewardCoins: Math.round(24 * mult), rewardXp: Math.round(28 * mult), metric: "chars" },
    { id: `q_t${t}_combo`,    titleZh: `達成 ${comboT} 次連擊`,      titleEn: `Reach a ${comboT}x combo`,             target: comboT,  rewardCoins: Math.round(20 * mult), rewardXp: Math.round(22 * mult), metric: "combo" },
  ];
}

export function resolveLandmarkByPos(px, pz) {
  let best = null;
  for (const lm of TOWN_LANDMARKS) {
    const dist = Math.hypot(px - lm.coords.x, pz - lm.coords.z);
    if (dist <= lm.coords.r && (!best || dist < best.dist)) {
      best = { landmark: lm, dist };
    }
  }
  return best ? best.landmark : null;
}

export function getLandmarkByKey(key) {
  return TOWN_LANDMARKS.find((l) => l.key === key) || TOWN_LANDMARKS[0];
}

// 中英文成對教學對話組：店主講生活知識／情境，練習句直接呼應重點（不重複洗牌袋抽取）
const PAIRED_EDU_ZH = {
  townhall: [
    { npc: "排隊時不插隊，大家就能很快輪到喔！", goal: "排隊不插隊很有禮貌" },
    { npc: "見到老師和長輩笑一笑打招呼，很有禮貌。", goal: "見到老師要微笑問好" },
    { npc: "做完功課再玩遊戲，時間管理真棒！", goal: "做完功課再玩遊戲" },
    { npc: "過馬路要先停下來看左右，走哪裡最安全呢？", goal: "過馬路要走斑馬線" },
    { npc: "不小心撞到別人，記得立刻說什麼呢？", goal: "撞到人要說對不起" },
    { npc: "借別人的東西要經過同意，用完要怎麼做？", goal: "借東西用完要快還" },
    { npc: "說話時輕聲細語，教室會更安靜舒服。", goal: "輕聲細語教室更安靜" },
    { npc: "每天自己整理書包，隔天不會忘記帶東西。", goal: "每天睡前整理書包" },
    { npc: "看到同學需要幫忙，主動伸出援手真友善！", goal: "主動幫忙同學真友善" },
    { npc: "答應別人的事情要做到，這樣才是守信用喔。", goal: "答應的事情要做到" },
    { npc: "常常把哪三個禮貌詞掛在嘴邊，大家更喜歡你？", goal: "常說請謝謝對不起" },
    { npc: "離開座位時，輕輕把椅子靠回桌子底下喔。", goal: "離開座位要把椅子靠好" },
    { npc: "把垃圾分類好，小鎮廣場才會每天閃閃發亮。", goal: "垃圾分類環境更乾淨" },
    { npc: "出門前檢查水壺、鑰匙和聯絡簿有沒有帶。", goal: "出門前記得檢查物品" },
    { npc: "看到地板濕濕的要繞開慢慢走，才不會滑倒。", goal: "地板濕滑要慢慢繞開" },
    { npc: "聽音樂戴耳機要調小聲，才能保護耳朵喔！", goal: "保護耳朵音量要調小" },
  ],
  bakery: [
    { npc: "吃東西前，記得用肥皂把手洗乾淨喔！", goal: "吃飯前用肥皂洗手" },
    { npc: "全麥麵包屬於全穀雜糧，吃了很有精神。", goal: "全麥麵包營養有精神" },
    { npc: "甜甜的點心偶爾吃就好，不能當正餐喔。", goal: "甜食偶爾吃不能當正餐" },
    { npc: "吃麵包搭配牛奶或蔬菜，營養才會更均衡！", goal: "搭配牛奶蔬菜更均衡" },
    { npc: "吃東西要細嚼慢嚥，肚子才不會不舒服。", goal: "吃東西要細嚼慢嚥" },
    { npc: "每天都要吃早餐，上課才會更專心喔！", goal: "每天吃早餐上課專心" },
    { npc: "買包裝食品時，可以先看看上面的什麼呢？", goal: "買食物先看有效日期" },
    { npc: "喝飲料不如喝白開水，牙齒會更健康！", goal: "多喝白開水牙齒健康" },
    { npc: "飯後記得刷牙或漱口，才不會長蛀牙。", goal: "飯後刷牙不怕長蛀牙" },
    { npc: "牛奶和優格富含鈣質，能讓骨頭更強壯。", goal: "牛奶補鈣讓骨頭強壯" },
    { npc: "剛烤好的麵包很燙，要稍微吹涼再咬喔。", goal: "熱麵包要吹涼再吃" },
    { npc: "食物掉到地上容易沾細菌，不要撿起來吃！", goal: "掉地上的食物別亂吃" },
    { npc: "吃多少就夾多少，不要浪費香噴噴的餐點。", goal: "吃多少夾多少不浪費" },
    { npc: "打開牛奶喝不完，記得趕快放回冰箱冷藏。", goal: "喝不完的牛奶放冰箱" },
    { npc: "多吃當季水果，能補充維生素幫助長高。", goal: "多吃當季水果好健康" },
  ],
  bookshop: [
    { npc: "句子說完的時候，記得要加上句號「。」喔！", goal: "句子寫完要加句號" },
    { npc: "遇到不會唸的國字，可以查什麼工具呢？", goal: "不會的字查注音字典" },
    { npc: "看書時光線要明亮，眼睛才不會累。", goal: "光線明亮保護眼睛" },
    { npc: "提問題的句子，句尾要加上問號「？」。", goal: "問句最後要加問號" },
    { npc: "句子中間想停頓一下，可以用逗號「，」。", goal: "想停頓時加上逗號" },
    { npc: "多看不同的故事書，能學到更多新詞語！", goal: "多看故事書學新詞語" },
    { npc: "用書籤記住看到哪一頁，別把書角折壞喔。", goal: "用書籤記頁不折書角" },
    { npc: "每天讀書十五分鐘，寫作文會越來越厲害！", goal: "每天閱讀作文更厲害" },
    { npc: "表達開心或驚訝的句子，可以加上驚嘆號！", goal: "開心驚訝用驚嘆號" },
    { npc: "寫日記記下今天開心的事，文筆會進步！", goal: "寫日記讓文筆更進步" },
    { npc: "借圖書館的書要記得歸還日期，別逾期喔。", goal: "借書要準時拿去還" },
    { npc: "閱讀時眼睛和書本要保持一個手掌以上距離。", goal: "看書記得保持距離" },
    { npc: "朗讀故事給自己聽，能發現句子順不順暢。", goal: "朗讀故事句子更順暢" },
    { npc: "不要一邊吃飯一邊看書，才不會弄髒書頁。", goal: "不邊吃邊看弄髒書本" },
  ],
  market: [
    { npc: "買東西前先想想：這是「需要」還是「想要」？", goal: "先分清楚需要和想要" },
    { npc: "付了 50 元買 30 元的東西，要找回多少呢？", goal: "付五十買三十找二十" },
    { npc: "把剩下的零用錢存起來，就能買更大的目標。", goal: "存下零用錢實現目標" },
    { npc: "自己帶環保袋買東西，減少塑膠袋更愛地球！", goal: "自備環保袋愛護地球" },
    { npc: "認識硬幣：10 個一元加起來等於 1 個十元。", goal: "十個一元等於十元" },
    { npc: "拿到找零後要當場數清楚，再收進錢包喔。", goal: "拿了找零要當場數清" },
    { npc: "東西買回家記得先記帳，才知道錢花去哪。", goal: "買完東西記得先記帳" },
    { npc: "買完東西要跟老闆說謝謝，大家心情都很好。", goal: "買完東西說聲謝謝" },
    { npc: "先寫好購物清單，才不會忘記要買的東西。", goal: "先寫清單才不會忘記" },
    { npc: "打折的東西如果家裡用不到，不買最省錢！", goal: "用不到就不買最省錢" },
    { npc: "五個 10 元硬幣加起來等於一個 50 元。", goal: "五個十元等於五十元" },
    { npc: "收到發票記得收好，可以兌獎也能幫記帳。", goal: "收好發票記帳兼兌獎" },
    { npc: "市集裡人多的時候要跟緊家人，別亂跑走散。", goal: "人多跟緊家人不走散" },
    { npc: "珍惜已經擁有的東西，壞了先試著修修看。", goal: "珍惜東西壞了先修理" },
  ],
  postoffice: [
    { npc: "寄信要在信封上寫「收件人」的名字和地址。", goal: "信封寫清楚收件地址" },
    { npc: "寄信別忘了寫郵遞區號，還要貼上什麼呢？", goal: "寫郵遞區號貼好郵票" },
    { npc: "寄件人寫在左下角，寄不到才能退回給你。", goal: "寄件人寫在左下角" },
    { npc: "郵票要整齊貼在信封右上角才標準喔！", goal: "郵票要貼在右上角" },
    { npc: "普通信件投進綠色郵筒，限時信投紅色郵筒。", goal: "普通投綠筒限時投紅" },
    { npc: "易碎物品要包好泡泡紙，才不會在路上摔壞。", goal: "易碎物包好泡泡紙" },
    { npc: "寄信給外國朋友，要貼國際郵票寫英文地址。", goal: "寄國外要寫英文地址" },
    { npc: "寫完地址記得再檢查一次，以免寄錯地方。", goal: "地址再檢查不會寄錯" },
    { npc: "把信封封口黏緊，裡面的卡片才不會滑出來。", goal: "封口黏緊卡片不掉出" },
    { npc: "郵差不管晴天雨天都送信，非常辛苦喔。", goal: "感謝郵差辛苦送郵件" },
    { npc: "寫信給同學說鼓勵的話，對方一定超開心！", goal: "寫封鼓勵信給好朋友" },
    { npc: "明信片不用裝信封，但正面要寫清楚地址。", goal: "明信片正面寫清地址" },
    { npc: "寄比較重的包裹，要先秤重才知道多少郵資。", goal: "重包裹先秤重算郵資" },
    { npc: "不可以用別人的名義寫惡作劇的信件喔！", goal: "不可亂寫惡作劇信件" },
  ],
  gazebo: [
    { npc: "看螢幕 30 分鐘，記得休息 10 分鐘看遠方。", goal: "用眼三十分鐘看遠方" },
    { npc: "生氣或緊張時，慢慢深呼吸三次會舒服很多。", goal: "緊張時深呼吸放輕鬆" },
    { npc: "早睡早起不熬夜，隔天上學更有精神。", goal: "早睡早起精神真好" },
    { npc: "心情不好的時候，可以跟家人或老師說一說。", goal: "心情不好找大人聊聊" },
    { npc: "每天流一點汗運動，能讓身體更強壯喔！", goal: "每天運動身體更強壯" },
    { npc: "打字時肩膀放輕鬆，坐姿挺直才不會痠痛。", goal: "肩膀放鬆坐姿要挺直" },
    { npc: "天冷記得加件外套，出門小心不要感冒了。", goal: "天冷多穿件外套保暖" },
    { npc: "睡前不滑平板，大腦才能好好休息睡得香。", goal: "睡前不滑平板睡更香" },
    { npc: "轉一轉脖子、伸展手臂，打字會更靈活喔！", goal: "伸展手臂打字更靈活" },
    { npc: "每天寫下一件感謝的小事，心裡會很溫暖。", goal: "每天感謝一件小事情" },
    { npc: "記得剪乾淨指甲，敲鍵盤時手指更舒服！", goal: "指甲剪短敲鍵盤舒服" },
    { npc: "打字不用死盯著鍵盤，慢慢熟悉按鍵位置。", goal: "熟悉位置打字更流暢" },
    { npc: "吵架以後願意先道歉和好，是最勇敢的人！", goal: "願意先道歉和好最棒" },
  ],
  fountain: [
    { npc: "垃圾不亂丟進水池，小魚才會有乾淨的家。", goal: "不亂丟垃圾守護小魚" },
    { npc: "雨水收集起來可以澆花，既環保又省水。", goal: "收集雨水澆花真省水" },
    { npc: "看到路邊的小花，用眼睛欣賞不要亂摘喔。", goal: "小花用眼欣賞不亂摘" },
    { npc: "刷牙時先用漱口杯裝水，可以省下好多水！", goal: "刷牙用漱口杯省水量" },
    { npc: "離開房間記得隨手關燈，一起節約用電。", goal: "離開房間要隨手關燈" },
    { npc: "寶特瓶和紙類要做好資源回收再利用喔。", goal: "寶特瓶紙類做好回收" },
    { npc: "少用免洗餐具，自備水壺和環保筷最棒！", goal: "自備水壺和環保餐具" },
    { npc: "大樹會遮太陽製造新鮮空氣，要好好愛護。", goal: "愛護大樹享新鮮空氣" },
    { npc: "天氣熱流很多汗，要分幾次慢慢補充水分。", goal: "流汗後慢慢補充水分" },
    { npc: "洗完米的水可以拿來澆盆栽，一點不浪費。", goal: "洗米水澆花真不浪費" },
    { npc: "廢電池要送到專用回收箱，別丟一般垃圾。", goal: "廢電池丟專用回收箱" },
    { npc: "雙面使用回收紙張，可以少砍好多棵大樹。", goal: "紙張雙面用愛護森林" },
    { npc: "喝水慢慢喝才不會嗆到，裝滿水壺再出發！", goal: "慢慢喝水才不會嗆到" },
  ],
  farm: [
    { npc: "每一粒米都是農夫辛苦種的，要吃光光喔！", goal: "珍惜米飯每一粒吃光" },
    { npc: "稻子需要陽光、空氣和水才能慢慢長大。", goal: "植物需要陽光和水份" },
    { npc: "風車轉動是靠「風力」，是很環保的能源喔。", goal: "風力是很環保的能源" },
    { npc: "春天播種、秋天收割，大自然有自己的節奏。", goal: "春耕播種秋天喜收割" },
    { npc: "蔬菜先洗乾淨再煮，吃起來安心又健康。", goal: "蔬菜洗淨吃起來安心" },
    { npc: "蚯蚓會幫泥土翻鬆透氣，是農夫的好幫手！", goal: "蚯蚓幫泥土翻鬆透氣" },
    { npc: "蜜蜂採花蜜時，也會幫花朵傳粉結果喔。", goal: "蜜蜂幫花朵傳粉結果" },
    { npc: "草莓紅透的時候最香甜，記得輕輕採摘喔。", goal: "紅草莓成熟要輕輕採" },
    { npc: "玉米的鬚鬚長出來，代表裡面正在結玉米粒！", goal: "玉米鬚長出準備成熟" },
    { npc: "小麥磨成麵粉後，就能送去麵包店烤麵包啦。", goal: "小麥磨粉拿去烤麵包" },
    { npc: "瓢蟲會吃掉咬葉子的小蟲，是農田小衛兵。", goal: "瓢蟲是農田的小衛兵" },
    { npc: "每天觀察葉子的顏色，就知道缺不缺水喔。", goal: "觀察葉子知缺不缺水" },
    { npc: "記得把收成的作物拿去吃補能量或賣金幣！", goal: "收成作物可吃或換錢" },
  ],
  station: [
    { npc: "在月台等火車要站在黃色安全線後面喔！", goal: "站在黃色安全線後面" },
    { npc: "上車前先排隊，等車上的人下車再上車。", goal: "先下後上排隊有秩序" },
    { npc: "看到老爺爺老奶奶，可以主動把座位讓出。", goal: "看到長輩主動讓個座" },
    { npc: "火車要準時出發，先買好車票才不會錯過！", goal: "先買車票準時不遲到" },
    { npc: "車廂裡講話輕聲細語，大家都會很舒服。", goal: "車廂裡保持輕聲細語" },
    { npc: "不同的列車速度不同，高鐵最快、區間常停。", goal: "高鐵最快區間停站多" },
    { npc: "過平交道聽到噹噹聲，一定要停在柵欄外面。", goal: "平交道停在柵欄外面" },
    { npc: "離開座位記得檢查隨身包包和水壺帶了沒。", goal: "下車檢查包包和水壺" },
    { npc: "搭火車旅行可以少開車，更環保又愛地球！", goal: "搭火車旅行最愛地球" },
    { npc: "上下車時低頭看清楚月台與車廂間的空隙。", goal: "小心月台與車廂空隙" },
    { npc: "車門要關上的嘟嘟聲響起時，千萬別衝進去！", goal: "車門要關千萬別硬衝" },
    { npc: "搭車把背包改背在前面，才不會撞到別人。", goal: "背包背前面不撞別人" },
    { npc: "車票收在好拿的地方，出站驗票才快速喔。", goal: "車票收好出站好驗票" },
  ],
};

const PAIRED_EDU_EN = {
  townhall: [
    { npcEn: "Always line up nicely and wait your turn.", npcZh: "排隊要乖乖輪流等待喔。", goalEn: "Wait in line nicely.", goalZh: "好好排隊等待。" },
    { npcEn: "Look left and right before you cross!", npcZh: "過馬路前要先看左右喔！", goalEn: "Cross at the crosswalk.", goalZh: "走斑馬線過馬路。" },
    { npcEn: "Kind words make everyone smile.", npcZh: "友善的話會讓大家都開心。", goalEn: "Please and thank you.", goalZh: "請與謝謝。" },
    { npcEn: "If you bump someone, say sorry fast.", npcZh: "不小心撞到人要快說對不起。", goalEn: "I am sorry.", goalZh: "對不起。" },
    { npcEn: "Pack your school bag every night.", npcZh: "每天晚上整理自己的書包。", goalEn: "Pack my bag now.", goalZh: "現在整理書包。" },
    { npcEn: "Finish homework before you play games.", npcZh: "寫完功課再玩遊戲喔。", goalEn: "Do homework first.", goalZh: "先寫功課。" },
    { npcEn: "Keep your classroom clean and quiet.", npcZh: "讓教室保持乾淨又安靜。", goalEn: "Use a quiet voice.", goalZh: "說話輕聲細語。" },
    { npcEn: "Helping friends makes our town bright.", npcZh: "幫助朋友會讓小鎮更溫暖。", goalEn: "Let me help you.", goalZh: "讓我來幫你。" },
  ],
  bakery: [
    { npcEn: "Wash your hands with soap before eating!", npcZh: "吃東西前要用肥皂洗手喔！", goalEn: "Wash my hands first.", goalZh: "先把手洗乾淨。" },
    { npcEn: "Eat breakfast so you focus in class.", npcZh: "吃早餐上課才能更專心。", goalEn: "Eat breakfast daily.", goalZh: "每天吃早餐。" },
    { npcEn: "Water is better for teeth than soda.", npcZh: "白開水比汽水更保護牙齒。", goalEn: "Drink more water.", goalZh: "多喝白開水。" },
    { npcEn: "Brush your teeth after sweet snacks.", npcZh: "吃完甜食記得刷牙喔。", goalEn: "Brush my teeth well.", goalZh: "好好刷牙。" },
    { npcEn: "Chew slowly so your tummy stays happy.", npcZh: "細嚼慢嚥肚子才會舒服。", goalEn: "Chew food slowly.", goalZh: "慢慢嚼食物。" },
    { npcEn: "Fresh fruit helps you grow strong.", npcZh: "新鮮水果幫助你長高變強壯。", goalEn: "I like fresh fruit.", goalZh: "我喜歡新鮮水果。" },
    { npcEn: "Warm bread is hot. Blow on it first!", npcZh: "剛烤的麵包很燙，先吹涼！", goalEn: "Warm bread is yummy.", goalZh: "溫熱的麵包真好吃。" },
    { npcEn: "Put milk back in the fridge after use.", npcZh: "牛奶喝完要放回冰箱冷藏。", goalEn: "Keep milk cold.", goalZh: "把牛奶冰起來。" },
  ],
  bookshop: [
    { npcEn: "End every sentence with a period.", npcZh: "每個句子結束要加句號。", goalEn: "Read a book today.", goalZh: "今天讀一本書。" },
    { npcEn: "Use a bookmark to save your page.", npcZh: "用書籤記住你讀到哪一頁。", goalEn: "Use a bookmark.", goalZh: "使用書籤。" },
    { npcEn: "Bright light keeps your eyes healthy.", npcZh: "明亮的光線可以保護眼睛。", goalEn: "Turn on the light.", goalZh: "把燈打開。" },
    { npcEn: "Questions end with a question mark!", npcZh: "問句的最後要加上問號！", goalEn: "How are you today?", goalZh: "你今天好嗎？" },
    { npcEn: "Return library books right on time.", npcZh: "借的書要記得準時歸還喔。", goalEn: "Return books on time.", goalZh: "準時還書。" },
    { npcEn: "Writing a diary makes stories fun.", npcZh: "寫日記會讓作文更有趣。", goalEn: "Write a short story.", goalZh: "寫一個短故事。" },
    { npcEn: "Reading fifteen minutes helps a lot!", npcZh: "每天讀十五分鐘進步很大！", goalEn: "Reading is fun.", goalZh: "閱讀很有趣。" },
    { npcEn: "Share good books with your friends.", npcZh: "和好朋友分享喜歡的故事。", goalEn: "Share this book.", goalZh: "分享這本書。" },
  ],
  market: [
    { npcEn: "Ask first: is it a need or a want?", npcZh: "買前先想：是需要還是想要？", goalEn: "Think before I buy.", goalZh: "買之前先想一想。" },
    { npcEn: "Bring your own bag to help Earth.", npcZh: "自備購物袋更愛護地球。", goalEn: "Bring my own bag.", goalZh: "自己帶購物袋。" },
    { npcEn: "Save some coins for a bigger goal.", npcZh: "把零錢存起來達成大目標。", goalEn: "Save my coins.", goalZh: "把金幣存起來。" },
    { npcEn: "Count your change before leaving.", npcZh: "離開前先把找零數清楚。", goalEn: "Count my change.", goalZh: "數清楚找零。" },
    { npcEn: "Make a list so you buy only needs.", npcZh: "先寫清單才不會亂買東西。", goalEn: "Write a shop list.", goalZh: "寫購物清單。" },
    { npcEn: "Say thank you to the shopkeeper!", npcZh: "記得跟老闆說聲謝謝！", goalEn: "Thank you very much.", goalZh: "非常謝謝你。" },
    { npcEn: "Ten one-dollar coins make ten dollars.", npcZh: "十個一元等於十元喔。", goalEn: "Check the price tag.", goalZh: "看一下價格標籤。" },
    { npcEn: "Take good care of things you own.", npcZh: "珍惜自己已經擁有的物品。", goalEn: "Fix old toys first.", goalZh: "舊玩具先修修看。" },
  ],
  postoffice: [
    { npcEn: "Write the address clearly on the front.", npcZh: "信封正面要寫清楚地址。", goalEn: "Write the address.", goalZh: "寫清楚地址。" },
    { npcEn: "Put the stamp in the top right corner.", npcZh: "郵票要貼在信封右上角。", goalEn: "Put on a stamp.", goalZh: "貼上郵票。" },
    { npcEn: "Check the zip code before mailing.", npcZh: "寄信前記得檢查郵遞區號。", goalEn: "Check the zip code.", goalZh: "檢查郵遞區號。" },
    { npcEn: "Kind letters make classmates happy!", npcZh: "友善的信件讓同學很開心！", goalEn: "Send a kind note.", goalZh: "寄一封暖心信。" },
    { npcEn: "Seal the envelope so cards stay safe.", npcZh: "把信封封口黏緊才不會掉。", goalEn: "Seal it tight.", goalZh: "把封口黏緊。" },
    { npcEn: "Postmen work in sun and rain for us.", npcZh: "郵差晴天雨天都辛苦送信。", goalEn: "Thank the postman.", goalZh: "謝謝郵差先生。" },
    { npcEn: "Sign your name at the end of a letter.", npcZh: "寫完信記得在最後簽名。", goalEn: "Have a great day!", goalZh: "祝你有美好的一天！" },
    { npcEn: "Wrap fragile gifts with soft paper.", npcZh: "易碎品要用軟紙包好。", goalEn: "Pack it with care.", goalZh: "小心包裝好。" },
  ],
  gazebo: [
    { npcEn: "Rest your eyes every thirty minutes.", npcZh: "每用眼三十分鐘要休息喔。", goalEn: "Look far away.", goalZh: "看看遠方。" },
    { npcEn: "Take three deep breaths when upset.", npcZh: "生氣時慢慢深呼吸三次。", goalEn: "Take a deep breath.", goalZh: "深呼吸放輕鬆。" },
    { npcEn: "Go to bed early for more energy.", npcZh: "早睡隔天更有精神喔。", goalEn: "Go to bed early.", goalZh: "早點上床睡覺。" },
    { npcEn: "Sit up straight while typing fast.", npcZh: "打字時記得坐姿挺直。", goalEn: "Sit up straight.", goalZh: "把背挺直。" },
    { npcEn: "Exercise a bit every single day.", npcZh: "每天動一動身體更健康。", goalEn: "Play outside today.", goalZh: "今天去戶外運動。" },
    { npcEn: "Wear a jacket when the wind is cold.", npcZh: "風冷時記得加件外套。", goalEn: "Wear my warm coat.", goalZh: "穿上保暖外套。" },
    { npcEn: "Stretch your hands after typing long.", npcZh: "打字久了伸展一下雙手。", goalEn: "Stretch my hands.", goalZh: "伸展我的雙手。" },
    { npcEn: "A smile helps you make new friends.", npcZh: "微笑能幫你交到好朋友。", goalEn: "Keep smiling today.", goalZh: "今天保持微笑。" },
  ],
  fountain: [
    { npcEn: "Never drop trash into clean water.", npcZh: "不要把垃圾丟進水池裡。", goalEn: "Keep the water clean.", goalZh: "保持水池乾淨。" },
    { npcEn: "Turn off the light when you leave.", npcZh: "離開房間記得隨手關燈。", goalEn: "Turn off the light.", goalZh: "隨手關燈。" },
    { npcEn: "Use a cup when you brush your teeth.", npcZh: "刷牙用漱口杯最省水。", goalEn: "Save water daily.", goalZh: "每天節約用水。" },
    { npcEn: "Recycle bottles and paper properly.", npcZh: "寶特瓶和紙類要做好回收。", goalEn: "Recycle old paper.", goalZh: "回收舊紙張。" },
    { npcEn: "Trees give us fresh air and shade.", npcZh: "大樹給我們空氣和樹蔭。", goalEn: "Love the big trees.", goalZh: "愛護大樹。" },
    { npcEn: "Just look at flowers. Do not pick!", npcZh: "花朵用眼睛看不要亂摘！", goalEn: "Do not pick flowers.", goalZh: "不要亂摘花。" },
    { npcEn: "Drink water slowly after playing.", npcZh: "玩完要慢慢補充水分。", goalEn: "Drink clean water.", goalZh: "喝乾淨的白開水。" },
    { npcEn: "Keep your park neat for little fish.", npcZh: "保持公園整潔保護小魚。", goalEn: "Love our nature.", goalZh: "愛護大自然。" },
  ],
  farm: [
    { npcEn: "Plants need sun, air, and water.", npcZh: "植物需要陽光、空氣和水。", goalEn: "Water the plants.", goalZh: "幫植物澆水。" },
    { npcEn: "Eat every grain of rice with thanks.", npcZh: "感謝農夫把飯吃光光。", goalEn: "No food waste.", goalZh: "不要浪費食物。" },
    { npcEn: "Bees help flowers make sweet fruit.", npcZh: "蜜蜂幫花朵傳粉結果。", goalEn: "Bees help flowers.", goalZh: "蜜蜂幫助花朵。" },
    { npcEn: "Windmills turn with clean wind power.", npcZh: "風車使用乾淨的風力。", goalEn: "Wind is clean energy.", goalZh: "風是乾淨能源。" },
    { npcEn: "Wash veggies well before cooking.", npcZh: "蔬菜煮前記得洗乾淨。", goalEn: "Wash veggies first.", goalZh: "先洗好蔬菜。" },
    { npcEn: "Earthworms keep the soil nice and soft.", npcZh: "蚯蚓會讓泥土鬆軟透氣。", goalEn: "Worms help the soil.", goalZh: "蚯蚓幫助泥土。" },
    { npcEn: "Red berries are sweet when ripe.", npcZh: "紅透的草莓最香甜喔。", goalEn: "Pick ripe berries.", goalZh: "採收成熟草莓。" },
    { npcEn: "Farmers wake up early for fresh food.", npcZh: "農夫早起種新鮮食物。", goalEn: "Thank the farmers.", goalZh: "謝謝農夫叔叔。" },
  ],
  station: [
    { npcEn: "Stand behind the yellow safety line.", npcZh: "站在黃色安全線後面喔。", goalEn: "Stay behind the line.", goalZh: "站在安全線後。" },
    { npcEn: "Let others get off before boarding.", npcZh: "先讓裡面的人下車再上。", goalEn: "Wait to board.", goalZh: "排隊依序上車。" },
    { npcEn: "Offer your seat to older travelers.", npcZh: "主動把座位讓給長輩。", goalEn: "Share my seat.", goalZh: "主動讓座。" },
    { npcEn: "Check your bag before getting off.", npcZh: "下車前檢查隨身包包。", goalEn: "Do not forget bags.", goalZh: "別忘記隨身包。" },
    { npcEn: "Stop outside the gate when bells ring.", npcZh: "平交道響鈴停在柵欄外。", goalEn: "Stop at the gate.", goalZh: "停在柵欄外面。" },
    { npcEn: "High-speed trains go super fast!", npcZh: "高鐵跑得非常快喔！", goalEn: "Take the fast train.", goalZh: "搭乘高速列車。" },
    { npcEn: "Keep your ticket handy to exit fast.", npcZh: "車票收好出站最快速。", goalEn: "Hold my ticket.", goalZh: "拿好我的車票。" },
    { npcEn: "Riding trains is good for our Earth.", npcZh: "搭火車旅行更愛護地球。", goalEn: "Trains save Earth.", goalZh: "搭火車愛地球。" },
  ],
};

const PRAISE_REPLY_POOL = {
  zh: [
    "哇，打得又快又正確！",
    "太厲害啦，一個字都沒錯！",
    "好棒喔，完全符合呢！",
    "拍拍手～你打字越來越穩囉！",
    "超讚的！送你閃亮金幣！",
    "太順利了吧，給你一個大讚！",
    "打得真仔細，店長超開心！",
    "哇塞，手指像飛一樣快呢！",
    "百分百正確，真是小鎮高手！",
    "太棒了，我們再學一個小知識！",
    "你好認真喔，全部打對啦！",
    "真不錯耶，繼續保持下去！",
    "好流暢喔，我都忍不住拍手了！",
    "厲害厲害，這一題輕鬆過關！",
    "超清楚又正確，很棒喔！",
    "耶！挑戰成功，金幣入袋！",
    "節奏超好，完全沒有錯字耶！",
    "做得太好啦，再聽我說一句！",
  ],
  en: [
    "Awesome typing!",
    "Perfect match! Well done!",
    "Great job, not a single typo!",
    "Wow, super fast and accurate!",
    "High five! Keep it up!",
    "You nailed it!",
    "Wonderful work!",
    "So smooth and careful!",
  ],
};

// 5 級非 AI 嚴格一對一教學配對句庫（L3 直接沿用上面的 PAIRED_EDU_ZH / PAIRED_EDU_EN）
// 中文句長（不含標點）：L1=2~3字、L2=4~6字、L3=7~10字、L4=11~15字、L5=16~22字
const PAIRED_EDU_ZH_TIERS = {
  townhall: {
    1: [
      { npc: "過馬路時，腳下要走哪一條白色條紋才安全？", goal: "斑馬線" },
      { npc: "等大家依序輪流做事，這個好習慣叫什麼？", goal: "排隊" },
      { npc: "不小心撞到別人，記得立刻說哪三個字？", goal: "對不起" },
      { npc: "別人幫忙我們的時候，要大聲說什麼呢？", goal: "謝謝" },
      { npc: "見到老師和長輩，臉上要露出什麼表情？", goal: "微笑" },
      { npc: "每天睡前要把書包整理好，這樣才叫什麼？", goal: "好習慣" },
    ],
    2: [
      { npc: "排隊的時候記得要乖乖站好，不要做什麼？", goal: "排隊不插隊" },
      { npc: "早上進校門看到老師，可以怎麼打招呼呢？", goal: "微笑問好" },
      { npc: "過馬路最安全的地方，大家都怎麼做？", goal: "走斑馬線" },
      { npc: "不小心碰到同學時，先開口說什麼最好？", goal: "說聲對不起" },
      { npc: "答應別人的事情要做到，我們要學會什麼？", goal: "遵守約定" },
    ],
    4: [
      { npc: "過馬路怎麼做才最安全？跟著熊博士唸一次：", goal: "過馬路先停看聽再走斑馬線" },
      { npc: "借別人的東西時，怎麼做才是有禮貌的好孩子？", goal: "借東西先詢問用完立刻歸還" },
      { npc: "每天睡前花幾分鐘整理，隔天上學才會更輕鬆！", goal: "睡前整理書包隔天不會忘記帶" },
      { npc: "離開教室座位時，別忘了幫桌子做這件小事：", goal: "離開座位輕輕把椅子靠回桌下" },
    ],
    5: [
      { npc: "在走廊和樓梯間走路要注意安全，該怎麼做才不會受傷？", goal: "在走廊慢慢走不奔跑，才不會撞到同學受傷！" },
      { npc: "想讓全班都喜歡你，平常要把哪幾個禮貌小習慣記在心裡？", goal: "常常說請謝謝對不起，每個人都會很喜歡你喔！" },
      { npc: "垃圾做好分類很重要，這樣對我們的小鎮有什麼好處呢？", goal: "把垃圾確實分類回收，小鎮廣場才會每天乾淨整潔。" },
    ],
  },
  bakery: {
    1: [
      { npc: "吃東西之前，洗手要記得用什麼才乾淨？", goal: "肥皂" },
      { npc: "每天早上起床後，一定要記得吃哪一餐？", goal: "早餐" },
      { npc: "吃完飯後要保護牙齒，記得拿牙刷做什麼？", goal: "刷牙" },
      { npc: "哪一種白色的飲料富含鈣質，能讓骨頭強壯？", goal: "牛奶" },
      { npc: "比起甜甜的汽水飲料，多喝什麼最健康？", goal: "白開水" },
      { npc: "香噴噴的新鮮蔬果可以補充維生素，比如說？", goal: "蘋果" },
    ],
    2: [
      { npc: "準備吃點心囉！第一步要先做什麼？", goal: "用肥皂洗手" },
      { npc: "上課想更專心有精神，每天都要做到什麼？", goal: "每天吃早餐" },
      { npc: "怕長蛀牙的話，吃完飯記得做這件事：", goal: "飯後要刷牙" },
      { npc: "剛出爐的麵包還熱騰騰，吃之前要怎麼做？", goal: "吹涼再吃" },
      { npc: "食物不小心掉地上了，我們絕對不要怎樣？", goal: "別撿起來吃" },
    ],
    4: [
      { npc: "買包裝好的點心時，可以先翻到後面看什麼？", goal: "買食物前先檢查包裝有效日期" },
      { npc: "怎麼吃東西，肚子才會舒服又好消化呢？", goal: "吃飯要細嚼慢嚥肚子才不會痛" },
      { npc: "喝飲料和白開水哪一個好？一起記住這個觀念：", goal: "多喝白開水少喝飲料牙齒健康" },
      { npc: "夾餐點的時候要記得珍惜，不要浪費喔！", goal: "吃多少就夾多少千萬不浪費食物" },
    ],
    5: [
      { npc: "營養師兔兔提醒大家，怎麼搭配吃麵包才算均衡又健康？", goal: "吃全麥麵包搭配牛奶和蔬菜，營養均衡精神特別好！" },
      { npc: "牛奶打開之後如果一次喝不完，要趕快怎麼保存才不會壞掉？", goal: "喝不完的鮮奶要立刻放回冰箱冷藏，保持新鮮才安全。" },
      { npc: "為什麼不能每天把甜甜的蛋糕和餅乾當作三餐主食呢？", goal: "甜食偶爾吃當點心就好，吃太多容易蛀牙也不夠營養！" },
    ],
  },
  bookshop: {
    1: [
      { npc: "一個句子說完的時候，最後要加上什麼標點？", goal: "句號" },
      { npc: "想問別人問題的時候，句尾要加上什麼符號？", goal: "問號" },
      { npc: "句子寫到一半想稍微停頓，可以用哪個符號？", goal: "逗號" },
      { npc: "遇到不會唸的國字，可以打開什麼工具來查？", goal: "字典" },
      { npc: "看書怕忘記看到哪一頁，可以夾上什麼東西？", goal: "書籤" },
      { npc: "表達很開心或驚訝時，句尾常常用什麼符號？", goal: "驚嘆號" },
    ],
    2: [
      { npc: "寫完一句話的最後，千萬別忘記做什麼？", goal: "加上句號" },
      { npc: "為了保護雙眼，我們應該在怎樣的燈光下看書？", goal: "光線要明亮" },
      { npc: "愛惜書本的好方法，就是不要把書角怎麼樣？", goal: "不亂折書角" },
      { npc: "向圖書館借來的書，到期前記得做什麼？", goal: "準時還書" },
      { npc: "每天寫下開心的小事，這個習慣叫什麼？", goal: "寫生活日記" },
    ],
    4: [
      { npc: "閱讀時為了避免近視，眼睛跟書本要怎麼保持？", goal: "看書眼睛和書本保持一掌距離" },
      { npc: "怎麼做才能讓作文的句子越寫越順暢呢？", goal: "大聲朗讀故事能發現句子順不順" },
      { npc: "想學到更多有趣的新詞語，咕咕博士最推薦什麼？", goal: "每天閱讀十五分鐘學到好多新詞" },
      { npc: "吃飯的時候為什麼不要同時翻閱故事書呢？", goal: "不邊吃飯邊看書才不會弄髒書頁" },
    ],
    5: [
      { npc: "寫作文時懂得用標點符號非常重要，你最常怎麼使用它們？", goal: "句子停頓用逗號，說完加句號，提問題記得加上問號！" },
      { npc: "借來的圖書館故事書，大家輪流閱讀要怎麼愛護才對呢？", goal: "用書籤記頁碼不折書角，還要記得在期限內準時歸還。" },
      { npc: "每天花一點時間寫日記有什麼魔法？跟咕咕博士一起練習：", goal: "每天寫日記記下開心事，寫作一定越寫越棒！" },
    ],
  },
  market: {
    1: [
      { npc: "買東西的時候，店員找回來的錢叫什麼？", goal: "找零" },
      { npc: "自己帶去裝東西、減少塑膠袋的是什麼袋子？", goal: "環保袋" },
      { npc: "把用不到的零用錢存進撲滿，這個動作叫？", goal: "存錢" },
      { npc: "買東西付完錢後，店員通常會給我們什麼紙張？", goal: "發票" },
      { npc: "記下每天花了多少錢的好習慣叫做什麼？", goal: "記帳" },
      { npc: "進市集買東西前，寫好要買的東西叫什麼？", goal: "清單" },
    ],
    2: [
      { npc: "買東西前，要先分清楚哪兩件事呢？", goal: "需要和想要" },
      { npc: "出門去超市買東西，記得自己多帶什麼？", goal: "自備環保袋" },
      { npc: "十個一元的硬幣加起來，總共等於多少元？", goal: "等於十元" },
      { npc: "老闆找錢給我們之後，一定要當場做什麼？", goal: "把錢數清楚" },
      { npc: "買完東西離開櫃台前，有禮貌的孩子會說？", goal: "謝謝老闆" },
    ],
    4: [
      { npc: "算術小挑戰：付五十元買三十元，該找回多少？", goal: "付五十元買三十元要找二十元" },
      { npc: "想存下零用錢買真正想要的東西，要先怎麼做？", goal: "把剩餘的零用錢存起來實現目標" },
      { npc: "市集裡人很多很熱鬧，跟家人同行要記得什麼？", goal: "人多時緊緊跟著家人千萬別走散" },
      { npc: "如果打折的特價商品家裡根本用不到，怎麼辦？", goal: "家裡用不到的東西不買最省錢" },
    ],
    5: [
      { npc: "聰明小消費者在買東西之前，都會先在心裡問自己什麼問題？", goal: "買東西前先想想是需要還是想要，再決定要不要花錢！" },
      { npc: "拿到統一發票的時候不要隨便揉掉，收起來有哪兩個好處？", goal: "拿到發票要收好，可以記帳也能參加兌獎喔。" },
      { npc: "家裡的玩具或文具不小心壞掉了，我們可以怎麼愛惜它？", goal: "珍惜擁有的物品，壞了先試著修理別立刻丟。" },
    ],
  },
  postoffice: {
    1: [
      { npc: "寄信前要貼在信封右上角的小紙片叫什麼？", goal: "郵票" },
      { npc: "寄信的時候，要把卡片放進哪一種紙袋裡？", goal: "信封" },
      { npc: "每天穿著制服辛苦送信給大家的人叫什麼？", goal: "郵差" },
      { npc: "不用裝進信封、可以直接寄出的卡片叫什麼？", goal: "明信片" },
      { npc: "信封上除了名字，還一定要寫清楚哪兩字？", goal: "地址" },
      { npc: "包裝比較重或比較大的東西寄出去，叫什麼？", goal: "包裹" },
    ],
    2: [
      { npc: "標準貼法中，郵票應該貼在信封哪裡？", goal: "貼在右上角" },
      { npc: "普通信件要記得投進哪個顏色的郵筒裡？", goal: "綠色郵筒" },
      { npc: "限時專送信件要投進哪個顏色的郵筒呢？", goal: "紅色郵筒" },
      { npc: "寄容易摔破的禮物，要用什麼包起來保護？", goal: "包好泡泡紙" },
      { npc: "卡片裝進信封後，封口一定要怎麼處理？", goal: "把封口黏緊" },
    ],
    4: [
      { npc: "在信封的左下角要寫上誰的名字，方便退信？", goal: "寄件人名字地址要寫在左下角" },
      { npc: "寫好地址準備寄出前，最保險的小動作是什麼？", goal: "寄信前再檢查一次地址避免寄錯" },
      { npc: "要寄給住在國外的好朋友，信封上要怎麼寫？", goal: "寄國外信件要貼國際郵票寫英文" },
      { npc: "寄比較重的包裹前，郵局會先做哪個步驟算錢？", goal: "較重的包裹要先秤重才知道郵資" },
    ],
    5: [
      { npc: "寫一封暖心的小信寄給好朋友，完整的信封準備工作有哪些？", goal: "信封寫清地址郵遞區號，右上貼郵票黏封口！" },
      { npc: "赤尾郵差每天不管是大太陽還是下雨，都會幫忙做什麼事？", goal: "郵差晴天雨天都送信，我們要好好謝謝他。" },
      { npc: "用別人的名字亂寫惡作劇信件好不好？一起把觀念打出來：", goal: "不可冒用別人的名字寫惡作劇信，要誠實喔。" },
    ],
  },
  gazebo: {
    1: [
      { npc: "覺得生氣或緊張時，慢慢吸氣再吐氣叫做？", goal: "深呼吸" },
      { npc: "每天流一點汗動一動身體，這個習慣叫做？", goal: "運動" },
      { npc: "天氣變冷吹到風，出門要記得多穿哪件衣服？", goal: "外套" },
      { npc: "看螢幕一段時間後，要讓眼睛稍微怎麼樣？", goal: "休息" },
      { npc: "敲鍵盤之前把什麼剪短，打字手指最舒服？", goal: "指甲" },
      { npc: "每天晚上不要熬夜，早點睡覺隔天很有？", goal: "精神" },
    ],
    2: [
      { npc: "想讓身體長高又強壯，每天都要保持什麼？", goal: "早睡又早起" },
      { npc: "坐在電腦前打字的時候，背要怎麼擺才健康？", goal: "坐姿要挺直" },
      { npc: "眼睛盯著螢幕累了，要抬頭看哪裡放鬆一下？", goal: "看看遠方" },
      { npc: "打字打久了手痠時，記得停下來做什麼？", goal: "伸展一下手" },
      { npc: "心裡覺得難過不開心，可以找誰說一說呢？", goal: "找老師聊聊" },
    ],
    4: [
      { npc: "護眼小口訣：用眼三十分鐘之後該怎麼辦？", goal: "用眼三十分鐘記得休息看遠方" },
      { npc: "睡前為什麼不要一直滑手機或看平板電腦呢？", goal: "睡前不滑平板大腦才能好好休息" },
      { npc: "練打字的時候不用一直低頭看鍵盤，該怎麼練？", goal: "慢慢熟悉按鍵位置打字會更流暢" },
      { npc: "和好朋友不小心吵架了，怎麼做最勇敢又帥氣？", goal: "願意先道歉和好就是最勇敢的人" },
    ],
    5: [
      { npc: "每天坐在電腦前練習打字，花茶團子教你最棒的護身姿勢：", goal: "打字時肩膀放鬆、坐姿挺直，記得伸展手臂！" },
      { npc: "如果今天遇到讓人緊張或生氣的事情，怎麼讓心情平靜下來？", goal: "緊張或生氣時慢慢深呼吸三次，心情會舒服。" },
      { npc: "有一個超溫暖的睡前小練習，能讓心裡天天充滿幸福感喔！", goal: "每天寫下一件感謝的小事，心裡就會很溫暖。" },
    ],
  },
  fountain: {
    1: [
      { npc: "出門自己帶去裝水喝、少用塑膠杯的是什麼？", goal: "水壺" },
      { npc: "離開沒有人的房間時，記得隨手做什麼省電？", goal: "關燈" },
      { npc: "寶特瓶和舊紙張不能亂丟，要做好哪件事？", goal: "回收" },
      { npc: "我們要好好愛護大樹，因為它會遮太陽和？", goal: "吹涼風" },
      { npc: "看到路邊開得漂亮的小花，用什麼看就好？", goal: "眼睛" },
      { npc: "每天多喝水可以幫助身體健康，但要喝慢點別？", goal: "嗆到" },
    ],
    2: [
      { npc: "為了守護池塘裡的小魚，絕對不能做什麼？", goal: "不亂丟垃圾" },
      { npc: "刷牙時想省水，可以先用什麼把水裝起來？", goal: "用漱口杯" },
      { npc: "吃飯少用免洗筷，自己準備什麼最環保呢？", goal: "自備環保筷" },
      { npc: "用完電器跟離開教室時，大家都要養成什麼？", goal: "隨手關電源" },
      { npc: "天氣熱流了很多汗，要慢慢補充什麼東西？", goal: "多補充水分" },
    ],
    4: [
      { npc: "用過的廢電池非常污染土地，要丟去哪裡呢？", goal: "廢電池要送到專用的回收箱裡" },
      { npc: "下雨天的雨水還有洗米水，我們可以拿來做什麼？", goal: "把雨水和洗米水收集起來澆花" },
      { npc: "想要減少砍伐大樹保護森林，紙張可以怎麼用？", goal: "回收紙張雙面使用愛護大森林" },
      { npc: "看到公園盛開的小花朵，應該怎麼欣賞才對？", goal: "漂亮的小花用眼睛欣賞不亂摘" },
    ],
    5: [
      { npc: "愛護水資源從日常生活開始，墨寶狸問你刷牙怎麼做最省水？", goal: "刷牙先用漱口杯裝水，不讓水一直流最省水！" },
      { npc: "出門郊遊或上學的時候，怎麼減少塑膠垃圾一起保護地球呢？", goal: "出門自備水壺和環保餐具，讓地球更乾淨！" },
      { npc: "大樹是我們小鎮的好朋友，為什麼大家都應該要好好愛護它？", goal: "大樹會幫忙遮擋太陽，還能製造新鮮空氣喔！" },
    ],
  },
  farm: {
    1: [
      { npc: "我們每天吃的白飯，是農夫辛苦種出的什麼？", goal: "米飯" },
      { npc: "植物想健康長大，需要水、空氣還有什麼？", goal: "陽光" },
      { npc: "會鑽進泥土裡幫忙翻土透氣的小幫手是誰？", goal: "蚯蚓" },
      { npc: "一邊採花蜜一邊幫忙花朵傳粉的小昆蟲是？", goal: "蜜蜂" },
      { npc: "會幫忙吃掉害蟲保護葉子的小衛兵是誰？", goal: "瓢蟲" },
      { npc: "磨成麵粉後可以拿去烤香香麵包的作物是？", goal: "小麥" },
    ],
    2: [
      { npc: "農夫種田很辛苦，盛到碗裡的飯要怎樣？", goal: "每粒都吃光" },
      { npc: "田裡風車轉動使用的環保能源是什麼力量？", goal: "乾淨的風力" },
      { npc: "剛摘下來的蔬菜，下鍋煮之前一定要先做？", goal: "先清洗乾淨" },
      { npc: "草莓長得紅通通又香甜的時候，要怎麼採？", goal: "輕輕摘下來" },
      { npc: "怎麼看出植物口渴了需要趕快幫忙澆水？", goal: "看葉子顏色" },
    ],
    4: [
      { npc: "大自然有自己的季節節奏，春天和秋天各做什麼？", goal: "春天播種秋天收割大自然真神奇" },
      { npc: "田裡的玉米長出長長的鬚鬚，代表什麼好消息？", goal: "玉米鬚長出來代表快要成熟了" },
      { npc: "在小鎮農田裡收成的新鮮作物，有哪兩種用法？", goal: "收成作物可以吃掉補能量或賣錢" },
      { npc: "小麥收成磨成麵粉後，會送到鎮上哪間店呢？", goal: "小麥磨成麵粉送去麵包店烤麵包" },
    ],
    5: [
      { npc: "每一碗香噴噴的白飯都得來不易，柴柴農夫想提醒大家什麼？", goal: "每粒米都是農夫辛苦種出來的，要吃光光喔！" },
      { npc: "農田裡有很多可愛的小生物會幫忙，你還記得牠們的功勞嗎？", goal: "蚯蚓鬆土透氣，蜜蜂傳粉，瓢蟲保護葉子。" },
      { npc: "種作物要靠什麼魔法才會健康成長？一起跟著農夫唸一遍：", goal: "植物需要陽光空氣和水，細心照顧才會長大。" },
    ],
  },
  station: {
    1: [
      { npc: "搭火車出發之前，必須先去櫃台買什麼東西？", goal: "車票" },
      { npc: "台灣速度最快、像閃電一樣穿梭各地的是？", goal: "高鐵" },
      { npc: "等待火車進站時，我們要站在哪個地方排隊？", goal: "月台" },
      { npc: "火車要經過馬路時，會放下來的安全擋桿叫？", goal: "柵欄" },
      { npc: "看到老爺爺和老奶奶上車，可以主動做什麼？", goal: "讓座" },
      { npc: "離開座位下車前，別忘了回頭檢查什麼？", goal: "包包" },
    ],
    2: [
      { npc: "在月台等火車時，要乖乖站在哪一條線後？", goal: "黃色安全線" },
      { npc: "火車門打開囉！上下車記得要遵守什麼順序？", goal: "先下後上車" },
      { npc: "在安靜的車廂裡聊天，聲音要保持怎麼樣？", goal: "輕聲細語說" },
      { npc: "聽到平交道噹噹聲響起時，我們一定要怎樣？", goal: "停在柵欄外" },
      { npc: "為了不撞到旁邊乘客，搭車時背包要背哪？", goal: "背包背前面" },
    ],
    4: [
      { npc: "比較高鐵和區間車，速度跟停站有什麼不一樣？", goal: "高鐵速度最快區間車停站比較多" },
      { npc: "上下火車的時候，腳下要特別注意哪個小危險？", goal: "上下車低頭小心月台和車廂空隙" },
      { npc: "出站驗票才不會手忙腳亂，車票該怎麼保管？", goal: "把車票收在好拿的地方出站好驗" },
      { npc: "為什麼說多多搭乘火車旅行對地球很有幫助？", goal: "搭火車可以減少開車更愛護地球" },
    ],
    5: [
      { npc: "火車關門前會響起嘟嘟警告聲，喵喵站長要大家遵守什麼？", goal: "車門要關上響起嘟嘟聲時，千萬別衝進去喔！" },
      { npc: "準備下車的時候，別忘了先回頭確認哪件最重要的事情？", goal: "下車前檢查自己的包包和水壺，別忘了帶走。" },
      { npc: "當一名有禮貌的小旅客，在月台和車廂裡都要怎麼做呢？", goal: "月台排隊先下後上，進車廂主動讓座給長輩！" },
    ],
  },
};

// 英文句長（以空白分隔詞數）：L1=1詞、L2=2詞、L3=3~4詞、L4=5~6詞、L5=7~9詞（<=48字元）
const PAIRED_EDU_EN_TIERS = {
  townhall: {
    1: [
      { npcEn: "When someone helps you, what polite word do you say?", npcZh: "別人幫你時要說哪個禮貌詞？", goalEn: "Thanks", goalZh: "謝謝" },
      { npcEn: "Show a warm expression when greeting your teacher!", npcZh: "跟老師打招呼時露出什麼表情？", goalEn: "Smile", goalZh: "微笑" },
      { npcEn: "If you bump a friend, what word comes first?", npcZh: "不小心撞到朋友要先說什麼？", goalEn: "Sorry", goalZh: "對不起" },
      { npcEn: "Keep your classroom calm with a gentle voice!", npcZh: "用輕柔的聲音讓教室保持什麼？", goalEn: "Quiet", goalZh: "安靜" },
      { npcEn: "What keeps our plaza shining every single day?", npcZh: "保持廣場閃亮亮要做到什麼？", goalEn: "Clean", goalZh: "乾淨" },
    ],
    2: [
      { npcEn: "Always wait your turn in the hall!", npcZh: "在走廊要乖乖排好隊喔！", goalEn: "Line up", goalZh: "排隊站好" },
      { npcEn: "Say hello to your teachers nicely!", npcZh: "有禮貌地跟老師問好！", goalEn: "Say hello", goalZh: "說聲哈囉" },
      { npcEn: "Help a friend who needs a hand.", npcZh: "伸手幫助需要的朋友。", goalEn: "Be kind", goalZh: "保持友善" },
      { npcEn: "Check your bag before sleeping tonight.", npcZh: "睡前檢查一下自己的書包。", goalEn: "Pack bag", goalZh: "整理書包" },
    ],
    4: [
      { npcEn: "Cross the road the safest way!", npcZh: "用最安全的方式過馬路！", goalEn: "Look left and right first.", goalZh: "先看左邊再看右邊。" },
      { npcEn: "Put chairs back after standing up.", npcZh: "離開座位記得把椅子靠好。", goalEn: "Push your chair under the desk.", goalZh: "把椅子推進桌子下。" },
      { npcEn: "Good habits keep our school tidy.", npcZh: "好習慣讓學校乾淨整齊。", goalEn: "Put trash in the right bin.", goalZh: "把垃圾丟進正確桶。" },
    ],
    5: [
      { npcEn: "What should we do before playing games?", npcZh: "開始玩遊戲之前要先做什麼呢？", goalEn: "Finish homework first, then play happy games.", goalZh: "先完成功課，再開心玩遊戲。" },
      { npcEn: "Share three magic polite words we love!", npcZh: "說說三個大家最愛的禮貌魔法詞！", goalEn: "Always say please, thank you, and sorry nicely.", goalZh: "常說請、謝謝、對不起。" },
    ],
  },
  bakery: {
    1: [
      { npcEn: "What white drink makes your bones strong?", npcZh: "哪種白色飲料讓骨頭更強壯？", goalEn: "Milk", goalZh: "牛奶" },
      { npcEn: "What do you use to wash dirty hands?", npcZh: "洗手要用什麼才能洗乾淨？", goalEn: "Soap", goalZh: "肥皂" },
      { npcEn: "Which drink is healthier than sweet soda?", npcZh: "什麼飲料比汽水更健康？", goalEn: "Water", goalZh: "白開水" },
      { npcEn: "Our bakery smells wonderful with fresh baked...?", npcZh: "麵包店剛烤好香噴噴的是什麼？", goalEn: "Bread", goalZh: "麵包" },
      { npcEn: "Name a sweet healthy red fruit!", npcZh: "說出一種香甜健康的水果！", goalEn: "Apple", goalZh: "蘋果" },
    ],
    2: [
      { npcEn: "Clean your hands before every meal!", npcZh: "吃每餐前先把手洗乾淨！", goalEn: "Wash hands", goalZh: "把手洗淨" },
      { npcEn: "Stay hydrated with healthy drinks today.", npcZh: "今天記得多補充健康水分。", goalEn: "Drink water", goalZh: "多喝開水" },
      { npcEn: "Take care of your smile after meals.", npcZh: "吃完飯記得照顧你的牙齒。", goalEn: "Brush teeth", goalZh: "記得刷牙" },
      { npcEn: "Hot bread fresh from the oven!", npcZh: "剛出爐的麵包還很燙喔！", goalEn: "Blow gently", goalZh: "輕輕吹涼" },
    ],
    4: [
      { npcEn: "Morning meals give you great focus!", npcZh: "早餐能讓你上課更專心！", goalEn: "Eat breakfast every single morning.", goalZh: "每天早上都吃早餐。" },
      { npcEn: "Do not eat food from the floor.", npcZh: "掉地上的食物不要撿起來吃。", goalEn: "Keep your food clean and safe.", goalZh: "保持食物乾淨安全。" },
      { npcEn: "Check the box before you buy snacks!", npcZh: "買點心前先檢查包裝喔！", goalEn: "Check the date on the box.", goalZh: "檢查盒子上的日期。" },
    ],
    5: [
      { npcEn: "How do we keep teeth happy and healthy?", npcZh: "怎麼做能讓牙齒天天健康？", goalEn: "Drink more water and brush teeth after meals.", goalZh: "多喝水並在飯後刷牙。" },
      { npcEn: "What is the best rule for yummy food?", npcZh: "享用美味餐點最好的原則是？", goalEn: "Take only what you eat and never waste.", goalZh: "吃多少拿多少不浪費。" },
    ],
  },
  bookshop: {
    1: [
      { npcEn: "What do you read to learn new stories?", npcZh: "你想學新故事可以讀什麼？", goalEn: "Book", goalZh: "書本" },
      { npcEn: "Turn on this so reading won't hurt eyes!", npcZh: "打開什麼看書眼睛才不累？", goalEn: "Light", goalZh: "燈光" },
      { npcEn: "Hold your page nicely with a flat...?", npcZh: "用什麼記住讀到哪一頁？", goalEn: "Bookmark", goalZh: "書籤" },
      { npcEn: "Write down your happy day in a...?", npcZh: "把開心的一天寫在哪裡？", goalEn: "Diary", goalZh: "日記" },
      { npcEn: "Read out loud to practice your clear...?", npcZh: "大聲朗讀能練習清楚的什麼？", goalEn: "Voice", goalZh: "聲音" },
    ],
    2: [
      { npcEn: "Reading opens a magical new world!", npcZh: "閱讀會打開神奇新世界！", goalEn: "Read daily", goalZh: "每天閱讀" },
      { npcEn: "Do not fold the paper corners!", npcZh: "不要把書頁角落折起來！", goalEn: "Save page", goalZh: "夾好書頁" },
      { npcEn: "Keep books clean during dinner time.", npcZh: "吃飯時間要保護書本乾淨。", goalEn: "No eating", goalZh: "別邊吃邊看" },
      { npcEn: "Finish your sentence clearly with this.", npcZh: "用這個好好結束你的句子。", goalEn: "Add period", goalZh: "加上句號" },
    ],
    4: [
      { npcEn: "Keep a safe distance while reading!", npcZh: "閱讀時保持安全距離喔！", goalEn: "Sit straight with bright reading light.", goalZh: "坐姿端正光線明亮。" },
      { npcEn: "Library books belong to every student.", npcZh: "圖書館的書屬於全校同學。", goalEn: "Return library books right on time.", goalZh: "準時歸還圖書館書。" },
      { npcEn: "Sharing makes stories twice as fun!", npcZh: "分享讓故事變得雙倍有趣！", goalEn: "Share your favorite book with friends.", goalZh: "跟朋友分享好書。" },
    ],
    5: [
      { npcEn: "How can we write better stories every week?", npcZh: "怎麼做能每週作文越寫越好？", goalEn: "Read fifteen minutes a day and keep writing.", goalZh: "每天閱讀十五分鐘並持續寫作。" },
      { npcEn: "How should we treat borrowed school books?", npcZh: "我們應該怎麼對待借來的書？", goalEn: "Use a bookmark and never fold book corners.", goalZh: "用書籤而且不亂折書角。" },
    ],
  },
  market: {
    1: [
      { npcEn: "What shiny round money goes into your bank?", npcZh: "存進撲滿閃亮亮圓圓的是？", goalEn: "Coin", goalZh: "硬幣" },
      { npcEn: "Keep extra money safe for later. That is to...?", npcZh: "把多餘零錢存起來叫什麼？", goalEn: "Save", goalZh: "存錢" },
      { npcEn: "Write what to buy on a short...?", npcZh: "把要買的東西寫在哪裡？", goalEn: "List", goalZh: "清單" },
      { npcEn: "Bring your own cloth shopping...?", npcZh: "買東西自己帶什麼最環保？", goalEn: "Bag", goalZh: "購物袋" },
      { npcEn: "Before buying, check the number on the...?", npcZh: "買之前先確認什麼數字？", goalEn: "Price", goalZh: "價格" },
    ],
    2: [
      { npcEn: "Do not leave coins behind by mistake!", npcZh: "別忘記拿回自己的零錢喔！", goalEn: "Count change", goalZh: "數清找零" },
      { npcEn: "Protect Earth by using less plastic.", npcZh: "少用塑膠袋一起保護地球。", goalEn: "Bring bag", goalZh: "自備提袋" },
      { npcEn: "Save a little from every single week.", npcZh: "每個星期存下一點零用錢。", goalEn: "Save coins", goalZh: "存下硬幣" },
      { npcEn: "Think first before buying extra toys.", npcZh: "買新玩具之前先想清楚。", goalEn: "Shop smart", goalZh: "聰明購物" },
    ],
    4: [
      { npcEn: "Smart shoppers ask one key question:", npcZh: "聰明消費者會先問一個問題：", goalEn: "Is it a need or want?", goalZh: "這是需要還是想要？" },
      { npcEn: "Always stay close in busy markets!", npcZh: "人多的市集一定要跟緊家人！", goalEn: "Stay close to your family here.", goalZh: "在這裡緊跟家人。" },
      { npcEn: "Old things can still work great!", npcZh: "舊東西還是很好用的喔！", goalEn: "Fix broken toys before buying new.", goalZh: "壞玩具先修再買新。" },
    ],
    5: [
      { npcEn: "What helps us spend our pocket money wisely?", npcZh: "什麼方法能幫我們聰明花錢？", goalEn: "Write a list and count your change carefully.", goalZh: "先寫清單並仔細數清找零。" },
      { npcEn: "How do smart shoppers help keep Earth green?", npcZh: "聰明購物也能保護地球喔：", goalEn: "Bring your own bag and buy only needs.", goalZh: "自備購物袋且只買需要的。" },
    ],
  },
  postoffice: {
    1: [
      { npcEn: "Stick this little square on the top right!", npcZh: "貼在信封右上角的是什麼？", goalEn: "Stamp", goalZh: "郵票" },
      { npcEn: "What friendly message travels in an envelope?", npcZh: "裝進信封寄出去的是什麼？", goalEn: "Letter", goalZh: "信件" },
      { npcEn: "Write where the letter should go:", npcZh: "信件要寄到哪裡叫做什麼？", goalEn: "Address", goalZh: "地址" },
      { npcEn: "Send a flat picture card without an envelope!", npcZh: "不用裝信封的卡片是什麼？", goalEn: "Card", goalZh: "卡片" },
      { npcEn: "Who brings letters in sun and rain?", npcZh: "晴天雨天都送信的是誰？", goalEn: "Postman", goalZh: "郵差" },
    ],
    2: [
      { npcEn: "Write your friend's cheer-up message today!", npcZh: "寫一封加油小信給好朋友！", goalEn: "Send love", goalZh: "傳遞關心" },
      { npcEn: "Put the card securely inside before mailing.", npcZh: "寄出前把封口黏緊才安全。", goalEn: "Seal tight", goalZh: "黏緊封口" },
      { npcEn: "Check every number before dropping in.", npcZh: "投遞前仔細檢查每個數字。", goalEn: "Zip code", goalZh: "郵遞區號" },
      { npcEn: "Say something warm to our delivery hero!", npcZh: "跟辛苦送信的郵差道謝吧！", goalEn: "Thank him", goalZh: "謝謝他" },
    ],
    4: [
      { npcEn: "Where does the stamp always go?", npcZh: "郵票應該貼在信封哪裡呢？", goalEn: "Stick the stamp on top right.", goalZh: "郵票貼在右上角。" },
      { npcEn: "Protect fragile gifts inside the box!", npcZh: "箱子裡的易碎禮物要保護好！", goalEn: "Wrap gifts with soft bubble wrap.", goalZh: "用泡泡紙包好禮物。" },
      { npcEn: "Double-check before dropping your mail!", npcZh: "把信投進郵筒前再檢查一次！", goalEn: "Check the address before you mail.", goalZh: "寄信前再檢查地址。" },
    ],
    5: [
      { npcEn: "How do we send a letter safely to friends?", npcZh: "怎麼樣才能安全寄信給朋友？", goalEn: "Write the address clearly and add a stamp.", goalZh: "寫清楚地址並貼上郵票。" },
      { npcEn: "Remember to appreciate our hardworking postmen!", npcZh: "別忘記感謝辛苦的郵差先生：", goalEn: "Thank the postman who works in every weather.", goalZh: "感謝風雨無阻工作的郵差。" },
    ],
  },
  gazebo: {
    1: [
      { npcEn: "When tired from screens, what should eyes do?", npcZh: "盯螢幕累了眼睛需要什麼？", goalEn: "Rest", goalZh: "休息" },
      { npcEn: "Put on this when the chilly wind blows!", npcZh: "風冷冷的時候要穿上什麼？", goalEn: "Coat", goalZh: "外套" },
      { npcEn: "Move your body every day to stay strong!", npcZh: "每天動一動身體會更？", goalEn: "Play", goalZh: "玩樂運動" },
      { npcEn: "Go to bed early so you feel fresh and...?", npcZh: "早睡隔天會覺得很有精神又？", goalEn: "Happy", goalZh: "開心" },
      { npcEn: "Inhale slowly when you feel nervous!", npcZh: "緊張時慢慢把空氣吸進去叫？", goalEn: "Breathe", goalZh: "深呼吸" },
    ],
    2: [
      { npcEn: "Give your tired eyes a nice view!", npcZh: "讓疲累的眼睛看看風景！", goalEn: "Look far", goalZh: "看看遠方" },
      { npcEn: "Good posture keeps your back comfy.", npcZh: "好坐姿讓背脊更舒服喔。", goalEn: "Sit tall", goalZh: "挺直坐好" },
      { npcEn: "Rest early tonight for great tomorrow energy.", npcZh: "今晚早點睡明天元氣滿滿。", goalEn: "Sleep well", goalZh: "睡得香甜" },
      { npcEn: "Loosen up your wrists after typing!", npcZh: "打字後放鬆一下你的手腕！", goalEn: "Stretch arms", goalZh: "伸展手臂" },
    ],
    4: [
      { npcEn: "Take a break from screens regularly!", npcZh: "要定期讓眼睛離開螢幕休息！", goalEn: "Rest eyes after thirty minutes now.", goalZh: "滿三十分鐘休息眼睛。" },
      { npcEn: "Feeling upset? Try this calming trick:", npcZh: "心情不好時試試放鬆魔法：", goalEn: "Take three slow and deep breaths.", goalZh: "慢慢地做三次深呼吸。" },
      { npcEn: "Keep nails neat for comfortable typing.", npcZh: "指甲剪整齊打字才舒服。", goalEn: "Keep nails short for easy typing.", goalZh: "指甲剪短方便打字。" },
    ],
    5: [
      { npcEn: "What keeps our eyes and back healthy while typing?", npcZh: "打字時怎麼保護眼睛跟背脊？", goalEn: "Sit up straight and rest your eyes often.", goalZh: "坐姿挺直而且常讓眼睛休息。" },
      { npcEn: "What helps us make up after a little fight?", npcZh: "小吵架後怎麼做最勇敢？", goalEn: "Say sorry first so good friends stay close.", goalZh: "先道歉能讓好朋友更要好。" },
    ],
  },
  fountain: {
    1: [
      { npcEn: "Who lives happily inside our clean fountain?", npcZh: "誰開心地住在乾淨的池塘裡？", goalEn: "Fish", goalZh: "小魚" },
      { npcEn: "Big green friends give us cool shade!", npcZh: "給我們樹蔭的綠色好朋友是？", goalEn: "Tree", goalZh: "大樹" },
      { npcEn: "Just admire pretty blossoms with your eyes!", npcZh: "漂亮的花朵用眼睛欣賞就好：", goalEn: "Flower", goalZh: "花朵" },
      { npcEn: "Sort plastic bottles and paper properly to...?", npcZh: "分類寶特瓶和紙張叫做什麼？", goalEn: "Recycle", goalZh: "回收" },
      { npcEn: "We live on this lovely blue planet!", npcZh: "我們住在美麗的藍色星球是？", goalEn: "Earth", goalZh: "地球" },
    ],
    2: [
      { npcEn: "Do not waste water when brushing teeth!", npcZh: "刷牙的時候別浪費水喔！", goalEn: "Save water", goalZh: "節約用水" },
      { npcEn: "Leave no mess when you leave a room.", npcZh: "離開房間記得隨手關燈。", goalEn: "Lights off", goalZh: "隨手關燈" },
      { npcEn: "Keep parks sparkling for little animals.", npcZh: "讓公園保持整潔保護小動物。", goalEn: "No trash", goalZh: "不亂丟垃圾" },
      { npcEn: "Reuse paper on both front and back.", npcZh: "紙張正反兩面都能再利用。", goalEn: "Love trees", goalZh: "愛護大樹" },
    ],
    4: [
      { npcEn: "Keep our clean fountain safe for fish!", npcZh: "守護乾淨的水池給小魚住！", goalEn: "Never drop trash into clean water.", goalZh: "別把垃圾丟進水池。" },
      { npcEn: "Save water with one simple brushing habit:", npcZh: "刷牙時一個簡單省水好習慣：", goalEn: "Use a cup while brushing teeth.", goalZh: "刷牙用漱口杯省水。" },
      { npcEn: "Show kindness to our bright park plants!", npcZh: "溫柔對待公園裡的花草喔！", goalEn: "Look at flowers, do not pick.", goalZh: "花用看的不要摘。" },
    ],
    5: [
      { npcEn: "Tell Ink Fox how you save water and power!", npcZh: "告訴墨寶狸你怎麼省水省電！", goalEn: "Turn off lights and save water every day.", goalZh: "每天隨手關燈又節約用水。" },
      { npcEn: "Why should we care for big leafy trees?", npcZh: "為什麼要好好愛護大樹呢？", goalEn: "Big trees give cool shade and fresh air.", goalZh: "大樹給我們樹蔭與新鮮空氣。" },
    ],
  },
  farm: {
    1: [
      { npcEn: "What yellow warmth helps crops grow tall?", npcZh: "哪種溫暖光芒幫作物長大？", goalEn: "Sun", goalZh: "陽光" },
      { npcEn: "What drops from clouds to feed young plants?", npcZh: "雲朵掉下來餵植物的是？", goalEn: "Rain", goalZh: "雨水" },
      { npcEn: "What tiny striped bug helps flowers bloom?", npcZh: "幫忙花朵傳粉的小昆蟲是？", goalEn: "Bee", goalZh: "蜜蜂" },
      { npcEn: "We plant this tiny start in soft soil!", npcZh: "我們把什麼種進鬆軟泥土？", goalEn: "Seed", goalZh: "種子" },
      { npcEn: "What grain do farmers turn into warm bread?", npcZh: "哪種作物能磨粉烤成麵包？", goalEn: "Wheat", goalZh: "小麥" },
    ],
    2: [
      { npcEn: "Give young sprouts a sip every day!", npcZh: "每天幫小嫩芽澆點水喔！", goalEn: "Water crops", goalZh: "幫作物澆水" },
      { npcEn: "Finish all the rice inside your bowl.", npcZh: "把碗裡的白飯全部吃光光。", goalEn: "Zero waste", goalZh: "零浪費" },
      { npcEn: "Wash fresh veggies before dinner prep.", npcZh: "煮晚餐前把新鮮蔬菜洗淨。", goalEn: "Wash veggies", goalZh: "洗淨蔬菜" },
      { npcEn: "Thank the hardworking people growing food!", npcZh: "謝謝辛苦種食物的農夫們！", goalEn: "Thank farmer", goalZh: "謝謝農夫" },
    ],
    4: [
      { npcEn: "Name what every growing plant loves best:", npcZh: "植物健康長大最需要什麼：", goalEn: "Plants need sun, air, and water.", goalZh: "植物需要陽光空氣水。" },
      { npcEn: "Little bugs help keep our farm healthy!", npcZh: "小昆蟲幫忙讓農田更健康！", goalEn: "Bees help bright flowers make fruit.", goalZh: "蜜蜂幫花朵結果實。" },
      { npcEn: "Green energy spins our tall farm mill.", npcZh: "環保能源讓高大的風車轉動。", goalEn: "Clean wind turns the farm windmill.", goalZh: "乾淨風力轉動風車。" },
    ],
    5: [
      { npcEn: "Why do farmers work so early every morning?", npcZh: "為什麼農夫每天都早起工作？", goalEn: "Farmers work early so we have fresh food.", goalZh: "農夫早起讓大家有新鮮食物。" },
      { npcEn: "How do tiny earthworms help our farm soil?", npcZh: "小小蚯蚓怎麼幫農田泥土呢？", goalEn: "Earthworms dig softly to keep soil healthy.", goalZh: "蚯蚓鬆土讓泥土更健康。" },
    ],
  },
  station: {
    1: [
      { npcEn: "Buy this paper pass before hopping on board!", npcZh: "上火車前先買哪張通行證？", goalEn: "Ticket", goalZh: "車票" },
      { npcEn: "What long vehicle glides fast on iron rails?", npcZh: "在鐵軌上跑得長長快快的是？", goalEn: "Train", goalZh: "火車" },
      { npcEn: "Never forget your backpack when leaving!", npcZh: "下車別忘記帶走你的什麼？", goalEn: "Bag", goalZh: "包包" },
      { npcEn: "Offer this kindly to grandpa or grandma!", npcZh: "主動讓給長輩的是什麼？", goalEn: "Seat", goalZh: "座位" },
      { npcEn: "Wait here nicely behind the yellow line!", npcZh: "站在哪條線後面等火車？", goalEn: "Line", goalZh: "安全線" },
    ],
    2: [
      { npcEn: "Let arriving riders step out first!", npcZh: "先讓到站的乘客下車再上！", goalEn: "Wait nicely", goalZh: "乖乖等待" },
      { npcEn: "Hold your pass ready for the exit gate.", npcZh: "準備好車票方便通過閘門。", goalEn: "Show ticket", goalZh: "出示車票" },
      { npcEn: "Stop when the crossing bells go ding-ding!", npcZh: "聽到平交道噹噹聲快停下！", goalEn: "Stop safely", goalZh: "安全停下" },
      { npcEn: "Keep backpacks close in front of you.", npcZh: "把背包背在前面更安全喔。", goalEn: "Check bags", goalZh: "檢查隨身包" },
    ],
    4: [
      { npcEn: "Keep our platform safe for every rider!", npcZh: "一起守護月台上每個乘客！", goalEn: "Stand behind the yellow safety line.", goalZh: "站在黃色安全線後。" },
      { npcEn: "Do not rush when warning bells ring!", npcZh: "聽到關門警鈴千萬別衝！", goalEn: "Do not run into closing doors.", goalZh: "別衝進快關的車門。" },
      { npcEn: "Be a kind young traveler on trains!", npcZh: "當個有禮貌的搭車小旅客！", goalEn: "Offer your seat to older riders.", goalZh: "主動讓座給長輩。" },
    ],
    5: [
      { npcEn: "What good habit should you do before leaving?", npcZh: "下車離開前應該記得做什麼？", goalEn: "Check your bag and water bottle before exiting.", goalZh: "下車前檢查包包和水壺。" },
      { npcEn: "Why do eco-friendly travelers love taking trains?", npcZh: "愛地球的旅客為什麼愛搭火車？", goalEn: "Riding trains saves gas and keeps air clean.", goalZh: "搭火車省油又讓空氣更乾淨。" },
    ],
  },
};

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
      return { en: "English typing earns 1.5x coins!", zh: "用英文打字可以拿 1.5 倍金幣喔！" };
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
    return "打字練句子就能賺金幣，遇到英文題還有 1.2 倍獎勵喔！";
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

function drawFromBag(bags, key, list) {
  if (!bags[key] || bags[key].length === 0) {
    const bag = list.map((_, i) => i);
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    bags[key] = bag;
  }
  return list[bags[key].pop()];
}

export function buildLocalFallbackReply({ landmark, lang = "zh", difficulty = 1, grade = 3, userText = "", weakChars = [], isExactMatch = false }) {
  const lv = [1, 2, 3, 4, 5].includes(Number(difficulty)) ? Number(difficulty) : 1;
  const g = [3, 4, 5, 6].includes(Number(grade)) ? Number(grade) : 3;
  const isEduMode = g >= 4;
  const meta = DIFFICULTY_META[lv] || DIFFICULTY_META[1];
  const isEn = lang === "en";
  const quick = !isExactMatch ? matchLocalQuickReply(userText, landmark, lang) : null;

  // === 4～6 年級：教學導向模式（真填空＋開放式情境思辨，不再以照抄句型為目標！）===
  if (isEduMode && !quick) {
    const useScenario = Math.random() < 0.5;
    if (isEn) {
      if (useScenario && EDU_SCENARIOS_EN[landmark.key]?.length) {
        const sc = drawFromBag(_clozeBags, `sc:${landmark.key}:en`, EDU_SCENARIOS_EN[landmark.key]);
        const praise = isExactMatch ? drawFromBag(_praiseBags, "en", PRAISE_REPLY_POOL.en) : "";
        return {
          source: "local",
          npcReply: praise ? `${praise} ${sc.q}` : sc.q,
          npcReplyZh: praise ? `很棒！${sc.zhSub}` : sc.zhSub,
          wordAlign: sc.wordAlign || null,
          mood: "happy",
          typingGoal: {
            kind: "scenario",
            sentence: sc.sample,
            zhSub: "",
            keywords: sc.keywords || [],
            hintWords: sc.hintWords || "",
            knowledge: sc.knowledge || "",
            focusChars: [],
          },
          bonusTip: `用英文回答 · 獨立思考 +5🪙 / +6 XP（英文 ×1.2）`,
        };
      }
      const clozePoolEn = getClozePoolForShop(g, landmark.key, true);
      if (clozePoolEn.length) {
        const item = drawFromBag(_clozeBags, `${landmark.key}:${g}:en`, clozePoolEn);
        const praise = isExactMatch ? drawFromBag(_praiseBags, "en", PRAISE_REPLY_POOL.en) : "";
        const filled = String(item.rawEn || "").replace("___", item.goalEn).trim();
        return {
          source: "local",
          npcReply: praise ? `${praise} ${item.npcEn}` : item.npcEn,
          npcReplyZh: praise ? `很棒！${item.npcZh}` : item.npcZh,
          mood: "happy",
          typingGoal: {
            kind: "cloze",
            answer: item.goalEn,
            sentence: item.goalEn,
            zhSub: item.goalZh,
            knowledge: `完整例句：${filled}`,
            focusChars: [],
          },
          bonusTip: `想出空格單字 · 不看答案 +5🪙 / +6 XP（英文 ×1.2）`,
        };
      }
    } else {
      // 4～6 年級國語穿插：修辭（G5-6）、照樣造句、照樣寫短語、改錯字、注音寫國字
      const zhPick = Math.random();
      if (g >= 5 && EDU_RHETORIC_G56.length && zhPick < 0.22) {
        const rh = drawFromBag(_clozeBags, "rhetoric:g56:zh", EDU_RHETORIC_G56);
        const praise = isExactMatch ? drawFromBag(_praiseBags, "zh", PRAISE_REPLY_POOL.zh) : "";
        if (rh.kind === "cloze") {
          return {
            source: "local",
            npcReply: praise ? `${praise} ${rh.q}` : rh.q,
            npcReplyZh: "",
            mood: "happy",
            typingGoal: {
              kind: "cloze",
              answer: rh.answer,
              sentence: rh.answer,
              zhSub: "",
              knowledge: rh.knowledge || "",
              focusChars: [],
            },
            bonusTip: `修辭小挑戰 · 不看答案 +5🪙 / +6 XP`,
          };
        }
        return {
          source: "local",
          npcReply: praise ? `${praise} ${rh.q}` : rh.q,
          npcReplyZh: "",
          mood: "happy",
          typingGoal: {
            kind: "scenario",
            sentence: rh.sample,
            zhSub: "",
            keywords: rh.keywords || [],
            hintWords: rh.hintWords || "",
            knowledge: rh.knowledge || "",
            focusChars: [],
          },
          bonusTip: `修辭造句挑戰 · 獨立思考 +5🪙 / +6 XP`,
        };
      }
      if (zhPick < (g >= 5 ? 0.58 : 0.42)) {
        const subPools = [
          { key: `zh:pat_sent:${g}`, list: getZhPracticePool(ZH_PATTERN_SENTENCES, g), tip: "照樣造句 · 獨立思考 +5🪙 / +6 XP" },
          { key: `zh:pat_phr:${g}`, list: getZhPracticePool(ZH_PATTERN_PHRASES, g), tip: "照樣寫短語 · 獨立思考 +5🪙 / +6 XP" },
          { key: `zh:fix_typo:${g}`, list: getZhPracticePool(ZH_FIX_TYPOS, g), tip: "改錯字挑戰 · 不看答案 +5🪙 / +6 XP" },
          { key: `zh:zhuyin_hz:${g}`, list: getZhPracticePool(ZH_ZHUYIN_TO_HANZI, g), tip: "注音寫國字 · 不看答案 +5🪙 / +6 XP" },
        ];
        const chosen = subPools[Math.floor(Math.random() * subPools.length)];
        const item = drawFromBag(_clozeBags, chosen.key, chosen.list);
        const praise = isExactMatch ? drawFromBag(_praiseBags, "zh", PRAISE_REPLY_POOL.zh) : "";
        if (item.kind === "cloze") {
          return {
            source: "local",
            npcReply: praise ? `${praise} ${item.q}` : item.q,
            npcReplyZh: "",
            mood: "happy",
            typingGoal: {
              kind: "cloze",
              answer: item.answer,
              sentence: item.answer,
              zhSub: "",
              knowledge: item.knowledge || "",
              focusChars: [],
            },
            bonusTip: chosen.tip,
          };
        }
        return {
          source: "local",
          npcReply: praise ? `${praise} ${item.q}` : item.q,
          npcReplyZh: "",
          mood: "happy",
          typingGoal: {
            kind: "scenario",
            sentence: item.sample,
            zhSub: "",
            keywords: item.keywords || [],
            hintWords: item.hintWords || "",
            knowledge: item.knowledge || "",
            focusChars: [],
          },
          bonusTip: chosen.tip,
        };
      }
      if (useScenario && EDU_SCENARIOS_ZH[landmark.key]?.length) {
        const sc = drawFromBag(_clozeBags, `sc:${landmark.key}:zh`, EDU_SCENARIOS_ZH[landmark.key]);
        const praise = isExactMatch ? drawFromBag(_praiseBags, "zh", PRAISE_REPLY_POOL.zh) : "";
        return {
          source: "local",
          npcReply: praise ? `${praise} ${sc.q}` : sc.q,
          npcReplyZh: "",
          mood: "happy",
          typingGoal: {
            kind: "scenario",
            sentence: sc.sample,
            zhSub: "",
            keywords: sc.keywords || [],
            hintWords: sc.hintWords || "",
            knowledge: sc.knowledge || "",
            focusChars: [],
          },
          bonusTip: `用自己的話回答 · 獨立思考 +5🪙 / +6 XP`,
        };
      }
      const clozePoolZh = getClozePoolForShop(g, landmark.key, false);
      if (clozePoolZh.length) {
        const item = drawFromBag(_clozeBags, `${landmark.key}:${g}:zh`, clozePoolZh);
        const praise = isExactMatch ? drawFromBag(_praiseBags, "zh", PRAISE_REPLY_POOL.zh) : "";
        const filled = String(item.rawSent || "").replace("＿＿", item.goal).trim();
        return {
          source: "local",
          npcReply: praise ? `${praise} ${item.npc}` : item.npc,
          npcReplyZh: "",
          mood: "happy",
          typingGoal: {
            kind: "cloze",
            answer: item.goal,
            sentence: item.goal,
            zhSub: "",
            knowledge: `完整例句：${filled}`,
            focusChars: [],
          },
          bonusTip: `想出空格詞彙 · 不看答案 +5🪙 / +6 XP`,
        };
      }
    }
  }

  // 非自由提問時約 35% 機率穿插該年級國語／英文課本填空詞挑戰（3 年級照打模式）
  const useCloze = !quick && Math.random() < 0.35;

  if (isEn) {
    if (useCloze) {
      const clozePoolEn = getClozePoolForShop(g, landmark.key, true);
      if (clozePoolEn.length) {
        const item = drawFromBag(_clozeBags, `${landmark.key}:${g}:en`, clozePoolEn);
        const goalText = buildEnClozeGoal(item.rawEn, item.goalEn, lv);
        const modeTag = lv <= 2 ? "Type the word" : "Fill & type";
        const praise = isExactMatch ? drawFromBag(_praiseBags, "en", PRAISE_REPLY_POOL.en) : "";
        return {
          source: "local",
          npcReply: praise ? `${praise} ${item.npcEn}` : item.npcEn,
          npcReplyZh: praise ? `太棒了！${item.npcZh}` : item.npcZh,
          mood: "happy",
          typingGoal: { sentence: goalText, zhSub: lv <= 2 ? item.goalZh : `把「${item.goalZh}」填進去一起打！`, focusChars: weakChars.slice(0, 2) },
          bonusTip: `${meta.label} · ${modeTag} · +${Math.round(meta.baseCoins * 1.2)} 🪙（英文 ×1.2）`,
        };
      }
    }
    const poolEn = getPairedPoolForLevel(PAIRED_EDU_EN, PAIRED_EDU_EN_TIERS, landmark.key, lv);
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
      bonusTip: `${meta.label} · +${Math.round(meta.baseCoins * 1.2)} 🪙（英文 ×1.2）`,
    };
  }

  if (useCloze) {
    // 3 年級國語也穿插符合年段的「改錯字／注音寫國字／基礎短語」！
    if (Math.random() < 0.36) {
      const r3 = Math.random();
      const chosen3 = r3 < 0.4
        ? { key: "zh:g3_typo", list: getZhPracticePool(ZH_FIX_TYPOS, g), tip: "改錯字" }
        : r3 < 0.8
          ? { key: "zh:g3_zy", list: getZhPracticePool(ZH_ZHUYIN_TO_HANZI, g), tip: "注音寫國字" }
          : { key: "zh:g3_phr", list: getZhPracticePool(ZH_PATTERN_PHRASES, g), tip: "照樣寫短語" };
      const item = drawFromBag(_clozeBags, chosen3.key, chosen3.list);
      const praise = isExactMatch ? drawFromBag(_praiseBags, "zh", PRAISE_REPLY_POOL.zh) : "";
      if (item.kind === "cloze") {
        return {
          source: "local",
          npcReply: praise ? `${praise} ${item.q}` : item.q,
          npcReplyZh: "",
          mood: "happy",
          typingGoal: {
            kind: "cloze",
            answer: item.answer,
            sentence: item.answer,
            zhSub: "",
            knowledge: item.knowledge || "",
            focusChars: weakChars.slice(0, 2),
          },
          bonusTip: `${chosen3.tip} · +${meta.baseCoins} 🪙`,
        };
      }
      return {
        source: "local",
        npcReply: praise ? `${praise} ${item.q}` : item.q,
        npcReplyZh: "",
        mood: "happy",
        typingGoal: {
          kind: "scenario",
          sentence: item.sample,
          zhSub: "",
          keywords: item.keywords || [],
          hintWords: item.hintWords || "",
          knowledge: item.knowledge || "",
          focusChars: weakChars.slice(0, 2),
        },
        bonusTip: `${chosen3.tip} · +${meta.baseCoins} 🪙`,
      };
    }
    const clozePoolZh = getClozePoolForShop(g, landmark.key, false);
    if (clozePoolZh.length) {
      const item = drawFromBag(_clozeBags, `${landmark.key}:${g}:zh`, clozePoolZh);
      const goalText = buildZhClozeGoal(item.rawSent, item.goal, lv);
      const tipTail = lv <= 2 ? "打出空格裡的詞" : "把答案填進去打出來";
      const praise = isExactMatch ? drawFromBag(_praiseBags, "zh", PRAISE_REPLY_POOL.zh) : "";
      return {
        source: "local",
        npcReply: praise ? `${praise} ${item.npc}` : item.npc,
        npcReplyZh: "",
        mood: "happy",
        typingGoal: { sentence: goalText, zhSub: "", focusChars: weakChars.slice(0, 2) },
        bonusTip: `${meta.label} · ${tipTail} · +${meta.baseCoins} 🪙`,
      };
    }
  }
  const poolZh = getPairedPoolForLevel(PAIRED_EDU_ZH, PAIRED_EDU_ZH_TIERS, landmark.key, lv);
  const pair = drawFromBag(_pairedBags, `${landmark.key}:zh:${lv}`, poolZh);
  const praise = isExactMatch ? drawFromBag(_praiseBags, "zh", PRAISE_REPLY_POOL.zh) : "";
  const lead = quick || praise;
  return {
    source: "local",
    npcReply: lead ? `${lead} ${pair.npc}` : pair.npc,
    npcReplyZh: "",
    mood: "happy",
    typingGoal: { sentence: pair.goal, zhSub: "", focusChars: weakChars.slice(0, 2) },
    bonusTip: `${meta.label} · +${meta.baseCoins} 🪙`,
  };
}
