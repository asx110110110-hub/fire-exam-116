import { LAWS_MASTER } from "../data/laws.js";
import { buildLocalMnemonic } from "../core/ai.js";
import { escapeHtml } from "../core/utils.js";

export function renderMnemonicCardHtml(q, style, chosenOpt, ctxPrefix, pocketCards) {
  const res = buildLocalMnemonic(q, style, chosenOpt);
  const isSaved = pocketCards.some((c) => c.id === q.q_id);
  const styles = [
    { id: "rhyme", label: "🎵 順口溜" },
    { id: "scene", label: "🎬 畫面感" },
    { id: "num", label: "🔢 數字拆解" },
    { id: "fast", label: "⚡ 3秒秒殺" }
  ];

  return `
    <div class="card card-navy col fade-in" style="padding:13px;">
      <div class="row-between">
        <div style="font-size:12px;font-weight:900;" class="text-yellow">🧠 口訣記憶＆抓重點教練</div>
        <button type="button" class="btn btn-xs ${isSaved ? "btn-yellow" : "btn-glass"}" data-action="toggle-pocket" data-qid="${escapeHtml(q.q_id)}">
          ${isSaved ? "⭐ 已收口袋卡" : "☆ 存口袋卡"}
        </button>
      </div>
      <div class="grid-4">
        ${styles.map((st) => `
          <button type="button" class="btn btn-xs ${style === st.id ? "btn-yellow" : "btn-glass"}" data-action="${ctxPrefix}-ai-style" data-style="${st.id}">
            ${st.label}
          </button>
        `).join("")}
      </div>
      <div style="background:rgba(255,255,255,0.1);border-radius:12px;padding:10px;font-size:12px;font-weight:900;line-height:1.55;" class="text-yellow">
        🗣️ ${escapeHtml(res.rhyme)}
      </div>
      <div class="row wrap" style="gap:5px;">
        ${res.triggers.map((t) => `<span class="pill pill-red">🎯 ${escapeHtml(t)}</span>`).join("")}
      </div>
      <div style="background:rgba(255,255,255,0.08);border-radius:12px;padding:9px 10px;font-size:11.5px;color:#E2E8F0;line-height:1.55;">
        <span style="font-weight:900;" class="text-orange">⚡ 破盲點：</span>${escapeHtml(res.blindspot)}
      </div>
    </div>
  `;
}

export function renderQuestionCardHtml(q, sel, pickAction, nextAction, aiPrefix, aiStyle, pocketCards) {
  const isCorrect = sel === q.current_valid_answer;
  const law = q.law_ref_ids && q.law_ref_ids[0] ? LAWS_MASTER[q.law_ref_ids[0]] : null;

  return `
    <div class="card col-lg fade-in">
      <div class="row wrap" style="gap:5px;">
        <span class="pill pill-navy">${q.exam_year}年</span>
        <span class="pill pill-mist">${escapeHtml(q.subject.slice(0, 8))}</span>
        ${q.prediction_tier === "S" ? '<span class="pill pill-red">🔥 116 S級必考</span>' : ""}
        ${q.legal_status === "AMENDED_ANS_CHANGED" ? '<span class="pill pill-orange">⚠️ 舊題新解</span>' : ""}
        ${q.legal_status === "OUT_OF_SCOPE_116" ? '<span class="pill pill-mist">🚫 非116外軌</span>' : ""}
      </div>

      <div style="font-size:14.5px;font-weight:900;line-height:1.6;">${escapeHtml(q.stem)}</div>

      <div class="col">
        ${["A", "B", "C", "D"].map((opt) => {
          let cls = "";
          if (sel) {
            if (opt === q.current_valid_answer) cls = "opt-correct";
            else if (opt === sel) cls = "opt-wrong";
            else cls = "opt-dim";
          }
          return `
            <button type="button" class="opt-btn card-press ${cls}" data-action="${pickAction}" data-opt="${opt}" ${sel ? "disabled" : ""}>
              <span class="opt-badge">${opt}</span>
              <span>${escapeHtml(q.options[opt])}</span>
            </button>
          `;
        }).join("")}
      </div>

      ${sel ? `
        <div class="col fade-in" style="padding-top:10px;border-top:1.5px solid var(--border);">
          <div class="card ${isCorrect ? "card-green" : ""}" style="padding:11px 12px;${!isCorrect ? "background:#FEF2F2;border-color:#FCA5A5;" : ""}">
            <div style="font-size:12.5px;font-weight:900;" class="${isCorrect ? "text-green" : "text-red"}">
              ${isCorrect ? "✅ 答對了！+15 XP（已即時備份）" : `❌ 答錯了！現行正解是 (${q.current_valid_answer})（已收入錯題並即時備份）`}
            </div>
            <div style="margin-top:4px;font-size:12px;font-weight:700;line-height:1.55;">
              ${escapeHtml(q.card_explanation.one_liner)}
            </div>
          </div>

          ${q.legal_status === "AMENDED_ANS_CHANGED" ? `
            <div class="card card-amber" style="padding:10px 12px;font-size:11.5px;font-weight:900;line-height:1.5;">
              ⚠️ 舊題新解防呆：當年考選部答案 (${q.official_original_answer}) 已因修法失效，116 年現行母法正解為 (${q.current_valid_answer})！
            </div>
          ` : ""}

          <div class="col-sm" style="background:var(--fire-mist);padding:10px 12px;border-radius:14px;font-size:11.5px;line-height:1.55;">
            ${["A", "B", "C", "D"].map((o) => `<div><b>(${o})</b> ${escapeHtml(q.card_explanation.option_lights[o])}</div>`).join("")}
          </div>

          ${law ? `
            <details class="law-details">
              <summary>📜 檢視核實母法：${escapeHtml(law.lawName)} ${escapeHtml(law.articleNo)} (${escapeHtml(law.amendedLabel)})</summary>
              <div class="law-details-body">${escapeHtml(law.fullText)}</div>
            </details>
          ` : ""}

          ${renderMnemonicCardHtml(q, aiStyle, sel, aiPrefix, pocketCards)}

          ${nextAction ? `<button type="button" class="btn btn-red btn-full" data-action="${nextAction}">下一題 ➔</button>` : ""}
        </div>
      ` : ""}
    </div>
  `;
}
