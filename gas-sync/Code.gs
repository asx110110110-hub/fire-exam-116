/**
 * FireExam 116｜Google Drive 即時雲端同步後端 (Google Apps Script v4.3)
 * -------------------------------------------------------------------
 * 功能：讓你的獨立 Web App（GitHub Pages / Cloudflare Pages / 手機平板 PWA）
 * 在電腦關機後仍可 24 小時全自動跨裝置雙向同步至 Google 雲端硬碟的
 * 「FireExam_116_消防特考 / FireExam116_進度存檔.json」！
 *
 * v4.3 重大升級：
 * - 內建 LockService 併發寫入鎖，多台裝置同時送出也不會互相覆蓋
 * - 內建伺服器端智慧合併 (mergeSaveData_)：舊進度或離線補傳只會聯集保留，絕不蓋掉另一台的新進度
 * - 自動回傳合併後最新存檔供前端同步刷新
 *
 * 部署步驟（一次設定永久免費）：
 * 1. 打開你的 Google Apps Script「消防特考APP」，將以下程式碼貼進「程式碼.gs」並儲存。
 * 2. 建議把 SYNC_TOKEN 改成你自己的專屬密鑰（例如 "fire116-yourpin"），也可留空。
 * 3. 點右上角「部署 → 新增部署作業 → 網頁應用程式」：
 *    （若之前已部署過，改選「管理部署作業 → 編輯 → 版本選『新版本』→ 部署」可維持原網址！）
 *    - 執行身分：我
 *    - 誰可以存取：所有人（可由 SYNC_TOKEN 保護）
 * 4. 複製部署後的「網頁應用程式網址」（結尾為 /exec），貼到 FireExam 116 上方「☁️ 存檔」即可！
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

function mergeSaveData_(existing, incoming) {
  if (!existing || typeof existing !== "object" || Object.keys(existing).length === 0) {
    return incoming;
  }
  if (!incoming || typeof incoming !== "object") {
    return existing;
  }
  const incNewer = String(incoming.updatedAt || "") >= String(existing.updatedAt || "");
  const p = incNewer ? incoming : existing;
  const s = incNewer ? existing : incoming;

  // answeredMap: max counts + preserve boolean firstCorrect + latest timestamp
  const answeredMap = Object.assign({}, s.answeredMap || {});
  const pAns = p.answeredMap || {};
  Object.keys(pAns).forEach(function (qId) {
    const rec = pAns[qId];
    const prev = answeredMap[qId];
    if (!prev) {
      answeredMap[qId] = rec;
    } else {
      const recLatest = String(rec.lastAnsweredAt || "") >= String(prev.lastAnsweredAt || "");
      const maxWrong = Math.max(prev.wrongCount || 0, rec.wrongCount || 0);
      const maxCorrect = Math.max(prev.correctCount || 0, rec.correctCount || 0);
      const firstCorrect =
        typeof prev.firstCorrect === "boolean"
          ? prev.firstCorrect
          : typeof rec.firstCorrect === "boolean"
            ? rec.firstCorrect
            : maxWrong === 0 && maxCorrect > 0;
      answeredMap[qId] = {
        correctCount: maxCorrect,
        wrongCount: maxWrong,
        firstCorrect: firstCorrect,
        lastCorrect: recLatest ? rec.lastCorrect : prev.lastCorrect,
        lastAnsweredAt: recLatest ? rec.lastAnsweredAt : prev.lastAnsweredAt
      };
    }
  });

  // clearedWrongMap: newer ISO timestamp wins
  const clearedWrongMap = {};
  const eCleared = existing.clearedWrongMap || {};
  const iCleared = incoming.clearedWrongMap || {};
  Object.keys(Object.assign({}, eCleared, iCleared)).forEach(function (qId) {
    const ta = String(eCleared[qId] || "");
    const tb = String(iCleared[qId] || "");
    const mx = ta >= tb ? ta : tb;
    if (mx) clearedWrongMap[qId] = mx;
  });

  // wrongMap: newer updatedAt/addedAt wins, honoring clearedWrongMap & cleared answers
  const wrongMap = {};
  const eWrong = existing.wrongMap || {};
  const iWrong = incoming.wrongMap || {};
  const eAns = existing.answeredMap || {};
  const iAns = incoming.answeredMap || {};
  Object.keys(Object.assign({}, eWrong, iWrong)).forEach(function (qId) {
    const wa = eWrong[qId];
    const wb = iWrong[qId];
    const tsa = wa ? String(wa.updatedAt || wa.addedAt || "") : "";
    const tsb = wb ? String(wb.updatedAt || wb.addedAt || "") : "";
    let chosen = null;
    let chosenTs = "";
    let otherWrong = null;
    let otherAns = null;
    if (wa && wb) {
      if (tsb >= tsa) {
        chosen = wb; chosenTs = tsb; otherWrong = wa; otherAns = eAns[qId];
      } else {
        chosen = wa; chosenTs = tsa; otherWrong = wb; otherAns = iAns[qId];
      }
    } else if (wa) {
      chosen = wa; chosenTs = tsa; otherWrong = wb; otherAns = iAns[qId];
    } else if (wb) {
      chosen = wb; chosenTs = tsb; otherWrong = wa; otherAns = eAns[qId];
    }
    if (!chosen) return;
    const clearedTs = clearedWrongMap[qId] || "";
    if (clearedTs && clearedTs > chosenTs) return;
    if (!otherWrong && otherAns && otherAns.lastCorrect === true && String(otherAns.lastAnsweredAt || "") > chosenTs) {
      return;
    }
    wrongMap[qId] = Object.assign({}, chosen, { updatedAt: chosen.updatedAt || chosen.addedAt || null });
  });

  // coachProgress: union cardsRead + max views/bestScore/stars
  const coachProgress = Object.assign({}, s.coachProgress || {});
  const pCoach = p.coachProgress || {};
  Object.keys(pCoach).forEach(function (chId) {
    const cur = pCoach[chId] || {};
    const prev = coachProgress[chId];
    if (!prev) {
      coachProgress[chId] = cur;
    } else {
      const seen = {};
      const mergedCards = [];
      (prev.cardsRead || []).concat(cur.cardsRead || []).forEach(function (n) {
        if (!seen[n]) { seen[n] = true; mergedCards.push(n); }
      });
      mergedCards.sort(function (x, y) { return x - y; });
      coachProgress[chId] = {
        views: Math.max(prev.views || 0, cur.views || 0),
        cardsRead: mergedCards,
        bestScore: Math.max(prev.bestScore || 0, cur.bestScore || 0),
        bestTotal: Math.max(prev.bestTotal || 5, cur.bestTotal || 5),
        stars: Math.max(prev.stars || 0, cur.stars || 0),
        lastReadAt: String(cur.lastReadAt || "") >= String(prev.lastReadAt || "") ? cur.lastReadAt : prev.lastReadAt
      };
    }
  });

  // essayDrafts: newer updatedAt per essayId + max bestScore
  const essayDrafts = Object.assign({}, s.essayDrafts || {});
  const pEssays = p.essayDrafts || {};
  Object.keys(pEssays).forEach(function (id) {
    const ed = pEssays[id];
    const prev = essayDrafts[id];
    if (!prev || String(ed.updatedAt || "") >= String(prev.updatedAt || "")) {
      essayDrafts[id] = Object.assign({}, ed, {
        bestScore: Math.max((prev && prev.bestScore) || 0, (ed && ed.bestScore) || 0)
      });
    }
  });

  // Dedup arrays
  function dedupBy(arr1, arr2, key) {
    const seen = {};
    const out = [];
    (arr1 || []).concat(arr2 || []).forEach(function (item) {
      if (item && item[key] && !seen[item[key]]) {
        seen[item[key]] = true;
        out.push(item);
      }
    });
    return out;
  }

  const pocketCards = dedupBy(p.pocketCards, s.pocketCards, "id");
  const customQuestions = dedupBy(p.customQuestions, s.customQuestions, "q_id");
  const customChapters = dedupBy(p.customChapters, s.customChapters, "id");

  const blueprintDone = Object.assign({}, s.blueprintDone || {}, p.blueprintDone || {});
  const pastExamDone = Object.assign({}, s.pastExamDone || {}, p.pastExamDone || {});

  const paperCounts = Object.assign({}, p.paperCounts || {});
  Object.keys(Object.assign({}, existing.paperCounts || {}, incoming.paperCounts || {})).forEach(function (k) {
    paperCounts[k] = Math.max(
      Number((existing.paperCounts && existing.paperCounts[k]) || 0),
      Number((incoming.paperCounts && incoming.paperCounts[k]) || 0)
    );
  });

  const studyLogs = Object.assign({}, s.studyLogs || {});
  const pLogs = p.studyLogs || {};
  Object.keys(pLogs).forEach(function (day) {
    const log = pLogs[day] || {};
    const prev = studyLogs[day] || { answers: 0, cardsRead: 0, essays: 0 };
    studyLogs[day] = {
      answers: Math.max(prev.answers || 0, log.answers || 0),
      cardsRead: Math.max(prev.cardsRead || 0, log.cardsRead || 0),
      essays: Math.max(prev.essays || 0, log.essays || 0)
    };
  });

  const merged = Object.assign({}, p, {
    schemaVersion: 4,
    updatedAt: incNewer ? (incoming.updatedAt || new Date().toISOString()) : new Date().toISOString(),
    revision: Math.max(existing.revision || 0, incoming.revision || 0) + (incNewer ? 0 : 1),
    xp: Math.max(existing.xp || 0, incoming.xp || 0),
    streakDays: Math.max(existing.streakDays || 1, incoming.streakDays || 1),
    answeredMap: answeredMap,
    wrongMap: wrongMap,
    clearedWrongMap: clearedWrongMap,
    coachProgress: coachProgress,
    essayDrafts: essayDrafts,
    pocketCards: pocketCards,
    customQuestions: customQuestions,
    customChapters: customChapters,
    blueprintDone: blueprintDone,
    pastExamDone: pastExamDone,
    paperCounts: paperCounts,
    studyLogs: studyLogs,
    geminiApiKey: "",
    syncConfig: { mode: "local", endpoint: "", syncKey: "", autoCloud: true }
  });
  return merged;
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
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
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
    let finalData = data;
    if (body.forceOverwrite !== true) {
      let existingParsed = {};
      try {
        existingParsed = JSON.parse(file.getBlob().getDataAsString("UTF-8") || "{}");
      } catch (_) {
        existingParsed = {};
      }
      finalData = mergeSaveData_(existingParsed, data);
    }
    file.setContent(JSON.stringify(finalData, null, 2));
    return jsonOut_({
      ok: true,
      revision: finalData.revision || 0,
      savedAt: new Date().toISOString(),
      data: finalData
    });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}
