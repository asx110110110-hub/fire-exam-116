import { GITHUB_ACTION_YAML, SYLLABUS_116_SCOPE } from "../data/config.js";
import { LAW_NUMBERS_TABLE, LAWS_MASTER } from "../data/laws.js";
import { computeLawFrequency } from "../core/scoring.js";
import { listSnapshots } from "../core/storage.js";
import { escapeHtml, formatDateTimeShort } from "../core/utils.js";
import { formatLawParagraphsHtml, formatLawReadable } from "../core/lawFormat.js";
import { ANIMATION_META, getAnimationMeta, renderAnimationHtml } from "./animations.js?v=4.2.1";

const GAS_QUICK_GUIDE = `// 貼入你的 Google Apps Script「消防特考APP」→ 程式碼.gs
// 完整檔案位於專案資料夾 gas-sync/Code.gs
const FOLDER_NAME = "FireExam_116_消防特考";
const SAVE_FILE_NAME = "FireExam116_進度存檔.json";
const SYNC_TOKEN = ""; // 可自訂密鑰

function getOrCreateSaveFile_() {
  const folders = DriveApp.getFoldersByName(FOLDER_NAME);
  const folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(FOLDER_NAME);
  const files = folder.getFilesByName(SAVE_FILE_NAME);
  while (files.hasNext()) {
    const f = files.next();
    if (f.getMimeType() !== MimeType.GOOGLE_DOCS) return f;
  }
  return folder.createFile(SAVE_FILE_NAME, "{}", MimeType.PLAIN_TEXT);
}
function jsonOut_(o){ return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function doGet(e){
  const t = (e && e.parameter && e.parameter.token) || "";
  if (SYNC_TOKEN && t !== SYNC_TOKEN) return jsonOut_({ok:false,error:"密鑰錯誤"});
  const f = getOrCreateSaveFile_();
  return jsonOut_({ok:true, data: JSON.parse(f.getBlob().getDataAsString("UTF-8") || "{}")});
}
function doPost(e){
  const b = JSON.parse((e && e.postData && e.postData.contents) || "{}");
  if (SYNC_TOKEN && b.token !== SYNC_TOKEN) return jsonOut_({ok:false,error:"密鑰錯誤"});
  getOrCreateSaveFile_().setContent(JSON.stringify(b.data, null, 2));
  return jsonOut_({ok:true, savedAt: new Date().toISOString()});
}`;

export function closeModal() {
  const root = document.getElementById("modal-root");
  if (root) root.innerHTML = "";
}

export async function renderSyncModal(subTab, ctx) {
  const { state, autoSave } = ctx;
  const root = document.getElementById("modal-root");
  if (!root) return;

  const cfg = state.syncConfig || { mode: "local", endpoint: "", syncKey: "", autoCloud: true };
  const snapList = subTab === "snapshots" ? await listSnapshots() : [];
  const status = autoSave.getStatusSnapshot();

  root.innerHTML = `
    <div class="modal-backdrop" data-action="modal-backdrop">
      <div class="modal-panel">
        <div class="modal-header">
          <div>
            <div style="font-size:14.5px;font-weight:900;" class="text-yellow">☁️ 即時自動儲存＆雲端同步中心</div>
            <div style="font-size:10.5px;color:#CBD5E1;margin-top:2px;">${escapeHtml(status.text)}</div>
          </div>
          <button type="button" class="modal-close" data-action="close-modal">✕</button>
        </div>

        <div class="grid-3" style="padding:10px 14px 0;">
          <button type="button" class="btn btn-sm ${subTab === "cloud" ? "btn-navy" : "btn-mist"}" data-action="open-sync-modal" data-subtab="cloud">☁️ 雲端同步</button>
          <button type="button" class="btn btn-sm ${subTab === "io" ? "btn-navy" : "btn-mist"}" data-action="open-sync-modal" data-subtab="io">📦 匯出／還原</button>
          <button type="button" class="btn btn-sm ${subTab === "snapshots" ? "btn-navy" : "btn-mist"}" data-action="open-sync-modal" data-subtab="snapshots">🕰️ 時光機</button>
        </div>

        <div class="modal-body">
          ${subTab === "cloud" ? `
            <div class="card card-green col-sm" style="padding:11px 12px;font-size:11.5px;line-height:1.55;">
              <div style="font-weight:900;" class="text-green">✅ 三層即時備份架構已啟動</div>
              <div>
                <b>第 1 層（0ms）</b>：每次閱讀圖卡、翻開遮蔽、答題、寫申論、模考選答，立即寫入本機＋IndexedDB 雙備份。<br>
                <b>第 2 層（1.2秒自動雲端）</b>：下方設定 Google Drive 或 Cloudflare 後，跨手機與電腦自動即時備份，關閉分頁前也會強制補傳！<br>
                <b>第 3 層（時光機）</b>：自動保留最近 15 份歷史快照，隨時一鍵還原。
              </div>
            </div>

            <div class="col-sm">
              <label style="font-size:11.5px;font-weight:900;">雲端同步模式</label>
              <select id="sync-mode-select" class="select">
                <option value="local" ${cfg.mode === "local" ? "selected" : ""}>僅本機＋IndexedDB 離線自動儲存</option>
                <option value="gas" ${cfg.mode === "gas" ? "selected" : ""}>Google Drive 即時同步（透過 Apps Script）</option>
                <option value="cloudflare" ${cfg.mode === "cloudflare" ? "selected" : ""}>Cloudflare Pages KV 即時同步 (/api/sync)</option>
              </select>
            </div>

            <div class="col-sm">
              <label style="font-size:11.5px;font-weight:900;">同步網址（Google Apps Script 網頁應用程式網址 或 /api/sync）</label>
              <input id="sync-endpoint-input" class="input" type="url" placeholder="https://script.google.com/macros/s/..../exec" value="${escapeHtml(cfg.endpoint || "")}">
            </div>

            <div class="col-sm">
              <label style="font-size:11.5px;font-weight:900;">專屬同步密鑰（選填，與後端 SYNC_TOKEN 一致）</label>
              <input id="sync-key-input" class="input" type="text" placeholder="例：fire116-mykey" value="${escapeHtml(cfg.syncKey || "")}">
            </div>

            <button type="button" class="btn btn-red btn-full" data-action="save-sync-config">💾 儲存同步設定並立即測試連線</button>

            <div class="grid-2">
              <button type="button" class="btn btn-navy" data-action="cloud-push-now">⬆️ 立即推送到雲端</button>
              <button type="button" class="btn btn-green" data-action="cloud-pull-merge">⬇️ 從雲端拉取合併</button>
            </div>

            <button type="button" class="btn btn-mist btn-sm btn-full" data-action="force-pwa-refresh">
              🔄 強制檢查並更新至最新版 App（目前 v4.2・保留所有存檔）
            </button>

            <details class="law-details">
              <summary>📋 展開 Google Drive 即時同步後端程式碼 (Code.gs)</summary>
              <div class="col-sm" style="margin-top:8px;">
                <div style="font-size:11px;line-height:1.5;">貼進你的 Google Apps Script「消防特考APP」部署為網頁應用程式後，把網址貼在上方即可自動同步到 <b>FireExam116_進度存檔.json</b>！</div>
                <textarea readonly rows="7" class="textarea textarea-dark">${escapeHtml(GAS_QUICK_GUIDE)}</textarea>
                <button type="button" class="btn btn-sm btn-green" data-action="copy-gas-code">📋 一鍵複製 Code.gs</button>
              </div>
            </details>
          ` : subTab === "io" ? `
            <div class="col-sm">
              <div style="font-size:12.5px;font-weight:900;">📥 匯出完整進度檔 (.json)</div>
              <div style="font-size:11.5px;" class="text-muted">包含答題紀錄、閱讀進度、錯題庫、口袋卡、所有申論草稿與自訂題庫。</div>
              <button type="button" class="btn btn-red btn-full" data-action="export-progress-json">📦 下載 FireExam116_進度存檔.json</button>
            </div>

            <div class="col-sm" style="padding-top:10px;border-top:1.5px solid var(--border);">
              <div style="font-size:12.5px;font-weight:900;">📤 匯入進度檔還原（相容舊版 v3 存檔！）</div>
              <div style="font-size:11.5px;" class="text-muted">支援直接選取你雲端原有的 <b>FireExam116_進度存檔.json</b>，會以「智慧合併」保留兩邊最高進度不覆蓋！</div>
              <input type="file" id="import-progress-file" accept=".json,application/json,text/plain" class="input">
              <button type="button" class="btn btn-navy btn-full" data-action="import-progress-file">✅ 讀取檔案並智慧合併進度</button>
            </div>

            <div class="col-sm" style="padding-top:10px;border-top:1.5px solid var(--border);">
              <div style="font-size:12.5px;font-weight:900;">🤖 Gemini API Key（免費・僅存本機）</div>
              <div style="font-size:11px;" class="text-muted">填入免費 Google AI Studio Key 後，申論工坊可使用 Gemini 2.5 Flash 進行文字＆「手寫申論紙拍照」多模態逐點閱卷！</div>
              <input id="gemini-key-input" type="password" class="input" placeholder="AIzaSy..." value="${escapeHtml(state.geminiApiKey || "")}">
              <button type="button" class="btn btn-green btn-sm" data-action="save-gemini-key">💾 儲存 API Key</button>
            </div>
          ` : `
            <div style="font-size:11.5px;line-height:1.55;" class="text-muted">
              系統每 3 分鐘及重要操作（交卷、匯入、結算）會自動在 IndexedDB 留存一份版本快照（最多 15 份），誤刪或出錯可隨時一鍵回溯！
            </div>
            <button type="button" class="btn btn-navy btn-sm" data-action="create-manual-snapshot">📸 立即建立一個手動快照</button>
            ${snapList.length === 0 ? `
              <div class="card" style="text-align:center;padding:20px;font-size:12px;" class="text-muted">尚無歷史快照，做任何操作後將自動產生。</div>
            ` : snapList.map((sn) => `
              <div class="card row-between" style="padding:11px 12px;">
                <div class="min-w-0">
                  <div style="font-size:12px;font-weight:900;">${escapeHtml(sn.reason || "自動快照")} <span class="pill pill-mist">Rev.${sn.revision}</span></div>
                  <div style="font-size:10.5px;margin-top:2px;" class="text-muted">
                    ${formatDateTimeShort(sn.createdAt)} • ${sn.xp} XP • 已答 ${sn.answeredCount} 題
                  </div>
                </div>
                <button type="button" class="btn btn-xs btn-red shrink-0" data-action="restore-snapshot" data-snapid="${sn.id}">還原</button>
              </div>
            `).join("")}
          `}
        </div>
      </div>
    </div>
  `;
}

function renderNumbersSection(title, rows) {
  return `
    <div class="col-sm">
      <div style="font-size:12.5px;font-weight:900;color:var(--fire-navy);">${escapeHtml(formatLawReadable(title))}</div>
      <div class="table-scroll">
        <table class="num-table">
          <thead>
            <tr>
              <th style="width:36%;">考點事項</th>
              <th style="width:20%;">法條</th>
              <th style="width:24%;">必背數字/罰則</th>
              <th style="width:20%;">考場陷阱</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((r) => `
              <tr>
                <td style="font-weight:800;">${escapeHtml(formatLawReadable(r.item))}</td>
                <td class="text-muted" style="font-weight:700;">${escapeHtml(formatLawReadable(r.law))}</td>
                <td class="text-red" style="font-weight:900;">${escapeHtml(formatLawReadable(r.val))}</td>
                <td class="text-muted">${escapeHtml(formatLawReadable(r.note))}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

export function renderLawVaultModal(subTab = "laws", searchQuery = "", opts = {}) {
  const root = document.getElementById("modal-root");
  if (!root) return;

  const allQuestions = opts.allQuestions || [];
  const lawGroup = opts.lawGroup || "ALL";
  const freqMap = computeLawFrequency(allQuestions);
  const outScopeQs = allQuestions.filter((q) => q.legal_status === "OUT_OF_SCOPE_116");
  const totalLaws = Object.keys(LAWS_MASTER).length;
  const kw = searchQuery.trim().toLowerCase();

  const lawEntries = Object.entries(LAWS_MASTER).filter(([id, l]) => {
    if (lawGroup !== "ALL" && l.lawGroup !== lawGroup) return false;
    if (!kw) return true;
    const readableArt = formatLawReadable(l.articleNo).toLowerCase();
    const readableText = formatLawReadable(l.fullText).toLowerCase();
    return (
      id.toLowerCase().includes(kw) ||
      l.lawName.toLowerCase().includes(kw) ||
      l.articleNo.toLowerCase().includes(kw) ||
      readableArt.includes(kw) ||
      l.fullText.toLowerCase().includes(kw) ||
      readableText.includes(kw) ||
      l.badges.some((b) => b.toLowerCase().includes(kw) || formatLawReadable(b).toLowerCase().includes(kw))
    );
  });

  const groupChips = [
    { id: "ALL", label: `全部 (${totalLaws})` },
    { id: "fire", label: "🚒 消防法" },
    { id: "hazmat", label: "☣️ 公危＆LPG" },
    { id: "disaster", label: "🌪️ 災防法" },
    { id: "ems", label: "🚑 緊醫法＆EMT" }
  ];

  root.innerHTML = `
    <div class="modal-backdrop" data-action="modal-backdrop">
      <div class="modal-panel">
        <div class="modal-header">
          <div>
            <div style="font-size:14px;font-weight:900;" class="text-yellow">📜 MOJ 現行母法庫・考頻・數字表・116範圍</div>
            <div style="font-size:10px;color:#CBD5E1;margin-top:2px;">逐條核實全國法規資料庫（${totalLaws} 條現行核心條文・白話分段排版）</div>
          </div>
          <button type="button" class="modal-close" data-action="close-modal">✕</button>
        </div>

        <div class="grid-4" style="padding:10px 14px 0;">
          <button type="button" class="btn btn-xs ${subTab === "laws" ? "btn-navy" : "btn-mist"}" data-action="open-law-vault" data-subtab="laws">📜 現行母法</button>
          <button type="button" class="btn btn-xs ${subTab === "numbers" ? "btn-navy" : "btn-mist"}" data-action="open-law-vault" data-subtab="numbers">🔢 數字罰則</button>
          <button type="button" class="btn btn-xs ${subTab === "scope" ? "btn-navy" : "btn-mist"}" data-action="open-law-vault" data-subtab="scope">🎯 116範圍</button>
          <button type="button" class="btn btn-xs ${subTab === "tools" || subTab === "import" || subTab === "cron" ? "btn-navy" : "btn-mist"}" data-action="open-law-vault" data-subtab="tools">⚙️ 匯入排程</button>
        </div>

        <div class="modal-body">
          ${subTab === "laws" ? `
            <div class="chip-row">
              ${groupChips.map((g) => `
                <button type="button" class="btn btn-xs shrink-0 ${lawGroup === g.id ? "btn-red" : "btn-mist"}" data-action="law-vault-group" data-group="${g.id}">${g.label}</button>
              `).join("")}
            </div>
            <input type="search" id="law-search-input" class="input" placeholder="🔍 搜尋條號或關鍵字（例：43-1、第73-1條、EMT、30倍、15人、消毒...）" value="${escapeHtml(searchQuery)}">
            ${lawEntries.length === 0 ? `
              <div class="card" style="text-align:center;padding:18px;font-size:12px;" class="text-muted">找不到符合「${escapeHtml(searchQuery)}」的條文。</div>
            ` : lawEntries.map(([lawId, l]) => {
              const freq = freqMap[lawId];
              const hitCount = freq ? freq.count : 0;
              const hitYears = freq && freq.years.length > 0 ? freq.years.join("/") : "";
              const cleanArt = formatLawReadable(l.articleNo);
              return `
                <div class="card col-sm" style="padding:12px;background:var(--fire-mist);">
                  <div class="row-between" style="align-items:flex-start;">
                    <div class="min-w-0">
                      <div style="font-size:13px;font-weight:900;">${escapeHtml(l.lawName)} ${escapeHtml(cleanArt)}</div>
                      <div style="font-size:9.5px;" class="text-muted">PCODE: ${escapeHtml(l.pcode)}</div>
                    </div>
                    <span class="pill ${l.lawGroup === "out" ? "pill-orange" : "pill-green"} shrink-0">${escapeHtml(formatLawReadable(l.amendedLabel))}</span>
                  </div>
                  <div class="row wrap" style="gap:4px;">
                    ${hitCount > 0 ? `<span class="pill pill-red">🔥 111–115 考過 ${hitCount} 次（${hitYears}年）</span>` : ""}
                    ${l.badges.map((b) => `<span class="pill pill-mist text-red">${escapeHtml(formatLawReadable(b))}</span>`).join("")}
                  </div>
                  <div style="font-size:12px;line-height:1.72;color:#334155;">${formatLawParagraphsHtml(l.fullText)}</div>
                  ${hitCount > 0 ? `
                    <div style="padding-top:4px;">
                      <button type="button" class="btn btn-xs btn-navy" data-action="drill-law" data-lawid="${escapeHtml(lawId)}" data-label="${escapeHtml(`${l.lawName} ${cleanArt}`)}">
                        🎯 一鍵專刷本條 ${hitCount} 題考古題 ➔
                      </button>
                    </div>
                  ` : ""}
                </div>
              `;
            }).join("")}
          ` : subTab === "numbers" ? `
            <div class="card card-amber" style="padding:10px 12px;font-size:11.5px;font-weight:800;line-height:1.55;">
              ⚡ 四大母法（消防法 113/11/29・公危辦法 113/07/16・災防法 114/05/28・緊醫法＋EMT 114/01/01）全部數字與罰則一次對照，考前 10 分鐘狂掃必勝！
            </div>
            ${renderNumbersSection("💰 一、罰鍰金額＆刑責階梯總表（3千 → 1,000萬）", LAW_NUMBERS_TABLE.fines)}
            ${renderNumbersSection("⏱️ 二、期限・天數・年數・頻率總表", LAW_NUMBERS_TABLE.deadlines)}
            ${renderNumbersSection("📐 三、距離・高度・面積・容量・重量總表", LAW_NUMBERS_TABLE.dimensions)}
            ${renderNumbersSection("🔢 四、倍數・人數・比例・組織門檻總表", LAW_NUMBERS_TABLE.thresholds)}
          ` : subTab === "scope" ? `
            <div class="card card-navy col-sm" style="padding:12px;">
              <div style="font-size:12px;font-weight:900;" class="text-yellow">⚖️ ${escapeHtml(formatLawReadable(SYLLABUS_116_SCOPE.officialRule))}</div>
              <div style="font-size:11.5px;font-weight:900;color:#fff;">${escapeHtml(formatLawReadable(SYLLABUS_116_SCOPE.weightingFormula))}</div>
              <div style="font-size:11px;color:#CBD5E1;line-height:1.55;">${escapeHtml(formatLawReadable(SYLLABUS_116_SCOPE.admissionRule))}</div>
            </div>

            <div class="col-sm">
              <div style="font-size:12.5px;font-weight:900;color:var(--fire-green);">✅ 116 四等外軌必考核心範圍（占總分 70%）</div>
              ${SYLLABUS_116_SCOPE.mustStudy.map((m) => `
                <div class="card card-green col-sm" style="padding:11px;">
                  <div class="row-between">
                    <span style="font-size:12px;font-weight:900;">${escapeHtml(formatLawReadable(m.title))}</span>
                    <span class="pill pill-green">${escapeHtml(m.weight)}</span>
                  </div>
                  <div style="font-size:10px;font-weight:800;" class="text-green">${escapeHtml(m.code)} • ${escapeHtml(m.date)}</div>
                  <div style="font-size:11.5px;line-height:1.6;color:#1E293B;">${escapeHtml(formatLawReadable(m.notes))}</div>
                </div>
              `).join("")}
            </div>

            <div class="col-sm">
              <div style="font-size:12.5px;font-weight:900;color:var(--fire-red);">🚫 116 明確汰除／不會考範圍（絕不浪費時間！）</div>
              ${SYLLABUS_116_SCOPE.excludedOutOfScope.map((ex) => `
                <div class="card col-sm" style="padding:11px;background:#FFF5F5;border-color:rgba(200,16,46,0.3);">
                  <div style="font-size:12px;font-weight:900;color:var(--fire-red);">${escapeHtml(formatLawReadable(ex.title))}</div>
                  <div style="font-size:11px;line-height:1.55;color:#334155;"><b>淘汰依據：</b>${escapeHtml(formatLawReadable(ex.reason))}</div>
                  <div style="font-size:11px;line-height:1.55;color:#0F5132;"><b>App 處置：</b>${escapeHtml(formatLawReadable(ex.action))}</div>
                </div>
              `).join("")}
            </div>

            <div class="card col-sm" style="padding:11px;background:var(--fire-mist);">
              <div style="font-size:11.5px;font-weight:900;">🗑️ 題庫已自動隱藏之非 116 舊題清單（共 ${outScopeQs.length} 題爆竹舊題）</div>
              <div style="font-size:10.5px;line-height:1.55;" class="text-muted">
                ${outScopeQs.map((q) => `• <b>${escapeHtml(q.q_id)}</b>（${q.exam_year}年）：${escapeHtml(formatLawReadable(q.stem.slice(0, 34)))}…`).join("<br>") || "目前無隱藏舊題"}
              </div>
            </div>
          ` : `
            <div class="col-sm">
              <div style="font-size:12px;font-weight:900;">📥 匯入自訂題庫 JSON（自動去重並即時同步）</div>
              <textarea id="json-import-box" rows="6" class="textarea textarea-dark" placeholder='[{"q_id":"FL-116-01","subject":"消防與災害防救法規概要","exam_year":116,"stem":"...","options":{"A":"...","B":"...","C":"...","D":"..."},"current_valid_answer":"A"}]'></textarea>
              <button type="button" class="btn btn-red btn-full" data-action="import-custom-qs">✅ 驗證去重並匯入題庫</button>
            </div>
            <div class="col-sm" style="padding-top:10px;border-top:1.5px solid var(--border);">
              <div style="font-size:12px;font-weight:900;">🤖 免費 GitHub Actions 每月 1 日自動核對母法排程</div>
              <textarea readonly rows="8" class="textarea textarea-dark">${escapeHtml(GITHUB_ACTION_YAML)}</textarea>
              <button type="button" class="btn btn-green btn-full" data-action="copy-github-yaml">📋 複製免費排程 YAML</button>
            </div>
          `}
        </div>
      </div>
    </div>
  `;
}

export function renderAnimationGalleryModal(selectedAnimId = "anim-ev-battery", animStates = {}, activeGroup = "ALL") {
  const root = document.getElementById("modal-root");
  if (!root) return;

  const sciCount = ANIMATION_META.filter((a) => a.group === "sci").length;
  const lawCount = ANIMATION_META.filter((a) => a.group === "law").length;
  const filtered = activeGroup === "ALL"
    ? ANIMATION_META
    : ANIMATION_META.filter((a) => a.group === activeGroup);

  const curMeta = filtered.find((a) => a.id === selectedAnimId) || filtered[0] || ANIMATION_META[0];
  const curId = curMeta.id;
  const linkedMeta = getAnimationMeta(curId);

  root.innerHTML = `
    <div class="modal-backdrop" data-action="modal-backdrop">
      <div class="modal-panel">
        <div class="modal-header">
          <div>
            <div style="font-size:14.5px;font-weight:900;" class="text-yellow">🎬 116 互動動畫＆視覺圖解館（${ANIMATION_META.length} 組）</div>
            <div style="font-size:10.5px;color:#CBD5E1;margin-top:2px;">火災學 ${sciCount} 組 ＋ 消防法規 ${lawCount} 組・點分頁即時互動・100% 免費離線</div>
          </div>
          <button type="button" class="modal-close" data-action="close-modal">✕</button>
        </div>

        <div class="grid-3" style="padding:10px 14px 0;">
          <button type="button" class="btn btn-xs ${activeGroup === "ALL" ? "btn-navy" : "btn-mist"}" data-action="anim-gallery-group" data-group="ALL">🎬 全部 (${ANIMATION_META.length})</button>
          <button type="button" class="btn btn-xs ${activeGroup === "sci" ? "btn-red" : "btn-mist"}" data-action="anim-gallery-group" data-group="sci">🔥 火災學 (${sciCount})</button>
          <button type="button" class="btn btn-xs ${activeGroup === "law" ? "btn-navy" : "btn-mist"}" data-action="anim-gallery-group" data-group="law">📜 消防法規 (${lawCount})</button>
        </div>

        <div class="modal-body">
          <div class="row wrap" style="gap:6px;">
            ${filtered.map((item) => `
              <button type="button" class="btn btn-xs ${item.id === curId ? "btn-red" : "btn-mist"}" data-action="anim-gallery-select" data-animid="${escapeHtml(item.id)}">
                ${item.icon} ${escapeHtml(item.shortTitle)}
              </button>
            `).join("")}
          </div>

          ${renderAnimationHtml(curId, animStates)}

          ${linkedMeta && linkedMeta.coachId ? `
            <button type="button" class="btn btn-navy btn-full" data-action="gallery-open-coach" data-chid="${escapeHtml(linkedMeta.coachId)}">
              📖 去讀對應陪跑精讀課（搭配遮蔽背誦＆即時快考） ➔
            </button>
          ` : ""}
        </div>
      </div>
    </div>
  `;
}

export { GAS_QUICK_GUIDE };
