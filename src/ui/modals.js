import { GITHUB_ACTION_YAML } from "../data/config.js";
import { LAWS_MASTER } from "../data/laws.js";
import { listSnapshots } from "../core/storage.js";
import { escapeHtml, formatDateTimeShort } from "../core/utils.js";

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
              <div style="font-size:12.5px;font-weight:900;">🤖 Gemini API Key（選填・僅存本機）</div>
              <div style="font-size:11px;" class="text-muted">填入免費 Google AI Studio Key 後，申論工坊可使用 Gemini 2.5 Flash 逐點批改給分。</div>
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

export function renderLawVaultModal(subTab, searchQuery = "") {
  const root = document.getElementById("modal-root");
  if (!root) return;

  const kw = searchQuery.trim().toLowerCase();
  const laws = Object.values(LAWS_MASTER).filter((l) => {
    if (!kw) return true;
    return (
      l.lawName.toLowerCase().includes(kw) ||
      l.articleNo.toLowerCase().includes(kw) ||
      l.fullText.toLowerCase().includes(kw) ||
      l.badges.some((b) => b.toLowerCase().includes(kw))
    );
  });

  root.innerHTML = `
    <div class="modal-backdrop" data-action="modal-backdrop">
      <div class="modal-panel">
        <div class="modal-header">
          <div style="font-size:14.5px;font-weight:900;" class="text-yellow">📜 中華民國現行母法主檔 (${Object.keys(LAWS_MASTER).length} 條)</div>
          <button type="button" class="modal-close" data-action="close-modal">✕</button>
        </div>

        <div class="grid-3" style="padding:10px 14px 0;">
          <button type="button" class="btn btn-sm ${subTab === "laws" ? "btn-navy" : "btn-mist"}" data-action="open-law-vault" data-subtab="laws">現行母法</button>
          <button type="button" class="btn btn-sm ${subTab === "import" ? "btn-navy" : "btn-mist"}" data-action="open-law-vault" data-subtab="import">匯入題庫</button>
          <button type="button" class="btn btn-sm ${subTab === "cron" ? "btn-navy" : "btn-mist"}" data-action="open-law-vault" data-subtab="cron">每月核對</button>
        </div>

        <div class="modal-body">
          ${subTab === "laws" ? `
            <input type="search" id="law-search-input" class="input" placeholder="🔍 搜尋條號或關鍵字（例：43-1、倉庫、吹哨、警戒區...）" value="${escapeHtml(searchQuery)}">
            ${laws.map((l) => `
              <div class="card col-sm" style="padding:12px;background:var(--fire-mist);">
                <div class="row-between">
                  <span style="font-size:12.5px;font-weight:900;">${escapeHtml(l.lawName)} ${escapeHtml(l.articleNo)}</span>
                  <span class="pill pill-green">${escapeHtml(l.amendedLabel)}</span>
                </div>
                <div class="row wrap" style="gap:4px;">
                  ${l.badges.map((b) => `<span class="pill pill-mist text-red">${escapeHtml(b)}</span>`).join("")}
                </div>
                <div style="font-size:11.5px;line-height:1.6;color:#334155;">${escapeHtml(l.fullText)}</div>
              </div>
            `).join("")}
          ` : subTab === "import" ? `
            <div style="font-size:12px;font-weight:700;" class="text-muted">
              貼上 111–115 歷屆真題 JSON 陣列直接擴充題庫（自動去重 q_id 並即時同步存檔）：
            </div>
            <textarea id="json-import-box" rows="8" class="textarea textarea-dark" placeholder='[{"q_id":"FL-114-01","subject":"消防與災害防救法規概要","exam_year":114,"stem":"...","options":{"A":"...","B":"...","C":"...","D":"..."},"current_valid_answer":"A"}]'></textarea>
            <button type="button" class="btn btn-red btn-full" data-action="import-custom-qs">✅ 驗證去重並匯入題庫</button>
          ` : `
            <div style="font-size:12px;font-weight:700;line-height:1.6;" class="text-muted">
              搭配 GitHub Actions 每月 1 日免費自動比對全國法規資料庫：
            </div>
            <textarea readonly rows="10" class="textarea textarea-dark">${escapeHtml(GITHUB_ACTION_YAML)}</textarea>
            <button type="button" class="btn btn-green btn-full" data-action="copy-github-yaml">📋 複製免費排程 YAML</button>
          `}
        </div>
      </div>
    </div>
  `;
}

export { GAS_QUICK_GUIDE };
