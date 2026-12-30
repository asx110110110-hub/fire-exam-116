import { computeProgressMetrics, getDualCountdowns, getRankInfo } from "../core/scoring.js";
import { escapeHtml, formatDateTimeShort } from "../core/utils.js";
import { ANIMATION_IDS, renderAnimationHtml } from "./animations.js?v=5.1.0";

const HOME_SPOTLIGHT_ANIMS = [
  { id: "anim-ev-battery", label: "🔋 電動車熱失控" },
  { id: "anim-fire-calc-formulas", label: "🧮 必考計算公式" },
  { id: "anim-electric-spontaneous", label: "⚡ 電氣＆自燃" },
  { id: "anim-fire-osh-whistle", label: "🛡️ 職安＆吹哨" },
  { id: "anim-flashover-backdraft", label: "🔥 閃燃 vs 複燃" },
  { id: "anim-ems-system", label: "🚑 緊醫法流程" }
];

export function renderHome(container, ctx) {
  const { state, runtime, allQuestions, allChapters, allEssays } = ctx;
  const cd = getDualCountdowns();
  const m = computeProgressMetrics(state, allQuestions, allChapters, allEssays);
  const r = getRankInfo(state.xp);
  const xpPct = Math.min(100, Math.round((state.xp / r.next) * 100));
  const wrongCount = Object.keys(state.wrongMap).length;
  const activeHomeAnim = runtime.homeAnimId || "anim-ev-battery";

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
    m.displayAvg >= 60
      ? "var(--fire-green)"
      : m.displayAvg >= 50
        ? "var(--fire-yellow)"
        : "var(--fire-red)";

  const coreVal = state.progressGaugeMode === "target" ? m.weightedCoreTarget : m.weightedCoreScore;
  const coreValidCount = allQuestions.filter(
    (q) =>
      q.legal_status !== "OUT_OF_SCOPE_116" &&
      (q.subject === "消防與災害防救法規概要" || q.subject === "火災學概要")
  ).length;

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

    <!-- 🎯 一鍵直擊兩大加權主科（70%）強化專區 -->
    <button type="button" class="card card-red card-press row-between fade-in" style="width:100%;text-align:left;padding:12px 14px;" data-action="quick-drill-core70">
      <div class="min-w-0">
        <div style="font-size:10px;font-weight:900;color:#FEF08A;">🔥 v5.1 阿摩海量級・兩大主科 70% 純 116 專攻（${coreValidCount} 題精編＋歷屆）</div>
        <div style="font-size:13.5px;font-weight:900;margin-top:2px;">🎯 一鍵直刷兩大加權主科未寫題（含亂數洗牌）</div>
        <div style="font-size:10.5px;color:#FEE2E2;margin-top:2px;">64 條現行母法 100% 高密度覆蓋・0 題非 116 爆竹舊題・100% 四選項拆彈</div>
      </div>
      <span class="pill pill-yellow shrink-0">開刷 ➔</span>
    </button>

    <!-- 🎬 首頁直達：互動動畫＆視覺圖解精選（開 APP 立刻看得到、點得動！） -->
    <div class="card col fade-in" style="border:2px solid var(--fire-navy);">
      <div class="row-between">
        <div>
          <div style="font-size:13.5px;font-weight:900;">🎬 116 兩大加權科互動動畫圖解（共 ${ANIMATION_IDS.length} 組）</div>
          <div style="font-size:11px;" class="text-muted">點擊下方主題或圖內分頁立即切換動態剖析・全部免費離線可用</div>
        </div>
        <button type="button" class="btn btn-xs btn-red shrink-0" data-action="open-anim-gallery" data-animid="${escapeHtml(activeHomeAnim)}">
          全部 ${ANIMATION_IDS.length} 組 ➔
        </button>
      </div>
      <div class="chip-row">
        ${HOME_SPOTLIGHT_ANIMS.map((item) => `
          <button type="button" class="btn btn-xs shrink-0 ${activeHomeAnim === item.id ? "btn-navy" : "btn-mist"}" data-action="home-anim-pick" data-animid="${item.id}">
            ${item.label}
          </button>
        `).join("")}
      </div>
      ${renderAnimationHtml(activeHomeAnim, runtime.animStates)}
    </div>

    <!-- 上榜門檻摘要卡（考選部官方 35/35/10/10/10 加權） -->
    <div class="card card-press col fade-in" style="border:2px solid ${borderColor};cursor:pointer;" data-action="switch-tab" data-tab="progress">
      <div class="row-between">
        <div style="font-size:12px;font-weight:900;">📊 116 官方加權落點雷達（法規35%＋火災學35%）</div>
        <span class="pill ${m.paceStatus === "ahead" ? "pill-green" : m.paceStatus === "behind" ? "pill-red" : "pill-navy"}">${m.paceLabel}</span>
      </div>
      <div class="stat-grid">
        <div class="stat-cell">
          <div class="stat-lbl">官方加權總分</div>
          <div class="stat-val ${m.displayAvg >= 60 ? "text-green" : m.displayAvg >= 50 ? "text-orange" : "text-red"}">${m.displayAvg}<span style="font-size:11px;">分</span></div>
        </div>
        <div class="stat-cell">
          <div class="stat-lbl">兩大專業(占70)</div>
          <div class="stat-val text-red">${coreVal}<span style="font-size:11px;" class="text-muted">/70</span></div>
        </div>
        <div class="stat-cell">
          <div class="stat-lbl">精讀圖卡 / 藍圖</div>
          <div class="stat-val">${m.readCards}<span style="font-size:11px;" class="text-muted">/${m.totalCards}</span></div>
        </div>
      </div>
      <div class="row-between" style="font-size:11px;font-weight:700;">
        <span class="text-muted">今日戰績：答 ${m.todayLog.answers} 題・讀 ${m.todayLog.cardsRead} 卡・申論 ${m.todayLog.essays} 篇</span>
        <span class="text-red" style="font-weight:900;">弱點診斷 ➔</span>
      </div>
    </div>

    <!-- 母法核實 & 116 範圍汰除快速入口 -->
    <button type="button" class="card card-green card-press row-between" style="width:100%;padding:10px 13px;text-align:left;" data-action="open-law-vault" data-subtab="laws">
      <div style="font-size:11px;font-weight:900;line-height:1.45;" class="text-green">
        ✅ MOJ 現行母法 64 條 100% 題庫覆蓋（白話條號排版）｜考頻熱度・數字罰則速查表・116 必考 vs 汰除範圍
      </div>
      <span class="text-green shrink-0" style="font-weight:900;">↗</span>
    </button>

    <!-- 陪跑教室 Hero -->
    <div class="card card-navy card-press col" style="cursor:pointer;" data-action="switch-tab" data-tab="coach" data-submode="list">
      <div class="row-between">
        <span class="pill pill-yellow">🎓 旗艦動畫陪跑 v5.1</span>
        <span style="font-size:11px;font-weight:700;color:#CBD5E1;">${allChapters.length} 大章節・${m.totalCards} 張圖卡＋遮蔽背誦</span>
      </div>
      <div style="font-size:17px;font-weight:900;">互動動畫圖解 ➔ 遮蔽挖空 ➔ 立即快考</div>
      <div style="font-size:12px;color:#CBD5E1;line-height:1.5;">
        兩大加權主科（70%）獨家內建閃燃/複燃、電氣自燃五機制、火災學公式速解、職安吹哨與 3000 倍通報、電動車鋰電池熱失控、公危倉庫、LPG串接等 ${ANIMATION_IDS.length} 組互動動畫圖卡！
      </div>
      <div class="row-between text-yellow" style="font-size:12px;font-weight:900;padding-top:4px;">
        <span>🔥 進入旗艦陪跑教室</span>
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
          <div style="font-size:14px;font-weight:900;">四選項拆彈刷題</div>
          <div style="font-size:11px;" class="text-muted">防背位置洗牌＋主科/純法條篩選</div>
        </div>
      </button>

      <button type="button" class="card card-press col" style="text-align:left;min-height:112px;justify-content:space-between;" data-action="switch-tab" data-tab="practice" data-submode="mock">
        <div class="row-between">
          <span style="font-size:22px;">⏱️</span>
          <span class="pill ${hasActiveMock ? "pill-orange" : "pill-navy"}">${hasActiveMock ? "進行中" : "可中斷續考"}</span>
        </div>
        <div>
          <div style="font-size:14px;font-weight:900;">1:1 全真模擬考</div>
          <div style="font-size:11px;" class="text-muted">116主科25題模考＋111–115原卷</div>
        </div>
      </button>

      <button type="button" class="card card-press col" style="text-align:left;min-height:112px;justify-content:space-between;" data-action="switch-tab" data-tab="essay">
        <div class="row-between">
          <span style="font-size:22px;">✍️</span>
          <span class="pill pill-orange">含拍照/相簿AI批改</span>
        </div>
        <div>
          <div style="font-size:14px;font-weight:900;">申論＆作文工坊</div>
          <div style="font-size:11px;" class="text-muted">${allEssays.length} 題高分擬答＋完整核心考點</div>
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
