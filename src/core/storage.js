import { formatTimeHMS, getTodayKey } from "./utils.js";

export const STORAGE_KEY = "fire_exam_116_state_v4";
export const LEGACY_STORAGE_KEY = "fire_exam_116_state_v3";
const IDB_NAME = "fire_exam_116_db";
const IDB_VERSION = 1;
const MAX_SNAPSHOTS = 15;
const SNAPSHOT_MIN_INTERVAL_MS = 180_000; // 3 minutes

export function createDefaultPersistedState() {
  return {
    schemaVersion: 4,
    updatedAt: null,
    revision: 0,
    xp: 0,
    streakDays: 1,
    lastStudyDate: getTodayKey(),
    answeredMap: {},      // q_id -> { correctCount, wrongCount, firstCorrect, lastCorrect, lastAnsweredAt }
    wrongMap: {},         // q_id -> { tag, streakToClear, addedAt }
    pocketCards: [],      // [{ id, title, rhyme, triggers }]
    customQuestions: [],
    customChapters: [],
    coachProgress: {},    // chId -> { views, cardsRead: number[], bestScore, bestTotal, stars, lastReadAt }
    blueprintDone: {},    // bpId -> true
    pastExamDone: {},     // "111-fire_law" -> true
    paperCounts: { fire_law: 0, fire_sci: 0, phys_chem: 0, law_eng: 0, chinese: 0 },
    targetScores: { fire_law: 76, fire_sci: 72, phys_chem: 46, law_eng: 54, chinese: 56 },
    dailyMinutes: 45,
    progressGaugeMode: "actual",
    essayDrafts: {},      // essayId -> { draft, checkedBlocks, timerSec, aiResult, bestScore, updatedAt }
    mockSession: null,    // { active, qIds, idx, answers, flagged, secondsLeft, totalSec, startedAt }
    readingSession: {
      lastTab: "home",
      lastActivityLabel: "",
      lastActivityAt: null,
      coach: { mode: "list", chId: null, cardIdx: 0, cloakOn: false, revealed: {} },
      practice: { mode: "card", filter: "ALL", subject: "ALL", year: "ALL", tag: "ALL", unansweredOnly: false, hideOutScope: true, currentQId: null, searchQuery: "" },
      essaySelectedId: "ES-116-01"
    },
    studyLogs: {},        // "YYYY-MM-DD" -> { answers, cardsRead, essays }
    geminiApiKey: "",
    syncConfig: {
      mode: "local",      // "local" | "gas" | "cloudflare"
      endpoint: "",
      syncKey: "",
      autoCloud: true
    }
  };
}

// =========================================================================
// IndexedDB Mirror & Rolling Snapshots
// =========================================================================
let dbPromise = null;
function openDB() {
  if (dbPromise) return dbPromise;
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  dbPromise = new Promise((resolve) => {
    let settled = false;
    const finish = (val) => {
      if (!settled) {
        settled = true;
        resolve(val);
      }
    };
    const timer = setTimeout(() => finish(null), 600);
    try {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("kv")) db.createObjectStore("kv");
        if (!db.objectStoreNames.contains("snapshots")) {
          db.createObjectStore("snapshots", { keyPath: "id", autoIncrement: true });
        }
      };
      req.onsuccess = () => { clearTimeout(timer); finish(req.result); };
      req.onerror = () => { clearTimeout(timer); finish(null); };
      req.onblocked = () => { clearTimeout(timer); finish(null); };
    } catch (_) {
      clearTimeout(timer);
      finish(null);
    }
  });
  return dbPromise;
}

async function idbWriteCurrent(payload) {
  const db = await openDB();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction("kv", "readwrite");
      tx.objectStore("kv").put(payload, "current");
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (_) {
      resolve(false);
    }
  });
}

async function idbReadCurrent() {
  const db = await openDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction("kv", "readonly");
      const req = tx.objectStore("kv").get("current");
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch (_) {
      resolve(null);
    }
  });
}

export async function saveAutoSnapshot(payload, reason = "自動快照") {
  const db = await openDB();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction("snapshots", "readwrite");
      const store = tx.objectStore("snapshots");
      store.add({
        createdAt: new Date().toISOString(),
        reason,
        revision: payload.revision || 0,
        xp: payload.xp || 0,
        answeredCount: Object.keys(payload.answeredMap || {}).length,
        data: payload
      });
      const getAllReq = store.getAllKeys();
      getAllReq.onsuccess = () => {
        const keys = getAllReq.result || [];
        if (keys.length > MAX_SNAPSHOTS) {
          const toDelete = keys.slice(0, keys.length - MAX_SNAPSHOTS);
          toDelete.forEach((k) => store.delete(k));
        }
      };
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (_) {
      resolve(false);
    }
  });
}

export async function listSnapshots() {
  const db = await openDB();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction("snapshots", "readonly");
      const req = tx.objectStore("snapshots").getAll();
      req.onsuccess = () => resolve((req.result || []).reverse());
      req.onerror = () => resolve([]);
    } catch (_) {
      resolve([]);
    }
  });
}

// =========================================================================
// Migration & Smart Merge (Compatible with v3 & v4 JSON files)
// =========================================================================
export function normalizePersistedData(raw) {
  const base = createDefaultPersistedState();
  if (!raw || typeof raw !== "object") return base;

  const merged = {
    ...base,
    ...raw,
    schemaVersion: 4,
    paperCounts: { ...base.paperCounts, ...(raw.paperCounts || {}) },
    targetScores: { ...base.targetScores, ...(raw.targetScores || {}) },
    readingSession: {
      ...base.readingSession,
      ...(raw.readingSession || {}),
      coach: { ...base.readingSession.coach, ...(raw.readingSession?.coach || {}) },
      practice: { ...base.readingSession.practice, ...(raw.readingSession?.practice || {}) }
    },
    syncConfig: { ...base.syncConfig, ...(raw.syncConfig || {}) },
    answeredMap: raw.answeredMap || {},
    wrongMap: raw.wrongMap || {},
    pocketCards: Array.isArray(raw.pocketCards) ? raw.pocketCards : [],
    customQuestions: Array.isArray(raw.customQuestions) ? raw.customQuestions : [],
    customChapters: Array.isArray(raw.customChapters) ? raw.customChapters : [],
    coachProgress: raw.coachProgress || {},
    blueprintDone: raw.blueprintDone || {},
    pastExamDone: raw.pastExamDone || {},
    essayDrafts: raw.essayDrafts || {},
    studyLogs: raw.studyLogs || {}
  };

  // Ensure coachProgress entries always have cardsRead array
  Object.keys(merged.coachProgress).forEach((chId) => {
    const p = merged.coachProgress[chId] || {};
    merged.coachProgress[chId] = {
      views: p.views || 0,
      cardsRead: Array.isArray(p.cardsRead) ? p.cardsRead : [],
      bestScore: p.bestScore || 0,
      bestTotal: p.bestTotal || 5,
      stars: p.stars || 0,
      lastReadAt: p.lastReadAt || null
    };
  });

  return merged;
}

export function smartMergeStates(localData, incomingData) {
  const a = normalizePersistedData(localData);
  const b = normalizePersistedData(incomingData);
  const bNewer = (b.updatedAt || "") >= (a.updatedAt || "");
  const primary = bNewer ? b : a;
  const secondary = bNewer ? a : b;

  // Merge answeredMap by taking max counts & latest timestamp
  const answeredMap = { ...secondary.answeredMap };
  Object.entries(primary.answeredMap).forEach(([qId, rec]) => {
    const prev = answeredMap[qId];
    if (!prev) {
      answeredMap[qId] = rec;
    } else {
      const recLatest = (rec.lastAnsweredAt || "") >= (prev.lastAnsweredAt || "");
      const mergedFirst =
        typeof prev.firstCorrect === "boolean"
          ? prev.firstCorrect
          : typeof rec.firstCorrect === "boolean"
            ? rec.firstCorrect
            : (Math.max(prev.wrongCount || 0, rec.wrongCount || 0) === 0 && Math.max(prev.correctCount || 0, rec.correctCount || 0) > 0);
      answeredMap[qId] = {
        correctCount: Math.max(prev.correctCount || 0, rec.correctCount || 0),
        wrongCount: Math.max(prev.wrongCount || 0, rec.wrongCount || 0),
        firstCorrect: mergedFirst,
        lastCorrect: recLatest ? rec.lastCorrect : prev.lastCorrect,
        lastAnsweredAt: recLatest ? rec.lastAnsweredAt : prev.lastAnsweredAt
      };
    }
  });

  // Merge coachProgress by union of cardsRead & max stars/bestScore
  const coachProgress = { ...secondary.coachProgress };
  Object.entries(primary.coachProgress).forEach(([chId, p]) => {
    const prev = coachProgress[chId];
    if (!prev) {
      coachProgress[chId] = p;
    } else {
      const cardsSet = new Set([...(prev.cardsRead || []), ...(p.cardsRead || [])]);
      coachProgress[chId] = {
        views: Math.max(prev.views || 0, p.views || 0),
        cardsRead: [...cardsSet].sort((x, y) => x - y),
        bestScore: Math.max(prev.bestScore || 0, p.bestScore || 0),
        bestTotal: Math.max(prev.bestTotal || 5, p.bestTotal || 5),
        stars: Math.max(prev.stars || 0, p.stars || 0),
        lastReadAt: (p.lastReadAt || "") >= (prev.lastReadAt || "") ? p.lastReadAt : prev.lastReadAt
      };
    }
  });

  // Merge essayDrafts by latest updatedAt per essayId
  const essayDrafts = { ...secondary.essayDrafts };
  Object.entries(primary.essayDrafts).forEach(([id, ed]) => {
    const prev = essayDrafts[id];
    if (!prev || (ed.updatedAt || "") >= (prev.updatedAt || "")) {
      essayDrafts[id] = {
        ...ed,
        bestScore: Math.max(prev?.bestScore || 0, ed?.bestScore || 0)
      };
    }
  });

  // Merge pocketCards deduplicated by id
  const pocketMap = new Map();
  [...primary.pocketCards, ...secondary.pocketCards].forEach((c) => {
    if (c && c.id && !pocketMap.has(c.id)) pocketMap.set(c.id, c);
  });

  // Merge customQuestions deduplicated by q_id
  const customQMap = new Map();
  [...primary.customQuestions, ...secondary.customQuestions].forEach((q) => {
    if (q && q.q_id && !customQMap.has(q.q_id)) customQMap.set(q.q_id, q);
  });

  // Merge blueprintDone & pastExamDone (logical OR)
  const blueprintDone = { ...secondary.blueprintDone, ...primary.blueprintDone };
  const pastExamDone = { ...secondary.pastExamDone, ...primary.pastExamDone };

  // Merge paperCounts (take max)
  const paperCounts = { ...primary.paperCounts };
  Object.keys(paperCounts).forEach((k) => {
    paperCounts[k] = Math.max(Number(a.paperCounts[k] || 0), Number(b.paperCounts[k] || 0));
  });

  // Merge studyLogs (take max per day)
  const studyLogs = { ...secondary.studyLogs };
  Object.entries(primary.studyLogs).forEach(([day, log]) => {
    const prev = studyLogs[day] || { answers: 0, cardsRead: 0, essays: 0 };
    studyLogs[day] = {
      answers: Math.max(prev.answers || 0, log.answers || 0),
      cardsRead: Math.max(prev.cardsRead || 0, log.cardsRead || 0),
      essays: Math.max(prev.essays || 0, log.essays || 0)
    };
  });

  return normalizePersistedData({
    ...primary,
    updatedAt: new Date().toISOString(),
    revision: Math.max(a.revision || 0, b.revision || 0) + 1,
    xp: Math.max(a.xp || 0, b.xp || 0),
    streakDays: Math.max(a.streakDays || 1, b.streakDays || 1),
    answeredMap,
    coachProgress,
    essayDrafts,
    pocketCards: [...pocketMap.values()],
    customQuestions: [...customQMap.values()],
    blueprintDone,
    pastExamDone,
    paperCounts,
    studyLogs,
    // Always preserve local device syncConfig and API key unless missing locally
    syncConfig: a.syncConfig.endpoint ? a.syncConfig : b.syncConfig,
    geminiApiKey: a.geminiApiKey || b.geminiApiKey
  });
}

// =========================================================================
// Auto-Save & Real-Time Cloud Sync Controller
// =========================================================================
export class AutoSaveEngine {
  constructor(getPayloadFn, onStatusChange) {
    this.getPayload = getPayloadFn;
    this.onStatusChange = onStatusChange;
    this.cloudTimer = null;
    this.lastSnapshotMs = 0;
    this.pendingCloud = false;
    this.isSyncing = false;
    this.lastLocalSavedAt = null;
    this.lastCloudSyncedAt = null;
    this.lastReason = "";
    this.lastError = "";

    window.addEventListener("online", () => {
      if (this.pendingCloud) this.pushToCloud({ reason: "重新連線自動補傳" });
    });

    const flushHandler = () => {
      const payload = this.getPayload();
      this.writeLocalSync(payload);
      if (this.pendingCloud && this.hasCloudConfigured(payload)) {
        this.pushToCloud({ keepalive: true, reason: "離開頁面自動補存" });
      }
    };
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") flushHandler();
    });
    window.addEventListener("pagehide", flushHandler);
  }

  hasCloudConfigured(payload) {
    const cfg = payload?.syncConfig;
    if (!cfg || !cfg.autoCloud) return false;
    if (cfg.mode === "gas") return Boolean(cfg.endpoint && cfg.endpoint.startsWith("http"));
    if (cfg.mode === "cloudflare") return Boolean(cfg.endpoint || window.location.protocol.startsWith("http"));
    return false;
  }

  loadLocalSync() {
    let localParsed = null;
    try {
      const rawV4 = localStorage.getItem(STORAGE_KEY);
      if (rawV4) {
        localParsed = JSON.parse(rawV4);
      } else {
        const rawV3 = localStorage.getItem(LEGACY_STORAGE_KEY);
        if (rawV3) localParsed = JSON.parse(rawV3);
      }
    } catch (_) {
      localParsed = null;
    }
    const normalized = normalizePersistedData(localParsed);
    if (normalized.updatedAt) this.lastLocalSavedAt = normalized.updatedAt;
    this.emitStatus();
    return normalized;
  }

  async loadInitialState() {
    const localNorm = this.loadLocalSync();
    const idbData = await idbReadCurrent();
    if (idbData && (idbData.revision || 0) > (localNorm.revision || 0)) {
      const normalized = normalizePersistedData(idbData);
      if (normalized.updatedAt) this.lastLocalSavedAt = normalized.updatedAt;
      this.emitStatus();
      return normalized;
    }
    return localNorm;
  }

  writeLocalSync(payload) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      return true;
    } catch (_) {
      return false;
    }
  }

  saveNow(reason = "即時操作", { forceSnapshot = false, immediateCloud = false } = {}) {
    const payload = this.getPayload();
    const nowIso = new Date().toISOString();
    payload.updatedAt = nowIso;
    payload.revision = (payload.revision || 0) + 1;

    this.lastLocalSavedAt = nowIso;
    this.lastReason = reason;

    // Layer 1: 0ms LocalStorage + async IndexedDB mirror
    this.writeLocalSync(payload);
    idbWriteCurrent(payload);

    const nowMs = Date.now();
    if (forceSnapshot || nowMs - this.lastSnapshotMs >= SNAPSHOT_MIN_INTERVAL_MS) {
      this.lastSnapshotMs = nowMs;
      saveAutoSnapshot(payload, reason);
    }

    // Layer 2: Real-Time Debounced Cloud Sync
    if (this.hasCloudConfigured(payload)) {
      this.pendingCloud = true;
      if (this.cloudTimer) clearTimeout(this.cloudTimer);
      if (immediateCloud) {
        this.pushToCloud({ reason });
      } else {
        this.cloudTimer = setTimeout(() => {
          this.pushToCloud({ reason });
        }, 1200);
      }
    }

    this.emitStatus();
  }

  buildCloudUrl(cfg) {
    if (cfg.mode === "cloudflare") {
      return (cfg.endpoint || "/api/sync").trim();
    }
    return (cfg.endpoint || "").trim();
  }

  async pushToCloud({ keepalive = false, reason = "即時同步" } = {}) {
    const payload = this.getPayload();
    const cfg = payload.syncConfig;
    if (!this.hasCloudConfigured(payload)) return { ok: false, error: "尚未設定雲端同步" };
    if (!navigator.onLine) {
      this.pendingCloud = true;
      this.lastError = "離線中，已暫存本機，連網自動補傳";
      this.emitStatus();
      return { ok: false, error: this.lastError };
    }

    const url = this.buildCloudUrl(cfg);
    this.isSyncing = true;
    this.lastError = "";
    this.emitStatus();

    try {
      // Strip geminiApiKey? Keep user state intact; Apps Script uses text/plain to avoid CORS preflight
      const bodyObj = {
        action: "save",
        token: cfg.syncKey || "",
        data: payload
      };
      const isGas = cfg.mode === "gas";
      const headers = isGas
        ? { "Content-Type": "text/plain;charset=utf-8" }
        : {
            "Content-Type": "application/json",
            ...(cfg.syncKey ? { "X-Sync-Key": cfg.syncKey } : {})
          };

      const res = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(bodyObj),
        keepalive
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json().catch(() => ({ ok: true }));
      if (json && json.ok === false) throw new Error(json.error || "雲端寫入拒絕");

      this.pendingCloud = false;
      this.isSyncing = false;
      this.lastCloudSyncedAt = new Date().toISOString();
      this.lastReason = reason;
      this.lastError = "";
      this.emitStatus();
      return { ok: true };
    } catch (err) {
      this.isSyncing = false;
      this.pendingCloud = true;
      this.lastError = err?.message || "連線失敗";
      this.emitStatus();
      return { ok: false, error: this.lastError };
    }
  }

  async pullFromCloud() {
    const payload = this.getPayload();
    const cfg = payload.syncConfig;
    if (!cfg || (cfg.mode !== "gas" && cfg.mode !== "cloudflare")) {
      return { ok: false, error: "請先選擇雲端模式並填入同步網址" };
    }
    const baseUrl = this.buildCloudUrl(cfg);
    if (!baseUrl) return { ok: false, error: "同步網址不可為空" };

    this.isSyncing = true;
    this.lastError = "";
    this.emitStatus();

    try {
      const sep = baseUrl.includes("?") ? "&" : "?";
      const url = cfg.mode === "gas"
        ? `${baseUrl}${sep}action=load&token=${encodeURIComponent(cfg.syncKey || "")}`
        : baseUrl;

      const res = await fetch(url, {
        method: "GET",
        headers: cfg.mode === "cloudflare" && cfg.syncKey ? { "X-Sync-Key": cfg.syncKey } : undefined
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (json && json.ok === false) throw new Error(json.error || "雲端讀取失敗");
      const remoteData = json?.data || json;
      this.isSyncing = false;
      this.lastCloudSyncedAt = new Date().toISOString();
      this.emitStatus();
      return { ok: true, data: remoteData };
    } catch (err) {
      this.isSyncing = false;
      this.lastError = err?.message || "讀取失敗";
      this.emitStatus();
      return { ok: false, error: this.lastError };
    }
  }

  getStatusSnapshot() {
    const payload = this.getPayload();
    const hasCloud = this.hasCloudConfigured(payload);
    if (this.isSyncing) {
      return { dot: "dot-syncing", text: "🔄 正在即時備份至雲端...", meta: this.lastReason || "同步中" };
    }
    if (this.lastError) {
      return {
        dot: "dot-error",
        text: `💾 本機已即時存檔 (${formatTimeHMS(this.lastLocalSavedAt)})｜雲端待重試`,
        meta: "點擊檢視 ▸"
      };
    }
    if (hasCloud && this.lastCloudSyncedAt && !this.pendingCloud) {
      return {
        dot: "dot-synced",
        text: `☁️ 雲端＋本機已即時備份 ${formatTimeHMS(this.lastCloudSyncedAt)}`,
        meta: this.lastReason ? `${this.lastReason}` : "已同步"
      };
    }
    if (this.lastLocalSavedAt) {
      return {
        dot: "dot-local",
        text: `💾 本機＋離線資料庫已即時存檔 ${formatTimeHMS(this.lastLocalSavedAt)}`,
        meta: hasCloud ? "待同步雲端" : "設定雲端 ▸"
      };
    }
    return {
      dot: "dot-local",
      text: "💾 即時自動儲存待命（閱讀與作答皆即時寫入）",
      meta: "存檔管理 ▸"
    };
  }

  emitStatus() {
    if (typeof this.onStatusChange === "function") {
      this.onStatusChange(this.getStatusSnapshot());
    }
  }
}
