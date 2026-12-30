import { LAWS_MASTER } from "../data/laws.js";
import { escapeHtml } from "../core/utils.js";
import { formatLawParagraphsHtml, formatLawReadable } from "../core/lawFormat.js";
import { ANIMATION_IDS, renderAnimationHtml } from "./animations.js?v=4.4.0";
import { renderQuestionCardHtml } from "./questionCard.js?v=4.4.0";

function formatCloakText(raw, cloakOn, revealedMap, cardKey) {
  let tokenIdx = 0;
  return escapeHtml(formatLawReadable(raw)).replace(/\{\{(.+?)\}\}/g, (_, word) => {
    const key = `${cardKey}-${tokenIdx++}`;
    if (!cloakOn) return `<span class="cloak-token cloak-off">${word}</span>`;
    const isRev = Boolean(revealedMap[key]);
    return `<span class="cloak-token ${isRev ? "cloak-revealed" : "cloak-hidden"}" data-action="toggle-cloak-token" data-token="${key}">${word}</span>`;
  });
}

export function renderCoach(container, ctx) {
  const { state, runtime, allChapters } = ctx;
  const cv = runtime.coach;

  if (cv.mode === "list") {
    const subjFilter = cv.subjectFilter || "ALL";
    const filterGroups = [
      { id: "ALL", label: `全部 (${allChapters.length})` },
      { id: "消防法規", label: "📜 消防法規 (35%)" },
      { id: "火災學", label: "🔥 火災學 (35%)" },
      { id: "物理化學", label: "⚗️ 物化" },
      { id: "法學英文", label: "⚖️ 法英" },
      { id: "國文", label: "✍️ 國文" }
    ];
    const matchGroup = (ch) => {
      if (subjFilter === "ALL") return true;
      if (subjFilter === "消防法規") return ch.subject === "消防法" || ch.subject === "消防法規" || ch.subject === "災防與緊醫法" || ch.subject === "公共危險物品";
      return ch.subject === subjFilter;
    };
    const visibleChapters = allChapters.filter(matchGroup);

    container.innerHTML = `
      <div class="card card-navy col-sm fade-in">
        <div class="row-between wrap" style="gap:6px;">
          <div style="font-size:12px;font-weight:900;" class="text-yellow">🎓 116 旗艦動畫陪跑教室（${allChapters.length} 大藍圖全覆蓋）</div>
          <button type="button" class="btn btn-xs btn-yellow" data-action="open-anim-gallery">🎬 直接看全部 ${ANIMATION_IDS.length} 組動畫 ➔</button>
        </div>
        <div style="font-size:16px;font-weight:900;">互動動畫圖解 ➔ 遮蔽挖空背誦 ➔ 立即快考</div>
        <div style="font-size:11.5px;color:#CBD5E1;line-height:1.5;">
          全 ${allChapters.length} 課 ${allChapters.reduce((a, c) => a + c.cards.length, 0)} 張高頻圖卡，兩大加權主科（70%）獨家內建 ${ANIMATION_IDS.length} 組互動動畫圖解與清爽中文條號，翻卡即自動存檔！
        </div>
      </div>

      <div class="row wrap" style="gap:5px;">
        ${filterGroups.map((g) => `
          <button type="button" class="btn btn-xs ${subjFilter === g.id ? "btn-red" : "btn-white"}" data-action="coach-filter-subj" data-subj="${g.id}">
            ${g.label}
          </button>
        `).join("")}
      </div>

      <div class="tablet-grid-2">
        ${visibleChapters.map((ch) => {
          const p = state.coachProgress[ch.id] || { views: 0, cardsRead: [], bestScore: 0, bestTotal: 5, stars: 0 };
          const readCount = (p.cardsRead || []).length;
          const totalCount = ch.cards.length;
          const readPct = Math.round((readCount / Math.max(1, totalCount)) * 100);
          const stars = "⭐".repeat(p.stars || 0) + "☆".repeat(3 - (p.stars || 0));
          const animCount = ch.cards.filter((c) => c.animId).length;
          return `
            <button type="button" class="card card-press col-sm" style="width:100%;text-align:left;" data-action="open-coach-ch" data-chid="${ch.id}">
              <div class="row-between">
                <div class="row min-w-0">
                  <div style="width:46px;height:46px;border-radius:15px;background:var(--fire-mist);display:flex;align-items:center;justify-content:center;font-size:22px;flex-shrink:0;">${ch.icon}</div>
                  <div class="min-w-0">
                    <div class="row wrap" style="gap:4px;">
                      <span class="pill pill-red">${escapeHtml(ch.num)}</span>
                      ${animCount > 0 ? `<span class="pill pill-navy">🎬 動畫×${animCount}</span>` : ""}
                      <span style="font-size:10.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" class="text-muted">${escapeHtml(formatLawReadable(ch.lawBadge))}</span>
                    </div>
                    <div style="font-size:14px;font-weight:900;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(formatLawReadable(ch.title))}</div>
                    <div style="font-size:11px;font-weight:700;margin-top:2px;" class="text-muted">
                      ${stars} • 已讀 ${readCount}/${totalCount} 卡 • 最高 ${p.bestScore}/${p.bestTotal}
                    </div>
                  </div>
                </div>
                <span class="text-red shrink-0" style="font-size:18px;font-weight:900;">➔</span>
              </div>
              <div class="bar-track" style="height:6px;margin-top:4px;">
                <div class="bar-fill" style="width:${readPct}%;background:${readPct === 100 ? "var(--fire-green)" : "var(--fire-navy)"};"></div>
              </div>
            </button>
          `;
        }).join("")}
      </div>
    `;
    return;
  }

  const ch = allChapters.find((c) => c.id === cv.chId);
  if (!ch) {
    cv.mode = "list";
    renderCoach(container, ctx);
    return;
  }

  if (cv.mode === "study") {
    const safeIdx = Math.max(0, Math.min(ch.cards.length - 1, cv.cardIdx || 0));
    const card = ch.cards[safeIdx];
    const law = card.lawId ? LAWS_MASTER[card.lawId] : null;
    const p = state.coachProgress[ch.id] || { cardsRead: [] };
    const readSet = new Set(p.cardsRead || []);

    container.innerHTML = `
      <div class="row-between">
        <button type="button" class="btn btn-sm btn-white" data-action="coach-back-list">← 回章節列表</button>
        <div style="font-size:12px;font-weight:900;">${escapeHtml(ch.num)} (${safeIdx + 1}/${ch.cards.length})</div>
      </div>

      <!-- 圖卡閱讀進度點 -->
      <div class="row" style="gap:6px;">
        ${ch.cards.map((_, i) => `
          <button type="button" class="flex-1" style="height:8px;border-radius:999px;background:${i === safeIdx ? "var(--fire-red)" : readSet.has(i) ? "var(--fire-green)" : "#CBD5E1"};" data-action="coach-set-card" data-idx="${i}" aria-label="第 ${i + 1} 張圖卡"></button>
        `).join("")}
      </div>

      <!-- 重點遮蔽控制列 -->
      <div class="card card-navy row-between" style="padding:10px 12px;border-width:1.5px;">
        <button type="button" class="btn btn-sm ${cv.cloakOn ? "btn-yellow" : "btn-glass"}" data-action="coach-toggle-cloak">
          ${cv.cloakOn ? "👁️ 重點遮蔽：開啟中" : "👁️ 開啟重點遮蔽"}
        </button>
        ${cv.cloakOn ? `
          <div class="row" style="gap:5px;">
            <button type="button" class="btn btn-xs btn-glass" data-action="coach-reveal-all" data-val="1">全部偷看</button>
            <button type="button" class="btn btn-xs btn-red" data-action="coach-reveal-all" data-val="0">全部重蓋</button>
          </div>
        ` : `<span style="font-size:10.5px;color:#CBD5E1;font-weight:700;">點黑條可單獨揭曉</span>`}
      </div>

      <!-- 重點圖卡主體 -->
      <div class="card col-lg fade-in" style="border:2px solid var(--fire-navy);">
        <div class="row">
          <span style="width:42px;height:42px;border-radius:14px;background:#FEF2F2;display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0;">${card.icon}</span>
          <div>
            <div style="font-size:11px;font-weight:900;" class="text-red">${escapeHtml(ch.subject)} • ${escapeHtml(formatLawReadable(ch.title))}</div>
            <div style="font-size:16px;font-weight:900;margin-top:2px;">${escapeHtml(formatLawReadable(card.title))}</div>
          </div>
        </div>

        ${card.animId ? renderAnimationHtml(card.animId, runtime.animStates) : ""}

        <div class="card card-amber" style="padding:10px 12px;font-size:12.5px;font-weight:900;line-height:1.6;">
          🗣️ 口訣：${escapeHtml(formatLawReadable(card.rhyme))}
        </div>

        <div class="col">
          ${card.points.map((pt, pi) => `
            <div style="padding:11px 12px;border-radius:14px;background:var(--fire-mist);font-size:13px;line-height:1.75;font-weight:600;">
              <span class="text-red" style="font-weight:900;margin-right:4px;">▸</span>${formatCloakText(pt, cv.cloakOn, cv.revealed, `c${safeIdx}p${pi}`)}
            </div>
          `).join("")}
        </div>

        ${law ? `
          <details class="law-details">
            <summary>📜 檢視核實母法原文：${escapeHtml(law.lawName)} ${escapeHtml(formatLawReadable(law.articleNo))} (${escapeHtml(formatLawReadable(law.amendedLabel))})</summary>
            <div class="law-details-body">${formatLawParagraphsHtml(law.fullText)}</div>
          </details>
        ` : ""}
      </div>

      <div class="grid-2">
        <button type="button" class="btn btn-white" data-action="coach-set-card" data-idx="${Math.max(0, safeIdx - 1)}" ${safeIdx === 0 ? "disabled" : ""}>◀ 上一張圖卡</button>
        ${safeIdx + 1 < ch.cards.length
          ? `<button type="button" class="btn btn-navy" data-action="coach-set-card" data-idx="${safeIdx + 1}">下一張圖卡 ▶</button>`
          : `<button type="button" class="btn btn-red" data-action="coach-start-quiz" data-count="5">⚡ 讀完了！快考 5 題</button>`}
      </div>
      <button type="button" class="btn btn-yellow btn-full" data-action="coach-start-quiz" data-count="5">⚡ 直接進入本課 5 題精華快考</button>
    `;
    return;
  }

  // Quiz mode inside Coach
  if (cv.quizFinished) {
    const pct = Math.round((cv.quizScore / Math.max(1, cv.quizQs.length)) * 100);
    container.innerHTML = `
      <div class="card card-navy col-lg fade-in" style="text-align:center;padding:24px 16px;">
        <div style="font-size:12px;font-weight:900;" class="text-yellow">⚡ ${escapeHtml(ch.num)} 快考驗收結果</div>
        <div style="font-size:48px;font-weight:900;color:${pct >= 80 ? "var(--fire-green)" : pct >= 60 ? "var(--fire-yellow)" : "var(--fire-red)"};">
          ${cv.quizScore} / ${cv.quizQs.length}
        </div>
        <div style="font-size:14px;font-weight:900;">
          ${pct >= 80 ? "🏆 完熟達標！已自動點亮進度藍圖並即時存檔！" : "🔥 錯題已收進滅火庫，再翻一次遮蔽圖卡就穩了！"}
        </div>
        <div class="grid-2" style="padding-top:8px;">
          <button type="button" class="btn btn-glass" data-action="coach-return-cards">🔄 重讀本課圖卡</button>
          <button type="button" class="btn btn-yellow" data-action="coach-back-list">📚 回章節列表</button>
        </div>
      </div>
    `;
    return;
  }

  const q = cv.quizQs[cv.quizIdx];
  container.innerHTML = `
    <div class="row-between">
      <button type="button" class="btn btn-sm btn-white" data-action="coach-return-cards">← 回圖卡</button>
      <span style="font-size:12px;font-weight:900;">⚡ ${escapeHtml(ch.num)} 快考第 ${cv.quizIdx + 1} / ${cv.quizQs.length} 題</span>
    </div>
    ${renderQuestionCardHtml(q, cv.quizSelected, "coach-pick", "coach-next", "coach", cv.aiStyle, state.pocketCards, runtime.animStates)}
  `;
}
