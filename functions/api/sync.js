/**
 * Cloudflare Pages Function: /api/sync
 * -------------------------------------------------------------------
 * 若將 FireExam 116 部署在 Cloudflare Pages，只需在 Pages 設定中綁定一個
 * KV Namespace 命名為 `FIRE_EXAM_KV`（並選擇性設定環境變數 `SYNC_KEY`），
 * 即可享有全球邊緣節點毫秒級免費即時雲端存檔！
 */

function corsHeaders() {
  return {
    "Content-Type": "application/json; charset=utf-8",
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
    await env.FIRE_EXAM_KV.put(getStorageKey(request), JSON.stringify(data));
    return new Response(
      JSON.stringify({ ok: true, revision: data.revision || 0, savedAt: new Date().toISOString() }),
      { status: 200, headers: corsHeaders() }
    );
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: String(err) }), {
      status: 500,
      headers: corsHeaders()
    });
  }
}
