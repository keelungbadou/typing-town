// ==========================================
// BRICK RUSH 99
// 不雅字眼過濾器 V3
// 排行榜名稱嚴格封鎖版
// 公開函式：containsProfanity()
// ==========================================

const PROFANITY_LIST = [
  // ==========================================
  // 英文｜常見髒話
  // ==========================================
  "fuck",
  "fucking",
  "fucked",
  "fucker",
  "fuckers",
  "motherfuck",
  "motherfucker",
  "motherfuckers",
  "shit",
  "shits",
  "shitty",
  "shithead",
  "shitface",
  "bullshit",
  "horseshit",
  "dipshit",
  "dumbshit",
  "bitch",
  "bitches",
  "bitching",
  "bastard",
  "asshole",
  "assholes",
  "dumbass",
  "jackass",
  "smartass",
  "dick",
  "dicks",
  "dickhead",
  "dickheads",
  "pussy",
  "pussies",
  "cunt",
  "cunts",
  "slut",
  "sluts",
  "whore",
  "whores",

  // ==========================================
  // 英文｜侮辱 / 挑釁
  // ==========================================
  "idiot",
  "idiots",
  "moron",
  "morons",
  "stupid",
  "stfu",
  "dumb",
  "loser",
  "losers",
  "scumbag",
  "scumbags",
  "jerk",
  "jerks",
  "prick",
  "pricks",
  "twat",
  "wanker",
  "wankers",
  "douche",
  "douchebag",
  "douchebags",
  "retard",
  "retarded",

  // ==========================================
  // 英文｜縮寫
  // ==========================================
  "WTF",
  "WTH",
  "GTFO",
  "FFS",
  "OMFG",
  "LMFAO",
  "FML",
  "KYS",

  // ==========================================
  // 英文｜性相關
  // ==========================================
  "blowjob",
  "handjob",
  "cumming",
  "cumshot",
  "semen",
  "porn",
  "porno",
  "pornhub",
  "horny",
  "milf",
  "nude",
  "nudes",
  "naked",

  // ==========================================
  // 中文｜台灣常見髒話（移除單字「幹／操」避免誤擋操場、樹幹、班幹部）
  // ==========================================
  "幹你",
  "幹妳",
  "幹你娘",
  "幹你媽",
  "幹妳娘",
  "幹妳媽",
  "幹拎娘",
  "幹林娘",
  "幹您娘",
  "幹恁娘",
  "幹你老師",
  "幹老師",
  "幹恁爸",
  "幹你祖媽",
  "幹你老母",
  "幹你全家",
  "幹你祖宗",
  "幹你老師咧",

  "操你",
  "操妳",
  "操你媽",
  "操妳媽",
  "操你娘",
  "操妳娘",
  "操機掰",
  "操你祖媽",
  "操你老母",

  "肏",
  "肏你",
  "肏妳",
  "肏你媽",
  "肏妳媽",
  "肏你娘",
  "肏妳娘",
  "肏你祖媽",

  // ==========================================
  // 中文｜台灣網路用語
  // ==========================================
  "靠北",
  "靠夭",
  "靠邀",
  "靠腰",
  "靠杯",
  "靠爸",
  "靠媽",
  "靠么",
  "靠北啦",
  "靠夭啦",
  "靠邀啦",
  "靠杯啦",
  "靠腰啦",
  "靠北喔",
  "靠夭喔",
  "靠邀喔",
  "靠杯喔",
  "靠腰喔",
  "靠北邊走",

  "媽的",
  "媽蛋",
  "媽逼",
  "馬的",
  "馬逼",
  "你媽的",
  "你媽逼",
  "你娘的",
  "你娘咧",
  "去你的",
  "去你媽的",
  "去你娘的",
  "恁爸",
  "恁娘",
  "林老師咧",

  "機掰",
  "雞掰",
  "雞巴",
  "機巴",
  "傻逼",
  "傻B",
  "傻b",
  "傻屌",
  "傻鳥",
  "傻卵",
  "機八",
  "雞吧",
  "機芭",
  "雞芭",
  "機掰人",
  "雞掰人",
  "機八人",

  "屌",
  "屌你",
  "屌妳",
  "屌你媽",
  "屌妳媽",
  "懶叫",
  "懶趴",
  "鳥你",
  "鳥蛋",

  "三小",
  "啥小",
  "衝三小",
  "供三小",
  "是在供三小",
  "哭爸",
  "哭夭",
  "北七",
  "白目",
  "肖ㄟ",
  "肖仔",
  "俗辣",
  "臭俗辣",
  "是在哈囉",

  // ==========================================
  // 中文｜性器官俗稱及變體
  // 嚴格封鎖排行榜名稱
  // ==========================================
  "懶覺",
  "懶叫",
  "覽覺",
  "覽叫",
  "懶趴",
  "覽趴",
  "爛覺",
  "爛叫",
  "懶教",
  "懶尻",
  "尻",
  "雞雞",
  "小雞雞",
  "鳥懶叫",
  "大屌",
  "奶子",
  "奶頭",
  "陰莖",
  "陰道",

  // ==========================================
  // 中文｜侮辱 / 貶低
  // ==========================================
  "智障",
  "智障兒",
  "弱智",
  "弱智兒",
  "腦殘",
  "腦癱",
  "白痴",
  "白癡",
  "蠢蛋",
  "蠢貨",
  "蠢材",
  "笨蛋",
  "笨狗",
  "廢物",
  "廢柴",
  "廢渣",
  "垃圾人",
  "人渣",
  "敗類",
  "賤人",
  "賤貨",
  "賤種",
  "賤骨頭",
  "王八",
  "王八蛋",
  "龜蛋",
  "龜兒子",
  "狗東西",
  "狗屎",
  "狗屁",
  "狗娘養的",
  "畜生",
  "畜牲",
  "禽獸",
  "雜種",
  "野種",
  "孬種",
  "孬貨",
  "婊",
  "婊子",
  "臭婊子",
  "騷貨",
  "騷逼",
  "騷雞",
  "賤婊",

  // ==========================================
  // 中文｜網路流行侮辱
  // ==========================================
  "沙雕",
  "腦子有病",
  "腦子壞了",
  "沒腦子",
  "弱爆",
  "廢到笑",
  "垃圾玩家",
  "菜雞",
  "菜逼",
  "菜狗",
  "臭菜雞",
  "孤兒",
  "孤兒玩家",
  "低能",
  "低能兒",
  "蠢逼",
  "蠢B",
  "蠢b",
  "爛貨",
  "爛人",
  "爛咖",
  "爛仔",
  "廢咖",
  "垃圾咖",
  "臭宅",
  "死宅",
  "肥豬",
  "死肥豬",
  "廢物人",
  "臭三八",
  "八婆",
  "死三八",

  // ==========================================
  // 中文｜性相關
  // ==========================================
  "做愛",
  "性交",
  "色情",
  "情色",
  "淫蕩",
  "淫賤",
  "淫娃",
  "淫蟲",
  "淫亂",
  "色狼",
  "色胚",
  "變態",
  "猥褻",
  "露點",
  "裸照",
  "裸體",
  "裸聊",
  "約炮",
  "約砲",
  "打炮",
  "打砲",
  "援交",
  "嫖娼",
  "賣淫",
  "妓女",
  "雞女",

  // ==========================================
  // 中文｜排泄物 / 挑釁
  // ==========================================
  "吃屎",
  "吃屎啦",
  "吃糞",
  "吃大便",
  "大便",
  "屎",
  "狗屎",
  "糞",
  "糞便",
  "拉屎",
  "去吃屎",
  "去死",
  "去死啦",
  "去死吧",
  "死全家",
  "死一死",
  "死媽",
  "死你媽",
  "死你全家",

  // ==========================================
  // 中文｜其他常見髒話
  // ==========================================
  "臭雞",
  "臭婊",
  "賤貨",
  "爛貨",
  "爛人",

  // ==========================================
  // 中英混寫｜封鎖帶攻擊性之 gay 辱罵用語（保留中性身分詞）
  // ==========================================
  "gay人",
  "gay佬",
  "死gay",
  "死gay人",
  "死gay佬",
  "臭gay",
  "噁gay",
  "gay仔",
  "gay狗",
  "gay畜",
  "gay人滾",
  "gay人去死",
  "gay人閉嘴",
  "gayren",
  "gaypeople",
  "gayguy",
  "gayloser",

  // ==========================================
  // 英文規避拼法
  // ==========================================
  "fuk",
  "fck",
  "fuq",
  "phuck",
  "sh1t",
  "sh!t",
  "b!tch",
  "biatch",
  "azzhole",
  "a55hole",
  "d1ck",
  "p0rn",
  "pr0n",
  "h0rny",

  // ==========================================
  // 台語 / 台羅 / 拼音式寫法
  // ==========================================
  "lanjiao",
  "lanjiau",
  "lan-kiao",
  "lan-kiau",
  "lanjiao lang",
  "lanpa",
  "lanba",
  "kaobei",
  "kaoyao",
  "kaopei",
  "kaninabu",
  "kaninabe",
  "kanina",
  "kanlimma",
  "kanlinma",
  "ganlinniang",
  "ganlinnia",
  "ganlimniang",

  // ==========================================
  // 其他中英混搭變體
  // ==========================================
  "gayren",
  "gay people",
  "gay guy",
  "gay loser",
];

// ==========================================
// 文字正規化
// ==========================================
function normalizeText(text) {
  if (text == null) return "";

  return (
    String(text)
      // Unicode 相容正規化：全形字母轉半形等
      .normalize("NFKC")
      .toLowerCase()

      // 移除零寬字元及不可見字元
      .replace(/[\u200B-\u200D\u2060\uFEFF]/g, "")

      // 移除空白
      .replace(/\s+/gu, "")

      // 移除標點及特殊符號
      .replace(/[\p{P}\p{S}]/gu, "")
  );
}

// ==========================================
// 英文 Leetspeak 正規化
// ==========================================
function normalizeLeet(text) {
  const map = {
    "0": "o",
    "1": "i",
    "3": "e",
    "4": "a",
    "5": "s",
    "7": "t",
    "@": "a",
    "$": "s",
  };

  return text.replace(/[013457@$]/g, (char) => map[char] || char);
}

// ==========================================
// 易誤擋之短英文縮寫／詞根改採單詞邊界 \b 比對；科學／教學詞加入白名單放行
const SAFE_EDU_WHITELIST = ["不完全變態", "完全變態", "變態發育", "變態反應", "屎殼郎", "沙雕"];
const SUBSTRING_EXCLUDES = new Set([
  "wth", "ffs", "kys", "wtf", "gtfo", "omfg", "fml", "dumb", "prick", "fuk", "shit",
  "sb", "gy", "jb", "tmd", "cnm", "nmsl", "mlgb", "變態", "沙雕", "屎",
]);
const EXTRA_ZH_PROFANITY = [
  // 注音諧音
  "ㄍㄋㄋ", "ㄍㄢˋ", "ㄎㄠˋ", "ㄐㄅ", "ㄌㄐ", "ㄊㄇㄉ", "ㄘㄠˋ", "ㄅㄧˇ",
  // 高頻髒話與簡體
  "他媽的", "她媽的", "草泥馬", "趕羚羊", "甘霖娘", "乾你娘", "臥槽", "我操",
  "靠盃", "靠背", "干你", "雞白", "你媽的", "去你的",
  // 暴力威脅／自傷／霸凌
  "快去死", "該死", "殺了你", "打死你", "揍死你", "自殺", "跳樓", "割腕",
  "死胖子", "醜八怪", "神經病", "不要臉", "滾開",
];

const NORMALIZED_PROFANITY_LIST = [
  ...new Set([...PROFANITY_LIST, ...EXTRA_ZH_PROFANITY].map(normalizeText).filter((w) => w && !SUBSTRING_EXCLUDES.has(w))),
];

function foldRepeats(text) {
  return text.replace(/([a-z])\1{2,}/g, "$1$1").replace(/(.)\1{3,}/g, "$1$1");
}

function foldRepeatsSingle(text) {
  return text.replace(/([a-z])\1{2,}/g, "$1").replace(/(.)\1{3,}/g, "$1");
}

const WORD_BOUNDARY_EN = /\b(cum|ass|asses|slut|dick|cock|fuck|fucks|fucker|fucking|fucked|fuk|shit|shits|shitty|bitch|kys|wth|ffs|wtf|gtfo|omfg|fml|dumb|prick|tmd|cnm|nmsl|mlgb)\b/i;

export function containsProfanity(text) {
  if (text == null || text === "") return false;
  let rawLower = String(text).normalize("NFKC").toLowerCase();
  for (const okTerm of SAFE_EDU_WHITELIST) {
    rawLower = rawLower.split(okTerm).join("");
  }
  const leetRaw = normalizeLeet(rawLower);
  const foldedRaw = foldRepeats(leetRaw);
  const foldedSingleRaw = foldRepeatsSingle(leetRaw);
  if (
    WORD_BOUNDARY_EN.test(rawLower)
    || WORD_BOUNDARY_EN.test(leetRaw)
    || WORD_BOUNDARY_EN.test(foldedRaw)
    || WORD_BOUNDARY_EN.test(foldedSingleRaw)
  ) {
    return true;
  }

  let cleanText = normalizeText(rawLower);
  if (!cleanText) return false;

  // 第一層：一般正規化比對
  if (NORMALIZED_PROFANITY_LIST.some((word) => cleanText.includes(word))) {
    return true;
  }

  // 第二層：英文 Leetspeak ＋ 重複字元折疊比對（同時涵蓋疊字保留雙字與單字）
  const leetText = normalizeLeet(cleanText);
  const foldedText = foldRepeats(leetText);
  const foldedSingleText = foldRepeatsSingle(leetText);
  if (
    (leetText !== cleanText && NORMALIZED_PROFANITY_LIST.some((word) => leetText.includes(word)))
    || (foldedText !== leetText && NORMALIZED_PROFANITY_LIST.some((word) => foldedText.includes(word)))
    || (foldedSingleText !== foldedText && NORMALIZED_PROFANITY_LIST.some((word) => foldedSingleText.includes(word)))
  ) {
    return true;
  }

  return false;
}
