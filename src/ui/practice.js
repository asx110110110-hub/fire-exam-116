import { DIAGNOSTIC_TAGS, FINE_MATCH_PAIRS, SUBJECT_CONFIG } from "../data/config.js";
import { questionMatchesTag } from "../core/scoring.js";
import { escapeHtml, formatMMSS, isCorrectAnswer } from "../core/utils.js";
import { formatLawReadable } from "../core/lawFormat.js";
import { renderFigureHtml, getShuffledOptionOrder, renderQuestionCardHtml } from "./questionCard.js?v=5.1.0";

export const CORE_70_SUBJECT_VALUE = "CORE_70";
const CORE_70_NAMES = new Set(["消防與災害防救法規概要", "火災學概要"]);

export function isEnglishQuestion(q) {
  if (!q || q.subject !== "法學知識與英文") return false;
  if (q.q_id.includes("-E")) return true;
  if (Number(q.exam_year) >= 113 && Number(q.q_num) >= 31) return true;
  if (/【[^】]*英文】/.test(q.stem || "")) return true;
  const asciiLetters = (q.stem || "").match(/[A-Za-z]/g)?.length || 0;
  const cjkChars = (q.stem || "").match(/[\u4e00-\u9fff]/g)?.length || 0;
  return asciiLetters >= 25 && asciiLetters > cjkChars * 2;
}

function deterministicScore(seed, id) {
  let h = 2166136261;
  const s = `${seed}:${id}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getFilteredPracticeQs(state, runtime, allQuestions) {
  const pr = state.readingSession.practice;
  const seed = Number(pr.shuffleSeed || runtime.practiceShuffleSeed || 1);
  if (runtime.wrongDrillIds && runtime.wrongDrillIds.length > 0) {
    const idSet = new Set(runtime.wrongDrillIds);
    let list = allQuestions.filter((q) => idSet.has(q.q_id));
    if (pr.shuffleMode) {
      list = [...list].sort((a, b) => deterministicScore(seed, a.q_id) - deterministicScore(seed, b.q_id));
    }
    return list;
  }
  if (runtime.tagDrill && Array.isArray(runtime.tagDrill.qIds) && runtime.tagDrill.qIds.length > 0) {
    const byId = new Map(allQuestions.map((q) => [q.q_id, q]));
    let list = runtime.tagDrill.qIds.map((id) => byId.get(id)).filter(Boolean);
    if (pr.unansweredOnly) {
      list = list.filter((q) => !state.answeredMap[q.q_id] || q.q_id === runtime.practicePinnedQId);
    }
    if (pr.shuffleMode) {
      return [...list].sort((a, b) => deterministicScore(seed, a.q_id) - deterministicScore(seed, b.q_id));
    }
    return list;
  }
  let list = allQuestions;
  if (pr.hideOutScope) list = list.filter((q) => q.legal_status !== "OUT_OF_SCOPE_116");
  if (pr.subject === CORE_70_SUBJECT_VALUE) {
    list = list.filter((q) => CORE_70_NAMES.has(q.subject));
  } else if (pr.subject !== "ALL") {
    list = list.filter((q) => q.subject === pr.subject);
  }
  if (pr.subject === "法學知識與英文" && pr.lawOnlyInLawEng) {
    list = list.filter((q) => !isEnglishQuestion(q));
  }
  if (pr.year && pr.year !== "ALL") list = list.filter((q) => String(q.exam_year) === String(pr.year));
  if (pr.unansweredOnly) {
    list = list.filter((q) => !state.answeredMap[q.q_id] || q.q_id === runtime.practicePinnedQId);
  }
  if (pr.filter === "S") list = list.filter((q) => q.prediction_tier === "S");
  else if (pr.filter === "AMENDED") list = list.filter((q) => q.legal_status === "AMENDED_ANS_CHANGED");
  else if (pr.filter === "CONCEPT") list = list.filter((q) => q.calc_level === "CONCEPT_ZERO_FORMULA");

  if (pr.tag && pr.tag !== "ALL") {
    const tagDef = DIAGNOSTIC_TAGS.find((t) => t.id === pr.tag);
    if (tagDef) {
      list = list.filter((q) => questionMatchesTag(q, tagDef));
    }
  }

  const kw = (pr.searchQuery || "").trim().toLowerCase();
  if (kw) {
    list = list.filter(
      (q) =>
        q.stem.toLowerCase().includes(kw) ||
        q.subject.toLowerCase().includes(kw) ||
        q.q_id.toLowerCase().includes(kw) ||
        (q.mnemonic?.rhyme || "").toLowerCase().includes(kw) ||
        (q.card_explanation?.one_liner || "").toLowerCase().includes(kw)
    );
  }
  if (pr.shuffleMode) {
    list = [...list].sort((a, b) => deterministicScore(seed, a.q_id) - deterministicScore(seed, b.q_id));
  }
  return list;
}

export function resolvePracticeIndex(qs, state, runtime) {
  if (!Array.isArray(qs) || qs.length === 0) return -1;
  const pr = state.readingSession.practice;
  if (runtime.practicePinnedQId) {
    const pinnedIdx = qs.findIndex((x) => x.q_id === runtime.practicePinnedQId);
    if (pinnedIdx >= 0) return pinnedIdx;
  }
  if (pr.currentQId) {
    const found = qs.findIndex((x) => x.q_id === pr.currentQId);
    if (found >= 0) return found;
  }
  const firstUnanswered = qs.findIndex((x) => !state.answeredMap[x.q_id]);
  return firstUnanswered >= 0 ? firstUnanswered : 0;
}

export function renderPractice(container, ctx) {
  const { state, runtime, allQuestions } = ctx;
  const pr = state.readingSession.practice;
  const mode = pr.mode || "card";

  const topSwitch = `
    <div class="seg-bar grid-3">
      <button type="button" class="seg-btn ${mode === "card" ? "active" : ""}" data-action="practice-mode" data-mode="card">🎴 翻卡刷題</button>
      <button type="button" class="seg-btn ${mode === "game" ? "active-navy" : ""}" data-action="practice-mode" data-mode="game">🎮 罰鍰快閃</button>
      <button type="button" class="seg-btn ${mode === "mock" ? "active-navy" : ""}" data-action="practice-mode" data-mode="mock">⏱️ 全真模考</button>
    </div>
  `;

  // 1. Fine Match Game (16 verified MOJ pairs across 消防法 / 災防法 / 緊醫法, 8-pair or 16-pair rounds)
  if (mode === "game") {
    const g = runtime.game;
    const roundPairs = g.roundPairs || FINE_MATCH_PAIRS.slice(0, 8);
    const matched = g.matchedIds || [];
    const done = matched.length === roundPairs.length;
    const fineOrder = g.shuffledFineOrder || roundPairs;

    container.innerHTML = topSwitch + `
      <div class="card card-navy col-sm fade-in">
        <div class="row-between">
          <div style="font-size:12.5px;font-weight:900;" class="text-yellow">🎮 116 三大法規罰鍰配對快閃（題庫 ${FINE_MATCH_PAIRS.length} 組）</div>
          <span class="pill pill-green">${matched.length}/${roundPairs.length} 撲滅</span>
        </div>
        <div style="font-size:11px;color:#CBD5E1;line-height:1.5;">
          涵蓋消防法（113/11/29）、災害防救法（114/05/28）與緊急醫療救護法（第41～47條）經全國法規資料庫核實之現行罰鍰。每次配對成功 +20 XP！
        </div>
        <div class="row" style="gap:6px;margin-top:4px;">
          <button type="button" class="btn btn-xs ${roundPairs.length === 8 ? "btn-yellow" : "btn-glass"}" data-action="game-restart" data-size="8">🎲 隨機 8 組快刷</button>
          <button type="button" class="btn btn-xs ${roundPairs.length === FINE_MATCH_PAIRS.length ? "btn-yellow" : "btn-glass"}" data-action="game-restart" data-size="${FINE_MATCH_PAIRS.length}">🔥 全 ${FINE_MATCH_PAIRS.length} 組總挑戰</button>
        </div>
      </div>

      ${done ? `
        <div class="card card-green col" style="text-align:center;padding:24px;">
          <div style="font-size:40px;">🏆</div>
          <div style="font-size:17px;font-weight:900;">本輪 ${roundPairs.length} 處罰鍰火點全數撲滅！</div>
          <div class="grid-2" style="margin-top:8px;">
            <button type="button" class="btn btn-red" data-action="game-restart" data-size="8">🎲 換一組 8 題</button>
            <button type="button" class="btn btn-navy" data-action="game-restart" data-size="${FINE_MATCH_PAIRS.length}">🔥 挑戰全 ${FINE_MATCH_PAIRS.length} 組</button>
          </div>
        </div>
      ` : `
        <div class="grid-2">
          <div class="col">
            ${roundPairs.map((p) => {
              const isM = matched.includes(p.id);
              const isS = g.matchSelectedAct === p.id;
              return `
                <button type="button" class="opt-btn ${isM ? "opt-correct" : isS ? "opt-selected" : ""}" style="padding:9px;font-size:11px;${isM ? "opacity:0.45;" : ""}" data-action="game-pick-act" data-id="${p.id}" ${isM ? "disabled" : ""}>
                  ${escapeHtml(formatLawReadable(p.act))}
                </button>
              `;
            }).join("")}
          </div>
          <div class="col">
            ${fineOrder.map((p) => {
              const isM = matched.includes(p.id);
              return `
                <button type="button" class="opt-btn ${isM ? "opt-correct" : ""}" style="padding:9px;justify-content:center;font-size:11.5px;color:${isM ? "" : "var(--fire-red)"};${isM ? "opacity:0.45;" : ""}" data-action="game-pick-fine" data-id="${p.id}" ${isM ? "disabled" : ""}>
                  💰 ${escapeHtml(p.fine)}
                </button>
              `;
            }).join("")}
          </div>
        </div>
      `}
    `;
    return;
  }

  // 2. Mock Exam (supports Random Mock + Official 111-115 MOEX Paper Mock!)
  if (mode === "mock") {
    const report = runtime.mockReport;
    const ms = state.mockSession;

    if (report) {
      const pass = report.score >= 50;
      const safe = report.score >= 60;
      const reviewQ = report.reviewIdx !== null ? report.qs[report.reviewIdx] : null;
      const reviewChosen = report.reviewIdx !== null ? report.answers[report.reviewIdx] : null;
      const reviewOptOrder = reviewQ && report.shuffleOptions
        ? getShuffledOptionOrder(reviewQ, Number(report.optionSeed || 1))
        : null;

      container.innerHTML = topSwitch + `
        <div class="card card-navy col fade-in" style="text-align:center;">
          <div style="font-size:12px;font-weight:900;" class="text-yellow">📋 ${escapeHtml(report.title || "全真模擬考")} 落點診斷</div>
          <div style="font-size:48px;font-weight:900;color:${safe ? "var(--fire-green)" : pass ? "var(--fire-yellow)" : "var(--fire-red)"};">${report.score}分</div>
          <div>
            <span class="pill ${safe ? "pill-green" : pass ? "pill-yellow" : "pill-orange"}" style="font-size:11.5px;padding:5px 12px;">
              ${safe ? "🟢 跨越 60 分安全穩榜線！" : pass ? "🟡 跨越 50 分近五年錄取門檻" : "⚠️ 未達 50 分錄取門檻，立即逐題訂正"}
            </span>
          </div>
          <div style="font-size:12px;color:#CBD5E1;">答對 ${report.correct}/${report.total} 題 • 用時 ${report.usedTime}</div>
          ${report.pastExamKey ? `<div style="font-size:11px;font-weight:900;" class="text-green">✅ 已自動完成歷屆打卡矩陣：${escapeHtml(report.pastExamKey)}</div>` : ""}
          <button type="button" class="btn btn-glass btn-full" data-action="mock-reset">返回模考大廳</button>
        </div>

        <div class="card col">
          <div style="font-size:12px;font-weight:900;">🔍 逐題檢討矩陣（點擊題號看四選項詳解與口訣）</div>
          <div class="grid-10">
            ${report.qs.map((q, i) => {
              const ok = isCorrectAnswer(q, report.answers[i]);
              const isCur = report.reviewIdx === i;
              return `
                <button type="button" class="matrix-cell" style="background:${ok ? "var(--fire-green)" : "var(--fire-red)"};color:#fff;${isCur ? "outline:2.5px solid var(--fire-navy);" : ""}" data-action="mock-review-idx" data-idx="${i}">
                  ${i + 1}
                </button>
              `;
            }).join("")}
          </div>
        </div>

        ${reviewQ ? renderQuestionCardHtml(reviewQ, reviewChosen || "未作答", "noop", null, "practice", runtime.practiceAiStyle, state.pocketCards, runtime.animStates, reviewOptOrder) : ""}
      `;
      return;
    }

    if (!ms || !ms.active) {
      const validCount = allQuestions.filter((q) => q.legal_status !== "OUT_OF_SCOPE_116").length;
      const flCount = allQuestions.filter((q) => q.legal_status !== "OUT_OF_SCOPE_116" && q.subject === "消防與災害防救法規概要").length;
      const fsCount = allQuestions.filter((q) => q.legal_status !== "OUT_OF_SCOPE_116" && q.subject === "火災學概要").length;
      const years = [115, 114, 113, 112, 111];
      const mockYear = runtime.mockPaperYear || 115;

      container.innerHTML = topSwitch + `
        <div class="card row-between fade-in" style="padding:10px 13px;">
          <div>
            <div style="font-size:12px;font-weight:900;">🎲 模考選項位置隨機（防背 ABCD 位置）</div>
            <div style="font-size:10.5px;" class="text-muted">開啟後交卷檢討也會同步對應重排後的選項順序</div>
          </div>
          <button type="button" class="btn btn-xs shrink-0 ${pr.shuffleOptions ? "btn-navy" : "btn-mist"}" data-action="practice-toggle-opt-shuffle">
            ${pr.shuffleOptions ? "✅ 已開啟" : "⬜ 未開啟"}
          </button>
        </div>

        <div class="card card-navy col-lg fade-in">
          <div style="font-size:15px;font-weight:900;" class="text-yellow">🎯 116 兩大加權主科（70%）實戰模考</div>
          <div style="font-size:11px;color:#CBD5E1;line-height:1.5;">
            比照考場 25 題測驗配分（30 分鐘），由完整 116 精編＋歷屆題庫<b>優先抽未寫題與錯題</b>，練到真正零盲區！
          </div>
          <div class="col-sm">
            <button type="button" class="card card-press row-between" style="padding:11px 13px;background:rgba(255,255,255,0.1);border:1.5px solid rgba(250,204,21,0.45);color:#fff;" data-action="mock-start-core" data-subjid="fire_law" data-count="25" data-mins="30">
              <div style="text-align:left;">
                <div style="font-size:12.5px;font-weight:900;" class="text-yellow">📜 116 消防法規 25 題實戰模考（35%）</div>
                <div style="font-size:10.5px;color:#CBD5E1;">由 ${flCount} 題有效法規庫抽題（未寫優先）• 限時 30 分鐘</div>
              </div>
              <span class="text-yellow" style="font-size:12px;font-weight:900;">開考 ➔</span>
            </button>
            <button type="button" class="card card-press row-between" style="padding:11px 13px;background:rgba(255,255,255,0.1);border:1.5px solid rgba(250,204,21,0.45);color:#fff;" data-action="mock-start-core" data-subjid="fire_sci" data-count="25" data-mins="30">
              <div style="text-align:left;">
                <div style="font-size:12.5px;font-weight:900;" class="text-yellow">🔥 116 火災學 25 題實戰模考（35%）</div>
                <div style="font-size:10.5px;color:#CBD5E1;">由 ${fsCount} 題有效火災學庫抽題（未寫優先）• 限時 30 分鐘</div>
              </div>
              <span class="text-yellow" style="font-size:12px;font-weight:900;">開考 ➔</span>
            </button>
            <button type="button" class="card card-red card-press row-between" style="padding:11px 13px;text-align:left;" data-action="mock-start-core" data-subjid="core_both" data-count="50" data-mins="60">
              <div>
                <div style="font-size:12.5px;font-weight:900;">🎯 兩大加權主科綜合 50 題強化模考（法規25＋火災25）</div>
                <div style="font-size:10.5px;color:#FEE2E2;">合計 ${flCount + fsCount} 題大庫抽題 • 限時 60 分鐘</div>
              </div>
              <span style="font-size:12px;font-weight:900;">開考 ➔</span>
            </button>
          </div>
        </div>

        <div class="card col-lg fade-in">
          <div style="font-size:15.5px;font-weight:900;">🏛️ 考選部 111–115 原卷全真模考</div>
          <div style="font-size:11.5px;line-height:1.55;" class="text-muted">
            直接演練完整年度原卷（自動排除已移出之爆竹煙火舊題；111–112舊制法英自動分卷為50題法學＋50題英文），交卷自動幫你在「進度表 → 25 格歷屆矩陣」打卡！
          </div>
          <div class="row" style="gap:5px;">
            ${years.map((y) => `
              <button type="button" class="btn btn-xs flex-1 ${mockYear === y ? "btn-red" : "btn-mist"}" data-action="mock-select-year" data-year="${y}">${y}年</button>
            `).join("")}
          </div>
          <div class="col-sm">
            ${SUBJECT_CONFIG.map((s) => {
              const paperQs = allQuestions.filter(
                (q) => q.is_past_exam && Number(q.exam_year) === mockYear && q.subject === s.name && q.legal_status !== "OUT_OF_SCOPE_116"
              );
              const done = Boolean(state.pastExamDone[`${mockYear}-${s.id}`]);
              if (s.id === "law_eng" && paperQs.length > 60) {
                const lawQs = paperQs.filter((q) => q.q_id.includes("-L"));
                const engQs = paperQs.filter((q) => q.q_id.includes("-E"));
                return `
                  <button type="button" class="card card-press row-between" style="padding:11px 13px;background:var(--fire-mist);" data-action="mock-start-paper" data-year="${mockYear}" data-subjid="${s.id}" data-subfilter="law">
                    <div style="text-align:left;">
                      <div style="font-size:12.5px;font-weight:900;">⚖️ ${mockYear}年 法學知識（舊制分卷） ${done ? '<span class="pill pill-green">已考過</span>' : ""}</div>
                      <div style="font-size:10.5px;" class="text-muted">${lawQs.length} 題（憲法＋法緒）• 限時 60 分鐘</div>
                    </div>
                    <span class="text-red" style="font-size:12px;font-weight:900;">開考 ➔</span>
                  </button>
                  <button type="button" class="card card-press row-between" style="padding:11px 13px;background:var(--fire-mist);" data-action="mock-start-paper" data-year="${mockYear}" data-subjid="${s.id}" data-subfilter="eng">
                    <div style="text-align:left;">
                      <div style="font-size:12.5px;font-weight:900;">🔤 ${mockYear}年 英文（舊制分卷） ${done ? '<span class="pill pill-green">已考過</span>' : ""}</div>
                      <div style="font-size:10.5px;" class="text-muted">${engQs.length} 題（字彙・克漏字・閱讀）• 限時 60 分鐘</div>
                    </div>
                    <span class="text-red" style="font-size:12px;font-weight:900;">開考 ➔</span>
                  </button>
                `;
              }
              const mins = paperQs.length >= 40 ? 60 : paperQs.length >= 20 ? 30 : 15;
              return `
                <button type="button" class="card card-press row-between" style="padding:11px 13px;background:var(--fire-mist);${s.isCoreWeighted ? "border-left:3px solid var(--fire-red);" : ""}" data-action="mock-start-paper" data-year="${mockYear}" data-subjid="${s.id}" ${paperQs.length === 0 ? "disabled" : ""}>
                  <div style="text-align:left;">
                    <div style="font-size:12.5px;font-weight:900;">${s.icon} ${mockYear}年 ${escapeHtml(s.short)} ${s.isCoreWeighted ? '<span class="pill pill-red">35%</span>' : ""} ${done ? '<span class="pill pill-green">已考過</span>' : ""}</div>
                    <div style="font-size:10.5px;" class="text-muted">${paperQs.length} 題（現行有效）• 限時 ${mins} 分鐘</div>
                  </div>
                  <span class="text-red" style="font-size:12px;font-weight:900;">開考 ➔</span>
                </button>
              `;
            }).join("")}
          </div>
        </div>

        <div class="card col-lg">
          <div style="font-size:15px;font-weight:900;">⚡ 隨機綜合實戰模考</div>
          <div class="col">
            <button type="button" class="card card-navy card-press row-between" style="text-align:left;" data-action="mock-start" data-count="10" data-mins="10">
              <div>
                <div style="font-size:13.5px;font-weight:900;" class="text-yellow">⚡ 10 題精準快模 (10分鐘)</div>
                <div style="font-size:11px;color:#CBD5E1;margin-top:2px;">通勤快速保持手感</div>
              </div>
              <span class="text-yellow" style="font-weight:900;">開考 ➔</span>
            </button>
            <button type="button" class="card card-red card-press row-between" style="text-align:left;" data-action="mock-start" data-count="25" data-mins="30">
              <div>
                <div style="font-size:13.5px;font-weight:900;">🔥 25 題全科綜合模考 (30分鐘)</div>
                <div style="font-size:11px;color:#FEE2E2;margin-top:2px;">由全題庫 ${validCount} 題隨機抽題</div>
              </div>
              <span style="font-weight:900;">開考 ➔</span>
            </button>
          </div>
        </div>
      `;
      return;
    }

    const qList = ms.qIds.map((id) => allQuestions.find((x) => x.q_id === id)).filter(Boolean);
    const q = qList[ms.idx] || qList[0];
    const chosen = ms.answers[ms.idx];
    const mockOptOrder = ms.shuffleOptions
      ? getShuffledOptionOrder(q, Number(ms.optionSeed || 1))
      : ["A", "B", "C", "D"];
    const isMockOptShuffled = mockOptOrder.some((k, idx) => k !== ["A", "B", "C", "D"][idx]);

    container.innerHTML = topSwitch + `
      <div class="card card-navy row-between" style="padding:11px 14px;">
        <div style="font-size:12px;font-weight:900;">${escapeHtml(ms.title || "模考")} • ${ms.idx + 1}/${qList.length}</div>
        <div id="mock-timer-text" class="font-mono text-yellow" style="font-size:16px;font-weight:900;">${formatMMSS(ms.secondsLeft)}</div>
        <button type="button" class="btn btn-sm btn-red" data-action="mock-submit">交卷</button>
      </div>

      <div class="card col-lg">
        <div class="row-between">
          <div class="row wrap" style="gap:5px;">
            <span class="pill pill-mist">${escapeHtml(q.subject)} (${q.exam_year === 116 ? "116精編" : `${q.exam_year}年`})</span>
            ${isMockOptShuffled ? '<span class="pill pill-navy">🔀 選項已重排</span>' : ""}
          </div>
          <button type="button" class="btn btn-xs ${ms.flagged[ms.idx] ? "btn-red" : "btn-mist"}" data-action="mock-flag">
            🚩 ${ms.flagged[ms.idx] ? "已標記待查" : "標記待查"}
          </button>
        </div>
        <div style="font-size:14.5px;font-weight:900;line-height:1.6;">${escapeHtml(formatLawReadable(q.stem))}</div>
        ${renderFigureHtml(q)}
        <div class="col">
          ${["A", "B", "C", "D"].map((displayLetter, slotIdx) => {
            const origKey = mockOptOrder[slotIdx];
            return `
              <button type="button" class="opt-btn ${chosen === origKey ? "opt-selected" : ""}" data-action="mock-pick" data-opt="${origKey}">
                <span class="opt-badge">${displayLetter}</span>
                <span>${escapeHtml(formatLawReadable(q.options[origKey]))}</span>
              </button>
            `;
          }).join("")}
        </div>
        <div class="grid-2">
          <button type="button" class="btn btn-mist" data-action="mock-jump" data-idx="${Math.max(0, ms.idx - 1)}" ${ms.idx === 0 ? "disabled" : ""}>◀ 上一題</button>
          <button type="button" class="btn btn-navy-white" data-action="mock-jump" data-idx="${Math.min(qList.length - 1, ms.idx + 1)}" ${ms.idx + 1 >= qList.length ? "disabled" : ""}>下一題 ▶</button>
        </div>
      </div>

      <div class="card col-sm">
        <div style="font-size:11px;font-weight:900;" class="text-muted">畫卡題號矩陣（已即時存檔，重整不遺失）</div>
        <div class="grid-10">
          ${qList.map((_, i) => `
            <button type="button" class="matrix-cell" style="background:${ms.flagged[i] ? "var(--fire-orange)" : ms.answers[i] ? "var(--fire-green)" : "var(--fire-mist)"};color:${ms.flagged[i] || ms.answers[i] ? "#fff" : "var(--ink-muted)"};${i === ms.idx ? "outline:2.5px solid var(--fire-red);" : ""}" data-action="mock-jump" data-idx="${i}">
              ${i + 1}
            </button>
          `).join("")}
        </div>
      </div>
    `;
    return;
  }

  // 3. Card Practice Mode
  const qs = getFilteredPracticeQs(state, runtime, allQuestions);
  const curIdx = resolvePracticeIndex(qs, state, runtime);
  const q = curIdx >= 0 ? qs[curIdx] : null;
  const inWrongDrill = Boolean(runtime.wrongDrillIds && runtime.wrongDrillIds.length > 0);
  const inTagDrill = Boolean(runtime.tagDrill && runtime.tagDrill.qIds?.length > 0);
  const shuffleSeed = Number(pr.shuffleSeed || runtime.practiceShuffleSeed || 1);
  const optionOrder = q && pr.shuffleOptions
    ? getShuffledOptionOrder(q, shuffleSeed)
    : null;
  const unansweredInSet = qs.reduce((acc, item) => acc + (state.answeredMap[item.q_id] ? 0 : 1), 0);
  const canStepNav = qs.length > 1 || Boolean(pr.unansweredOnly && runtime.practicePinnedQId);

  const drillRandomBar = `
    <div class="row wrap" style="gap:5px;margin-top:6px;">
      <button type="button" class="btn btn-xs ${pr.shuffleMode ? "btn-yellow" : "btn-glass"}" data-action="practice-toggle-shuffle">
        ${pr.shuffleMode ? "🔀 隨機題序：開" : "🔀 隨機題序"}
      </button>
      <button type="button" class="btn btn-xs ${pr.shuffleOptions ? "btn-yellow" : "btn-glass"}" data-action="practice-toggle-opt-shuffle">
        ${pr.shuffleOptions ? "🎲 選項隨機：開" : "🎲 選項隨機"}
      </button>
      ${(pr.shuffleMode || pr.shuffleOptions) ? `<button type="button" class="btn btn-xs btn-glass" data-action="practice-reshuffle">🔄 換一批</button>` : ""}
    </div>
  `;

  // Relevant diagnostic tag chips for the currently selected subject
  const visibleTags = (pr.subject === "ALL" || pr.subject === CORE_70_SUBJECT_VALUE)
    ? DIAGNOSTIC_TAGS
    : DIAGNOSTIC_TAGS.filter((t) => t.subject === pr.subject);

  container.innerHTML = topSwitch + `
    ${inWrongDrill ? `
      <div class="card card-amber col-sm" style="padding:10px 13px;">
        <div class="row-between">
          <div style="font-size:12px;font-weight:900;">🧯 錯題連續滅火模式（剩餘 ${qs.length} 題）</div>
          <button type="button" class="btn btn-xs btn-white" data-action="exit-wrong-drill">退出錯題模式</button>
        </div>
        <div class="row wrap" style="gap:5px;">
          <button type="button" class="btn btn-xs ${pr.shuffleMode ? "btn-navy" : "btn-white"}" data-action="practice-toggle-shuffle">
            ${pr.shuffleMode ? "🔀 隨機題序：開" : "🔀 隨機題序"}
          </button>
          <button type="button" class="btn btn-xs ${pr.shuffleOptions ? "btn-navy" : "btn-white"}" data-action="practice-toggle-opt-shuffle">
            ${pr.shuffleOptions ? "🎲 選項隨機：開" : "🎲 選項隨機"}
          </button>
          ${(pr.shuffleMode || pr.shuffleOptions) ? `<button type="button" class="btn btn-xs btn-white" data-action="practice-reshuffle">🔄 換一批</button>` : ""}
        </div>
      </div>
    ` : inTagDrill ? `
      <div class="card card-navy col-sm" style="padding:10px 13px;">
        <div class="row-between">
          <div class="min-w-0">
            <div style="font-size:10px;color:#CBD5E1;font-weight:800;">🎯 ${runtime.tagDrill.kind === "law" ? "母法條文專刷" : "考點弱點專刷"}（共 ${qs.length} 題）</div>
            <div style="font-size:12.5px;font-weight:900;" class="text-yellow">${escapeHtml(formatLawReadable(runtime.tagDrill.label))}</div>
          </div>
          <button type="button" class="btn btn-xs btn-glass shrink-0" data-action="exit-tag-drill">退出專刷</button>
        </div>
        ${drillRandomBar}
      </div>
    ` : `
      <div class="card col-sm" style="padding:12px;">
        <div class="row wrap" style="gap:5px;">
          ${[
            { id: "ALL", label: `全部 (${qs.length})` },
            { id: "S", label: "🔥 116 S級" },
            { id: "AMENDED", label: "⚠️ 舊題新解" },
            { id: "CONCEPT", label: "💡 零公式觀念" }
          ].map((f) => `
            <button type="button" class="btn btn-xs ${pr.filter === f.id ? "btn-red" : "btn-mist"}" data-action="practice-filter" data-filter="${f.id}">${f.label}</button>
          `).join("")}
        </div>

        <div class="chip-row" style="padding-top:2px;">
          ${["ALL", "116", "115", "114", "113", "112", "111"].map((y) => `
            <button type="button" class="btn btn-xs shrink-0 ${(pr.year || "ALL") === y ? "btn-navy" : "btn-mist"}" data-action="practice-year" data-year="${y}">
              ${y === "ALL" ? "全年度" : y === "116" ? "🔥 116精編" : `${y}年`}
            </button>
          `).join("")}
          <button type="button" class="btn btn-xs shrink-0 ${pr.unansweredOnly ? "btn-red" : "btn-mist"}" data-action="practice-toggle-unanswered">
            ${pr.unansweredOnly ? "✅ 僅看未寫" : "⬜ 僅看未寫"}
          </button>
        </div>

        <div class="row" style="gap:6px;">
          <select class="select flex-1" data-action="practice-subject" aria-label="篩選考科">
            <option value="ALL" ${pr.subject === "ALL" ? "selected" : ""}>全部五大考科</option>
            <option value="${CORE_70_SUBJECT_VALUE}" ${pr.subject === CORE_70_SUBJECT_VALUE ? "selected" : ""}>🎯 兩大加權主科 70%（法規＋火災學）</option>
            ${SUBJECT_CONFIG.map((s) => `<option value="${escapeHtml(s.name)}" ${pr.subject === s.name ? "selected" : ""}>${escapeHtml(s.short)}${s.isCoreWeighted ? " (35%)" : " (10%)"}</option>`).join("")}
          </select>
          <button type="button" class="btn btn-xs ${pr.hideOutScope || !allQuestions.some((item) => item.legal_status === "OUT_OF_SCOPE_116") ? "btn-green" : "btn-mist"} shrink-0" data-action="practice-toggle-scope">
            ${!allQuestions.some((item) => item.legal_status === "OUT_OF_SCOPE_116") ? "✅ 100% 純116範圍" : pr.hideOutScope ? "✅ 隱藏非116" : "👁️ 顯示非116"}
          </button>
        </div>

        <div class="row wrap" style="gap:5px;padding-top:2px;">
          <button type="button" class="btn btn-xs ${pr.shuffleMode ? "btn-navy" : "btn-mist"}" data-action="practice-toggle-shuffle">
            ${pr.shuffleMode ? "🔀 隨機題序：開" : "🔀 隨機題序"}
          </button>
          <button type="button" class="btn btn-xs ${pr.shuffleOptions ? "btn-navy" : "btn-mist"}" data-action="practice-toggle-opt-shuffle">
            ${pr.shuffleOptions ? "🎲 選項隨機：開" : "🎲 選項隨機"}
          </button>
          ${(pr.shuffleMode || pr.shuffleOptions) ? `<button type="button" class="btn btn-xs btn-white" data-action="practice-reshuffle">🔄 換一批</button>` : ""}
          ${pr.subject === "法學知識與英文" ? `
            <button type="button" class="btn btn-xs ${pr.lawOnlyInLawEng ? "btn-red" : "btn-mist"}" data-action="practice-toggle-law-only">
              ${pr.lawOnlyInLawEng ? "✅ ⚖️ 只刷法條（已略過英文）" : "⚖️ 只刷法條（略過英文）"}
            </button>
          ` : ""}
        </div>

        ${visibleTags.length > 0 ? `
          <div class="chip-row" style="padding-top:2px;">
            <button type="button" class="btn btn-xs shrink-0 ${(pr.tag || "ALL") === "ALL" ? "btn-navy" : "btn-mist"}" data-action="practice-tag" data-tag="ALL">🏷️ 全考點</button>
            ${visibleTags.map((t) => `
              <button type="button" class="btn btn-xs shrink-0 ${pr.tag === t.id ? "btn-red" : "btn-mist"}" data-action="practice-tag" data-tag="${t.id}">
                ${t.icon} ${escapeHtml(formatLawReadable(t.label))}
              </button>
            `).join("")}
          </div>
        ` : ""}

        <input type="search" id="practice-search-input" class="input" placeholder="🔍 搜尋關鍵字（例：罰鍰、閃燃、住警器、救護車、抽孔、亞酸化銅...）" value="${escapeHtml(pr.searchQuery || "")}">
      </div>
    `}

    ${q ? `
      <div class="row-between wrap" style="padding:0 4px;gap:6px;font-size:11px;font-weight:800;">
        <span class="text-muted">第 ${curIdx + 1} / ${qs.length} 題 • 剩 ${unansweredInSet} 未寫 (${escapeHtml(q.q_id)})</span>
        <div class="row" style="gap:5px;">
          <button type="button" class="btn btn-xs btn-white" data-action="practice-prev" ${!canStepNav ? "disabled" : ""}>◀ 上一題</button>
          <button type="button" class="btn btn-xs btn-mist" data-action="practice-random-jump" ${qs.length <= 1 ? "disabled" : ""}>🎲 隨機跳題</button>
          <button type="button" class="btn btn-xs btn-white" data-action="practice-next" ${!canStepNav ? "disabled" : ""}>下一題 ▶</button>
        </div>
      </div>
      ${renderQuestionCardHtml(q, runtime.practiceSelected, "practice-pick", "practice-next", "practice", runtime.practiceAiStyle, state.pocketCards, runtime.animStates, optionOrder)}
    ` : pr.unansweredOnly ? `
      <div class="card card-green col" style="text-align:center;padding:24px 16px;">
        <div style="font-size:36px;">🎉</div>
        <div style="font-size:14.5px;font-weight:900;">本篩選條件的未寫題已全部刷完！</div>
        <div style="font-size:11.5px;line-height:1.6;" class="text-muted">太強了！你可以關閉「僅看未寫」並開啟「🔀 隨機題序＋🎲 選項隨機」進入總複習，或切換其他考科繼續衝刺。</div>
        <button type="button" class="btn btn-navy btn-full" data-action="practice-toggle-unanswered">🔄 關閉「僅看未寫」開始總複習</button>
      </div>
    ` : `
      <div class="card col" style="text-align:center;padding:24px 16px;">
        <div style="font-size:12.5px;font-weight:800;" class="text-muted">
          此篩選條件下尚無題目，請切換考點標籤、年度或清除搜尋字。
        </div>
        <button type="button" class="btn btn-mist btn-full" data-action="practice-reset-filters">🔄 重設篩選條件</button>
      </div>
    `}
  `;
}
