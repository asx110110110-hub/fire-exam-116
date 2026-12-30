import { DIAGNOSTIC_TAGS } from "../data/config.js";
import { LAWS_MASTER } from "../data/laws.js";
import { buildLocalMnemonic } from "../core/ai.js";
import { escapeHtml, formatAcceptedAnswers, getAcceptedAnswers, isCorrectAnswer } from "../core/utils.js";
import { formatLawParagraphsHtml, formatLawReadable } from "../core/lawFormat.js";
import { renderAnimationHtml } from "./animations.js?v=5.0.0";

const TAG_MAP = new Map(DIAGNOSTIC_TAGS.map((t) => [t.id, t]));
const OPT_KEYS = ["A", "B", "C", "D"];
const UNSAFE_SHUFFLE_RE = /以上皆|皆是|皆非|皆正確|皆錯誤|皆對|皆錯|以上均|均正確|均錯誤|均是|均非|均對|均錯|前兩項|前列|\([A-D]\)|（[A-D]）|[A-D]\s*[與及和、]\s*[A-D]|選項\s*[A-D]/i;

function fnv1aHash(str) {
  let h = 2166136261;
  const s = String(str || "");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function canShuffleOptions(q) {
  if (!q || !q.options) return false;
  for (const k of OPT_KEYS) {
    const txt = String(q.options[k] || "");
    if (!txt || UNSAFE_SHUFFLE_RE.test(txt)) return false;
  }
  return true;
}

export function getShuffledOptionOrder(q, seed = 1) {
  if (!canShuffleOptions(q)) return OPT_KEYS.slice();
  const arr = OPT_KEYS.slice();
  let state = fnv1aHash(`${seed}:${q.q_id}`) || 1;
  for (let i = arr.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  // Ensure at least one option moves so anti-memorization is genuine
  if (arr.every((k, idx) => k === OPT_KEYS[idx])) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

export function renderFigureHtml(q) {
  if (!q?.figure_svg && !q?.figure_caption) return "";
  return `
    <div class="q-figure-box" style="background:#F8FAFC;border:1.5px solid #CBD5E1;border-radius:14px;padding:10px 12px;display:flex;flex-direction:column;align-items:center;gap:6px;">
      ${q.figure_svg ? `<div style="width:100%;max-width:340px;display:flex;justify-content:center;">${q.figure_svg}</div>` : ""}
      ${q.figure_caption ? `<div style="font-size:11px;font-weight:700;color:#475569;text-align:center;line-height:1.45;">📐 ${escapeHtml(formatLawReadable(q.figure_caption))}</div>` : ""}
    </div>
  `;
}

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
      <div style="background:rgba(255,255,255,0.1);border-radius:12px;padding:10px;font-size:12.5px;font-weight:900;line-height:1.6;" class="text-yellow">
        🗣️ ${escapeHtml(formatLawReadable(res.rhyme))}
      </div>
      <div class="row wrap" style="gap:5px;">
        ${res.triggers.map((t) => `<span class="pill pill-red">🎯 ${escapeHtml(formatLawReadable(t))}</span>`).join("")}
      </div>
      <div style="background:rgba(255,255,255,0.08);border-radius:12px;padding:9px 10px;font-size:12px;color:#E2E8F0;line-height:1.6;">
        <span style="font-weight:900;" class="text-orange">⚡ 破盲點：</span>${escapeHtml(formatLawReadable(res.blindspot))}
      </div>
    </div>
  `;
}

export function renderQuestionCardHtml(q, sel, pickAction, nextAction, aiPrefix, aiStyle, pocketCards, animStates = {}, optionOrder = null) {
  const accepted = getAcceptedAnswers(q);
  const isCorrect = isCorrectAnswer(q, sel);
  const order = Array.isArray(optionOrder) && optionOrder.length === 4 ? optionOrder : OPT_KEYS;
  const isOptionShuffled = order.some((k, idx) => k !== OPT_KEYS[idx]);
  const displayAccepted = OPT_KEYS.filter((_, idx) => accepted.includes(order[idx]));
  const ansLabel = isOptionShuffled
    ? displayAccepted.map((x) => `(${x})`).join("或")
    : formatAcceptedAnswers(q);
  const laws = (Array.isArray(q.law_ref_ids) ? q.law_ref_ids : [])
    .map((id) => LAWS_MASTER[id])
    .filter(Boolean);
  const tagDefs = (Array.isArray(q.exam_tags) ? q.exam_tags : [])
    .map((id) => TAG_MAP.get(id))
    .filter(Boolean)
    .slice(0, 3);

  return `
    <div class="card col-lg fade-in">
      <div class="row wrap" style="gap:5px;">
        <span class="pill pill-navy">${q.exam_year === 116 ? "116精編" : `${q.exam_year}年`}</span>
        <span class="pill pill-mist">${escapeHtml(q.subject.slice(0, 8))}</span>
        ${q.prediction_tier === "S" ? '<span class="pill pill-red">🔥 116 S級必考</span>' : ""}
        ${q.legal_status === "AMENDED_ANS_CHANGED" ? '<span class="pill pill-orange">⚠️ 舊題新解</span>' : ""}
        ${accepted.length > 1 ? '<span class="pill pill-green">✅ 考選部更正多解</span>' : ""}
        ${q.legal_status === "OUT_OF_SCOPE_116" ? '<span class="pill pill-mist">🚫 非116外軌</span>' : ""}
        ${isOptionShuffled ? '<span class="pill pill-navy">🔀 選項已亂數重排</span>' : ""}
        ${tagDefs.map((t) => `<span class="pill pill-mist">${t.icon} ${escapeHtml(t.label)}</span>`).join("")}
      </div>

      <div style="font-size:14.5px;font-weight:900;line-height:1.65;">${escapeHtml(formatLawReadable(q.stem))}</div>

      ${renderFigureHtml(q)}

      <div class="col">
        ${OPT_KEYS.map((displayLetter, slotIdx) => {
          const origKey = order[slotIdx];
          let cls = "";
          if (sel) {
            if (accepted.includes(origKey)) cls = "opt-correct";
            else if (origKey === sel) cls = "opt-wrong";
            else cls = "opt-dim";
          }
          return `
            <button type="button" class="opt-btn card-press ${cls}" data-action="${pickAction}" data-qid="${escapeHtml(q.q_id)}" data-opt="${origKey}" ${sel ? "disabled" : ""}>
              <span class="opt-badge">${displayLetter}</span>
              <span>${escapeHtml(formatLawReadable(q.options[origKey]))}</span>
            </button>
          `;
        }).join("")}
      </div>

      ${sel ? `
        <div class="col fade-in" style="padding-top:10px;border-top:1.5px solid var(--border);">
          <div class="card ${isCorrect ? "card-green" : ""}" style="padding:11px 12px;${!isCorrect ? "background:#FEF2F2;border-color:#FCA5A5;" : ""}">
            <div style="font-size:12.5px;font-weight:900;" class="${isCorrect ? "text-green" : "text-red"}">
              ${isCorrect ? `✅ 答對了！+15 XP（正解 ${ansLabel}・已即時備份）` : `❌ 答錯了！現行正解是 ${ansLabel}（已收入錯題並即時備份）`}
            </div>
            <div style="margin-top:4px;font-size:12.5px;font-weight:700;line-height:1.65;">
              ${escapeHtml(formatLawReadable(q.card_explanation.one_liner))}
            </div>
          </div>

          ${q.legal_status === "AMENDED_ANS_CHANGED" ? `
            <div class="card card-amber" style="padding:10px 12px;font-size:12px;font-weight:900;line-height:1.55;">
              ⚠️ 舊題新解防呆：${escapeHtml(formatLawReadable(q.amendment_note || `當年考選部答案 (${q.official_original_answer}) 已因修法變動，116 年現行母法正解為 ${ansLabel}！`))}
            </div>
          ` : ""}

          <!-- 四選項逐項拆彈勘誤 -->
          <div class="col-sm" style="background:var(--fire-mist);padding:10px 11px;border-radius:14px;">
            <div style="font-size:11.5px;font-weight:900;color:var(--fire-navy);">💣 四選項逐項拆彈勘誤${isOptionShuffled ? "（已依本次重排順序對應）" : ""}</div>
            <div class="opt-light-grid">
              ${OPT_KEYS.map((displayLetter, slotIdx) => {
                const origKey = order[slotIdx];
                const ok = accepted.includes(origKey);
                return `
                  <div class="opt-light-item ${ok ? "opt-light-correct" : "opt-light-wrong"}">
                    <b>(${displayLetter})</b> ${escapeHtml(formatLawReadable(q.card_explanation.option_lights?.[origKey] || (ok ? "✅ 正解。" : "❌ 錯誤選項。")))}
                  </div>
                `;
              }).join("")}
            </div>
          </div>

          ${q.anim_id ? `
            <details class="law-details" open>
              <summary>🎬 本題連動互動動畫圖解（點按頁籤切換階段）</summary>
              <div style="margin-top:8px;">${renderAnimationHtml(q.anim_id, animStates)}</div>
            </details>
          ` : ""}

          ${laws.length > 0 ? laws.map((law) => `
            <details class="law-details">
              <summary>📜 檢視 MOJ 核實母法：${escapeHtml(law.lawName)} ${escapeHtml(formatLawReadable(law.articleNo))} (${escapeHtml(formatLawReadable(law.amendedLabel))})</summary>
              <div class="law-details-body">${formatLawParagraphsHtml(law.fullText)}</div>
            </details>
          `).join("") : ""}

          ${renderMnemonicCardHtml(q, aiStyle, sel, aiPrefix, pocketCards)}

          ${nextAction ? `<button type="button" class="btn btn-red btn-full" data-action="${nextAction}">下一題 ➔</button>` : ""}
        </div>
      ` : ""}
    </div>
  `;
}
