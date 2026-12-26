// 臺灣國小 108 課綱 3～6 年級高頻國語／英語「句中填空」題庫載入器
// 原始題庫資料已依科目／年段獨立存放於 /questions/zh/g{3-6}.json 與 /questions/en/g{3-6}.json！

export const TEXTBOOK_CLOZE_ZH_RAW = {};
export const TEXTBOOK_CLOZE_EN_RAW = {};
export const TEXTBOOK_CLOZE_ZH = {};
export const TEXTBOOK_CLOZE_EN = {};

// === 商店主題自動分類（確保每間店只出與該店主題相關的課本填空題！）===
const SHOP_TOPIC_RULES_ZH = [
  ["bakery", /麵包|吐司|蛋糕|牛奶|飲料|果汁|汽水|湯|飯|早餐|午餐|晚餐|食物|點心|零食|水果|蘋果|西瓜|草莓|美味|香噴噴|香味|廚房|煮|吃|喝|刷牙|蛀牙|牙齒|營養|健康|肥皂|洗手|冰箱/],
  ["bookshop", /書|閱讀|作文|日記|故事|字典|標點|句號|問號|逗號|驚嘆號|書籤|圖書館|課本|生字|文字|寫作|報告|論文|文章|社論|朗讀|字跡|筆觸|詩|文學|知識|資料|新聞|報導|演講|詞語|語文|聯絡簿|功課|考試|題|作業|數學|查詢|聽課|黑板/],
  ["market", /錢|硬幣|零用錢|買|賣|消費|購物|清單|發票|記帳|撲滿|存錢|節省|省錢|打折|商品|價格|找零|市集|商店|攤位|環保袋|經濟|預算|規劃/],
  ["postoffice", /信|郵票|郵差|郵筒|郵局|地址|包裹|明信片|卡片|寄|祝福|留言|訊息|來源|真偽|網路|隱私|密碼|資訊|傳達|溝通|表達|對話|討論|傾聽|意見|辯論|發言|介紹|說明/],
  ["gazebo", /運動|跑步|慢跑|籃球|足球|跳繩|操場|體力|身體|疲累|休息|睡覺|熬夜|早起|鬧鐘|精神|心情|開心|快樂|生氣|緊張|煩惱|難過|深呼吸|冷靜|放鬆|微笑|笑|情緒|外套|圍巾|保暖|感冒|健康|耳朵|眼睛|坐姿|姿勢|伸展|指甲|音樂|唱歌|跳舞|演奏|鋼琴|直笛|畫畫|美術|創作|夢想|幸福|溫暖|窩心|感動|回憶/],
  ["fountain", /水|資源|節約|省水|環保|地球|環境|回收|垃圾|分類|清潔|乾淨|塑膠|紙張|電燈|電力|關燈|能源|太陽能|風力|氣候|暖化|減碳|生態|自然|海洋|河流|溪|湖|池塘|雨|森林|大樹|花|草|葉|蝴蝶|魚|海龜|鳥|天空|星星|月亮|太陽|彩虹|風景|天氣|晴朗|寒冷|溫暖|涼爽|空氣|微風|北風|雲|濕地|生物|公園/],
  ["farm", /農夫|農田|稻|小麥|玉米|番茄|紅蘿蔔|種子|作物|播種|收割|春|夏|秋|冬|泥土|蚯蚓|蜜蜂|瓢蟲|昆蟲|動物|貓|狗|小熊|兔|蝸牛|羊|鴨|候鳥|植物|開花|成長|照顧|陽光|雨水|澆水/],
  ["station", /火車|高鐵|車|公車|鐵道|月台|車票|平交道|柵欄|過馬路|斑馬線|讓座|旅行|旅程|畢業旅行|出門|出發|路線|地圖|安全|走廊|樓梯|奔跑|走路|交通|速度|慢行|遲到|準時|時間|安排|行程|社區|古蹟|老街|博物館|老橋|城市|城鄉|展覽|文化|旅遊|健行|爬山|海邊|露營|沙子|港口/],
  ["townhall", /禮貌|道歉|認錯|對不起|謝謝|抱歉|尊重|包容|誠實|善良|友善|信任|合作|團隊|分工|責任|義務|權利|公平|規則|法律|民主|公民|志工|公益|幫忙|協助|援手|守信用|如期|約定|排隊|隊伍|整齊|整理|書包|教室|椅子|窗戶|打掃|掃除|掃|領導|勇氣|謙虛|堅持|恆心|努力|目標|專心|專注|仔細|耐心|條理|獨立|思考|判斷|自信|友誼|朋友|同學|老師|家人|妹妹|弟弟|哥哥|爸爸|媽媽|奶奶|長輩|學校|班長/],
];

const SHOP_TOPIC_RULES_EN = [
  ["bakery", /\b(apple|banana|pear|berry|milk|water|juice|soda|cake|bread|rice|egg|soup|pizza|cookie|pie|breakfast|lunch|dinner|eat|drink|food|yummy|sweet|hot|cold|hungry|thirsty|soap|wash|teeth|brush|healthy|kitchen|bake|cook|plate|fork|spoon|cup|fridge|salt|sugar)\b/i],
  ["bookshop", /\b(book|read|reading|story|stories|diary|journal|word|words|dictionary|library|page|bookmark|pencil|pen|eraser|ruler|paper|draw|paint|palette|write|writing|homework|score|test|subject|math|science|social|art|review|summary|check|knowledge|idea|ideas|desk|chair|class|school|teacher|learn)\b/i],
  ["market", /\b(coin|coins|save|price|list|bag|pouch|buy|shop|market|change|count|borrow|gift|toy|fix|reuse|choice|want|need|spend|money|fair|ticket)\b/i],
  ["postoffice", /\b(letter|stamp|address|mail|card|postman|send|seal|note|comment|details|password|online|story|news|message|wishes|greet|hello|thanks|sorry|invite|tell|speak|voice|opinion|smile)\b/i],
  ["gazebo", /\b(rest|sleep|tired|calm|breathe|breath|mind|happy|glad|proud|nervous|excited|afraid|courage|friend|friendship|play|sing|song|music|piano|flute|sound|dance|clap|jump|run|soccer|frisbee|track|pool|swim|exercise|health|coat|jacket|hat|sock|dress|shoes|glasses|warm|cool|relax|cheer|harmony|talent|feel)\b/i],
  ["fountain", /\b(water|rain|rainy|cloud|clouds|wind|windy|sky|sun|sunny|moon|stars|star|blue|tree|trees|flower|flowers|green|fish|frog|park|lake|pond|nature|earth|planet|world|recycle|trash|bin|clean|air|energy|gasoline|bright|lamp|light|fan|bottle|protect|shower|garden|spring|summer|autumn|winter)\b/i],
  ["farm", /\b(farm|farmer|seed|wheat|corn|tomatoes|carrots|bee|ladybug|worms|duck|sheep|rabbit|cat|dog|bear|bird|panda|duck|tiger|monkey|giraffe|vet|animals|plant|grow|bloom|soil|grass|picnic)\b/i],
  ["station", /\b(train|bus|car|bike|ticket|platform|street|corner|crossing|line|road|trip|travel|weekend|Sunday|Tuesday|morning|evening|weekday|calendar|museum|landmark|hospital|bathroom|bedroom|living|door|window|floor|ceiling|clock|umbrella|backpack|bag|danger|behind|under|beside|slowly|fast)\b/i],
  ["townhall", /\b(polite|kind|gentle|nice|respect|trust|teamwork|share|help|helpful|guide|support|honest|patient|patience|role|goal|practice|progress|effort|plan|planning|schedule|focus|focused|positive|creative|curious|decide|method|correct|accuracy|speed|balance|memory|community|everyone|family|mom|dad|sister|brother|future|junior|wonderful|amazing|tidy|wait|line|quiet|quietly|stand|follow|resolve|carefully)\b/i],
];

function inferShopTopic(text, isEn = false) {
  const rules = isEn ? SHOP_TOPIC_RULES_EN : SHOP_TOPIC_RULES_ZH;
  for (const [shop, re] of rules) {
    if (re.test(text)) return shop;
  }
  return "townhall";
}

function replaceObjectKeys(target, nextObj) {
  for (const k of Object.keys(target)) delete target[k];
  Object.assign(target, nextObj);
}

function buildZhEntries(g, list) {
  return (Array.isArray(list) ? list : []).map(([sent, goal, hint]) => {
    const shop = inferShopTopic(`${sent} ${goal} ${hint}`, false);
    return {
      rawSent: sent,
      rawHint: hint || "",
      grade: Number(g),
      shop,
      npc: `${sent}（提示：${hint}）`,
      goal,
    };
  });
}

function buildEnEntries(g, list) {
  return (Array.isArray(list) ? list : []).map(([en, goalEn, zh, goalZh]) => {
    const shop = inferShopTopic(`${en} ${goalEn}`, true);
    return {
      rawEn: en,
      rawZh: zh || "",
      grade: Number(g),
      shop,
      npcEn: en,
      npcZh: `${zh}（提示：${goalZh}）`,
      goalEn,
      goalZh,
    };
  });
}

export function hydrateTextbookClozeGrade(grade, zhList, enList) {
  const g = String([3, 4, 5, 6].includes(Number(grade)) ? Number(grade) : 3);
  if (Array.isArray(zhList)) {
    TEXTBOOK_CLOZE_ZH_RAW[g] = zhList;
    TEXTBOOK_CLOZE_ZH[g] = buildZhEntries(g, zhList);
  }
  if (Array.isArray(enList)) {
    TEXTBOOK_CLOZE_EN_RAW[g] = enList;
    TEXTBOOK_CLOZE_EN[g] = buildEnEntries(g, enList);
  }
}

export function hydrateTextbookCloze(zhRaw, enRaw) {
  const nextZhRaw = (zhRaw && typeof zhRaw === "object") ? zhRaw : {};
  const nextEnRaw = (enRaw && typeof enRaw === "object") ? enRaw : {};
  replaceObjectKeys(TEXTBOOK_CLOZE_ZH_RAW, nextZhRaw);
  replaceObjectKeys(TEXTBOOK_CLOZE_EN_RAW, nextEnRaw);

  const nextZh = Object.fromEntries(
    Object.entries(TEXTBOOK_CLOZE_ZH_RAW).map(([g, list]) => [g, buildZhEntries(g, list)])
  );
  const nextEn = Object.fromEntries(
    Object.entries(TEXTBOOK_CLOZE_EN_RAW).map(([g, list]) => [g, buildEnEntries(g, list)])
  );
  replaceObjectKeys(TEXTBOOK_CLOZE_ZH, nextZh);
  replaceObjectKeys(TEXTBOOK_CLOZE_EN, nextEn);
}

// 依等級產生與「L1～L5 打字難度」匹配且絕不斷詞的填空目標字串
export function buildZhClozeGoal(rawSent, word, lv) {
  const sent = String(rawSent || "").trim();
  const filled = sent.replace("＿＿", word);
  if (lv <= 2) return word;
  if (lv === 3) {
    const clauses = filled.split(/[，。！？]/).map((s) => s.trim()).filter((c) => c.includes(word));
    return (clauses[0] || filled).replace(/[。！？]$/, "").trim();
  }
  return lv === 4 ? filled.replace(/[。！？]$/, "").trim() : filled;
}

export function buildEnClozeGoal(rawEn, word, lv) {
  const filled = String(rawEn || "").replace("___", word).trim();
  if (lv <= 2) return word;
  if (lv === 3) {
    const clauses = filled.split(/[,.!?]/).map((s) => s.trim()).filter((c) => c.toLowerCase().includes(word.toLowerCase()));
    return (clauses[0] || filled).trim();
  }
  return filled;
}

// 取得與「商店主題」高度相關的年級填空池（不足時只補相鄰年級的同主題題，絕不亂跨主題！）
export function getClozePoolForShop(grade, shopKey, isEn = false) {
  const bank = isEn ? TEXTBOOK_CLOZE_EN : TEXTBOOK_CLOZE_ZH;
  const g = [3, 4, 5, 6].includes(Number(grade)) ? Number(grade) : 3;
  const exact = (bank[g] || []).filter((it) => it.shop === shopKey);
  if (exact.length >= 3) return exact;
  const adj = [];
  for (const ng of [g - 1, g + 1, g - 2, g + 2]) {
    if (!bank[ng]) continue;
    for (const it of bank[ng]) {
      if (it.shop === shopKey) adj.push(it);
    }
  }
  const combined = [...exact, ...adj];
  if (combined.length > 0) return combined;
  return bank[g] || [];
}
