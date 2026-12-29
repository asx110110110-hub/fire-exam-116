/**
 * FireExam 116｜Google Drive 即時雲端同步後端 (Google Apps Script)
 * -------------------------------------------------------------------
 * 功能：讓你的獨立 Web App（Cloudflare Pages / GitHub Pages / 手機 PWA）
 * 每次閱讀、翻卡、作答、寫申論時，都能自動即時寫入你 Google 雲端硬碟的
 * 「FireExam_116_消防特考 / FireExam116_進度存檔.json」！
 *
 * 部署步驟（一次設定永久免費）：
 * 1. 打開你的 Google Apps Script「消防特考APP」，將以下程式碼貼進「程式碼.gs」。
 * 2. 建議把 SYNC_TOKEN 改成你自己的專屬密鑰（例如 "fire116-yourpin"）。
 * 3. 點右上角「部署 → 新增部署作業 → 網頁應用程式」：
 *    - 執行身分：我
 *    - 誰可以存取：所有人（由 SYNC_TOKEN 保護）
 * 4. 複製部署後的「網頁應用程式網址」，貼到 FireExam 116 上方「☁️ 存檔 → 雲端自動同步」即可！
 */

const FOLDER_NAME = "FireExam_116_消防特考";
const SAVE_FILE_NAME = "FireExam116_進度存檔.json";
const SYNC_TOKEN = ""; // 選填：設定一組密鑰，並在網頁版填入相同密鑰

function getOrCreateSaveFile_() {
  const folders = DriveApp.getFoldersByName(FOLDER_NAME);
  const folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(FOLDER_NAME);
  const files = folder.getFilesByName(SAVE_FILE_NAME);
  while (files.hasNext()) {
    const f = files.next();
    // 避開誤轉成的 Google Doc，只讀寫純文字/JSON檔
    if (f.getMimeType() !== MimeType.GOOGLE_DOCS) {
      return f;
    }
  }
  return folder.createFile(SAVE_FILE_NAME, "{}", MimeType.PLAIN_TEXT);
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    const token = (e && e.parameter && e.parameter.token) || "";
    if (SYNC_TOKEN && token !== SYNC_TOKEN) {
      return jsonOut_({ ok: false, error: "同步密鑰不正確" });
    }
    const file = getOrCreateSaveFile_();
    const raw = file.getBlob().getDataAsString("UTF-8") || "{}";
    const parsed = JSON.parse(raw);
    return jsonOut_({
      ok: true,
      updatedAt: file.getLastUpdated().toISOString(),
      data: parsed
    });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  try {
    const rawBody = (e && e.postData && e.postData.contents) || "{}";
    const body = JSON.parse(rawBody);
    if (SYNC_TOKEN && body.token !== SYNC_TOKEN) {
      return jsonOut_({ ok: false, error: "同步密鑰不正確" });
    }
    const data = body.data;
    if (!data || typeof data !== "object") {
      return jsonOut_({ ok: false, error: "缺少存檔資料" });
    }
    const file = getOrCreateSaveFile_();
    file.setContent(JSON.stringify(data, null, 2));
    return jsonOut_({
      ok: true,
      revision: data.revision || 0,
      savedAt: new Date().toISOString()
    });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  }
}
