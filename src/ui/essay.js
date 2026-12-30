import { escapeHtml, formatDateTimeShort, formatMMSS } from "../core/utils.js";
import { formatLawParagraphsHtml, formatLawReadable } from "../core/lawFormat.js";
import { LAWS_MASTER } from "../data/laws.js";
import { hasAnimation, renderAnimationHtml } from "./animations.js?v=4.4.0";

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
  const photo = runtime.essayPhoto;
  const linkedLaws = (topic.law_ref_ids || []).map((id) => LAWS_MASTER[id]).filter(Boolean);
  const animHtml = topic.anim_id && hasAnimation(topic.anim_id)
    ? renderAnimationHtml(topic.anim_id, runtime.animStates)
    : "";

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

      <div style="font-size:15.5px;font-weight:900;line-height:1.45;">${escapeHtml(formatLawReadable(topic.title))}</div>

      <div style="padding:11px 12px;border-radius:14px;background:var(--fire-mist);font-size:12.5px;font-weight:700;line-height:1.65;white-space:pre-line;">
        ${escapeHtml(formatLawReadable(topic.prompt))}
      </div>

      ${animHtml ? `
        <details class="law-details" open style="background:#F8FAFC;border-color:#CBD5E1;">
          <summary style="color:var(--fire-navy);">🎬 本題對應互動原理動畫圖解（點擊頁籤切換階段）</summary>
          <div class="law-details-body">${animHtml}</div>
        </details>
      ` : ""}

      <div class="card card-amber" style="padding:10px 12px;font-size:12.5px;font-weight:900;line-height:1.6;">
        🗣️ ${escapeHtml(formatLawReadable(topic.skeletonRhyme))}
      </div>

      <div class="col-sm">
        <div style="font-size:11.5px;font-weight:900;" class="text-muted">🧱 得分積木自評檢核（勾選即即時備份）：</div>
        ${(topic.blocks || []).map((b, i) => {
          const ok = Boolean(saved.checkedBlocks?.[i]);
          return `
            <button type="button" class="card card-press ${ok ? "card-green" : ""}" style="width:100%;text-align:left;padding:11px 12px;background:${ok ? "#ECFDF5" : "var(--fire-mist)"};" data-action="essay-toggle-block" data-idx="${i}">
              <div style="font-size:13px;font-weight:900;">${ok ? "✅" : "⬜"} ${escapeHtml(formatLawReadable(b.title))}</div>
              <div style="font-size:12px;margin-top:4px;line-height:1.6;" class="text-muted">${escapeHtml(formatLawReadable(b.key))}</div>
            </button>
          `;
        }).join("")}
      </div>

      ${topic.modelAnswer ? `
        <details class="law-details">
          <summary>📝 展開國考高分格式擬答示範（MOJ 現行法條核實・考場滿分架構）</summary>
          <div class="law-details-body" style="white-space:pre-line;line-height:1.8;">${escapeHtml(formatLawReadable(topic.modelAnswer))}</div>
        </details>
      ` : ""}

      ${linkedLaws.length > 0 ? `
        <details class="law-details" style="background:#EFF6FF;border-color:rgba(37,99,235,0.3);">
          <summary style="color:#1D4ED8;">⚖️ 展開本題對應 MOJ 現行母法原文（共 ${linkedLaws.length} 條）</summary>
          <div class="law-details-body col-sm">
            ${linkedLaws.map((law) => `
              <div style="background:#fff;border:1px solid #DBEAFE;border-radius:11px;padding:10px 12px;">
                <div class="row-between" style="gap:6px;">
                  <strong style="color:var(--fire-navy);">${escapeHtml(law.lawName)} ${escapeHtml(formatLawReadable(law.articleNo))}</strong>
                  <span class="pill pill-green" style="font-size:9.5px;">${escapeHtml(formatLawReadable(law.amendedLabel || law.amendedDate))}</span>
                </div>
                <div style="margin-top:6px;font-size:12px;line-height:1.7;">${formatLawParagraphsHtml(law.fullText)}</div>
              </div>
            `).join("")}
          </div>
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
          <span class="text-muted">✍️ 文字作答草稿（建議寫滿 ${topic.subjectId === "chinese" ? (maxScore <= 25 ? "320+" : "900+") : "500+"} 字）</span>
          <span id="essay-char-meta" class="text-green">
            ${(saved.draft || "").length} 字${saved.updatedAt ? ` • 已存 ${formatDateTimeShort(saved.updatedAt)}` : ""}
          </span>
        </div>
        <textarea id="essay-draft-box" rows="6" class="textarea" placeholder="在此輸入你的申論大標、關鍵條號與要件（支援多題獨立即時自動存檔；或直接下方拍照上傳手寫紙）...">${escapeHtml(saved.draft || "")}</textarea>
      </div>

      <div class="essay-photo-box col-sm">
        <div class="row-between" style="gap:8px;">
          <div style="font-size:12px;font-weight:900;color:var(--fire-navy);">
            📷 拍照／上傳手寫申論紙（0元免費 Gemini 辨識批改）
          </div>
          ${photo ? `<button type="button" class="btn btn-xs btn-white" data-action="essay-clear-photo">🗑️ 移除照片</button>` : ""}
        </div>
        <div style="font-size:11px;line-height:1.5;" class="text-muted">
          國考現場是手寫作答！寫完申論紙直接手機拍照或選圖（前端自動壓縮至 ≤1400px、不占本機空間），免打字也能直接交給免費 Gemini 2.5 Flash 閱卷委員逐條批改。
        </div>
        ${photo ? `
          <div class="essay-photo-preview row wrap" style="gap:10px;align-items:center;">
            <img src="${photo.dataUrl}" alt="手寫申論稿預覽" class="essay-photo-thumb" />
            <div class="col-sm" style="flex:1;min-width:160px;">
              <div style="font-size:11.5px;font-weight:900;color:var(--fire-green);">✅ 已載入手寫申論照片</div>
              <div style="font-size:10.5px;word-break:break-all;" class="text-muted">${escapeHtml(photo.name || "handwritten.jpg")}（已壓縮 ${photo.sizeKB || "?"} KB）</div>
              <div class="row wrap" style="gap:6px;margin-top:2px;">
                <label class="btn btn-xs btn-white" style="cursor:pointer;">
                  📷 重新拍照
                  <input type="file" id="essay-photo-camera" accept="image/*" capture="environment" style="display:none;" />
                </label>
                <label class="btn btn-xs btn-white" style="cursor:pointer;">
                  🖼️ 換相簿照片
                  <input type="file" id="essay-photo-gallery" accept="image/*" style="display:none;" />
                </label>
              </div>
            </div>
          </div>
        ` : `
          <div class="grid-2" style="gap:8px;">
            <label class="btn btn-sm btn-white btn-full" style="cursor:pointer;border-style:dashed;border-color:var(--fire-navy);">
              📷 現場拍照
              <input type="file" id="essay-photo-camera" accept="image/*" capture="environment" style="display:none;" />
            </label>
            <label class="btn btn-sm btn-white btn-full" style="cursor:pointer;border-style:dashed;border-color:var(--fire-green);color:var(--fire-green);">
              🖼️ 從相簿選圖
              <input type="file" id="essay-photo-gallery" accept="image/*" style="display:none;" />
            </label>
          </div>
        `}
      </div>

      <div class="grid-2">
        <button type="button" class="btn btn-navy" data-action="essay-grade-local">🎯 自評積木給分 (0~${maxScore})</button>
        <button type="button" class="btn btn-red" data-action="essay-grade-ai" ${runtime.essayGrading ? "disabled" : ""}>
          ${runtime.essayGrading
            ? "⏳ AI 閱卷批改中..."
            : hasGemini
              ? (photo ? "🤖 AI 批改手寫照片" : "🤖 Gemini AI 深度批改")
              : "🤖 設定免費 AI Key 批改"}
        </button>
      </div>

      ${saved.aiResult ? `
        <div class="card card-navy col-sm fade-in" style="padding:13px 14px;">
          <div class="row-between wrap" style="gap:6px;">
            <div style="font-size:13px;font-weight:900;" class="text-yellow">
              ${saved.aiResult.source === "gemini" ? "🤖 Gemini 閱卷委員評分" : "📋 積木自評模擬得分"}：${saved.aiResult.score} / ${maxScore} 分
            </div>
            <div class="row" style="gap:5px;">
              ${saved.aiResult.usedPhoto ? `<span class="pill pill-green">📷 手寫辨識</span>` : ""}
              <span class="pill pill-yellow">${Math.round((saved.aiResult.score / maxScore) * 100)}%</span>
            </div>
          </div>
          <div style="font-size:12px;color:#E2E8F0;line-height:1.65;">${escapeHtml(saved.aiResult.feedback)}</div>

          ${Array.isArray(saved.aiResult.strengths) && saved.aiResult.strengths.length > 0 ? `
            <div style="background:rgba(16,185,129,0.14);border:1px solid rgba(52,211,153,0.35);border-radius:11px;padding:8px 10px;">
              <div style="font-size:11px;font-weight:900;color:#6EE7B7;">✅ 得分亮點</div>
              <ul style="margin:4px 0 0 16px;padding:0;font-size:11.5px;color:#ECFDF5;line-height:1.55;">
                ${saved.aiResult.strengths.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}
              </ul>
            </div>
          ` : ""}

          ${Array.isArray(saved.aiResult.missing) && saved.aiResult.missing.length > 0 ? `
            <div style="background:rgba(239,68,68,0.14);border:1px solid rgba(248,113,113,0.35);border-radius:11px;padding:8px 10px;">
              <div style="font-size:11px;font-weight:900;color:#FCA5A5;">⚠️ 扣分遺漏點（補齊即可拉高分數）</div>
              <ul style="margin:4px 0 0 16px;padding:0;font-size:11.5px;color:#FEE2E2;line-height:1.55;">
                ${saved.aiResult.missing.map((m) => `<li>${escapeHtml(m)}</li>`).join("")}
              </ul>
            </div>
          ` : ""}

          ${saved.aiResult.rewriteTip ? `
            <div style="background:rgba(250,204,21,0.12);border:1px solid rgba(250,204,21,0.35);border-radius:11px;padding:8px 10px;font-size:11.5px;color:#FEF08A;line-height:1.55;">
              💡 <strong>衝分改寫建議：</strong>${escapeHtml(saved.aiResult.rewriteTip)}
            </div>
          ` : ""}
        </div>
      ` : ""}
    </div>
  `;
}
