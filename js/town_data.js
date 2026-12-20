// 紙雕小鎮：打字物語 — 商店老闆（伴讀動態立繪）、真實建築座標、道具、任務與分級句庫
// 座標對齊 js/default_plaza_scene.json（會考網管理員預設佈局）

export const DIFFICULTY_META = {
  1: { label: "L1 簡單", desc: "短詞與招呼", baseCoins: 20, baseXp: 24, energyCost: 6 },
  2: { label: "L2 普通", desc: "生活短句", baseCoins: 34, baseXp: 40, energyCost: 8 },
  3: { label: "L3 挑戰", desc: "完整敘述句", baseCoins: 52, baseXp: 60, energyCost: 10 },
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
    portrait: { type: "grid2x2", sheet: "assets/pets/npc_townhall_bear.png" },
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
    portrait: { type: "grid2x2", sheet: "assets/pets/npc_bakery_bunny.png" },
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
    portrait: { type: "grid2x2", sheet: "assets/pets/pet_english_1.png" },
    coords: { x: 45.48, z: -6.17, r: 9.5, roofY: 6.8, dx: 3.8, dy: 0.0 },
    roleDescZh: "國語閱讀・加成",
    lessonTheme: "國語閱讀與寫作常識（標點符號、查字典、愛護書本、造句技巧）",
    persona: "咕咕博士，溫柔簡短、會順便教三年級學生閱讀與標點符號的貓頭鷹店長。",
    bonusType: "buff",
    shopItems: [
      { id: "zhuyin_book", nameZh: "注音小字典", nameEn: "Zhuyin Dictionary", price: 35, emoji: "📘", descZh: "4 次對話 · XP ×1.5", effect: { xpBuffRounds: 4, mult: 1.5 } },
      { id: "coin_notebook", nameZh: "金幣筆記本", nameEn: "Coin Notebook", price: 35, emoji: "📒", descZh: "4 次對話 · 金幣 ×1.6", effect: { coinBuffRounds: 4, mult: 1.6 } },
      { id: "magic_storybook", nameZh: "魔法故事書", nameEn: "Magic Storybook", price: 60, emoji: "📕", descZh: "4 次對話 · 雙倍 ×2", effect: { xpBuffRounds: 4, coinBuffRounds: 4, mult: 2.0 } },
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
    portrait: { type: "grid2x2", sheet: "assets/pets/pet_social_1.png" },
    coords: { x: 17.51, z: 5.64, r: 8.8, roofY: 4.8, dx: 0.0, dy: 0.6 },
    roleDescZh: "金錢理財・換裝",
    lessonTheme: "金錢計算與理財觀念（分辨需要與想要、認識硬幣找零、儲蓄好習慣）",
    persona: "小龜吉，陽光簡短、會順便教三年級學生理財與找零觀念的小烏龜老闆。",
    bonusType: "wardrobe",
    shopItems: [
      { id: "wardrobe_pass", nameZh: "造型禮包", nameEn: "Style Pack", price: 50, emoji: "🎁", descZh: "+40 XP · 順便逛衣櫥", effect: { openWardrobe: true, xp: 40 } },
      { id: "piggy_bank", nameZh: "招財撲滿", nameEn: "Piggy Bank", price: 30, emoji: "🐷", descZh: "4 次對話 · 多賺 +16 🪙", effect: { bonusCoinRounds: 4, bonusCoins: 16 } },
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
    portrait: { type: "grid2x2", sheet: "assets/pets/npc_post_fox.png" },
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
    portrait: { type: "grid2x2", sheet: "assets/pets/npc_gazebo_panda.png" },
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
    portrait: { type: "grid2x2", sheet: "assets/pets/pet_chinese_1.png" },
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
    portrait: { type: "grid2x2", sheet: "assets/pets/pet_math_1.png" },
    coords: { x: 28.14, z: -12.22, r: 9.2, roofY: 7.6, dx: 0.0, dy: 0.8 },
    roleDescZh: "食農教育・農田",
    lessonTheme: "食農與節約教育（愛惜食物不浪費、認識稻米怎麼長大、四季變化）",
    persona: "柴柴農夫，活潑簡短、會教三年級學生愛惜食物的柴犬農夫。",
    bonusType: "combo",
    isFarm: true,
    shopItems: [
      { id: "wheat_seed", nameZh: "小麥種子", nameEn: "Wheat Seed", price: 20, emoji: "🌾", descZh: "進田每句 +35%｜60秒", isSeed: true, cropId: "wheat_crop", growSec: 60, typingBoostPct: 35 },
      { id: "corn_seed", nameZh: "玉米種子", nameEn: "Corn Seed", price: 32, emoji: "🌽", descZh: "進田每句 +25%｜90秒", isSeed: true, cropId: "corn_crop", growSec: 90, typingBoostPct: 25 },
      { id: "berry_seed", nameZh: "草莓種子", nameEn: "Berry Seed", price: 45, emoji: "🍓", descZh: "進田每句 +20%｜120秒", isSeed: true, cropId: "berry_crop", growSec: 120, typingBoostPct: 20 },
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
    portrait: { type: "grid2x2", sheet: "assets/pets/pet_science_1.png" },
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

// 自己蓋的建築可定期打字收租（5 分鐘冷卻，同種建築最多前 2 棟可收租，避免通膨！）
export const RENT_COOLDOWN_SEC = 300;
export const RENT_MAX_PER_TYPE = 2;
export const BUILDING_RENT_MAP = {
  cart: { nameZh: "花車", emoji: "🛒", rent: 20, xp: 10 },
  house: { nameZh: "木屋", emoji: "🪵", rent: 35, xp: 14 },
  teahouse: { nameZh: "茶屋", emoji: "🍵", rent: 40, xp: 15 },
  cafe: { nameZh: "咖啡館", emoji: "☕", rent: 45, xp: 16 },
  observatory: { nameZh: "觀星塔", emoji: "🔭", rent: 55, xp: 18 },
  church: { nameZh: "教堂", emoji: "⛪", rent: 60, xp: 20 },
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

export const TOWN_QUESTS = [
  { id: "q_talk_3", titleZh: "和 3 位店長聊聊天", titleEn: "Chat 3 times with shopkeepers", target: 3, rewardCoins: 50, rewardXp: 60, metric: "rounds" },
  { id: "q_en_3", titleZh: "用英文完成 3 句對話", titleEn: "Complete 3 English chats", target: 3, rewardCoins: 75, rewardXp: 90, metric: "en_rounds" },
  { id: "q_bakery", titleZh: "去麵包店買 1 個麵包", titleEn: "Buy 1 bread at the Bakery", target: 1, rewardCoins: 35, rewardXp: 40, metric: "bought_bakery" },
  { id: "q_bookshop", titleZh: "去書局買 1 本書", titleEn: "Buy 1 book at the Bookshop", target: 1, rewardCoins: 45, rewardXp: 55, metric: "bought_bookshop" },
  { id: "q_chars_40", titleZh: "累積打出 40 個字", titleEn: "Type 40 characters", target: 40, rewardCoins: 60, rewardXp: 80, metric: "chars" },
  { id: "q_combo_3", titleZh: "達成 3 次連擊", titleEn: "Reach a 3x combo", target: 3, rewardCoins: 55, rewardXp: 70, metric: "combo" },
];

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

const _pairedBags = {};
const _praiseBags = {};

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

export function buildLocalFallbackReply({ landmark, lang = "zh", difficulty = 1, userText = "", weakChars = [], isExactMatch = false }) {
  const lv = [1, 2, 3].includes(Number(difficulty)) ? Number(difficulty) : 1;
  const isEn = lang === "en";

  if (isEn) {
    const poolEn = PAIRED_EDU_EN[landmark.key] || PAIRED_EDU_EN.townhall;
    const pair = drawFromBag(_pairedBags, `${landmark.key}:en`, poolEn);
    const praise = isExactMatch ? drawFromBag(_praiseBags, "en", PRAISE_REPLY_POOL.en) : "";
    return {
      source: "local",
      npcReply: praise ? `${praise} ${pair.npcEn}` : pair.npcEn,
      npcReplyZh: praise ? `太棒了！${pair.npcZh}` : pair.npcZh,
      mood: "happy",
      typingGoal: { sentence: pair.goalEn, zhSub: pair.goalZh, focusChars: weakChars.slice(0, 2) },
      bonusTip: `完成 +${Math.round(DIFFICULTY_META[lv].baseCoins * 1.5)} 🪙（英文 ×1.5）`,
    };
  }

  const poolZh = PAIRED_EDU_ZH[landmark.key] || PAIRED_EDU_ZH.townhall;
  const pair = drawFromBag(_pairedBags, `${landmark.key}:zh`, poolZh);
  const praise = isExactMatch ? drawFromBag(_praiseBags, "zh", PRAISE_REPLY_POOL.zh) : "";
  return {
    source: "local",
    npcReply: praise ? `${praise} ${pair.npc}` : pair.npc,
    npcReplyZh: "",
    mood: "happy",
    typingGoal: { sentence: pair.goal, zhSub: "", focusChars: weakChars.slice(0, 2) },
    bonusTip: `完成 +${DIFFICULTY_META[lv].baseCoins} 🪙`,
  };
}
