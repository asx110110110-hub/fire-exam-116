import { computeProgressMetrics, getDualCountdowns, getRankInfo } from "../core/scoring.js";
import { escapeHtml, formatDateTimeShort } from "../core/utils.js";

export function renderHome(container, ctx) {
  const { state, allQuestions, allChapters, allEssays } = ctx;
  const cd = getDualCountdowns();
  const m = computeProgressMetrics(state, allQuestions, allChapters, allEssays);
  const r = getRankInfo(state.xp);
  const xpPct = Math.min(100, Math.round((state.xp / r.next) * 100));
  const wrongCount = Object.keys(state.wrongMap).length;

  const regText =
    cd.regStatus === "open"
      ? `🚨 報名開放中！剩 ${cd.regDays} 天`
      : cd.regStatus === "before"
        ? `距離 3/9 報名剩 ${cd.regDays} 天`
        : "✅ 116 報名已截止";

  const hasActiveMock = Boolean(state.mockSession && state.mockSession.active);
  const lastLabel = hasActiveMock
    ? `⏱️ 進行中模考：第 ${(state.mockSession.idx || 0) + 1}/${state.mockSession.qIds.length} 題`
    : state.readingSession?.lastActivityLabel;

  const borderColor =
    m.displayAvg >= 60 ? "var(--fire-green)" : m.displayAvg >= 55 ? "var(--fire-yellow)" : "var(--fire-red)";

  container.innerHTML = `
    <!-- 雙倒數 -->
    <div class="grid-2 fade-in">
      <div class="card ${cd.regStatus === "open" ? "card-red" : "card-navy"}" style="padding:12px;">
        <div style="font-size:10px;font-weight:700;opacity:0.85;">📝 網路報名 116/3/9~3/18</div>
        <div style="font-size:13px;font-weight:900;margin-top:4px;" class="text-yellow">${regText}</div>
      </div>
      <div class="card card-red" style="padding:12px;">
        <div style="font-size:10px;font-weight:700;opacity:0.9;">✍️ 一試筆試 116/6/12~13</div>
        <div style="font-size:13px;font-weight:900;margin-top:2px;">
          倒數 <span style="font-size:21px;" class="text-yellow">${cd.examDays}</span> 天
        </div>
      </div>
    </div>

    ${lastLabel ? `
      <!-- 接續上次閱讀／作答 -->
      <button type="button" class="card card-amber card-press row-between" style="width:100%;text-align:left;padding:12px 14px;" data-action="resume-last">
        <div class="min-w-0">
          <div style="font-size:10px;font-weight:900;" class="text-orange">▶ 已自動儲存上次進度・一鍵接續</div>
          <div style="font-size:13px;font-weight:900;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(lastLabel)}</div>
          <div style="font-size:10px;font-weight:700;" class="text-muted">上次紀錄：${formatDateTimeShort(state.readingSession?.lastActivityAt || state.updatedAt)}</div>
        </div>
        <span class="pill pill-red shrink-0">繼續 ➔</span>
      </button>
    ` : ""}

    <!-- 上榜門檻摘要卡 -->
    <div class="card card-press col fade-in" style="border:2px solid ${borderColor};cursor:pointer;" data-action="switch-tab" data-tab="progress">
      <div class="row-between">
        <div style="font-size:12.5px;font-weight:900;">📊 116 上榜門檻雷達（實戰含申論/作文）</div>
        <span class="pill ${m.paceStatus === "ahead" ? "pill-green" : m.paceStatus === "behind" ? "pill-red" : "pill-navy"}">${m.paceLabel}</span>
      </div>
      <div class="stat-grid">
        <div class="stat-cell">
          <div class="stat-lbl">預估總平均</div>
          <div class="stat-val ${m.displayAvg >= 60 ? "text-green" : m.displayAvg >= 55 ? "text-orange" : "text-red"}">${m.displayAvg}<span style="font-size:11px;">分</span></div>
        </div>
        <div class="stat-cell">
          <div class="stat-lbl">陪跑圖卡已讀</div>
          <div class="stat-val">${m.readCards}<span style="font-size:11px;" class="text-muted">/${m.totalCards}</span></div>
        </div>
        <div class="stat-cell">
          <div class="stat-lbl">核心藍圖</div>
          <div class="stat-val">${m.blueprintDone}<span style="font-size:11px;" class="text-muted">/15</span></div>
        </div>
      </div>
      <div class="row-between" style="font-size:11px;font-weight:700;">
        <span class="text-muted">今日戰績：答 ${m.todayLog.answers} 題・讀 ${m.todayLog.cardsRead} 卡・申論 ${m.todayLog.essays} 篇</span>
        <span class="text-red" style="font-weight:900;">進度詳情 ➔</span>
      </div>
    </div>

    <!-- 母法核實徽章 -->
    <button type="button" class="card card-green card-press row-between" style="width:100%;padding:10px 13px;text-align:left;" data-action="open-law-vault" data-subtab="laws">
      <div style="font-size:11px;font-weight:900;line-height:1.45;" class="text-green">
        ✅ 中華民國現行母法核實｜消防法113/11/29・檢修辦法115/02/25・災防法114/05/28・緊醫法納考
      </div>
      <span class="text-green shrink-0" style="font-weight:900;">↗</span>
    </button>

    <!-- 陪跑教室 Hero -->
    <div class="card card-navy card-press col" style="cursor:pointer;" data-action="switch-tab" data-tab="coach" data-submode="list">
      <div class="row-between">
        <span class="pill pill-yellow">🎓 陪跑教室 SOP 2.2</span>
        <span style="font-size:11px;font-weight:700;color:#CBD5E1;">${allChapters.length} 大章節・閱讀即自動存檔</span>
      </div>
      <div style="font-size:17px;font-weight:900;">圖卡重點遮蔽 ➔ 讀完立即快考</div>
      <div style="font-size:12px;color:#CBD5E1;line-height:1.5;">
        涵蓋消防法、災防法(114新修)、緊醫法、公共危險物品與火災學核心。每次翻卡、挖空揭曉皆即時自動備份！
      </div>
      <div class="row-between text-yellow" style="font-size:12px;font-weight:900;padding-top:4px;">
        <span>🔥 進入陪跑教室</span>
        <span>開始學習 ➔</span>
      </div>
    </div>

    <!-- 四大核心模組 -->
    <div class="grid-2">
      <button type="button" class="card card-press col" style="text-align:left;min-height:112px;justify-content:space-between;" data-action="switch-tab" data-tab="practice" data-submode="card">
        <div class="row-between">
          <span style="font-size:22px;">🎴</span>
          <span class="pill pill-red">${allQuestions.filter((q) => q.legal_status !== "OUT_OF_SCOPE_116").length} 題</span>
        </div>
        <div>
          <div style="font-size:14px;font-weight:900;">翻卡刷題＆快閃</div>
          <div style="font-size:11px;" class="text-muted">舊題新解＋關鍵字搜尋</div>
        </div>
      </button>

      <button type="button" class="card card-press col" style="text-align:left;min-height:112px;justify-content:space-between;" data-action="switch-tab" data-tab="practice" data-submode="mock">
        <div class="row-between">
          <span style="font-size:22px;">⏱️</span>
          <span class="pill ${hasActiveMock ? "pill-orange" : "pill-navy"}">${hasActiveMock ? "進行中" : "可中斷續考"}</span>
        </div>
        <div>
          <div style="font-size:14px;font-weight:900;">1:1 全真模擬考</div>
          <div style="font-size:11px;" class="text-muted">倒數畫卡＋交卷逐題詳解</div>
        </div>
      </button>

      <button type="button" class="card card-press col" style="text-align:left;min-height:112px;justify-content:space-between;" data-action="switch-tab" data-tab="essay">
        <div class="row-between">
          <span style="font-size:22px;">✍️</span>
          <span class="pill pill-orange">含國文作文</span>
        </div>
        <div>
          <div style="font-size:14px;font-weight:900;">申論＆作文工坊</div>
          <div style="font-size:11px;" class="text-muted">草稿即時存＋AI批改</div>
        </div>
      </button>

      <button type="button" class="card card-press col" style="text-align:left;min-height:112px;justify-content:space-between;" data-action="switch-tab" data-tab="wrong">
        <div class="row-between">
          <span style="font-size:22px;">🧯</span>
          <span class="pill ${wrongCount > 0 ? "pill-red" : "pill-green"}">${wrongCount} 題待滅</span>
        </div>
        <div>
          <div style="font-size:14px;font-weight:900;">錯題滅火＆口袋卡</div>
          <div style="font-size:11px;" class="text-muted">一鍵連刷・連對3次清零</div>
        </div>
      </button>
    </div>

    <!-- 職階經驗條 -->
    <div class="card col-sm" style="padding:13px 15px;">
      <div class="row-between" style="font-size:12px;font-weight:900;">
        <span>🏅 消防職階：${r.title} (Lv.${r.lv})</span>
        <span class="text-red">${state.xp} / ${r.next} XP</span>
      </div>
      <div class="bar-track">
        <div class="bar-fill" style="width:${xpPct}%;background:linear-gradient(90deg,var(--fire-red),var(--fire-orange));"></div>
      </div>
    </div>
  `;
}
