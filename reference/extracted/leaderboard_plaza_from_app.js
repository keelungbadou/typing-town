// Extracted verbatim from 國中會考複習網/app.js lines 7545-8329
  // Leaderboard, Teacher/Parent Assignments & PK Data
  let _lbInFlight = null;
  let _lbLastFetchedAt = 0;
  let _lbLastPayload = null;
  let _lbLastPlazaSig = "";
  let _plazaMountPromise = null;

  function buildPlazaSignature(plazaTop16, res) {
    try {
      const rowSig = (plazaTop16 || []).map((it) => `${it.rank}:${it.fullName}:${it.xp}:${it.isMe ? 1 : 0}:${it.isMyWard ? 1 : 0}:${JSON.stringify(it.paperDoll || null)}:${(it.ownedWardrobe || []).length}`).join("|");
      return `${effectiveRole()}#${rowSig}#${JSON.stringify(res?.plazaDefaultScene || null)}#${JSON.stringify(state?.plazaSceneEdits || null)}`;
    } catch {
      return String(Math.random());
    }
  }

  async function loadLeaderboardAndAssignment(opts = {}) {
    const isEvent = typeof Event !== "undefined" && opts instanceof Event;
    const force = isEvent || Boolean(opts?.force);
    const waitForPlaza = Boolean(!isEvent && opts?.waitForPlaza);
    const now = Date.now();
    if (!force && _lbLastPayload && (now - _lbLastFetchedAt) < 25000) {
      const activeStage = document.querySelector("#plazaMount .plaza-stage");
      if (activeStage && window.getActivePapercraftPlaza?.()) {
        renderPkPanel();
        return _lbLastPayload;
      }
    }
    if (_lbInFlight) return _lbInFlight;
    _lbInFlight = (async () => {
    try {
      const res = await apiJson("/api/leaderboard");
      _lbLastPayload = res;
      _lbLastFetchedAt = Date.now();
      const list = res.assignments || (res.assignment ? [res.assignment] : []);
      latestAssignments = list;
      if (res.pk) {
        pkData = res.pk;
        if (currentUser && res.pk.pkCode) currentUser.pkCode = res.pk.pkCode;
      }

      const banner = document.getElementById("assignmentBanner");
      const listEl = document.getElementById("studentAssignmentsList");
      if (list.length > 0) {
        banner.classList.remove("hidden");
        listEl.innerHTML = list.map((t, idx) => {
          const subjName = SUBJECT_META[t.subjectKey]?.name || "綜合";
          const unitLabel = t.unit === "all" ? "全部單元" : t.unit;
          const comp = t.myCompletion;
          const rewardBadge = t.rewardText
            ? `<span class="reward-pill">達成獎勵（正確率 ≥ ${t.minAccuracy ?? 60}%）：${esc(t.rewardText)}</span>`
            : "";
          const statusBadge = comp
            ? (comp.redeemed
                ? `<span class="status-pill status-approved">🎉 已達標且獎勵已兌現（${comp.accuracy}%）</span>`
                : comp.earned
                ? `<span class="status-pill status-approved">🏆 已達標！（${comp.accuracy}%）等待兌現獎勵</span>`
                : `<span class="status-pill status-pending">已完成（${comp.accuracy}%，尚未達 ${t.minAccuracy ?? 60}% 門檻）</span>`)
            : "";
          return `
            <div class="q-list-item">
              <div class="q-list-top">
                <div style="display:flex; flex-wrap:wrap; align-items:center; gap:6px;">
                  <span class="badge">${esc(t.assignedByRole || "指派")}：${esc(t.assignedBy || "老師")}</span>
                  <strong>${esc(t.title)}</strong>
                  ${statusBadge}
                </div>
                <button class="btn btn-sm btn-primary" data-start-task="${idx}">${comp ? "再次挑戰" : "開始特訓"} (${t.count || 10} 題)</button>
              </div>
              <div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-top:4px;">
                <span class="muted" style="font-size:0.86rem;">科目：${esc(subjName)}｜範圍：${esc(unitLabel)}</span>
                ${rewardBadge}
              </div>
            </div>
          `;
        }).join("");
        listEl.querySelectorAll("[data-start-task]").forEach(btn => {
          btn.addEventListener("click", () => {
            const t = list[parseInt(btn.dataset.startTask, 10)];
            if (!t) return;
            const gl = getGradeLevel();
            let pool = allQuestionsFlat.filter(q => q.subject_key === t.subjectKey);
            if (t.unit && t.unit !== "all") {
              const unitPool = pool.filter(q => q.unit === t.unit);
              if (unitPool.length > 0) pool = unitPool;
            } else {
              const gradePool = pool.filter(q => questionFitsGrade(q, gl));
              if (gradePool.length > 0) pool = gradePool;
            }
            const copy = [...pool].sort(() => Math.random() - 0.5).slice(0, t.count || 10);
            startQuiz(false, copy, "questsQuizSlot", {
              type: "assignment",
              taskId: t.id,
              mentorUsername: t.mentorUsername || "",
              minAccuracy: t.minAccuracy ?? 60,
              rewardText: t.rewardText || "",
              title: t.title,
            });
            showToast(`📝 已開始指派任務：${t.title}`);
          });
        });
      } else {
        banner.classList.add("hidden");
      }

      const bList = document.getElementById("leaderboardList");
      if (res.leaderboard && res.leaderboard.length > 0) {
        const rows = res.leaderboard;
        const activeCount = Math.max(1, rows.filter(r => (Number(r.xp) || 0) > 0).length);
        const myIdx = rows.findIndex(r => r.isMe);
        const myRow = myIdx >= 0 ? rows[myIdx] : null;

        // Pure XP-ranking percentile ladder (no XP-power blend)
        const getLbNobility = (idx, xp) => {
          if ((Number(xp) || 0) <= 0) {
            return { title: "平民", color: "#6b7280", bg: "#f4f3ef", border: "#cfc9be", text: "#57534e" };
          }
          if (idx === 0) return { title: "王者", color: "#9e610c", bg: "#fff7dc", border: "#d49422", text: "#7c4705" };
          const pct = idx / activeCount;
          if (pct <= 0.05) return { title: "宗師", color: "#6b3fa0", bg: "#f4ecff", border: "#b99ae0", text: "#582c8b" };
          if (pct <= 0.12) return { title: "賢者", color: "#9e2a2b", bg: "#fdeeee", border: "#dfa1a1", text: "#881d1e" };
          if (pct <= 0.25) return { title: "菁英", color: "#1d4e89", bg: "#ebf4fc", border: "#95bce0", text: "#163f70" };
          if (pct <= 0.40) return { title: "先鋒", color: "#286e60", bg: "#eaf7f3", border: "#8fc9bb", text: "#1e594d" };
          if (pct <= 0.60) return { title: "新星", color: "#9a5b13", bg: "#fcf3e6", border: "#ddb37d", text: "#82490a" };
          if (pct <= 0.80) return { title: "學徒", color: "#475569", bg: "#f1f5f9", border: "#b8c5d6", text: "#334155" };
          return { title: "平民", color: "#6b7280", bg: "#f4f3ef", border: "#cfc9be", text: "#57534e" };
        };

        let myNobilityTitle = "";
        const lbItems = rows.map((row, idx) => {
          const xp = Number(row.xp) || 0;
          const rankRatio = rows.length > 1
            ? Math.max(0, 1 - idx / (rows.length - 1))
            : 1;
          const scoreRatio = idx === 0 ? 1 : (xp <= 0 ? 0 : rankRatio);
          const rankBoost = idx === 0 ? 10 : idx === 1 ? 6 : idx === 2 ? 3 : 0;
          const fontSize = xp <= 0
            ? 22
            : Math.max(22, Math.min(48, Math.round(22 + scoreRatio * 18 + rankBoost)));
          const nobility = getLbNobility(idx, xp);
          if (row.isMe) myNobilityTitle = nobility.title;
          const nameBase = String(row.displayName || "考生").trim();
          const shortName = nameBase.length > 8 ? `${nameBase.slice(0, 7)}…` : nameBase;
          const label = shortName;
          const color = row.isMe ? "#246b5c" : nobility.color;
          return {
            label,
            fullName: nameBase,
            role: row.role || "student",
            isMyWard: Boolean(row.isMyWard),
            isChampion: idx === 0,
            isMe: Boolean(row.isMe),
            scoreRatio,
            nobilityTitle: nobility.title,
            rank: idx + 1,
            tierName: nobility.title,
            xp,
            solved: Number(row.solved) || 0,
            accuracy: Number(row.accuracy) || 0,
            streakDays: Number(row.streakDays) || 0,
            avatarIcon: row.avatarIcon || "",
            paperDoll: row.isMe ? (state.paperDoll || row.paperDoll || null) : (row.paperDoll || null),
            ownedWardrobe: row.isMe
              ? (Array.isArray(state.ownedWardrobe) ? state.ownedWardrobe : [])
              : (Array.isArray(row.ownedWardrobe) ? row.ownedWardrobe : []),
            crestText: "王者",
            badgeText: idx === 0 ? "" : nobility.title,
            badgeBg: nobility.bg,
            badgeBorder: nobility.border,
            badgeColor: nobility.text,
            ariaLabel: `第 ${idx + 1} 名【${nobility.title}】${nameBase}，${xp} XP`,
            fontSize,
            color,
            forceHorizontal: idx <= 2 || Boolean(row.isMe),
            extraClass: row.isMe ? "is-me" : "",
            attrs: {
              "cloud-kind": "leaderboard",
              "c-rank": idx + 1,
              "c-title": nobility.title,
              "c-name": nameBase,
              "c-tier": nobility.title,
              "c-xp": xp,
              "c-solved": Number(row.solved) || 0,
              "c-acc": Number(row.accuracy) || 0,
              "c-streak": Number(row.streakDays) || 0,
              "c-me": row.isMe ? "1" : "0",
              "c-avatar": row.avatarIcon || "",
            },
          };
        });

        const lbTipEl = document.getElementById("lbTitleTooltip");
        if (lbTipEl) {
          lbTipEl.innerHTML = `依累積榮譽經驗值（XP）全站排名換算階級，換裝與寵物進化改用「🪙 會考星幣」不影響名次。<br>共 <b>${rows.length}</b> 位鎮民上榜：<b>第 1 名 王者</b> ▸ 前 5% 宗師 ▸ 前 12% 賢者 ▸ 前 25% 菁英 ▸ 前 40% 先鋒 ▸ 前 60% 新星 ▸ 前 80% 學徒 ▸ 其餘／0 XP 平民`;
        }
        const myRole = currentUser?.role || myRow?.role || "student";
        const isMentorRole = myRole === "teacher" || myRole === "parent";
        window._myLeaderboardTierTitle = myNobilityTitle || "";
        window._renderAccountEntryUi?.();
        const wardBtnLabel = myRole === "parent" ? "💕 找兒女" : "🎓 找學生";
        const myRankSlot = document.getElementById("lbMyRankSlot");
        const plazaActionSlot = document.getElementById("lbPlazaActionSlot");
        if (myRankSlot) {
          myRankSlot.innerHTML = myRow
            ? `<span class="lb-my-rank-pill" title="我的目前封號【${esc(myNobilityTitle || "平民")}】#${myIdx + 1} · ${Number(myRow.xp || 0).toLocaleString()} XP">【${esc(myNobilityTitle || "平民")}】#${myIdx + 1} · ${Number(myRow.xp || 0).toLocaleString()} XP</span>`
            : "";
        }
        const existingPlazaMount = document.getElementById("plazaMount");
        const activePlazaInst = window.getActivePapercraftPlaza?.();
        const plazaTop16 = lbItems.slice(0, 16);
        const nextPlazaSig = buildPlazaSignature(plazaTop16, res);
        const canReusePlaza = Boolean(
          existingPlazaMount &&
          existingPlazaMount.querySelector(".plaza-stage") &&
          activePlazaInst &&
          _lbLastPlazaSig === nextPlazaSig
        );

        renderLeaderboardListDrawer(lbItems);

        if (canReusePlaza) {
          activePlazaInst.wake?.();
        } else {
          if (plazaActionSlot) {
            plazaActionSlot.innerHTML = `
              <button type="button" class="plaza-summon-btn" data-summon-me="1" title="召喚比自己階級低的鎮民集合">📢 下屬集合</button>
              ${isMentorRole ? `<button type="button" class="plaza-ward-btn" data-summon-wards="1" title="呼叫綁定的${myRole === "parent" ? "兒女" : "學生"}跑來身邊撒嬌">${wardBtnLabel}</button>` : ""}
              <button type="button" class="plaza-find-btn" data-find-me="1">🎯 找自己</button>
              <button type="button" class="plaza-wardrobe-btn" data-open-wardrobe="1">🎨 換裝</button>
              <button type="button" class="plaza-edit-btn" data-edit-scene="1" title="編輯小鎮物件（移動／新增／刪除）">🛠️ 佈置場景</button>
              <button type="button" class="plaza-reset-btn" data-reset-view="1" title="重置視角">↺ 視角</button>
              <button type="button" class="plaza-time-btn" data-cycle-time="1" title="切換日夜時段（即時／清晨／晴晝／黃昏／星夜／縮時）">☀️ 10:00</button>
            `;
          }
          bList.innerHTML = `<div id="plazaMount"></div>`;
          const plazaMount = document.getElementById("plazaMount");
          const plazaControlsRow = document.getElementById("plazaControlsRow");

          const renderFallbackCloud = () => {
            if (!plazaMount) return;
            plazaMount.innerHTML = buildInterlockingWordCloudSvg(lbItems, 2);
            bindWordCloudInteractions(plazaMount);
          };

          if (typeof window.mountPapercraftMiiPlaza === "function" && plazaMount) {
            let plazaInstRef = null;
            _lbLastPlazaSig = nextPlazaSig;
            _plazaMountPromise = window.mountPapercraftMiiPlaza(plazaMount, plazaTop16, {
              controlsRoot: plazaControlsRow,
              currentRole: myRole,
              isAdmin: effectiveRole() === "admin",
              allItems: lbItems,
              defaultSceneEdits: res.plazaDefaultScene || null,
              sceneEdits: state.plazaSceneEdits || null,
              onSaveSceneEdits: (edits) => {
                state.plazaSceneEdits = edits && typeof edits === "object" ? edits : null;
                _lbLastPlazaSig = "";
                syncHistory();
              },
              onSetDefaultScene: effectiveRole() === "admin"
                ? async (edits) => {
                    const resp = await fetch("/api/admin/users", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      credentials: "include",
                      body: JSON.stringify({ action: "set_plaza_default_scene", sceneEdits: edits }),
                    });
                    const resData = await resp.json().catch(() => ({}));
                    if (!resp.ok || !resData.ok) {
                      throw new Error(resData.error || "設定預設場景失敗");
                    }
                    res.plazaDefaultScene = resData.plazaDefaultScene || null;
                    _lbLastPlazaSig = "";
                    showToast("📌 已將目前編好的佈置設為全站小鎮預設場景！");
                    return res.plazaDefaultScene;
                  }
                : null,
              onFindMeMissing: () => {
                showToast("🎯 你尚未出現在排行榜小鎮，快去練習累積努力值上榜吧！");
              },
              onOpenWardrobe: (meItem, dollMeta) => {
                if (typeof window.openPaperDollWardrobe !== "function") return;
                ensureEconomyState();
                const liveXp = Math.max(Number(state.xp || 0), Number(meItem?.xp || 0));
                window.openPaperDollWardrobe({
                  xp: liveXp,
                  coins: state.coins,
                  ownedIds: state.ownedWardrobe,
                  isAdmin: effectiveRole() === "admin",
                  currentConfig: state.paperDoll || meItem?.paperDoll || null,
                  resolvedConfig: dollMeta?.resolvedConfig || null,
                  autoPropAtlas: dollMeta?.autoPropAtlas || "props",
                  autoPropCell: Number(dollMeta?.autoPropCell ?? 0),
                  displayName: currentUser?.displayName || meItem?.fullName || "小鎮居民",
                  nobilityTitle: myNobilityTitle || meItem?.nobilityTitle || "平民",
                  onPurchase: (itemsToBuy, totalCost) => {
                    const cost = Math.max(0, Math.floor(Number(totalCost) || 0));
                    if (cost > 0 && !spendCoins(cost)) {
                      showToast(`🪙 會考星幣不足！需要 ${cost.toLocaleString()} 星幣。`);
                      return { ok: false, coins: state.coins, ownedIds: state.ownedWardrobe };
                    }
                    const ownedSet = new Set(state.ownedWardrobe);
                    (itemsToBuy || []).forEach(it => { if (it?.id) ownedSet.add(it.id); });
                    state.ownedWardrobe = Array.from(ownedSet);
                    syncHistory();
                    renderHud();
                    const names = (itemsToBuy || []).map(it => it.label).join("、");
                    showToast(`🛍️ 購買成功！消耗 ${cost.toLocaleString()} 🪙，獲得「${names}」！`);
                    return { ok: true, coins: state.coins, ownedIds: state.ownedWardrobe };
                  },
                  onSave: (cfg) => {
                    state.paperDoll = cfg;
                    if (meItem) {
                      meItem.paperDoll = cfg;
                      meItem.ownedWardrobe = [...state.ownedWardrobe];
                    }
                    _lbLastPlazaSig = "";
                    syncHistory();
                    const activeInst = plazaInstRef || window.getActivePapercraftPlaza?.();
                    if (activeInst && activeInst.myIndex >= 0) {
                      activeInst.updateDollAppearance(activeInst.myIndex, cfg, state.ownedWardrobe);
                    }
                    showToast("🎨 日式水彩紙娃娃造型已套用並同步至雲端！");
                  },
                });
              },
              onFallback: renderFallbackCloud,
            }).then((inst) => { plazaInstRef = inst; return inst; });
            if (waitForPlaza && _plazaMountPromise) {
              await _plazaMountPromise.catch(() => null);
            }
          } else {
            _lbLastPlazaSig = "";
            renderFallbackCloud();
          }
        }
      } else {
        const myRankSlot = document.getElementById("lbMyRankSlot");
        const plazaActionSlot = document.getElementById("lbPlazaActionSlot");
        if (myRankSlot) myRankSlot.innerHTML = "";
        if (plazaActionSlot) plazaActionSlot.innerHTML = "";
        bList.innerHTML = `<p class="muted">尚無排行資料，快成為第一位上榜的考生！</p>`;
        renderLeaderboardListDrawer([]);
      }

      renderPkPanel();
      initLeaderboardSectionSnap();
    } catch (err) {
      console.error("leaderboard load error:", err);
    } finally {
      _lbInFlight = null;
    }
    })();
    return _lbInFlight;
  }

  // Collapsible Leaderboard List Drawer (left of 更新榜單): default collapsed, click to expand, auto-collapses when focus/pointer leaves!
  function renderLeaderboardListDrawer(lbItems, pageOverride = null) {
    const anchor = document.getElementById("lbDrawerAnchor");
    const toggleBtn = document.getElementById("btnToggleBoardList");
    const drawer = document.getElementById("leaderboardListDrawer");
    if (!anchor || !toggleBtn || !drawer) return;
    const allList = lbItems || [];
    drawer._lbItems = allList;
    const PAGE_SIZE = 8;
    const totalPages = Math.max(1, Math.ceil(allList.length / PAGE_SIZE));
    let curPage = typeof pageOverride === "number" ? pageOverride : (Number.isFinite(drawer._lbPage) ? drawer._lbPage : 0);
    curPage = Math.max(0, Math.min(totalPages - 1, curPage));
    drawer._lbPage = curPage;

    if (allList.length === 0) {
      drawer.innerHTML = `<div class="lb-drawer-empty">尚無上榜考生資料</div>`;
    } else {
      const startIdx = curPage * PAGE_SIZE;
      const pageItems = allList.slice(startIdx, startIdx + PAGE_SIZE);
      const myGlobalIdx = allList.findIndex(x => x.isMe);
      const myPage = myGlobalIdx >= 0 ? Math.floor(myGlobalIdx / PAGE_SIZE) : -1;
      const isTouchDrawer = window.innerWidth <= 680 || Boolean(window.matchMedia?.("(hover: none)").matches);
      drawer.innerHTML = `
        <div class="lb-drawer-head">
          <span>🏆 努力值排行榜（共 ${allList.length} 人）</span>
          <span class="lb-drawer-hint">${isTouchDrawer ? "點選展開／飛往" : "滑過看資訊・點擊飛往／外星空降"}</span>
        </div>
        <div class="lb-drawer-body">
          ${pageItems.map((it, localIdx) => {
            const idx = startIdx + localIdx;
            const medal = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `#${it.rank}`;
            const rolePill = it.role === "teacher" ? `<em class="lb-dr-role-tag is-teacher">老師</em>` : (it.role === "parent" ? `<em class="lb-dr-role-tag is-parent">家長</em>` : "");
            const wardPill = it.isMyWard ? `<em class="lb-dr-ward-tag">${currentUser?.role === "parent" ? "兒女" : "學生"}</em>` : "";
            const alienTag = idx >= 16 ? `<em class="lb-dr-alien-tag" title="16名外由外星飛船空降廣場">🛸</em>` : "";
            return `
              <button type="button" class="lb-drawer-row${it.isMe ? " is-me" : ""}${idx === 0 ? " is-champ" : ""}" data-lb-doll-idx="${idx}">
                <span class="lb-dr-rank">${medal}</span>
                <span class="lb-dr-badge" style="background:${it.badgeBg};border-color:${it.badgeBorder};color:${it.badgeColor};">${esc(it.nobilityTitle)}</span>
                <span class="lb-dr-name">${it.avatarIcon ? `${esc(it.avatarIcon)} ` : ""}${esc(it.fullName || it.label)}${rolePill}${wardPill}${alienTag}${it.isMe ? `<em class="lb-dr-me-tag">我</em>` : ""}</span>
                <span class="lb-dr-meta">${esc(it.nobilityTitle || it.tierName)}・${it.solved}題・${it.accuracy}%</span>
                <span class="lb-dr-xp">${Number(it.xp || 0).toLocaleString()} XP</span>
              </button>
            `;
          }).join("")}
        </div>
        ${totalPages > 1 ? `
          <div class="lb-drawer-pager">
            <button type="button" class="lb-pg-btn" data-lb-page="${curPage - 1}" ${curPage <= 0 ? "disabled" : ""}>‹ 上一頁</button>
            <span class="lb-pg-info">第 ${curPage + 1} / ${totalPages} 頁（#${startIdx + 1}–#${startIdx + pageItems.length}）</span>
            ${myPage >= 0 && myPage !== curPage ? `<button type="button" class="lb-pg-btn is-me-jump" data-lb-page="${myPage}">🎯 我(#${myGlobalIdx + 1})</button>` : ""}
            <button type="button" class="lb-pg-btn" data-lb-page="${curPage + 1}" ${curPage >= totalPages - 1 ? "disabled" : ""}>下一頁 ›</button>
          </div>
        ` : ""}
      `;
    }

    if (!anchor.dataset.drawerBound) {
      anchor.dataset.drawerBound = "1";
      let collapseTimer = null;
      let isHovered = false;

      const clearCollapseTimer = () => {
        if (collapseTimer) { clearTimeout(collapseTimer); collapseTimer = null; }
      };
      const hideDrawerResidentTip = () => {
        const tipEl = document.getElementById("adminCloudTooltip");
        if (tipEl) {
          tipEl.classList.add("hidden");
          tipEl.classList.remove("is-interactive");
        }
      };
      const isTouchDrawerMode = () => window.innerWidth <= 680 || Boolean(window.matchMedia?.("(hover: none)").matches);
      const buildResidentInfoHtml = (it, idx, forMobileCard = false) => {
        const rankCol = it.rank === 1 ? "#b57718" : it.rank === 2 ? "#6b3fa0" : it.rank === 3 ? "#9e2a2b" : "#3d7a6e";
        const plaza = typeof window.getActivePapercraftPlaza === "function" ? window.getActivePapercraftPlaza() : null;
        const jobInfo = plaza?.getDollLiveStatus?.(idx) || window.PAPERCRAFT_RANK_META?.[it.nobilityTitle]?.job || "廣場巡邏";
        return `
          <div class="ct-meta-row" style="margin-bottom:5px; color:#5e5243;">
            <span>目前狀態：<b>${esc(jobInfo)}</b></span>
          </div>
          <div class="ct-metrics">
            <span>努力值 <b class="ct-num" style="color:${rankCol};">${Number(it.xp || 0).toLocaleString()} XP</b></span>
            <span>連續打卡 <b class="ct-num">${it.streakDays}</b> 天</span>
          </div>
          <div class="ct-meta-row" style="margin-top:5px;">
            <span>累積刷題 <b>${it.solved}</b> 題</span>
            <span>答對率 <b>${it.accuracy}%</b></span>
          </div>
          <div class="ct-bar-track"><div class="ct-bar-fill" style="width:${Math.max(6, it.accuracy)}%; background:${rankCol};"></div></div>
          ${forMobileCard ? `<div class="lb-dr-detail-foot"><button type="button" class="lb-dr-focus-btn" data-lb-focus-idx="${idx}">🎯 飛往該居民</button></div>` : ""}
        `;
      };
      const clearMobileExpandedDetail = () => {
        drawer.querySelectorAll(".lb-dr-detail").forEach((el) => el.remove());
        drawer.querySelectorAll(".lb-drawer-row.is-expanded").forEach((el) => el.classList.remove("is-expanded"));
      };
      const showDrawerResidentTip = (idx, rowBtn) => {
        if (isTouchDrawerMode()) {
          hideDrawerResidentTip();
          return;
        }
        const list = drawer._lbItems || [];
        const it = list[idx];
        if (!it || !rowBtn) { hideDrawerResidentTip(); return; }
        let tipEl = document.getElementById("adminCloudTooltip");
        if (!tipEl) {
          tipEl = document.createElement("div");
          tipEl.id = "adminCloudTooltip";
          tipEl.className = "cloud-tooltip hidden";
          tipEl.setAttribute("role", "tooltip");
          document.body.appendChild(tipEl);
        }
        tipEl.classList.remove("is-interactive");
        tipEl.innerHTML = buildResidentInfoHtml(it, idx, false);
        tipEl.classList.remove("hidden");
        const tw = tipEl.offsetWidth || 280;
        const th = tipEl.offsetHeight || 126;
        const dRect = drawer.getBoundingClientRect();
        const rRect = rowBtn.getBoundingClientRect();
        let left = dRect.left - tw - 12;
        let top = rRect.top + rRect.height / 2 - th / 2;
        if (left < 12) {
          left = Math.max(12, Math.min(window.innerWidth - tw - 12, dRect.left));
          top = rRect.bottom + 8;
        }
        top = Math.max(12, Math.min(window.innerHeight - th - 12, top));
        tipEl.style.left = `${Math.round(left)}px`;
        tipEl.style.top = `${Math.round(top)}px`;
      };

      const closeDrawer = () => {
        clearCollapseTimer();
        hideDrawerResidentTip();
        clearMobileExpandedDetail();
        drawer.classList.add("hidden");
        toggleBtn.setAttribute("aria-expanded", "false");
        toggleBtn.classList.remove("is-open");
      };
      const scheduleAutoCollapse = (delayMs = 3000) => {
        clearCollapseTimer();
        if (drawer.classList.contains("hidden")) return;
        collapseTimer = setTimeout(() => {
          const activeInside = anchor.contains(document.activeElement);
          if (!isHovered && !activeInside) closeDrawer();
        }, delayMs);
      };
      const openDrawer = () => {
        clearCollapseTimer();
        const hintEl = drawer.querySelector(".lb-drawer-hint");
        if (hintEl) hintEl.textContent = isTouchDrawerMode() ? "點選展開角色資訊" : "滑過看資訊・點擊飛往";
        drawer.style.removeProperty("--lb-drawer-top");
        drawer.classList.remove("hidden");
        toggleBtn.setAttribute("aria-expanded", "true");
        toggleBtn.classList.add("is-open");
        drawer.focus({ preventScroll: true });
      };

      toggleBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (drawer.classList.contains("hidden")) openDrawer();
        else closeDrawer();
      });
      anchor.addEventListener("mouseenter", () => {
        isHovered = true;
        clearCollapseTimer();
      });
      anchor.addEventListener("mouseleave", () => {
        isHovered = false;
        scheduleAutoCollapse(3000);
      });
      anchor.addEventListener("focusin", () => {
        clearCollapseTimer();
      });
      anchor.addEventListener("focusout", () => {
        setTimeout(() => {
          if (!anchor.contains(document.activeElement) && !isHovered) {
            scheduleAutoCollapse(2600);
          }
        }, 0);
      });
      document.addEventListener("click", (e) => {
        if (!drawer.classList.contains("hidden") && !anchor.contains(e.target)) {
          closeDrawer();
        }
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !drawer.classList.contains("hidden")) {
          closeDrawer();
          toggleBtn.focus();
        }
      });
      drawer.addEventListener("mouseover", (e) => {
        const rowBtn = e.target.closest("[data-lb-doll-idx]");
        if (!rowBtn) return;
        const idx = parseInt(rowBtn.dataset.lbDollIdx || "-1", 10);
        if (idx >= 0) showDrawerResidentTip(idx, rowBtn);
      });
      drawer.addEventListener("focusin", (e) => {
        const rowBtn = e.target.closest("[data-lb-doll-idx]");
        if (!rowBtn) return;
        const idx = parseInt(rowBtn.dataset.lbDollIdx || "-1", 10);
        if (idx >= 0) showDrawerResidentTip(idx, rowBtn);
      });
      drawer.addEventListener("mouseleave", () => {
        hideDrawerResidentTip();
      });
      drawer.addEventListener("click", (e) => {
        const pageBtn = e.target.closest("[data-lb-page]");
        if (pageBtn) {
          e.stopPropagation();
          const targetPage = parseInt(pageBtn.dataset.lbPage || "0", 10);
          renderLeaderboardListDrawer(drawer._lbItems || [], targetPage);
          return;
        }
        const focusBtn = e.target.closest("[data-lb-focus-idx]");
        if (focusBtn) {
          e.stopPropagation();
          const idx = parseInt(focusBtn.dataset.lbFocusIdx || "-1", 10);
          const list = drawer._lbItems || [];
          const plaza = typeof window.getActivePapercraftPlaza === "function" ? window.getActivePapercraftPlaza() : null;
          if (plaza && idx >= 0) {
            if (idx < 16) plaza.focusOnDoll(idx);
            else if (list[idx] && typeof plaza.summonAlienVisitor === "function") plaza.summonAlienVisitor(list[idx], idx + 1);
          }
          closeDrawer();
          return;
        }
        const rowBtn = e.target.closest("[data-lb-doll-idx]");
        if (!rowBtn) return;
        const idx = parseInt(rowBtn.dataset.lbDollIdx || "-1", 10);
        if (isTouchDrawerMode()) {
          e.stopPropagation();
          const wasExpanded = rowBtn.classList.contains("is-expanded");
          clearMobileExpandedDetail();
          if (wasExpanded) return;
          const list = drawer._lbItems || [];
          const it = list[idx];
          if (!it) return;
          rowBtn.classList.add("is-expanded");
          const card = document.createElement("div");
          card.className = "lb-dr-detail";
          card.innerHTML = buildResidentInfoHtml(it, idx, true);
          rowBtn.insertAdjacentElement("afterend", card);
          requestAnimationFrame(() => {
            card.scrollIntoView({ behavior: "smooth", block: "nearest" });
          });
          return;
        }
        const list = drawer._lbItems || [];
        const plaza = typeof window.getActivePapercraftPlaza === "function" ? window.getActivePapercraftPlaza() : null;
        if (plaza && idx >= 0) {
          if (idx < 16) plaza.focusOnDoll(idx);
          else if (list[idx] && typeof plaza.summonAlienVisitor === "function") plaza.summonAlienVisitor(list[idx], idx + 1);
        }
        closeDrawer();
      });
    }
  }

  // Smooth one-block-at-a-time wheel snap on the Honor / Town Plaza tab so the whole Town Plaza centers cleanly!
  function initQuizSectionSnap() {
    if (window.__quizSectionSnapBound) return;
    window.__quizSectionSnapBound = true;
    let snapLockUntil = 0;

    const getQuizSnapTarget = () => {
      const quizEl = document.getElementById("quizArea");
      if (!quizEl || quizEl.classList.contains("hidden") || quizEl.classList.contains("focus-mode")) return null;
      if (quizEl.offsetParent === null) return null;
      if (document.querySelector(".pdw-overlay, .modal-backdrop:not(.hidden), .companion-chat-drawer.open")) return null;
      const vh = window.innerHeight;
      const scrollY = window.scrollY;
      const navH = (document.querySelector(".main-nav-sticky")?.offsetHeight || 56) + 12;
      const rect = quizEl.getBoundingClientRect();
      const absTop = rect.top + scrollY;
      const snapY = rect.height <= vh - navH - 8
        ? Math.max(0, Math.round(absTop - navH - (vh - navH - rect.height) / 2))
        : Math.max(0, Math.round(absTop - navH));
      return { quizEl, rect, snapY, vh, scrollY };
    };

    const trySnap = (dir, preventFn) => {
      const info = getQuizSnapTarget();
      if (!info) return;
      const { rect, snapY, vh, scrollY } = info;
      if (snapY < 60) return;
      const now = performance.now();
      if (now < snapLockUntil) {
        if (preventFn) preventFn();
        return;
      }
      if (dir > 0 && scrollY < snapY - 20) {
        if (preventFn) preventFn();
        snapLockUntil = now + 540;
        window.scrollTo({ top: snapY, behavior: "smooth" });
      } else if (dir < 0 && scrollY >= snapY - 24 && scrollY <= snapY + 48 && rect.top >= -30) {
        if (preventFn) preventFn();
        snapLockUntil = now + 540;
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    };

    window.addEventListener("wheel", (e) => {
      if (Math.abs(e.deltaY) < 4 || e.ctrlKey) return;
      if (e.target.closest(".modal-backdrop, .companion-chat-drawer, .lb-list-drawer, select, textarea")) return;
      trySnap(e.deltaY > 0 ? 1 : -1, () => e.preventDefault());
    }, { passive: false, capture: true });

    let tStartY = null;
    let tSkip = false;
    window.addEventListener("touchstart", (e) => {
      // Disable aggressive touch scroll-hijacking on mobile/tablet viewports or interactive/scrollable overlays
      if (window.innerWidth <= 960 || e.touches.length !== 1) {
        tStartY = null;
        tSkip = true;
        return;
      }
      tSkip = Boolean(e.target?.closest?.(".modal-backdrop, .pdw-overlay, .companion-chat-drawer, .lb-list-drawer, select, textarea, input"));
      tStartY = tSkip ? null : e.touches[0].clientY;
    }, { passive: true });
    window.addEventListener("touchend", (e) => {
      if (tSkip || tStartY === null || !e.changedTouches.length) {
        tStartY = null;
        tSkip = false;
        return;
      }
      const dy = tStartY - e.changedTouches[0].clientY;
      tStartY = null;
      if (Math.abs(dy) < 28) return;
      const info = getQuizSnapTarget();
      if (!info || info.rect.height > info.vh * 0.92) return;
      trySnap(dy > 0 ? 1 : -1, null);
    }, { passive: true });
  }

  function initLeaderboardSectionSnap() {
    const syncLbNavHeight = () => {
      const navEl = document.querySelector(".main-nav-sticky");
      const h = navEl && navEl.offsetHeight > 0 ? Math.round(navEl.offsetHeight) : 44;
      document.documentElement.style.setProperty("--lb-nav-h", `${h}px`);
      return h;
    };
    syncLbNavHeight();

    if (window.__lbSectionSnapBound) return;
    window.__lbSectionSnapBound = true;
    window.addEventListener("resize", syncLbNavHeight, { passive: true });
    let snapLockUntil = 0;

    window.addEventListener("wheel", (e) => {
      const tab = document.getElementById("tab-leaderboard");
      if (!tab || !tab.classList.contains("active")) return;
      if (window.innerWidth <= 680) return;
      if (Math.abs(e.deltaY) < 4 || e.ctrlKey) return;
      if (e.target.closest("#leaderboardListDrawer, .plaza-editor-dock")) return;
      if (document.querySelector(".pdw-overlay, .modal-backdrop:not(.hidden), .companion-chat-drawer.open")) return;

      const cards = Array.from(tab.querySelectorAll(":scope > .card")).filter((el) => el.offsetParent !== null);
      if (cards.length < 2) return;

      const vh = window.innerHeight;
      const scrollY = window.scrollY;
      const dir = e.deltaY > 0 ? 1 : -1;
      const navBarH = syncLbNavHeight();
      const usableH = Math.max(320, vh - navBarH);

      const getSnapY = (el, idx) => {
        if (idx === 0 && !el.classList.contains("lb-plaza-card")) return 0;
        const rect = el.getBoundingClientRect();
        const absTop = rect.top + scrollY;
        const h = rect.height;
        if (el.classList.contains("lb-plaza-card")) {
          return Math.max(0, Math.round(absTop - navBarH - 8));
        }
        // Center entire card block neatly inside the visible area BELOW the sticky nav bar!
        if (h <= usableH) {
          return Math.max(0, Math.round(absTop - navBarH - (usableH - h) / 2));
        }
        // Taller than usable area: align card top cleanly 10px below sticky nav so header is never clipped
        return Math.max(0, Math.round(absTop - navBarH - 10));
      };

      const targets = cards.map((el, i) => getSnapY(el, i));

      // Inside .plaza-stage, mouse wheel is ALWAYS reserved for 3D town zoom (never jump page away!)
      if (e.target.closest(".plaza-stage")) {
        return;
      }

      // Find which block we're currently closest to
      let curIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < targets.length; i++) {
        const d = Math.abs(scrollY - targets[i]);
        if (d < bestDist) { bestDist = d; curIdx = i; }
      }

      // Allow natural scrolling inside a tall non-plaza block (e.g. Achievements) when reading its lower half
      const curCard = cards[curIdx];
      const curRect = curCard.getBoundingClientRect();
      if (curRect.height > usableH + 24 && !curCard.querySelector(".plaza-stage")) {
        if (dir > 0 && curRect.bottom > vh + 24) return;
        if (dir < 0 && scrollY > targets[curIdx] + 24) return;
      }

      // If scrolled midway and heading toward curIdx, land on curIdx first instead of skipping over it!
      let nextIdx;
      if (dir > 0 && scrollY < targets[curIdx] - 24) {
        nextIdx = curIdx;
      } else if (dir < 0 && scrollY > targets[curIdx] + 24) {
        nextIdx = curIdx;
      } else {
        nextIdx = Math.max(0, Math.min(targets.length - 1, curIdx + dir));
      }

      const now = performance.now();
      if (now < snapLockUntil) {
        e.preventDefault();
        return;
      }

      // If already at top/bottom boundary, allow native rubberband without locking
      if (nextIdx === curIdx && Math.abs(scrollY - targets[curIdx]) < 16) return;

      e.preventDefault();
      snapLockUntil = now + 520;
      window.scrollTo({ top: targets[nextIdx], behavior: "smooth" });
    }, { passive: false, capture: true });
  }
