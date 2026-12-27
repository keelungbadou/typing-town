// 《紙雕小鎮：小鎮劇場》Phase 1 核心資料契約、全角色庫、動作與修辭句型白名單（經 Debug/Edu/UI 審查精修）

export const THEATER_ECONOMY = {
  minScenesToPublish: 3,
  maxScenes: 6,
  minPublishAvgTier: 2,          // 至少平均 🥈 生動演出才可掛牌售票（初稿仍可免費存草稿／分享給老師）
  maxPriceByTier: { 1: 0, 2: 5, 3: 10 },
  creatorShareRatio: 0.7,        // 銷毀 30% 戲院清潔稅防印鈔
  minPlaySecPerScene: 4,         // 防秒退跳過
  minReviewChars: 6,             // 至少 6 字短評才算有效好評
  friendWeeklyLimit: 2,          // 同一對好友每週最多計入 2 部
  creatorDailyCapCoins: 40,      // 創作者每日劇場淨賺上限
  viewerDailyRewardedPlays: 2,   // 觀眾每日看戲寫短評獎勵上限
  viewerRewardXp: 16,
  viewerRewardMat: 1,
  featuredBonusScore: 20,
};

export const THEATER_REVIEW_TAGS = [
  { id: "funny", label: "超好笑", emoji: "😂" },
  { id: "beauty", label: "描寫很美", emoji: "✨" },
  { id: "action", label: "動作超搭", emoji: "🎬" },
  { id: "twist", label: "結局驚喜", emoji: "😮" },
];

export const THEATER_ACTOR_GROUPS = [
  { id: "player", label: "我", icon: "🧑‍🎨" },
  { id: "npc", label: "小鎮 NPC", icon: "🏘️" },
  { id: "special", label: "特別來賓", icon: "🦖" },
  { id: "mountain", label: "後山怪獸", icon: "👾" },
  { id: "mentor", label: "導師團", icon: "🎓" },
  { id: "pet", label: "學科夥伴", icon: "🐾" },
  { id: "animal", label: "森林動物", icon: "🦊" },
];

// 收錄全專案找得到的角色（移除易誤判的單字中文別名，搭配 parser 最長優先與區間遮罩）
export const THEATER_ACTORS = [
  // ── 主角（玩家） ──
  { id: "player", name: "我自己", group: "player", emoji: "🧑‍🎨", render: "player", aliases: ["主角", "玩家", "小鎮長"] },

  // ── 主鎮 9 大 NPC ──
  { id: "npc_bear", name: "熊博士", group: "npc", emoji: "🐻", render: "sheet2x2", sheet: "assets/pets/npc_townhall_bear.webp", aliases: ["市政廳長", "廳長熊", "Dr. Bear"] },
  { id: "npc_bunny", name: "奶霜兔", group: "npc", emoji: "🐰", render: "sheet2x2", sheet: "assets/pets/npc_bakery_bunny.webp", aliases: ["麵包師", "奶霜", "麵包兔", "Cream Bunny"] },
  { id: "npc_owl", name: "咕咕博士", group: "npc", emoji: "🦉", render: "sheet2x2", sheet: "assets/pets/pet_english_1.webp", aliases: ["咕咕", "貓頭鷹", "書局老闆", "Prof. Owl"] },
  { id: "npc_turtle", name: "小龜吉", group: "npc", emoji: "🐢", render: "sheet2x2", sheet: "assets/pets/pet_social_1.webp", aliases: ["龜吉", "小烏龜", "市集老闆"] },
  { id: "npc_fox", name: "赤尾郵差", group: "npc", emoji: "🦊", render: "sheet2x2", sheet: "assets/pets/npc_post_fox.webp", aliases: ["赤尾", "狐狸郵差", "郵差先生"] },
  { id: "npc_panda", name: "花茶團子", group: "npc", emoji: "🐼", render: "sheet2x2", sheet: "assets/pets/npc_gazebo_panda.webp", aliases: ["團子", "熊貓", "花茶熊貓"] },
  { id: "npc_raccoon", name: "墨寶狸", group: "npc", emoji: "🦝", render: "sheet2x2", sheet: "assets/pets/pet_chinese_1.webp", aliases: ["墨寶", "狸貓"] },
  { id: "npc_shiba", name: "柴柴農夫", group: "npc", emoji: "🐕", render: "sheet2x2", sheet: "assets/pets/pet_math_1.webp", aliases: ["柴柴", "柴犬農夫"] },
  { id: "npc_cat", name: "喵喵站長", group: "npc", emoji: "🐱", render: "sheet2x2", sheet: "assets/pets/pet_science_1.webp", aliases: ["喵喵", "橘貓站長", "火車站長"] },

  // ── 主鎮特別來賓／事件角色（SVG 紙雕偶） ──
  { id: "jigura", name: "吉古拉", group: "special", emoji: "🦖", render: "svg_puppet", palette: { body: "#4f8368", belly: "#d9e3b8", accent: "#e8a84b" }, aliases: ["哥吉拉", "小怪獸吉古拉", "怪獸吉古拉", "吉古拉弟弟", "Jigura"] },
  { id: "principal", name: "女校長", group: "special", emoji: "👩‍🏫", render: "svg_puppet", palette: { body: "#5b647d", belly: "#f5efe6", accent: "#c85e4c" }, aliases: ["校長大人", "巡堂校長", "校長", "Principal"] },
  { id: "alien", name: "外星人", group: "special", emoji: "👽", render: "svg_puppet", palette: { body: "#6bc49c", belly: "#d4f2e2", accent: "#6aa8d8" }, aliases: ["外星大哥", "外星救援隊", "外星小隊長", "飛碟", "UFO", "Alien"] },
  { id: "paper_train", name: "紙雕小火車", group: "special", emoji: "🚂", render: "svg_puppet", palette: { body: "#b55645", belly: "#e8d2a8", accent: "#3f4b52" }, aliases: ["蒸氣火車", "小火車", "火車", "列車", "高鐵"] },

  // ── 後山怪獸軍團（來自 papercraft_plaza.js 隱藏驚喜池） ──
  { id: "goof_leek", name: "紫角蔥棒怪", group: "mountain", emoji: "👾", render: "svg_puppet", palette: { body: "#988ab4", belly: "#faf3e2", accent: "#e8d08a" }, aliases: ["蔥棒怪", "紫角怪", "後山怪獸"] },
  { id: "goof_pan", name: "獨眼章魚怪", group: "mountain", emoji: "🐙", render: "svg_puppet", palette: { body: "#7ea88e", belly: "#faf3e2", accent: "#dfb45c" }, aliases: ["章魚怪", "平底鍋怪", "獨眼怪"] },
  { id: "goof_toast", name: "吐司機器人", group: "mountain", emoji: "🤖", render: "svg_puppet", palette: { body: "#c9945c", belly: "#f5e8cc", accent: "#c96256" }, aliases: ["橡皮擦機器人", "吐司怪", "機器人"] },
  { id: "goof_slipper", name: "珊瑚拖鞋怪", group: "mountain", emoji: "👹", render: "svg_puppet", palette: { body: "#d4836c", belly: "#faf3e2", accent: "#e6c67c" }, aliases: ["拖鞋怪", "珊瑚怪"] },
  { id: "goof_afro_dino", name: "爆炸頭恐龍", group: "mountain", emoji: "🦕", render: "svg_puppet", palette: { body: "#e2c06e", belly: "#faf3e2", accent: "#e8a8b2" }, aliases: ["粉彩恐龍", "麥穗恐龍", "爆炸頭"] },
  { id: "goof_eggplant", name: "墨鏡茄子幽靈", group: "mountain", emoji: "🍆", render: "svg_puppet", palette: { body: "#846b8e", belly: "#e6c67c", accent: "#6d9468" }, aliases: ["茄子幽靈", "墨鏡幽靈", "茄子怪", "幽靈"] },

  // ── 隱藏導師群（assets/pets/pet_mentor_* & pet_teacher_tsai） ──
  { id: "mentor_tsai", name: "蔡老師", group: "mentor", emoji: "👩‍🏫", render: "sheet12x4", sheet: "assets/pets/pet_teacher_tsai.webp", aliases: ["真蔡老師"] },
  { id: "mentor_tsai_angry", name: "怒・蔡老師", group: "mentor", emoji: "🔥", render: "sheet12x4", sheet: "assets/pets/pet_teacher_tsai_3.webp", aliases: ["生氣蔡老師", "扇子蔡老師"] },
  { id: "mentor_goddess", name: "子晴導師", group: "mentor", emoji: "✨", render: "sheet12x4", sheet: "assets/pets/pet_mentor_goddess.webp", aliases: ["子晴"] },
  { id: "mentor_goddess_vip", name: "星耀子晴", group: "mentor", emoji: "🌟", render: "sheet12x4", sheet: "assets/pets/pet_mentor_goddess_3.webp", aliases: ["晚宴子晴"] },
  { id: "mentor_prince", name: "宥廷導師", group: "mentor", emoji: "🤵", render: "sheet12x4", sheet: "assets/pets/pet_mentor_prince.webp", aliases: ["宥廷", "西裝導師"] },
  { id: "mentor_taehyun", name: "俊傑導師", group: "mentor", emoji: "🎤", render: "sheet12x4", sheet: "assets/pets/pet_mentor_taehyun.webp", aliases: ["俊傑", "熱血導師"] },
  { id: "mentor_rose", name: "佳穎導師", group: "mentor", emoji: "🌹", render: "sheet12x4", sheet: "assets/pets/pet_mentor_rose.webp", aliases: ["佳穎", "玫瑰導師"] },
  { id: "mentor_shenche", name: "柏翰導師", group: "mentor", emoji: "📘", render: "sheet12x4", sheet: "assets/pets/pet_mentor_shenche.webp", aliases: ["柏翰", "拆題導師"] },

  // ── 學科進階夥伴（全部實為 2×2 四格精靈表！） ──
  { id: "pet_egg", name: "神祕書靈蛋", group: "pet", emoji: "🥚", render: "sheet2x2", sheet: "assets/pets/pet_egg.png", aliases: ["書靈蛋", "神祕蛋"] },
  { id: "pet_zh_2a", name: "翰林書生狸", group: "pet", emoji: "🖌️", render: "sheet2x2", sheet: "assets/pets/pet_chinese_2a.png", aliases: ["書生狸", "翰林狸"] },
  { id: "pet_zh_2b", name: "說書茶館狸", group: "pet", emoji: "🍵", render: "sheet2x2", sheet: "assets/pets/pet_chinese_2b.png", aliases: ["說書狸", "茶館狸"] },
  { id: "pet_zh_3a", name: "文曲星君墨寶", group: "pet", emoji: "📜", render: "sheet2x2", sheet: "assets/pets/pet_chinese_3a.png", aliases: ["文曲星君", "星君墨寶"] },
  { id: "pet_zh_3b", name: "萬卷宗師墨寶", group: "pet", emoji: "📚", render: "sheet2x2", sheet: "assets/pets/pet_chinese_3b.png", aliases: ["萬卷宗師"] },
  { id: "pet_en_2a", name: "文法紳士梟", group: "pet", emoji: "🧐", render: "sheet2x2", sheet: "assets/pets/pet_english_2a.png", aliases: ["紳士梟", "文法梟"] },
  { id: "pet_en_2b", name: "環遊信使梟", group: "pet", emoji: "🧭", render: "sheet2x2", sheet: "assets/pets/pet_english_2b.png", aliases: ["信使梟", "旅人梟"] },
  { id: "pet_en_3a", name: "皇家法官奧利", group: "pet", emoji: "⚖️", render: "sheet2x2", sheet: "assets/pets/pet_english_3a.png", aliases: ["大法官奧利", "奧利"] },
  { id: "pet_en_3b", name: "世界領航奧利", group: "pet", emoji: "🌍", render: "sheet2x2", sheet: "assets/pets/pet_english_3b.png", aliases: ["領航員奧利"] },
  { id: "pet_math_2a", name: "算籌機關犬", group: "pet", emoji: "🧮", render: "sheet2x2", sheet: "assets/pets/pet_math_2a.png", aliases: ["機關犬", "算籌犬"] },
  { id: "pet_math_2b", name: "幾何測繪犬", group: "pet", emoji: "📐", render: "sheet2x2", sheet: "assets/pets/pet_math_2b.png", aliases: ["測繪犬", "幾何犬"] },
  { id: "pet_math_3a", name: "拉普拉斯阿算", group: "pet", emoji: "🔢", render: "sheet2x2", sheet: "assets/pets/pet_math_3a.png", aliases: ["拉普拉斯", "阿算"] },
  { id: "pet_math_3b", name: "歐幾里得阿算", group: "pet", emoji: "🏛️", render: "sheet2x2", sheet: "assets/pets/pet_math_3b.png", aliases: ["歐幾里得"] },
  { id: "pet_sci_2a", name: "煉金實驗貓", group: "pet", emoji: "⚗️", render: "sheet2x2", sheet: "assets/pets/pet_science_2a.png", aliases: ["實驗貓", "煉金貓"] },
  { id: "pet_sci_2b", name: "星象博物貓", group: "pet", emoji: "🔭", render: "sheet2x2", sheet: "assets/pets/pet_science_2b.png", aliases: ["博物貓", "星象貓"] },
  { id: "pet_sci_3a", name: "元素煉成燒杯喵", group: "pet", emoji: "🧪", render: "sheet2x2", sheet: "assets/pets/pet_science_3a.png", aliases: ["燒杯喵", "煉成師"] },
  { id: "pet_sci_3b", name: "宇宙觀測燒杯喵", group: "pet", emoji: "🪐", render: "sheet2x2", sheet: "assets/pets/pet_science_3b.png", aliases: ["觀測者喵"] },
  { id: "pet_soc_2a", name: "史官編年龜", group: "pet", emoji: "🏺", render: "sheet2x2", sheet: "assets/pets/pet_social_2a.png", aliases: ["編年龜", "史官龜"] },
  { id: "pet_soc_2b", name: "大航海領航龜", group: "pet", emoji: "⚓", render: "sheet2x2", sheet: "assets/pets/pet_social_2b.png", aliases: ["領航龜", "船長龜"] },
  { id: "pet_soc_3a", name: "時空典藏探險龜", group: "pet", emoji: "⏳", render: "sheet2x2", sheet: "assets/pets/pet_social_3a.png", aliases: ["探險龜", "時空龜"] },
  { id: "pet_soc_3b", name: "世界議長探險龜", group: "pet", emoji: "🕊️", render: "sheet2x2", sheet: "assets/pets/pet_social_3b.png", aliases: ["議長龜"] },

  // ── 森林動物夥伴（SHOP_DECOR_ITEMS） ──
  { id: "animal_rabbit", name: "小兔子", group: "animal", emoji: "🐇", render: "emoji_puppet", aliases: ["兔子", "白兔"] },
  { id: "animal_cat", name: "三花貓", group: "animal", emoji: "🐈", render: "emoji_puppet", aliases: ["小花貓", "貓咪"] },
  { id: "animal_dog", name: "小花狗", group: "animal", emoji: "🐶", render: "emoji_puppet", aliases: ["小狗", "狗狗"] },
  { id: "animal_fox", name: "小紅狐", group: "animal", emoji: "🦊", render: "emoji_puppet", aliases: ["狐狸", "紅狐"] },
  { id: "animal_sheep", name: "綿羊", group: "animal", emoji: "🐑", render: "emoji_puppet", aliases: ["小羊", "羊咩咩"] },
  { id: "animal_deer", name: "小鹿", group: "animal", emoji: "🦌", render: "emoji_puppet", aliases: ["梅花鹿"] },
];

// ── 16 項固定動作指令白名單 ──
export const THEATER_ACTIONS = [
  { id: "enter_left", name: "左側進場", category: "move", icon: "➡️", hints: ["走進來", "登場", "從左邊跑來", "悄悄出現"], regex: /從?左邊?.{0,4}(?:進場|走進|跑進|出現|登場)|(?:走進來|登場了?|上場)|\b(?:enter|walk|run)(?:s|ed|ing)?\b/i },
  { id: "enter_right", name: "右側進場", category: "move", icon: "⬅️", hints: ["從右邊來", "衝出來", "右邊現身"], regex: /從?右邊.{0,4}(?:進場|走進|跑進|衝出|出現|登場)|衝出來/ },
  { id: "move_to", name: "走近對方", category: "move", icon: "🚶", hints: ["走上前", "靠近", "跑到身旁", "湊過去"], regex: /走上前|走近|靠近|跑到.{0,4}(?:旁|身邊|面前)|湊過去/ },
  { id: "retreat", name: "後退逃跑", category: "move", icon: "🏃", hints: ["往後退", "逃跑", "退後兩步", "躲起來"], regex: /後退|退後|逃跑|躲起來|溜走|嚇跑/ },
  { id: "exit", name: "退場", category: "move", icon: "👋", hints: ["離開", "回家", "消失在幕後", "道別離開"], regex: /退場|離開|回家|消失在|告別|\bleav(?:e|es|ing)\b/i },

  { id: "jump", name: "跳躍", category: "body", icon: "🦘", hints: ["跳起來", "蹦蹦跳跳", "躍起", "跳上舞台"], regex: /跳起來?|蹦蹦跳跳|躍起|一躍|跳躍|彈跳|\bjump(?:s|ed|ing)?\b/i },
  { id: "wave", name: "揮手", category: "body", icon: "🙋", hints: ["揮揮手", "打招呼", "招手", "早安揮手"], regex: /揮揮?手|招招?手|打招呼|\bwave(?:s|d|ing)?\b/i },
  { id: "bow", name: "鞠躬", category: "body", icon: "🙇", hints: ["鞠躬", "敬禮", "道謝", "道歉"], regex: /鞠躬|敬禮|彎腰|道謝|道歉|\bbow(?:s|ed|ing)?\b|\bthank you\b/i },
  { id: "nod_shake", name: "點頭搖頭", category: "body", icon: "🙂", hints: ["點點頭", "答應", "搖搖頭", "拒絕"], regex: /點點?頭|搖搖?頭|\bnod(?:s|ded|ding)?\b/i },
  { id: "shiver", name: "發抖", category: "body", icon: "🥶", hints: ["發抖", "嚇一跳", "縮起肩膀", "抖不停"], regex: /發抖|抖不停|顫抖|縮起|嚇得|直打哆嗦|冷得|\bshiver(?:s|ed|ing)?\b/i },
  { id: "spin", name: "轉圈慶祝", category: "body", icon: "💃", hints: ["轉圈圈", "手舞足蹈", "歡呼", "慶祝"], regex: /轉圈|歡呼|手舞足蹈|慶祝|飛舞|\bspin(?:s|ning)?\b|\bdanc(?:e|es|ed|ing)\b/i },

  { id: "emo_happy", name: "開心光芒", category: "emotion", icon: "✨", hints: ["開心", "微笑", "眼睛一亮", "高興", "喜孜孜"], regex: /開心|高興|微笑|笑咪咪|哈哈大笑|喜悅|快樂|興奮|眼睛一亮|\bhappy\b|\bsmil(?:e|es|ed|ing)\b/i },
  { id: "emo_angry", name: "生氣冒火", category: "emotion", icon: "💢", hints: ["生氣", "跺腳", "氣呼呼", "皺眉", "怒吼"], regex: /生氣|氣呼呼|跺腳|發火|憤怒|怒吼|皺眉|\bangry\b/i },
  { id: "emo_sad", name: "難過落淚", category: "emotion", icon: "💧", hints: ["難過", "嘆氣", "掉眼淚", "委屈", "傷心"], regex: /難過|傷心|掉眼淚|哭了|落淚|嘆氣|委屈|\bsad\b|\bcry(?:ing)?\b/i },
  { id: "emo_surprise", name: "驚訝困惑", category: "emotion", icon: "❗", hints: ["嚇一大跳", "歪頭困惑", "不敢相信", "愣住"], regex: /驚訝|嚇一大?跳|不敢相信|愣住|害羞|臉紅|困惑|歪頭|\bsurpris(?:e|ed|ing)\b/i },
  { id: "prop_spotlight", name: "道具與聚光", category: "stage", icon: "🔦", hints: ["拿出麵包", "遞出信件", "亮起聚光燈", "舉起書"], regex: /拿出|遞出|遞給|捧著|舉起|放下|聚光燈|照亮|燈光|\b(?:hold|holds|holding|give|gives|giving)\b/i },
];

// ── 18 項修辭法與核心句型魔法特效庫（對齊國小 1–6 年級課綱、收緊假陽性） ──
export const THEATER_RHETORIC = [
  // 中文修辭法（9 項）
  {
    id: "rh_simile", group: "rhetoric", lang: "zh", name: "譬喻法", grade: "3–6", icon: "🌟",
    skeleton: "甲像乙一樣／彷彿……／宛如……",
    hints: ["像剛曬完太陽的雲朵一樣", "彷彿會說話的星星", "快得像閃電"],
    fx: "fx_simile_halo", stageDesc: "舞台浮現夢幻金光與意象剪影框",
    regex: /(?<![偶圖頭肖錄不])(?:彷彿|宛如|猶如|好似)(?![是要快會還沒在])[^，,。！？!?]{2,18}|(?:(?<![偶圖頭肖錄不])像(?!(?:這樣|那樣|什麼|誰))[^，,。！？!?]{1,16}(?:一樣|一般|似的|般))|好像(?!(?:要|快|會|是|有|沒|很|太|忘|在|下|被|給|也|都|好|不))[^，,。！？!?]{2,16}(?:一樣|一般|似的|的雲|的星|的花|的火|的雪|的風|的太陽|的月亮|的鑽石)/,
  },
  {
    id: "rh_personify", group: "rhetoric", lang: "zh", name: "擬人法", grade: "3–6", icon: "🌻",
    skeleton: "（太陽／風／樹／花／麵包）笑了／點頭／唱歌",
    hints: ["太陽公公笑了", "微風輕輕呼喚", "小花向我們點頭"],
    fx: "fx_nature_alive", stageDesc: "背景太陽、樹木與雲朵跟著眨眼搖擺",
    regex: /(?:太陽|月亮|星星|微風|風兒|大樹|小樹|樹葉|花兒|小花|花朵|白雲|烏雲|雨滴|彩虹|書本|蛋糕|可頌|麵包|時鐘|河水).{0,6}(?:笑|微笑|哭|點頭|招手|揮手|擁抱|唱歌|跳舞|呼喚|打呵欠|伸懶腰|害羞|開心|生氣|嘆氣|眨眼|說話|叮嚀|睡著|醒來)/,
  },
  {
    id: "rh_hyperbole", group: "rhetoric", lang: "zh", name: "誇飾法", grade: "4–6", icon: "💥",
    skeleton: "高得碰到雲／震耳欲聾／香到外太空",
    hints: ["震耳欲聾的笑聲", "等了好像一百年", "香到外太空"],
    fx: "fx_hyperbole_pop", stageDesc: "誇張彈性伸縮動畫與微震衝擊波",
    regex: /震耳欲聾|哭成.{0,3}河|飛上天|碰到雲|比屋頂還高|等了一百年|香到外太空|笑到肚子痛|大得像山|撞破|餓扁|笑破肚皮|天崩地裂|快如閃電|嚇破膽/,
  },
  {
    id: "rh_parallel", group: "rhetoric", lang: "zh", name: "排比法", grade: "4–6", icon: "🎯",
    skeleton: "有的……有的……有的……／時而……時而……時而……",
    hints: ["有的唱歌，有的跳舞，有的拍手", "時而微笑，時而驚呼，時而跳躍"],
    fx: "fx_triple_spot", stageDesc: "三連拍聚光燈掃描＋節奏鼓點＋紙花三連發",
    regex: /有的.{1,14}有的.{1,14}有的|時而.{1,14}時而.{1,14}時而|一會兒.{1,14}一會兒.{1,14}一會兒|像.{1,10}[，,、]\s*像.{1,10}[，,、]\s*像/,
  },
  {
    id: "rh_question", group: "rhetoric", lang: "zh", name: "設問法", grade: "3–6", icon: "❓",
    skeleton: "難道……嗎？（激問）／為什麼……？原來是……（提問）",
    hints: ["難道他忘記約定了嗎？", "怎麼會變成這樣呢？", "為什麼麵包這麼香？原來是用了蜂蜜！"],
    fx: "fx_question_zoom", stageDesc: "巨型問號浮動＋聚光縮小聚焦＋懸疑弦樂",
    regex: /難道.{1,18}(?:嗎|呢|嗎？|呢？|[？?])|不是.{1,12}嗎[？?]?|怎麼會.{1,14}呢[？?]?|何必.{1,14}呢[？?]?|(?:為什麼|究竟).{1,16}[？?].{0,4}(?:原來|答案|因為)/,
  },
  {
    id: "rh_exclaim", group: "rhetoric", lang: "zh", name: "感嘆法", grade: "1–6", icon: "🎉",
    skeleton: "太棒了！／好香的麵包啊！／多麼……啊！",
    hints: ["哇！真是太精彩了！", "好香的麵包啊！", "多麼美麗的夜晚啊！"],
    fx: "fx_exclaim_burst", stageDesc: "動態放大字幕條＋彩帶衝擊波",
    regex: /多麼.{1,12}[啊呀！!]|好.{1,8}[啊呀喔][！!]|真.{1,10}[啊呀！!]|(?:哇|哎呀|天啊|太棒了|太好了|真漂亮|真美麗|好可怕|好厲害)[^。]{0,12}[！!]/,
  },
  {
    id: "rh_redup", group: "rhetoric", lang: "zh", name: "疊字詞", grade: "1–3", icon: "✨",
    skeleton: "蹦蹦跳跳／輕輕地／亮晶晶／紅通通",
    hints: ["蹦蹦跳跳", "開開心心", "亮晶晶", "毛茸茸", "笑瞇瞇"],
    fx: "fx_sparkle", stageDesc: "角色帶韻律彈跳＋周圍飄散閃光微粒",
    regex: /蹦蹦跳跳|開開心心|高高興興|快快樂樂|熱熱鬧鬧|乾乾淨淨|輕輕|慢慢|悄悄|亮晶晶|閃閃發亮|暖呼呼|香噴噴|綠油油|圓滾滾|胖嘟嘟|紅通通|毛茸茸|滑溜溜|甜絲絲|氣呼呼|笑[咪瞇][咪瞇]|靜悄悄|急匆匆|搖搖晃晃/,
  },
  {
    id: "rh_contrast", group: "rhetoric", lang: "zh", name: "映襯對比", grade: "5–6", icon: "🌗",
    skeleton: "明明……卻……／外頭冷冷的，屋裡暖暖的",
    hints: ["外頭刮起冷風，屋裡卻溫暖明亮", "他明明很害怕，卻勇敢站了出來"],
    fx: "fx_dual_light", stageDesc: "左右雙色分割舞台光（冷藍 vs 暖金）",
    regex: /明明.{1,18}卻|(?:外頭|外面).{1,16}(?:屋裡|裡面)|(?:冷|寒).{1,14}(?:暖|熱)|(?:黑|暗).{1,14}(?:亮|明)|害怕.{1,12}勇敢|大哭.{1,10}大笑/,
  },
  {
    id: "rh_senses", group: "rhetoric", lang: "zh", name: "五感摹寫", grade: "3–6", icon: "👃",
    skeleton: "香噴噴／轟隆隆／軟綿綿／五彩繽紛／卡滋卡滋",
    hints: ["飄出香噴噴的奶油味", "咬下去卡滋卡滋響", "五彩繽紛的舞台燈"],
    fx: "fx_sensory_wave", stageDesc: "香氣波紋、音符與溫冷色溫濾鏡",
    regex: /香噴噴|甜滋滋|酸溜溜|苦澀|鹹鹹|軟綿綿|硬邦邦|冰冰涼涼|冰冷|燙呼呼|暖烘烘|金燦燦|五彩繽紛|耀眼|碧綠|漆黑|亮晃晃|烏漆抹黑|轟隆隆|叮叮噹噹|叮咚|卡滋卡滋|咕嚕咕嚕|嘩啦嘩啦|沙沙聲|吱吱喳喳/,
  },

  // 中文核心句型（5 項）
  {
    id: "sp_cause", group: "pattern", lang: "zh", name: "因果句", grade: "2–6", icon: "💡",
    skeleton: "因為……所以……／既然……就……",
    hints: ["因為大家幫忙，所以蛋糕烤好了"],
    fx: "fx_cause_bulb", stageDesc: "聚光先照原因，再亮起燈泡切至結果",
    regex: /因為.{1,22}所以|既然.{1,22}就|由於.{1,22}因此/,
  },
  {
    id: "sp_turn", group: "pattern", lang: "zh", name: "轉折句", grade: "3–6", icon: "🔄",
    skeleton: "雖然……但是……／原以為……沒想到……",
    hints: ["原以為下雨了，沒想到雲後出現彩虹", "雖然他很緊張，但是依然微笑上場"],
    fx: "fx_turn_flip", stageDesc: "舞台微翻頁＋燈色反轉＋轉折音效",
    regex: /雖然.{1,22}(?:但是|可是|不過|卻)|(?:原以為|本來|以為).{1,16}(?:沒想到|居然|竟然|卻)|然而/,
  },
  {
    id: "sp_cond", group: "pattern", lang: "zh", name: "假設／條件句", grade: "3–6", icon: "☁️",
    skeleton: "如果……就……／只要……就……／只有……才……",
    hints: ["如果我們一起合唱，星星就會亮起來", "只有齊心合作，才能完成演出"],
    fx: "fx_cloud_dream", stageDesc: "升起半透明想像泡泡雲框",
    regex: /(?:如果|要是|萬一).{1,22}就|只要.{1,22}就|只有.{1,22}才|就算.{1,20}也|無論.{1,20}都/,
  },
  {
    id: "sp_seq", group: "pattern", lang: "zh", name: "順序／並列句", grade: "2–6", icon: "🎞️",
    skeleton: "一邊……一邊……／先……再……最後……",
    hints: ["一邊揮手一邊跳躍", "先鞠躬，再遞出麵包"],
    fx: "fx_multi_beat", stageDesc: "自動將句子拆為多拍連續動作序列",
    regex: /一邊.{1,16}一邊|先.{1,16}再(?!見).{1,16}(?:最後|接著)?/,
  },
  {
    id: "sp_quote", group: "pattern", lang: "zh", name: "引述對話句", grade: "1–6", icon: "💬",
    skeleton: "「……」說／笑著問／小聲叮嚀",
    hints: ["奶霜兔笑著說：「歡迎光臨！」"],
    fx: "fx_bubble_styled", stageDesc: "依語氣切換圓框／鋸齒喊叫框／雲朵低語框",
    regex: /「[^」]{1,90}」|『[^』]{1,90}』|“[^”]{1,90}”|"[^"]{1,90}"/,
  },

  // 英文核心句型（4 項）
  {
    id: "en_greet", group: "en", lang: "en", name: "Greeting", grade: "3–6", icon: "👋",
    skeleton: "Hello! I am... / Nice to meet you! / How are you?",
    hints: ["Hello! I am Cream Bunny. Nice to meet you!"],
    fx: "fx_sparkle", stageDesc: "揮手問候＋愛心星光",
    regex: /\b(?:hello|hi|good\s+(?:morning|afternoon|evening)|nice to meet you|how are you)\b/i,
  },
  {
    id: "en_feel", group: "en", lang: "en", name: "Feelings", grade: "3–6", icon: "💖",
    skeleton: "I feel ... (because ...) / She is excited!",
    hints: ["I feel happy because the sun is smiling!"],
    fx: "fx_cause_bulb", stageDesc: "情緒粒子＋原因聚光燈",
    regex: /\b(?:i|he|she|we|they)\s*(?:feel|feels|am|is|are|'m|'s|'re)\s+(?:so\s+|very\s+)?(?:happy|sad|scared|angry|excited|shy|tired|hungry|nervous|surprised|proud)\b/i,
  },
  {
    id: "en_action", group: "en", lang: "en", name: "Actions (-ing)", grade: "4–6", icon: "🏃",
    skeleton: "is/are jumping, waving, smiling, walking...",
    hints: ["Dr. Bear is waving happily on stage."],
    fx: "fx_multi_beat", stageDesc: "同步觸發對應紙偶肢體動作",
    regex: /\b(?:is|are|am|'m|'s|'re)\s+(?:jumping|running|walking|talking|eating|playing|waving|smiling|laughing|singing|dancing|crying|shivering|bowing|reading|writing|flying|looking|helping|holding)\b/i,
  },
  {
    id: "en_polite", group: "en", lang: "en", name: "Polite Request", grade: "4–6", icon: "🤝",
    skeleton: "Can I...? / Would you like...? / Here you are! / Thank you!",
    hints: ["Would you like some fresh bread? Thank you!"],
    fx: "fx_bubble_styled", stageDesc: "遞出道具＋微笑鞠躬",
    regex: /\b(?:can i|could i|could you|may i|would you like|here you are|you're welcome|excuse me|please|thank you|thanks)\b/i,
  },
];

export const THEATER_BACKDROPS = [
  { id: "plaza", name: "主鎮廣場", icon: "🏛️", sky: ["#9ed0df", "#e6e2cd"], hills: ["#8ba878", "#b3c992"], floor: "#dcd4c1", mood: "day" },
  { id: "eco", name: "翡翠生態鎮", icon: "🌿", sky: ["#9ed5ca", "#dfebd2"], hills: ["#6ea07b", "#a7c894"], floor: "#c6daa2", mood: "day" },
  { id: "harbor", name: "英語商業港", icon: "⚓", sky: ["#7cb4cf", "#d7e8f0"], hills: ["#5d8fa6", "#82bdd0"], floor: "#dfd7c7", mood: "day" },
  { id: "math", name: "數學幾何城", icon: "📐", sky: ["#b9cfe0", "#ece6d1"], hills: ["#899f80", "#cbd6a2"], floor: "#d0daa6", mood: "day" },
  { id: "night_forest", name: "星夜童話林", icon: "🌙", sky: ["#1f304c", "#425c7d"], hills: ["#2e4742", "#476656"], floor: "#5f6e5c", mood: "night" },
  { id: "classroom", name: "溫馨教室台", icon: "🏫", sky: ["#f5e8cf", "#efe0c4"], hills: ["#7f9982", "#c8b392"], floor: "#b99268", mood: "warm" },
];

export const THEATER_PROPS = [
  { id: "prop_bread", name: "剛出爐麵包", icon: "🥐", aliases: ["麵包", "可頌", "吐司", "bread"] },
  { id: "prop_book", name: "魔法故事書", icon: "📘", aliases: ["魔法書", "故事書", "繪本", "書本", "book"] },
  { id: "prop_letter", name: "愛心信件", icon: "💌", aliases: ["信件", "明信片", "情書", "信封", "letter"] },
  { id: "prop_seed", name: "發光種子", icon: "🌱", aliases: ["草地種子", "種子", "小苗", "seed"] },
  { id: "prop_lantern", name: "暖暖燈籠", icon: "🏮", aliases: ["燈籠", "提燈", "紅燈籠", "lantern"] },
  { id: "prop_crystal", name: "知識水晶", icon: "💎", aliases: ["水晶", "寶石", "crystal"] },
  { id: "prop_flower", name: "櫻花花束", icon: "💐", aliases: ["花束", "櫻花花束", "小花", "花朵", "flower"] },
  { id: "prop_apple", name: "紅蘋果", icon: "🍎", aliases: ["蘋果", "apple"] },
  { id: "prop_mic", name: "金色麥克風", icon: "🎤", aliases: ["麥克風", "mic"] },
  { id: "prop_crown", name: "小金皇冠", icon: "👑", aliases: ["皇冠", "crown"] },
];

// 舞台擺設道具與物品庫（去背真實小鎮建築、素材、裝飾與經典道具）
export const THEATER_STAGE_PROPS = [
  // 經典手持／戲劇道具
  ...THEATER_PROPS.map((p) => ({ id: p.id, name: p.name, cat: "item", icon: p.icon, img: "" })),
  // 小鎮／分鎮真實去背建築與造景
  { id: "sp_bld_cafe", name: "文法咖啡館", cat: "scene", icon: "☕", img: "assets/district_sprites/bld_svo_cafe.webp" },
  { id: "sp_bld_lib", name: "圖書館", cat: "scene", icon: "📚", img: "assets/district_sprites/bld_library.webp" },
  { id: "sp_bld_clock", name: "小鎮鐘塔", cat: "scene", icon: "🕰️", img: "assets/district_sprites/bld_clocktower.webp" },
  { id: "sp_bld_dome", name: "生態溫室", cat: "scene", icon: "🌿", img: "assets/district_sprites/bld_eco_dome.webp" },
  { id: "sp_bld_ark", name: "方舟大廳", cat: "scene", icon: "🏛️", img: "assets/district_sprites/bld_biosphere_ark.webp" },
  { id: "sp_bld_mill", name: "水力磨坊", cat: "scene", icon: "💧", img: "assets/district_sprites/bld_hydro_mill.webp" },
  { id: "sp_bld_turb", name: "風力車", cat: "scene", icon: "🌬️", img: "assets/district_sprites/bld_wind_turbine.webp" },
  { id: "sp_bld_well", name: "泉水井", cat: "scene", icon: "⛲", img: "assets/district_sprites/bld_spring_well.webp" },
  { id: "sp_bld_harb", name: "港口燈台", cat: "scene", icon: "⚓", img: "assets/district_sprites/bld_grand_harbor.webp" },
  { id: "sp_bld_cit", name: "黃金堡壘", cat: "scene", icon: "🏰", img: "assets/district_sprites/bld_golden_citadel.webp" },
  { id: "sp_bld_smith", name: "鐵匠鋪", cat: "scene", icon: "🔨", img: "assets/district_sprites/bld_blacksmith.webp" },
  { id: "sp_bld_bank", name: "小鎮銀行", cat: "scene", icon: "💰", img: "assets/district_sprites/bld_bank.webp" },
  { id: "sp_bld_solar", name: "太陽能田", cat: "scene", icon: "☀️", img: "assets/district_sprites/bld_solar_patch.webp" },
  { id: "sp_bld_wet", name: "濕地公園", cat: "scene", icon: "🪷", img: "assets/district_sprites/bld_wetland_park.webp" },
  { id: "sp_bld_meadow", name: "草地花圃", cat: "scene", icon: "🌼", img: "assets/district_sprites/bld_meadow.webp" },
  { id: "sp_bld_pasture", name: "牧場草坡", cat: "scene", icon: "🐑", img: "assets/district_sprites/bld_pasture.webp" },
  // 小鎮／分鎮真實去背物品與頭飾
  { id: "sp_mat_scroll", name: "單字卷軸", cat: "item", icon: "📜", img: "assets/district_sprites/mat_word_scroll.webp" },
  { id: "sp_mat_gear", name: "比例齒輪", cat: "item", icon: "⚙️", img: "assets/district_sprites/mat_ratio_gear.webp" },
  { id: "sp_mat_sun", name: "陽光結晶", cat: "item", icon: "🌞", img: "assets/district_sprites/mat_sun.webp" },
  { id: "sp_mat_water", name: "清泉水滴", cat: "item", icon: "💧", img: "assets/district_sprites/mat_water.webp" },
  { id: "sp_mat_wind", name: "微風羽毛", cat: "item", icon: "🍃", img: "assets/district_sprites/mat_wind.webp" },
  { id: "sp_mat_grass", name: "青草束", cat: "item", icon: "🌿", img: "assets/district_sprites/mat_grass.webp" },
  { id: "sp_mat_sq", name: "單位方塊", cat: "item", icon: "🟧", img: "assets/district_sprites/mat_unit_sq.webp" },
  { id: "sp_prod_wool", name: "軟綿羊毛", cat: "item", icon: "🧶", img: "assets/district_sprites/prod_wool.webp" },
  { id: "sp_prod_energy", name: "能量燈球", cat: "item", icon: "⚡", img: "assets/district_sprites/prod_clean_energy.webp" },
  { id: "sp_cos_crown", name: "語句皇冠", cat: "item", icon: "👑", img: "assets/district_sprites/cosmetic_svo_crown.webp" },
  { id: "sp_cos_gog", name: "生態護目鏡", cat: "item", icon: "🥽", img: "assets/district_sprites/cosmetic_eco_goggles.webp" },
  { id: "sp_cos_mono", name: "幾何單片鏡", cat: "item", icon: "🧐", img: "assets/district_sprites/cosmetic_geo_monocle.webp" },
  { id: "sp_cos_helm", name: "水力頭盔", cat: "item", icon: "⛑️", img: "assets/district_sprites/cosmetic_hydro_helmet.webp" },
  { id: "sp_ship", name: "商船", cat: "scene", icon: "⛵", img: "assets/district_sprites/icon_merchant_ship.webp" },
];

export const THEATER_ACTION_IDS = new Set(THEATER_ACTIONS.map((a) => a.id));
export const THEATER_RHETORIC_IDS = new Set(THEATER_RHETORIC.map((r) => r.id));
export const THEATER_RHETORIC_ONLY_IDS = new Set(THEATER_RHETORIC.filter((r) => r.group === "rhetoric").map((r) => r.id));
export const THEATER_PATTERN_IDS = new Set(THEATER_RHETORIC.filter((r) => r.group !== "rhetoric").map((r) => r.id));
export const THEATER_BACKDROP_IDS = new Set(THEATER_BACKDROPS.map((b) => b.id));
export const THEATER_PROP_IDS = new Set(THEATER_PROPS.map((p) => p.id));

export function getTheaterActorById(id) {
  return THEATER_ACTORS.find((a) => a.id === id) || THEATER_ACTORS[0];
}

export function getTheaterActorsByGroup(groupId) {
  if (!groupId || groupId === "all") return THEATER_ACTORS;
  return THEATER_ACTORS.filter((a) => a.group === groupId);
}

export function getTheaterActionDef(id) {
  return THEATER_ACTIONS.find((a) => a.id === id) || null;
}

export function getTheaterRhetoricDef(id) {
  return THEATER_RHETORIC.find((r) => r.id === id) || null;
}

export function getTheaterBackdropById(id) {
  return THEATER_BACKDROPS.find((b) => b.id === id) || THEATER_BACKDROPS[0];
}

export function createEmptyScript({ title = "我的小鎮新劇", backdropId = "plaza", lang = "zh", assignmentId = null, themeSpec = null } = {}) {
  return {
    id: `scr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    title,
    lang,
    status: "draft",
    featured: false,
    assignmentId,
    themeSpec,
    backdropId,
    castIds: ["npc_bunny", "jigura"],
    stageProps: [],
    avgTier: 1,
    originalStars: 0,
    ticketPrice: 0,
    rhetoricCounts: {},
    scenes: [
      {
        id: "sc_1",
        text: "",
        usedSample: false,
        tier: 1,
        actions: [],
        detectedRhetoric: [],
        detectedPatterns: [],
        stageFx: [],
        aiFeedback: "",
      },
    ],
  };
}

// 示範劇本（每一幕文字、標籤、等階皆與 parseSceneLocally 100% 一致）
export const THEATER_DEMO_SCRIPTS = [
  {
    id: "demo_bakery_jigura",
    title: "吉古拉也愛香噴噴麵包",
    authorName: "紙雕示範劇場",
    lang: "zh",
    status: "published",
    featured: true,
    backdropId: "plaza",
    castIds: ["npc_bunny", "jigura", "principal"],
    ticketPrice: 0,
    avgTier: 3,
    originalStars: 3,
    scenes: [
      {
        id: "ds_1",
        tier: 1,
        usedSample: false,
        text: "吉古拉來 拿麵包 說好吃",
        detectedRhetoric: [],
        detectedPatterns: [],
        stageFx: [],
        actions: [
          { t: 0.0, actor: "jigura", cmd: "enter_left", note: "登場" },
          { t: 0.9, actor: "jigura", cmd: "prop_spotlight", propId: "prop_bread", note: "拿起麵包" },
          { t: 1.4, actor: "jigura", cmd: "say", text: "好吃", bubble: "round" },
        ],
        aiFeedback: "初稿彩排：角色、動作與台詞重點都齊了！試著把零碎詞連成一句，加上神態和引號吧！",
      },
      {
        id: "ds_2",
        tier: 2,
        usedSample: false,
        text: "吉古拉蹦蹦跳跳進場，開心地對奶霜兔揮揮手說：「早安，麵包好香。」",
        detectedRhetoric: ["rh_redup"],
        detectedPatterns: ["sp_quote"],
        stageFx: ["fx_sparkle", "fx_bubble_styled"],
        actions: [
          { t: 0.0, actor: "jigura", cmd: "enter_left", note: "蹦跳進場" },
          { t: 0.7, actor: "jigura", cmd: "jump", note: "跳躍" },
          { t: 1.2, actor: "jigura", cmd: "wave", note: "揮揮手" },
          { t: 1.6, actor: "jigura", cmd: "emo_happy", note: "開心光芒" },
          { t: 1.9, actor: "npc_bunny", cmd: "wave", note: "微笑回應" },
          { t: 2.1, actor: "jigura", cmd: "say", text: "早安，麵包好香。", bubble: "round" },
        ],
        aiFeedback: "生動演出：比上一幕多了疊字「蹦蹦跳跳」和完整引號對話，紙偶立刻活了起來！",
      },
      {
        id: "ds_3",
        tier: 3,
        usedSample: false,
        text: "外頭刮起冷風，屋裡卻暖呼呼的！雖然女校長從右邊登場，但是奶霜兔依然笑著遞出麵包說：「這盤可頌香噴噴的，彷彿剛曬過太陽的雲朵一樣！」",
        detectedRhetoric: ["rh_simile", "rh_redup", "rh_contrast", "rh_senses"],
        detectedPatterns: ["sp_turn", "sp_quote"],
        stageFx: ["fx_simile_halo", "fx_dual_light", "fx_sparkle", "fx_sensory_wave", "fx_turn_flip", "fx_bubble_styled", "fx_confetti"],
        actions: [
          { t: 0.0, actor: "principal", cmd: "enter_right", note: "右側登場" },
          { t: 0.9, actor: "npc_bunny", cmd: "prop_spotlight", propId: "prop_bread", note: "遞出麵包" },
          { t: 1.5, actor: "npc_bunny", cmd: "bow", note: "微笑致意" },
          { t: 1.9, actor: "npc_bunny", cmd: "say", text: "這盤可頌香噴噴的，彷彿剛曬過太陽的雲朵一樣！", bubble: "round" },
          { t: 3.2, actor: "jigura", cmd: "spin", note: "歡呼慶祝" },
        ],
        aiFeedback: "劇場大師！同時運用「冷暖映襯對比、轉折句、五感與譬喻法」，把蓬鬆可頌比喻成雲朵，全場聚光燈與紙花為你亮起！",
      },
    ],
  },
];
