// Extracted verbatim from 國中會考複習網/app.js lines 2762-5232
  const PET_CATALOG = {
    chinese: {
      subject: "國文",
      emoji: "🦝",
      color: "#5f7a61",
      baseName: "墨寶",
      species: "水墨小狸貓",
      quotes: ["文意抓得真準，再接再厲！", "字裡行間藏著線索，我們一起看清楚～", "讀完這篇短文，氣質都變好了呢！"],
      jobs: {
        A: { name: "翰林書生狸", tag: "文言古風線", desc: "精通古文典故，披上青衫執大毛筆。", ult: "文曲星君・墨寶" },
        B: { name: "說書茶館狸", tag: "閱測素養線", desc: "擅長長文推論，捧著茶杯說書解惑。", ult: "萬卷宗師・墨寶" },
      },
    },
    english: {
      subject: "英語",
      emoji: "🦉",
      color: "#5b82a0",
      baseName: "奧利",
      species: "英倫小貓頭鷹",
      quotes: ["Awesome! Keep going!", "單字與文法都在腦袋裡發光囉！", "先抓動詞時態，答案就呼之欲出！"],
      jobs: {
        A: { name: "文法紳士梟", tag: "文法句型線", desc: "戴上單片眼鏡，精準拆解每一條句型。", ult: "皇家大法官・奧利" },
        B: { name: "環遊信使梟", tag: "閱讀視野線", desc: "背起郵差包，帶著你讀遍世界文章。", ult: "世界領航員・奧利" },
      },
    },
    math: {
      subject: "數學",
      emoji: "🐕",
      color: "#c88a3b",
      baseName: "阿算",
      species: "三角尺小柴犬",
      quotes: ["這條輔助線畫得漂亮！", "計算要穩住，小心正負號陷阱喔！", "幾何與代數難不倒我們汪！"],
      jobs: {
        A: { name: "算籌機關犬", tag: "代數運算線", desc: "戴上算盤護腕，推導公式快狠準。", ult: "拉普拉斯之犬・阿算" },
        B: { name: "幾何測繪犬", tag: "幾何空間線", desc: "背負黃金圓規，看穿一切空間角度。", ult: "歐幾里得建築師・阿算" },
      },
    },
    science: {
      subject: "自然",
      emoji: "🐱",
      color: "#c96f4a",
      baseName: "燒杯喵",
      species: "護目鏡小橘貓",
      quotes: ["觀察力 +10！實驗精神滿分喵！", "注意圖表座標軸與單位變化喔！", "科學原理連起來看就通了喵～"],
      jobs: {
        A: { name: "煉金實驗貓", tag: "理化實驗線", desc: "換上白大褂，掌管反應與能量守恆。", ult: "元素煉成師・燒杯喵" },
        B: { name: "星象博物貓", tag: "生物地科線", desc: "舉起望遠鏡，探索生態與宇宙奧祕。", ult: "宇宙觀測者・燒杯喵" },
      },
    },
    social: {
      subject: "社會",
      emoji: "🐢",
      color: "#6b705c",
      baseName: "探險龜",
      species: "羅盤小陸龜",
      quotes: ["一步一腳印，歷史脈絡越來越清楚！", "先看地圖經緯與時間軸，穩紮穩打！", "公民素養與時事連結得很好喔！"],
      jobs: {
        A: { name: "史官編年龜", tag: "歷史典藏線", desc: "背負青銅書匣，熟稔古今朝代脈絡。", ult: "時空典藏者・探險龜" },
        B: { name: "大航海領航龜", tag: "地理公民線", desc: "戴上船長帽，掌握世界版圖與法政。", ult: "世界議長・探險龜" },
      },
    },
    teacher_tsai: {
      subject: "全科督學",
      mentorOnly: false,
      animSheet: "assets/pets/pet_teacher_tsai.webp",
      animStages: {
        1: { sheet: "assets/pets/pet_teacher_tsai.webp?v=2",   label: "階段 1・蔡老師（請好好唸書）" },
        2: { sheet: "assets/pets/pet_teacher_tsai_2.webp?v=2", label: "階段 2・真．蔡老師（再不認真試試看）" },
        3: { sheet: "assets/pets/pet_teacher_tsai_3.webp?v=2", label: "階段 3・怒．蔡老師（不唸書可別怪我不客氣）" },
      },
      poseLabels: {
        idle: "😌 淡定注視",
        happy: "⚡ 招牌出手",
        think: "👀 嚴厲盯場",
        sleep: "🤫 靜心督學",
      },
      emoji: "👩‍🏫",
      color: "#8c2f39",
      baseName: "蔡老師",
      species: "請好好唸書",
      quotes: [
        "請好好唸書，今天這幾題錯題一定要徹底搞懂喔！",
        "手機先放旁邊，專心寫完這一回，老師相信你做得到。",
        "觀念不清楚就去開互動實驗室動手操作，別用死背的！",
        "噓～安靜看清楚題幹，線索都藏在細節裡。",
      ],
      stageQuotes: {
        2: [
          "再不認真試試看！剛才那題明明講過，快給我重新檢查一遍！",
          "扇子已經拿起來了喔，今天弱點單元沒補完不准偷懶！",
          "還敢分心？先把基礎題全部穩穩拿下再說！",
        ],
        3: [
          "不唸書可別怪我不客氣！劍都出鞘了，現在立刻把錯題本清零！",
          "會考倒數沒時間裝傻了，今天沒刷滿目標題數別想下課！",
          "很好，這才像樣！保持這股狠勁，A++ 就在前面等著你！",
        ],
      },
      jobs: {
        A: { name: "真．蔡老師（再不認真試試看）", tag: "嚴師督促線", desc: "解鎖高馬尾金色扇氣斬造型，專治拖延症與粗心失分。", ult: "怒．蔡老師（不唸書可別怪我不客氣）" },
        B: { name: "真．蔡老師（再不認真試試看）", tag: "鐵血衝刺線", desc: "解鎖高馬尾金色扇氣斬造型，緊盯高鑑別拉分題絕不放水。", ult: "怒．蔡老師（不唸書可別怪我不客氣）" },
      },
    },
    mentor_prince: {
      subject: "親師伴讀",
      mentorOnly: true,
      animSheet: "assets/pets/pet_mentor_prince.webp",
      animStages: {
        1: { sheet: "assets/pets/pet_mentor_prince.webp",   label: "階段 1・深藍經典西裝" },
        2: { sheet: "assets/pets/pet_mentor_prince_2.webp", label: "階段 2・金絲眼鏡暖男" },
        3: { sheet: "assets/pets/pet_mentor_prince_3.webp", label: "階段 3・紅毯燕尾禮服" },
      },
      emoji: "🤵",
      color: "#2b4263",
      baseName: "宥廷",
      species: "陽光伴讀夥伴",
      quotes: [
        "陪孩子一起衝刺的你最有魅力了，今天也辛苦囉！",
        "別給自己太大壓力，我們慢慢把弱點一個個補起來就好～",
        "剛剛關注孩子進度的樣子超專注，為你比個大大的讚！",
        "偶爾也要泡杯咖啡休息一下，陪考是馬拉松，我都在這裡陪你！",
      ],
      stageQuotes: {
        2: [
          "換上金絲眼鏡陪你看弱點分析，孩子的每一步進步我都幫你記著喔！",
          "別急，先深呼吸喝口茶，我陪你慢慢把本週複習節奏排好～",
          "有你這麼細心的陪伴，孩子一定能穩穩跨過目標門檻！",
        ],
        3: [
          "今天特別換上正式禮服，為這段時間全力陪伴孩子的你鼓掌致敬！",
          "走過這段衝刺路真的不容易，你和孩子都是最耀眼的主角！",
          "無論考前還是考後，這份用心陪伴都值得最熱烈的掌聲！",
        ],
      },
      jobs: {
        A: { name: "首席陪考顧問・宥廷", tag: "暖心守護線", desc: "解鎖金絲眼鏡駝色暖男造型，把陪考焦慮變成從容步調。", ult: "星耀紅毯男神・宥廷" },
        B: { name: "全能督學領航・宥廷", tag: "精準策略線", desc: "解鎖金絲眼鏡精英教授造型，陪你精準追蹤弱點雷達。", ult: "傳奇星光導師・宥廷" },
      },
    },
    mentor_goddess: {
      subject: "親師伴讀",
      mentorOnly: true,
      animSheet: "assets/pets/pet_mentor_goddess.webp",
      animStages: {
        1: { sheet: "assets/pets/pet_mentor_goddess.webp",   label: "階段 1・知性豆綠西裝" },
        2: { sheet: "assets/pets/pet_mentor_goddess_2.webp", label: "階段 2・名媛小香風套裝" },
        3: { sheet: "assets/pets/pet_mentor_goddess_3.webp", label: "階段 3・星耀玫瑰金禮服" },
      },
      emoji: "✨",
      color: "#a86b5c",
      baseName: "子晴",
      species: "氣質伴讀夥伴",
      quotes: [
        "今天也抽空來關心孩子的複習狀況，真的很用心喔！",
        "陪伴是最棒的禮物，先深呼吸微笑一下，再一起幫孩子加油吧～",
        "看到你這麼認真陪考，忍不住想給你一個愛心和掌聲！",
        "累了就稍微閉眼休息一下，有我陪你一起看進度不孤單喔！",
      ],
      stageQuotes: {
        2: [
          "換上小香風新造型來陪你囉～今天也一起輕鬆看孩子的學習進度吧！",
          "你真的把孩子照顧得很好，別忘了也給自己一點溫柔鼓勵喔！",
          "揮揮手幫你打氣！每天一點一滴的陪伴都會變成考場上的底氣～",
        ],
        3: [
          "換上星耀晚禮服，雙手比大愛心獻給最用心陪伴孩子的你！",
          "一路陪著孩子成長的你超級閃耀，為這份堅持獻上滿滿掌聲！",
          "我們一起見證孩子的進步，今天也祝你擁有最美好的心情喔！",
        ],
      },
      jobs: {
        A: { name: "溫柔名媛伴讀・子晴", tag: "暖心應援線", desc: "解鎖象牙白小香風名媛套裝，用滿滿微笑陪你度過考前每天。", ult: "星耀晚宴女神・子晴" },
        B: { name: "知性領航主播・子晴", tag: "知性督導線", desc: "解鎖珍珠知性小香風造型，清晰陪讀每週進度與錯題變化。", ult: "璀璨星光女神・子晴" },
      },
    },
    mentor_taehyun: {
      subject: "親師伴讀",
      mentorOnly: true,
      animSheet: "assets/pets/pet_mentor_taehyun.webp",
      animStages: {
        1: { sheet: "assets/pets/pet_mentor_taehyun.webp",   label: "階段 1・清爽白背心（專注起跑）" },
        2: { sheet: "assets/pets/pet_mentor_taehyun_2.webp", label: "階段 2・針織護耳帽（熱血特訓）" },
        3: { sheet: "assets/pets/pet_mentor_taehyun_3.webp", label: "階段 3・白金王子夾克（巔峰應援）" },
      },
      emoji: "🎸",
      color: "#2c5e8a",
      baseName: "俊傑",
      species: "熱血伴讀夥伴",
      quotes: [
        "今天也專心陪著孩子一起進步，辛苦了，給你一個大大的讚！",
        "複習就像練團排練，每天累積一點點，上考場就能超穩發揮！",
        "先把最弱的單元抓出來逐一攻克，我一直在這裡陪你加油！",
        "偶爾也要深呼吸放鬆一下，保持好節奏才能走到終點喔！",
      ],
      stageQuotes: {
        2: [
          "換上針織帽開啟熱血特訓模式！這週我們一起把弱點徹底突破吧！",
          "看你這麼用心追蹤孩子的學習進度，一定要幫你大聲應援！",
          "別擔心進度，把錯題整理好再練一次，實力馬上就補起來了！",
        ],
        3: [
          "換上舞台白金夾克登場！獻上專屬比心，為全力陪考的你喝采！",
          "這一路上的堅持和陪伴超耀眼，考前最後衝刺我們一起拿滿分！",
          "有你穩穩守在身邊，孩子一定能在會考舞台發光發熱！",
        ],
      },
      jobs: {
        A: { name: "熱血應援導師・俊傑", tag: "活力陪伴線", desc: "解鎖反差萌針織護耳帽造型，用滿滿熱血能量幫陪考打氣。", ult: "舞台星耀王子・俊傑" },
        B: { name: "精準特訓領航・俊傑", tag: "高效衝刺線", desc: "解鎖針織帽特訓造型，鎖定弱點單元高效陪跑不迷航。", ult: "巔峰耀眼巨星・俊傑" },
      },
    },
    mentor_rose: {
      subject: "親師伴讀",
      mentorOnly: true,
      animSheet: "assets/pets/pet_mentor_rose.webp",
      animStages: {
        1: { sheet: "assets/pets/pet_mentor_rose.webp",   label: "階段 1・日常陪讀" },
        2: { sheet: "assets/pets/pet_mentor_rose_2.webp", label: "階段 2・學院知性" },
        3: { sheet: "assets/pets/pet_mentor_rose_3.webp", label: "階段 3・玫瑰晚宴" },
      },
      emoji: "🌹",
      color: "#9e3b4c",
      baseName: "佳穎",
      species: "水彩玫瑰伴讀夥伴",
      quotes: [
        "今天也陪孩子把錯題一題題看懂，辛苦你了，先深呼吸一下。",
        "別急著趕進度，我們先把最弱的單元穩穩補起來。",
        "你陪讀的樣子很專注，這份穩定就是孩子最好的底氣。",
        "累了就休息一下，陪考是長跑，我在這裡陪你調整節奏。",
      ],
      stageQuotes: {
        2: [
          "換上學院造型陪你看弱點分析，今天的進度我都幫你記著。",
          "先把本週複習節奏排好，再一格一格往前推，不慌不忙。",
          "有你這樣細心陪伴，孩子一定能穩穩跨過目標門檻。",
        ],
        3: [
          "換上玫瑰晚宴造型，為一路陪伴孩子的你獻上掌聲。",
          "走過這段衝刺路不容易，你和孩子都是最耀眼的主角。",
          "考前考後都一樣，這份用心值得最熱烈的喝采。",
        ],
      },
      jobs: {
        A: { name: "學院知性顧問・佳穎", tag: "暖心守護線", desc: "解鎖深藍學院西裝與金絲眼鏡造型，陪你從容排好複習節奏。", ult: "玫瑰晚宴女神・佳穎" },
        B: { name: "精準陪讀領航・佳穎", tag: "精準策略線", desc: "解鎖學院知性造型，陪你精準追蹤弱點與進度變化。", ult: "璀璨玫瑰女神・佳穎" },
      },
    },
    mentor_shenche: {
      subject: "親師伴讀",
      mentorOnly: true,
      accessDefault: { student: false, mentor: false, friendStudent: true, friendMentor: true },
      animSheet: "assets/pets/pet_mentor_shenche.webp",
      animStages: {
        1: { sheet: "assets/pets/pet_mentor_shenche.webp",   label: "階段 1・日常陪讀" },
        2: { sheet: "assets/pets/pet_mentor_shenche_2.webp", label: "階段 2・學院知性" },
        3: { sheet: "assets/pets/pet_mentor_shenche_3.webp", label: "階段 3・星夜晚宴" },
      },
      emoji: "⭐",
      color: "#4a6fa5",
      baseName: "柏翰",
      species: "水彩星夜伴讀夥伴",
      quotes: [
        "先別慌，我們把這題拆成三小步，一步一步來。",
        "錯題不可怕，可怕的是沒看懂錯在哪，我陪你逐題拆。",
        "節奏穩住就好，今天的進度我都幫你記著。",
        "累了就休息一下，回來我們再把最弱的單元補齊。",
      ],
      stageQuotes: {
        2: [
          "換上學院造型陪你看弱點分析，先抓最值得補的三個單元。",
          "複習計畫排好了，照著節奏走，不用跟別人比速度。",
          "你陪讀的專注，就是孩子最穩的底氣。",
        ],
        3: [
          "換上星夜晚宴造型，為一路陪伴的你獻上掌聲。",
          "走過衝刺這段路不容易，你和孩子都值得被看見。",
          "考前考後都一樣，這份用心最耀眼。",
        ],
      },
      jobs: {
        A: { name: "學院拆題顧問・柏翰", tag: "冷靜拆題線", desc: "解鎖深藍學院西裝與銀灰領帶造型，陪你把難題拆成小步驟。", ult: "星夜晚宴紳士・柏翰" },
        B: { name: "精準陪跑領航・柏翰", tag: "精準策略線", desc: "解鎖學院知性造型，陪你精準追蹤弱點與進度變化。", ult: "璀璨星夜紳士・柏翰" },
      },
    },
  };

  function canUseMentorCompanions() {
    return ["parent", "teacher", "admin", "subadmin"].includes(effectiveRole());
  }

  function isLiveCompanionPet(subjKey) {
    return Boolean(PET_CATALOG[subjKey]?.animSheet);
  }

  // 四個受眾格（身分 × 好友）各自勾選，勾誰誰能用，可涵蓋任意組合（16 種）；
  // 全勾 = 全開放、全不勾 = 完全停用（管理員永遠可用）。
  const COMPANION_ACCESS_GROUPS = [["student", "非好友學生"], ["mentor", "非好友親師"], ["friendStudent", "好友學生"], ["friendMentor", "好友親師"]];
  const LIVE_COMPANION_KEYS = ["teacher_tsai", "mentor_prince", "mentor_goddess", "mentor_taehyun", "mentor_rose", "mentor_shenche"];

  function isCompanionAdmin() {
    return ["admin", "subadmin"].includes(effectiveRole());
  }

  function companionAccessFor(subjKey) {
    const cat = PET_CATALOG[subjKey];
    const defaults = cat?.accessDefault || (cat?.mentorOnly
      ? { student: false, mentor: true, friendStudent: false, friendMentor: true }
      : { student: true, mentor: true, friendStudent: true, friendMentor: true });
    const stored = companionAccessMap[subjKey] || {};
    if (stored.cells && typeof stored.cells === "object") return { ...defaults, ...stored.cells };
    if ("friend" in stored || "student" in stored || "mentor" in stored) {
      // 舊版 AND 格式（勾選=必要條件）換算成四格
      const ok = (isStudent, isFriend) =>
        (!stored.student || isStudent) && (!stored.mentor || !isStudent) && (!stored.friend || isFriend);
      return { student: ok(true, false), mentor: ok(false, false), friendStudent: ok(true, true), friendMentor: ok(false, true) };
    }
    return defaults;
  }

  function canUsePet(subjKey) {
    const cat = PET_CATALOG[subjKey];
    if (!cat) return false;
    if (isCompanionAdmin()) return true;
    const access = companionAccessFor(subjKey);
    const isStudent = effectiveRole() === "student";
    const cell = currentUser?.isPrivateFriend
      ? (isStudent ? "friendStudent" : "friendMentor")
      : (isStudent ? "student" : "mentor");
    return Boolean(access[cell]);
  }

  function getShowcaseCompanionKeys() {
    return LIVE_COMPANION_KEYS.filter(sk => canUsePet(sk));
  }

  function companionAccessChecksHtml(subjKey) {
    if (!isCompanionAdmin()) return "";
    const access = companionAccessFor(subjKey);
    return `<span class="companion-access-wrap" data-access-row="${subjKey}">
      <button type="button" class="companion-access-btn" data-access-toggle title="開放管理" aria-label="開放管理">⚙</button>
      <span class="companion-access-pop hidden" data-access-pop>
        <span class="cap-title">開放給</span>
        ${COMPANION_ACCESS_GROUPS.map(([g, label]) =>
          `<label><input type="checkbox" data-companion-access="${subjKey}:${g}" ${access[g] ? "checked" : ""} /> ${label}</label>`).join("")}
      </span>
    </span>`;
  }

  function wireCompanionAccessChecks(root) {
    if (!root || !isCompanionAdmin()) return;
    root.querySelectorAll("[data-access-row]").forEach(row => {
      row.addEventListener("click", e => e.stopPropagation());
    });
    root.querySelectorAll("[data-access-toggle]").forEach(btn => {
      btn.addEventListener("click", () => {
        const pop = btn.parentElement.querySelector("[data-access-pop]");
        const willOpen = pop.classList.contains("hidden");
        document.querySelectorAll("[data-access-pop]").forEach(p => p.classList.add("hidden"));
        if (willOpen) pop.classList.remove("hidden");
      });
    });
    if (!document.documentElement.dataset.accessPopWired) {
      document.documentElement.dataset.accessPopWired = "1";
      document.addEventListener("click", () => {
        document.querySelectorAll("[data-access-pop]").forEach(p => p.classList.add("hidden"));
      });
      document.addEventListener("keydown", e => {
        if (e.key === "Escape") document.querySelectorAll("[data-access-pop]").forEach(p => p.classList.add("hidden"));
      });
    }
    root.querySelectorAll("[data-companion-access]").forEach(box => {
      box.addEventListener("change", async () => {
        const [petKey, group] = box.dataset.companionAccess.split(":");
        const allowed = box.checked;
        box.disabled = true;
        try {
          const res = await apiJson("/api/admin/users", {
            method: "POST",
            body: JSON.stringify({ action: "set_companion_access", petKey, group, allowed }),
          });
          if (res && res.companionAccess) companionAccessMap = res.companionAccess;
          const label = COMPANION_ACCESS_GROUPS.find(([g]) => g === group)?.[1] || group;
          showToast(`${allowed ? "✅" : "🚫"} 「${PET_CATALOG[petKey]?.baseName || petKey}」${allowed ? "已開放給" : "已關閉"}${label}`);
        } catch {
          box.checked = !allowed;
          showToast("設定儲存失敗，請稍後再試");
        } finally {
          box.disabled = false;
        }
      });
    });
  }

  function activateMentorCompanion(sk) {
    if (!canUsePet(sk) || !isLiveCompanionPet(sk)) return;
    const p = ensurePetState();
    if (!p.pets[sk]) {
      p.pets[sk] = { xp: 0, job: null, stage: 1, mood: 100, affinity: 1, hatchedAt: new Date().toISOString() };
    }
    p.activeId = sk;
    petActivePose = "happy";
    syncHistory();
    renderPetNest();
    triggerFloatingPetMotion("pet-motion-hop");
    clearTimeout(petPoseTimer);
    petPoseTimer = setTimeout(() => { petActivePose = "idle"; renderFloatingPetTrigger(); }, 2800);
    const cat = PET_CATALOG[sk];
    showToast(`${cat.emoji} 已切換伴讀夥伴「${cat.baseName}」！`);
  }

  function buildMentorCompanionShowcaseHtml(activeId) {
    const keys = getShowcaseCompanionKeys();
    if (!keys.length) return "";
    return `
      <div class="mentor-companion-banner">
        <div class="mentor-companion-head">
          <strong>${canUseMentorCompanions() ? "🌟 專屬伴讀夥伴" : "🌟 特別伴讀夥伴"}</strong>
        </div>
        <div class="mentor-companion-grid">
          ${keys.map(sk => {
            const c = PET_CATALOG[sk];
            const isAct = activeId === sk;
            return `
              <div class="mentor-companion-card ${isAct ? "active" : ""}" data-pick-mentor-pet="${sk}">
                <div class="pet-stage pet-stage-sm is-live-companion" style="width:56px; height:56px; border-radius:13px; flex-shrink:0;">
                  ${renderPetSpriteHtml(sk, isAct ? "happy" : "idle", 1)}
                </div>
                <div style="min-width:0; flex:1;">
                  <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
                    <strong style="font-size:0.9rem;">${companionHeadAvatarHtml(sk, 22)} ${esc(c.baseName)}</strong>
                    ${isAct ? `<span class="badge">陪伴中</span>` : `<span class="badge badge-warn">立即切換</span>`}
                  </div>
                  <div class="muted" style="font-size:0.74rem; margin-top:1px;">${esc(c.species)}</div>
                  ${companionAccessChecksHtml(sk)}
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;
  }

  function grantMentorAccompanyReward(reason = "陪伴督導") {
    if (!canUseMentorCompanions()) return;
    const p = ensurePetState();
    const today = todayStr();
    if (p.lastMentorRewardDate === today) return;
    p.lastMentorRewardDate = today;
    grantPetStudyReward({ petXp: 15, treats: 1, reason });
    syncHistory();
  }

  // All 26 2x2 sprite sheets (egg + 5 starters + 10 Stage-2 jobs + 10 Stage-3 ultimates) in assets/pets/
  const PET_SHEET_AVAILABLE = new Set([
    "egg",
    "chinese_1", "english_1", "math_1", "science_1", "social_1",
    "chinese_2a", "chinese_2b", "english_2a", "english_2b", "math_2a", "math_2b", "science_2a", "science_2b", "social_2a", "social_2b",
    "chinese_3a", "chinese_3b", "english_3a", "english_3b", "math_3a", "math_3b", "science_3a", "science_3b", "social_3a", "social_3b",
  ]);
  let petActivePose = "idle";
  let petPoseTimer = null;

  function ensurePetState() {
    if (!state.pet || typeof state.pet !== "object") {
      state.pet = { eggXp: 0, activeId: null, treats: 0, superTreats: 0, pets: {}, unlockedEggs: 1, showInQuiz: true };
    }
    state.pet.eggXp = Number(state.pet.eggXp || 0);
    state.pet.treats = Number(state.pet.treats || 0);
    state.pet.superTreats = Number(state.pet.superTreats || 0);
    state.pet.unlockedEggs = Math.max(1, Number(state.pet.unlockedEggs || 1));
    if (typeof state.pet.showInQuiz !== "boolean") state.pet.showInQuiz = true;
    if (!state.pet.pets || typeof state.pet.pets !== "object") state.pet.pets = {};
    return state.pet;
  }

  function calcPetLevel(xp) {
    let lv = 1;
    let rem = Math.max(0, Number(xp || 0));
    let req = 80;
    while (rem >= req) {
      rem -= req;
      lv++;
      req = 80 + (lv - 1) * 35;
    }
    return { level: lv, current: rem, nextReq: req, pct: Math.min(100, Math.round((rem / req) * 100)) };
  }

  function getPetDisplayMeta(subjKey, petRec) {
    const cat = PET_CATALOG[subjKey];
    if (!cat) return { title: "神祕書靈", stageLabel: "蛋期", stage: 0, emoji: "🥚" };
    const lv = calcPetLevel(petRec?.xp || 0).level;
    const stage = Number(petRec?.stage || 1);
    const job = petRec?.job;
    if (stage >= 3 && job && cat.jobs[job]) {
      return { title: cat.jobs[job].ult, stageLabel: "終極宗師", stage: 3, emoji: cat.emoji, lv };
    }
    if (stage >= 2 && job && cat.jobs[job]) {
      return { title: cat.jobs[job].name, stageLabel: `職業轉職（${cat.jobs[job].tag}）`, stage: 2, emoji: cat.emoji, lv };
    }
    return { title: `${cat.baseName}（${cat.species}）`, stageLabel: `初階書靈（${cat.subject}）`, stage: 1, emoji: cat.emoji, lv };
  }

  function renderPetSvgFallback(subjKey, pose = "idle", stage = 1) {
    const eyes = pose === "happy"
      ? `<path d="M36 47 Q40 42 44 47" fill="none" stroke="#3c2a1e" stroke-width="2.6" stroke-linecap="round"/><path d="M56 47 Q60 42 64 47" fill="none" stroke="#3c2a1e" stroke-width="2.6" stroke-linecap="round"/>`
      : pose === "sleep"
      ? `<path d="M36 48 Q40 51 44 48" fill="none" stroke="#3c2a1e" stroke-width="2.4" stroke-linecap="round"/><path d="M56 48 Q60 51 64 48" fill="none" stroke="#3c2a1e" stroke-width="2.4" stroke-linecap="round"/>`
      : `<circle cx="40" cy="47" r="3.4" fill="#3c2a1e"/><circle cx="60" cy="47" r="3.4" fill="#3c2a1e"/><circle cx="41" cy="45.8" r="1.1" fill="#fff"/><circle cx="61" cy="45.8" r="1.1" fill="#fff"/>`;
    if (subjKey === "egg") {
      const crack = pose === "think" || pose === "happy"
        ? `<path d="M40 42 L47 49 L43 56 L52 61" fill="none" stroke="#d4a038" stroke-width="2.6" stroke-linecap="round"/>`
        : "";
      return `
        <svg class="pet-svg-actor pose-${pose}" viewBox="0 0 100 100" aria-hidden="true">
          <ellipse cx="50" cy="84" rx="26" ry="6" fill="#d9cdb8"/>
          <path d="M26 78 Q36 68 46 78 M54 78 Q64 68 74 78" fill="none" stroke="#4f7c6f" stroke-width="4" stroke-linecap="round"/>
          <path d="M50 16 C34 16 25 42 25 60 C25 76 36 84 50 84 C64 84 75 76 75 60 C75 42 66 16 50 16 Z" fill="#fcf5e3" stroke="#8a6c46" stroke-width="2.5"/>
          <path d="M31 54 Q50 61 69 54" fill="none" stroke="#3c8272" stroke-width="5" stroke-linecap="round"/>
          <circle cx="50" cy="58" r="5" fill="#e6b85c" stroke="#8a6c46" stroke-width="1.5"/>
          ${crack}
        </svg>`;
    }
    const isCat = subjKey === "science";
    const bodyColor = isCat ? "#f3a86b" : "#9c8570";
    const bellyColor = isCat ? "#fff4e6" : "#f2eadb";
    const accessory = isCat
      ? `<rect x="33" y="30" width="14" height="9" rx="4" fill="#d7eef2" stroke="#3c2a1e" stroke-width="2"/><rect x="53" y="30" width="14" height="9" rx="4" fill="#d7eef2" stroke="#3c2a1e" stroke-width="2"/><path d="M72 62 L78 78 L66 78 Z" fill="#9be0c4" stroke="#3c2a1e" stroke-width="1.8"/>`
      : `<circle cx="40" cy="47" r="7.5" fill="none" stroke="#3c2a1e" stroke-width="1.8"/><circle cx="60" cy="47" r="7.5" fill="none" stroke="#3c2a1e" stroke-width="1.8"/><line x1="47.5" y1="47" x2="52.5" y2="47" stroke="#3c2a1e" stroke-width="1.8"/><line x1="74" y1="44" x2="74" y2="78" stroke="#4d3b2c" stroke-width="3.2" stroke-linecap="round"/><circle cx="74" cy="42" r="3" fill="#2c3e50"/>`;
    const aura = stage >= 3 ? `<circle cx="50" cy="50" r="44" fill="none" stroke="#e6b85c" stroke-width="2" stroke-dasharray="5 4"/>` : "";
    return `
      <svg class="pet-svg-actor pose-${pose}" viewBox="0 0 100 100" aria-hidden="true">
        ${aura}
        <ellipse cx="50" cy="86" rx="24" ry="5" fill="#dfd5c3"/>
        <path d="M27 36 L34 20 L44 31 Z" fill="${bodyColor}" stroke="#3c2a1e" stroke-width="2.2"/>
        <path d="M73 36 L66 20 L56 31 Z" fill="${bodyColor}" stroke="#3c2a1e" stroke-width="2.2"/>
        <ellipse cx="50" cy="67" rx="21" ry="18" fill="${bodyColor}" stroke="#3c2a1e" stroke-width="2.2"/>
        <ellipse cx="50" cy="69" rx="13" ry="12" fill="${bellyColor}"/>
        <circle cx="50" cy="46" r="21" fill="${bodyColor}" stroke="#3c2a1e" stroke-width="2.2"/>
        <ellipse cx="50" cy="53" rx="12" ry="8" fill="${bellyColor}"/>
        ${eyes}
        <path d="M47 52 Q50 55 53 52" fill="none" stroke="#3c2a1e" stroke-width="2" stroke-linecap="round"/>
        ${accessory}
      </svg>`;
  }

  function renderPetSpriteHtml(subjKey, pose = "idle", stage = 1, job = null, outfitStage = null) {
    const cat = PET_CATALOG[subjKey];
    const crown = stage >= 3 ? `<span class="pet-evo-crown" title="終極宗師型態">👑</span>` : stage === 2 ? `<span class="pet-evo-crown" title="職業轉職型態">⚔️</span>` : "";
    const zzz = pose === "sleep" && subjKey !== "teacher_tsai" ? `<span class="pet-zzz">Zzz</span>` : "";
    if (cat?.animStages || cat?.animSheet) {
      const dispStage = Math.max(1, Math.min(3, Number(outfitStage || stage || 1)));
      const sheetUrl = cat.animStages?.[dispStage]?.sheet || cat.animSheet;
      return `<div class="pet-anim-viewport pose-${pose}"><img class="pet-anim-strip" src="${sheetUrl}" alt="${esc(cat.baseName)}" draggable="false" /></div>${crown}${zzz}`;
    }
    const suffix = stage >= 3 && job ? `3${job.toLowerCase()}` : stage === 2 && job ? `2${job.toLowerCase()}` : "1";
    const sheetKey = subjKey === "egg" ? "egg" : `${subjKey}_${suffix}`;
    if (PET_SHEET_AVAILABLE.has(sheetKey)) {
      return `<div class="pet-sprite-sheet pose-${pose}" style="background-image:url('assets/pets/pet_${sheetKey}.png');"></div>${crown}${zzz}`;
    }
    return `${renderPetSvgFallback(subjKey, pose, stage)}${crown}${zzz}`;
  }

  const ACTIVE_COMPANION_STORAGE_KEY = "cap_active_companion_v1";

  function getActiveCompanionMeta() {
    const p = ensurePetState();
    const activeId = p.activeId;
    if (!activeId || !PET_CATALOG[activeId]) {
      return {
        id: "egg",
        name: "AI 伴讀",
        emoji: "🥚",
        avatarUrl: "assets/pets/pet_egg.png",
        isAnimSheet: false,
        color: "#3d7a6e",
        stage: 1,
        level: 1,
        affinity: 0,
      };
    }
    const cat = PET_CATALOG[activeId];
    const rec = p.pets[activeId] || { xp: 0, job: null, stage: 1, mood: 85, affinity: 0 };
    const lv = calcPetLevel(rec.xp || 0).level;
    const rawStage = Math.max(1, Math.min(3, Number(rec.stage || 1)));
    const isAnimSheet = Boolean(cat.animStages || cat.animSheet);
    let avatarUrl = "";
    let stage = rawStage;
    if (isAnimSheet) {
      stage = Math.max(1, Math.min(3, Number(rec.outfitStage || rawStage || 1)));
      avatarUrl = cat.animStages?.[stage]?.sheet || cat.animSheet || "";
    } else {
      const jobSuffix = rawStage > 1 ? String(rec.job || "a").toLowerCase() : "";
      const suffix = rawStage >= 3 ? `3${jobSuffix}` : rawStage === 2 ? `2${jobSuffix}` : "1";
      avatarUrl = `assets/pets/pet_${activeId}_${suffix}.png`;
    }
    return {
      id: activeId,
      name: cat.baseName,
      emoji: cat.emoji || "🐾",
      avatarUrl,
      isAnimSheet,
      color: cat.color || "#3d7a6e",
      stage,
      level: lv,
      affinity: Number(rec.affinity || 0),
    };
  }

  function syncCompanionNavBrand(meta) {
    const m = meta || getActiveCompanionMeta();
    const lbl = document.getElementById("navTrainLabel");
    const mLbl = document.getElementById("mNavTrainLabel");
    const rawName = String(m?.name || "").trim();
    const isDefault = !rawName || rawName === "AI 伴讀" || m?.id === "egg";
    if (lbl) lbl.textContent = isDefault ? "伴讀學堂" : `${rawName}學堂`;
    if (mLbl) mLbl.textContent = isDefault ? "學堂" : (rawName.length <= 2 ? `${rawName}學堂` : "學堂");
  }

  function syncActiveCompanionToStorage() {
    const meta = getActiveCompanionMeta();
    syncCompanionNavBrand(meta);
    try {
      localStorage.setItem(ACTIVE_COMPANION_STORAGE_KEY, JSON.stringify(meta));
    } catch {}
    const overlay = document.getElementById("labModalOverlay");
    const frame = document.getElementById("labModalFrame");
    if (overlay && !overlay.classList.contains("hidden") && frame?.contentWindow) {
      try {
        frame.contentWindow.postMessage({ type: "CAP_COMPANION_SYNC", companion: meta }, "*");
      } catch {}
    }
    return meta;
  }

  function renderCompanionAvatarHtml(meta, sizePx = 32) {
    const m = meta || getActiveCompanionMeta();
    const sz = Math.max(20, Math.min(96, Number(sizePx || 32)));
    const borderCol = esc(m.color || "#3d7a6e");
    if (m.isAnimSheet && m.avatarUrl) {
      return `<span class="comp-avatar comp-avatar-anim" data-pet="${esc(m.id || "")}" style="width:${sz}px;height:${sz}px;border-color:${borderCol};"><img class="comp-avatar-sheet12" src="${esc(m.avatarUrl)}" alt="${esc(m.name)}" draggable="false" /></span>`;
    }
    if (m.avatarUrl) {
      return `<span class="comp-avatar comp-avatar-pet" style="width:${sz}px;height:${sz}px;border-color:${borderCol};"><span class="comp-avatar-sheet2" style="background-image:url('${esc(m.avatarUrl)}');" role="img" aria-label="${esc(m.name)}"></span></span>`;
    }
    return `<span class="comp-avatar comp-avatar-emoji" style="width:${sz}px;height:${sz}px;border-color:${borderCol};">${esc(m.emoji || "🐾")}</span>`;
  }

  function companionHeadAvatarHtml(subjKey, sizePx = 22) {
    const cat = PET_CATALOG[subjKey];
    if (!cat?.animSheet) return esc(cat?.emoji || "🐾");
    return `<span class="comp-head-avatar" data-pet="${subjKey}" style="width:${sizePx}px;height:${sizePx}px;border-color:${esc(cat.color || "#3d7a6e")};" title="${esc(cat.baseName)}"><img src="${esc(cat.animSheet)}" alt="${esc(cat.baseName)}" draggable="false" /></span>`;
  }

  function getDailyAskRewardCount() {
    try {
      return parseInt(localStorage.getItem(`cap_ai_ask_reward_${todayStr()}`) || "0", 10) || 0;
    } catch {
      return 0;
    }
  }

  function awardCompanionAskReward(showBubble = true) {
    const p = ensurePetState();
    const key = `cap_ai_ask_reward_${todayStr()}`;
    let count = getDailyAskRewardCount();
    if (count >= 5) {
      return { rewarded: false, count, remaining: 0 };
    }
    count += 1;
    try { localStorage.setItem(key, String(count)); } catch {}

    if (p.activeId) {
      const rec = p.pets[p.activeId] || { xp: 0, job: null, stage: 1, mood: 85, affinity: 0 };
      rec.affinity = (rec.affinity || 0) + 1;
      rec.mood = Math.min(100, (rec.mood || 80) + 3);
      p.pets[p.activeId] = rec;
    }
    grantPetStudyReward({ petXp: 5, reason: "伴讀提問互動" });
    syncHistory();
    petActivePose = "happy";
    renderFloatingPetTrigger();
    triggerFloatingPetMotion("pet-motion-hop");
    if (showBubble) {
      showFloatingPetBubble("好問題！親密度 +1 ♥", 3800);
    }
    clearTimeout(petPoseTimer);
    petPoseTimer = setTimeout(() => { petActivePose = "idle"; renderFloatingPetTrigger(); }, 2400);
    return { rewarded: true, count, remaining: Math.max(0, 5 - count) };
  }

  function renderQuizHintBoxHtml(hintText, compMeta = null) {
    const m = compMeta || getActiveCompanionMeta();
    const label = m.id === "egg" ? "AI 提示：" : `${esc(m.name)}提示：`;
    return `<div class="hint-companion-row">${renderCompanionAvatarHtml(m, 32)}<div class="hint-companion-body"><strong>${label}</strong><div class="hint-companion-content">${formatCompanionChatHtml(hintText)}</div></div></div>`;
  }

  function renderCompanionSpeakerHtml(kind, compMeta = null) {
    const m = compMeta || getActiveCompanionMeta();
    const isEgg = m.id === "egg";
    if (kind === "recommend") {
      return `${renderCompanionAvatarHtml(m, 26)}<span>${isEgg ? "AI 學習歷程診斷" : `${esc(m.name)}的專屬特訓分析`}</span>`;
    }
    if (kind === "study-plan") {
      return `${renderCompanionAvatarHtml(m, 26)}<span>${isEgg ? "AI 伴讀為你排定的複習節奏" : `${esc(m.name)}為你排定的複習節奏`}</span>`;
    }
    if (kind === "portfolio") {
      return `${renderCompanionAvatarHtml(m, 30)}<strong>${isEgg ? "AI 總體學習診斷" : `${esc(m.name)}給你的學習歷程評語`}</strong>`;
    }
    return "";
  }

  function updateAiHintButtonLabel() {
    const btn = document.getElementById("btnAiHint");
    if (!btn || btn.disabled) return;
    const m = getActiveCompanionMeta();
    btn.textContent = m.id === "egg" ? "💬 AI 提示" : `💬 問${m.name}提示`;
  }

  function refreshCompanionBoundUI() {
    const m = getActiveCompanionMeta();
    updateAiHintButtonLabel();
    const askBtn = document.getElementById("floatingPetAskBtn");
    if (askBtn) {
      askBtn.title = m.id === "egg" ? "向 AI 伴讀提問" : `向${m.name}提問`;
    }
    const avEl = document.getElementById("companionChatAvatar");
    const titleEl = document.getElementById("companionChatTitle");
    const metaEl = document.getElementById("companionChatMeta");
    if (avEl) avEl.innerHTML = renderCompanionAvatarHtml(m, 38);
    if (titleEl) titleEl.textContent = `${m.name}・專屬伴讀`;
    if (metaEl) {
      const used = getDailyAskRewardCount();
      const rewardHint = used < 5 ? `今日提問親密獎勵 ${used}/5` : "今日親密獎勵已滿額";
      metaEl.textContent = `♥ ${m.affinity} · ${rewardHint}`;
    }
    document.querySelectorAll("[data-companion-speaker]").forEach(el => {
      const kind = el.getAttribute("data-companion-speaker");
      if (kind) el.innerHTML = renderCompanionSpeakerHtml(kind, m);
    });
  }

  function grantPetStudyReward({ petXp = 0, treats = 0, superTreats = 0, subjectKey = "", reason = "" }) {
    const p = ensurePetState();
    if (!p.activeId) {
      const prevEgg = p.eggXp;
      p.eggXp = Math.min(100, p.eggXp + petXp);
      p.treats += treats;
      p.superTreats += superTreats;
      if (prevEgg < 100 && p.eggXp >= 100) {
        showToast("🥚✨ 你的「神祕書靈蛋」蓄滿能量可以破殼孵化囉！點擊首頁孵化！");
      }
      renderPetNest();
      return;
    }
    const rec = p.pets[p.activeId] || { xp: 0, job: null, stage: 1, mood: 85, affinity: 0 };
    const prevLv = calcPetLevel(rec.xp).level;
    rec.xp = (rec.xp || 0) + petXp;
    rec.mood = Math.min(100, (rec.mood || 80) + 4);
    rec.lastActiveDate = todayStr();
    p.pets[p.activeId] = rec;
    p.treats += treats;
    p.superTreats += superTreats;
    const newLv = calcPetLevel(rec.xp).level;
    if (newLv > prevLv) {
      const meta = getPetDisplayMeta(p.activeId, rec);
      const isLive = isLiveCompanionPet(p.activeId);
      const gateHint = isLive
        ? (newLv === 5 && rec.stage === 1 ? "（已達階段 2 進階門檻！）" : newLv === 12 && rec.stage === 2 ? "（已達階段 3 覺醒門檻！）" : "")
        : (newLv === 8 && rec.stage === 1 ? "（已達一轉門檻！）" : newLv === 18 && rec.stage === 2 ? "（已達終極進化門檻！）" : "");
      showToast(`🐾 ${meta.title} 升至 Lv.${newLv}！${gateHint}`);
    }
    renderPetNest();
  }

  let floatingPetBubbleTimer = null;
  let floatingPetAutoTimer = null;
  let floatingPetLastManualAt = 0;
  let floatingPetDockWired = false;

  function showFloatingPetBubble(message = "", durationMs = 3800) {
    const bubbleEl = document.getElementById("floatingPetBubble");
    const dock = document.getElementById("floatingPetDock");
    if (!bubbleEl) return;
    if (!message || (dock && dock.classList.contains("arc-open"))) {
      bubbleEl.classList.add("hidden");
      return;
    }
    bubbleEl.textContent = formatToastText(message, window.innerWidth <= 640 ? 12 : 15);
    bubbleEl.classList.remove("hidden");
    clearTimeout(floatingPetBubbleTimer);
    floatingPetBubbleTimer = setTimeout(() => {
      bubbleEl.classList.add("hidden");
    }, durationMs);
  }

  function triggerFloatingPetMotion(motionCls = "") {
    const btn = document.getElementById("floatingPetBtn");
    if (!btn) return;
    btn.classList.remove("pet-motion-hop", "pet-motion-wiggle", "pet-motion-peek");
    const motions = ["pet-motion-hop", "pet-motion-wiggle", "pet-motion-peek"];
    const chosen = motionCls || motions[Math.floor(Math.random() * motions.length)];
    void btn.offsetWidth;
    btn.classList.add(chosen);
    setTimeout(() => btn.classList.remove(chosen), 1150);
  }

  function renderFloatingPetTrigger() {
    const dock = document.getElementById("floatingPetDock");
    const spriteEl = document.getElementById("floatingPetSprite");
    const badgeEl = document.getElementById("floatingPetBadge");
    const dotEl = document.getElementById("floatingPetAlertDot");
    if (!dock || !spriteEl) return;

    const gate = document.getElementById("authGate");
    const gateOpen = gate && !gate.classList.contains("hidden");
    if (!currentUser || gateOpen) {
      dock.classList.add("hidden");
      document.getElementById("companionChatDrawer")?.classList.add("hidden");
      document.getElementById("floatingPetAskBtn")?.classList.remove("is-open");
      return;
    }
    dock.classList.remove("hidden");

    const p = ensurePetState();
    if (!p.activeId) {
      const canHatch = p.eggXp >= 100;
      const pct = Math.min(100, Math.round((p.eggXp / 100) * 100));
      const eggPose = canHatch ? "happy" : petActivePose;
      spriteEl.className = "pet-stage pet-stage-float";
      spriteEl.innerHTML = renderPetSpriteHtml("egg", eggPose, 0);
      if (badgeEl) badgeEl.textContent = canHatch ? "✨ 可孵化" : `🥚 ${pct}%`;
      if (dotEl) dotEl.classList.toggle("hidden", !canHatch);
      syncActiveCompanionToStorage();
      refreshCompanionBoundUI();
      return;
    }

    const activeId = p.activeId;
    const rec = p.pets[activeId] || { xp: 0, job: null, stage: 1, mood: 85, affinity: 0 };
    const meta = getPetDisplayMeta(activeId, rec);
    const lvInfo = calcPetLevel(rec.xp || 0);
    const isLivePet = isLiveCompanionPet(activeId);
    const subjSolved = (state.correctIds || []).filter(id => id.startsWith(`${activeId}_`)).length;
    const canJobChange = meta.stage === 1 && (isLivePet ? lvInfo.level >= 5 : (lvInfo.level >= 8 && subjSolved >= 25));
    const canUltimate = meta.stage === 2 && (isLivePet ? lvInfo.level >= 12 : (lvInfo.level >= 18 && (state.bossCleared || 0) >= 5));

    spriteEl.className = `pet-stage pet-stage-float stage-${meta.stage}${isLiveCompanionPet(activeId) ? " is-live-companion" : ""}`;
    spriteEl.innerHTML = renderPetSpriteHtml(activeId, petActivePose, meta.stage, rec.job, rec.outfitStage || meta.stage);
    if (badgeEl) badgeEl.textContent = `Lv.${lvInfo.level}`;
    if (dotEl) dotEl.classList.toggle("hidden", !(canJobChange || canUltimate));
    syncActiveCompanionToStorage();
    refreshCompanionBoundUI();
  }

  function startFloatingPetAutonomy() {
    if (floatingPetAutoTimer) return;
    const scheduleNext = () => {
      const delayMs = 4500 + Math.floor(Math.random() * 4200);
      floatingPetAutoTimer = setTimeout(() => {
        floatingPetAutoTimer = null;
        const dock = document.getElementById("floatingPetDock");
        const arcOpen = dock && dock.classList.contains("arc-open");
        const recentManual = Date.now() - floatingPetLastManualAt < 3500;
        if (currentUser && dock && !dock.classList.contains("hidden") && !arcOpen && !recentManual) {
          const p = ensurePetState();
          const pool = p.activeId
            ? ["idle", "happy", "think", "sleep"]
            : ["idle", "happy", "sleep"];
          const candidates = pool.filter(x => x !== petActivePose);
          petActivePose = candidates[Math.floor(Math.random() * candidates.length)] || "idle";
          renderFloatingPetTrigger();
          if (petActivePose === "happy") {
            triggerFloatingPetMotion("pet-motion-hop");
          } else if (petActivePose === "think") {
            triggerFloatingPetMotion("pet-motion-peek");
          } else if (petActivePose === "idle" && Math.random() < 0.65) {
            triggerFloatingPetMotion("pet-motion-wiggle");
          }
        }
        scheduleNext();
      }, delayMs);
    };
    scheduleNext();
  }

  let floatingPetHoverCloseTimer = null;
  let floatingPetHoverOpenedAt = 0;

  function setFloatingPetArcOpen(open) {
    clearTimeout(floatingPetHoverCloseTimer);
    floatingPetHoverCloseTimer = null;
    const dock = document.getElementById("floatingPetDock");
    const btn = document.getElementById("floatingPetBtn");
    if (!dock || !btn) return;
    dock.classList.toggle("arc-open", open);
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      document.getElementById("floatingPetBubble")?.classList.add("hidden");
      renderPetNest();
    }
  }

  function initFloatingPetDock() {
    if (floatingPetDockWired) return;
    floatingPetDockWired = true;
    const dock = document.getElementById("floatingPetDock");
    const btn = document.getElementById("floatingPetBtn");

    btn?.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "touch") return;
      clearTimeout(floatingPetHoverCloseTimer);
      floatingPetHoverCloseTimer = null;
      if (dock && !dock.classList.contains("arc-open")) {
        floatingPetHoverOpenedAt = Date.now();
        floatingPetLastManualAt = Date.now();
        setFloatingPetArcOpen(true);
        triggerFloatingPetMotion("pet-motion-hop");
      }
    });

    dock?.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "touch") return;
      clearTimeout(floatingPetHoverCloseTimer);
      floatingPetHoverCloseTimer = null;
    });

    dock?.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "touch") return;
      if (!dock.classList.contains("arc-open")) return;
      clearTimeout(floatingPetHoverCloseTimer);
      floatingPetHoverCloseTimer = setTimeout(() => {
        setFloatingPetArcOpen(false);
      }, 260);
    });

    btn?.addEventListener("click", (e) => {
      e.stopPropagation();
      floatingPetLastManualAt = Date.now();
      const isOpen = dock ? dock.classList.contains("arc-open") : false;
      if (isOpen && Date.now() - floatingPetHoverOpenedAt < 450) return;
      const willOpen = !isOpen;
      setFloatingPetArcOpen(willOpen);
      if (willOpen) triggerFloatingPetMotion("pet-motion-hop");
    });

    document.addEventListener("click", (e) => {
      if (!dock || !dock.classList.contains("arc-open")) return;
      if (!dock.contains(e.target)) {
        setFloatingPetArcOpen(false);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (dock && dock.classList.contains("arc-open")) {
          setFloatingPetArcOpen(false);
        }
        const chatDrawer = document.getElementById("companionChatDrawer");
        if (chatDrawer && !chatDrawer.classList.contains("hidden")) {
          setCompanionChatOpen(false);
        }
      }
    });

    initCompanionChatDrawer();
    startFloatingPetAutonomy();
  }

  let companionChatHistory = [];
  let companionChatBusy = false;
  let companionChatWired = false;

  function sanitizeAiSvg(rawSvg) {
    try {
      let src = String(rawSvg || "").trim();
      if (!src) return "";
      src = src.replace(/^```[a-zA-Z0-9_-]*\s*/i, "").replace(/```\s*$/i, "").trim();
      const svgStart = src.search(/<svg\b/i);
      if (svgStart >= 0) {
        src = src.slice(svgStart);
      } else if (/<(?:rect|circle|ellipse|line|polyline|polygon|path|text|g)\b/i.test(src)) {
        src = `<svg viewBox="0 0 320 185" xmlns="http://www.w3.org/2000/svg">${src}</svg>`;
      } else {
        return "";
      }
      if (!/<\/svg\s*>/i.test(src)) {
        src = src.replace(/<[^>]*$/, "");
        src += "</svg>";
      } else {
        src = src.replace(/(<\/svg\s*>)[\s\S]*$/i, "$1");
      }
      src = src.replace(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/g, "&amp;");

      const parser = new DOMParser();
      let root = null;
      const xmlDoc = parser.parseFromString(src, "image/svg+xml");
      if (xmlDoc?.documentElement && xmlDoc.documentElement.nodeName.toLowerCase() === "svg" && !xmlDoc.querySelector("parsererror")) {
        root = xmlDoc.documentElement;
      } else {
        const htmlDoc = parser.parseFromString(`<div>${src}</div>`, "text/html");
        root = htmlDoc.querySelector("svg");
      }
      if (!root) return "";

      const SVG_NS = "http://www.w3.org/2000/svg";
      const ALLOWED_TAGS = {
        svg: "svg", g: "g", path: "path", line: "line", polyline: "polyline", polygon: "polygon",
        rect: "rect", circle: "circle", ellipse: "ellipse", text: "text", tspan: "tspan",
        defs: "defs", marker: "marker", lineargradient: "linearGradient",
        radialgradient: "radialGradient", stop: "stop", title: "title",
      };
      const ALLOWED_ATTRS = {
        viewbox: "viewBox", preserveaspectratio: "preserveAspectRatio",
        x: "x", y: "y", x1: "x1", y1: "y1", x2: "x2", y2: "y2", cx: "cx", cy: "cy",
        r: "r", rx: "rx", ry: "ry", width: "width", height: "height",
        d: "d", points: "points", fill: "fill", stroke: "stroke",
        "stroke-width": "stroke-width", "stroke-dasharray": "stroke-dasharray",
        "stroke-linecap": "stroke-linecap", "stroke-linejoin": "stroke-linejoin",
        opacity: "opacity", "fill-opacity": "fill-opacity", "stroke-opacity": "stroke-opacity",
        "font-size": "font-size", "font-weight": "font-weight", "font-family": "font-family",
        "text-anchor": "text-anchor", "dominant-baseline": "dominant-baseline",
        transform: "transform", id: "id", "marker-end": "marker-end", "marker-start": "marker-start",
        markerwidth: "markerWidth", markerheight: "markerHeight", refx: "refX", refy: "refY",
        orient: "orient", offset: "offset", "stop-color": "stop-color", "stop-opacity": "stop-opacity",
        dx: "dx", dy: "dy",
      };

      const cloneSafe = (srcEl, isRoot = false) => {
        const tagKey = srcEl.nodeName.toLowerCase();
        const canonicalTag = ALLOWED_TAGS[tagKey];
        if (!canonicalTag) return null;
        const out = document.createElementNS(SVG_NS, canonicalTag);
        for (const attr of Array.from(srcEl.attributes || [])) {
          const aKey = attr.name.toLowerCase();
          if (isRoot && (aKey === "width" || aKey === "height")) continue;
          const canonicalAttr = ALLOWED_ATTRS[aKey];
          if (!canonicalAttr) continue;
          const val = String(attr.value || "");
          if (/javascript:|data:|expression\(|url\(\s*['"]?https?:/i.test(val)) continue;
          out.setAttribute(canonicalAttr, val);
        }
        if (isRoot) {
          out.setAttribute("xmlns", SVG_NS);
          if (!out.getAttribute("viewBox")) out.setAttribute("viewBox", "0 0 320 185");
        }
        for (const ch of Array.from(srcEl.childNodes || [])) {
          if (ch.nodeType === 1) {
            const safeCh = cloneSafe(ch, false);
            if (safeCh) out.appendChild(safeCh);
          } else if (ch.nodeType === 3) {
            out.appendChild(document.createTextNode(ch.nodeValue || ""));
          }
        }
        return out;
      };

      const cleanRoot = cloneSafe(root, true);
      if (!cleanRoot || cleanRoot.children.length === 0) return "";
      const ser = new XMLSerializer().serializeToString(cleanRoot);
      return `<div class="ai-svg-diagram-box">${ser}</div>`;
    } catch {
      return "";
    }
  }

  let aiVizSeq = 0;
  function ensureAiVizResizeListener() {
    if (window._capAiVizResizeBound) return;
    window._capAiVizResizeBound = true;
    window.addEventListener("message", (ev) => {
      const d = ev?.data;
      if (!d || d.type !== "cap-ai-viz-height" || !d.frameId) return;
      const h = Number(d.height);
      if (!Number.isFinite(h) || h < 40) return;
      const frame = document.querySelector(`iframe.ai-html-viz-frame[data-viz-id="${CSS.escape(String(d.frameId))}"]`);
      if (frame) {
        frame.style.height = `${Math.max(90, Math.min(540, Math.ceil(h)))}px`;
      }
    });
  }

  function renderAiKatex(el) {
    if (!el || typeof window.renderMathInElement !== "function") return;
    try {
      window.renderMathInElement(el, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "\\[", right: "\\]", display: true },
          { left: "$", right: "$", display: false },
          { left: "\\(", right: "\\)", display: false },
        ],
        ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code", "iframe"],
        throwOnError: false,
      });
    } catch {}
  }

  function renderLatexInsideHtmlSnippet(html) {
    const renderExpr = (expr, displayMode) => {
      const cleaned = String(expr || "").trim();
      if (!cleaned) return "";
      if (window.katex && typeof window.katex.renderToString === "function") {
        try {
          return window.katex.renderToString(cleaned, { displayMode, throwOnError: false });
        } catch {}
      }
      return cleaned
        .replace(/\\text\{([^{}]+)\}/g, "$1")
        .replace(/\^\{([^{}]+)\}/g, "<sup>$1</sup>")
        .replace(/_\{([^{}]+)\}/g, "<sub>$1</sub>")
        .replace(/\^([0-9a-zA-Z+-])/g, "<sup>$1</sup>")
        .replace(/_([0-9a-zA-Z+-])/g, "<sub>$1</sub>")
        .replace(/\\le\b/g, "≤").replace(/\\ge\b/g, "≥").replace(/\\times\b/g, "×")
        .replace(/\\div\b/g, "÷").replace(/\\neq\b/g, "≠").replace(/\\approx\b/g, "≈")
        .replace(/\\pm\b/g, "±").replace(/\\rightarrow\b|\\to\b/g, "→");
    };
    // Protect <script>...</script> and <style>...</style> blocks; compile LaTeX only in HTML markup
    const parts = String(html || "").split(/(<script\b[\s\S]*?<\/script\s*>|<style\b[\s\S]*?<\/style\s*>)/gi);
    let usedKatex = false;
    const processed = parts.map((part, idx) => {
      if (idx % 2 === 1) return part;
      // Only transform text nodes outside actual HTML tags (preserving math '<' like $1 \le a < 10$)
      return part.replace(/(<\/?[a-zA-Z][a-zA-Z0-9-]*(?:\s+[^<>]*)?\/?>)|((?:[^<]|<(?!\/?[a-zA-Z]))+)/g, (m, tag, text) => {
        if (tag) return tag;
        if (!/[\$\\]/.test(text)) return text;
        return text
          .replace(/\$\$([\s\S]+?)\$\$/g, (_, e) => { usedKatex = true; return renderExpr(e, true); })
          .replace(/\\\[([\s\S]+?)\\\]/g, (_, e) => { usedKatex = true; return renderExpr(e, true); })
          .replace(/\\\(([\s\S]+?)\\\)/g, (_, e) => { usedKatex = true; return renderExpr(e, false); })
          .replace(/\$([^$\n]+?)\$/g, (_, e) => { usedKatex = true; return renderExpr(e, false); });
      });
    }).join("");
    return { html: processed, usedKatex };
  }

  function buildAiHtmlCanvasBox(rawHtml) {
    try {
      let bodyHtml = String(rawHtml || "").trim();
      if (!bodyHtml) return "";
      bodyHtml = bodyHtml.replace(/^```[a-zA-Z0-9_-]*\s*/i, "").replace(/```\s*$/i, "").trim();
      // If LLM wrapped a full HTML document, extract its style + body cleanly
      if (/<body\b/i.test(bodyHtml)) {
        const styles = (bodyHtml.match(/<style\b[\s\S]*?<\/style>/gi) || []).join("\n");
        const bodyMatch = bodyHtml.match(/<body\b[^>]*>([\s\S]*?)(?:<\/body>|$)/i);
        if (bodyMatch) bodyHtml = `${styles}\n${bodyMatch[1]}`;
      }
      // Auto-heal truncated trailing tags/scripts if LLM output was cut off mid-tag
      const openScripts = (bodyHtml.match(/<script\b/gi) || []).length;
      const closeScripts = (bodyHtml.match(/<\/script\s*>/gi) || []).length;
      if (openScripts > closeScripts) {
        bodyHtml = bodyHtml.replace(/<script\b(?![\s\S]*<\/script\s*>)[\s\S]*$/i, "");
      }
      bodyHtml = bodyHtml.replace(/<[^>]*$/, "").trim();
      if (!/<(?:canvas|div|table|section|article|ul|ol|p|span|h[1-6]|figure|header|main)\b/i.test(bodyHtml)) {
        return "";
      }
      const usesThree = /\bTHREE\b|three(?:\.min|\.module)?\.js/i.test(bodyHtml);
      if (usesThree) {
        // Strip any external three.js script tags so we inject our single trusted cached CDN version
        bodyHtml = bodyHtml.replace(/<script\b[^>]*\bsrc\s*=\s*["'][^"']*three[^"']*["'][^>]*>\s*<\/script>/gi, "");
      }
      const rendered = renderLatexInsideHtmlSnippet(bodyHtml);
      bodyHtml = rendered.html;
      ensureAiVizResizeListener();
      const frameId = `aiviz_${Date.now().toString(36)}_${++aiVizSeq}`;
      const katexLink = rendered.usedKatex
        ? `<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css">`
        : "";
      const threeHead = usesThree
        ? `<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js"}}</scr` +
          `ipt><script src="https://cdn.jsdelivr.net/npm/three@0.145.0/build/three.min.js"></scr` +
          `ipt>`
        : "";
      const scriptSrc = usesThree ? "'unsafe-inline' https://cdn.jsdelivr.net" : "'unsafe-inline'";
      const styleSrc = rendered.usedKatex ? "'unsafe-inline' https://cdn.jsdelivr.net" : "'unsafe-inline'";
      const fontSrc = rendered.usedKatex ? " font-src https://cdn.jsdelivr.net;" : "";
      const csp = `default-src 'none'; script-src ${scriptSrc}; style-src ${styleSrc};${fontSrc} img-src data: blob:;`;
      // Place resize reporter in <head> BEFORE bodyHtml so malformed/truncated LLM markup can never swallow or leak it
      const resizeHeadScript = `<script>(function(){var id=${JSON.stringify(frameId)};function report(){try{var root=document.getElementById('vizRoot');var h=Math.max(root?Math.ceil(root.getBoundingClientRect().height):0,document.body?document.body.scrollHeight:0);if(h>30)parent.postMessage({type:'cap-ai-viz-height',frameId:id,height:h+4},'*');}catch(e){}}function bind(){report();setTimeout(report,150);setTimeout(report,550);if(typeof ResizeObserver==='function'){try{new ResizeObserver(report).observe(document.getElementById('vizRoot')||document.body);}catch(e){}}}if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',bind);}else{bind();}window.addEventListener('load',function(){report();setTimeout(report,180);});})();</scr` + `ipt>`;
      const doc = `<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}">${katexLink}${threeHead}<style>*{box-sizing:border-box}html,body{margin:0;padding:0;background:#fffdf8;color:#243430;font-family:'Noto Sans TC',system-ui,-apple-system,sans-serif;font-size:13.5px;line-height:1.55;overflow:hidden}#vizRoot{padding:10px 12px}canvas{display:block;max-width:100%;height:auto;margin:0 auto;border-radius:8px}table{width:100%;border-collapse:collapse;font-size:13px;margin:4px 0}th,td{border:1px solid rgba(61,122,110,0.24);padding:6px 8px;text-align:left}th{background:#eaf5f0;color:#1f483f;font-weight:700}.katex{font-size:1.04em}</style>${resizeHeadScript}</head><body><div id="vizRoot">${bodyHtml}</div></body></html>`;
      const escAttr = doc.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      return `<div class="ai-html-viz-box"><iframe class="ai-html-viz-frame" data-viz-id="${frameId}" sandbox="allow-scripts" scrolling="no" title="AI 數理圖解" srcdoc="${escAttr}"></iframe></div>`;
    } catch {
      return "";
    }
  }

  /* 內部課程 ID（如 chi_couplet_etiquette）不得外露給學生：
     AI 回覆若引用 ID，中央換成中文課名；找不到對應課名則移除該 token。 */
  function replaceInternalIdsWithTitles(text) {
    let out = String(text || "");
    const items = [...(window.CAP_LAB_CATALOG || []), ...(window.CAP_CONCEPT_SHEETS || [])];
    for (const it of items) {
      if (it?.id && out.includes(it.id)) out = out.split(it.id).join(`《${it.title}》`);
    }
    return out.replace(/\b(?:chi|eng|math|sci|soc|cross)_[a-z0-9]+(?:_[a-z0-9]+)+\b/g, "該課程");
  }
  function stripMarkdownText(text) {
    return String(text || "")
      .replace(/\*\*([\s\S]+?)\*\*/g, "$1")
      .replace(/__([\s\S]+?)__/g, "$1")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/^#{1,6}\s+/gm, "")
      .replace(/\*\*/g, "");
  }

  function formatCompanionChatHtml(text) {
    const raw = String(text || "").replace(/\r\n?/g, "\n");
    const vizBlocks = [];
    const pushBlock = (htmlStr) => {
      if (!htmlStr) return "";
      const idx = vizBlocks.push(htmlStr) - 1;
      return `\n@@VIZ_BLOCK_${idx}@@\n`;
    };
    let withTokens = raw
      // 1) Primary: Fenced ```html / ```canvas visual blocks (even if unclosed at EOF)
      .replace(/```(?:html|canvas|htm)\s*([\s\S]*?)(?:```|$)/gi, (full, inner) => {
        if (/<svg\b/i.test(inner) && !/<canvas\b/i.test(inner)) {
          return pushBlock(sanitizeAiSvg(inner));
        }
        const box = buildAiHtmlCanvasBox(inner);
        return box ? pushBlock(box) : full;
      })
      // 2) Un-fenced <canvas>...</script> diagram block
      .replace(/<canvas\b[\s\S]*?<\/script\s*>/gi, (match) => {
        const box = buildAiHtmlCanvasBox(match);
        return box ? pushBlock(box) : match;
      })
      // 3) Legacy fallback: ```svg / inline <svg> if ever encountered
      .replace(/```(?:svg|xml)\s*([\s\S]*?)(?:```|$)/gi, (full, inner) => {
        if (!/<(?:svg|rect|circle|ellipse|line|polyline|polygon|path|text|g)\b/i.test(inner)) return full;
        return pushBlock(sanitizeAiSvg(inner));
      })
      .replace(/<svg\b[\s\S]*?(?:<\/svg\s*>|$)/gi, (match) => pushBlock(sanitizeAiSvg(match)));

    // Keep display LaTeX ($$...$$ and \[...\]) on single text nodes so <br> never splits equations
    withTokens = withTokens
      .replace(/\$\$([\s\S]*?)\$\$/g, (_, m) => `$$${m.replace(/\n+/g, " ").trim()}$$`)
      .replace(/\\\[([\s\S]*?)\\\]/g, (_, m) => `\\[${m.replace(/\n+/g, " ").trim()}\\]`);

    let html = esc(replaceInternalIdsWithTitles(withTokens))
      .replace(/^#{1,6}\s+(.+)$/gm, "<strong>$1</strong>")
      .replace(/\*\*([\s\S]+?)\*\*/g, "<strong>$1</strong>")
      .replace(/__([\s\S]+?)__/g, "<strong>$1</strong>")
      .replace(/`([^`\n]+)`/g, "<code>$1</code>")
      .replace(/^\s*[-•]\s+/gm, "• ")
      .replace(/\*\*/g, "")
      .replace(/\n{3,}/g, "\n\n")
      .replace(/\n/g, "<br>");
    vizBlocks.forEach((blkHtml, i) => {
      html = html.replace(new RegExp(`(?:<br>)*@@VIZ_BLOCK_${i}@@(?:<br>)*`, "g"), () => blkHtml);
    });
    return html;
  }

  function buildCompanionPageContext() {
    const compLbl = document.getElementById("navTrainLabel")?.textContent || "伴讀學堂";
    const tabLabels = {
      "tab-quests": "今日書桌",
      "tab-practice": `${compLbl}（智慧刷題）`,
      "tab-mistakes": "錯題複習",
      "tab-ai-profile": "診斷計畫（AI 行事曆）",
      "tab-ai-diagnosis": "診斷計畫（AI 學習診斷）",
      "tab-insights-weakness": "診斷計畫（弱點雷達）",
      "tab-diagnosis": "診斷計畫（模考落點）",
      "tab-insights-export": "診斷計畫（紀錄與匯出）",
      "tab-labs": "概念工坊",
      "tab-boss": "魔王討伐戰",
      "tab-pk": "好友／家長 PK",
      "tab-leaderboard": "榮譽榜",
      "tab-mentor": "老師／家長督導",
    };
    const activePanel = document.querySelector(".tab-panel.active");
    const tabName = tabLabels[activePanel?.id] || "今日書桌";
    const lines = [`目前所在頁面：${tabName}`];

    // If a 3-minute Concept Sheet modal is currently open, inject its full content for grounded AI tutoring!
    const csModal = document.getElementById("conceptSheetModal");
    if (activeConceptSheetId && csModal && !csModal.classList.contains("hidden")) {
      const activeSheet = (window.CAP_CONCEPT_SHEETS || []).find(s => s.id === activeConceptSheetId);
      if (activeSheet) {
        const focus = typeof getEffectiveCompanionFocus === "function" ? getEffectiveCompanionFocus() : null;
        lines.push(
          `目前正在閱讀「核心觀念重點整理」：${activeSheet.subjectName}（${activeSheet.semesterLabel || ""}）《${activeSheet.title}》`,
          focus
            ? `【⭐ 學生目前正在閱讀／剛暫停的鎖定段落（請優先直接針對這段解答）】\n段落名稱：${focus.label}\n段落原文：${focus.text}${focus.pausedChunk ? `\n（語音剛暫停在這一句：${focus.pausedChunk}）` : ""}`
            : "",
          `核心重點：\n${(activeSheet.corePoints || []).join("\n")}`,
          activeSheet.formulaBox ? `必背公式／口訣：${activeSheet.formulaBox}` : "",
          (activeSheet.traps && activeSheet.traps.length) ? `常見易錯陷阱：\n${activeSheet.traps.join("\n")}` : ""
        );
      }
    }

    const quizArea = document.getElementById("quizArea");
    const q = quizArea && !quizArea.classList.contains("hidden") ? currentQuiz[currentIndex] : null;
    if (q) {
      const sess = q._session || {};
      const locked = Boolean(sess.answered || sess.revealed);
      const cleanStem = String(q.question || "").replace(/\s+/g, " ").trim().slice(0, 220);
      lines.push(
        `正在看第 ${currentIndex + 1} 題：科目「${q.subject || ""}」・單元「${q.unit || ""}」${q.concept ? `・概念「${q.concept}」` : ""}`,
        `作答狀態：${locked ? "已完成作答／已看解析" : "尚未交卷（請用引導方式解惑，絕不可直接說出正確選項字母或答案）"}`,
        `題幹節錄：${cleanStem}`
      );
    }

    const weakUnits = Object.entries(state.unitStats || {})
      .filter(([, u]) => (u?.attempts || 0) > 0)
      .map(([unit, u]) => ({
        unit,
        acc: Math.round(((u.correct || 0) / u.attempts) * 100),
        att: u.attempts,
      }))
      .sort((a, b) => a.acc - b.acc || b.att - a.att)
      .slice(0, 2);
    if (weakUnits.length) {
      lines.push(`目前前 2 大弱點單元：${weakUnits.map(w => `${w.unit}（正確率 ${w.acc}%）`).join("、")}`);
    } else if ((state.mistakes || []).length > 0) {
      lines.push(`目前錯題本待複習題數：${state.mistakes.length} 題`);
    }

    const sp = state.studyProfile || {};
    const gradeTxt = sp.gradeLevel === "7" ? "國七" : sp.gradeLevel === "8" ? "國八" : "國九";
    lines.push(`學生年級：${gradeTxt}・累計已練習 ${state.solvedIds?.length || 0} 題`);
    return lines.join("\n");
  }

  function appendCompanionChatBubble(role, contentHtml, opts = {}) {
    const box = document.getElementById("companionChatMessages");
    if (!box) return null;
    const row = document.createElement("div");
    row.className = `comp-msg-row ${role === "user" ? "is-user" : "is-assistant"}`;
    if (role === "assistant") {
      const m = opts.companion || getActiveCompanionMeta();
      row.innerHTML = `${renderCompanionAvatarHtml(m, 26)}<div class="comp-msg-bubble">${contentHtml}</div>`;
    } else {
      row.innerHTML = `<div class="comp-msg-bubble">${contentHtml}</div>`;
    }
    box.appendChild(row);
    renderAiKatex(row);
    box.scrollTop = box.scrollHeight;
    return row;
  }

  function ensureCompanionWelcomeMessage() {
    const box = document.getElementById("companionChatMessages");
    if (!box) return;
    const focus = typeof getEffectiveCompanionFocus === "function" ? getEffectiveCompanionFocus() : null;
    const canReplaceWelcome = box.children.length === 0
      || (companionChatHistory.length === 0 && box.children.length === 1 && box.firstElementChild?.dataset?.welcome === "1");
    if (!canReplaceWelcome) return;
    if (box.children.length > 0) box.innerHTML = "";
    const m = getActiveCompanionMeta();
    let intro = "";
    if (focus) {
      intro = m.id === "egg"
        ? `我已自動幫你抓下「**${focus.label}**」這段重點囉！直接點上方按鈕就能開問，或直接打字問哪裡不懂！`
        : `我（**${m.name}**）已自動幫你抓下「**${focus.label}**」這段重點囉！點上方按鈕就能直接針對這段發問！`;
    } else {
      intro = m.id === "egg"
        ? "嗨！我是你的**會考專屬 AI 伴讀**，卡關的觀念、弱點單元或讀書節奏都可以直接問我喔！"
        : `嗨！我是你的專屬伴讀夥伴 **${m.name}**！點上方快速提問，或直接告訴我你現在哪個觀念卡住了吧！`;
    }
    const row = appendCompanionChatBubble("assistant", formatCompanionChatHtml(intro), { companion: m });
    if (row) row.dataset.welcome = "1";
  }

  function renderCompanionFocusBar() {
    const bar = document.getElementById("companionFocusBar");
    const inputEl = document.getElementById("companionChatInput");
    const focus = typeof getEffectiveCompanionFocus === "function" ? getEffectiveCompanionFocus() : null;
    if (!bar) return focus;
    if (!focus) {
      bar.classList.add("hidden");
      bar.innerHTML = "";
      if (inputEl) inputEl.placeholder = "輸入你想問的觀念、題目或讀書問題…";
      return null;
    }
    bar.classList.remove("hidden");
    const badgeText = focus.isPaused ? "⏸ 暫停中" : (focus.isSpeaking ? "🔊 朗讀中" : "📖 閱讀中");
    const rawSnippet = String(focus.pausedChunk || focus.text || "")
      .replace(/\*\*([^*\n]+)\*\*/g, "$1")
      .replace(/\s+/g, " ")
      .trim();
    const snippet = rawSnippet.length > 90 ? `${rawSnippet.slice(0, 89)}…` : rawSnippet;
    bar.innerHTML = `
      <div class="companion-focus-main">
        <div class="companion-focus-head">
          <span>📍 已抓取段落：${esc(focus.label)}</span>
          <span class="companion-focus-badge">${badgeText}</span>
        </div>
        ${snippet ? `<div class="companion-focus-snippet">「${esc(snippet)}」</div>` : ""}
      </div>
      <button type="button" class="companion-focus-clear" id="btnDismissCompanionFocus" title="取消鎖定此段落" aria-label="取消鎖定此段落">✕</button>
    `;
    bar.querySelector("#btnDismissCompanionFocus")?.addEventListener("click", (e) => {
      e.stopPropagation();
      companionFocusDismissedKey = `${focus.sheetId}:${focus.key}`;
      renderCompanionFocusBar();
      refreshCompanionQuickPrompts();
      ensureCompanionWelcomeMessage();
    });
    if (inputEl) {
      inputEl.placeholder = `針對「${focus.label}」發問，或直接點上方按鈕…`;
    }
    return focus;
  }

  function refreshCompanionQuickPrompts() {
    const promptsWrap = document.getElementById("companionChatQuickPrompts");
    if (!promptsWrap) return;
    const csModal = document.getElementById("conceptSheetModal");
    const sheet = (csModal && !csModal.classList.contains("hidden") && activeConceptSheetId)
      ? (window.CAP_CONCEPT_SHEETS || []).find((s) => s.id === activeConceptSheetId)
      : null;
    const focus = typeof getEffectiveCompanionFocus === "function" ? getEffectiveCompanionFocus() : null;
    if (focus) {
      const isMathSci = focus.subjectKey === "math" || focus.subjectKey === "science" || focus.subjectKey === "cross";
      const quickQs = isMathSci
        ? [
            { label: "🎨 用圖解講懂這段", prompt: `請針對我目前鎖定的「${focus.label}」這段內容，用簡單清楚的圖解與白話講解給我聽！` },
            { label: "🤔 為什麼會這樣？", prompt: `我看到「${focus.label}」這段有點卡住，請拆解背後的原理或步驟讓我秒懂！` },
            { label: "📝 用這段出 1 題測我", prompt: `請只針對「${focus.label}」這一段，出 1 題段考常考變形題測驗我（先不要公布答案）！` },
          ]
        : [
            { label: "💡 白話舉例講懂這段", prompt: `請針對我目前鎖定的「${focus.label}」這段內容，用生活例子白話講給我聽！` },
            { label: "🤔 拆解這段必考重點", prompt: `我看到「${focus.label}」這段有點卡住，請幫我抓出最關鍵的判斷法與容易搞混的地方！` },
            { label: "📝 用這段出 1 題測我", prompt: `請只針對「${focus.label}」這一段，出 1 題段考選擇題測驗我（先不要公布答案）！` },
          ];
      promptsWrap.innerHTML = quickQs
        .map((q) => `<button type="button" class="companion-quick-chip" data-comp-prompt="${esc(q.prompt)}">${esc(q.label)}</button>`)
        .join("");
      return;
    }
    if (sheet) {
      const isMathSci = sheet.subjectKey === "math" || sheet.subjectKey === "science" || sheet.subjectKey === "cross";
      const quickQs = isMathSci
        ? [
            { label: "🎨 用圖解講懂這篇重點", prompt: `請針對這篇「${sheet.title}」重點整理，用簡單清楚的圖解搭配公式白話講給我聽！` },
            { label: "📝 出 1 題段考變形題測我", prompt: `請依這篇「${sheet.title}」重點整理出 1 題段考常考變形題讓我作答（先不要公布答案）。` },
            { label: "⚠️ 舉例說明易錯陷阱", prompt: `請舉一個具體數字或情境例子，解釋「${sheet.title}」裡最常考錯的陷阱！` },
          ]
        : [
            { label: "💡 用生活例子講懂重點", prompt: `請用生活例子白話講解這篇「${sheet.title}」重點整理的核心觀念！` },
            { label: "📝 出 1 題段考變形題測我", prompt: `請依這篇「${sheet.title}」重點整理出 1 題段考選擇題測驗我（先不要公布答案）。` },
            { label: "⚠️ 舉例說明易錯陷阱", prompt: `請舉一個具體例子，說明「${sheet.title}」最容易搞混的考點陷阱！` },
          ];
      promptsWrap.innerHTML = quickQs
        .map((q) => `<button type="button" class="companion-quick-chip" data-comp-prompt="${esc(q.prompt)}">${esc(q.label)}</button>`)
        .join("");
      return;
    }
    const defaultQs = [
      { label: "💡 解釋我現在卡關的觀念", prompt: "請幫我白話解釋我現在卡關的觀念，並提醒會考最容易錯的陷阱！" },
      { label: "🎯 給我一題弱點暖身快問", prompt: "請根據我目前的弱點單元，給我一題簡短的暖身快問（先不要公佈答案，讓我思考一下）！" },
      { label: "📋 幫我規劃今天要先念哪科", prompt: "請根據我目前的弱點與學習狀態，幫我規劃今天最有效率要先念哪一科、怎麼開始？" },
    ];
    promptsWrap.innerHTML = defaultQs
      .map((q) => `<button type="button" class="companion-quick-chip" data-comp-prompt="${esc(q.prompt)}">${esc(q.label)}</button>`)
      .join("");
  }

  function setCompanionChatOpen(open) {
    const drawer = document.getElementById("companionChatDrawer");
    const askBtn = document.getElementById("floatingPetAskBtn");
    if (!drawer) return;
    drawer.classList.toggle("hidden", !open);
    if (askBtn) {
      askBtn.classList.toggle("is-open", open);
      askBtn.setAttribute("aria-expanded", open ? "true" : "false");
    }
    if (open) {
      if (csSpeechState.speaking && !csSpeechState.paused) {
        pauseConceptSheetSpeech("⏸ 已為你暫停導讀\n問完伴讀後可按「▶ 繼續朗讀」");
      }
      setFloatingPetArcOpen(false);
      document.getElementById("floatingPetBubble")?.classList.add("hidden");
      refreshCompanionBoundUI();
      renderCompanionFocusBar();
      refreshCompanionQuickPrompts();
      ensureCompanionWelcomeMessage();
      if (window.innerWidth > 760) {
        setTimeout(() => document.getElementById("companionChatInput")?.focus(), 60);
      }
    }
  }

  async function sendCompanionChatMessage(rawText) {
    const text = String(rawText || "").trim();
    if (!text || companionChatBusy) return;
    const input = document.getElementById("companionChatInput");
    const sendBtn = document.getElementById("companionChatSendBtn");
    const box = document.getElementById("companionChatMessages");
    const compMeta = getActiveCompanionMeta();

    companionChatBusy = true;
    if (input) input.value = "";
    if (sendBtn) {
      sendBtn.disabled = true;
      sendBtn.textContent = "思考中…";
    }

    const focus = typeof getEffectiveCompanionFocus === "function" ? getEffectiveCompanionFocus() : null;
    appendCompanionChatBubble("user", focus ? `<div class="comp-msg-focus-tag">📍 ${esc(focus.label)}</div><div>${esc(text)}</div>` : esc(text));
    const thinkingRow = appendCompanionChatBubble("assistant", `<span class="muted">正在思考最清楚的講解方式…</span>`, { companion: compMeta });

    try {
      const resp = await fetch("/api/ai/hint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "companion_chat",
          userQuestion: text,
          pageContext: buildCompanionPageContext(),
          history: companionChatHistory.slice(-6),
          companion: compMeta,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (thinkingRow) thinkingRow.remove();

      if (!resp.ok) {
        if (data.code === "CUSTOM_API_KEY_REQUIRED") {
          const msgRow = appendCompanionChatBubble(
            "assistant",
            `${formatCompanionChatHtml(data.error || "目前需要設定你的專屬 AI 金鑰，才能開始伴讀對話喔！")}<button type="button" class="btn btn-primary btn-sm comp-msg-key-cta">🔑 前往設定 AI 金鑰</button>`,
            { companion: compMeta }
          );
          msgRow?.querySelector(".comp-msg-key-cta")?.addEventListener("click", () => {
            const modal = document.getElementById("accountModal");
            if (modal) {
              modal.classList.remove("hidden");
              document.querySelector('[data-acct-tab="ai"]')?.click();
            }
          });
          return;
        }
        appendCompanionChatBubble("assistant", esc(data.error || "伴讀夥伴暫時忙線，請稍後再問一次！"), { companion: compMeta });
        return;
      }

      const reply = String(data.reply || "").trim() || "我剛才分心了一下，請再問我一次喔！";
      companionChatHistory.push({ role: "user", content: text });
      companionChatHistory.push({ role: "assistant", content: reply });
      if (companionChatHistory.length > 12) companionChatHistory = companionChatHistory.slice(-12);

      appendCompanionChatBubble("assistant", formatCompanionChatHtml(reply), { companion: compMeta });

      const rewardRes = awardCompanionAskReward(false);
      if (rewardRes.rewarded && box) {
        const pill = document.createElement("div");
        pill.className = "comp-msg-reward";
        pill.textContent = `✨ 好問題！親密度 +1 ♥（+5 XP・今日 ${rewardRes.count}/5）`;
        box.appendChild(pill);
        box.scrollTop = box.scrollHeight;
      }
      refreshCompanionBoundUI();
    } catch (err) {
      if (thinkingRow) thinkingRow.remove();
      appendCompanionChatBubble("assistant", esc(`連線異常：${err.message || "請稍後再試"}`), { companion: compMeta });
    } finally {
      companionChatBusy = false;
      if (sendBtn) {
        sendBtn.disabled = false;
        sendBtn.textContent = "送出";
      }
    }
  }

  function initCompanionChatDrawer() {
    if (companionChatWired) return;
    companionChatWired = true;

    const askBtn = document.getElementById("floatingPetAskBtn");
    const closeBtn = document.getElementById("btnCloseCompanionChat");
    const clearBtn = document.getElementById("btnClearCompanionChat");
    const form = document.getElementById("companionChatForm");
    const input = document.getElementById("companionChatInput");
    const promptsWrap = document.getElementById("companionChatQuickPrompts");

    askBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      const drawer = document.getElementById("companionChatDrawer");
      const isOpen = drawer ? !drawer.classList.contains("hidden") : false;
      setCompanionChatOpen(!isOpen);
    });

    closeBtn?.addEventListener("click", () => setCompanionChatOpen(false));

    clearBtn?.addEventListener("click", () => {
      companionChatHistory = [];
      const box = document.getElementById("companionChatMessages");
      if (box) box.innerHTML = "";
      ensureCompanionWelcomeMessage();
    });

    form?.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!input) return;
      sendCompanionChatMessage(input.value);
    });

    promptsWrap?.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-comp-prompt]");
      if (!chip) return;
      sendCompanionChatMessage(chip.getAttribute("data-comp-prompt") || chip.textContent);
    });
  }

  function updateQuizPetCompanion(pose = "idle", message = "") {
    initFloatingPetDock();
    const p = ensurePetState();
    petActivePose = pose || "idle";
    floatingPetLastManualAt = Date.now();
    renderFloatingPetTrigger();
    if (pose === "happy") triggerFloatingPetMotion("pet-motion-hop");
    else if (pose === "think") triggerFloatingPetMotion("pet-motion-peek");
    if (!p.activeId) {
      const msg = p.eggXp >= 100
        ? "🥚 書靈蛋蓄滿能量啦！點我展開弧形選單孵化！"
        : (message || `🥚 暖蛋中（${p.eggXp} / 100 XP），答對題目加速孵化！`);
      showFloatingPetBubble(msg, 3600);
      return;
    }
    if (message) {
      showFloatingPetBubble(message, 3600);
    }
  }

  function renderPetNest() {
    initFloatingPetDock();
    renderFloatingPetTrigger();
    const popEl = document.getElementById("floatingPetArc");
    const hudPill = document.getElementById("floatingPetHudPill");
    if (hudPill) hudPill.classList.add("hidden");
    if (!popEl) return;
    const p = ensurePetState();

    const closeHatchBtn = document.getElementById("btnCloseHatchModal");
    if (closeHatchBtn) closeHatchBtn.onclick = () => document.getElementById("petHatchModal")?.classList.add("hidden");
    const closeEvoBtn = document.getElementById("btnCloseEvoModal");
    if (closeEvoBtn) closeEvoBtn.onclick = () => document.getElementById("petEvoModal")?.classList.add("hidden");

    const buildPopoverCard = ({ headerHtml, primaryBtn, careBtns, footBtns }) => {
      popEl.innerHTML = "";

      const head = document.createElement("div");
      head.className = "pet-pop-head";
      head.innerHTML = headerHtml;
      popEl.appendChild(head);

      if (primaryBtn) {
        const pb = document.createElement("button");
        pb.type = "button";
        pb.className = "pet-pop-primary";
        pb.title = primaryBtn.title || primaryBtn.label;
        pb.innerHTML = `<span class="pet-pop-ico">${primaryBtn.icon}</span><span>${esc(primaryBtn.label)}</span>`;
        pb.addEventListener("click", (e) => {
          e.stopPropagation();
          floatingPetLastManualAt = Date.now();
          primaryBtn.onClick();
        });
        popEl.appendChild(pb);
      }

      if (careBtns && careBtns.length) {
        const grid = document.createElement("div");
        grid.className = "pet-pop-grid-3";
        careBtns.forEach((item) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = `pet-pop-tile${item.highlight ? " is-highlight" : ""}${item.active ? " is-active" : ""}`;
          b.title = item.title || item.label;
          if (item.disabled) b.disabled = true;
          b.innerHTML = `
            <span class="pet-pop-tile-ico">${item.icon}${item.badge ? `<em class="pet-pop-tile-badge">${esc(String(item.badge))}</em>` : ""}</span>
            <span class="pet-pop-tile-lbl">${esc(item.label)}</span>
          `;
          b.addEventListener("click", (e) => {
            e.stopPropagation();
            if (item.disabled) return;
            floatingPetLastManualAt = Date.now();
            item.onClick();
          });
          grid.appendChild(b);
        });
        popEl.appendChild(grid);
      }

      if (footBtns && footBtns.length) {
        const foot = document.createElement("div");
        foot.className = "pet-pop-grid-2";
        footBtns.forEach((item) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = `pet-pop-subbtn${item.highlight ? " is-highlight" : ""}${item.active ? " is-active" : ""}`;
          b.title = item.title || item.label;
          if (item.disabled) b.disabled = true;
          b.innerHTML = `<span>${item.icon}</span><span>${esc(item.label)}</span>${item.badge ? `<em class="pet-pop-dot-badge">${esc(String(item.badge))}</em>` : ""}`;
          b.addEventListener("click", (e) => {
            e.stopPropagation();
            if (item.disabled) return;
            floatingPetLastManualAt = Date.now();
            item.onClick();
          });
          foot.appendChild(b);
        });
        popEl.appendChild(foot);
      }
    };

    if (!p.activeId) {
      const canHatch = p.eggXp >= 100;
      const pct = Math.min(100, Math.round((p.eggXp / 100) * 100));
      buildPopoverCard({
        headerHtml: `
          <div class="pet-pop-top">
            <span class="pet-pop-name">🥚 神祕書靈蛋</span>
            <span class="pet-pop-lv">${canHatch ? "✨ 可孵化" : `${p.eggXp}/100 XP`}</span>
          </div>
          <div class="pet-pop-sub">已存點心 ×${p.treats || 0}｜智慧果實 ×${p.superTreats || 0}</div>
          <div class="pet-pop-bar"><div class="pet-pop-fill" style="width:${pct}%;"></div></div>
        `,
        primaryBtn: {
          icon: "💬",
          label: "問我問題（AI 伴讀）",
          title: "開啟專屬伴讀 AI 提問視窗",
          onClick: () => setCompanionChatOpen(true),
        },
        careBtns: [
          {
            icon: "✨",
            label: "伴讀夥伴",
            badge: "NEW",
            highlight: true,
            title: "立即選擇伴讀夥伴（含蔡老師）",
            onClick: () => {
              setFloatingPetArcOpen(false);
              openPetHatchModal();
            },
          },
          {
            icon: "🐣",
            label: canHatch ? "破殼孵化" : "累積孵化",
            badge: canHatch ? "!" : "",
            highlight: canHatch,
            disabled: !canHatch,
            title: canHatch ? "立即破殼孵化專屬書靈！" : `再累積 ${100 - p.eggXp} XP 即可孵化`,
            onClick: () => {
              setFloatingPetArcOpen(false);
              openPetHatchModal();
            },
          },
          {
            icon: "✋",
            label: "暖蛋互動",
            title: "輕輕撫摸暖蛋",
            onClick: () => {
              petActivePose = "happy";
              renderFloatingPetTrigger();
              triggerFloatingPetMotion("pet-motion-hop");
              showToast("🥚 書靈蛋開心地晃動了一下！");
              clearTimeout(petPoseTimer);
              petPoseTimer = setTimeout(() => { petActivePose = "idle"; renderFloatingPetTrigger(); }, 1800);
            },
          },
        ],
        footBtns: [
          {
            icon: "🎭",
            label: "切換動作",
            title: "切換書靈蛋動作（待機／歡呼／小睡）",
            onClick: () => {
              const poses = ["idle", "happy", "sleep"];
              const next = poses[(poses.indexOf(petActivePose) + 1) % poses.length];
              petActivePose = next;
              renderFloatingPetTrigger();
              triggerFloatingPetMotion();
            },
          },
          {
            icon: "🌳",
            label: "進化樹",
            title: "查看書靈成長與職業轉職樹",
            onClick: () => {
              setFloatingPetArcOpen(false);
              openPetEvoModal();
            },
          },
        ],
      });
      return;
    }

    const activeId = p.activeId;
    const rec = p.pets[activeId] || { xp: 0, job: null, stage: 1, mood: 85, affinity: 0 };
    const meta = getPetDisplayMeta(activeId, rec);
    const lvInfo = calcPetLevel(rec.xp || 0);
    const cat = PET_CATALOG[activeId];
    const isCurAvatar = state.avatarAchId === `pet_${activeId}`;
    const isLivePet = isLiveCompanionPet(activeId);
    const subjSolved = (state.correctIds || []).filter(id => id.startsWith(`${activeId}_`)).length;
    const canJobChange = meta.stage === 1 && (isLivePet ? lvInfo.level >= 5 : (lvInfo.level >= 8 && subjSolved >= 25));
    const canUltimate = meta.stage === 2 && (isLivePet ? lvInfo.level >= 12 : (lvInfo.level >= 18 && (state.bossCleared || 0) >= 5));

    const titleMatch = String(meta.title || "").match(/^([^（(]+?)\s*([（(].+[）)])$/);
    const mainTitle = titleMatch ? titleMatch[1].trim() : meta.title;
    const parenSub = titleMatch ? titleMatch[2].trim() : "";

    const triggerHappy = (toastMsg) => {
      floatingPetLastManualAt = Date.now();
      petActivePose = "happy";
      renderPetNest();
      triggerFloatingPetMotion("pet-motion-hop");
      if (toastMsg) showToast(toastMsg);
      clearTimeout(petPoseTimer);
      petPoseTimer = setTimeout(() => { petActivePose = "idle"; renderFloatingPetTrigger(); }, 2200);
    };

    buildPopoverCard({
      headerHtml: `
        <div class="pet-pop-top">
          <span class="pet-pop-name">${cat?.emoji || "🐾"} ${esc(mainTitle)}${parenSub ? `<small class="pet-pop-paren">${esc(parenSub)}</small>` : ""}</span>
          <span class="pet-pop-lv">Lv.${lvInfo.level}</span>
        </div>
        <div class="pet-pop-sub">${esc(meta.stageLabel)} · ♥ ${rec.affinity || 0} · XP ${lvInfo.current}/${lvInfo.nextReq}</div>
        <div class="pet-pop-bar"><div class="pet-pop-fill" style="width:${lvInfo.pct}%;"></div></div>
      `,
      primaryBtn: {
        icon: "💬",
        label: `問${cat?.baseName || "伴讀"}問題（AI 伴讀）`,
        title: `開啟${cat?.baseName || "伴讀"}專屬提問視窗`,
        onClick: () => setCompanionChatOpen(true),
      },
      careBtns: [
        {
          icon: "🍪",
          label: "靈感點心",
          badge: String(p.treats || 0),
          disabled: (p.treats || 0) <= 0,
          title: `餵食靈感點心（剩餘 ${p.treats || 0} 個，+${ECONOMY.PET_TREAT_XP} 寵物 XP）`,
          onClick: () => {
            if (p.treats <= 0) return;
            p.treats -= 1;
            rec.affinity = (rec.affinity || 0) + 1;
            rec.mood = Math.min(100, (rec.mood || 80) + 15);
            p.pets[activeId] = rec;
            grantPetStudyReward({ petXp: ECONOMY.PET_TREAT_XP });
            syncHistory();
            triggerHappy(`🍪 餵食靈感點心！${meta.title} +${ECONOMY.PET_TREAT_XP} 寵物 XP、元氣 +15！`);
          },
        },
        {
          icon: "🍎",
          label: "智慧果實",
          badge: String(p.superTreats || 0),
          disabled: (p.superTreats || 0) <= 0,
          title: `餵食智慧果實（剩餘 ${p.superTreats || 0} 個，+${ECONOMY.PET_SUPER_TREAT_XP} 寵物 XP）`,
          onClick: () => {
            if (p.superTreats <= 0) return;
            p.superTreats -= 1;
            rec.affinity = (rec.affinity || 0) + 3;
            rec.mood = 100;
            p.pets[activeId] = rec;
            grantPetStudyReward({ petXp: ECONOMY.PET_SUPER_TREAT_XP });
            syncHistory();
            triggerHappy(`🍎 餵食智慧果實！${meta.title} +${ECONOMY.PET_SUPER_TREAT_XP} 寵物 XP、元氣全滿！`);
          },
        },
        {
          icon: "✋",
          label: "撫摸互動",
          title: "撫摸書靈提升親密度並隨機切換動作",
          onClick: () => {
            rec.affinity = (rec.affinity || 0) + 1;
            rec.mood = Math.min(100, (rec.mood || 80) + 5);
            p.pets[activeId] = rec;
            syncHistory();
            const wornStage = Number(rec.outfitStage || meta.stage || 1);
            const quotePool = (cat.stageQuotes?.[wornStage] && cat.stageQuotes[wornStage].length)
              ? [...cat.stageQuotes[wornStage], ...cat.quotes]
              : cat.quotes;
            const quote = quotePool[Math.floor(Math.random() * quotePool.length)];
            triggerHappy(`${cat.emoji} 親密度 +1！${meta.title}：「${quote}」`);
          },
        },
      ],
      footBtns: [
        {
          icon: "🌳",
          label: (canJobChange || canUltimate) ? "可進化!" : "進化切換",
          badge: (canJobChange || canUltimate) ? "!" : "",
          highlight: canJobChange || canUltimate,
          title: "開啟進化轉職樹、切換伴讀書靈或孵化新蛋",
          onClick: () => {
            setFloatingPetArcOpen(false);
            openPetEvoModal();
          },
        },
        {
          icon: isCurAvatar ? "✅" : "🖼️",
          label: isCurAvatar ? "目前頭像" : "設為頭像",
          active: isCurAvatar,
          title: isCurAvatar ? "點擊取消書靈頭像" : `將「${meta.title}」設為個人頭像`,
          onClick: () => {
            state.avatarAchId = isCurAvatar ? null : `pet_${activeId}`;
            applyRoleView();
            syncHistory();
            renderPetNest();
            showToast(isCurAvatar ? "已恢復預設頭像" : `✨ 已將「${meta.title}」設為個人頭像！`);
          },
        },
      ],
    });
  }

  function openPetHatchModal() {
    const modal = document.getElementById("petHatchModal");
    const grid = document.getElementById("petHatchChoices");
    const hint = document.getElementById("petHatchHint");
    if (!modal || !grid) return;
    const p = ensurePetState();
    const hatched = new Set(Object.keys(p.pets || {}));
    const sortedSubj = Object.entries(state.subjectXp || {}).sort((a, b) => b[1] - a[1]);
    const recSubj = sortedSubj[0]?.[0] || "math";
    const isMentorFreePick = canUseMentorCompanions();
    const canHatchAnimal = isMentorFreePick || p.eggXp >= 100 || (p.unlockedEggs > [...hatched].filter(k => !isLiveCompanionPet(k)).length && Boolean(p.activeId));
    if (hint) {
      hint.textContent = isMentorFreePick
        ? "可自由選擇真人伴讀夥伴，或直接挑選任一五科卡通書靈陪伴："
        : `可立即啟用「蔡老師」伴讀，或累積 100 XP 孵化五科書靈（感應推薦：${PET_CATALOG[recSubj]?.subject || "數學"}）：`;
    }
    const animalEntries = Object.entries(PET_CATALOG).filter(([sk]) => !isLiveCompanionPet(sk));
    const mentorBanner = buildMentorCompanionShowcaseHtml(p.activeId);
    grid.innerHTML = (mentorBanner ? `<div style="grid-column:1/-1;">${mentorBanner}</div>` : "") + animalEntries.map(([sk, cat]) => {
      const owned = hatched.has(sk);
      const isRec = sk === recSubj && !owned;
      const lockedByXp = !owned && !canHatchAnimal;
      return `
        <div class="pet-hatch-card ${isRec ? "recommended" : ""}" data-hatch-subj="${sk}" style="${lockedByXp ? "opacity:0.55; cursor:not-allowed;" : ""}">
          <div class="pet-stage pet-stage-sm" style="width:76px; height:76px;">${renderPetSpriteHtml(sk, "happy", 1)}</div>
          <strong>${cat.baseName}（${cat.subject}）</strong>
          <div class="muted" style="font-size:0.76rem;">${cat.species}</div>
          ${owned ? `<span class="badge badge-warn">點我切換</span>` : isMentorFreePick ? `<span class="badge">立即啟用</span>` : isRec && !lockedByXp ? `<span class="badge badge-warn">★ 推薦感應</span>` : lockedByXp ? `<span class="badge badge-gray">需 100 XP</span>` : `<span class="badge">可孵化</span>`}
        </div>
      `;
    }).join("");

    grid.querySelectorAll("[data-pick-mentor-pet]").forEach(card => {
      card.onclick = () => {
        const sk = card.dataset.pickMentorPet;
        modal.classList.add("hidden");
        activateMentorCompanion(sk);
      };
    });
    wireCompanionAccessChecks(grid);

    grid.querySelectorAll("[data-hatch-subj]").forEach(card => {
      card.onclick = () => {
        const sk = card.dataset.hatchSubj;
        if (hatched.has(sk)) {
          p.activeId = sk;
          petActivePose = "happy";
          modal.classList.add("hidden");
          syncHistory();
          renderPetNest();
          showToast(`${PET_CATALOG[sk].emoji} 已切換伴讀夥伴「${PET_CATALOG[sk].baseName}」！`);
          return;
        }
        if (!canHatchAnimal) {
          showToast("🥚 需累積至 100 XP 才能孵化五科書靈");
          return;
        }
        p.pets[sk] = { xp: 0, job: null, stage: 1, mood: 100, affinity: 1, hatchedAt: new Date().toISOString() };
        p.activeId = sk;
        if (!isMentorFreePick) p.eggXp = 0;
        petActivePose = "happy";
        modal.classList.add("hidden");
        syncHistory();
        renderPetNest();
        showToast(isMentorFreePick
          ? `${PET_CATALOG[sk].emoji} 已啟用卡通書靈「${PET_CATALOG[sk].baseName}（${PET_CATALOG[sk].species}）」！`
          : `🐣✨ 恭喜孵化「${PET_CATALOG[sk].baseName}（${PET_CATALOG[sk].species}）」！`);
      };
    });
    modal.classList.remove("hidden");
  }

  let petEvoActiveTab = "wardrobe";

  function parseOutfitLabelParts(label, fallbackName, fallbackSub) {
    const raw = String(label || "").replace(/^階段\s*\d+\s*[・·]\s*/, "").trim();
    const m = raw.match(/^([^（(]+?)\s*[（(]([^）)]+)[）)]$/);
    if (m) return { name: m[1].trim(), sub: m[2].trim() };
    return { name: raw || fallbackName, sub: fallbackSub || "" };
  }

  function openPetEvoModal(forcedTab = null) {
    const modal = document.getElementById("petEvoModal");
    const body = document.getElementById("petEvoBody");
    const tabsEl = document.getElementById("petEvoTabs");
    const subEl = document.getElementById("petEvoSubTitle");
    if (!modal || !body) return;
    const p = ensurePetState();
    const hatchedKeys = Object.keys(p.pets || {}).filter(k => canUsePet(k));

    if (!p.activeId || !p.pets[p.activeId] || !PET_CATALOG[p.activeId] || hatchedKeys.length === 0) {
      if (tabsEl) tabsEl.innerHTML = "";
      if (subEl) subEl.textContent = "選擇你的伴讀夥伴";
      const isMentorFreePick = canUseMentorCompanions();
      const animalEntriesEmpty = Object.entries(PET_CATALOG).filter(([sk]) => !isLiveCompanionPet(sk));
      body.innerHTML = `
        ${buildMentorCompanionShowcaseHtml(p.activeId)}
        ${isMentorFreePick ? `
          <div style="margin-top:16px;">
            <div class="pet-studio-section-head" style="margin-bottom:10px;">
              <h3>五科卡通書靈夥伴</h3>
              <span class="muted" style="font-size:0.78rem;">老師／家長可直接自由選用</span>
            </div>
            <div class="pet-roster-animal-grid">
              ${animalEntriesEmpty.map(([sk, c]) => `
                <div class="pet-roster-animal-card" data-adopt-animal-pet="${sk}">
                  <div class="pet-stage pet-stage-sm" style="width:66px; height:66px; margin-bottom:6px;">
                    ${renderPetSpriteHtml(sk, "happy", 1)}
                  </div>
                  <strong style="font-size:0.86rem;">${c.emoji} ${esc(c.baseName)}</strong>
                  <div class="muted" style="font-size:0.72rem; margin-bottom:6px;">${esc(c.subject)}</div>
                  <span class="badge badge-warn">立即啟用</span>
                </div>
              `).join("")}
            </div>
          </div>
        ` : `<p class="muted" style="margin-top:12px;">請點選上方伴讀夥伴立即開始陪伴，或累積 100 學習 XP 孵化五科書靈。</p>`}
      `;
      body.querySelectorAll("[data-pick-mentor-pet]").forEach(card => {
        card.onclick = () => {
          activateMentorCompanion(card.dataset.pickMentorPet);
          openPetEvoModal("wardrobe");
        };
      });
      body.querySelectorAll("[data-adopt-animal-pet]").forEach(card => {
        card.onclick = () => {
          const sk = card.dataset.adoptAnimalPet;
          if (!p.pets[sk]) p.pets[sk] = { xp: 0, job: null, stage: 1, mood: 100, affinity: 1, hatchedAt: new Date().toISOString() };
          p.activeId = sk;
          petActivePose = "happy";
          syncHistory();
          renderPetNest();
          openPetEvoModal("evo");
          showToast(`${PET_CATALOG[sk].emoji} 已啟用卡通書靈「${PET_CATALOG[sk].baseName}」！`);
        };
      });
      modal.classList.remove("hidden");
      return;
    }

    const activeId = p.activeId;
    const rec = p.pets[activeId];
    const cat = PET_CATALOG[activeId];
    const isMentorPet = isLiveCompanionPet(activeId);
    const lvInfo = calcPetLevel(rec.xp || 0);
    const lv = lvInfo.level;
    const subjSolved = (state.correctIds || []).filter(id => id.startsWith(`${activeId}_`)).length;
    ensureEconomyState();
    const myCoins = state.coins;
    const isAdminPreview = effectiveRole() === "admin";
    const stage2Cost = isAdminPreview ? 0 : ECONOMY.PET_STAGE2_COST;
    const stage3Cost = isAdminPreview ? 0 : ECONOMY.PET_STAGE3_COST;
    const canJobCond = rec.stage === 1 && (isMentorPet ? lv >= 5 : (lv >= 8 && subjSolved >= 25));
    const canUltCond = rec.stage === 2 && (isMentorPet ? lv >= 12 : (lv >= 18 && (state.bossCleared || 0) >= 5));
    const canJob = canJobCond && myCoins >= stage2Cost;
    const canUlt = canUltCond && myCoins >= stage3Cost;
    const animalHatchedCnt = hatchedKeys.filter(k => !isLiveCompanionPet(k)).length;
    const canHatchExtra = p.unlockedEggs > animalHatchedCnt && animalHatchedCnt < 5;
    const activeOutfitStage = Math.max(1, Math.min(3, Number(rec.outfitStage || rec.stage || 1)));

    if (forcedTab) petEvoActiveTab = forcedTab;
    if (!isMentorPet && petEvoActiveTab === "wardrobe") petEvoActiveTab = "evo";
    if (!["wardrobe", "evo", "roster"].includes(petEvoActiveTab)) {
      petEvoActiveTab = isMentorPet ? "wardrobe" : "evo";
    }

    const wornInfo = isMentorPet && cat.animStages?.[activeOutfitStage]
      ? parseOutfitLabelParts(cat.animStages[activeOutfitStage].label, cat.baseName, cat.species)
      : { name: cat.baseName, sub: cat.species };

    if (subEl) subEl.textContent = `${wornInfo.name} · Lv.${lv} · 🪙 ${myCoins.toLocaleString()} 星幣`;

    if (tabsEl) {
      const tabDefs = [];
      if (isMentorPet) tabDefs.push({ id: "wardrobe", label: "造型衣櫃" });
      tabDefs.push({ id: "evo", label: "成長進化", dot: canJob || canUlt });
      tabDefs.push({ id: "roster", label: "切換夥伴", dot: canHatchExtra });
      tabsEl.innerHTML = tabDefs.map(t => `
        <button type="button" class="pet-studio-tab ${petEvoActiveTab === t.id ? "active" : ""}" data-evo-tab="${t.id}" role="tab" aria-selected="${petEvoActiveTab === t.id}">
          ${t.label}${t.dot ? `<span class="tab-dot"></span>` : ""}
        </button>
      `).join("");
      tabsEl.querySelectorAll("[data-evo-tab]").forEach(btn => {
        btn.onclick = () => openPetEvoModal(btn.dataset.evoTab);
      });
    }

    // Persistent Left Hero Pedestal (used by Wardrobe & Evolution tabs)
    const poseButtons = isMentorPet
      ? [
          { k: "idle",  lbl: cat.poseLabels?.idle  || "😊 微笑點頭" },
          { k: "happy", lbl: cat.poseLabels?.happy || "💖 開心加油" },
          { k: "think", lbl: cat.poseLabels?.think || "🤔 思考互動" },
          { k: "sleep", lbl: cat.poseLabels?.sleep || "😌 閉眼小憩" },
        ]
      : [
          { k: "idle",  lbl: "😊 待機" },
          { k: "happy", lbl: "🎉 歡呼" },
          { k: "think", lbl: "🤔 思考" },
          { k: "sleep", lbl: "😴 小憩" },
        ];

    const heroHtml = `
      <aside class="pet-studio-hero">
        <div class="pet-studio-avatar-stage pet-stage ${isMentorPet ? "is-live-companion" : ""} stage-${rec.stage}">
          ${renderPetSpriteHtml(activeId, petActivePose, rec.stage, rec.job, isMentorPet ? activeOutfitStage : null)}
        </div>
        <div class="pet-studio-eyebrow">${isMentorPet ? `階段 ${activeOutfitStage}` : `${esc(cat.subject)}書靈 · 階段 ${rec.stage}`}</div>
        <div class="pet-studio-hero-name">${esc(wornInfo.name)}</div>
        <div class="pet-studio-hero-sub">${esc(wornInfo.sub)}</div>
        <div class="pet-studio-xp-wrap">
          <div class="pet-studio-xp-meta">
            <span>Lv.${lv} · ♥ ${rec.affinity || 0}</span>
            <span>XP ${lvInfo.current} / ${lvInfo.nextReq}</span>
          </div>
          <div class="pet-studio-xp-bar"><div class="pet-studio-xp-fill" style="width:${lvInfo.pct}%;"></div></div>
        </div>
        <div class="pet-studio-pose-grid">
          ${poseButtons.map(pb => `
            <button type="button" class="pet-pose-pill ${petActivePose === pb.k ? "active" : ""}" data-preview-pose="${pb.k}">${esc(pb.lbl)}</button>
          `).join("")}
        </div>
      </aside>
    `;

    // Tab 1: Gallery Wardrobe (only built for live companions that have animStages)
    const stageQuote = (cat.stageQuotes?.[activeOutfitStage]?.[0]) || cat.quotes?.[0] || "";
    const wardrobeTabHtml = (isMentorPet && cat.animStages) ? `
      <div class="pet-studio-panel">
        <div class="pet-studio-section-head">
          <h3>三階段造型衣櫃</h3>
          <span class="muted" style="font-size:0.78rem;">${isAdminPreview ? "管理員可自由試穿全部造型" : "升級並完成階段進階即可解鎖新造型"}</span>
        </div>
        <div class="pet-wardrobe-gallery">
          ${[1, 2, 3].map(st => {
            const stInfo = cat.animStages[st] || { label: `階段 ${st}` };
            const parts = parseOutfitLabelParts(stInfo.label, cat.baseName, "");
            const unlocked = isAdminPreview || Number(rec.stage || 1) >= st;
            const wearing = activeOutfitStage === st;
            const reqText = st === 1 ? "預設解鎖" : st === 2 ? "Lv.5 進階解鎖" : "Lv.12 覺醒解鎖";
            return `
              <div class="pet-outfit-card ${wearing ? "wearing" : ""} ${unlocked ? "" : "locked"}" data-wear-stage="${st}">
                <div class="pet-outfit-stage-tag">STAGE 0${st}</div>
                <div class="pet-outfit-thumb pet-stage is-live-companion">
                  ${renderPetSpriteHtml(activeId, wearing ? petActivePose : "happy", st, rec.job, st)}
                </div>
                <div class="pet-outfit-name">${esc(parts.name)}</div>
                <div class="pet-outfit-sub">${esc(parts.sub || reqText)}</div>
                <div class="pet-outfit-cta">
                  ${wearing
                    ? `<span class="badge">✓ 穿著中</span>`
                    : unlocked
                    ? `<span class="badge badge-warn">點我換穿</span>`
                    : `<span class="badge badge-gray">🔒 ${reqText}</span>`}
                </div>
              </div>
            `;
          }).join("")}
        </div>
        ${stageQuote ? `<div class="pet-studio-quote">「${esc(stageQuote)}」</div>` : ""}
      </div>
    ` : "";

    // Tab 2: Clean 3-Stage Evolution Tree (Concise & Scannable)
    const evoTabHtml = `
      <div class="pet-studio-panel">
        <div class="pet-studio-section-head">
          <h3>進化路線</h3>
          <span class="muted" style="font-size:0.78rem;">${isMentorPet ? `Lv.${lv}（Lv.5 進階 · Lv.12 覺醒）` : `Lv.${lv} · ${esc(cat.subject)} ${subjSolved}/25 題`}</span>
        </div>
        <div class="pet-evo-tree">
          <div class="pet-evo-node ${rec.stage === 1 ? "active" : ""}">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
              <div>
                <strong>01 ${cat.emoji} ${esc(cat.baseName)}</strong>
                <span class="muted" style="font-size:0.78rem; margin-left:6px;">♥ ${rec.affinity || 0}</span>
              </div>
              <span class="badge ${rec.stage === 1 ? "" : "badge-gray"}">${rec.stage === 1 ? "目前階段" : "已達成 ✓"}</span>
            </div>
          </div>
          <div class="pet-evo-stage-row">
            ${["A", "B"].map(jk => {
              const jb = cat.jobs[jk];
              const isChosen = rec.stage >= 2 && rec.job === jk;
              return `
                <div class="pet-evo-node ${isChosen ? "active" : ""}">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                    <strong style="font-size:0.9rem;">02 ${esc(jb.name)}</strong>
                    ${rec.stage >= 2 ? (isChosen ? `<span class="badge">✓ 已進階</span>` : `<span class="badge badge-gray">另一路線</span>`) : ""}
                  </div>
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-top:4px; flex-wrap:wrap;">
                    <span class="muted" style="font-size:0.74rem;">${isMentorPet ? `Lv.5 · 🪙 ${ECONOMY.PET_STAGE2_COST}` : `Lv.8 · ${esc(cat.subject)}25題 · 🪙 ${ECONOMY.PET_STAGE2_COST}`}</span>
                    ${rec.stage === 1 ? `<button type="button" class="btn btn-sm ${canJob ? "btn-primary" : "btn-outline"}" data-pick-job="${jk}" ${canJob ? "" : "disabled"}>${canJob ? `✨ 進階（🪙 ${stage2Cost}）` : canJobCond ? `🪙 差 ${stage2Cost - myCoins}` : "未達成"}</button>` : ""}
                  </div>
                </div>
              `;
            }).join("")}
          </div>
          <div class="pet-evo-stage-row">
            ${["A", "B"].map(jk => {
              const jb = cat.jobs[jk];
              const isUlt = rec.stage >= 3 && rec.job === jk;
              const canPickThisUlt = canUlt && rec.job === jk;
              return `
                <div class="pet-evo-node master ${isUlt ? "active" : ""}">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                    <strong style="font-size:0.9rem;">03 🌟 ${esc(jb.ult)}</strong>
                    ${isUlt ? `<span class="badge badge-warn">👑 已覺醒</span>` : ""}
                  </div>
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-top:4px; flex-wrap:wrap;">
                    <span class="muted" style="font-size:0.74rem;">${isMentorPet ? `Lv.12 · 🪙 ${ECONOMY.PET_STAGE3_COST}` : `Lv.18 · 魔王5題 · 🪙 ${ECONOMY.PET_STAGE3_COST}`}</span>
                    ${isUlt ? "" : rec.stage === 2 && rec.job === jk ? `<button type="button" class="btn btn-sm ${canPickThisUlt ? "btn-primary" : "btn-outline"}" id="btnAwakenUlt" ${canPickThisUlt ? "" : "disabled"}>${canPickThisUlt ? `🌟 覺醒（🪙 ${stage3Cost}）` : (canUltCond && rec.job === jk) ? `🪙 差 ${stage3Cost - myCoins}` : "未達成"}</button>` : `<span class="muted" style="font-size:0.72rem;">${rec.stage >= 2 ? "另一路線" : "需先解鎖上方 02"}</span>`}
                  </div>
                </div>
              `;
            }).join("")}
          </div>
          <div class="pet-shop-strip">
            <div class="pet-shop-head">
              <strong>🍪 點心補給</strong>
              <span class="pet-shop-bal">🪙 ${myCoins.toLocaleString()}</span>
            </div>
            <div class="pet-shop-grid">
              <button type="button" class="btn btn-sm btn-outline pet-shop-btn" data-buy-pet-item="treat" ${myCoins < ECONOMY.PET_TREAT_COST ? "disabled" : ""}>
                <span>🍪 靈感點心 +${ECONOMY.PET_TREAT_XP}XP（存 ${p.treats || 0}）</span>
                <b>🪙 ${ECONOMY.PET_TREAT_COST}</b>
              </button>
              <button type="button" class="btn btn-sm btn-outline pet-shop-btn" data-buy-pet-item="superTreat" ${myCoins < ECONOMY.PET_SUPER_TREAT_COST ? "disabled" : ""}>
                <span>🍎 智慧果實 +${ECONOMY.PET_SUPER_TREAT_XP}XP（存 ${p.superTreats || 0}）</span>
                <b>🪙 ${ECONOMY.PET_SUPER_TREAT_COST}</b>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    // Tab 3: Unified Full-Width Roster (Zero duplicate switching bars!)
    const liveKeys = getShowcaseCompanionKeys();
    const animalEntries = Object.entries(PET_CATALOG).filter(([sk]) => !isLiveCompanionPet(sk) && canUsePet(sk));
    const rosterTabHtml = `
      <div class="pet-roster-wrap">
        <div>
          <div class="pet-studio-section-head" style="margin-bottom:12px;">
            <h3>${canUseMentorCompanions() ? "專屬伴讀夥伴" : "特別伴讀夥伴"}</h3>
            <span class="muted" style="font-size:0.78rem;">點擊立即切換陪伴，不佔書靈蛋槽</span>
          </div>
          <div class="pet-roster-live-grid">
            ${liveKeys.map(sk => {
              const c = PET_CATALOG[sk];
              const isAct = activeId === sk;
              const r = p.pets[sk];
              const st = r ? Math.max(1, Math.min(3, Number(r.outfitStage || r.stage || 1))) : 1;
              return `
                <div class="pet-roster-card ${isAct ? "active" : ""}" data-pick-mentor-pet="${sk}">
                  <div class="pet-stage pet-stage-sm is-live-companion" style="width:74px; height:74px; border-radius:16px; flex-shrink:0;">
                    ${renderPetSpriteHtml(sk, isAct ? "happy" : "idle", st, r?.job, st)}
                  </div>
                  <div style="min-width:0; flex:1;">
                    <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                      <strong style="font-size:0.96rem;">${companionHeadAvatarHtml(sk, 24)} ${esc(c.baseName)}</strong>
                      ${isAct ? `<span class="badge">✓ 陪伴中</span>` : `<span class="badge badge-warn">切換陪伴</span>`}
                    </div>
                    <div class="muted" style="font-size:0.78rem; margin-top:3px;">${esc(c.species)}</div>
                    ${r ? `<div class="muted" style="font-size:0.72rem; margin-top:2px;">Lv.${calcPetLevel(r.xp || 0).level} · 階段 ${r.stage || 1}</div>` : `<div class="muted" style="font-size:0.72rem; margin-top:2px;">隨時可啟用</div>`}
                    ${companionAccessChecksHtml(sk)}
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>

        <div>
          <div class="pet-studio-section-head" style="margin-bottom:12px;">
            <h3>五科書靈夥伴</h3>
            <div style="display:flex; align-items:center; gap:8px;">
              <span class="muted" style="font-size:0.78rem;">${canUseMentorCompanions() ? "老師／家長可自由切換全部書靈" : `已孵化 ${animalHatchedCnt} / ${p.unlockedEggs}`}</span>
              ${!canUseMentorCompanions() && canHatchExtra ? `<button type="button" class="btn btn-primary btn-sm" id="btnHatchExtraFromTree">🥚 孵化第 ${animalHatchedCnt + 1} 顆書靈蛋</button>` : ""}
              ${!canUseMentorCompanions() && !canHatchExtra && p.unlockedEggs < 5 ? `<button type="button" class="btn btn-outline btn-sm" id="btnBuyExtraEggSlot" ${myCoins < ECONOMY.PET_EXTRA_EGG_COST ? "disabled" : ""}>🥚 擴充蛋槽（🪙 ${ECONOMY.PET_EXTRA_EGG_COST}）</button>` : ""}
            </div>
          </div>
          <div class="pet-roster-animal-grid">
            ${animalEntries.map(([sk, c]) => {
              const owned = Boolean(p.pets[sk]);
              const canPickNow = owned || canUseMentorCompanions();
              const isAct = activeId === sk;
              const r = p.pets[sk];
              return `
                <div class="pet-roster-animal-card ${isAct ? "active" : ""} ${canPickNow ? "" : "unowned"}" ${canPickNow ? `data-switch-pet="${sk}"` : ""}>
                  <div class="pet-stage pet-stage-sm" style="width:66px; height:66px; margin-bottom:6px;">
                    ${renderPetSpriteHtml(sk, isAct ? "happy" : "idle", r?.stage || 1, r?.job)}
                  </div>
                  <strong style="font-size:0.86rem;">${c.emoji} ${esc(c.baseName)}</strong>
                  <div class="muted" style="font-size:0.72rem; margin-bottom:6px;">${esc(c.subject)}</div>
                  ${isAct
                    ? `<span class="badge">✓ 陪伴中</span>`
                    : owned
                    ? `<span class="badge badge-warn">切換 · Lv.${calcPetLevel(r.xp || 0).level}</span>`
                    : canUseMentorCompanions()
                    ? `<span class="badge badge-warn">立即啟用</span>`
                    : `<span class="badge badge-gray">尚未孵化</span>`}
                  ${companionAccessChecksHtml(sk)}
                </div>
              `;
            }).join("")}
          </div>
        </div>
      </div>
    `;

    if (petEvoActiveTab === "roster") {
      body.innerHTML = rosterTabHtml;
    } else {
      body.innerHTML = `
        <div class="pet-studio-split">
          ${heroHtml}
          ${petEvoActiveTab === "wardrobe" ? wardrobeTabHtml : evoTabHtml}
        </div>
      `;
    }

    body.querySelectorAll("[data-pick-mentor-pet]").forEach(card => {
      card.onclick = () => {
        activateMentorCompanion(card.dataset.pickMentorPet);
        openPetEvoModal("wardrobe");
      };
    });
    wireCompanionAccessChecks(body);
    body.querySelectorAll("[data-preview-pose]").forEach(btn => {
      btn.onclick = () => {
        petActivePose = btn.dataset.previewPose;
        floatingPetLastManualAt = Date.now();
        renderFloatingPetTrigger();
        openPetEvoModal();
      };
    });
    body.querySelectorAll("[data-wear-stage]").forEach(card => {
      card.onclick = () => {
        const st = Number(card.dataset.wearStage || 1);
        const unlocked = isAdminPreview || Number(rec.stage || 1) >= st;
        if (!unlocked) {
          showToast(`🔒 伴讀等級達 ${st === 2 ? "Lv.5" : "Lv.12"} 並完成階段進階即可解鎖「${cat.animStages?.[st]?.label || ""}」！`);
          return;
        }
        rec.outfitStage = st;
        p.pets[activeId] = rec;
        petActivePose = "happy";
        floatingPetLastManualAt = Date.now();
        syncHistory();
        renderPetNest();
        openPetEvoModal("wardrobe");
        showToast(`👔 已換上「${cat.animStages?.[st]?.label || ""}」！`);
      };
    });

    body.querySelectorAll("[data-switch-pet]").forEach(b => {
      b.onclick = () => {
        const sk = b.dataset.switchPet;
        if (!canUsePet(sk)) { showToast("此伴讀夥伴尚未開放給你的身分"); return; }
        if (!p.pets[sk] && canUseMentorCompanions()) {
          p.pets[sk] = { xp: 0, job: null, stage: 1, mood: 100, affinity: 1, hatchedAt: new Date().toISOString() };
        }
        if (!p.pets[sk]) return;
        p.activeId = sk;
        petActivePose = "happy";
        syncHistory();
        renderPetNest();
        openPetEvoModal(isLiveCompanionPet(sk) ? "wardrobe" : "evo");
      };
    });
    document.getElementById("btnHatchExtraFromTree")?.addEventListener("click", () => {
      modal.classList.add("hidden");
      openPetHatchModal();
    });
    document.getElementById("btnBuyExtraEggSlot")?.addEventListener("click", () => {
      if (p.unlockedEggs >= 5) return;
      if (!spendCoins(ECONOMY.PET_EXTRA_EGG_COST)) {
        showToast(`🪙 星幣不足！擴充書靈蛋槽需要 ${ECONOMY.PET_EXTRA_EGG_COST} 星幣。`);
        return;
      }
      p.unlockedEggs = Math.min(5, (p.unlockedEggs || 1) + 1);
      syncHistory();
      renderHud();
      renderPetNest();
      openPetEvoModal("roster");
      showToast(`🥚 消耗 ${ECONOMY.PET_EXTRA_EGG_COST} 🪙，成功解鎖第 ${p.unlockedEggs} 個書靈蛋槽！`);
    });
    body.querySelectorAll("[data-buy-pet-item]").forEach(btn => {
      btn.onclick = () => {
        const kind = btn.dataset.buyPetItem;
        if (kind === "treat") {
          if (!spendCoins(ECONOMY.PET_TREAT_COST)) return;
          p.treats = (p.treats || 0) + 1;
          syncHistory();
          renderHud();
          renderPetNest();
          openPetEvoModal("evo");
          showToast(`🍪 購買靈感點心成功（-${ECONOMY.PET_TREAT_COST} 🪙），可在右下角書靈選單餵食！`);
        } else if (kind === "superTreat") {
          if (!spendCoins(ECONOMY.PET_SUPER_TREAT_COST)) return;
          p.superTreats = (p.superTreats || 0) + 1;
          syncHistory();
          renderHud();
          renderPetNest();
          openPetEvoModal("evo");
          showToast(`🍎 購買智慧果實成功（-${ECONOMY.PET_SUPER_TREAT_COST} 🪙），可在右下角書靈選單餵食！`);
        }
      };
    });
    body.querySelectorAll("[data-pick-job]").forEach(b => {
      b.onclick = () => {
        if (!canJobCond) return;
        if (stage2Cost > 0 && !spendCoins(stage2Cost)) {
          showToast(`🪙 星幣不足！階段進階需要 ${stage2Cost} 星幣。`);
          return;
        }
        const jk = b.dataset.pickJob;
        rec.stage = 2;
        rec.job = jk;
        if (isMentorPet) rec.outfitStage = 2;
        else p.unlockedEggs = Math.min(5, (p.unlockedEggs || 1) + 1);
        p.pets[activeId] = rec;
        petActivePose = "happy";
        syncHistory();
        renderHud();
        renderPetNest();
        openPetEvoModal();
        showToast(isMentorPet
          ? `✨ 消耗 ${stage2Cost} 🪙 進階成功！「${cat.baseName}」稱號升級為「${cat.jobs[jk].name}」！`
          : `⚔️ 消耗 ${stage2Cost} 🪙 轉職成功！「${cat.baseName}」進化為「${cat.jobs[jk].name}」，並解鎖下一顆書靈蛋！`);
      };
    });
    document.getElementById("btnAwakenUlt")?.addEventListener("click", () => {
      if (!canUltCond) return;
      if (stage3Cost > 0 && !spendCoins(stage3Cost)) {
        showToast(`🪙 星幣不足！終極覺醒需要 ${stage3Cost} 星幣。`);
        return;
      }
      rec.stage = 3;
      if (isMentorPet) rec.outfitStage = 3;
      p.pets[activeId] = rec;
      petActivePose = "happy";
      syncHistory();
      renderHud();
      renderPetNest();
      openPetEvoModal();
      showToast(isMentorPet
        ? `👑✨ 消耗 ${stage3Cost} 🪙 最高覺醒！「${cat.baseName}」成為「${cat.jobs[rec.job].ult}」！`
        : `👑✨ 消耗 ${stage3Cost} 🪙 終極覺醒！「${cat.jobs[rec.job].ult}」降臨書桌！`);
    });
    modal.classList.remove("hidden");
  }
