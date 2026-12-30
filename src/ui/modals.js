import { GITHUB_ACTION_YAML, SYLLABUS_116_SCOPE } from "../data/config.js";
import { LAW_NUMBERS_TABLE, LAWS_MASTER } from "../data/laws.js";
import { computeLawFrequency } from "../core/scoring.js";
import { encodeSyncPairingPayload, isGitHubPagesHost, listSnapshots } from "../core/storage.js?v=5.1.0";
import { escapeHtml, formatDateTimeShort } from "../core/utils.js";
import { formatLawParagraphsHtml, formatLawReadable } from "../core/lawFormat.js";
import { ANIMATION_META, getAnimationMeta, renderAnimationHtml } from "./animations.js?v=5.1.0";

const GAS_QUICK_GUIDE = `/**
 * FireExam 116｜Google Drive 即時雲端同步後端 (Google Apps Script v4.3)
 * 貼入你的 Google Apps Script「消防特考APP」→ 程式碼.gs
 * 完整檔案位於專案資料夾 gas-sync/Code.gs
 */
const FOLDER_NAME = "FireExam_116_消防特考";
const SAVE_FILE_NAME = "FireExam116_進度存檔.json";
const SYNC_TOKEN = ""; // 選填：可自訂密鑰，並在 App 填入相同密鑰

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

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function mergeSaveData_(existing, incoming) {
  if (!existing || typeof existing !== "object" || Object.keys(existing).length === 0) return incoming;
  if (!incoming || typeof incoming !== "object") return existing;
  const incNewer = String(incoming.updatedAt || "") >= String(existing.updatedAt || "");
  const p = incNewer ? incoming : existing;
  const s = incNewer ? existing : incoming;

  const answeredMap = Object.assign({}, s.answeredMap || {});
  const pAns = p.answeredMap || {};
  Object.keys(pAns).forEach(function (qId) {
    const rec = pAns[qId];
    const prev = answeredMap[qId];
    if (!prev) { answeredMap[qId] = rec; return; }
    const recLatest = String(rec.lastAnsweredAt || "") >= String(prev.lastAnsweredAt || "");
    const maxWrong = Math.max(prev.wrongCount || 0, rec.wrongCount || 0);
    const maxCorrect = Math.max(prev.correctCount || 0, rec.correctCount || 0);
    const firstCorrect = typeof prev.firstCorrect === "boolean" ? prev.firstCorrect
      : (typeof rec.firstCorrect === "boolean" ? rec.firstCorrect : (maxWrong === 0 && maxCorrect > 0));
    answeredMap[qId] = {
      correctCount: maxCorrect, wrongCount: maxWrong, firstCorrect: firstCorrect,
      lastCorrect: recLatest ? rec.lastCorrect : prev.lastCorrect,
      lastAnsweredAt: recLatest ? rec.lastAnsweredAt : prev.lastAnsweredAt
    };
  });

  const clearedWrongMap = {};
  const eCleared = existing.clearedWrongMap || {};
  const iCleared = incoming.clearedWrongMap || {};
  Object.keys(Object.assign({}, eCleared, iCleared)).forEach(function (qId) {
    const ta = String(eCleared[qId] || ""), tb = String(iCleared[qId] || "");
    const mx = ta >= tb ? ta : tb;
    if (mx) clearedWrongMap[qId] = mx;
  });

  const wrongMap = {};
  const eWrong = existing.wrongMap || {}, iWrong = incoming.wrongMap || {};
  const eAns = existing.answeredMap || {}, iAns = incoming.answeredMap || {};
  Object.keys(Object.assign({}, eWrong, iWrong)).forEach(function (qId) {
    const wa = eWrong[qId], wb = iWrong[qId];
    const tsa = wa ? String(wa.updatedAt || wa.addedAt || "") : "";
    const tsb = wb ? String(wb.updatedAt || wb.addedAt || "") : "";
    let chosen = null, chosenTs = "", otherWrong = null, otherAns = null;
    if (wa && wb) {
      if (tsb >= tsa) { chosen = wb; chosenTs = tsb; otherWrong = wa; otherAns = eAns[qId]; }
      else { chosen = wa; chosenTs = tsa; otherWrong = wb; otherAns = iAns[qId]; }
    } else if (wa) { chosen = wa; chosenTs = tsa; otherWrong = wb; otherAns = iAns[qId]; }
    else if (wb) { chosen = wb; chosenTs = tsb; otherWrong = wa; otherAns = eAns[qId]; }
    if (!chosen) return;
    if (clearedWrongMap[qId] && clearedWrongMap[qId] > chosenTs) return;
    if (!otherWrong && otherAns && otherAns.lastCorrect === true && String(otherAns.lastAnsweredAt || "") > chosenTs) return;
    wrongMap[qId] = Object.assign({}, chosen, { updatedAt: chosen.updatedAt || chosen.addedAt || null });
  });

  const coachProgress = Object.assign({}, s.coachProgress || {});
  const pCoach = p.coachProgress || {};
  Object.keys(pCoach).forEach(function (chId) {
    const cur = pCoach[chId] || {}, prev = coachProgress[chId];
    if (!prev) { coachProgress[chId] = cur; return; }
    const seen = {}, mergedCards = [];
    (prev.cardsRead || []).concat(cur.cardsRead || []).forEach(function (n) {
      if (!seen[n]) { seen[n] = true; mergedCards.push(n); }
    });
    mergedCards.sort(function (x, y) { return x - y; });
    coachProgress[chId] = {
      views: Math.max(prev.views || 0, cur.views || 0), cardsRead: mergedCards,
      bestScore: Math.max(prev.bestScore || 0, cur.bestScore || 0),
      bestTotal: Math.max(prev.bestTotal || 5, cur.bestTotal || 5),
      stars: Math.max(prev.stars || 0, cur.stars || 0),
      lastReadAt: String(cur.lastReadAt || "") >= String(prev.lastReadAt || "") ? cur.lastReadAt : prev.lastReadAt
    };
  });

  const essayDrafts = Object.assign({}, s.essayDrafts || {});
  const pEssays = p.essayDrafts || {};
  Object.keys(pEssays).forEach(function (id) {
    const ed = pEssays[id], prev = essayDrafts[id];
    if (!prev || String(ed.updatedAt || "") >= String(prev.updatedAt || "")) {
      essayDrafts[id] = Object.assign({}, ed, { bestScore: Math.max((prev && prev.bestScore) || 0, (ed && ed.bestScore) || 0) });
    }
  });

  function dedupBy(a1, a2, key) {
    const seen = {}, out = [];
    (a1 || []).concat(a2 || []).forEach(function (it) {
      if (it && it[key] && !seen[it[key]]) { seen[it[key]] = true; out.push(it); }
    });
    return out;
  }

  const paperCounts = Object.assign({}, p.paperCounts || {});
  Object.keys(Object.assign({}, existing.paperCounts || {}, incoming.paperCounts || {})).forEach(function (k) {
    paperCounts[k] = Math.max(Number((existing.paperCounts && existing.paperCounts[k]) || 0), Number((incoming.paperCounts && incoming.paperCounts[k]) || 0));
  });

  const studyLogs = Object.assign({}, s.studyLogs || {});
  const pLogs = p.studyLogs || {};
  Object.keys(pLogs).forEach(function (day) {
    const log = pLogs[day] || {}, prev = studyLogs[day] || { answers: 0, cardsRead: 0, essays: 0 };
    studyLogs[day] = {
      answers: Math.max(prev.answers || 0, log.answers || 0),
      cardsRead: Math.max(prev.cardsRead || 0, log.cardsRead || 0),
      essays: Math.max(prev.essays || 0, log.essays || 0)
    };
  });

  return Object.assign({}, p, {
    schemaVersion: 4,
    updatedAt: incNewer ? (incoming.updatedAt || new Date().toISOString()) : new Date().toISOString(),
    revision: Math.max(existing.revision || 0, incoming.revision || 0) + (incNewer ? 0 : 1),
    xp: Math.max(existing.xp || 0, incoming.xp || 0),
    streakDays: Math.max(existing.streakDays || 1, incoming.streakDays || 1),
    answeredMap: answeredMap, wrongMap: wrongMap, clearedWrongMap: clearedWrongMap,
    coachProgress: coachProgress, essayDrafts: essayDrafts,
    pocketCards: dedupBy(p.pocketCards, s.pocketCards, "id"),
    customQuestions: dedupBy(p.customQuestions, s.customQuestions, "q_id"),
    customChapters: dedupBy(p.customChapters, s.customChapters, "id"),
    blueprintDone: Object.assign({}, s.blueprintDone || {}, p.blueprintDone || {}),
    pastExamDone: Object.assign({}, s.pastExamDone || {}, p.pastExamDone || {}),
    paperCounts: paperCounts, studyLogs: studyLogs,
    geminiApiKey: "", syncConfig: { mode: "local", endpoint: "", syncKey: "", autoCloud: true }
  });
}

function doGet(e) {
  try {
    const token = (e && e.parameter && e.parameter.token) || "";
    if (SYNC_TOKEN && token !== SYNC_TOKEN) return jsonOut_({ ok: false, error: "同步密鑰不正確" });
    const file = getOrCreateSaveFile_();
    const parsed = JSON.parse(file.getBlob().getDataAsString("UTF-8") || "{}");
    return jsonOut_({ ok: true, updatedAt: file.getLastUpdated().toISOString(), data: parsed });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (SYNC_TOKEN && body.token !== SYNC_TOKEN) return jsonOut_({ ok: false, error: "同步密鑰不正確" });
    const data = body.data;
    if (!data || typeof data !== "object") return jsonOut_({ ok: false, error: "缺少存檔資料" });
    const file = getOrCreateSaveFile_();
    let finalData = data;
    if (body.forceOverwrite !== true) {
      let existingParsed = {};
      try { existingParsed = JSON.parse(file.getBlob().getDataAsString("UTF-8") || "{}"); } catch (_) {}
      finalData = mergeSaveData_(existingParsed, data);
    }
    file.setContent(JSON.stringify(finalData, null, 2));
    return jsonOut_({ ok: true, revision: finalData.revision || 0, savedAt: new Date().toISOString(), data: finalData });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}`;

export function closeModal() {
  const root = document.getElementById("modal-root");
  if (root) root.innerHTML = "";
}

export async function renderSyncModal(subTab, ctx, opts = {}) {
  const { state, autoSave, authUser = null, authPopupFallback = null } = ctx;
  const root = document.getElementById("modal-root");
  if (!root) return;

  const savedCfg = state.syncConfig || { mode: "local", endpoint: "", syncKey: "", autoCloud: true };
  const activeMode = opts.draftMode || savedCfg.mode || "local";
  const activeEndpoint = opts.draftEndpoint !== undefined ? opts.draftEndpoint : (savedCfg.endpoint || "");
  const activeSyncKey = opts.draftSyncKey !== undefined ? opts.draftSyncKey : (savedCfg.syncKey || "");
  const hasManualCloud = !authUser && autoSave.hasCloudConfigured(state);
  const onGhPages = isGitHubPagesHost();
  const snapList = subTab === "snapshots" ? await listSnapshots() : [];
  const status = autoSave.getStatusSnapshot();
  const answeredCount = Object.keys(state.answeredMap || {}).length;
  const pairInfo = hasManualCloud ? encodeSyncPairingPayload(savedCfg) : null;
  const showAdvancedOpen = Boolean(opts.draftMode || hasManualCloud);

  const endpointLabel =
    activeMode === "gas"
      ? "Google Apps Script 網頁應用程式網址（結尾 /exec，或貼上配對連結／FE116-配對碼）"
      : activeMode === "gist"
        ? "Gist ID（首次可留空，按下儲存後自動建立私密同步檔；或貼上配對連結）"
        : activeMode === "cloudflare"
          ? "同步 API 網址（GitHub Pages 請填完整 https://.../api/sync 網址）"
          : "若收到另一台裝置的「配對連結」或「FE116-配對碼」，直接貼在此處亦可一鍵啟用";

  const endpointPlaceholder =
    activeMode === "gas"
      ? "https://script.google.com/macros/s/..../exec（或貼上 #sync=... / FE116-...）"
      : activeMode === "gist"
        ? "留空自動建立私密 Gist，或貼上既有 Gist ID / 配對連結"
        : activeMode === "cloudflare"
          ? "https://your-site.pages.dev/api/sync"
          : "可貼上 #sync=... 配對連結或 FE116-... 配對碼";

  const keyLabel =
    activeMode === "gist"
      ? "GitHub Personal Access Token（需勾選 gist 權限，僅存本機不外傳）"
      : "專屬同步密鑰（選填，須與後端 SYNC_TOKEN 一致）";

  const keyPlaceholder =
    activeMode === "gist"
      ? "ghp_... 或 github_pat_..."
      : "例：fire116-mykey（後端未設可留空）";

  root.innerHTML = `
    <div class="modal-backdrop" data-action="modal-backdrop">
      <div class="modal-panel" id="sync-modal-panel" data-subtab="${escapeHtml(subTab)}">
        <div class="modal-header">
          <div>
            <div style="font-size:14.5px;font-weight:900;" class="text-yellow">☁️ 即時自動儲存＆跨裝置同步中心</div>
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
            ${authUser ? `
              <div class="card card-green col-sm" style="padding:12px;font-size:11.5px;line-height:1.58;">
                <div style="font-weight:900;font-size:13px;" class="text-green">✅ Google 帳號 24 小時即時同步運作中</div>
                <div>
                  <b>已登入帳號</b>：${escapeHtml(authUser.displayName ? `${authUser.displayName}（${authUser.email}）` : authUser.email)}<br>
                  <b>目前進度</b>：${state.xp} XP・已答 ${answeredCount} 題・Rev.${state.revision || 0}<br>
                  只要在另一台手機、平板或電腦登入同一個 Google 帳號，答題、錯題、閱讀圖卡與申論草稿皆會<b>自動雙向即時同步</b>（離線先存本機，連網自動補傳，絕不互相覆蓋）。
                </div>
                <div class="grid-2" style="margin-top:6px;">
                  <button type="button" class="btn btn-xs btn-navy" data-action="cloud-push-now">🔄 立即雙向同步</button>
                  <button type="button" class="btn btn-xs btn-mist" data-action="firebase-sign-out">🚪 登出此帳號</button>
                </div>
              </div>
            ` : `
              <div class="card ${hasManualCloud ? "card-green" : "card-amber"} col-sm" style="padding:12px;font-size:11.5px;line-height:1.58;">
                ${hasManualCloud ? `
                  <div style="font-weight:900;font-size:12.5px;" class="text-green">✅ 跨裝置 24 小時雲端同步運作中</div>
                  <div>
                    電腦關機後，平板與手機仍會透過雲端<b>全自動雙向智慧合併</b>。<br>
                    <b>目前進度</b>：${state.xp} XP・已答 ${answeredCount} 題・Rev.${state.revision || 0}
                  </div>
                  <div style="margin-top:6px;padding-top:8px;border-top:1px dashed rgba(30,148,132,0.45);" class="col-sm">
                    <div style="font-weight:900;font-size:11.5px;color:#0F5132;">📱 平板／手機 3 秒一鍵配對（免重打長網址）</div>
                    <div class="grid-2">
                      <button type="button" class="btn btn-xs btn-green" data-action="copy-sync-pair-link">📋 複製配對連結</button>
                      <button type="button" class="btn btn-xs btn-navy" data-action="share-sync-pair-link">📲 AirDrop／LINE 傳送</button>
                    </div>
                    ${pairInfo ? `<div style="font-size:10px;color:#475569;">配對碼前綴：<b>${escapeHtml(pairInfo.code.slice(0, 18))}…</b>（在另一台開啟連結立即自動綁定並合併進度）</div>` : ""}
                  </div>
                ` : `
                  <div style="font-weight:900;font-size:13px;" class="text-orange">☁️ 登入 Google 帳號・跨裝置自動同步（0 元免費）</div>
                  <div>
                    <b>免貼網址、免設定程式碼！</b>只要在手機、平板與電腦登入同一個 Google 帳號，所有刷題、錯題、閱讀卡與申論草稿就會 <b>24 小時全自動雙向同步</b>（首次登入會完整保留並合併這台裝置的既有進度）。
                  </div>
                  <button type="button" class="btn btn-red btn-full" style="margin-top:4px;" data-action="firebase-sign-in">🔐 使用 Google 帳號登入並自動同步</button>
                  ${authPopupFallback ? `
                    <div style="margin-top:6px;padding:8px;border-radius:10px;background:#FFF7ED;border:1px solid rgba(234,88,12,0.35);font-size:11px;">
                      若是在 LINE / 內建瀏覽器無法彈出登入視窗，請點下方改用系統瀏覽器開啟：
                      <a class="btn btn-navy btn-sm btn-full" style="margin-top:6px;display:block;text-align:center;text-decoration:none;" href="${escapeHtml(authPopupFallback)}" target="_blank" rel="noopener noreferrer">🌐 在外部瀏覽器開啟以登入 Google</a>
                    </div>
                  ` : ""}
                `}
              </div>
            `}

            <button type="button" class="btn btn-mist btn-sm btn-full" data-action="force-pwa-refresh">
              🔄 強制檢查並更新至最新版 App（目前 v5.1・保留所有存檔）
            </button>

            <details class="law-details" ${showAdvancedOpen ? "open" : ""}>
              <summary>⚙️ 進階手動同步（Google Drive Apps Script / GitHub Gist / 配對碼）</summary>
              <div class="col-sm" style="margin-top:10px;">
                <div class="col-sm">
                  <label style="font-size:11.5px;font-weight:900;">進階雲端同步模式</label>
                  <select id="sync-mode-select" class="select" data-action="sync-mode-change">
                    <option value="gas" ${activeMode === "gas" ? "selected" : ""}>Google Drive 即時同步（Apps Script・存於個人雲端硬碟）</option>
                    <option value="gist" ${activeMode === "gist" ? "selected" : ""}>GitHub Gist 私密雲端同步（免部署腳本・自動建檔）</option>
                    <option value="cloudflare" ${activeMode === "cloudflare" ? "selected" : ""}>Cloudflare KV / 自訂同步 API 網址</option>
                    <option value="local" ${activeMode === "local" ? "selected" : ""}>停用進階手動模式（僅用 Google 帳號或本機）</option>
                  </select>
                </div>

                ${onGhPages && activeMode === "cloudflare" ? `
                  <div class="card" style="padding:9px 11px;background:#FFF5F5;border-color:rgba(200,16,46,0.35);font-size:11px;line-height:1.5;color:#9E0B22;font-weight:700;">
                    ⚠️ 提醒：靜態網頁不支援相對路徑 <code>/api/sync</code>（會回傳 404）。建議直接使用上方「Google 帳號登入」自動同步。
                  </div>
                ` : ""}

                <div class="col-sm">
                  <label style="font-size:11.5px;font-weight:900;">${endpointLabel}</label>
                  <input id="sync-endpoint-input" class="input" type="text" placeholder="${escapeHtml(endpointPlaceholder)}" value="${escapeHtml(activeEndpoint)}">
                </div>

                ${activeMode !== "local" ? `
                  <div class="col-sm">
                    <label style="font-size:11.5px;font-weight:900;">${keyLabel}</label>
                    <input id="sync-key-input" class="input" type="${activeMode === "gist" ? "password" : "text"}" placeholder="${escapeHtml(keyPlaceholder)}" value="${escapeHtml(activeSyncKey)}">
                  </div>
                ` : `<input id="sync-key-input" type="hidden" value="${escapeHtml(activeSyncKey)}">`}

                <button type="button" class="btn btn-red btn-full" data-action="save-sync-config">💾 儲存進階設定並雙向智慧合併</button>

                <div class="grid-2">
                  <button type="button" class="btn btn-navy" data-action="cloud-push-now">🔄 立即雙向同步</button>
                  <button type="button" class="btn btn-green" data-action="cloud-pull-merge">⬇️ 僅拉取合併</button>
                </div>

                <details class="law-details">
                  <summary>📋 展開最新 Google Drive 後端程式碼 (Code.gs v4.3)</summary>
                  <div class="col-sm" style="margin-top:8px;">
                    <div style="font-size:11px;line-height:1.55;">
                      貼進你的 Google Apps Script「消防特考APP」→「程式碼.gs」並更新部署為網頁應用程式（結尾為 <b>/exec</b>），貼回上方即可同步至 <b>FireExam116_進度存檔.json</b>！
                    </div>
                    <textarea readonly rows="8" class="textarea textarea-dark">${escapeHtml(GAS_QUICK_GUIDE)}</textarea>
                    <button type="button" class="btn btn-sm btn-green" data-action="copy-gas-code">📋 一鍵複製 Code.gs v4.3</button>
                  </div>
                </details>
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

            ${outScopeQs.length === 0 ? `
              <div class="card card-green col-sm" style="padding:11px;">
                <div style="font-size:11.5px;font-weight:900;" class="text-green">✅ 100% 純 116 四等外軌題庫（已完全剔除 7 題舊制爆竹煙火非考題）</div>
                <div style="font-size:10.5px;line-height:1.55;color:#0F5132;">
                  本系統已於 v5.1 將歷屆舊制 7 題爆竹煙火非考題（111–112 年舊題）完全移出題庫，目前 <b>0 題非 116 範圍殘留</b>，全站共 <b>${allQuestions.length} 題</b>均 100% 符合 116 年四等外軌消防特考命題大綱！
                </div>
              </div>
            ` : `
              <div class="card col-sm" style="padding:11px;background:var(--fire-mist);">
                <div style="font-size:11.5px;font-weight:900;">🗑️ 題庫已自動隱藏之非 116 舊題清單（共 ${outScopeQs.length} 題）</div>
                <div style="font-size:10.5px;line-height:1.55;" class="text-muted">
                  ${outScopeQs.map((q) => `• <b>${escapeHtml(q.q_id)}</b>（${q.exam_year}年）：${escapeHtml(formatLawReadable(q.stem.slice(0, 34)))}…`).join("<br>")}
                </div>
              </div>
            `}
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
