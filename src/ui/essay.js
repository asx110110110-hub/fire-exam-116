import { escapeHtml, formatDateTimeShort, formatMMSS } from "../core/utils.js";

export function renderEssay(container, ctx) {
  const { state, runtime, allEssays } = ctx;
  const subjFilter = runtime.essaySubjectFilter || "ALL";
  const filteredEssays = subjFilter === "ALL"
    ? allEssays
    : allEssays.filter((t) => t.subjectId === subjFilter);

  const selectedId = state.readingSession.essaySelectedId || filteredEssays[0]?.id || allEssays[0]?.id;
  const topic = filteredEssays.find((t) => t.id === selectedId) || filteredEssays[0] || allEssays[0];
  if (!topic) return;

  const saved = state.essayDrafts[topic.id] || {
    draft: "",
    checkedBlocks: {},
    timerSec: topic.subjectId === "chinese" ? 3000 : 1500,
    aiResult: null,
    bestScore: 0,
    updatedAt: null
  };
  const maxScore = topic.maxScore || 25;
  const hasGemini = Boolean((state.geminiApiKey || "").trim());

  container.innerHTML = `
    <div class="row wrap" style="gap:5px;">
      ${[
        { id: "ALL", label: `全部 (${allEssays.length})` },
        { id: "fire_law", label: "📜 消防法規申論" },
        { id: "fire_sci", label: "🔥 火災學申論" },
        { id: "chinese", label: "✍️ 國文作文(80%)" }
      ].map((f) => `
        <button type="button" class="btn btn-xs ${subjFilter === f.id ? "btn-red" : "btn-white"}" data-action="essay-filter" data-subj="${f.id}">${f.label}</button>
      `).join("")}
    </div>

    <div class="chip-row">
      ${filteredEssays.map((t) => {
        const d = state.essayDrafts[t.id];
        const hasDraft = Boolean(d && (d.draft || "").trim().length > 0);
        return `
          <button type="button" class="btn btn-xs shrink-0 ${t.id === topic.id ? "btn-navy" : "btn-white"}" data-action="essay-select" data-id="${t.id}">
            ${escapeHtml(t.tier)} ${escapeHtml(t.id)}${hasDraft ? " 📝" : ""}
          </button>
        `;
      }).join("")}
    </div>

    <div class="card col-lg fade-in">
      <div class="row-between">
        <span style="font-size:11px;font-weight:900;" class="text-red">${escapeHtml(topic.subject)} • ${escapeHtml(topic.tier)}</span>
        ${saved.bestScore > 0 ? `<span class="pill pill-green">最高 ${saved.bestScore}/${maxScore}分</span>` : ""}
      </div>

      <div style="font-size:15px;font-weight:900;line-height:1.45;">${escapeHtml(topic.title)}</div>

      <div style="padding:11px 12px;border-radius:14px;background:var(--fire-mist);font-size:12px;font-weight:700;line-height:1.6;">
        ${escapeHtml(topic.prompt)}
      </div>

      <div class="card card-amber" style="padding:10px 12px;font-size:12px;font-weight:900;line-height:1.55;">
        🗣️ ${escapeHtml(topic.skeletonRhyme)}
      </div>

      <div class="col-sm">
        <div style="font-size:11.5px;font-weight:900;" class="text-muted">🧱 得分積木自評檢核（勾選即即時備份）：</div>
        ${(topic.blocks || []).map((b, i) => {
          const ok = Boolean(saved.checkedBlocks?.[i]);
          return `
            <button type="button" class="card card-press ${ok ? "card-green" : ""}" style="width:100%;text-align:left;padding:11px 12px;background:${ok ? "#ECFDF5" : "var(--fire-mist)"};" data-action="essay-toggle-block" data-idx="${i}">
              <div style="font-size:12.5px;font-weight:900;">${ok ? "✅" : "⬜"} ${escapeHtml(b.title)}</div>
              <div style="font-size:11.5px;margin-top:4px;line-height:1.55;" class="text-muted">${escapeHtml(b.key)}</div>
            </button>
          `;
        }).join("")}
      </div>

      ${topic.modelAnswer ? `
        <details class="law-details">
          <summary>📝 展開國考高分格式擬答示範（背完積木必看考場寫法）</summary>
          <div class="law-details-body" style="white-space:pre-line;line-height:1.7;">${escapeHtml(topic.modelAnswer)}</div>
        </details>
      ` : ""}

      <div class="card card-navy row-between" style="padding:10px 13px;border-width:1.5px;">
        <span style="font-size:12px;font-weight:900;">
          ⏱️ 實戰計時：<span id="essay-timer-disp" class="text-yellow font-mono">${formatMMSS(saved.timerSec)}</span>
        </span>
        <div class="row" style="gap:6px;">
          <button type="button" class="btn btn-xs btn-glass" data-action="essay-reset-timer">重置</button>
          <button type="button" class="btn btn-xs btn-red" data-action="essay-toggle-timer">${runtime.essayRunning ? "暫停" : "開始計時"}</button>
        </div>
      </div>

      <div class="col-sm">
        <div class="row-between" style="font-size:11px;font-weight:800;">
          <span class="text-muted">✍️ 作答草稿（建議寫滿 ${topic.subjectId === "chinese" ? (maxScore <= 25 ? "320+" : "900+") : "500+"} 字）</span>
          <span id="essay-char-meta" class="text-green">
            ${(saved.draft || "").length} 字${saved.updatedAt ? ` • 已存 ${formatDateTimeShort(saved.updatedAt)}` : ""}
          </span>
        </div>
        <textarea id="essay-draft-box" rows="7" class="textarea" placeholder="在此輸入你的申論大標、關鍵條號與要件（支援多題獨立即時自動存檔）...">${escapeHtml(saved.draft || "")}</textarea>
      </div>

      <div class="grid-2">
        <button type="button" class="btn btn-navy" data-action="essay-grade-local">🎯 自評積木給分 (0~${maxScore})</button>
        <button type="button" class="btn btn-red" data-action="essay-grade-ai" ${runtime.essayGrading ? "disabled" : ""}>
          ${runtime.essayGrading ? "⏳ AI 批改中..." : hasGemini ? "🤖 Gemini AI 深度批改" : "🤖 設定 AI Key 批改"}
        </button>
      </div>

      ${saved.aiResult ? `
        <div class="card card-navy col-sm fade-in" style="padding:13px 14px;">
          <div class="row-between">
            <div style="font-size:13px;font-weight:900;" class="text-yellow">
              ${saved.aiResult.source === "gemini" ? "🤖 Gemini 閱卷委員評分" : "📋 積木自評模擬得分"}：${saved.aiResult.score} / ${maxScore} 分
            </div>
            <span class="pill pill-yellow">${Math.round((saved.aiResult.score / maxScore) * 100)}%</span>
          </div>
          <div style="font-size:12px;color:#E2E8F0;line-height:1.6;">${escapeHtml(saved.aiResult.feedback)}</div>
        </div>
      ` : ""}
    </div>
  `;
}
