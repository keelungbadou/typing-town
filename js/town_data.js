// 紙雕小鎮：打字物語 — 商店老闆（伴讀動態立繪）、真實建築座標、道具、任務與分級句庫
// 座標對齊 js/default_plaza_scene.json（會考網管理員預設佈局）

export const DIFFICULTY_META = {
  1: { label: "L1 簡單", desc: "短詞與招呼", baseCoins: 20, baseXp: 24, energyCost: 6 },
  2: { label: "L2 普通", desc: "生活短句", baseCoins: 34, baseXp: 40, energyCost: 8 },
  3: { label: "L3 挑戰", desc: "完整敘述句", baseCoins: 52, baseXp: 60, energyCost: 10 },
};

export const FARM_PLOT_PRICES = [50, 90, 140, 200, 280];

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
        1: ["排隊守規矩", "準時做功課", "一起去幫忙", "小鎮真熱鬧", "我要解任務", "過馬路看路"],
        2: ["排隊的時候不插隊最有禮貌。", "我每天都會先把書包整理好。", "見到鄰居笑一笑，小鎮更溫暖。", "答應別人的事情一定要做到喔。"],
        3: ["今天我要先認真完成市政廳的任務，再帶著金幣去小鎮四處探險！", "有禮貌的小朋友會先排隊、輕聲說話，大家都會喜歡跟他做朋友！"],
      },
      en: {
        1: [{ en: "Wait in line.", zh: "排隊等候。" }, { en: "Check my quests.", zh: "看看我的任務。" }, { en: "Follow the rules.", zh: "遵守規矩。" }],
        2: [{ en: "I finish my homework first.", zh: "我先完成功課。" }, { en: "Let us help our friends.", zh: "我們一起幫朋友吧。" }],
        3: [{ en: "I will finish my quests and earn shiny coins today!", zh: "我今天要完成任務並賺閃亮亮的金幣！" }, { en: "Being polite and kind makes our little town shine brightly!", zh: "有禮貌又友善能讓我們的小鎮閃閃發亮！" }],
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
        2: { en: "Hungry? Buy a warm bread to restore energy!", zh: "餓了嗎？買個熱麵包補充能量吧！" },
        3: { en: "Welcome to Cozy Bakery! Soft croissants give you lots of energy.", zh: "歡迎來到香香麵包店！鬆軟的可頌能給你滿滿能量。" },
      },
    },
    typingGoals: {
      zh: {
        1: ["剛烤好可頌", "吐司好鬆軟", "記得先洗手", "早餐真營養", "搭配溫牛奶", "飯後要刷牙"],
        2: ["吃東西前要用肥皂洗手才衛生。", "全麥麵包配上牛奶營養最均衡。", "細嚼慢嚥對肚子真的很好喔。", "剛出爐的草莓泡芙聞起來真香！"],
        3: ["我買了一塊鬆軟的鮮奶吐司，吃完之後能量滿滿，可以繼續快樂打字！", "每天吃營養的早餐再去上學，不只精神百倍，上課也會更加專心喔！"],
      },
      en: {
        1: [{ en: "Warm toast!", zh: "熱騰騰的吐司！" }, { en: "Wash my hands.", zh: "先洗洗手。" }, { en: "Fresh milk.", zh: "新鮮牛奶。" }],
        2: [{ en: "This warm bread smells very good.", zh: "這塊熱麵包聞起來真香。" }, { en: "I always eat a healthy breakfast.", zh: "我每天都吃健康早餐。" }],
        3: [{ en: "Eating a sweet puff gives me energy to keep typing!", zh: "吃一顆甜甜泡芙讓我充滿繼續打字的能量！" }, { en: "Whole wheat bread and fruit help kids grow strong!", zh: "全麥麵包和水果能幫助小朋友健康長高！" }],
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
      { id: "zhuyin_book", nameZh: "注音小字典", nameEn: "Zhuyin Dictionary", price: 35, emoji: "📘", descZh: "接下來 4 次對話 XP ×1.5", effect: { xpBuffRounds: 4, mult: 1.5 } },
      { id: "coin_notebook", nameZh: "金幣筆記本", nameEn: "Coin Notebook", price: 35, emoji: "📒", descZh: "接下來 4 次對話 金幣 ×1.6", effect: { coinBuffRounds: 4, mult: 1.6 } },
      { id: "magic_storybook", nameZh: "魔法故事書", nameEn: "Magic Storybook", price: 60, emoji: "📕", descZh: "接下來 4 次對話 XP 與金幣 ×2", effect: { xpBuffRounds: 4, coinBuffRounds: 4, mult: 2.0 } },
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
        1: ["愛護故事書", "查注音字典", "句子加句號", "打開閱讀燈", "使用小書籤", "每天讀十分"],
        2: ["寫完一句話記得要加上句號喔。", "遇到不會唸的字可以翻開字典。", "安靜的書局讓人很想慢慢讀書。", "用書籤夾好頁數才不會折到書。"],
        3: ["我用金幣買了一本魔法故事書，接下來打字就能獲得雙倍的經驗和金幣！", "每天睡前閱讀十五分鐘的故事書，不但能認識新詞語，作文也會更棒！"],
      },
      en: {
        1: [{ en: "Read a story.", zh: "讀一個故事。" }, { en: "Turn the page.", zh: "輕輕翻頁。" }, { en: "Use a bookmark.", zh: "使用書籤。" }],
        2: [{ en: "This dictionary helps me learn fast.", zh: "這本字典幫我學得很快。" }, { en: "Reading in bright light protects eyes.", zh: "在明亮燈光下看書能保護眼睛。" }],
        3: [{ en: "With my new storybook, every round gives me bonus coins!", zh: "有了新故事書，每一輪都能拿到額外金幣！" }, { en: "Every good story teaches us new words and fun ideas!", zh: "每本好故事都能教我們新單字和有趣的想法！" }],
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
      { id: "wardrobe_pass", nameZh: "換裝優惠券", nameEn: "Outfit Pass", price: 80, emoji: "🎫", descZh: "立刻開啟衣櫥挑選新衣服！", effect: { openWardrobe: true, energy: 15 } },
      { id: "juice", nameZh: "蜂蜜蘋果汁", nameEn: "Apple Juice", price: 35, emoji: "🧃", descZh: "補充 +35 ⚡ 能量", effect: { energy: 35 } },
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
        1: ["帶環保提袋", "存錢買新衣", "先看清楚價", "分清楚需要", "數清楚找零", "蘋果汁真甜"],
        2: ["買東西之前先看清楚標價喔。", "我把零用錢存起來想買新帽子。", "自己帶環保袋可以少用塑膠袋。", "市集裡的蜂蜜蘋果汁喝起來很甜。"],
        3: ["今天在市集學會了分辨需要與想要，我打算把賺來的金幣好好存起來！", "拿到找零的時候當場數清楚，再收進小錢包裡，才是聰明的小小管家！"],
      },
      en: {
        1: [{ en: "Bring a tote bag.", zh: "帶環保袋。" }, { en: "Save my coins.", zh: "存起我的金幣。" }, { en: "Sweet apple juice.", zh: "甜甜的蘋果汁。" }],
        2: [{ en: "This apple juice tastes very sweet.", zh: "這杯蘋果汁喝起來好甜。" }, { en: "I check the price before buying.", zh: "買東西前我會先看價錢。" }],
        3: [{ en: "I earned enough coins to buy a bright new outfit today!", zh: "我今天賺夠金幣可以買一套亮眼的新衣服了！" }, { en: "Bringing my own cloth bag keeps our town clean and green!", zh: "自己帶布袋能讓小鎮保持乾淨又環保！" }],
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
      { id: "lucky_stamp", nameZh: "幸運郵票", nameEn: "Lucky Stamp", price: 25, emoji: "📮", descZh: "接下來 4 次對話 金幣 ×1.6", effect: { coinBuffRounds: 4, mult: 1.6 } },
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
        1: ["貼上小郵票", "寫郵遞區號", "寄張明信片", "信封寫地址", "綠色普通筒", "紅色限時筒"],
        2: ["寄信時要把收件人地址寫清楚。", "貼上可愛的郵票就可以寄出囉。", "這張明信片要寄給班上的好朋友。", "普通信件記得投進綠色的郵筒。"],
        3: ["我把寫滿祝福的明信片投進郵筒裡，希望收到信的朋友也能笑得非常開心！", "在信封左下角寫上寄件人地址，萬一寄不到的時候才能順利退回來喔！"],
      },
      en: {
        1: [{ en: "Stick a stamp.", zh: "貼上一張郵票。" }, { en: "Write the address.", zh: "寫清楚地址。" }, { en: "Send a postcard.", zh: "寄一張明信片。" }],
        2: [{ en: "Please deliver this letter to my friend.", zh: "請把這封信送到我朋友那裡。" }, { en: "Do not forget the zip code.", zh: "別忘了寫上郵遞區號。" }],
        3: [{ en: "My postcard carries a warm smile across the whole town!", zh: "我的明信片把溫暖的笑容送到整個小鎮！" }, { en: "Writing a clear address helps the fox deliver mail fast!", zh: "把地址寫清楚能幫狐狸郵差更快送信喔！" }],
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
    bonusType: "energy",
    shopItems: [
      { id: "sakura_tea", nameZh: "櫻花溫茶", nameEn: "Sakura Tea", price: 35, emoji: "🍵", descZh: "補充 +40 ⚡ 能量", effect: { energy: 40 } },
      { id: "dango", nameZh: "抹茶糰子", nameEn: "Matcha Dango", price: 45, emoji: "🍡", descZh: "補充 +50 ⚡ 能量 +20 XP", effect: { energy: 50, xp: 20 } },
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
        1: ["看看遠方綠樹", "深呼吸放輕鬆", "打字坐姿挺直", "櫻花輕輕飄落", "喝杯櫻花溫茶", "眼睛休息十分"],
        2: ["粉紅色的花瓣在微風中輕輕飛舞。", "看螢幕半小時要起來看看遠方。", "緊張的時候慢慢深呼吸會舒服點。", "挺直腰桿打字肩膀才不會痠痛。"],
        3: ["春天的微風輕輕吹過涼亭，我和好朋友一起賞櫻花、喝熱茶，真幸福！", "每天早睡早起不熬夜，隔天上學才會精神飽滿、眼睛也更明亮喔！"],
      },
      en: {
        1: [{ en: "Take a deep breath.", zh: "深呼吸一下。" }, { en: "Look far away.", zh: "看看遠方。" }, { en: "Sit up straight.", zh: "坐姿挺直。" }],
        2: [{ en: "Pink petals dance in the soft wind.", zh: "粉紅花瓣在微風中飛舞。" }, { en: "Rest your eyes after thirty minutes.", zh: "看螢幕三十分鐘要休息一下。" }],
        3: [{ en: "Enjoying sweet tea under the cherry blossoms feels wonderful!", zh: "在櫻花樹下喝著甜茶感覺真是太棒了！" }, { en: "A short break and warm tea help me stay calm and happy!", zh: "短暫休息加上溫熱的茶能讓我保持平靜快樂！" }],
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
        1: ["水花閃亮亮", "不亂丟垃圾", "保護小池魚", "愛護大樹木", "收集雨水澆", "自備環保壺"],
        2: ["噴水池的水珠在陽光下閃閃發亮。", "把垃圾撿起來丟進分類垃圾桶。", "不摘路邊小花，用眼睛欣賞最美。", "帶自己的水壺出門少喝瓶裝水。"],
        3: ["清涼的微風帶著水花吹過來，我們要把廣場保持乾淨，小魚才會開心！", "如果把寶特瓶和紙類做好資源回收，就能讓地球一直像小鎮一樣漂亮！"],
      },
      en: {
        1: [{ en: "Clean blue water.", zh: "乾淨清澈的水。" }, { en: "Save the trees.", zh: "愛護大樹。" }, { en: "Bring my bottle.", zh: "自備水壺。" }],
        2: [{ en: "I like chatting by the fountain.", zh: "我喜歡在噴水池邊聊天。" }, { en: "Do not throw trash into the pond.", zh: "不要把垃圾丟進水池。" }],
        3: [{ en: "Bright water drops jump into the air and sparkle like gems!", zh: "明亮的水珠跳到空中像寶石一樣閃耀！" }, { en: "Recycling paper and bottles keeps our whole planet healthy!", zh: "做好紙類和瓶子回收能讓地球保持健康！" }],
      },
    },
  },
  {
    key: "farm",
    icon: "🌾",
    nameZh: "風車農田",
    nameEn: "Windmill Farm",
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
      { id: "wheat_seed", nameZh: "小麥種子", nameEn: "Wheat Seed", price: 20, emoji: "🌾", descZh: "20 秒收成「金黃小麥」（+30⚡ / 賣 35🪙）", isSeed: true, cropId: "wheat_crop", growSec: 20 },
      { id: "corn_seed", nameZh: "玉米種子", nameEn: "Corn Seed", price: 32, emoji: "🌽", descZh: "30 秒收成「甜玉米」（+55⚡ / 賣 65🪙）", isSeed: true, cropId: "corn_crop", growSec: 30 },
      { id: "berry_seed", nameZh: "草莓種子", nameEn: "Berry Seed", price: 45, emoji: "🍓", descZh: "45 秒收成「紅草莓」（+85⚡ / 賣 95🪙）", isSeed: true, cropId: "berry_crop", growSec: 45 },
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
        1: ["大風車轉轉", "金色稻穗晃", "小麥快長大", "把飯吃光光", "蔬菜先洗淨", "蚯蚓鬆泥土"],
        2: ["風車轉啊轉，金色的稻穗好漂亮。", "農夫辛苦種的米飯要全部吃光光。", "蜜蜂會幫花朵傳粉結出香甜果子。", "自己種的草莓成熟後一定很甜美。"],
        3: ["我幫柴柴農夫一起照顧風車農田，辛勤努力的結果一定會讓大家都笑開懷！", "春天播下種子、細心澆水等待陽光，到了收成的時候就能看到滿滿成果！"],
      },
      en: {
        1: [{ en: "Big windmill.", zh: "大風車。" }, { en: "Plant a seed.", zh: "種下一顆種子。" }, { en: "Eat every bite.", zh: "把飯菜吃光。" }],
        2: [{ en: "The golden farm looks very bright.", zh: "金色農田看起來好明亮。" }, { en: "Bees help flowers grow sweet fruit.", zh: "蜜蜂能幫花朵長出甜果實。" }],
        3: [{ en: "Steady practice grows the happiest harvest in the whole valley!", zh: "穩定練習能種出山谷裡最快樂的豐收！" }, { en: "Sunlight, water, and care turn tiny seeds into golden crops!", zh: "陽光、水和細心照顧能把小種子變成金黃作物！" }],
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
      { id: "local_ticket", nameZh: "區間車票", nameEn: "Local Ticket", price: 30, emoji: "🚃", descZh: "可參訪 1 位同學的小鎮", visits: 1 },
      { id: "express_ticket", nameZh: "自強號車票", nameEn: "Express Ticket", price: 55, emoji: "🚄", descZh: "可參訪 2 位同學的小鎮", visits: 2 },
      { id: "tour_ticket", nameZh: "觀光列車票", nameEn: "Tour Ticket", price: 75, emoji: "🚂", descZh: "可參訪 3 位同學的小鎮", visits: 3 },
      { id: "hsr_ticket", nameZh: "高鐵車票", nameEn: "HSR Ticket", price: 95, emoji: "🚅", descZh: "可參訪 4 位同學的小鎮", visits: 4 },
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
        1: ["站黃線後面", "先下再上車", "出發去旅行", "禮讓老奶奶", "車廂輕聲講", "檢查小水壺"],
        2: ["搭火車要站在月台黃線後面等待。", "高鐵跑得最快，一次能去很多站。", "離開座位時要記得帶走隨身包包。", "過平交道聽到噹噹聲要馬上停下。"],
        3: ["我買了一張閃亮亮的高鐵車票，今天要去四位好朋友的小鎮走走參觀！", "上車前先讓下車的人走出來再排隊上車，大家搭火車就會既安全又順暢！"],
      },
      en: {
        1: [{ en: "Buy a ticket.", zh: "買一張車票。" }, { en: "Wait in line.", zh: "排隊等候。" }, { en: "Check my bag.", zh: "檢查隨身包包。" }],
        2: [{ en: "Please wait behind the yellow line.", zh: "請在黃線後面等待。" }, { en: "The fast train stops at four towns.", zh: "這班快車會停靠四個小鎮。" }],
        3: [{ en: "I am ready to ride the train and visit my friends!", zh: "我準備好搭火車去拜訪朋友了！" }, { en: "Riding the train together saves energy and protects nature!", zh: "一起搭火車能省下能源又能愛護大自然！" }],
      },
    },
  },
];

export const CROP_ITEMS = [
  { id: "wheat_crop", nameZh: "金黃小麥", nameEn: "Golden Wheat", price: 0, sellPrice: 35, emoji: "🌾", descZh: "補充 +30 ⚡ / 可賣 35 🪙", effect: { energy: 30 } },
  { id: "corn_crop", nameZh: "甜玉米", nameEn: "Sweet Corn", price: 0, sellPrice: 65, emoji: "🌽", descZh: "補充 +55 ⚡ / 可賣 65 🪙", effect: { energy: 55 } },
  { id: "berry_crop", nameZh: "紅草莓", nameEn: "Sweet Berry", price: 0, sellPrice: 95, emoji: "🍓", descZh: "補充 +85 ⚡ / 可賣 95 🪙", effect: { energy: 85 } },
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

export const ALL_SHOP_ITEMS = [
  ...TOWN_LANDMARKS.flatMap((l) => l.shopItems || []),
  ...CROP_ITEMS,
];

// 小鎮場景佈置商店（用打字購買，直接擺進 3D 紙雕小鎮！）
export const DECOR_SHOP_ITEMS = [
  // 非 NPC 裝飾建築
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
  { id: "q_bakery", titleZh: "去麵包店買 1 個麵包補能量", titleEn: "Buy 1 bread at the Bakery", target: 1, rewardCoins: 35, rewardXp: 40, metric: "bought_bakery" },
  { id: "q_bookshop", titleZh: "去書局買 1 本書獲得加成", titleEn: "Buy 1 book at the Bookshop", target: 1, rewardCoins: 45, rewardXp: 55, metric: "bought_bookshop" },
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

const FALLBACK_EDU_POOL = {
  townhall: [
    "排隊時不插隊，大家就能很快輪到喔！",
    "見到老師和長輩笑一笑打招呼，很有禮貌。",
    "做完功課再玩遊戲，時間管理真棒！",
    "過馬路要先看左右，走斑馬線最安全。",
    "不小心撞到別人，記得立刻說「對不起」。",
    "借別人的東西要經過同意，用完趕快還。",
    "說話時輕聲細語，教室會更安靜舒服。",
    "每天整理自己的書包，隔天不會忘記帶東西。",
    "看到同學需要幫忙，主動伸出援手真友善！",
    "答應別人的事情要做到，這樣才是守信用喔。",
  ],
  bakery: [
    "吃東西前要記得用肥皂把手洗乾淨喔！",
    "全麥麵包屬於全穀雜糧，吃了很有精神。",
    "甜甜的點心偶爾吃就好，不能當正餐喔。",
    "搭配牛奶或蔬菜，營養才會更均衡！",
    "吃東西要細嚼慢嚥，肚子才不會不舒服。",
    "每天都要吃早餐，上課才會更專心喔！",
    "買包裝食品時，可以看看有效日期喔。",
    "多吃當季水果，能補充維生素幫助長高。",
    "喝飲料不如喝白開水，牙齒會更健康！",
    "飯後記得刷牙或漱口，才不會長蛀牙。",
  ],
  bookshop: [
    "句子說完的時候，記得要加上句號「。」喔！",
    "遇到不會唸的國字，可以查注音字典。",
    "看書時光線要明亮，眼睛才不會累。",
    "書本翻完要輕輕放好，大家才能一起看。",
    "提問題的句子，句尾要加上問號「？」。",
    "句子中間想停頓一下，可以用逗號「，」。",
    "多看不同的故事書，能學到更多新詞語！",
    "用書籤記住看到哪一頁，不要把書角折壞喔。",
    "查字典的時候，先看「注音」或「部首」最快。",
    "每天讀書十五分鐘，寫作文會越來越厲害！",
  ],
  market: [
    "買東西前先想想：這是「需要」還是「想要」？",
    "付了 50 元買 30 元的東西，要找回 20 元喔！",
    "把剩下的零用錢存起來，就可以買大禮物。",
    "記得看清楚標價再結帳，最聰明囉。",
    "自己帶環保袋買東西，減少塑膠袋更愛地球！",
    "認識硬幣：10 個一元加起來等於 1 個十元。",
    "拿到找零後要當場數清楚，再收進錢包喔。",
    "東西買回家記得先記帳，才知道錢花去哪裡。",
    "比較一下價錢和份量，能買到最划算的東西。",
    "買完東西要跟老闆說謝謝，大家心情都會很好。",
  ],
  postoffice: [
    "寄信要在信封上寫「收件人」的名字和地址。",
    "別忘了寫上「郵遞區號」和貼上郵票喔！",
    "寄件人寫在左下角，寄不到才能退回給你。",
    "寫給好朋友的明信片，字寫清楚郵差好送。",
    "郵遞區號可以幫機器更快把信件分類喔！",
    "寄包裹之前要把盒子黏牢，裡面的東西才安全。",
    "普通信件投進綠色郵筒，限時信投紅色郵筒。",
    "易碎物品要包好泡泡紙，才不會在路上摔壞。",
    "寄信給外國朋友，要貼國際郵票寫英文地址。",
    "寫完地址記得再檢查一次，以免寄錯地方囉。",
  ],
  gazebo: [
    "看螢幕 30 分鐘，記得休息 10 分鐘看遠方。",
    "生氣或緊張時，慢慢深呼吸三次會舒服很多。",
    "每天多喝白開水，身體才會健康有活力！",
    "早睡早起不熬夜，隔天上學更有精神。",
    "心情不好的時候，可以跟家人或老師說一說。",
    "每天流一點汗運動，能讓身體更強壯喔！",
    "打字時肩膀放輕鬆，坐姿挺直才不會痠痛。",
    "笑一笑可以放鬆心情，也容易交到好朋友。",
    "天冷記得加件外套，出門小心不要感冒了。",
    "睡前不滑平板，大腦才能好好休息睡得香。",
  ],
  fountain: [
    "喝水慢慢喝才不會嗆到，水壺裝滿再出發喔！",
    "垃圾不亂丟進水池，小魚才會有乾淨的家。",
    "雨水收集起來可以澆花，既環保又省水。",
    "看到路邊的小花，用眼睛欣賞不要亂摘喔。",
    "刷牙時先用漱口杯裝水，可以省下好多水！",
    "離開房間記得隨手關燈，一起節約用電。",
    "寶特瓶和紙類要做好資源回收再利用喔。",
    "少用免洗餐具，自備水壺和環保筷最棒！",
    "看到地上有紙屑，順手撿起來放進垃圾桶。",
    "大樹會幫我們遮太陽、製造新鮮空氣，要愛護它。",
  ],
  farm: [
    "每一粒米都是農夫辛苦種出來的，要吃光光！",
    "稻子需要陽光、空氣和水才能慢慢長大。",
    "風車轉動是靠「風力」，是很環保的能源喔。",
    "春天播種、秋天收割，大自然有自己的節奏。",
    "蔬菜先洗乾淨再煮，吃起來安心又健康。",
    "蚯蚓會幫泥土翻鬆透氣，是農夫的好幫手！",
    "蜜蜂採花蜜時，也會幫花朵傳粉結果喔。",
    "不同季節有不同的水果，當季的最好吃。",
    "吃不完的菜不要急著倒掉，可以裝小份一點。",
    "去農田認識植物，能知道食物是怎麼來的喔。",
  ],
  station: [
    "在月台等火車要站在黃色安全線後面喔！",
    "上車前先排隊，等車上的人下車再上車。",
    "看到老爺爺老奶奶，可以主動把座位讓給他們。",
    "火車要準時出發，先買好車票才不會錯過喔！",
    "車廂裡講話輕聲細語，大家都會很舒服。",
    "不同的列車速度不同，高鐵最快、區間車會停很多站。",
    "高鐵是台灣跑很快的火車，可以一次去更多地方玩。",
    "離開座位時記得檢查隨身包包和水壺有沒有帶走。",
    "過平交道聽到噹噹聲，一定要停在柵欄外面等待。",
    "搭火車旅行可以少開車，更環保又愛護地球喔！",
  ],
};

const _fallbackBags = {};
const _goalBags = {};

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

function drawNextEduReply(key) {
  const list = FALLBACK_EDU_POOL[key] || FALLBACK_EDU_POOL.townhall;
  return drawFromBag(_fallbackBags, key, list);
}

export function buildLocalFallbackReply({ landmark, lang = "zh", difficulty = 1, userText = "", weakChars = [] }) {
  const lv = [1, 2, 3].includes(Number(difficulty)) ? Number(difficulty) : 1;
  const isEn = lang === "en";
  const goalList = isEn ? (landmark.typingGoals.en[lv] || landmark.typingGoals.en[1]) : (landmark.typingGoals.zh[lv] || landmark.typingGoals.zh[1]);
  const goal = drawFromBag(_goalBags, `${landmark.key}:${lang}:${lv}`, goalList);
  const eduReply = drawNextEduReply(landmark.key);

  if (isEn) {
    const g = landmark.greetings.en[lv] || landmark.greetings.en[1];
    return {
      source: "local",
      npcReply: g.en,
      npcReplyZh: g.zh,
      mood: "happy",
      typingGoal: { sentence: goal.en, zhSub: goal.zh, focusChars: weakChars.slice(0, 2) },
      bonusTip: eduReply,
    };
  }

  return {
    source: "local",
    npcReply: eduReply,
    npcReplyZh: "",
    mood: "happy",
    typingGoal: { sentence: goal, zhSub: "", focusChars: weakChars.slice(0, 2) },
    bonusTip: `完成可獲得 +${DIFFICULTY_META[lv].baseCoins} 🪙 金幣`,
  };
}
