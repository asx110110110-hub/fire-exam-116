import { escapeHtml } from "../core/utils.js";
import { formatLawReadable } from "../core/lawFormat.js";

export function renderWrong(container, ctx) {
  const { state, allQuestions } = ctx;
  const wrongIds = Object.keys(state.wrongMap);
  const tags = ["📜 母法條文不熟", "🔢 數字罰鍰混淆", "🧠 觀念模糊", "👀 粗心漏看"];

  container.innerHTML = `
    <div class="card card-navy col-sm fade-in">
      <div class="row-between">
        <div style="font-size:12.5px;font-weight:900;" class="text-yellow">🧯 錯題滅火雷達</div>
        <span class="pill pill-red">${wrongIds.length} 處火點待滅</span>
      </div>
      <div style="font-size:11.5px;color:#CBD5E1;">每題連續答對 3 次自動「殘火處理完畢」移出，所有錯因標籤與進度皆即時存檔！</div>
      ${wrongIds.length > 0 ? `
        <button type="button" class="btn btn-yellow btn-full" style="margin-top:6px;" data-action="wrong-drill-all">
          🔥 一鍵連續重刷全部 ${wrongIds.length} 題待滅錯題
        </button>
      ` : ""}
    </div>

    ${wrongIds.length === 0 ? `
      <div class="card col-sm" style="text-align:center;padding:26px 16px;">
        <div style="font-size:32px;">✅</div>
        <div style="font-size:14.5px;font-weight:900;">目前無待滅火錯題！</div>
        <div style="font-size:12px;" class="text-muted">去「🎓 陪跑」或「🎴 刷題」練習，答錯會自動收入這裡並啟動口訣教練。</div>
      </div>
    ` : wrongIds.map((id) => {
      const q = allQuestions.find((x) => x.q_id === id);
      if (!q) return "";
      const w = state.wrongMap[id];
      return `
        <div class="card col-sm">
          <div class="row-between">
            <span style="font-size:11px;font-weight:900;" class="text-red">🔥 連對進度 ${w.streakToClear || 0}/3 • ${escapeHtml(q.q_id)}</span>
            <button type="button" class="btn btn-xs btn-red" data-action="wrong-practice-one" data-qid="${escapeHtml(id)}">立即重刷 ➔</button>
          </div>
          <div style="font-size:12.5px;font-weight:900;line-height:1.5;">${escapeHtml(formatLawReadable(q.stem))}</div>
          <div class="card card-amber" style="padding:8px 10px;font-size:11.5px;font-weight:800;">
            🗣️ 口訣：${escapeHtml(formatLawReadable(q.mnemonic?.rhyme || q.card_explanation.one_liner))}
          </div>
          <div class="row wrap" style="gap:5px;">
            ${tags.map((t) => `
              <button type="button" class="btn btn-xs ${w.tag === t ? "btn-navy" : "btn-mist"}" data-action="wrong-set-tag" data-qid="${escapeHtml(id)}" data-tag="${escapeHtml(t)}">${t}</button>
            `).join("")}
          </div>
        </div>
      `;
    }).join("")}

    <!-- 口訣口袋卡 -->
    <div class="col" style="padding-top:6px;">
      <div style="font-size:12.5px;font-weight:900;padding:0 2px;">⭐ 我的口訣口袋卡 (${state.pocketCards.length})</div>
      ${state.pocketCards.length === 0 ? `
        <div class="card" style="text-align:center;padding:18px;font-size:12px;" class="text-muted">
          答題後點「☆ 存口袋卡」，就能把最順口的口訣收藏在這並即時雲端備份！
        </div>
      ` : state.pocketCards.map((c) => `
        <div class="card card-navy col-sm" style="padding:12px 14px;border-width:1.5px;">
          <div class="row-between">
            <span style="font-size:11px;font-weight:700;color:#CBD5E1;">${escapeHtml(formatLawReadable(c.title))}</span>
            <button type="button" class="btn btn-xs btn-glass text-yellow" data-action="toggle-pocket" data-qid="${escapeHtml(c.id)}">移除</button>
          </div>
          <div style="font-size:12.5px;font-weight:900;line-height:1.5;" class="text-yellow">🗣️ ${escapeHtml(formatLawReadable(c.rhyme))}</div>
        </div>
      `).join("")}
    </div>
  `;
}
