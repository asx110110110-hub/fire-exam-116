import { BLUEPRINT_15, SUBJECT_CONFIG } from "../data/config.js";
import { LAWS_MASTER } from "../data/laws.js";
import { computeProgressMetrics, computeTagDiagnostics } from "../core/scoring.js";
import { escapeHtml } from "../core/utils.js";
import { formatLawReadable } from "../core/lawFormat.js";

function renderDiagnosticGroup(title, subtitle, rows) {
  return `
    <div class="col-sm" style="margin-top:6px;">
      <div class="row-between">
        <div style="font-size:12px;font-weight:900;">${title}</div>
        <span style="font-size:10px;" class="text-muted">${subtitle}</span>
      </div>
      ${rows.map((r) => {
        const barPct = r.firstAcc !== null ? r.firstAcc : 0;
        const barColor =
          r.status === "strong"
            ? "var(--fire-green)"
            : r.status === "mid"
              ? "var(--fire-orange)"
              : r.status === "weak"
                ? "var(--fire-red)"
                : "#CBD5E1";
        return `
          <div class="diag-row">
            <div class="row-between" style="gap:6px;">
              <div class="min-w-0">
                <div style="font-size:12px;font-weight:900;">${r.icon} ${escapeHtml(formatLawReadable(r.label))}</div>
                <div style="font-size:10px;" class="text-muted">
                  已測 ${r.answered}/${r.total} 題 •
                  ${r.answered > 0
                    ? `<b>首刷 ${r.firstAcc}%</b> vs 目前 ${r.latestAcc}%${r.illusionGap >= 15 ? ` <span class="text-orange">⚠️ 複習虛高+${r.illusionGap}%</span>` : ""}`
                    : "尚未作答，點右側直接開刷"}
                </div>
              </div>
              <div class="row shrink-0" style="gap:5px;">
                <span class="pill ${r.pillCls}">${r.statusLabel}</span>
                <button type="button" class="btn btn-xs btn-navy" data-action="drill-tag" data-tag="${r.id}" data-mode="${r.answered > 0 && r.weakQIds.length > 0 ? "weak" : "all"}" ${r.total === 0 ? "disabled" : ""}>
                  🎯 專刷
                </button>
              </div>
            </div>
            <div class="bar-track" style="height:6px;margin-top:6px;">
              <div class="bar-fill" style="width:${barPct}%;background:${barColor};"></div>
            </div>
          </div>
        `;
      }).join("")}
    </div>
  `;
}

export function renderProgress(container, ctx) {
  const { state, allQuestions, allChapters, allEssays } = ctx;
  const m = computeProgressMetrics(state, allQuestions, allChapters, allEssays);
  const diag = computeTagDiagnostics(state, allQuestions);
  const gaugePct = Math.min(100, Math.max(0, m.displayAvg));
  const years = [111, 112, 113, 114, 115];

  const gaugeColor =
    m.displayAvg >= 60
      ? "var(--fire-green)"
      : m.displayAvg >= 50
        ? "var(--fire-yellow)"
        : "var(--fire-red)";
  const coreContrib = state.progressGaugeMode === "target" ? m.weightedCoreTarget : m.weightedCoreScore;

  // Two-Core-Subject 70% Bank & MOJ 64-Law Coverage Metrics
  const coreQs = allQuestions.filter(
    (q) =>
      q.legal_status !== "OUT_OF_SCOPE_116" &&
      (q.subject === "消防與災害防救法規概要" || q.subject === "火災學概要")
  );
  const coreDoneCount = coreQs.filter((q) => Boolean(state.answeredMap[q.q_id])).length;
  const coreUnansweredCount = coreQs.length - coreDoneCount;
  const activeLawKeys = Object.keys(LAWS_MASTER).filter((k) => !LAWS_MASTER[k].outOfScope && k !== "D0120027-OUT");
  const coveredLawSet = new Set();
  const practicedLawSet = new Set();
  for (const q of coreQs) {
    for (const lid of q.law_ref_ids || []) {
      if (activeLawKeys.includes(lid)) {
        coveredLawSet.add(lid);
        if (state.answeredMap[q.q_id]) practicedLawSet.add(lid);
      }
    }
  }
  const corePct = coreQs.length > 0 ? Math.round((coreDoneCount / coreQs.length) * 100) : 0;
  const lawBankPct = activeLawKeys.length > 0 ? Math.round((coveredLawSet.size / activeLawKeys.length) * 100) : 0;

  container.innerHTML = `
    <!-- 官方加權 50 / 55 / 60 上榜三線儀表板 -->
    <div class="card card-navy col-lg fade-in">
      <div class="row-between">
        <div style="font-size:12px;font-weight:900;" class="text-yellow">🎯 116 考選部官方加權儀表板（35/35/10/10/10）</div>
        <div style="background:rgba(255,255,255,0.12);padding:3px;border-radius:11px;display:flex;gap:3px;">
          <button type="button" class="btn btn-xs ${state.progressGaugeMode === "actual" ? "btn-yellow" : "btn-glass"}" data-action="set-gauge-mode" data-mode="actual">實戰估算</button>
          <button type="button" class="btn btn-xs ${state.progressGaugeMode === "target" ? "btn-yellow" : "btn-glass"}" data-action="set-gauge-mode" data-mode="target">目標沙盤</button>
        </div>
      </div>

      <div class="row-between" style="align-items:flex-end;">
        <div>
          <div style="font-size:10.5px;color:#CBD5E1;font-weight:700;">
            ${state.progressGaugeMode === "target"
              ? "官方加權目標總成績（一般警察規則第11條）"
              : "官方加權實戰預估（含首刷真功夫＋申論/作文）"}
          </div>
          <div style="font-size:38px;font-weight:900;line-height:1.1;margin-top:3px;color:${gaugeColor};">
            ${m.displayAvg}<span style="font-size:14px;margin-left:3px;">分</span>
          </div>
          <div style="font-size:10.5px;color:#94A3B8;font-weight:700;margin-top:2px;">
            兩大加權科貢獻 <b class="text-yellow">${coreContrib} / 70 分</b>${state.progressGaugeMode === "actual" ? `（五科均 ${m.simpleAvg} 分）` : ""}
          </div>
        </div>
        <div style="text-align:right;font-size:10px;line-height:1.65;">
          <div style="color:#FDE047;font-weight:900;">🟡 50.00 近5年錄取線</div>
          <div style="color:#FB923C;font-weight:900;">🟠 55.00 安全穩上線</div>
          <div class="text-green" style="font-weight:900;">🟢 60.00 高分前段班</div>
        </div>
      </div>

      <div class="gauge-wrap">
        <div class="bar-track bar-track-dark">
          <div class="bar-fill" style="width:${gaugePct}%;background:${gaugeColor};"></div>
        </div>
        <div class="gauge-marker gauge-marker-50">
          <span class="gauge-lbl" style="color:#FDE047;">50錄取</span>
          <div class="gauge-line" style="background:#FDE047;"></div>
        </div>
        <div class="gauge-marker gauge-marker-55">
          <div class="gauge-line" style="background:#FB923C;"></div>
          <span class="gauge-lbl" style="color:#FB923C;">55穩上</span>
        </div>
        <div class="gauge-marker gauge-marker-60">
          <span class="gauge-lbl text-green">60前段</span>
          <div class="gauge-line" style="background:var(--fire-green);"></div>
        </div>
      </div>

      <div class="grid-3" style="text-align:center;">
        <div class="pill ${m.displayAvg >= 50 ? "pill-green" : "pill-red"}" style="justify-content:center;padding:6px;">${m.displayAvg >= 50 ? "🟢" : "🔴"} 加權≥50</div>
        <div class="pill ${!m.hasZeroSubject ? "pill-green" : "pill-red"}" style="justify-content:center;padding:6px;">${!m.hasZeroSubject ? "🟢" : "🔴"} 無單科零分</div>
        <div class="pill pill-yellow" style="justify-content:center;padding:6px;">🏃 體測10/9</div>
      </div>
    </div>

    <!-- 🔥 只靠兩大主科（70%）穩上檢核卡（v5.0） -->
    <div class="card card-amber col fade-in">
      <div class="row-between">
        <div style="font-size:13px;font-weight:900;color:var(--fire-navy);">🔥 兩大主科（70%）穩上檢核 ＆ 母法覆蓋率</div>
        <span class="pill ${lawBankPct === 100 ? "pill-green" : "pill-orange"}">母法 ${coveredLawSet.size}/${activeLawKeys.length} 條 (${lawBankPct}%)</span>
      </div>
      <div class="stat-grid">
        <div class="stat-cell">
          <div class="stat-lbl">兩大主科總題庫</div>
          <div class="stat-val text-red" style="font-size:15px;">${coreDoneCount}/${coreQs.length}</div>
        </div>
        <div class="stat-cell">
          <div class="stat-lbl">已練過母法</div>
          <div class="stat-val text-green" style="font-size:15px;">${practicedLawSet.size}/${activeLawKeys.length}</div>
        </div>
        <div class="stat-cell">
          <div class="stat-lbl">主科單靠達標</div>
          <div class="stat-val" style="font-size:15px;">${coreContrib >= 45.5 ? "🟢 穩上" : `${coreContrib}/45.5`}</div>
        </div>
      </div>
      <div class="bar-track" style="height:7px;">
        <div class="bar-fill" style="width:${corePct}%;background:linear-gradient(90deg,var(--fire-red),var(--fire-orange));"></div>
      </div>
      <div style="font-size:11px;line-height:1.55;font-weight:700;" class="text-muted">
        📌 <b>穩上算式</b>：兩大主科各拿 <b>65 分＝45.5/70</b> ＋ 三小科保守底標（國文50＋法英45＋物化30＝12.5/30）＝ <b>58.0 分穩穩上榜</b>！若兩科衝至 <b>72 分＝50.4/70</b>，光靠兩科即直接跨過 50 分錄取門檻！
      </div>
      <div class="grid-2" style="gap:6px;">
        <button type="button" class="btn btn-sm btn-red" data-action="quick-drill-core70">
          🎯 刷主科未寫 (${coreUnansweredCount}題)
        </button>
        <button type="button" class="btn btn-sm btn-navy" data-action="quick-drill-law-only">
          ⚖️ 法英只刷純法條
        </button>
      </div>
    </div>

    <!-- 🎯 兩大加權科考點弱點診斷雷達（首次正確率 vs 複習正確率） -->
    <div class="card col fade-in" style="border:2px solid var(--fire-red);">
      <div class="row-between">
        <div>
          <div style="font-size:13px;font-weight:900;">🎯 兩大加權科（占70%）考點弱點診斷雷達</div>
          <div style="font-size:10.5px;" class="text-muted">區分「首次盲做正確率」vs「複習正確率」，戳破背答案假象・點「專刷」直擊弱點</div>
        </div>
      </div>
      ${renderDiagnosticGroup("📜 消防與災害防救法規概要（35%）", "4 大法規＋3 大高頻題型", diag.fireLaw)}
      <div style="height:1px;background:var(--border);margin:6px 0;"></div>
      ${renderDiagnosticGroup("🔥 火災學概要（35%）", "7 大命題核心分類", diag.fireSci)}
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
        ⚡ <b>加權投報率最高處方</b>：優先攻克「<span class="text-red">${escapeHtml(m.weakest.short)}（權重 ${Math.round(m.weakest.examWeight * 100)}%）</span>」，每日 ${state.dailyMinutes} 分鐘＝動畫圖卡遮蔽 1 課＋專刷弱點 ${m.dailyNeeded} 題＋每週練寫 1 篇申論。
      </div>
    </div>

    <!-- 五大考科戰略配分沙盤 -->
    <div class="col">
      <div style="font-size:12.5px;font-weight:900;padding:0 2px;">📚 五大考科加權實戰估分 & 配分沙盤（加權目標 ${m.targetAvg} 分）</div>
      ${m.perSubject.map((s) => {
        const pillCls = s.estScore >= 65 ? "pill-green" : s.estScore >= 50 ? "pill-yellow" : "pill-red";
        const pillTxt = s.estScore >= 65 ? "🟢 強科領先" : s.estScore >= 50 ? "🟡 達50基本" : "🔴 待拉抬";
        const needEssayWarn = s.essayWeight > 0 && s.essayPracticedCount === 0;
        const maxWeightPts = Math.round(s.examWeight * 100);
        return `
          <div class="card col-sm" style="${s.isCoreWeighted ? "border-left:4px solid var(--fire-red);" : ""}">
            <div class="row-between">
              <div>
                <div class="row" style="gap:5px;">
                  <span style="font-size:13px;font-weight:900;">${s.icon} ${escapeHtml(s.short)}</span>
                  <span class="pill ${s.isCoreWeighted ? "pill-red" : "pill-mist"}">加權 ${maxWeightPts}%</span>
                </div>
                <div style="font-size:10px;margin-top:2px;" class="text-muted">${escapeHtml(s.examFormat)}</div>
              </div>
              <div style="text-align:right;">
                <span class="pill ${pillCls}">${pillTxt} (估${s.estScore}分)</span>
                <div style="font-size:10px;font-weight:900;margin-top:2px;" class="text-muted">加權貢獻 ${s.weightedPoints}/${maxWeightPts}</div>
              </div>
            </div>

            <div class="row wrap" style="gap:5px;font-size:10.5px;font-weight:800;">
              ${s.appDone > 0 ? `
                <span class="pill pill-navy">首刷 ${s.firstAcc}%</span>
                <span class="pill pill-mist">目前 ${s.acc}%</span>
              ` : ""}
              ${s.essayWeight > 0 ? `
                <span class="pill pill-mist">選擇估 ${s.mcqEst} 分</span>
                <span class="pill ${needEssayWarn ? "pill-orange" : "pill-green"}">
                  ${s.id === "chinese" ? "作文" : "申論"}估 ${s.essayEst} 分${needEssayWarn ? "・尚未練寫" : ""}
                </span>
              ` : ""}
            </div>

            <div class="bar-track" style="height:8px;">
              <div class="bar-fill" style="width:${s.pct}%;background:${s.isCoreWeighted ? "var(--fire-red)" : "var(--fire-navy)"};"></div>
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

    <!-- 核心章節藍圖 -->
    <div class="card col">
      <div class="row-between">
        <div style="font-size:12.5px;font-weight:900;">🗺️ 116 考科 ${BLUEPRINT_15.length} 大核心章節 (${m.blueprintDone}/${BLUEPRINT_15.length})</div>
        <button type="button" class="btn btn-xs btn-navy" data-action="sync-blueprint">⚡ 同步陪跑</button>
      </div>
      <div class="tablet-grid-2">
        ${BLUEPRINT_15.map((bp) => {
          const done = Boolean(state.blueprintDone[bp.id]);
          return `
            <div class="row-between" style="padding:9px 10px;border-radius:13px;border:1.5px solid ${done ? "rgba(30,148,132,0.45)" : "var(--border)"};background:${done ? "#ECFDF5" : "var(--fire-mist)"};">
              <button type="button" class="row flex-1 min-w-0" style="text-align:left;" data-action="toggle-blueprint" data-bpid="${bp.id}">
                <span style="font-size:15px;">${done ? "✅" : "⬜"}</span>
                <div class="min-w-0">
                  <span class="pill pill-mist" style="margin-right:4px;">${escapeHtml(bp.subj)}</span>
                  <span style="font-size:12px;font-weight:800;${done ? "text-decoration:line-through;color:var(--ink-muted);" : ""}">${escapeHtml(formatLawReadable(bp.title))}</span>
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
