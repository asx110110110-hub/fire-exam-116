import { BLUEPRINT_15, DIAGNOSTIC_TAGS, FINE_MATCH_PAIRS, GITHUB_ACTION_YAML, SUBJECT_CONFIG } from "./data/config.js";
import { COACHING_CHAPTERS } from "./data/chapters.js?v=5.1.0";
import { getCombinedEssays, getCombinedQuestions, loadPastExamBanks } from "./data/bankLoader.js?v=5.1.0";
import {
  AutoSaveEngine,
  createDefaultPersistedState,
  decodeSyncPairingPayload,
  encodeSyncPairingPayload,
  isGitHubPagesHost,
  listSnapshots,
  normalizePersistedData,
  saveAutoSnapshot,
  smartMergeStates
} from "./core/storage.js?v=5.1.0";
import { computeTagDiagnostics, getRankInfo } from "./core/scoring.js";
import { gradeEssayLocally, gradeEssayWithGemini } from "./core/ai.js";
import {
  copyTextSafe,
  downloadJsonFile,
  formatDateTimeShort,
  formatMMSS,
  getTodayKey,
  isCorrectAnswer,
  showToast,
  shuffleArray
} from "./core/utils.js";
import { renderHome } from "./ui/home.js?v=5.1.0";
import { renderProgress } from "./ui/progress.js?v=5.1.0";
import { renderCoach } from "./ui/coach.js?v=5.1.0";
import { CORE_70_SUBJECT_VALUE, getFilteredPracticeQs, renderPractice, resolvePracticeIndex } from "./ui/practice.js?v=5.1.0";
import { renderWrong } from "./ui/wrong.js?v=5.1.0";
import { renderEssay } from "./ui/essay.js?v=5.1.0";
import {
  closeModal,
  GAS_QUICK_GUIDE,
  renderAnimationGalleryModal,
  renderLawVaultModal,
  renderSyncModal
} from "./ui/modals.js?v=5.1.0";

function createFineGameRound(size = 8) {
  const count = Math.min(size, FINE_MATCH_PAIRS.length);
  const roundPairs = shuffleArray(FINE_MATCH_PAIRS).slice(0, count);
  return {
    roundSize: count,
    roundPairs,
    matchSelectedAct: null,
    matchedIds: [],
    shuffledFineOrder: shuffleArray(roundPairs)
  };
}

// =========================================================================
// Application State & Runtime Controllers
// =========================================================================
let state = createDefaultPersistedState();

const runtime = {
  tab: "home",
  coach: {
    mode: "list",
    chId: null,
    cardIdx: 0,
    cloakOn: false,
    revealed: {},
    quizQs: [],
    quizIdx: 0,
    quizSelected: null,
    quizScore: 0,
    quizFinished: false,
    aiStyle: "rhyme"
  },
  practiceSelected: null,
  practicePinnedQId: null,
  practiceAiStyle: "rhyme",
  practiceShuffleSeed: (Date.now() % 99991) + 1,
  wrongDrillIds: null,
  tagDrill: null, // { kind: "tag" | "law", label: string, qIds: string[] }
  animStates: {}, // animId -> active step key
  homeAnimId: "anim-ev-battery",
  animGallery: { open: false, animId: "anim-ev-battery", group: "ALL" },
  lawVaultGroup: "ALL",
  game: createFineGameRound(8),
  mockTimerId: null,
  mockReport: null,
  mockPaperYear: 115,
  essayTimerId: null,
  essayRunning: false,
  essayGrading: false,
  essaySubjectFilter: "ALL",
  essayDraftSaveTimer: null,
  essayPhoto: null, // { dataUrl, mimeType, base64, name }
  authUser: null,
  authPopupFallback: null,
  firebaseMod: null,
  unsubCloud: null,
  authInitPromise: null
};

function getAllChapters() {
  return [...COACHING_CHAPTERS, ...(state.customChapters || [])];
}

function getAllQuestions() {
  return getCombinedQuestions(state.customQuestions);
}

function getAllEssays() {
  return getCombinedEssays();
}

function bumpDailyLog(field) {
  const key = getTodayKey();
  if (!state.studyLogs[key]) state.studyLogs[key] = { answers: 0, cardsRead: 0, essays: 0 };
  state.studyLogs[key][field] = (state.studyLogs[key][field] || 0) + 1;
  if (state.lastStudyDate !== key) {
    state.streakDays = (state.streakDays || 1) + 1;
    state.lastStudyDate = key;
  }
}

function setLastActivity(label) {
  state.readingSession.lastTab = runtime.tab;
  state.readingSession.lastActivityLabel = label;
  state.readingSession.lastActivityAt = new Date().toISOString();
}

function restoreCoachFromState() {
  const savedCoach = state.readingSession?.coach;
  if (savedCoach) {
    runtime.coach.chId = savedCoach.chId || null;
    runtime.coach.cardIdx = savedCoach.cardIdx || 0;
    runtime.coach.cloakOn = Boolean(savedCoach.cloakOn);
    runtime.coach.revealed = savedCoach.revealed || {};
  }
}

const FOCUS_PROTECTED_IDS = new Set([
  "essay-draft-box",
  "practice-search-input",
  "law-search-input",
  "sync-endpoint-input",
  "sync-key-input",
  "gemini-key-input"
]);

// =========================================================================
// Real-Time Auto-Save & Cross-Device Cloud Sync Engine
// =========================================================================
const autoSave = new AutoSaveEngine(
  () => state,
  (snap) => {
    const dot = document.getElementById("sync-status-dot");
    const txt = document.getElementById("sync-status-text");
    const meta = document.getElementById("sync-status-meta");
    if (dot) dot.className = `sync-dot ${snap.dot}`;
    if (txt) txt.textContent = snap.text;
    if (meta) meta.textContent = snap.meta;
  },
  {
    onBeforeFlush: () => {
      if (runtime.essayDraftSaveTimer) {
        clearTimeout(runtime.essayDraftSaveTimer);
        runtime.essayDraftSaveTimer = null;
        const { topic, rec } = getOrInitEssayDraft(state.readingSession.essaySelectedId);
        const box = document.getElementById("essay-draft-box");
        if (box) rec.draft = box.value;
        const nowIso = new Date().toISOString();
        rec.updatedAt = nowIso;
        state.updatedAt = nowIso;
        state.revision = (state.revision || 0) + 1;
        setLastActivity(`✍️ 申論草稿：${topic.id}（${(rec.draft || "").length}字）`);
      }
    },
    onRemoteMerge: (mergedState) => {
      state = mergedState;
      restoreCoachFromState();
      updateHeaderAndNav();
      const activeId = document.activeElement?.id || "";
      if (!FOCUS_PROTECTED_IDS.has(activeId)) {
        render();
      }
    }
  }
);

function persist(reason, opts) {
  autoSave.saveNow(reason, opts);
  updateHeaderAndNav();
}

function syncCoachSessionToState() {
  state.readingSession.coach = {
    mode: runtime.coach.mode === "quiz" ? "study" : runtime.coach.mode,
    chId: runtime.coach.chId,
    cardIdx: runtime.coach.cardIdx,
    cloakOn: runtime.coach.cloakOn,
    revealed: runtime.coach.revealed
  };
}

function markCardRead(chId, cardIdx) {
  const ch = getAllChapters().find((c) => c.id === chId);
  if (!ch) return;
  const p = state.coachProgress[chId] || {
    views: 0,
    cardsRead: [],
    bestScore: 0,
    bestTotal: 5,
    stars: 0,
    lastReadAt: null
  };
  if (!p.cardsRead.includes(cardIdx)) {
    p.cardsRead.push(cardIdx);
    p.cardsRead.sort((a, b) => a - b);
    bumpDailyLog("cardsRead");
  }
  p.lastReadAt = new Date().toISOString();
  state.coachProgress[chId] = p;
  setLastActivity(`📖 ${ch.num} ${ch.title}（圖卡 ${cardIdx + 1}/${ch.cards.length}）`);
}

function recordAnswer(q, chosen) {
  const isCorrect = isCorrectAnswer(q, chosen);
  const nowIso = new Date().toISOString();
  const existing = state.answeredMap[q.q_id];
  const prev = existing
    ? { ...existing }
    : { correctCount: 0, wrongCount: 0, firstCorrect: isCorrect, lastCorrect: false };
  if (typeof prev.firstCorrect !== "boolean") {
    prev.firstCorrect = (prev.wrongCount || 0) === 0 && (prev.correctCount || 0) > 0;
  }
  if (!state.clearedWrongMap) state.clearedWrongMap = {};
  if (isCorrect) {
    prev.correctCount++;
    prev.lastCorrect = true;
    state.xp += 15;
    if (state.wrongMap[q.q_id]) {
      state.wrongMap[q.q_id].streakToClear = (state.wrongMap[q.q_id].streakToClear || 0) + 1;
      state.wrongMap[q.q_id].updatedAt = nowIso;
      if (state.wrongMap[q.q_id].streakToClear >= 3) {
        delete state.wrongMap[q.q_id];
        state.clearedWrongMap[q.q_id] = nowIso;
        showToast("🧯 殘火處理完畢！該錯題已連對3次移出錯題庫！");
      }
    }
  } else {
    prev.wrongCount++;
    prev.lastCorrect = false;
    state.xp += 5;
    state.wrongMap[q.q_id] = {
      tag: state.wrongMap[q.q_id]?.tag || "📜 母法條文不熟",
      streakToClear: 0,
      addedAt: state.wrongMap[q.q_id]?.addedAt || nowIso,
      updatedAt: nowIso
    };
  }
  prev.lastAnsweredAt = nowIso;
  state.answeredMap[q.q_id] = prev;
  bumpDailyLog("answers");
  setLastActivity(`🎴 刷題：${q.q_id}（${q.subject.slice(0, 6)}）`);
  persist(`作答 ${q.q_id}`);
  return isCorrect;
}

// =========================================================================
// Header, Nav, Render Pipeline
// =========================================================================
function updateHeaderAndNav() {
  const r = getRankInfo(state.xp);
  const rankEl = document.getElementById("header-rank-line");
  if (rankEl) rankEl.textContent = `${r.title} • Lv.${r.lv} • ${state.xp} XP`;

  const wrongCount = Object.keys(state.wrongMap).length;
  const badge = document.getElementById("nav-wrong-badge");
  if (badge) {
    if (wrongCount > 0) {
      badge.textContent = String(wrongCount);
      badge.classList.remove("hidden");
    } else {
      badge.classList.add("hidden");
    }
  }

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.id === `nav-${runtime.tab}`);
  });
}

function render() {
  const container = document.getElementById("app-content");
  if (!container) return;
  const ctx = {
    state,
    runtime,
    autoSave,
    allQuestions: getAllQuestions(),
    allChapters: getAllChapters(),
    allEssays: getAllEssays()
  };

  if (runtime.tab === "home") renderHome(container, ctx);
  else if (runtime.tab === "progress") renderProgress(container, ctx);
  else if (runtime.tab === "coach") renderCoach(container, ctx);
  else if (runtime.tab === "practice") renderPractice(container, ctx);
  else if (runtime.tab === "wrong") renderWrong(container, ctx);
  else if (runtime.tab === "essay") renderEssay(container, ctx);

  updateHeaderAndNav();
}

function clearPracticeCardState() {
  runtime.practiceSelected = null;
  runtime.practicePinnedQId = null;
}

function switchTab(tab, subMode) {
  runtime.tab = tab;
  state.readingSession.lastTab = tab;
  if (tab !== "practice" || (subMode && subMode !== "card")) {
    clearPracticeCardState();
  }
  if (tab === "practice" && subMode) {
    state.readingSession.practice.mode = subMode;
    if (subMode !== "card") {
      runtime.wrongDrillIds = null;
      runtime.tagDrill = null;
    }
  }
  if (tab === "coach" && subMode === "list") {
    runtime.coach.mode = "list";
    syncCoachSessionToState();
  }
  persist(`切換分頁 ${tab}`);
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// =========================================================================
// Mock Exam Timer & Submit
// =========================================================================
function ensureMockTimer() {
  if (runtime.mockTimerId) clearInterval(runtime.mockTimerId);
  if (!state.mockSession || !state.mockSession.active) return;

  let tickCount = 0;
  runtime.mockTimerId = setInterval(() => {
    if (!state.mockSession || !state.mockSession.active) {
      clearInterval(runtime.mockTimerId);
      runtime.mockTimerId = null;
      return;
    }
    state.mockSession.secondsLeft = Math.max(0, state.mockSession.secondsLeft - 1);
    const el = document.getElementById("mock-timer-text");
    if (el) el.textContent = formatMMSS(state.mockSession.secondsLeft);

    tickCount++;
    if (tickCount % 5 === 0) {
      autoSave.writeLocalSync(state);
    }
    if (state.mockSession.secondsLeft <= 0) {
      submitMockExam();
    }
  }, 1000);
}

function submitMockExam() {
  if (runtime.mockTimerId) {
    clearInterval(runtime.mockTimerId);
    runtime.mockTimerId = null;
  }
  const ms = state.mockSession;
  if (!ms) return;
  const allQs = getAllQuestions();
  const qs = ms.qIds.map((id) => allQs.find((x) => x.q_id === id)).filter(Boolean);
  let correct = 0;
  qs.forEach((q, i) => {
    const ans = ms.answers[i];
    if (ans) {
      if (recordAnswer(q, ans)) correct++;
    } else {
      const nowIso = new Date().toISOString();
      state.wrongMap[q.q_id] = { tag: "⏱️ 模考未作答", streakToClear: 0, addedAt: nowIso, updatedAt: nowIso };
    }
  });
  const score = Math.round((correct / Math.max(1, qs.length)) * 100);
  const used = formatMMSS((ms.totalSec || 0) - (ms.secondsLeft || 0));

  if (ms.pastExamKey) {
    state.pastExamDone[ms.pastExamKey] = true;
  }

  runtime.mockReport = {
    title: ms.title || "全真模擬考",
    pastExamKey: ms.pastExamKey || null,
    shuffleOptions: Boolean(ms.shuffleOptions),
    optionSeed: Number(ms.optionSeed || 1),
    score,
    correct,
    total: qs.length,
    usedTime: used,
    qs,
    answers: { ...ms.answers },
    reviewIdx: 0
  };
  state.mockSession = null;
  persist("模擬考交卷結算", { forceSnapshot: true, immediateCloud: true });
  render();
}

// =========================================================================
// Essay Draft Helper
// =========================================================================
function getOrInitEssayDraft(topicId) {
  const allEssays = getAllEssays();
  const topic = allEssays.find((t) => t.id === topicId) || allEssays[0];
  if (!state.essayDrafts[topic.id]) {
    state.essayDrafts[topic.id] = {
      draft: "",
      checkedBlocks: {},
      timerSec: topic.subjectId === "chinese" ? 3000 : 1500,
      aiResult: null,
      bestScore: 0,
      updatedAt: null
    };
  }
  return { topic, rec: state.essayDrafts[topic.id] };
}

function stopEssayTimer() {
  if (runtime.essayTimerId) {
    clearInterval(runtime.essayTimerId);
    runtime.essayTimerId = null;
  }
  runtime.essayRunning = false;
}

// =========================================================================
// Delegated Event Handlers (Zero inline onclicks, zero textarea focus loss)
// =========================================================================
document.addEventListener("click", async (e) => {
  const target = e.target.closest("[data-action]");
  if (!target) return;
  const action = target.dataset.action;

  if (action === "modal-backdrop") {
    if (e.target === target) {
      runtime.animGallery.open = false;
      closeModal();
    }
    return;
  }
  if (action === "close-modal") {
    runtime.animGallery.open = false;
    closeModal();
    return;
  }
  if (action === "switch-tab") {
    switchTab(target.dataset.tab, target.dataset.submode);
    return;
  }
  if (action === "resume-last") {
    if (state.mockSession && state.mockSession.active) {
      switchTab("practice", "mock");
      ensureMockTimer();
      return;
    }
    const savedCoach = state.readingSession.coach;
    if (savedCoach && savedCoach.chId && state.readingSession.lastActivityLabel.startsWith("📖")) {
      runtime.tab = "coach";
      runtime.coach.mode = "study";
      runtime.coach.chId = savedCoach.chId;
      runtime.coach.cardIdx = savedCoach.cardIdx || 0;
      runtime.coach.cloakOn = Boolean(savedCoach.cloakOn);
      runtime.coach.revealed = savedCoach.revealed || {};
      render();
      return;
    }
    switchTab(state.readingSession.lastTab || "practice");
    return;
  }

  // --- Progress Actions ---
  if (action === "set-gauge-mode") {
    state.progressGaugeMode = target.dataset.mode;
    persist("切換儀表板模式");
    render();
    return;
  }
  if (action === "set-daily-mins") {
    state.dailyMinutes = Number(target.dataset.mins) || 45;
    persist("調整每日讀書時間");
    render();
    return;
  }
  if (action === "add-paper") {
    const subj = target.dataset.subj;
    const delta = Number(target.dataset.delta) || 0;
    state.paperCounts[subj] = Math.max(0, Number(state.paperCounts[subj] || 0) + delta);
    persist(`更新紙本題數 ${subj}`);
    render();
    return;
  }
  if (action === "toggle-blueprint") {
    const id = target.dataset.bpid;
    state.blueprintDone[id] = !state.blueprintDone[id];
    persist(`勾選藍圖 ${id}`);
    render();
    return;
  }
  if (action === "sync-blueprint") {
    BLUEPRINT_15.forEach((bp) => {
      if (bp.coachId && (state.coachProgress[bp.coachId]?.bestScore || 0) >= 3) {
        state.blueprintDone[bp.id] = true;
      }
    });
    persist("同步陪跑章節到藍圖");
    showToast("⚡ 已將陪跑達標章節同步至藍圖並即時存檔！");
    render();
    return;
  }
  if (action === "toggle-past") {
    const key = target.dataset.key;
    state.pastExamDone[key] = !state.pastExamDone[key];
    persist(`歷屆打卡 ${key}`);
    render();
    return;
  }

  // --- Coach Actions ---
  if (action === "open-coach-ch" || action === "gallery-open-coach") {
    if (runtime.animGallery.open) {
      runtime.animGallery.open = false;
      closeModal();
    }
    const chId = target.dataset.chid;
    runtime.tab = "coach";
    const savedC = state.readingSession.coach;
    const resumeIdx = savedC && savedC.chId === chId ? (savedC.cardIdx || 0) : 0;
    runtime.coach = {
      ...runtime.coach,
      mode: "study",
      chId,
      cardIdx: resumeIdx,
      cloakOn: savedC && savedC.chId === chId ? Boolean(savedC.cloakOn) : false,
      revealed: savedC && savedC.chId === chId ? { ...(savedC.revealed || {}) } : {}
    };
    const p = state.coachProgress[chId] || { views: 0, cardsRead: [], bestScore: 0, bestTotal: 5, stars: 0 };
    p.views = (p.views || 0) + 1;
    state.coachProgress[chId] = p;
    markCardRead(chId, resumeIdx);
    syncCoachSessionToState();
    persist(`閱讀 ${chId} 圖卡 ${resumeIdx + 1}`);
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  if (action === "coach-return-cards") {
    runtime.coach.mode = "study";
    syncCoachSessionToState();
    persist("返回陪跑圖卡");
    render();
    return;
  }
  if (action === "coach-filter-subj") {
    runtime.coach.subjectFilter = target.dataset.subj || "ALL";
    render();
    return;
  }
  if (action === "coach-back-list") {
    runtime.coach.mode = "list";
    syncCoachSessionToState();
    persist("返回陪跑列表");
    render();
    return;
  }
  if (action === "coach-set-card") {
    const idx = Number(target.dataset.idx) || 0;
    runtime.coach.cardIdx = idx;
    markCardRead(runtime.coach.chId, idx);
    syncCoachSessionToState();
    persist(`閱讀 ${runtime.coach.chId} 圖卡 ${idx + 1}`);
    render();
    return;
  }
  if (action === "coach-toggle-cloak") {
    runtime.coach.cloakOn = !runtime.coach.cloakOn;
    runtime.coach.revealed = {};
    syncCoachSessionToState();
    persist("切換重點遮蔽");
    render();
    return;
  }
  if (action === "toggle-cloak-token") {
    const tok = target.dataset.token;
    runtime.coach.revealed[tok] = !runtime.coach.revealed[tok];
    syncCoachSessionToState();
    persist("遮蔽挖空作答");
    render();
    return;
  }
  if (action === "coach-reveal-all") {
    const reveal = target.dataset.val === "1";
    const ch = getAllChapters().find((c) => c.id === runtime.coach.chId);
    runtime.coach.revealed = {};
    if (reveal && ch) {
      const card = ch.cards[runtime.coach.cardIdx];
      card.points.forEach((pt, pi) => {
        let ti = 0;
        pt.replace(/\{\{(.+?)\}\}/g, () => {
          runtime.coach.revealed[`c${runtime.coach.cardIdx}p${pi}-${ti++}`] = true;
        });
      });
    }
    syncCoachSessionToState();
    persist(reveal ? "全部揭曉圖卡" : "全部重蓋圖卡");
    render();
    return;
  }
  if (action === "coach-start-quiz") {
    const count = Number(target.dataset.count) || 5;
    const chId = runtime.coach.chId;
    const ch = COACHING_CHAPTERS.find((c) => c.id === chId);
    const validPool = getAllQuestions().filter((q) => q.legal_status !== "OUT_OF_SCOPE_116");
    let qs = validPool.filter((q) => q.chapterId === chId);
    if (qs.length < count && ch?.quizFilter) {
      const { subject, keywords, idIncludes } = ch.quizFilter;
      const matched = validPool.filter((q) => {
        if (subject && q.subject !== subject) return false;
        if (idIncludes && !q.q_id.includes(idIncludes)) return false;
        if (Array.isArray(keywords) && keywords.length > 0) {
          const blob = `${q.stem} ${Object.values(q.options || {}).join(" ")} ${q.card_explanation?.one_liner || ""}`;
          return keywords.some((kw) => blob.includes(kw));
        }
        return true;
      });
      const seen = new Set(qs.map((q) => q.q_id));
      for (const m of matched) {
        if (!seen.has(m.q_id)) {
          seen.add(m.q_id);
          qs.push(m);
        }
      }
      if (qs.length < count && subject) {
        for (const m of validPool.filter((q) => q.subject === subject)) {
          if (!seen.has(m.q_id)) {
            seen.add(m.q_id);
            qs.push(m);
          }
        }
      }
    }
    if (qs.length === 0) qs = validPool;
    runtime.coach.mode = "quiz";
    runtime.coach.quizQs = shuffleArray(qs).slice(0, Math.min(count, qs.length));
    runtime.coach.quizIdx = 0;
    runtime.coach.quizSelected = null;
    runtime.coach.quizScore = 0;
    runtime.coach.quizFinished = false;
    render();
    return;
  }
  if (action === "coach-pick") {
    if (runtime.coach.quizSelected) return;
    const q = runtime.coach.quizQs[runtime.coach.quizIdx];
    runtime.coach.quizSelected = target.dataset.opt;
    if (recordAnswer(q, target.dataset.opt)) runtime.coach.quizScore++;
    render();
    return;
  }
  if (action === "coach-ai-style") {
    runtime.coach.aiStyle = target.dataset.style;
    render();
    return;
  }
  if (action === "coach-next") {
    const cv = runtime.coach;
    if (cv.quizIdx + 1 < cv.quizQs.length) {
      cv.quizIdx++;
      cv.quizSelected = null;
    } else {
      cv.quizFinished = true;
      const p = state.coachProgress[cv.chId] || { views: 1, cardsRead: [], bestScore: 0, bestTotal: cv.quizQs.length, stars: 0 };
      if (cv.quizScore >= p.bestScore) {
        p.bestScore = cv.quizScore;
        p.bestTotal = cv.quizQs.length;
      }
      const ratio = cv.quizScore / Math.max(1, cv.quizQs.length);
      p.stars = Math.max(p.stars || 0, ratio >= 0.9 ? 3 : ratio >= 0.7 ? 2 : ratio >= 0.5 ? 1 : 0);
      state.coachProgress[cv.chId] = p;
      if (ratio >= 0.8) {
        BLUEPRINT_15.filter((b) => b.coachId === cv.chId).forEach((b) => {
          state.blueprintDone[b.id] = true;
        });
      }
      persist(`完成 ${cv.chId} 快考`, { forceSnapshot: true, immediateCloud: true });
    }
    render();
    return;
  }

  // --- Practice Actions ---
  if (action === "practice-mode") {
    state.readingSession.practice.mode = target.dataset.mode;
    if (target.dataset.mode !== "card") {
      runtime.wrongDrillIds = null;
      runtime.tagDrill = null;
      clearPracticeCardState();
    }
    persist(`刷題模式 ${target.dataset.mode}`);
    render();
    return;
  }
  if (action === "practice-filter") {
    state.readingSession.practice.filter = target.dataset.filter;
    state.readingSession.practice.currentQId = null;
    clearPracticeCardState();
    persist("篩選題庫");
    render();
    return;
  }
  if (action === "practice-tag") {
    state.readingSession.practice.tag = target.dataset.tag || "ALL";
    state.readingSession.practice.currentQId = null;
    clearPracticeCardState();
    persist(`考點標籤 ${state.readingSession.practice.tag}`);
    render();
    return;
  }
  if (action === "practice-year") {
    state.readingSession.practice.year = target.dataset.year;
    state.readingSession.practice.currentQId = null;
    clearPracticeCardState();
    persist(`切換年度 ${target.dataset.year}`);
    render();
    return;
  }
  if (action === "practice-toggle-unanswered") {
    state.readingSession.practice.unansweredOnly = !state.readingSession.practice.unansweredOnly;
    state.readingSession.practice.currentQId = null;
    clearPracticeCardState();
    persist("切換僅看未寫");
    render();
    return;
  }
  if (action === "practice-toggle-scope") {
    const hasOutScope = getAllQuestions().some((q) => q.legal_status === "OUT_OF_SCOPE_116");
    if (!hasOutScope) {
      state.readingSession.practice.hideOutScope = true;
      showToast("✅ 全題庫已剔除舊制爆竹煙火題，100% 均為 116 四等有效範圍！");
      return;
    }
    state.readingSession.practice.hideOutScope = !state.readingSession.practice.hideOutScope;
    state.readingSession.practice.currentQId = null;
    clearPracticeCardState();
    persist("切換非116範圍顯示");
    render();
    return;
  }
  if (action === "practice-reset-filters") {
    const pr = state.readingSession.practice;
    pr.filter = "ALL";
    pr.year = "ALL";
    pr.tag = "ALL";
    pr.searchQuery = "";
    pr.unansweredOnly = false;
    pr.lawOnlyInLawEng = false;
    pr.currentQId = null;
    clearPracticeCardState();
    showToast("🔄 已重設刷題篩選條件");
    persist("重設刷題篩選");
    render();
    return;
  }
  if (action === "practice-toggle-shuffle") {
    const pr = state.readingSession.practice;
    const next = !pr.shuffleMode;
    pr.shuffleMode = next;
    if (next) {
      const nextSeed = ((Number(pr.shuffleSeed || runtime.practiceShuffleSeed || 1) + 7919) % 999983) + 1;
      pr.shuffleSeed = nextSeed;
      runtime.practiceShuffleSeed = nextSeed;
    }
    pr.currentQId = null;
    clearPracticeCardState();
    showToast(next ? "🔀 已開啟隨機題序（題目順序已打亂）" : "📋 已恢復預設題號順序");
    persist(next ? "開啟隨機題序" : "關閉隨機題序");
    render();
    return;
  }
  if (action === "practice-toggle-opt-shuffle") {
    const pr = state.readingSession.practice;
    const next = !pr.shuffleOptions;
    pr.shuffleOptions = next;
    if (next && !pr.shuffleSeed) {
      const nextSeed = (Date.now() % 99991) + 1;
      pr.shuffleSeed = nextSeed;
      runtime.practiceShuffleSeed = nextSeed;
    }
    showToast(next ? "🎲 已開啟選項隨機（防背 ABCD 位置）" : "📋 已恢復原卷 A/B/C/D 選項順序");
    persist(next ? "開啟選項隨機" : "關閉選項隨機");
    render();
    return;
  }
  if (action === "practice-reshuffle") {
    const pr = state.readingSession.practice;
    const nextSeed = ((Number(pr.shuffleSeed || runtime.practiceShuffleSeed || 1) + 7919) % 999983) + 1;
    pr.shuffleSeed = nextSeed;
    runtime.practiceShuffleSeed = nextSeed;
    pr.currentQId = null;
    clearPracticeCardState();
    showToast("🔄 已換一批新順序（題序與選項已重新洗牌）！");
    persist("重洗題序與選項");
    render();
    return;
  }
  if (action === "practice-toggle-law-only") {
    const next = !state.readingSession.practice.lawOnlyInLawEng;
    state.readingSession.practice.lawOnlyInLawEng = next;
    state.readingSession.practice.currentQId = null;
    clearPracticeCardState();
    showToast(next ? "⚖️ 法英已切換為「只刷憲法與法緒法條」（略過英文）" : "📚 法英恢復顯示法條＋英文全題庫");
    persist("切換法英只刷法條");
    render();
    return;
  }
  if (action === "quick-drill-core70") {
    runtime.wrongDrillIds = null;
    runtime.tagDrill = null;
    clearPracticeCardState();
    const pr = state.readingSession.practice;
    const nextSeed = ((Number(pr.shuffleSeed || runtime.practiceShuffleSeed || 1) + 7919) % 999983) + 1;
    pr.shuffleSeed = nextSeed;
    runtime.practiceShuffleSeed = nextSeed;
    pr.mode = "card";
    pr.subject = CORE_70_SUBJECT_VALUE;
    pr.year = "ALL";
    pr.filter = "ALL";
    pr.tag = "ALL";
    pr.searchQuery = "";
    pr.hideOutScope = true;
    pr.shuffleMode = true;
    pr.shuffleOptions = true;
    const hasUnansweredCore = getAllQuestions().some(
      (q) =>
        q.legal_status !== "OUT_OF_SCOPE_116" &&
        (q.subject === "消防與災害防救法規概要" || q.subject === "火災學概要") &&
        !state.answeredMap[q.q_id]
    );
    pr.unansweredOnly = hasUnansweredCore;
    pr.currentQId = null;
    showToast(hasUnansweredCore ? "🎯 已啟動兩大主科(70%)未寫題隨機特訓（題序＋選項隨機）！" : "🎉 兩大主科全數刷過！啟動隨機總複習！");
    switchTab("practice", "card");
    return;
  }
  if (action === "quick-drill-law-only") {
    runtime.wrongDrillIds = null;
    runtime.tagDrill = null;
    clearPracticeCardState();
    const pr = state.readingSession.practice;
    pr.mode = "card";
    pr.subject = "法學知識與英文";
    pr.lawOnlyInLawEng = true;
    pr.year = "ALL";
    pr.filter = "ALL";
    pr.tag = "ALL";
    pr.searchQuery = "";
    pr.unansweredOnly = false;
    pr.currentQId = null;
    showToast("⚖️ 已鎖定法學知識純法條題庫（自動略過英文題）！");
    switchTab("practice", "card");
    return;
  }
  if (action === "drill-tag") {
    const tagId = target.dataset.tag;
    const drillMode = target.dataset.mode || "all";
    const diag = computeTagDiagnostics(state, getAllQuestions());
    const row = diag.all.find((r) => r.id === tagId);
    const ids = row ? (drillMode === "weak" ? row.weakQIds : row.qIds) : [];
    if (!row || ids.length === 0) {
      showToast("⚠️ 該考點目前尚無符合題目", true);
      return;
    }
    runtime.wrongDrillIds = null;
    runtime.tagDrill = {
      kind: "tag",
      label: `${row.icon} ${row.label}${drillMode === "weak" ? "（弱點優先）" : ""}`,
      qIds: ids
    };
    state.readingSession.practice.mode = "card";
    state.readingSession.practice.currentQId = ids[0];
    clearPracticeCardState();
    switchTab("practice", "card");
    return;
  }
  if (action === "drill-law") {
    const lawId = target.dataset.lawid;
    const label = target.dataset.label || lawId;
    const ids = getAllQuestions()
      .filter((q) => q.legal_status !== "OUT_OF_SCOPE_116" && Array.isArray(q.law_ref_ids) && q.law_ref_ids.includes(lawId))
      .map((q) => q.q_id);
    if (ids.length === 0) {
      showToast("⚠️ 本條文在 111–116 選擇題庫尚無直接對應題", true);
      return;
    }
    closeModal();
    runtime.wrongDrillIds = null;
    runtime.tagDrill = {
      kind: "law",
      label: `⚖️ ${label}`,
      qIds: ids
    };
    state.readingSession.practice.mode = "card";
    state.readingSession.practice.currentQId = ids[0];
    clearPracticeCardState();
    switchTab("practice", "card");
    return;
  }
  if (action === "exit-tag-drill") {
    runtime.tagDrill = null;
    clearPracticeCardState();
    render();
    return;
  }
  if (action === "anim-step") {
    const animId = target.dataset.animid;
    const step = target.dataset.step;
    if (animId && step) {
      runtime.animStates[animId] = step;
      render();
      if (runtime.animGallery.open) {
        renderAnimationGalleryModal(runtime.animGallery.animId, runtime.animStates, runtime.animGallery.group);
      }
    }
    return;
  }
  if (action === "home-anim-pick") {
    const animId = target.dataset.animid;
    if (animId) {
      runtime.homeAnimId = animId;
      render();
    }
    return;
  }
  if (action === "practice-pick") {
    if (runtime.practiceSelected) return;
    const allQs = getAllQuestions();
    const list = getFilteredPracticeQs(state, runtime, allQs);
    const clickedQId = target.dataset.qid || state.readingSession.practice.currentQId;
    let q = clickedQId
      ? (list.find((x) => x.q_id === clickedQId) || allQs.find((x) => x.q_id === clickedQId))
      : null;
    if (!q) {
      const idx = resolvePracticeIndex(list, state, runtime);
      q = idx >= 0 ? list[idx] : list[0];
    }
    if (!q) return;
    state.readingSession.practice.currentQId = q.q_id;
    runtime.practicePinnedQId = q.q_id;
    runtime.practiceSelected = target.dataset.opt;
    recordAnswer(q, target.dataset.opt);
    render();
    return;
  }
  if (action === "practice-prev" || action === "practice-next") {
    const pr = state.readingSession.practice;
    const list = getFilteredPracticeQs(state, runtime, getAllQuestions());
    if (list.length === 0) return;
    const idx = resolvePracticeIndex(list, state, runtime);
    const curQ = list[idx >= 0 ? idx : 0];
    const pinnedWasOnlyRemaining =
      Boolean(pr.unansweredOnly) &&
      Boolean(runtime.practicePinnedQId) &&
      list.length === 1 &&
      curQ &&
      curQ.q_id === runtime.practicePinnedQId;
    if (pinnedWasOnlyRemaining) {
      clearPracticeCardState();
      pr.currentQId = null;
      showToast("🎉 太棒了！本篩選條件的未寫題已全部刷完！");
      persist("完成本組未寫題");
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const nextIdx = action === "practice-next"
      ? (idx + 1) % list.length
      : (idx - 1 + list.length) % list.length;
    const nextQ = list[nextIdx];
    clearPracticeCardState();
    pr.currentQId = nextQ.q_id;
    setLastActivity(`🎴 瀏覽題目：${nextQ.q_id}`);
    persist(`切換題目 ${nextQ.q_id}`);
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  if (action === "practice-random-jump") {
    const pr = state.readingSession.practice;
    const list = getFilteredPracticeQs(state, runtime, getAllQuestions());
    if (list.length <= 1) return;
    const curIdx = resolvePracticeIndex(list, state, runtime);
    const curId = curIdx >= 0 ? list[curIdx].q_id : null;
    const candidates = list.filter((x) => x.q_id !== curId);
    const unansweredCandidates = candidates.filter((x) => !state.answeredMap[x.q_id]);
    const pool = unansweredCandidates.length > 0 ? unansweredCandidates : candidates;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    if (!picked) return;
    clearPracticeCardState();
    pr.currentQId = picked.q_id;
    setLastActivity(`🎲 隨機跳題：${picked.q_id}`);
    persist(`隨機跳題 ${picked.q_id}`);
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  if (action === "practice-ai-style") {
    runtime.practiceAiStyle = target.dataset.style;
    render();
    return;
  }
  if (action === "exit-wrong-drill") {
    runtime.wrongDrillIds = null;
    clearPracticeCardState();
    render();
    return;
  }

  // --- Fine Match Game ---
  if (action === "game-restart") {
    const sz = Number(target.dataset.size) || runtime.game.roundSize || 8;
    runtime.game = createFineGameRound(sz);
    render();
    return;
  }
  if (action === "game-pick-act") {
    const id = target.dataset.id;
    if (runtime.game.matchedIds.includes(id)) return;
    runtime.game.matchSelectedAct = id;
    render();
    return;
  }
  if (action === "game-pick-fine") {
    const id = target.dataset.id;
    if (!runtime.game.matchSelectedAct || runtime.game.matchedIds.includes(id)) return;
    if (runtime.game.matchSelectedAct === id) {
      runtime.game.matchedIds.push(id);
      runtime.game.matchSelectedAct = null;
      state.xp += 20;
      bumpDailyLog("answers");
      persist("罰鍰配對成功");
      showToast("✅ 配對成功！+20 XP（已即時存檔）");
    } else {
      showToast("❌ 金額不對！再對照現行母法！", true);
    }
    render();
    return;
  }

  // --- Mock Exam ---
  if (action === "mock-select-year") {
    runtime.mockPaperYear = Number(target.dataset.year) || 115;
    render();
    return;
  }
  if (action === "mock-start-paper") {
    const year = Number(target.dataset.year) || 115;
    const subjId = target.dataset.subjid;
    const subfilter = target.dataset.subfilter || "";
    const subj = SUBJECT_CONFIG.find((s) => s.id === subjId);
    if (!subj) return;
    let qs = getAllQuestions()
      .filter((q) => q.is_past_exam && Number(q.exam_year) === year && q.subject === subj.name && q.legal_status !== "OUT_OF_SCOPE_116");
    if (subfilter === "law") qs = qs.filter((q) => q.q_id.includes("-L"));
    else if (subfilter === "eng") qs = qs.filter((q) => q.q_id.includes("-E"));
    qs = qs.sort((a, b) => (a.q_num || 0) - (b.q_num || 0));
    if (qs.length === 0) {
      showToast("⚠️ 該份原卷尚無題目", true);
      return;
    }
    const mins = qs.length >= 40 ? 60 : qs.length >= 20 ? 30 : 15;
    const subLabel = subfilter === "law" ? "法學知識分卷" : subfilter === "eng" ? "英文分卷" : subj.short;
    const title = `${year}年 ${subLabel} 原卷`;
    runtime.mockReport = null;
    state.mockSession = {
      active: true,
      title,
      pastExamKey: `${year}-${subj.id}`,
      shuffleOptions: Boolean(state.readingSession.practice.shuffleOptions),
      optionSeed: (Date.now() % 999983) + 1,
      qIds: qs.map((q) => q.q_id),
      idx: 0,
      answers: {},
      flagged: {},
      secondsLeft: mins * 60,
      totalSec: mins * 60,
      startedAt: new Date().toISOString()
    };
    setLastActivity(`⏱️ ${title}（${qs.length}題）`);
    persist(`開始 ${title}`);
    ensureMockTimer();
    render();
    return;
  }
  if (action === "mock-start-core") {
    const subjId = target.dataset.subjid || "fire_law";
    const count = Number(target.dataset.count) || 25;
    const mins = Number(target.dataset.mins) || 30;
    const valid = getAllQuestions().filter((q) => q.legal_status !== "OUT_OF_SCOPE_116");
    const pickPrioritized = (pool, n) => {
      const unanswered = shuffleArray(pool.filter((q) => !state.answeredMap[q.q_id]));
      const wrongOrWeak = shuffleArray(pool.filter((q) => state.answeredMap[q.q_id] && (state.wrongMap[q.q_id] || !state.answeredMap[q.q_id].lastCorrect)));
      const mastered = shuffleArray(pool.filter((q) => state.answeredMap[q.q_id] && !state.wrongMap[q.q_id] && state.answeredMap[q.q_id].lastCorrect));
      return [...unanswered, ...wrongOrWeak, ...mastered].slice(0, Math.min(n, pool.length));
    };
    let qs = [];
    let title = "116 兩大主科實戰模考";
    if (subjId === "core_both") {
      const half = Math.floor(count / 2);
      const flPool = valid.filter((q) => q.subject === "消防與災害防救法規概要");
      const fsPool = valid.filter((q) => q.subject === "火災學概要");
      qs = [...pickPrioritized(flPool, half), ...pickPrioritized(fsPool, count - half)];
      title = `116 兩大主科綜合 ${qs.length} 題模考`;
    } else {
      const subj = SUBJECT_CONFIG.find((s) => s.id === subjId);
      const pool = valid.filter((q) => q.subject === (subj ? subj.name : "消防與災害防救法規概要"));
      qs = pickPrioritized(pool, count);
      title = `116 ${subj ? subj.short : "主科"} ${qs.length} 題模考`;
    }
    if (qs.length === 0) {
      showToast("⚠️ 尚無可用題目", true);
      return;
    }
    runtime.mockReport = null;
    state.mockSession = {
      active: true,
      title,
      pastExamKey: null,
      shuffleOptions: Boolean(state.readingSession.practice.shuffleOptions),
      optionSeed: (Date.now() % 999983) + 1,
      qIds: qs.map((q) => q.q_id),
      idx: 0,
      answers: {},
      flagged: {},
      secondsLeft: mins * 60,
      totalSec: mins * 60,
      startedAt: new Date().toISOString()
    };
    setLastActivity(`⏱️ ${title}`);
    persist(`開始 ${title}`);
    ensureMockTimer();
    render();
    return;
  }
  if (action === "mock-start") {
    const count = Number(target.dataset.count) || 10;
    const mins = Number(target.dataset.mins) || 10;
    const pool = getAllQuestions().filter((q) => q.legal_status !== "OUT_OF_SCOPE_116");
    const qs = shuffleArray(pool).slice(0, Math.min(count, pool.length));
    runtime.mockReport = null;
    state.mockSession = {
      active: true,
      title: `${qs.length}題隨機模考`,
      pastExamKey: null,
      shuffleOptions: Boolean(state.readingSession.practice.shuffleOptions),
      optionSeed: (Date.now() % 999983) + 1,
      qIds: qs.map((q) => q.q_id),
      idx: 0,
      answers: {},
      flagged: {},
      secondsLeft: mins * 60,
      totalSec: mins * 60,
      startedAt: new Date().toISOString()
    };
    setLastActivity(`⏱️ 開始 ${qs.length} 題全真模考`);
    persist("開始模擬考");
    ensureMockTimer();
    render();
    return;
  }
  if (action === "mock-pick") {
    if (!state.mockSession) return;
    state.mockSession.answers[state.mockSession.idx] = target.dataset.opt;
    persist(`模考第${state.mockSession.idx + 1}題選答`);
    render();
    return;
  }
  if (action === "mock-jump") {
    if (!state.mockSession) return;
    state.mockSession.idx = Number(target.dataset.idx) || 0;
    persist(`模考切換第${state.mockSession.idx + 1}題`);
    render();
    return;
  }
  if (action === "mock-flag") {
    if (!state.mockSession) return;
    const idx = state.mockSession.idx;
    state.mockSession.flagged[idx] = !state.mockSession.flagged[idx];
    persist("模考標記待查");
    render();
    return;
  }
  if (action === "mock-submit") {
    submitMockExam();
    return;
  }
  if (action === "mock-reset") {
    runtime.mockReport = null;
    render();
    return;
  }
  if (action === "mock-review-idx") {
    if (runtime.mockReport) {
      runtime.mockReport.reviewIdx = Number(target.dataset.idx) || 0;
      render();
    }
    return;
  }

  // --- Wrong Bank & Pocket Cards ---
  if (action === "wrong-set-tag") {
    const qId = target.dataset.qid;
    if (state.wrongMap[qId]) {
      state.wrongMap[qId].tag = target.dataset.tag;
      state.wrongMap[qId].updatedAt = new Date().toISOString();
      persist(`錯題標籤 ${qId}`);
      render();
    }
    return;
  }
  if (action === "wrong-practice-one") {
    const qId = target.dataset.qid;
    runtime.wrongDrillIds = null;
    runtime.tagDrill = null;
    const pr = state.readingSession.practice;
    pr.mode = "card";
    pr.filter = "ALL";
    pr.subject = "ALL";
    pr.year = "ALL";
    pr.tag = "ALL";
    pr.unansweredOnly = false;
    pr.lawOnlyInLawEng = false;
    pr.hideOutScope = false;
    pr.searchQuery = "";
    pr.currentQId = qId;
    clearPracticeCardState();
    switchTab("practice", "card");
    return;
  }
  if (action === "wrong-drill-all") {
    const ids = Object.keys(state.wrongMap);
    if (ids.length === 0) return;
    runtime.tagDrill = null;
    runtime.wrongDrillIds = ids;
    state.readingSession.practice.mode = "card";
    state.readingSession.practice.currentQId = ids[0];
    clearPracticeCardState();
    switchTab("practice", "card");
    return;
  }
  if (action === "toggle-pocket") {
    const qId = target.dataset.qid;
    const idx = state.pocketCards.findIndex((c) => c.id === qId);
    if (idx >= 0) {
      state.pocketCards.splice(idx, 1);
      showToast("已從口袋卡移除");
    } else {
      const q = getAllQuestions().find((x) => x.q_id === qId);
      if (q) {
        state.pocketCards.unshift({
          id: q.q_id,
          title: q.subject,
          rhyme: q.mnemonic?.rhyme || q.card_explanation.one_liner,
          triggers: q.mnemonic?.triggers || []
        });
        showToast("⭐ 已收藏至口訣口袋卡並即時存檔！");
      }
    }
    persist("更新口訣口袋卡");
    render();
    return;
  }

  // --- Essay Workshop ---
  if (action === "essay-filter") {
    runtime.essaySubjectFilter = target.dataset.subj || "ALL";
    runtime.essayPhoto = null;
    render();
    return;
  }
  if (action === "essay-select") {
    stopEssayTimer();
    runtime.essayPhoto = null;
    state.readingSession.essaySelectedId = target.dataset.id;
    setLastActivity(`✍️ 申論工坊：${target.dataset.id}`);
    persist(`切換申論題 ${target.dataset.id}`);
    render();
    return;
  }
  if (action === "essay-clear-photo") {
    runtime.essayPhoto = null;
    showToast("🗑️ 已移除手寫申論照片");
    render();
    return;
  }
  if (action === "essay-toggle-block") {
    const idx = Number(target.dataset.idx);
    const { topic, rec } = getOrInitEssayDraft(state.readingSession.essaySelectedId);
    rec.checkedBlocks[idx] = !rec.checkedBlocks[idx];
    rec.updatedAt = new Date().toISOString();
    setLastActivity(`✍️ 申論檢核：${topic.id}`);
    persist(`勾選申論積木 ${topic.id}`);
    render();
    return;
  }
  if (action === "essay-reset-timer") {
    stopEssayTimer();
    const { topic, rec } = getOrInitEssayDraft(state.readingSession.essaySelectedId);
    rec.timerSec = topic.subjectId === "chinese" ? 3000 : 1500;
    persist("重置申論計時器");
    render();
    return;
  }
  if (action === "essay-toggle-timer") {
    const { rec } = getOrInitEssayDraft(state.readingSession.essaySelectedId);
    if (runtime.essayRunning) {
      stopEssayTimer();
      persist("暫停申論計時");
    } else {
      runtime.essayRunning = true;
      runtime.essayTimerId = setInterval(() => {
        rec.timerSec = Math.max(0, rec.timerSec - 1);
        const el = document.getElementById("essay-timer-disp");
        if (el) el.textContent = formatMMSS(rec.timerSec);
        if (rec.timerSec === 0) {
          stopEssayTimer();
          persist("申論計時結束");
          render();
        }
      }, 1000);
    }
    render();
    return;
  }
  if (action === "essay-grade-local") {
    const { topic, rec } = getOrInitEssayDraft(state.readingSession.essaySelectedId);
    const box = document.getElementById("essay-draft-box");
    if (box) rec.draft = box.value;
    const result = gradeEssayLocally(topic, rec.draft, rec.checkedBlocks);
    rec.aiResult = result;
    rec.bestScore = Math.max(rec.bestScore || 0, result.score);
    rec.updatedAt = new Date().toISOString();
    state.xp += 25;
    bumpDailyLog("essays");
    persist(`申論自評 ${topic.id}`, { forceSnapshot: true });
    render();
    return;
  }
  if (action === "essay-grade-ai") {
    const key = (state.geminiApiKey || "").trim();
    if (!key) {
      await renderSyncModal("io", { state, autoSave });
      showToast("請先在下方填入免費 Gemini API Key 即可啟用 AI 閱卷批改！");
      return;
    }
    const { topic, rec } = getOrInitEssayDraft(state.readingSession.essaySelectedId);
    const box = document.getElementById("essay-draft-box");
    if (box) rec.draft = box.value;
    const hasPhoto = Boolean(runtime.essayPhoto && runtime.essayPhoto.base64);
    if ((rec.draft || "").trim().length < 20 && !hasPhoto) {
      showToast("⚠️ 請輸入至少 20 字草稿，或先拍照上傳手寫申論紙！", true);
      return;
    }
    runtime.essayGrading = true;
    render();
    try {
      const result = await gradeEssayWithGemini(key, topic, rec.draft, runtime.essayPhoto);
      rec.aiResult = result;
      rec.bestScore = Math.max(rec.bestScore || 0, result.score);
      rec.updatedAt = new Date().toISOString();
      state.xp += 35;
      bumpDailyLog("essays");
      persist(`Gemini 批改 ${topic.id}`, { forceSnapshot: true, immediateCloud: true });
      showToast(`🤖 Gemini 閱卷完成：${result.score}/${topic.maxScore || 25} 分！`);
    } catch (err) {
      showToast(`⚠️ AI 批改失敗：${err.message}`, true);
    } finally {
      runtime.essayGrading = false;
      render();
    }
    return;
  }

  // --- Modals: Sync, Law Vault & Animation Gallery ---
  if (action === "open-anim-gallery") {
    runtime.animGallery.open = true;
    if (target.dataset.animid) runtime.animGallery.animId = target.dataset.animid;
    renderAnimationGalleryModal(runtime.animGallery.animId, runtime.animStates, runtime.animGallery.group);
    return;
  }
  if (action === "anim-gallery-group") {
    runtime.animGallery.open = true;
    runtime.animGallery.group = target.dataset.group || "ALL";
    renderAnimationGalleryModal(runtime.animGallery.animId, runtime.animStates, runtime.animGallery.group);
    return;
  }
  if (action === "anim-gallery-select") {
    runtime.animGallery.open = true;
    runtime.animGallery.animId = target.dataset.animid || runtime.animGallery.animId;
    renderAnimationGalleryModal(runtime.animGallery.animId, runtime.animStates, runtime.animGallery.group);
    return;
  }
  if (action === "force-pwa-refresh") {
    showToast("🔄 正在清除舊版快取並更新至最新版（存檔完全保留）...");
    try {
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
    } catch {
      // Ignore storage/SW cleanup errors and reload anyway
    }
    window.location.reload();
    return;
  }
  if (action === "open-sync-modal") {
    runtime.animGallery.open = false;
    await renderSyncModal(target.dataset.subtab || "cloud", getSyncModalCtx());
    return;
  }
  if (action === "firebase-sign-in") {
    showToast("🔐 正在開啟 Google 帳號登入視窗...");
    const mod = await ensureCloudAuthModule();
    if (!mod) {
      showToast("⚠️ 目前無法連線至雲端登入服務，請確認網路連線後重試。", true);
      return;
    }
    const res = await mod.signInWithGoogleAccount();
    if (res.redirected) return;
    if (!res.ok) {
      if (res.needsExternalBrowser) {
        runtime.authPopupFallback = res.standaloneUrl || mod.getStandaloneAppUrl();
        await renderSyncModal("cloud", getSyncModalCtx());
        showToast("⚠️ 彈出視窗被阻擋或在內建瀏覽器中，請點下方「在外部瀏覽器開啟」按鈕登入。", true);
      } else {
        showToast(`⚠️ Google 登入未完成：${res.error}`, true);
      }
      return;
    }
    runtime.authUser = res.user;
    runtime.authPopupFallback = null;
    autoSave.emitStatus();
    const syncRes = await autoSave.syncWithCloud({
      reason: "Google 帳號首次登入合併",
      forcePushAfterMerge: true,
      isInitialBoot: true
    });
    restoreCoachFromState();
    render();
    if (syncRes.ok) {
      showToast(`✅ 已登入 ${res.user.email}！跨裝置進度已自動合併（${state.xp} XP・已答 ${Object.keys(state.answeredMap).length} 題）`);
    } else {
      showToast(`✅ 已登入 ${res.user.email}，但初次同步待重試：${syncRes.error || ""}`, true);
    }
    await renderSyncModal("cloud", getSyncModalCtx());
    return;
  }
  if (action === "firebase-sign-out") {
    try {
      if (runtime.unsubCloud) {
        runtime.unsubCloud();
        runtime.unsubCloud = null;
      }
      const mod = runtime.firebaseMod || await ensureCloudAuthModule();
      if (mod) await mod.signOutGoogleAccount();
      runtime.authUser = null;
      runtime.authPopupFallback = null;
      autoSave.emitStatus();
      showToast("已登出 Google 帳號（本機學習存檔完整保留）");
      await renderSyncModal("cloud", getSyncModalCtx());
    } catch (err) {
      showToast(`⚠️ 登出失敗：${err?.message || "請稍後再試"}`, true);
    }
    return;
  }
  if (action === "open-law-vault") {
    runtime.animGallery.open = false;
    const subtab = target.dataset.subtab || "laws";
    renderLawVaultModal(subtab, "", {
      allQuestions: getAllQuestions(),
      lawGroup: runtime.lawVaultGroup || "ALL"
    });
    return;
  }
  if (action === "law-vault-group") {
    runtime.lawVaultGroup = target.dataset.group || "ALL";
    const curVal = document.getElementById("law-search-input")?.value || "";
    renderLawVaultModal("laws", curVal, {
      allQuestions: getAllQuestions(),
      lawGroup: runtime.lawVaultGroup
    });
    return;
  }
  if (action === "copy-sync-pair-link") {
    if (!autoSave.hasCloudConfigured(state)) {
      showToast("⚠️ 請先綁定並儲存雲端同步設定，才能產生配對連結！", true);
      return;
    }
    const pair = encodeSyncPairingPayload(state.syncConfig);
    await copyTextSafe(pair.url, "📋 已複製配對連結！在平板／手機打開即可 3 秒同步！");
    return;
  }
  if (action === "share-sync-pair-link") {
    if (!autoSave.hasCloudConfigured(state)) {
      showToast("⚠️ 請先綁定並儲存雲端同步設定，才能傳送配對連結！", true);
      return;
    }
    const pair = encodeSyncPairingPayload(state.syncConfig);
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: "FireExam 116 跨裝置同步配對連結",
          text: "點開這個連結，即可自動綁定 FireExam 116 雲端同步並載入最新進度：",
          url: pair.url
        });
        return;
      } catch (err) {
        if (err?.name === "AbortError") return;
      }
    }
    await copyTextSafe(pair.url, "📋 已複製配對連結（可貼到 AirDrop / LINE 傳到另一台）！");
    return;
  }
  if (action === "save-sync-config") {
    let mode = document.getElementById("sync-mode-select")?.value || "local";
    let endpoint = (document.getElementById("sync-endpoint-input")?.value || "").trim();
    let syncKey = (document.getElementById("sync-key-input")?.value || "").trim();

    // Auto-detect pairing URL (#sync=...) or pairing code (FE116-...)
    const decoded = decodeSyncPairingPayload(endpoint);
    if (decoded && !decoded.isRawUrl) {
      mode = decoded.mode;
      endpoint = decoded.endpoint;
      syncKey = decoded.syncKey || syncKey;
      showToast("🔑 已自動解析跨裝置配對碼，正在雙向合併進度...");
    }

    if (mode === "gas") {
      if (endpoint.includes("script.google.com/d/") || endpoint.includes("/edit")) {
        showToast("⚠️ 你貼的是編輯器網址！請點 Apps Script 右上角「部署 → 管理部署作業」複製結尾為 /exec 的網址。", true);
        return;
      }
      const isLocalTest = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(endpoint);
      if (!endpoint.startsWith("https://script.google.com/macros/s/") && !isLocalTest) {
        showToast("⚠️ 請貼上正確的 Google Apps Script 網頁應用程式網址（以 https://script.google.com/macros/s/.../exec 開頭）。", true);
        return;
      }
    } else if (mode === "cloudflare") {
      if (isGitHubPagesHost() && !endpoint.startsWith("http")) {
        showToast("⚠️ 靜態網頁不支援 /api/sync 相對路徑！請填入完整 https://.../api/sync 網址，或改用上方 Google 帳號登入。", true);
        return;
      }
    } else if (mode === "gist") {
      if (!syncKey) {
        showToast("⚠️ GitHub Gist 同步需填入具備 gist 權限的 GitHub Personal Access Token！", true);
        return;
      }
      if (!endpoint) {
        showToast("🔄 正在於你的 GitHub 建立私密同步 Gist 檔案...");
        const created = await autoSave.createInitialGist(syncKey, state);
        if (!created.ok) {
          showToast(`⚠️ 建立私密 Gist 失敗：${created.error}`, true);
          return;
        }
        endpoint = created.gistId;
      }
    }

    state.syncConfig = { mode, endpoint, syncKey, autoCloud: mode !== "local" };
    autoSave.writeLocalSync(state);
    autoSave.emitStatus();

    if (mode !== "local") {
      // Pull & smart-merge FIRST so a fresh 0 XP device never overwrites existing cloud progress!
      const res = await autoSave.syncWithCloud({ reason: "首次綁定雙向智慧合併", forcePushAfterMerge: true, isInitialBoot: true });
      if (res.ok) {
        restoreCoachFromState();
        render();
        showToast(`☁️ 同步綁定成功！已雙向合併最新進度（${state.xp} XP・已答 ${Object.keys(state.answeredMap).length} 題）`);
      } else {
        showToast(`⚠️ 設定已儲存，但雲端合併失敗：${res.error}`, true);
      }
    } else {
      autoSave.setPendingCloud(false);
      autoSave.emitStatus();
      showToast("💾 已停用進階手動模式");
    }
    await renderSyncModal("cloud", getSyncModalCtx());
    return;
  }
  if (action === "cloud-push-now") {
    const res = await autoSave.syncWithCloud({ reason: "手動雙向同步", forcePushAfterMerge: true });
    if (res.ok) {
      if (res.localChanged) {
        restoreCoachFromState();
        render();
      }
      showToast(`☁️ 雙向同步完成！（目前 ${state.xp} XP・已答 ${Object.keys(state.answeredMap).length} 題）`);
    } else {
      showToast(`⚠️ 同步失敗：${res.error}`, true);
    }
    await renderSyncModal("cloud", getSyncModalCtx());
    return;
  }
  if (action === "cloud-pull-merge") {
    const res = await autoSave.pullFromCloud();
    if (res.ok && res.data && Object.keys(res.data).length > 0) {
      state = smartMergeStates(state, res.data);
      autoSave.applyMergedState(state, "手動拉取智慧合併");
      restoreCoachFromState();
      showToast(`☁️ 已從雲端拉取並智慧合併最新進度！（${state.xp} XP・已答 ${Object.keys(state.answeredMap).length} 題）`);
      closeModal();
      render();
    } else {
      showToast(`⚠️ 拉取失敗：${res.error || "雲端尚無資料"}`, true);
    }
    return;
  }
  if (action === "copy-gas-code") {
    await copyTextSafe(GAS_QUICK_GUIDE, "✅ 已複製 Google Apps Script v4.3 同步程式碼！");
    return;
  }
  if (action === "export-progress-json") {
    downloadJsonFile("FireExam116_進度存檔.json", state);
    showToast("📦 已下載完整進度存檔 JSON！");
    return;
  }
  if (action === "import-progress-file") {
    const fileInput = document.getElementById("import-progress-file");
    const file = fileInput?.files?.[0];
    if (!file) {
      showToast("⚠️ 請先選擇一個 .json 進度存檔", true);
      return;
    }
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      state = smartMergeStates(state, parsed);
      persist("匯入 JSON 智慧合併", { forceSnapshot: true, immediateCloud: true });
      showToast("✅ 已成功匯入並智慧合併進度！");
      closeModal();
      render();
    } catch (err) {
      showToast(`❌ 檔案格式錯誤：${err.message}`, true);
    }
    return;
  }
  if (action === "save-gemini-key") {
    const val = (document.getElementById("gemini-key-input")?.value || "").trim();
    state.geminiApiKey = val;
    persist("更新 Gemini API Key");
    showToast(val ? "✅ 已儲存 Gemini API Key（僅存本機）" : "已清除 Gemini API Key");
    return;
  }
  if (action === "create-manual-snapshot") {
    await saveAutoSnapshot(state, "手動建立快照");
    showToast("📸 已建立目前版本的時光機快照！");
    await renderSyncModal("snapshots", getSyncModalCtx());
    return;
  }
  if (action === "restore-snapshot") {
    const snapId = Number(target.dataset.snapid);
    const list = await listSnapshots();
    const hit = list.find((s) => s.id === snapId);
    if (!hit) return;
    state = normalizePersistedData(hit.data);
    persist(`還原快照 Rev.${hit.revision}`, { immediateCloud: false });
    if (autoSave.hasCloudConfigured(state)) {
      await autoSave.pushToCloud({ reason: `還原快照 Rev.${hit.revision}`, forceOverwrite: true });
    }
    showToast(`🕰️ 已成功還原至 Rev.${hit.revision}！`);
    closeModal();
    render();
    return;
  }
  if (action === "import-custom-qs") {
    try {
      const raw = document.getElementById("json-import-box")?.value || "";
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr) || arr.length === 0) throw new Error("需為非空 JSON 陣列");
      const existingIds = new Set(getAllQuestions().map((q) => q.q_id));
      let added = 0;
      let skipped = 0;
      arr.forEach((item) => {
        if (item.q_id && item.stem && item.options && item.current_valid_answer) {
          if (existingIds.has(item.q_id)) {
            skipped++;
            return;
          }
          existingIds.add(item.q_id);
          state.customQuestions.push({
            ...item,
            prediction_tier: item.prediction_tier || "A",
            legal_status: item.legal_status || "VALID",
            calc_level: item.calc_level || "CONCEPT_ZERO_FORMULA",
            law_ref_ids: item.law_ref_ids || [],
            card_explanation: item.card_explanation || {
              one_liner: "依現行母法規定。",
              option_lights: { A: "A", B: "B", C: "C", D: "D" }
            },
            mnemonic: item.mnemonic || {
              rhyme: "抓緊關鍵字！",
              triggers: ["歷屆真題"],
              blindspot: "請核對現行條文。",
              note: ""
            }
          });
          added++;
        }
      });
      persist(`匯入題庫 +${added} 題`, { forceSnapshot: true, immediateCloud: true });
      showToast(`✅ 成功匯入 ${added} 題真題${skipped > 0 ? `（自動略過 ${skipped} 題重複）` : ""}！`);
      closeModal();
      render();
    } catch (err) {
      showToast(`❌ JSON 格式錯誤：${err.message}`, true);
    }
    return;
  }
  if (action === "copy-github-yaml") {
    await copyTextSafe(GITHUB_ACTION_YAML, "✅ 已複製每月自動核對排程 YAML！");
  }
});

// Input & Change handlers (no full re-render on typing!)
document.addEventListener("input", (e) => {
  const el = e.target;
  if (el.id === "essay-draft-box") {
    const { topic, rec } = getOrInitEssayDraft(state.readingSession.essaySelectedId);
    rec.draft = el.value;
    rec.updatedAt = new Date().toISOString();
    setLastActivity(`✍️ 申論草稿：${topic.id}（${el.value.length}字）`);

    const metaEl = document.getElementById("essay-char-meta");
    if (metaEl) metaEl.textContent = `${el.value.length} 字 • 即時儲存中...`;

    // Instant local write + mark pending cloud so closing mid-sentence flushes on unload
    autoSave.writeLocalSync(state);
    autoSave.markDirty("申論草稿編輯中");
    if (runtime.essayDraftSaveTimer) clearTimeout(runtime.essayDraftSaveTimer);
    runtime.essayDraftSaveTimer = setTimeout(() => {
      runtime.essayDraftSaveTimer = null;
      persist(`申論草稿 ${topic.id}`);
      const m2 = document.getElementById("essay-char-meta");
      if (m2) m2.textContent = `${el.value.length} 字 • 已存 ${formatDateTimeShort(rec.updatedAt)}`;
    }, 600);
    return;
  }

  if (el.id === "practice-search-input") {
    state.readingSession.practice.searchQuery = el.value;
    state.readingSession.practice.currentQId = null;
    clearPracticeCardState();
    autoSave.writeLocalSync(state);
    render();
    const nextInput = document.getElementById("practice-search-input");
    if (nextInput) {
      nextInput.focus();
      nextInput.setSelectionRange(el.value.length, el.value.length);
    }
    return;
  }

  if (el.id === "law-search-input") {
    const val = el.value;
    renderLawVaultModal("laws", val, {
      allQuestions: getAllQuestions(),
      lawGroup: runtime.lawVaultGroup || "ALL"
    });
    const nextInput = document.getElementById("law-search-input");
    if (nextInput) {
      nextInput.focus();
      nextInput.setSelectionRange(val.length, val.length);
    }
    return;
  }

  if (el.dataset.action === "range-target") {
    const subj = el.dataset.subj;
    const lbl = document.getElementById(`target-lbl-${subj}`);
    if (lbl) lbl.textContent = el.value;
  }
});

function compressImageToJpeg(file, maxSide = 1400, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("讀取圖片失敗"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("無法解碼圖片格式"));
      img.onload = () => {
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (w > maxSide || h > maxSide) {
          const scale = maxSide / Math.max(w, h);
          w = Math.round(w * scale);
          h = Math.round(h * scale);
        }
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, w);
        canvas.height = Math.max(1, h);
        const ctx2d = canvas.getContext("2d");
        ctx2d.fillStyle = "#FFFFFF";
        ctx2d.fillRect(0, 0, canvas.width, canvas.height);
        ctx2d.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        const base64 = dataUrl.split(",")[1] || "";
        const sizeKB = Math.max(1, Math.round((base64.length * 3) / 4 / 1024));
        resolve({
          dataUrl,
          mimeType: "image/jpeg",
          base64,
          name: file.name || "handwritten.jpg",
          sizeKB
        });
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

document.addEventListener("change", async (e) => {
  const el = e.target;
  if (el.id === "essay-photo-input" || el.id === "essay-photo-camera" || el.id === "essay-photo-gallery") {
    const file = el.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast("⚠️ 請選擇圖片格式（JPG / PNG / HEIC 等）", true);
      el.value = "";
      return;
    }
    try {
      const compressed = await compressImageToJpeg(file, 1400, 0.82);
      runtime.essayPhoto = compressed;
      showToast(`📷 已載入手寫申論照片（壓縮至 ${compressed.sizeKB} KB），可按 AI 批改！`);
      render();
    } catch (err) {
      showToast(`❌ 圖片處理失敗：${err.message}`, true);
    } finally {
      el.value = "";
    }
    return;
  }
  if (el.dataset.action === "range-target") {
    const subj = el.dataset.subj;
    state.targetScores[subj] = Number(el.value);
    persist(`調整目標分 ${subj}`);
    render();
    return;
  }
  if (el.dataset.action === "sync-mode-change") {
    const draftMode = el.value;
    const draftEndpoint = document.getElementById("sync-endpoint-input")?.value || "";
    const draftSyncKey = document.getElementById("sync-key-input")?.value || "";
    await renderSyncModal("cloud", getSyncModalCtx(), { draftMode, draftEndpoint, draftSyncKey });
    return;
  }
  if (el.dataset.action === "practice-subject") {
    state.readingSession.practice.subject = el.value;
    state.readingSession.practice.tag = "ALL";
    state.readingSession.practice.currentQId = null;
    clearPracticeCardState();
    persist("切換刷題考科");
    render();
  }
});

// =========================================================================
// Google Account Cloud Sync Lifecycle (Lazy-Loaded for 0ms Offline Boot)
// =========================================================================
function getSyncModalCtx() {
  return {
    state,
    autoSave,
    authUser: runtime.authUser,
    authPopupFallback: runtime.authPopupFallback
  };
}

function refreshSyncModalIfOpen() {
  const panel = document.getElementById("sync-modal-panel");
  if (!panel) return;
  const activeEl = document.activeElement;
  if (activeEl && FOCUS_PROTECTED_IDS.has(activeEl.id)) return;
  const subtab = panel.dataset.subtab || "cloud";
  renderSyncModal(subtab, getSyncModalCtx());
}

async function ensureCloudAuthModule() {
  if (runtime.firebaseMod) return runtime.firebaseMod;
  if (runtime.authInitPromise) return runtime.authInitPromise;

  runtime.authInitPromise = (async () => {
    try {
      const mod = await import("./core/firebaseSync.js?v=5.1.0");
      await mod.ensureFirebaseInitialized();
      runtime.firebaseMod = mod;

      autoSave.setFirebaseAdapter({
        isSignedIn: () => Boolean(mod.getCurrentUser()),
        getUser: () => mod.formatUserSummary(mod.getCurrentUser()),
        read: () => mod.readCloudProgress(),
        write: (cleanData, opts) => mod.writeCloudProgress(cleanData, opts)
      });

      await mod.subscribeAuthState(async (user) => {
        if (runtime.unsubCloud) {
          runtime.unsubCloud();
          runtime.unsubCloud = null;
        }
        runtime.authUser = user;
        if (user) {
          runtime.authPopupFallback = null;
          autoSave.emitStatus();
          const res = await autoSave.syncWithCloud({
            reason: "Google 帳號自動同步",
            forcePushAfterMerge: true,
            isInitialBoot: true
          });
          if (res.ok && res.localChanged) {
            restoreCoachFromState();
            render();
          }
          try {
            runtime.unsubCloud = await mod.subscribeCloudProgress(
              (remoteData) => {
                autoSave.handleRealtimeRemoteState(remoteData);
                refreshSyncModalIfOpen();
              },
              (err) => {
                console.warn("Realtime cloud sync listener warning:", err);
              }
            );
          } catch (err) {
            console.warn("Failed to attach realtime sync listener:", err);
          }
        } else {
          autoSave.emitStatus();
        }
        refreshSyncModalIfOpen();
      });

      return mod;
    } catch (err) {
      // Offline or unreachable network during boot: keep local-first PWA running cleanly
      console.warn("Cloud account sync module deferred:", err?.message || err);
      runtime.authInitPromise = null;
      return null;
    }
  })();

  return runtime.authInitPromise;
}

// =========================================================================
// Cross-Device Magic Pairing Link Consumer (#sync=... / ?sync=...)
// =========================================================================
async function tryConsumeSyncPairingFromUrl() {
  const hash = window.location.hash || "";
  const search = window.location.search || "";
  const combined = hash.includes("sync=") ? hash : search.includes("sync=") ? search : "";
  if (!combined) return false;

  const parsed = decodeSyncPairingPayload(combined);
  if (!parsed || parsed.isRawUrl) return false;

  // Strip token from URL immediately so tokens never sit in history/screenshots
  try {
    window.history.replaceState(null, "", window.location.pathname);
  } catch (_) {
    // ignore history errors
  }

  state.syncConfig = {
    mode: parsed.mode,
    endpoint: parsed.endpoint,
    syncKey: parsed.syncKey || "",
    autoCloud: true
  };
  autoSave.writeLocalSync(state);
  autoSave.emitStatus();

  const res = await autoSave.syncWithCloud({
    reason: "跨裝置連結配對",
    forcePushAfterMerge: true,
    isInitialBoot: true
  });
  restoreCoachFromState();
  render();
  if (res.ok) {
    showToast(`🎉 跨裝置雲端同步配對成功！已載入最新進度（${state.xp} XP・已答 ${Object.keys(state.answeredMap).length} 題）`);
  } else {
    showToast(`⚠️ 已套用配對設定，但連線失敗：${res.error || "請確認網路與後端網址"}`, true);
  }
  return true;
}

// =========================================================================
// Boot Sequence (Load Local/IndexedDB -> Pairing / Google Account Cloud Sync)
// =========================================================================
async function boot() {
  // 0ms Instant First Paint from localStorage
  state = autoSave.loadLocalSync();

  restoreCoachFromState();
  render();

  if (state.mockSession && state.mockSession.active) {
    ensureMockTimer();
  }

  // Service Worker registration, update checks, and one-shot auto-reload are handled early in index.html.

  // Load 111-115 MOEX past exam banks asynchronously & re-render immediately once loaded
  loadPastExamBanks().then(() => {
    render();
  });

  // Async check IndexedDB mirror (in case localStorage was cleared by mobile browser)
  const idbMerged = await autoSave.loadInitialState();
  if ((idbMerged.revision || 0) > (state.revision || 0)) {
    state = idbMerged;
    restoreCoachFromState();
    render();
  }

  // Retry cloud auth module init automatically if user comes back online later
  window.addEventListener("online", () => {
    if (!runtime.firebaseMod) ensureCloudAuthModule();
  });

  // Initialize Google Account cloud sync non-blockingly
  ensureCloudAuthModule();

  // Listen for pairing links opened on an already-active tab
  window.addEventListener("hashchange", () => {
    tryConsumeSyncPairingFromUrl();
  });

  // Pair via #sync=... / ?sync=... first; otherwise run bidirectional startup sync
  const paired = await tryConsumeSyncPairingFromUrl();
  if (!paired) {
    await autoSave.syncWithCloud({ reason: "啟動自動同步", isInitialBoot: true });
  }
}

boot();
