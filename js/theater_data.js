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
  { id: "pet", label: "學科夥伴", icon: "🐾" },
  { id: "animal", label: "森林動物", icon: "🦊" },
];

// 收錄全專案找得到的角色（移除易誤判的單字中文別名，搭配 parser 最長優先與區間遮罩）
export const THEATER_ACTORS = [
  // ── 主角（玩家） ──
  { id: "player", name: "我自己", group: "player", emoji: "🧑‍🎨", render: "player", aliases: ["主角", "玩家", "小鎮長"] },

  // ── 主鎮 10 大 NPC ──
  { id: "npc_bear", name: "熊博士", group: "npc", emoji: "🐻", render: "sheet2x2", sheet: "assets/pets/npc_townhall_bear.webp?v=388", aliases: ["市政廳長", "廳長熊", "Dr. Bear"] },
  { id: "npc_bunny", name: "奶霜兔", group: "npc", emoji: "🐰", render: "sheet2x2", sheet: "assets/pets/npc_bakery_bunny.webp?v=388", aliases: ["麵包師", "奶霜", "麵包兔", "Cream Bunny"] },
  { id: "npc_owl", name: "咕咕博士", group: "npc", emoji: "🦉", render: "sheet2x2", sheet: "assets/pets/pet_english_1.webp?v=388", aliases: ["咕咕", "貓頭鷹", "書局老闆", "Prof. Owl"] },
  { id: "npc_turtle", name: "小龜吉", group: "npc", emoji: "🐢", render: "sheet2x2", sheet: "assets/pets/pet_social_1.webp?v=388", aliases: ["龜吉", "小烏龜", "市集老闆"] },
  { id: "npc_fox", name: "赤尾郵差", group: "npc", emoji: "🦊", render: "sheet2x2", sheet: "assets/pets/npc_post_fox.webp?v=388", aliases: ["赤尾", "狐狸郵差", "郵差先生"] },
  { id: "npc_panda", name: "花茶團子", group: "npc", emoji: "🐼", render: "sheet2x2", sheet: "assets/pets/npc_gazebo_panda.webp?v=388", aliases: ["團子", "熊貓", "花茶熊貓"] },
  { id: "npc_raccoon", name: "墨寶狸", group: "npc", emoji: "🦝", render: "sheet2x2", sheet: "assets/pets/pet_chinese_1.webp?v=388", aliases: ["墨寶", "狸貓"] },
  { id: "npc_shiba", name: "柴柴農夫", group: "npc", emoji: "🐕", render: "sheet2x2", sheet: "assets/pets/pet_math_1.webp?v=388", aliases: ["柴柴", "柴犬農夫"] },
  { id: "npc_cat", name: "喵喵站長", group: "npc", emoji: "🐱", render: "sheet2x2", sheet: "assets/pets/pet_science_1.webp?v=388", aliases: ["喵喵", "橘貓站長", "火車站長"] },
  { id: "npc_penguin", name: "波波館長", group: "npc", emoji: "🐧", render: "sheet2x2", sheet: "assets/pets/npc_theater_penguin.webp?v=388", aliases: ["波波", "企鵝館長", "小鎮導演", "劇場館長", "館長", "Director Bobo", "Bobo"] },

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

// ── 28 項 Cinetic 劇場動作、飛射道具與運鏡指令白名單 ──
export const THEATER_ACTIONS = [
  // 走位與進出鏡（Move / Staging）
  { id: "enter_left", name: "左側進場", category: "move", icon: "➡️", hints: ["從左邊走進來", "登場", "從左邊跑來", "悄悄出現"], regex: /從?左邊?.{0,4}(?:進場|走進|跑進|出現|登場|衝進)|(?:走進來|登場了?|上場)|\benter(?:s|ed|ing)?\b|\bwalks?\s+(?:in|into)\b/i },
  { id: "enter_right", name: "右側進場", category: "move", icon: "⬅️", hints: ["從右邊衝出來", "右邊現身", "從右邊登場"], regex: /從?右邊.{0,4}(?:進場|走進|跑進|衝出|衝進|出現|登場)|衝出來/ },
  { id: "move_to", name: "走近對方", category: "move", icon: "🚶", hints: ["走上前", "靠近", "跑到身旁", "湊過去"], regex: /走上前|走近|靠近|跑到.{0,4}(?:旁|身邊|面前)|湊過去|邁步走向/ },
  { id: "dash_across", name: "飛奔穿越", category: "move", icon: "💨", hints: ["飛奔過去", "衝過舞台", "疾馳穿越", "一路狂奔"], regex: /飛奔|衝過|狂奔|穿越舞台|追著跑|一溜煙衝|衝來衝去|奔跑|\b(?:dash|sprint|rush|chase)(?:es|ed|ing)?\b/i },
  { id: "peek", name: "幕邊偷看", category: "move", icon: "👀", hints: ["從幕邊探頭", "偷偷探頭", "探出頭張望"], regex: /探頭|偷看|探出頭|躲在幕後張望|鬼鬼祟祟|\bpeek(?:s|ed|ing)?\b/i },
  { id: "retreat", name: "後退閃避", category: "move", icon: "🏃", hints: ["往後退", "閃開", "退後兩步", "躲起來"], regex: /後退|退後|閃避|閃開|逃跑|躲起來|躲到|溜走|嚇跑|縮到.{0,4}後/ },
  { id: "exit_left", name: "左邊出鏡", category: "move", icon: "↩️", hints: ["從左邊逃走", "衝出左邊鏡頭", "向左退場"], regex: /(?:往|向|從)左.{0,4}(?:逃|退場|衝出|跑掉|離開|出鏡)|向左溜走/ },
  { id: "exit", name: "右側出鏡", category: "move", icon: "👋", hints: ["退場", "衝出右邊鏡頭", "離開舞台", "消失在幕後"], regex: /退場|出鏡|離開|回家|消失在|告別|衝下台|跑掉|\bleav(?:e|es|ing)\b|\bexit(?:s|ed|ing)?\b/i },

  // 肢體動作（Body）
  { id: "jump", name: "跳躍", category: "body", icon: "🦘", hints: ["跳起來", "蹦蹦跳跳", "躍起", "跳上舞台"], regex: /跳起來?|蹦蹦跳跳|躍起|一躍|跳躍|彈跳|\bjump(?:s|ed|ing)?\b/i },
  { id: "fly_up", name: "飛天浮起", category: "body", icon: "🚀", hints: ["飛起來", "飄在半空中", "騰空起飛"], regex: /飛起來|飛上天|騰空|飄在.{0,3}空|飄進|飄起來|起飛|\bfl(?:y|ies|ying)\b|\bfloat(?:s|ed|ing)?\b/i },
  { id: "wave", name: "揮手", category: "body", icon: "🙋", hints: ["揮揮手", "打招呼", "招手", "早安揮手"], regex: /揮揮?手|招招?手|打招呼|\bwave(?:s|d|ing)?\b/i },
  { id: "bow", name: "鞠躬", category: "body", icon: "🙇", hints: ["鞠躬", "敬禮", "道謝", "道歉"], regex: /鞠躬|敬禮|彎腰|道謝|道歉|\bbow(?:s|ed|ing)?\b|\bthank you\b/i },
  { id: "nod_shake", name: "點頭搖頭", category: "body", icon: "🙂", hints: ["點點頭", "答應", "搖搖頭", "拒絕"], regex: /點點?頭|搖搖?頭|\bnod(?:s|ded|ding)?\b/i },
  { id: "shiver", name: "發抖", category: "body", icon: "🥶", hints: ["發抖", "嚇一跳", "縮起肩膀", "抖不停"], regex: /發抖|抖不停|顫抖|縮起|嚇得|直打哆嗦|冷得|\bshiver(?:s|ed|ing)?\b/i },
  { id: "spin", name: "轉圈慶祝", category: "body", icon: "💃", hints: ["轉圈圈", "手舞足蹈", "歡呼", "慶祝"], regex: /轉圈|歡呼|手舞足蹈|慶祝|飛舞|甩得|\bspin(?:s|ning)?\b|\bdanc(?:e|es|ed|ing)\b/i },

  // 情緒反應（Emotion）
  { id: "emo_happy", name: "開心光芒", category: "emotion", icon: "✨", hints: ["開心", "微笑", "眼睛一亮", "高興", "喜孜孜"], regex: /開心|高興|微笑|笑咪咪|哈哈大笑|喜悅|快樂|興奮|眼睛一亮|\bhappy\b|\bsmil(?:e|es|ed|ing)\b/i },
  { id: "emo_angry", name: "生氣冒火", category: "emotion", icon: "💢", hints: ["生氣", "跺腳", "氣呼呼", "皺眉", "怒吼"], regex: /生氣|氣呼呼|跺腳|發火|憤怒|怒吼|皺眉|吹哨|(?<!\bnot\s)\bangry\b/i },
  { id: "emo_sad", name: "難過落淚", category: "emotion", icon: "💧", hints: ["難過", "嘆氣", "掉眼淚", "委屈", "傷心"], regex: /難過|傷心|掉眼淚|哭了|落淚|嘆氣|委屈|\bsad\b|\bcr(?:y|ies|ying)\b/i },
  { id: "emo_surprise", name: "驚訝困惑", category: "emotion", icon: "❗", hints: ["嚇一大跳", "歪頭困惑", "不敢相信", "愣住"], regex: /驚訝|嚇一大?跳|不敢相信|愣住|害羞|臉紅|困惑|歪頭|頭昏|\bsurpris(?:e|ed|ing)\b/i },

  // 道具與飛射（Props & Projectiles）
  { id: "prop_spotlight", name: "舉起道具", category: "stage", icon: "🎁", hints: ["拿出麵包", "遞出信件", "舉起魔法書", "捧著花束"], regex: /拿出|遞出|遞給|捧著|舉起|放下|亮出|奉上|彈出|\b(?:hold|holds|holding|give|gives|giving)\b/i },
  { id: "throw_prop", name: "丟出物品", category: "stage", icon: "☄️", hints: ["丟出可頌", "拋出紙飛機", "扔向對方", "朝空中一拋"], regex: /丟出|丟向|丟過去|拋出|拋向|扔出|扔向|飛出去|飛向|飛過去|射出|砸中|接住|\b(?:throw|throws|threw|toss|tosses|tossed|flung)\b/i },
  { id: "drop_prop", name: "天降物品", category: "stage", icon: "🌠", hints: ["從天而降", "掉下來", "天上掉下", "砰一聲落下"], regex: /從天而降|掉下來|砸下來|天上落下|天上掉下|\bfall(?:s|ing)?\s+from\b|\bdrop(?:s|ped)?\b/i },

  // 運鏡與舞台光（Camera & Lighting）
  { id: "cam_zoom_in", name: "推近特寫", category: "camera", icon: "🔍", hints: ["鏡頭推近", "拉近特寫", "特寫表情"], regex: /鏡頭推近|推近特寫|拉近特寫|鏡頭拉近|特寫|\bzoom(?:s|ed|ing)?\s+in\b|\bclose[- ]?up\b/i },
  { id: "cam_zoom_out", name: "拉遠全景", category: "camera", icon: "🌄", hints: ["鏡頭拉遠", "拉開全景", "映出整座森林"], regex: /鏡頭拉遠|拉開全景|全景|退遠鏡頭|\bzoom(?:s|ed|ing)?\s+out\b|\bwide\s+shot\b/i },
  { id: "cam_pan_left", name: "向左搖鏡", category: "camera", icon: "⏪", hints: ["鏡頭向左", "往左掃過", "向左搖鏡"], regex: /鏡頭向左|鏡頭往左|向左搖鏡|往左掃|向左轉鏡頭|\bpan(?:s|ned|ning)?\s+left\b/i },
  { id: "cam_pan_right", name: "向右搖鏡", category: "camera", icon: "⏩", hints: ["鏡頭向右", "往右掃過", "向右搖鏡"], regex: /鏡頭向右|鏡頭往右|向右搖鏡|往右掃|向右轉鏡頭|\bpan(?:s|ned|ning)?\s+right\b/i },
  { id: "cam_shake", name: "震動衝擊", category: "camera", icon: "💥", hints: ["大地搖晃", "轟隆隆", "畫面一震"], regex: /鏡頭.{0,3}(?:震|晃|抖)|畫面一震|天搖地動|轟隆隆|跟著晃|抖了一下|\bshake(?:s|d|ing)?\b/i },
  { id: "spotlight_actor", name: "追光打亮", category: "camera", icon: "🔦", hints: ["陽光灑落", "照亮", "追光燈"], regex: /追光燈?|聚光燈|照亮|燈光聚焦|灑在|暖光|\bspotlight\b|\bsunlight\b/i },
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
    regex: /震耳欲聾|哭成.{0,3}河|飛上天|碰到雲|比屋頂還高|等了一百年|香到外太空|笑[到得]肚子痛|大得像山|撞破|餓扁|笑破肚皮|天崩地裂|快如閃電|嚇破膽/,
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

  // 英文核心句型（12 項：一律用國小生看得懂的中文名稱，滑鼠移入看英文句型與例句！）
  {
    id: "en_greet", group: "en", lang: "en", name: "打招呼", grade: "3–6", icon: "👋",
    skeleton: "Hello! / Good morning! / Nice to meet you!",
    hints: ["Hello! I am Cream Bunny. Nice to meet you!"],
    fx: "fx_sparkle", stageDesc: "揮手問候＋愛心星光",
    regex: /\b(?:hello|hi|good\s+(?:morning|afternoon|evening)|nice to meet you|how are you)\b/i,
  },
  {
    id: "en_feel", group: "en", lang: "en", name: "說心情", grade: "3–6", icon: "💖",
    skeleton: "I feel happy! / She is excited! / He is hungry!",
    hints: ["I feel happy because the sun is smiling!"],
    fx: "fx_cause_bulb", stageDesc: "情緒粒子＋暖光聚焦",
    regex: /\b(?:i|he|she|we|they|[a-z]+)\s*(?:feel|feels|am|is|are|'m|'s|'re)\s+(?:so\s+|very\s+|not\s+)?(?:happy|sad|scared|angry|excited|shy|tired|hungry|nervous|surprised|proud|afraid|glad)\b/i,
  },
  {
    id: "en_action", group: "en", lang: "en", name: "正在做什麼", grade: "4–6", icon: "🏃",
    skeleton: "He is jumping / running / waving / smiling.",
    hints: ["Dr. Bear is waving happily on stage."],
    fx: "fx_multi_beat", stageDesc: "同步觸發對應紙偶肢體動作",
    regex: /\b(?:is|are|am|'m|'s|'re)\s+(?:jumping|running|walking|talking|eating|playing|waving|smiling|laughing|singing|dancing|crying|shivering|bowing|reading|writing|flying|looking|helping|holding|hiding|sleeping)\b/i,
  },
  {
    id: "en_polite", group: "en", lang: "en", name: "禮貌請幫忙", grade: "4–6", icon: "🤝",
    skeleton: "Can I...? / Please... / Here you are! / Thank you!",
    hints: ["Here you are! Please don't eat my shop!"],
    fx: "fx_bubble_styled", stageDesc: "遞出道具＋微笑鞠躬",
    regex: /\b(?:can i|could i|could you|may i|would you like|here you are|you're welcome|excuse me|please|thank you|thanks|sorry)\b/i,
  },
  {
    id: "en_where", group: "en", lang: "en", name: "說地點位置", grade: "3–6", icon: "📍",
    skeleton: "in / on / under / behind / next to / across ...",
    hints: ["She is hiding behind the big tree.", "He rushes across the sunny harbor."],
    fx: "fx_sensory_wave", stageDesc: "強化場景層次與走位感",
    regex: /\b(?:under|behind|in front of|next to|between|across|around|toward|into|near|beside)\s+(?:the|a|an|my|his|her)\b/i,
  },
  {
    id: "en_like", group: "en", lang: "en", name: "喜歡與想要", grade: "3–6", icon: "⭐",
    skeleton: "I like... / I want... / Let's...!",
    hints: ["I like warm bread!", "Let's play together!"],
    fx: "fx_sparkle", stageDesc: "角色開心發光＋飄散星星",
    regex: /\b(?:i|we|he|she|they)\s+(?:like|likes|love|loves|want|wants|need|needs)\s+|\blet's\s+[a-z]+/i,
  },
  {
    id: "en_can", group: "en", lang: "en", name: "會不會做", grade: "3–6", icon: "💪",
    skeleton: "I can...! / He can't... / Can you...?",
    hints: ["I can fly like a bird!", "Oh no, I can't find my book!"],
    fx: "fx_sparkle", stageDesc: "角色自信跳躍＋星光提示",
    regex: /\b(?:i|you|he|she|we|they)\s+(?:can|can't|cannot|could|couldn't)\s+[a-z]+|\bcan\s+(?:i|you|we|he|she)\s+[a-z]+/i,
  },
  {
    id: "en_because", group: "en", lang: "en", name: "因為…所以…", grade: "4–6", icon: "💡",
    skeleton: "... because ... / So ...",
    hints: ["She runs away because she is scared!"],
    fx: "fx_cause_bulb", stageDesc: "亮起原因靈感燈泡",
    regex: /\bbecause\b|\bso\s+(?:he|she|i|we|they)\b/i,
  },
  {
    id: "en_time", group: "en", lang: "en", name: "時間順序詞", grade: "4–6", icon: "⏱️",
    skeleton: "First, ... / Then, ... / Soon ... / Finally, ...",
    hints: ["Soon she peeks back in.", "Finally, everyone laughs together!"],
    fx: "fx_multi_beat", stageDesc: "自動銜接多拍故事節奏",
    regex: /\b(?:first|next|then|soon|suddenly|just then|finally|at last|after that|later)\b/i,
  },
  {
    id: "en_describe", group: "en", lang: "en", name: "形容詞描述", grade: "3–6", icon: "🎨",
    skeleton: "warm golden bread / big heavy steps / little shop",
    hints: ["She tosses a warm golden croissant."],
    fx: "fx_simile_halo", stageDesc: "浮現柔光氛圍粒子",
    regex: /\b(?:warm|cold|sunny|golden|soft|sweet|big|small|little|tiny|huge|heavy|bright|dark|cute|funny|silly|magic|fresh|quiet|loud)\s+(?:[a-z]+\s+)?[a-z]+\b/i,
  },
  {
    id: "en_question", group: "en", lang: "en", name: "問問題句", grade: "3–6", icon: "❓",
    skeleton: "What...? / Where...? / Why...? / Who...?",
    hints: ["Where is my lunch box?", "Why are you crying?"],
    fx: "fx_question_zoom", stageDesc: "浮動問號＋懸疑音效",
    regex: /\b(?:what|where|who|why|when|how)\b[^.?!]{1,40}\?/i,
  },
  {
    id: "en_dialogue", group: "en", lang: "en", name: "英文對話框", grade: "3–6", icon: "💬",
    skeleton: "\"Wait for me!\" / \"Thank you!\"",
    hints: ["\"Hello, friends!\" says Prof. Owl."],
    fx: "fx_bubble_styled", stageDesc: "彈出清晰角色對話氣泡",
    regex: /"[^"]{2,90}"/,
  },
];

// 英文常用動作詞（點擊插入游標處，寫進去舞台真的會動！）
export const THEATER_EN_ACTIONS = [
  { id: "dash_across", word: "rush / run", zh: "飛奔衝過去", icon: "💨", insert: "rushes across ", tip: "例：Jigura rushes across the sunny plaza." },
  { id: "peek", word: "peek", zh: "偷偷探頭", icon: "👀", insert: "peeks out ", tip: "例：Cream Bunny peeks out behind the tree." },
  { id: "jump", word: "jump", zh: "跳起來", icon: "🦘", insert: "jumps up ", tip: "例：Everyone jumps up with joy!" },
  { id: "fly_up", word: "fly / float", zh: "飛起來", icon: "🚀", insert: "flies up ", tip: "例：Prof. Owl flies up into the sky." },
  { id: "wave", word: "wave", zh: "揮揮手", icon: "🙋", insert: "waves happily ", tip: "例：Dr. Bear waves happily to us." },
  { id: "bow", word: "bow", zh: "鞠躬道謝", icon: "🙇", insert: "bows politely ", tip: "例：She bows politely and says, \"Thank you!\"" },
  { id: "nod_shake", word: "nod", zh: "點點頭", icon: "🙂", insert: "nods ", tip: "例：The principal nods and smiles." },
  { id: "shiver", word: "shiver", zh: "嚇得發抖", icon: "🥶", insert: "shivers ", tip: "例：The little turtle shivers in the wind." },
  { id: "spin", word: "spin / dance", zh: "轉圈跳舞", icon: "💃", insert: "spins around ", tip: "例：They dance and spin around!" },
  { id: "throw_prop", word: "throw / toss", zh: "丟出去", icon: "☄️", insert: "tosses ", tip: "例：She tosses a warm croissant to him." },
  { id: "drop_prop", word: "drop", zh: "從天掉下", icon: "🌠", insert: "drops ", tip: "例：A big eraser drops onto the desk!" },
  { id: "prop_spotlight", word: "hold / give", zh: "拿著／遞給", icon: "🎁", insert: "gives ", tip: "例：He gives a flower to his friend." },
  { id: "exit", word: "leave", zh: "跑開離開", icon: "👋", insert: "leaves ", tip: "例：She leaves the shop quickly." },
  { id: "emo_happy", word: "smile", zh: "微笑", icon: "😊", insert: "smiles warmly ", tip: "例：Cream Bunny smiles warmly." },
  { id: "emo_sad", word: "cry", zh: "哭泣", icon: "💧", insert: "cries ", tip: "例：The puppy cries because it is lost." },
  { id: "cam_shake", word: "shake", zh: "搖晃震動", icon: "💥", insert: "shakes ", tip: "例：His footsteps shake the wooden dock!" },
];

// 英文故事常用單字（含中文意思＋點擊插入！）
export const THEATER_EN_VOCAB = [
  { word: "happy", zh: "開心的", icon: "😄", cat: "心情" },
  { word: "hungry", zh: "肚子餓", icon: "😋", cat: "心情" },
  { word: "angry", zh: "生氣的", icon: "😠", cat: "心情" },
  { word: "scared", zh: "害怕的", icon: "😨", cat: "心情" },
  { word: "excited", zh: "興奮的", icon: "🤩", cat: "心情" },
  { word: "shy", zh: "害羞的", icon: "😳", cat: "心情" },
  { word: "warm", zh: "暖暖的", icon: "☀️", cat: "形容" },
  { word: "golden", zh: "金黃的", icon: "✨", cat: "形容" },
  { word: "soft", zh: "軟綿綿", icon: "☁️", cat: "形容" },
  { word: "sweet", zh: "香甜的", icon: "🍯", cat: "形容" },
  { word: "sunny", zh: "陽光好", icon: "🌤️", cat: "形容" },
  { word: "quiet", zh: "靜悄悄", icon: "🤫", cat: "形容" },
  { word: "heavy", zh: "沉重的", icon: "🪨", cat: "形容" },
  { word: "cute", zh: "可愛的", icon: "🐰", cat: "形容" },
  { word: "First,", zh: "首先", icon: "1️⃣", cat: "順序" },
  { word: "Then,", zh: "接著", icon: "2️⃣", cat: "順序" },
  { word: "Suddenly,", zh: "突然", icon: "⚡", cat: "順序" },
  { word: "Finally,", zh: "最後", icon: "🏁", cat: "順序" },
  { word: "because", zh: "因為", icon: "💡", cat: "連接" },
  { word: "together", zh: "一起", icon: "🤝", cat: "連接" },
  { word: "croissant", zh: "可頌", icon: "🥐", cat: "道具" },
  { word: "bread", zh: "麵包", icon: "🍞", cat: "道具" },
  { word: "letter", zh: "信件", icon: "💌", cat: "道具" },
  { word: "flower", zh: "花朵", icon: "🌸", cat: "道具" },
  { word: "lantern", zh: "燈籠", icon: "🏮", cat: "道具" },
  { word: "bridge", zh: "拱橋", icon: "🌉", cat: "場景" },
  { word: "harbor", zh: "港口", icon: "⚓", cat: "場景" },
  { word: "forest", zh: "森林", icon: "🌲", cat: "場景" },
];

export const THEATER_BACKDROPS = [
  { id: "plaza", name: "主鎮廣場", icon: "🏛️", img: "assets/theater_backdrops/plaza.webp", sky: ["#9ed0df", "#e6e2cd"], hills: ["#8ba878", "#b3c992"], floor: "#dcd4c1", mood: "day" },
  { id: "eco", name: "翡翠生態鎮", icon: "🌿", img: "assets/theater_backdrops/eco.webp", sky: ["#9ed5ca", "#dfebd2"], hills: ["#6ea07b", "#a7c894"], floor: "#c6daa2", mood: "day" },
  { id: "harbor", name: "英語商業港", icon: "⚓", img: "assets/theater_backdrops/harbor.webp", sky: ["#7cb4cf", "#d7e8f0"], hills: ["#5d8fa6", "#82bdd0"], floor: "#dfd7c7", mood: "day" },
  { id: "math", name: "數學幾何城", icon: "📐", img: "assets/theater_backdrops/math.webp", sky: ["#b9cfe0", "#ece6d1"], hills: ["#899f80", "#cbd6a2"], floor: "#d0daa6", mood: "day" },
  { id: "night_forest", name: "星夜童話林", icon: "🌙", img: "assets/theater_backdrops/night_forest.webp", sky: ["#1f304c", "#425c7d"], hills: ["#2e4742", "#476656"], floor: "#5f6e5c", mood: "night" },
  { id: "classroom", name: "溫馨教室台", icon: "🏫", img: "assets/theater_backdrops/classroom.webp", sky: ["#f5e8cf", "#efe0c4"], hills: ["#7f9982", "#c8b392"], floor: "#b99268", mood: "warm" },
];

export const THEATER_PROPS = [
  { id: "prop_bread", name: "剛出爐麵包", icon: "🥐", aliases: ["麵包", "可頌", "吐司", "bread", "croissant", "toast"] },
  { id: "prop_book", name: "魔法故事書", icon: "📘", aliases: ["魔法書", "故事書", "繪本", "書本", "課本", "book"] },
  { id: "prop_letter", name: "愛心信件", icon: "💌", aliases: ["信件", "考卷", "明信片", "情書", "信封", "罰單", "letter", "test", "paper"] },
  { id: "prop_seed", name: "發光種子", icon: "🌱", aliases: ["草地種子", "種子", "小苗", "seed"] },
  { id: "prop_lantern", name: "暖暖燈籠", icon: "🏮", aliases: ["燈籠", "提燈", "紅燈籠", "lantern"] },
  { id: "prop_crystal", name: "知識水晶", icon: "💎", aliases: ["水晶", "寶石", "crystal"] },
  { id: "prop_flower", name: "櫻花花束", icon: "💐", aliases: ["花束", "櫻花花束", "小花", "花朵", "flower"] },
  { id: "prop_apple", name: "紅蘋果", icon: "🍎", aliases: ["蘋果", "apple"] },
  { id: "prop_mic", name: "金色麥克風", icon: "🎤", aliases: ["麥克風", "mic"] },
  { id: "prop_crown", name: "小金皇冠", icon: "👑", aliases: ["皇冠", "crown"] },
  { id: "prop_paper_plane", name: "紙飛機", icon: "✈️", aliases: ["紙飛機", "paper plane"] },
  { id: "prop_eraser", name: "大橡皮擦", icon: "🧽", aliases: ["橡皮擦", "eraser"] },
  { id: "prop_leek", name: "青蔥棒", icon: "🥬", aliases: ["大蔥", "蔥棒", "leek"] },
  { id: "prop_pan", name: "平底鍋", icon: "🍳", aliases: ["平底鍋", "鐵鍋", "鍋子", "pan"] },
  { id: "prop_pie", name: "奶油派", icon: "🥧", aliases: ["奶油派", "派", "便當", "pie", "bento"] },
  { id: "prop_snowball", name: "雪球", icon: "⚪", aliases: ["雪球", "算式泡泡", "泡泡", "snowball", "bubble"] },
];

export const THEATER_SCENIC_SVGS = new Set([
  "tree_sakura", "tree_oak", "tree_pine", "tree_autumn",
  "bush_rose", "flower_sunflower", "flower_lavender", "flower_daisy",
  "lamp_town", "bench_wood", "arch_bridge", "stone_lantern",
  "signpost", "chalkboard", "bookshelf", "flag_bunting", "fence_wood",
]);

// 舞台擺設道具與物品庫（小鎮花草樹木、街燈長椅、去背真實小鎮建築與經典道具）
export const THEATER_STAGE_PROPS = [
  // 手持／可丟擲戲劇道具
  ...THEATER_PROPS.map((p) => ({ id: p.id, name: p.name, cat: "item", icon: p.icon, img: "", aliases: p.aliases || [] })),
  // 小鎮花草樹木與街景紙雕（專供五感摹寫與層次運鏡！）
  { id: "sc_tree_sakura", name: "櫻花樹", cat: "scene", icon: "🌸", img: "", svg: "tree_sakura", aliases: ["櫻花", "sakura", "cherry tree"] },
  { id: "sc_tree_oak", name: "大橡樹", cat: "scene", icon: "🌳", img: "", svg: "tree_oak", aliases: ["橡樹", "大樹", "oak"] },
  { id: "sc_tree_pine", name: "雪松樹", cat: "scene", icon: "🌲", img: "", svg: "tree_pine", aliases: ["雪松", "松樹", "pine"] },
  { id: "sc_tree_autumn", name: "紅葉楓樹", cat: "scene", icon: "🍁", img: "", svg: "tree_autumn", aliases: ["楓樹", "紅葉", "楓葉", "autumn tree"] },
  { id: "sc_bush_rose", name: "玫瑰花叢", cat: "scene", icon: "🌹", img: "", svg: "bush_rose", aliases: ["玫瑰", "花叢", "rose"] },
  { id: "sc_fl_sunflower", name: "向日葵叢", cat: "scene", icon: "🌻", img: "", svg: "flower_sunflower", aliases: ["向日葵", "sunflower"] },
  { id: "sc_fl_lavender", name: "薰衣草圃", cat: "scene", icon: "💜", img: "", svg: "flower_lavender", aliases: ["薰衣草", "lavender"] },
  { id: "sc_fl_daisy", name: "雛菊花團", cat: "scene", icon: "🌼", img: "", svg: "flower_daisy", aliases: ["雛菊", "小花", "daisy"] },
  { id: "sc_lamp_town", name: "暖光街燈", cat: "scene", icon: "💡", img: "", svg: "lamp_town", aliases: ["街燈", "路燈", "street lamp"] },
  { id: "sc_bench_wood", name: "公園長椅", cat: "scene", icon: "🪑", img: "", svg: "bench_wood", aliases: ["長椅", "椅子", "bench"] },
  { id: "sc_arch_bridge", name: "紙雕拱橋", cat: "scene", icon: "🌉", img: "", svg: "arch_bridge", aliases: ["拱橋", "小橋", "橋", "bridge"] },
  { id: "sc_stone_lantern", name: "石燈籠", cat: "scene", icon: "🏮", img: "", svg: "stone_lantern", aliases: ["石燈籠", "stone lantern"] },
  { id: "sc_signpost", name: "木路牌", cat: "scene", icon: "🪧", img: "", svg: "signpost", aliases: ["路牌", "告示牌", "signpost"] },
  { id: "sc_fence_wood", name: "木籬笆", cat: "scene", icon: "🪵", img: "", svg: "fence_wood", aliases: ["籬笆", "柵欄", "fence"] },
  { id: "sc_chalkboard", name: "綠黑板", cat: "scene", icon: "🧑‍🏫", img: "", svg: "chalkboard", aliases: ["黑板", "chalkboard"] },
  { id: "sc_bookshelf", name: "故事書架", cat: "scene", icon: "📚", img: "", svg: "bookshelf", aliases: ["書架", "書櫃", "bookshelf"] },
  { id: "sc_flag_bunting", name: "慶典彩旗", cat: "scene", icon: "🎏", img: "", svg: "flag_bunting", aliases: ["彩旗", "旗子", "bunting"] },
  // 小鎮／分鎮真實去背建築與造景
  { id: "sp_bld_cafe", name: "文法咖啡館", cat: "scene", icon: "☕", img: "assets/district_sprites/bld_svo_cafe.webp", aliases: ["咖啡館", "咖啡廳", "cafe"] },
  { id: "sp_bld_lib", name: "圖書館", cat: "scene", icon: "📚", img: "assets/district_sprites/bld_library.webp", aliases: ["圖書館", "library"] },
  { id: "sp_bld_clock", name: "小鎮鐘塔", cat: "scene", icon: "🕰️", img: "assets/district_sprites/bld_clocktower.webp", aliases: ["鐘塔", "鐘樓", "clocktower"] },
  { id: "sp_bld_dome", name: "生態溫室", cat: "scene", icon: "🌿", img: "assets/district_sprites/bld_eco_dome.webp", aliases: ["溫室", "greenhouse"] },
  { id: "sp_bld_ark", name: "方舟大廳", cat: "scene", icon: "🏛️", img: "assets/district_sprites/bld_biosphere_ark.webp", aliases: ["方舟"] },
  { id: "sp_bld_mill", name: "水力磨坊", cat: "scene", icon: "💧", img: "assets/district_sprites/bld_hydro_mill.webp", aliases: ["磨坊"] },
  { id: "sp_bld_turb", name: "風力車", cat: "scene", icon: "🌬️", img: "assets/district_sprites/bld_wind_turbine.webp", aliases: ["風車", "風力車"] },
  { id: "sp_bld_well", name: "泉水井", cat: "scene", icon: "⛲", img: "assets/district_sprites/bld_spring_well.webp", aliases: ["水井", "泉水"] },
  { id: "sp_bld_harb", name: "港口燈台", cat: "scene", icon: "⚓", img: "assets/district_sprites/bld_grand_harbor.webp", aliases: ["燈台", "燈塔", "碼頭", "dock", "harbor"] },
  { id: "sp_bld_cit", name: "黃金堡壘", cat: "scene", icon: "🏰", img: "assets/district_sprites/bld_golden_citadel.webp", aliases: ["堡壘", "城堡"] },
  { id: "sp_bld_smith", name: "鐵匠鋪", cat: "scene", icon: "🔨", img: "assets/district_sprites/bld_blacksmith.webp", aliases: ["鐵匠鋪", "鐵匠"] },
  { id: "sp_bld_bank", name: "小鎮銀行", cat: "scene", icon: "💰", img: "assets/district_sprites/bld_bank.webp", aliases: ["銀行"] },
  { id: "sp_bld_solar", name: "太陽能田", cat: "scene", icon: "☀️", img: "assets/district_sprites/bld_solar_patch.webp", aliases: ["太陽能"] },
  { id: "sp_bld_wet", name: "濕地公園", cat: "scene", icon: "🪷", img: "assets/district_sprites/bld_wetland_park.webp", aliases: ["濕地"] },
  { id: "sp_bld_meadow", name: "草地花圃", cat: "scene", icon: "🌼", img: "assets/district_sprites/bld_meadow.webp", aliases: ["花圃", "草圃"] },
  { id: "sp_bld_pasture", name: "牧場草坡", cat: "scene", icon: "🐑", img: "assets/district_sprites/bld_pasture.webp", aliases: ["牧場", "草坡"] },
  { id: "sp_ship", name: "商船", cat: "scene", icon: "⛵", img: "assets/district_sprites/icon_merchant_ship.webp", aliases: ["商船", "小船", "船", "ship", "boat"] },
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

// 自動偵測故事語言：含中文字視為 "zh"，無中文且含英文詞句視為 "en"，空白則沿用預設（如英文作業 themeSpec.lang）
export function detectTheaterLang(text = "", fallback = "zh") {
  const s = String(text || "").trim();
  if (!s) return fallback === "en" ? "en" : "zh";
  if (/[\u3400-\u9fff\u3105-\u312f]/.test(s)) return "zh";
  if (/[a-zA-Z]{2,}/.test(s)) return "en";
  return fallback === "en" ? "en" : "zh";
}

export function createEmptyScript({ title = "我的小鎮新劇", backdropId = "", lang = "zh", assignmentId = null, themeSpec = null } = {}) {
  return {
    id: `scr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    title,
    lang,
    status: "draft",
    featured: false,
    assignmentId,
    themeSpec,
    backdropId: backdropId || "plaza",
    castIds: [],
    castFlips: {},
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
        backdropId: backdropId || "",
        castIds: [],
        stageProps: [],
        actions: [],
        detectedRhetoric: [],
        detectedPatterns: [],
        stageFx: [],
        aiFeedback: "",
      },
    ],
  };
}

// 示範劇本（寫作文章優先：全文念起來像生動繪本故事，不含「鏡頭／搖鏡／出鏡」等拍片術語；
// 運鏡、走位、拋接與特效一律交給舞台 actions 自動轉譯演出！）
// 每一幕的 tier / detectedRhetoric / detectedPatterns / stageFx 皆與 parseSceneLocally 100% 同步！
export const THEATER_DEMO_SCRIPTS = [
  {
    id: "demo_principal_alien",
    scriptKind: "complete",
    title: "女校長把飛碟當違規電鍋",
    authorName: "爆笑喜劇社",
    lang: "zh",
    status: "published",
    featured: true,
    backdropId: "plaza",
    castIds: ["principal", "alien", "goof_slipper", "npc_cat"],
    stageProps: [
      { id: "sp_bld_clock", name: "小鎮鐘塔", cat: "scene", icon: "🕰️", img: "assets/district_sprites/bld_clocktower.webp", x: 18, scale: 1.35, flipX: false, zOrder: 0 },
      { id: "sc_bush_rose", name: "玫瑰花叢", cat: "scene", icon: "🌹", img: "", svg: "bush_rose", x: 32, scale: 0.75, flipX: false, zOrder: 1 },
      { id: "sc_signpost", name: "木路牌", cat: "scene", icon: "🪧", img: "", svg: "signpost", x: 52, scale: 1, flipX: false, zOrder: 0 },
      { id: "sc_lamp_town", name: "暖光街燈", cat: "scene", icon: "💡", img: "", svg: "lamp_town", x: 74, scale: 1, flipX: false, zOrder: 0 },
      { id: "sc_tree_autumn", name: "紅葉楓樹", cat: "scene", icon: "🍁", img: "", svg: "tree_autumn", x: 90, scale: 1.35, flipX: false, zOrder: 0 },
    ],
    ticketPrice: 0,
    avgTier: 3,
    originalStars: 3,
    scenes: [
      {
        id: "pa_1",
        tier: 3,
        usedSample: false,
        backdropId: "plaza",
        castIds: ["alien", "principal"],
        stageProps: [
          { id: "prop_pan", name: "平底鍋", cat: "item", icon: "🍳", img: "", x: 30, scale: 1, flipX: false, zOrder: 0 },
          { id: "sc_tree_autumn", name: "紅葉楓樹", cat: "scene", icon: "🍁", img: "", svg: "tree_autumn", x: 86, scale: 1.35, flipX: false, zOrder: 0 },
        ],
        text: "轟隆隆！一個亮晶晶的平底鍋從天而降，啪地砸在紅葉楓樹旁，連石磚路都跟著晃了三下！外星人慌慌張張衝進廣場，女校長大步追上前大喊：「停住！誰把特大號電鍋違規停在紅線上？駕照拿出來！」",
        detectedRhetoric: ["rh_redup", "rh_senses"],
        detectedPatterns: ["sp_quote"],
        stageFx: ["fx_sparkle", "fx_sensory_wave", "fx_bubble_styled", "fx_confetti"],
        actions: [
          { t: 0.0, cmd: "narrate", text: "轟隆隆！一個亮晶晶的平底鍋從天而降，砸在紅葉楓樹旁，連石磚路都跟著晃了三下！" },
          { t: 0.7, actor: "alien", cmd: "drop_prop", propId: "prop_pan", toX: 30, dur: 0.7, note: "平底鍋從天而降" },
          { t: 1.6, actor: "alien", cmd: "cam_shake", note: "石磚路晃動" },
          { t: 2.0, actor: "alien", cmd: "enter_left", toX: 28, dur: 1.0, face: "right", note: "慌慌張張衝進來" },
          { t: 3.1, actor: "principal", cmd: "enter_right", toX: 70, dur: 1.0, face: "left", note: "大步追上前" },
          { t: 4.3, actor: "principal", cmd: "say", text: "停住！誰把特大號電鍋違規停在紅線上？駕照拿出來！", bubble: "shout", face: "left" },
          { t: 6.8, actor: "alien", cmd: "shiver", face: "right", note: "嚇得發抖" },
        ],
        aiFeedback: "開場直接用聲音詞「轟隆隆」與「違規電鍋」爆笑誤會開場，節奏超有畫面感！",
      },
      {
        id: "pa_2",
        tier: 2,
        usedSample: false,
        backdropId: "plaza",
        castIds: ["alien"],
        stageProps: [
          { id: "sc_bush_rose", name: "玫瑰花叢", cat: "scene", icon: "🌹", img: "", svg: "bush_rose", x: 30, scale: 0.75, flipX: false, zOrder: 1 },
          { id: "prop_paper_plane", name: "紙飛機", cat: "item", icon: "✈️", img: "", x: 54, scale: 1, flipX: false, zOrder: 0 },
        ],
        text: "外星人嚇得原地發抖，趕緊溜到廣場邊，又從玫瑰花叢後悄悄探出頭，隨手拋出一架紙飛機假裝路人。他壓低聲音嘟囔：「嗶嗶……我不是外星人，我只是長得比較綠的電風扇……」",
        detectedRhetoric: ["rh_redup"],
        detectedPatterns: ["sp_quote"],
        stageFx: ["fx_sparkle", "fx_bubble_styled"],
        actions: [
          { t: 0.0, cmd: "narrate", text: "外星人嚇得原地發抖，趕緊溜到廣場邊，又從玫瑰花叢後悄悄探出頭" },
          { t: 0.6, actor: "alien", cmd: "shiver", note: "嚇得發抖" },
          { t: 1.7, actor: "alien", cmd: "exit_left", dur: 1.0, note: "溜到廣場邊" },
          { t: 2.9, actor: "alien", cmd: "peek", fromX: -14, toX: 20, dur: 0.9, face: "right", note: "玫瑰花叢後探頭" },
          { t: 4.0, actor: "alien", cmd: "throw_prop", propId: "prop_paper_plane", toX: 76, dur: 0.85, face: "right", note: "拋出紙飛機" },
          { t: 5.2, actor: "alien", cmd: "say", text: "嗶嗶……我不是外星人，我只是長得比較綠的電風扇……", bubble: "whisper", face: "right" },
        ],
        aiFeedback: "外星人瞎掰自己是「長得比較綠的電風扇」，荒謬又超可愛！",
      },
      {
        id: "pa_3",
        tier: 2,
        usedSample: false,
        backdropId: "plaza",
        castIds: ["alien", "principal", "npc_cat"],
        stageProps: [
          { id: "prop_letter", name: "愛心信件", cat: "item", icon: "💌", img: "", x: 48, scale: 1, flipX: false, zOrder: 0 },
        ],
        text: "沒想到他手一滑，竟然把一張皺巴巴的信件考卷丟向女校長！上頭寫著大大的「12 分」！喵喵站長笑得肚子痛，女校長噗哧笑說：「原來你是逃課來補考英文的！考及格，今天免罰你的飛碟停車費！」",
        detectedRhetoric: ["rh_hyperbole"],
        detectedPatterns: ["sp_quote"],
        stageFx: ["fx_hyperbole_pop", "fx_bubble_styled"],
        actions: [
          { t: 0.0, cmd: "narrate", text: "沒想到他手一滑，把一張皺巴巴的考卷丟向女校長！上頭寫著大大的 12 分！" },
          { t: 0.7, actor: "alien", cmd: "throw_prop", propId: "prop_letter", target: "principal", dur: 0.85, face: "right", note: "手滑丟出考卷" },
          { t: 1.9, actor: "principal", cmd: "spotlight_actor", face: "left", note: "看到 12 分" },
          { t: 2.9, actor: "npc_cat", cmd: "spin", face: "left", note: "笑得肚子痛" },
          { t: 4.1, actor: "principal", cmd: "say", text: "原來你是逃課來補考英文的！考及格，今天免罰你的飛碟停車費！", bubble: "round", face: "left" },
          { t: 7.4, actor: "alien", cmd: "fly_up", face: "right", note: "樂得飄起來" },
        ],
        aiFeedback: "結局大反轉！原來違規電鍋根本是為了補考英文的，首尾呼應又爆笑！",
      },
    ],
  },
  {
    id: "demo_dino_pe",
    scriptKind: "complete",
    title: "爆炸頭恐龍忘記帶跳繩",
    authorName: "後山體育部",
    lang: "zh",
    status: "published",
    featured: true,
    backdropId: "eco",
    castIds: ["goof_afro_dino", "goof_leek", "goof_toast", "npc_turtle"],
    stageProps: [
      { id: "sc_tree_pine", name: "雪松樹", cat: "scene", icon: "🌲", img: "", svg: "tree_pine", x: 10, scale: 1.35, flipX: false, zOrder: 0 },
      { id: "sc_fl_sunflower", name: "向日葵叢", cat: "scene", icon: "🌻", img: "", svg: "flower_sunflower", x: 26, scale: 1, flipX: false, zOrder: 1 },
      { id: "sc_fence_wood", name: "木籬笆", cat: "scene", icon: "🪵", img: "", svg: "fence_wood", x: 48, scale: 1, flipX: false, zOrder: 0 },
      { id: "sc_fl_lavender", name: "薰衣草圃", cat: "scene", icon: "💜", img: "", svg: "flower_lavender", x: 68, scale: 1, flipX: false, zOrder: 1 },
      { id: "sp_bld_dome", name: "生態溫室", cat: "scene", icon: "🌿", img: "assets/district_sprites/bld_eco_dome.webp", x: 86, scale: 1.35, flipX: false, zOrder: 0 },
    ],
    ticketPrice: 0,
    avgTier: 3,
    originalStars: 3,
    scenes: [
      {
        id: "dp_1",
        tier: 2,
        usedSample: false,
        backdropId: "eco",
        castIds: ["goof_afro_dino", "goof_leek"],
        stageProps: [
          { id: "sc_fl_sunflower", name: "向日葵叢", cat: "scene", icon: "🌻", img: "", svg: "flower_sunflower", x: 18, scale: 1, flipX: false, zOrder: 1 },
          { id: "sc_fence_wood", name: "木籬笆", cat: "scene", icon: "🪵", img: "", svg: "fence_wood", x: 52, scale: 1, flipX: false, zOrder: 0 },
          { id: "prop_leek", name: "青蔥棒", cat: "item", icon: "🥬", img: "", x: 68, scale: 1, flipX: false, zOrder: 0 },
        ],
        text: "陽光灑滿向日葵草地，爆炸頭恐龍慌慌張張奔過木籬笆，急得大喊：「慘了！體育課要考一跳一百下，我忘了帶跳繩！」紫角蔥棒怪馬上跳出來，爽快地把青蔥棒拋給他：「免驚！抓著我的腳跟頭直接甩！」",
        detectedRhetoric: [],
        detectedPatterns: ["sp_quote"],
        stageFx: ["fx_bubble_styled"],
        actions: [
          { t: 0.0, cmd: "narrate", text: "陽光灑滿向日葵草地，爆炸頭恐龍慌慌張張奔過木籬笆" },
          { t: 0.6, actor: "goof_afro_dino", cmd: "dash_across", fromX: -12, toX: 30, dur: 1.1, face: "right", note: "慌慌張張奔跑" },
          { t: 1.9, actor: "goof_afro_dino", cmd: "say", text: "慘了！體育課要考一跳一百下，我忘了帶跳繩！", bubble: "shout", face: "right" },
          { t: 4.5, actor: "goof_leek", cmd: "enter_right", toX: 74, dur: 1.0, face: "left", note: "爽快跳出來" },
          { t: 5.7, actor: "goof_leek", cmd: "throw_prop", propId: "prop_leek", target: "goof_afro_dino", dur: 0.85, face: "left", note: "拋出青蔥棒" },
          { t: 6.8, actor: "goof_leek", cmd: "say", text: "免驚！抓著我的腳跟頭直接甩！", bubble: "round", face: "left" },
        ],
        aiFeedback: "一開場就用超鬧的體育課危機帶出角色個性，讀起來笑點滿滿！",
      },
      {
        id: "dp_2",
        tier: 3,
        usedSample: false,
        backdropId: "eco",
        castIds: ["goof_leek", "npc_turtle"],
        stageProps: [],
        text: "呼——紫角蔥棒怪被甩得像電風扇一樣轉個不停，眼看就要飛上天去，邊轉邊哭喊：「停啊！我快變成蔥油餅甩出雲端啦！」旁邊的小龜吉嚇得縮起脖子，一溜煙逃走了！",
        detectedRhetoric: ["rh_simile", "rh_hyperbole"],
        detectedPatterns: ["sp_quote"],
        stageFx: ["fx_simile_halo", "fx_hyperbole_pop", "fx_bubble_styled", "fx_confetti"],
        actions: [
          { t: 0.0, cmd: "narrate", text: "呼——紫角蔥棒怪被甩得像電風扇一樣轉個不停，眼看就要飛上天去" },
          { t: 0.7, actor: "goof_leek", cmd: "spin", note: "轉得像電風扇" },
          { t: 1.9, actor: "goof_leek", cmd: "fly_up", note: "差點飛上天" },
          { t: 3.1, actor: "goof_leek", cmd: "say", text: "停啊！我快變成蔥油餅甩出雲端啦！", bubble: "shout" },
          { t: 5.8, actor: "npc_turtle", cmd: "exit_left", dur: 1.0, note: "小龜吉滾跑逃走" },
        ],
        aiFeedback: "「像電風扇一樣」譬喻＋「快變成蔥油餅甩出雲端」誇飾，畫面超爆笑！",
      },
      {
        id: "dp_3",
        tier: 3,
        usedSample: false,
        backdropId: "eco",
        castIds: ["goof_toast", "goof_afro_dino"],
        stageProps: [
          { id: "prop_bread", name: "剛出爐麵包", cat: "item", icon: "🥐", img: "", x: 46, scale: 1, flipX: false, zOrder: 0 },
        ],
        text: "叮咚！吐司機器人一邊倒數一邊按下按鈕，兩片香噴噴的吐司麵包從天而降，他鞠躬說：「恭喜完成一百下，系統贈送蔥花吐司！」爆炸頭恐龍咬了一口卻跳起來大喊：「等等！這股蔥味……該不會把剛才那位同學烤進去吧！」",
        detectedRhetoric: ["rh_redup", "rh_senses"],
        detectedPatterns: ["sp_seq", "sp_quote"],
        stageFx: ["fx_sensory_wave", "fx_sparkle", "fx_multi_beat", "fx_bubble_styled", "fx_confetti"],
        actions: [
          { t: 0.0, cmd: "narrate", text: "叮咚！吐司機器人一邊倒數一邊按下按鈕，兩片香噴噴的麵包從天而降" },
          { t: 0.7, actor: "goof_toast", cmd: "enter_right", toX: 68, dur: 1.0, face: "left", note: "吐司機器人登場" },
          { t: 1.8, actor: "goof_toast", cmd: "drop_prop", propId: "prop_bread", toX: 46, dur: 0.75, note: "麵包從天而降" },
          { t: 2.8, actor: "goof_toast", cmd: "bow", face: "left", note: "一本正經鞠躬" },
          { t: 4.0, actor: "goof_toast", cmd: "say", text: "恭喜完成一百下，系統贈送蔥花吐司！", bubble: "round", face: "left" },
          { t: 6.8, actor: "goof_afro_dino", cmd: "jump", face: "right", note: "嚇得跳起來" },
          { t: 8.0, actor: "goof_afro_dino", cmd: "say", text: "等等！這股蔥味……該不會把蔥棒怪烤進去吧！", bubble: "shout", face: "right" },
        ],
        aiFeedback: "最後一句「該不會把蔥棒怪烤進去吧」回扣前文，是超漂亮的喜劇包袱！",
      },
    ],
  },
  {
    id: "demo_bakery_jigura",
    scriptKind: "complete",
    title: "恐龍排隊買可頌，竟等著找零！",
    authorName: "波波館長嚴選",
    lang: "zh",
    status: "published",
    featured: true,
    backdropId: "plaza",
    castIds: ["npc_bunny", "jigura", "principal", "npc_penguin"],
    stageProps: [
      { id: "sc_tree_sakura", name: "櫻花樹", cat: "scene", icon: "🌸", img: "", svg: "tree_sakura", x: 10, scale: 1.35, flipX: false, zOrder: 0 },
      { id: "sc_lamp_town", name: "暖光街燈", cat: "scene", icon: "💡", img: "", svg: "lamp_town", x: 24, scale: 1, flipX: false, zOrder: 0 },
      { id: "sc_flag_bunting", name: "慶典彩旗", cat: "scene", icon: "🎏", img: "", svg: "flag_bunting", x: 50, scale: 1.35, flipX: false, zOrder: 0 },
      { id: "sc_fl_daisy", name: "雛菊花團", cat: "scene", icon: "🌼", img: "", svg: "flower_daisy", x: 40, scale: 0.75, flipX: false, zOrder: 1 },
      { id: "sc_bench_wood", name: "公園長椅", cat: "scene", icon: "🪑", img: "", svg: "bench_wood", x: 64, scale: 1, flipX: false, zOrder: 0 },
      { id: "sc_tree_oak", name: "大橡樹", cat: "scene", icon: "🌳", img: "", svg: "tree_oak", x: 89, scale: 1.35, flipX: false, zOrder: 0 },
    ],
    ticketPrice: 0,
    avgTier: 3,
    originalStars: 3,
    scenes: [
      {
        id: "ds_1",
        tier: 2,
        usedSample: false,
        backdropId: "plaza",
        castIds: ["jigura", "npc_bunny", "npc_penguin"],
        stageProps: [
          { id: "sc_tree_sakura", name: "櫻花樹", cat: "scene", icon: "🌸", img: "", svg: "tree_sakura", x: 12, scale: 1.35, flipX: false, zOrder: 0 },
          { id: "sc_bench_wood", name: "公園長椅", cat: "scene", icon: "🪑", img: "", svg: "bench_wood", x: 70, scale: 1, flipX: false, zOrder: 0 },
          { id: "prop_bread", name: "剛出爐麵包", cat: "item", icon: "🥐", img: "", x: 46, scale: 1, flipX: false, zOrder: 0 },
        ],
        text: "星期天早晨，櫻花樹下靜悄悄的，吉古拉悄悄探出頭，盯著奶霜兔的麵包攤流口水，接著一溜煙飛奔過來！波波館長嚇得連忙躲到公園長椅後面，大喊：「救命啊！怪獸要來搶早餐……連我一起當小菜啦！」",
        detectedRhetoric: ["rh_redup"],
        detectedPatterns: ["sp_quote"],
        stageFx: ["fx_sparkle", "fx_bubble_styled"],
        actions: [
          { t: 0.0, cmd: "narrate", text: "星期天早晨，櫻花樹下靜悄悄的，吉古拉探出頭盯著麵包攤，一溜煙飛奔過來" },
          { t: 0.7, actor: "jigura", cmd: "peek", fromX: -14, toX: 18, dur: 0.9, face: "right", note: "櫻花樹旁探頭" },
          { t: 1.9, actor: "jigura", cmd: "dash_across", toX: 34, dur: 1.1, face: "right", note: "飛奔向麵包攤" },
          { t: 3.3, actor: "npc_penguin", cmd: "retreat", toX: 80, dur: 0.9, face: "left", note: "嚇得躲到長椅後" },
          { t: 4.5, actor: "npc_penguin", cmd: "say", text: "救命啊！怪獸要來搶早餐……連我一起當小菜啦！", bubble: "shout", face: "left" },
        ],
        aiFeedback: "開場（起）：立刻交代時間、地點、人物與誇張的誤會笑點！",
      },
      {
        id: "ds_2",
        tier: 3,
        usedSample: false,
        backdropId: "plaza",
        castIds: ["npc_bunny", "jigura"],
        stageProps: [
          { id: "prop_bread", name: "剛出爐麵包", cat: "item", icon: "🥐", img: "", x: 48, scale: 1, flipX: false, zOrder: 0 },
        ],
        text: "奶霜兔雖然心跳得像打鼓一樣，但是她笑眯眯地把香噴噴的可頌當飛盤朝吉古拉丟過去。吉古拉跳起來一把接住，卻鞠了個躬，倒出一把亮晶晶的小石子，小聲說：「老闆，這樣夠付嗎……沒零錢沒關係，不用找了。」",
        detectedRhetoric: ["rh_simile", "rh_redup", "rh_senses"],
        detectedPatterns: ["sp_turn", "sp_quote"],
        stageFx: ["fx_exclaim_burst", "fx_sparkle", "fx_sensory_wave", "fx_simile_halo", "fx_turn_flip", "fx_bubble_styled", "fx_confetti"],
        actions: [
          { t: 0.0, cmd: "narrate", text: "奶霜兔雖然心跳得像打鼓一樣，卻笑眯眯地把可頌朝吉古拉丟過去" },
          { t: 0.7, actor: "npc_bunny", cmd: "throw_prop", propId: "prop_bread", target: "jigura", dur: 0.85, face: "right", note: "拋出可頌當飛盤" },
          { t: 1.9, actor: "jigura", cmd: "jump", face: "left", note: "跳起來一把接住" },
          { t: 3.1, actor: "jigura", cmd: "bow", face: "left", note: "鞠躬掏出小石子" },
          { t: 4.3, actor: "jigura", cmd: "say", text: "老闆，這樣夠付嗎……沒零錢沒關係，不用找了。", bubble: "whisper", face: "left" },
        ],
        aiFeedback: "轉折（承轉）：掏小石子還認真說「不用找了」，反差萌又超好笑！",
      },
      {
        id: "ds_3",
        tier: 3,
        usedSample: false,
        backdropId: "plaza",
        castIds: ["principal", "npc_bunny", "jigura"],
        stageProps: [
          { id: "prop_bread", name: "剛出爐麵包", cat: "item", icon: "🥐", img: "", x: 50, scale: 1, flipX: false, zOrder: 0 },
        ],
        text: "剛趕來的女校長直接愣住，忍不住笑了出來！外頭冷風呼呼吹，攤子旁卻暖呼呼的。奶霜兔大方遞出軟綿綿、彷彿雲朵一樣的可頌：「算你石頭 VIP 免費！」吉古拉樂得飛起來，回頭認真問：「那明天還能帶磚頭來換嗎？」",
        detectedRhetoric: ["rh_simile", "rh_redup", "rh_contrast", "rh_senses"],
        detectedPatterns: ["sp_quote"],
        stageFx: ["fx_dual_light", "fx_sparkle", "fx_sensory_wave", "fx_simile_halo", "fx_bubble_styled", "fx_confetti"],
        actions: [
          { t: 0.0, cmd: "narrate", text: "剛趕來的女校長直接愣住，外頭冷風呼呼吹，攤子旁卻暖呼呼的" },
          { t: 0.7, actor: "principal", cmd: "enter_left", toX: 22, dur: 1.0, face: "right", note: "女校長趕來查看" },
          { t: 1.9, actor: "principal", cmd: "emo_happy", face: "right", note: "忍不住笑出來" },
          { t: 3.1, actor: "npc_bunny", cmd: "say", text: "算你石頭 VIP 免費！", bubble: "round", face: "right" },
          { t: 5.5, actor: "jigura", cmd: "fly_up", face: "left", note: "樂得原地飛起來" },
          { t: 6.8, actor: "jigura", cmd: "say", text: "那明天還能帶磚頭來換嗎？", bubble: "round", face: "left" },
        ],
        aiFeedback: "結局（合）：溫馨之餘再補一句「明天能帶磚頭來換嗎？」把笑點拉到最高！",
      },
    ],
  },
  {
    id: "demo_english_bread",
    scriptKind: "complete",
    title: "I Am Angry?! (I Am HUNGRY!)",
    authorName: "English Fun Club",
    lang: "en",
    status: "published",
    featured: true,
    backdropId: "harbor",
    castIds: ["jigura", "npc_bunny", "npc_owl", "npc_penguin"],
    stageProps: [
      { id: "sc_tree_sakura", name: "櫻花樹", cat: "scene", icon: "🌸", img: "", svg: "tree_sakura", x: 10, scale: 1.35, flipX: false, zOrder: 0 },
      { id: "sp_ship", name: "商船", cat: "scene", icon: "⛵", img: "assets/district_sprites/icon_merchant_ship.webp", x: 30, scale: 1, flipX: false, zOrder: 0 },
      { id: "sc_flag_bunting", name: "慶典彩旗", cat: "scene", icon: "🎏", img: "", svg: "flag_bunting", x: 52, scale: 1.35, flipX: false, zOrder: 0 },
      { id: "sc_lamp_town", name: "暖光街燈", cat: "scene", icon: "💡", img: "", svg: "lamp_town", x: 74, scale: 1, flipX: false, zOrder: 0 },
      { id: "sp_bld_harb", name: "港口燈台", cat: "scene", icon: "⚓", img: "assets/district_sprites/bld_grand_harbor.webp", x: 90, scale: 1.35, flipX: false, zOrder: 0 },
    ],
    ticketPrice: 0,
    avgTier: 3,
    originalStars: 3,
    scenes: [
      {
        id: "eb_1",
        tier: 3,
        usedSample: false,
        backdropId: "harbor",
        castIds: ["jigura", "npc_bunny"],
        stageProps: [
          { id: "sp_bld_harb", name: "港口燈台", cat: "scene", icon: "⚓", img: "assets/district_sprites/bld_grand_harbor.webp", x: 86, scale: 1.35, flipX: false, zOrder: 0 },
        ],
        text: "A sunny breeze sweeps across the harbor. Jigura rushes toward the bakery and roars, \"I am SO angry!\" His heavy footsteps shake the dock. Cream Bunny hides behind the lighthouse and cries, \"Oh no! Did I burn the cookies?!\"",
        detectedRhetoric: [],
        detectedPatterns: ["en_feel", "en_where", "en_describe", "en_dialogue"],
        stageFx: ["fx_cause_bulb", "fx_sensory_wave", "fx_simile_halo", "fx_bubble_styled", "fx_confetti"],
        actions: [
          { t: 0.0, cmd: "narrate", text: "A sunny breeze sweeps across the harbor as Jigura rushes toward the bakery." },
          { t: 0.7, actor: "jigura", cmd: "dash_across", fromX: -12, toX: 28, dur: 1.1, face: "right", note: "Rushes to bakery" },
          { t: 1.9, actor: "jigura", cmd: "cam_shake", face: "right", note: "Dock shakes" },
          { t: 2.6, actor: "jigura", cmd: "say", text: "I am SO angry!", bubble: "shout", face: "right" },
          { t: 4.9, actor: "npc_bunny", cmd: "retreat", toX: 78, dur: 0.9, face: "left", note: "Hides behind lighthouse" },
          { t: 6.0, actor: "npc_bunny", cmd: "say", text: "Oh no! Did I burn the cookies?!", bubble: "shout", face: "left" },
        ],
        aiFeedback: "Funny opening misunderstanding with lively verbs and natural dialogue!",
      },
      {
        id: "eb_2",
        tier: 3,
        usedSample: false,
        backdropId: "harbor",
        castIds: ["npc_bunny", "jigura"],
        stageProps: [
          { id: "prop_bread", name: "剛出爐麵包", cat: "item", icon: "🥐", img: "", x: 52, scale: 1, flipX: false, zOrder: 0 },
        ],
        text: "Soon Cream Bunny peeks nervously around the corner and tosses a giant golden croissant at Jigura like a shield! \"Please eat this! Don't eat ME—I taste like cotton!\" she cries.",
        detectedRhetoric: [],
        detectedPatterns: ["en_polite", "en_where", "en_time", "en_describe", "en_dialogue"],
        stageFx: ["fx_bubble_styled", "fx_sensory_wave", "fx_multi_beat", "fx_simile_halo", "fx_confetti"],
        actions: [
          { t: 0.0, cmd: "narrate", text: "Soon Cream Bunny peeks nervously around the corner with a giant golden croissant." },
          { t: 0.7, actor: "npc_bunny", cmd: "peek", fromX: 114, toX: 84, dur: 0.9, face: "left", note: "Peeks out" },
          { t: 1.9, actor: "npc_bunny", cmd: "throw_prop", propId: "prop_bread", target: "jigura", dur: 0.85, face: "left", note: "Tosses croissant" },
          { t: 3.1, actor: "npc_bunny", cmd: "say", text: "Please eat this! Don't eat ME—I taste like cotton!", bubble: "shout", face: "left" },
        ],
        aiFeedback: "Hilarious simile ('I taste like cotton!') and great comedic timing!",
      },
      {
        id: "eb_3",
        tier: 3,
        usedSample: false,
        backdropId: "harbor",
        castIds: ["npc_owl", "jigura"],
        stageProps: [],
        text: "Just then, Prof. Owl swoops down! \"Calm down, everyone! He can't spell! He wrote A-N-G-R-Y, but he means H-U-N-G-R-Y!\" Jigura jumps with joy and whispers, \"Thank you... can I have two more?\"",
        detectedRhetoric: [],
        detectedPatterns: ["en_polite", "en_can", "en_time", "en_dialogue"],
        stageFx: ["fx_sparkle", "fx_cause_bulb", "fx_bubble_styled", "fx_sensory_wave", "fx_multi_beat", "fx_simile_halo", "fx_confetti"],
        actions: [
          { t: 0.0, cmd: "narrate", text: "Just then, Prof. Owl swoops down into the warm sunlight!" },
          { t: 0.7, actor: "npc_owl", cmd: "fly_up", face: "right", note: "Swoops down" },
          { t: 2.0, actor: "npc_owl", cmd: "say", text: "Calm down! He can't spell! He means H-U-N-G-R-Y!", bubble: "round" },
          { t: 5.0, actor: "jigura", cmd: "jump", face: "right", note: "Jumps with joy" },
          { t: 6.2, actor: "jigura", cmd: "say", text: "Thank you... can I have two more?", bubble: "whisper", face: "right" },
        ],
        aiFeedback: "Clever spelling joke between ANGRY and HUNGRY with a punchy final line!",
      },
    ],
  },
  // ── 接寫挑戰（開場是一段爆笑好讀的繪本故事，第 2 幕留白給學生接著寫！） ──
  {
    id: "starter_eggplant_test",
    scriptKind: "starter",
    title: "墨鏡茄子幽靈偷看小考",
    authorName: "接寫挑戰營",
    lang: "zh",
    status: "published",
    featured: true,
    backdropId: "classroom",
    castIds: ["goof_eggplant", "principal", "npc_owl"],
    stageProps: [
      { id: "sc_bookshelf", name: "故事書架", cat: "scene", icon: "📚", img: "", svg: "bookshelf", x: 14, scale: 1.35, flipX: false, zOrder: 0 },
      { id: "sc_flag_bunting", name: "慶典彩旗", cat: "scene", icon: "🎏", img: "", svg: "flag_bunting", x: 50, scale: 1.35, flipX: false, zOrder: 0 },
      { id: "sc_fl_daisy", name: "雛菊花團", cat: "scene", icon: "🌼", img: "", svg: "flower_daisy", x: 86, scale: 0.75, flipX: false, zOrder: 1 },
    ],
    ticketPrice: 0,
    avgTier: 2,
    originalStars: 2,
    starterHint: "接寫靈感：茄子幽靈近視超深看不到黑板，接下來女校長走進來了，他會怎麼瞎掰混過去？",
    scenes: [
      {
        id: "se_1",
        tier: 3,
        usedSample: true,
        backdropId: "classroom",
        castIds: ["goof_eggplant"],
        stageProps: [
          { id: "prop_eraser", name: "大橡皮擦", cat: "item", icon: "🧽", img: "", x: 38, scale: 1, flipX: false, zOrder: 0 },
        ],
        text: "午休後的教室靜悄悄的，墨鏡茄子幽靈輕飄飄浮在半空，戴著兩片亮得像探照燈一樣的墨鏡偷看小考答案。突然，一塊大橡皮擦從天而降，彈飛他的墨鏡！他壓低聲音偷唸：「嘿嘿，第一題的答案一定是……欸，怎麼模糊一片？」",
        detectedRhetoric: ["rh_simile", "rh_redup"],
        detectedPatterns: ["sp_quote"],
        stageFx: ["fx_sparkle", "fx_simile_halo", "fx_bubble_styled", "fx_confetti"],
        actions: [
          { t: 0.0, cmd: "narrate", text: "午休後的教室靜悄悄的，墨鏡茄子幽靈輕飄飄浮在半空偷看小考答案" },
          { t: 0.7, actor: "goof_eggplant", cmd: "peek", fromX: -14, toX: 24, dur: 0.9, face: "right", note: "窗邊探頭" },
          { t: 1.9, actor: "goof_eggplant", cmd: "fly_up", face: "right", note: "半空飄浮" },
          { t: 3.1, actor: "goof_eggplant", cmd: "drop_prop", propId: "prop_eraser", toX: 38, dur: 0.75, note: "橡皮擦彈飛墨鏡" },
          { t: 4.3, actor: "goof_eggplant", cmd: "say", text: "嘿嘿，第一題的答案一定是……欸，怎麼模糊一片？", bubble: "whisper", face: "right" },
        ],
        aiFeedback: "用「靜悄悄」、「亮得像探照燈」加掉墨鏡的笑點把懸念拉滿！接著寫爆笑結局吧！",
      },
      {
        id: "se_2",
        tier: 1,
        usedSample: false,
        backdropId: "",
        castIds: [],
        stageProps: [],
        text: "",
        detectedRhetoric: [],
        detectedPatterns: [],
        stageFx: [],
        actions: [],
        aiFeedback: "提示：寫出「誰發現了他？做了什麼動作？說了哪句好笑的話？」就能自然接成完整故事！",
      },
    ],
  },
  {
    id: "starter_train_lunch",
    scriptKind: "starter",
    title: "紙雕小火車誤點，竟在等便當",
    authorName: "接寫挑戰營",
    lang: "zh",
    status: "published",
    featured: true,
    backdropId: "plaza",
    castIds: ["paper_train", "npc_cat", "npc_bunny"],
    stageProps: [
      { id: "sc_tree_autumn", name: "紅葉楓樹", cat: "scene", icon: "🍁", img: "", svg: "tree_autumn", x: 10, scale: 1.35, flipX: false, zOrder: 0 },
      { id: "sc_arch_bridge", name: "紙雕拱橋", cat: "scene", icon: "🌉", img: "", svg: "arch_bridge", x: 34, scale: 1.35, flipX: false, zOrder: 0 },
      { id: "sc_lamp_town", name: "暖光街燈", cat: "scene", icon: "💡", img: "", svg: "lamp_town", x: 66, scale: 1, flipX: false, zOrder: 0 },
      { id: "sc_tree_sakura", name: "櫻花樹", cat: "scene", icon: "🌸", img: "", svg: "tree_sakura", x: 89, scale: 1.35, flipX: false, zOrder: 0 },
    ],
    ticketPrice: 0,
    avgTier: 2,
    originalStars: 2,
    starterHint: "接寫靈感：奶霜兔飛奔來送餐了，結果小火車發現便當裡居然忘了放筷子／或加錯辣醬，接下來會怎樣？",
    scenes: [
      {
        id: "st_1",
        tier: 2,
        usedSample: true,
        backdropId: "plaza",
        castIds: ["npc_cat", "paper_train"],
        stageProps: [
          { id: "sc_tree_autumn", name: "紅葉楓樹", cat: "scene", icon: "🍁", img: "", svg: "tree_autumn", x: 14, scale: 1.35, flipX: false, zOrder: 0 },
          { id: "sc_arch_bridge", name: "紙雕拱橋", cat: "scene", icon: "🌉", img: "", svg: "arch_bridge", x: 46, scale: 1.35, flipX: false, zOrder: 0 },
          { id: "prop_pie", name: "排骨便當", cat: "item", icon: "🍱", img: "", x: 68, scale: 1, flipX: false, zOrder: 0 },
        ],
        text: "秋風輕輕吹過紅葉楓樹，全鎮乘客等得快睡著了。喵喵站長氣得用力吹哨，整張臉漲得紅通通；可是紙雕小火車穩穩卡在拱橋前死活不動，還大喊：「不是我故障啦！我的排骨便當外送還沒到，肚子咕嚕咕嚕叫到連汽笛都破音了！」",
        detectedRhetoric: ["rh_redup", "rh_senses"],
        detectedPatterns: ["sp_quote"],
        stageFx: ["fx_sparkle", "fx_sensory_wave", "fx_bubble_styled"],
        actions: [
          { t: 0.0, cmd: "narrate", text: "秋風輕輕吹過紅葉楓樹，全鎮乘客等得快睡著了，喵喵站長氣得臉紅通通" },
          { t: 0.7, actor: "npc_cat", cmd: "dash_across", fromX: -12, toX: 28, dur: 1.0, face: "right", note: "急忙跑上月台" },
          { t: 1.9, actor: "npc_cat", cmd: "emo_angry", face: "right", note: "氣得用力吹哨" },
          { t: 3.1, actor: "paper_train", cmd: "say", text: "不是我故障啦！我的排骨便當外送還沒到，肚子咕嚕咕嚕叫到連汽笛都破音了！", bubble: "shout", face: "left" },
        ],
        aiFeedback: "把誤點原因改成「等排骨便當外送」，生活感與笑點瞬間爆表！接著寫下半段吧！",
      },
      {
        id: "st_2",
        tier: 1,
        usedSample: false,
        backdropId: "",
        castIds: [],
        stageProps: [],
        text: "",
        detectedRhetoric: [],
        detectedPatterns: [],
        stageFx: [],
        actions: [],
        aiFeedback: "提示：試著加上香味或聲音的描寫，讓小火車開心地鳴笛出發吧！",
      },
    ],
  },
  {
    id: "starter_shiba_homework",
    scriptKind: "starter",
    title: "柴柴農夫的作業被綿羊吃掉了",
    authorName: "接寫挑戰營",
    lang: "zh",
    status: "published",
    featured: true,
    backdropId: "math",
    castIds: ["npc_shiba", "animal_sheep", "principal"],
    stageProps: [
      { id: "sc_fl_sunflower", name: "向日葵叢", cat: "scene", icon: "🌻", img: "", svg: "flower_sunflower", x: 14, scale: 1, flipX: false, zOrder: 1 },
      { id: "sc_fence_wood", name: "木籬笆", cat: "scene", icon: "🪵", img: "", svg: "fence_wood", x: 46, scale: 1, flipX: false, zOrder: 0 },
      { id: "sc_fl_lavender", name: "薰衣草圃", cat: "scene", icon: "💜", img: "", svg: "flower_lavender", x: 74, scale: 1, flipX: false, zOrder: 1 },
      { id: "sc_tree_oak", name: "大橡樹", cat: "scene", icon: "🌳", img: "", svg: "tree_oak", x: 90, scale: 1.35, flipX: false, zOrder: 0 },
    ],
    ticketPrice: 0,
    avgTier: 2,
    originalStars: 2,
    starterHint: "接寫靈感：綿羊吃了考卷竟然變成數學天才！女校長會讓誰來重考？",
    scenes: [
      {
        id: "ss_1",
        tier: 3,
        usedSample: true,
        backdropId: "math",
        castIds: ["npc_shiba", "animal_sheep", "principal"],
        stageProps: [
          { id: "sc_fl_sunflower", name: "向日葵叢", cat: "scene", icon: "🌻", img: "", svg: "flower_sunflower", x: 16, scale: 1, flipX: false, zOrder: 1 },
          { id: "sc_fence_wood", name: "木籬笆", cat: "scene", icon: "🪵", img: "", svg: "fence_wood", x: 48, scale: 1, flipX: false, zOrder: 0 },
          { id: "prop_letter", name: "愛心信件", cat: "item", icon: "💌", img: "", x: 34, scale: 1, flipX: false, zOrder: 0 },
        ],
        text: "金燦燦的向日葵田裡，柴柴農夫飛奔過木籬笆，舉著只剩半張的數學考卷哭得發抖：「校長！真的不是我騙人！是綿羊覺得我寫的算式太香，一口咬掉了！」旁邊的綿羊嚼了兩下，卻一臉嫌棄地打了個飽嗝：「咩……這題你本來就寫錯了。」",
        detectedRhetoric: ["rh_exclaim", "rh_senses"],
        detectedPatterns: ["sp_quote"],
        stageFx: ["fx_sensory_wave", "fx_bubble_styled"],
        actions: [
          { t: 0.0, cmd: "narrate", text: "金燦燦的向日葵田裡，柴柴農夫飛奔過木籬笆，舉著只剩半張的數學考卷" },
          { t: 0.7, actor: "npc_shiba", cmd: "dash_across", fromX: -12, toX: 28, dur: 1.0, face: "right", note: "飛奔進田裡" },
          { t: 1.9, actor: "npc_shiba", cmd: "shiver", face: "right", note: "委屈得發抖" },
          { t: 3.1, actor: "npc_shiba", cmd: "say", text: "校長！真的不是我騙人！是綿羊覺得我寫的算式太香，一口咬掉了！", bubble: "shout", face: "right" },
          { t: 6.2, actor: "animal_sheep", cmd: "say", text: "咩……這題你本來就寫錯了。", bubble: "round", face: "left" },
        ],
        aiFeedback: "綿羊毒舌吐槽「這題你本來就寫錯了」超神！接著寫出爆笑結局吧！",
      },
      {
        id: "ss_2",
        tier: 1,
        usedSample: false,
        backdropId: "",
        castIds: [],
        stageProps: [],
        text: "",
        detectedRhetoric: [],
        detectedPatterns: [],
        stageFx: [],
        actions: [],
        aiFeedback: "提示：綿羊吃完作業會發生什麼神奇的事呢？試著寫兩三句連貫的故事！",
      },
    ],
  },
];
