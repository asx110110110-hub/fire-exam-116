/**
 * Cloudflare Pages Function: /api/sync (v4.3)
 * -------------------------------------------------------------------
 * 若將 FireExam 116 部署在 Cloudflare Pages，只需在 Pages 設定中綁定一個
 * KV Namespace 命名為 `FIRE_EXAM_KV`（並選擇性設定環境變數 `SYNC_KEY`），
 * 即可享有全球邊緣節點毫秒級免費即時雲端存檔＋伺服器端智慧合併！
 */

function corsHeaders() {
  return {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Sync-Key"
  };
}

function getStorageKey(request) {
  const syncKey = (request.headers.get("X-Sync-Key") || "default").trim();
  const safe = syncKey.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48) || "default";
  return `fire_exam_116:${safe}`;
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

  const answeredMap = { ...(s.answeredMap || {}) };
  for (const [qId, rec] of Object.entries(p.answeredMap || {})) {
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
        firstCorrect,
        lastCorrect: recLatest ? rec.lastCorrect : prev.lastCorrect,
        lastAnsweredAt: recLatest ? rec.lastAnsweredAt : prev.lastAnsweredAt
      };
    }
  }

  const clearedWrongMap = {};
  const eCleared = existing.clearedWrongMap || {};
  const iCleared = incoming.clearedWrongMap || {};
  for (const qId of new Set([...Object.keys(eCleared), ...Object.keys(iCleared)])) {
    const ta = String(eCleared[qId] || "");
    const tb = String(iCleared[qId] || "");
    const mx = ta >= tb ? ta : tb;
    if (mx) clearedWrongMap[qId] = mx;
  }

  const wrongMap = {};
  const eWrong = existing.wrongMap || {};
  const iWrong = incoming.wrongMap || {};
  const eAns = existing.answeredMap || {};
  const iAns = incoming.answeredMap || {};
  for (const qId of new Set([...Object.keys(eWrong), ...Object.keys(iWrong)])) {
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
    if (!chosen) continue;
    const clearedTs = clearedWrongMap[qId] || "";
    if (clearedTs && clearedTs > chosenTs) continue;
    if (!otherWrong && otherAns && otherAns.lastCorrect === true && String(otherAns.lastAnsweredAt || "") > chosenTs) {
      continue;
    }
    wrongMap[qId] = { ...chosen, updatedAt: chosen.updatedAt || chosen.addedAt || null };
  }

  const coachProgress = { ...(s.coachProgress || {}) };
  for (const [chId, cur] of Object.entries(p.coachProgress || {})) {
    const prev = coachProgress[chId];
    if (!prev) {
      coachProgress[chId] = cur;
    } else {
      const mergedCards = [...new Set([...(prev.cardsRead || []), ...(cur.cardsRead || [])])].sort((x, y) => x - y);
      coachProgress[chId] = {
        views: Math.max(prev.views || 0, cur.views || 0),
        cardsRead: mergedCards,
        bestScore: Math.max(prev.bestScore || 0, cur.bestScore || 0),
        bestTotal: Math.max(prev.bestTotal || 5, cur.bestTotal || 5),
        stars: Math.max(prev.stars || 0, cur.stars || 0),
        lastReadAt: String(cur.lastReadAt || "") >= String(prev.lastReadAt || "") ? cur.lastReadAt : prev.lastReadAt
      };
    }
  }

  const essayDrafts = { ...(s.essayDrafts || {}) };
  for (const [id, ed] of Object.entries(p.essayDrafts || {})) {
    const prev = essayDrafts[id];
    if (!prev || String(ed.updatedAt || "") >= String(prev.updatedAt || "")) {
      essayDrafts[id] = {
        ...ed,
        bestScore: Math.max(prev?.bestScore || 0, ed?.bestScore || 0)
      };
    }
  }

  const dedupBy = (a1, a2, key) => {
    const m = new Map();
    for (const item of [...(a1 || []), ...(a2 || [])]) {
      if (item && item[key] && !m.has(item[key])) m.set(item[key], item);
    }
    return [...m.values()];
  };

  const paperCounts = { ...(p.paperCounts || {}) };
  for (const k of new Set([...Object.keys(existing.paperCounts || {}), ...Object.keys(incoming.paperCounts || {})])) {
    paperCounts[k] = Math.max(Number(existing.paperCounts?.[k] || 0), Number(incoming.paperCounts?.[k] || 0));
  }

  const studyLogs = { ...(s.studyLogs || {}) };
  for (const [day, log] of Object.entries(p.studyLogs || {})) {
    const prev = studyLogs[day] || { answers: 0, cardsRead: 0, essays: 0 };
    studyLogs[day] = {
      answers: Math.max(prev.answers || 0, log.answers || 0),
      cardsRead: Math.max(prev.cardsRead || 0, log.cardsRead || 0),
      essays: Math.max(prev.essays || 0, log.essays || 0)
    };
  }

  return {
    ...p,
    schemaVersion: 4,
    updatedAt: incNewer ? (incoming.updatedAt || new Date().toISOString()) : new Date().toISOString(),
    revision: Math.max(existing.revision || 0, incoming.revision || 0) + (incNewer ? 0 : 1),
    xp: Math.max(existing.xp || 0, incoming.xp || 0),
    streakDays: Math.max(existing.streakDays || 1, incoming.streakDays || 1),
    answeredMap,
    wrongMap,
    clearedWrongMap,
    coachProgress,
    essayDrafts,
    pocketCards: dedupBy(p.pocketCards, s.pocketCards, "id"),
    customQuestions: dedupBy(p.customQuestions, s.customQuestions, "q_id"),
    customChapters: dedupBy(p.customChapters, s.customChapters, "id"),
    blueprintDone: { ...(s.blueprintDone || {}), ...(p.blueprintDone || {}) },
    pastExamDone: { ...(s.pastExamDone || {}), ...(p.pastExamDone || {}) },
    paperCounts,
    studyLogs,
    geminiApiKey: "",
    syncConfig: { mode: "local", endpoint: "", syncKey: "", autoCloud: true }
  };
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: corsHeaders() });
}

export async function onRequestGet({ request, env }) {
  if (!env.FIRE_EXAM_KV) {
    return new Response(
      JSON.stringify({ ok: false, error: "尚未在 Cloudflare Pages 綁定 FIRE_EXAM_KV" }),
      { status: 503, headers: corsHeaders() }
    );
  }
  if (env.SYNC_KEY && request.headers.get("X-Sync-Key") !== env.SYNC_KEY) {
    return new Response(
      JSON.stringify({ ok: false, error: "同步密鑰不正確" }),
      { status: 401, headers: corsHeaders() }
    );
  }

  const raw = await env.FIRE_EXAM_KV.get(getStorageKey(request));
  const data = raw ? JSON.parse(raw) : null;
  return new Response(JSON.stringify({ ok: true, data }), {
    status: 200,
    headers: corsHeaders()
  });
}

export async function onRequestPost({ request, env }) {
  if (!env.FIRE_EXAM_KV) {
    return new Response(
      JSON.stringify({ ok: false, error: "尚未在 Cloudflare Pages 綁定 FIRE_EXAM_KV" }),
      { status: 503, headers: corsHeaders() }
    );
  }
  if (env.SYNC_KEY && request.headers.get("X-Sync-Key") !== env.SYNC_KEY) {
    return new Response(
      JSON.stringify({ ok: false, error: "同步密鑰不正確" }),
      { status: 401, headers: corsHeaders() }
    );
  }

  try {
    const body = await request.json();
    const data = body?.data || body;
    if (!data || typeof data !== "object") {
      return new Response(JSON.stringify({ ok: false, error: "無效的存檔格式" }), {
        status: 400,
        headers: corsHeaders()
      });
    }
    const key = getStorageKey(request);
    let finalData = data;
    if (body?.forceOverwrite !== true) {
      const existingRaw = await env.FIRE_EXAM_KV.get(key);
      const existing = existingRaw ? JSON.parse(existingRaw) : null;
      finalData = mergeSaveData_(existing, data);
    }
    await env.FIRE_EXAM_KV.put(key, JSON.stringify(finalData));
    return new Response(
      JSON.stringify({
        ok: true,
        revision: finalData.revision || 0,
        savedAt: new Date().toISOString(),
        data: finalData
      }),
      { status: 200, headers: corsHeaders() }
    );
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: String(err) }), {
      status: 500,
      headers: corsHeaders()
    });
  }
}
