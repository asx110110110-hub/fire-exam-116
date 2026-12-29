import { BLUEPRINT_15, SUBJECT_CONFIG } from "../data/config.js";
import { computeProgressMetrics } from "../core/scoring.js";
import { escapeHtml } from "../core/utils.js";

export function renderProgress(container, ctx) {
  const { state, allQuestions, allChapters, allEssays } = ctx;
  const m = computeProgressMetrics(state, allQuestions, allChapters, allEssays);
  const gaugePct = Math.min(100, Math.max(0, m.displayAvg));
  const years = [111, 112, 113, 114, 115];

  const gaugeColor =
    m.displayAvg >= 60 ? "var(--fire-green)" : m.displayAvg >= 55 ? "var(--fire-yellow)" : "var(--fire-red)";

  container.innerHTML = `
    <!-- 55 / 60 上榜雙線儀表板 -->
    <div class="card card-navy col-lg fade-in">
      <div class="row-between">
        <div style="font-size:12.5px;font-weight:900;" class="text-yellow">🎯 116 上榜門檻雙線儀表板</div>
        <div style="background:rgba(255,255,255,0.12);padding:3px;border-radius:11px;display:flex;gap:3px;">
          <button type="button" class="btn btn-xs ${state.progressGaugeMode === "actual" ? "btn-yellow" : "btn-glass"}" data-action="set-gauge-mode" data-mode="actual">實戰估算</button>
          <button type="button" class="btn btn-xs ${state.progressGaugeMode === "target" ? "btn-yellow" : "btn-glass"}" data-action="set-gauge-mode" data-mode="target">目標沙盤</button>
        </div>
      </div>

      <div class="row-between" style="align-items:flex-end;">
        <div>
          <div style="font-size:11px;color:#CBD5E1;font-weight:700;">
            ${state.progressGaugeMode === "target" ? "五科戰略配分平均" : "即時實戰預估平均（含選擇＋申論/作文加權）"}
          </div>
          <div style="font-size:38px;font-weight:900;line-height:1.1;margin-top:3px;color:${gaugeColor};">
            ${m.displayAvg}<span style="font-size:14px;margin-left:3px;">分</span>
          </div>
        </div>
        <div style="text-align:right;font-size:10.5px;line-height:1.6;">
          <div class="text-yellow" style="font-weight:900;">🟡 55.00分 錄取目標 (275/500)</div>
          <div class="text-green" style="font-weight:900;">🟢 60.00分 安全穩榜 (300/500)</div>
        </div>
      </div>

      <div class="gauge-wrap">
        <div class="bar-track bar-track-dark">
          <div class="bar-fill" style="width:${gaugePct}%;background:${gaugeColor};"></div>
        </div>
        <div class="gauge-marker gauge-marker-55">
          <div class="gauge-line" style="background:var(--fire-yellow);"></div>
          <span class="gauge-lbl text-yellow">55錄取</span>
        </div>
        <div class="gauge-marker gauge-marker-60">
          <span class="gauge-lbl text-green">60安全</span>
          <div class="gauge-line" style="background:var(--fire-green);"></div>
        </div>
      </div>

      <div class="grid-3" style="text-align:center;">
        <div class="pill ${m.displayAvg >= 55 ? "pill-green" : "pill-red"}" style="justify-content:center;padding:6px;">${m.displayAvg >= 55 ? "🟢" : "🔴"} 總均≥55</div>
        <div class="pill ${!m.hasZeroSubject ? "pill-green" : "pill-red"}" style="justify-content:center;padding:6px;">${!m.hasZeroSubject ? "🟢" : "🔴"} 無單科零分</div>
        <div class="pill pill-yellow" style="justify-content:center;padding:6px;">🏃 體測10/9</div>
      </div>
    </div>

    <!-- 進度節奏雷達 -->
    <div class="card col">
      <div class="row-between">
        <div style="font-size:12.5px;font-weight:900;">⏱️ 全面練過進度 & 節奏雷達</div>
        <div class="row" style="gap:4px;">
          ${[30, 45, 60].map((min) => `
            <button type="button" class="btn btn-xs ${state.dailyMinutes === min ? "btn-red" : "btn-mist"}" data-action="set-daily-mins" data-mins="${min}">${min}分/日</button>
          `).join("")}
        </div>
      </div>
      <div class="stat-grid">
        <div class="stat-cell">
          <div class="stat-lbl">已練 / 總目標</div>
          <div class="stat-val" style="font-size:15px;">${m.totalDoneQ} / ${m.totalTargetQ}</div>
        </div>
        <div class="stat-cell">
          <div class="stat-lbl">距離5/15完熟</div>
          <div class="stat-val text-red" style="font-size:15px;">${m.finishDays} 天</div>
        </div>
        <div class="stat-cell">
          <div class="stat-lbl">每日應刷</div>
          <div class="stat-val text-orange" style="font-size:15px;">${m.dailyNeeded} 題</div>
        </div>
      </div>
      <div class="card card-amber" style="padding:10px 12px;font-size:11.5px;font-weight:700;line-height:1.55;">
        ⚡ <b>本週補洞處方</b>：優先拉升「<span class="text-red">${escapeHtml(m.weakest.short)}</span>」，每日 ${state.dailyMinutes} 分鐘＝陪跑遮蔽背 1 課＋刷題 ${m.dailyNeeded} 題＋每週至少寫 1 篇申論／作文。
      </div>
    </div>

    <!-- 五大考科戰略配分沙盤 -->
    <div class="col">
      <div style="font-size:12.5px;font-weight:900;padding:0 2px;">📚 五大考科實戰估分 & 配分沙盤（目標均 ${m.targetAvg} 分）</div>
      ${m.perSubject.map((s) => {
        const pillCls = s.estScore >= 60 ? "pill-green" : s.estScore >= 55 ? "pill-yellow" : "pill-red";
        const pillTxt = s.estScore >= 60 ? "🟢 達60安全" : s.estScore >= 55 ? "🟡 達55錄取" : "🔴 未達55線";
        const needEssayWarn = s.essayWeight > 0 && s.essayPracticedCount === 0;
        return `
          <div class="card col-sm">
            <div class="row-between">
              <div>
                <div style="font-size:13px;font-weight:900;">${s.icon} ${escapeHtml(s.short)}</div>
                <div style="font-size:10px;" class="text-muted">${escapeHtml(s.examFormat)}</div>
              </div>
              <span class="pill ${pillCls}">${pillTxt} (估${s.estScore}分)</span>
            </div>

            ${s.essayWeight > 0 ? `
              <div class="row wrap" style="gap:6px;font-size:10.5px;font-weight:800;">
                <span class="pill pill-mist">選擇估 ${s.mcqEst} 分 (${Math.round(s.mcqWeight * 100)}%)</span>
                <span class="pill ${needEssayWarn ? "pill-orange" : "pill-green"}">
                  ${s.id === "chinese" ? "作文" : "申論"}估 ${s.essayEst} 分 (${Math.round(s.essayWeight * 100)}%)${needEssayWarn ? "・尚未練寫" : ""}
                </span>
              </div>
            ` : ""}

            <div class="bar-track" style="height:8px;">
              <div class="bar-fill" style="width:${s.pct}%;background:var(--fire-navy);"></div>
            </div>

            <div class="row-between" style="font-size:11px;font-weight:700;">
              <span class="text-muted">已練 ${s.totalDone} 題（APP ${s.appDone}＋紙本 ${s.paperDone}）</span>
              <div class="row" style="gap:4px;">
                ${s.paperDone > 0 ? `<button type="button" class="btn btn-xs btn-mist" data-action="add-paper" data-subj="${s.id}" data-delta="-25">-25</button>` : ""}
                <button type="button" class="btn btn-xs btn-white" data-action="add-paper" data-subj="${s.id}" data-delta="25">+25紙本</button>
              </div>
            </div>

            <div class="row" style="padding-top:6px;border-top:1px solid var(--border);">
              <span style="font-size:11px;font-weight:900;min-width:74px;">🎯 目標 <span id="target-lbl-${s.id}">${s.targetScore}</span>分</span>
              <input type="range" class="range-slider" min="30" max="92" step="2" value="${s.targetScore}" data-action="range-target" data-subj="${s.id}">
            </div>
          </div>
        `;
      }).join("")}
    </div>

    <!-- 15 大核心章節藍圖 -->
    <div class="card col">
      <div class="row-between">
        <div style="font-size:12.5px;font-weight:900;">🗺️ 116 考科 15 大核心章節 (${m.blueprintDone}/15)</div>
        <button type="button" class="btn btn-xs btn-navy" data-action="sync-blueprint">⚡ 同步陪跑</button>
      </div>
      <div class="col-sm">
        ${BLUEPRINT_15.map((bp) => {
          const done = Boolean(state.blueprintDone[bp.id]);
          return `
            <div class="row-between" style="padding:9px 10px;border-radius:13px;border:1.5px solid ${done ? "rgba(30,148,132,0.45)" : "var(--border)"};background:${done ? "#ECFDF5" : "var(--fire-mist)"};">
              <button type="button" class="row flex-1 min-w-0" style="text-align:left;" data-action="toggle-blueprint" data-bpid="${bp.id}">
                <span style="font-size:15px;">${done ? "✅" : "⬜"}</span>
                <div class="min-w-0">
                  <span class="pill pill-mist" style="margin-right:4px;">${escapeHtml(bp.subj)}</span>
                  <span style="font-size:12px;font-weight:800;${done ? "text-decoration:line-through;color:var(--ink-muted);" : ""}">${escapeHtml(bp.title)}</span>
                </div>
              </button>
              ${bp.coachId ? `<button type="button" class="btn btn-xs btn-white shrink-0 text-red" data-action="open-coach-ch" data-chid="${bp.coachId}">去學</button>` : ""}
            </div>
          `;
        }).join("")}
      </div>
    </div>

    <!-- 近五年歷屆真題打卡矩陣 -->
    <div class="card col">
      <div class="row-between">
        <div style="font-size:12.5px;font-weight:900;">🏛️ 近五年 (111-115) 歷屆打卡 (${m.pastDoneCount}/25)</div>
        <span style="font-size:10.5px;" class="text-muted">點擊即時存檔</span>
      </div>
      <table class="matrix-table">
        <thead>
          <tr class="text-muted" style="font-weight:900;">
            <th style="text-align:left;padding-left:4px;">年度</th>
            ${SUBJECT_CONFIG.map((s) => `<th>${escapeHtml(s.short.slice(0, 2))}</th>`).join("")}
          </tr>
        </thead>
        <tbody>
          ${years.map((y) => `
            <tr>
              <td style="text-align:left;padding-left:4px;font-weight:900;">${y}年</td>
              ${SUBJECT_CONFIG.map((s) => {
                const key = `${y}-${s.id}`;
                const ok = Boolean(state.pastExamDone[key]);
                return `<td><button type="button" class="matrix-cell ${ok ? "matrix-done" : "matrix-empty"}" data-action="toggle-past" data-key="${key}">${ok ? "✓" : "·"}</button></td>`;
              }).join("")}
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;
}
