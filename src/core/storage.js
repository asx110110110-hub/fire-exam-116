import { formatTimeHMS, getTodayKey } from "./utils.js";

export const STORAGE_KEY = "fire_exam_116_state_v4";
export const LEGACY_STORAGE_KEY = "fire_exam_116_state_v3";
export const PENDING_CLOUD_KEY = "fire_exam_116_pending_cloud";
export const GIST_FILENAME = "FireExam116_進度存檔.json";
const IDB_NAME = "fire_exam_116_db";
const IDB_VERSION = 1;
const MAX_SNAPSHOTS = 15;
const SNAPSHOT_MIN_INTERVAL_MS = 180_000; // 3 minutes
const MAX_KEEPALIVE_BYTES = 60_000; // Browser keepalive/sendBeacon safe cap (~64 KiB)
const AUTO_POLL_INTERVAL_MS = 45_000;

export function createDefaultPersistedState() {
  return {
    schemaVersion: 4,
    updatedAt: null,
    revision: 0,
    xp: 0,
    streakDays: 1,
    lastStudyDate: getTodayKey(),
    answeredMap: {},      // q_id -> { correctCount, wrongCount, firstCorrect, lastCorrect, lastAnsweredAt }
    wrongMap: {},         // q_id -> { tag, streakToClear, addedAt, updatedAt }
    clearedWrongMap: {},  // q_id -> clearedAtIso (tracks 3-streak cleared wrongs across devices)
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
      practice: { mode: "card", filter: "ALL", subject: "ALL", year: "ALL", tag: "ALL", unansweredOnly: false, hideOutScope: true, shuffleMode: false, shuffleOptions: false, shuffleSeed: 1, lawOnlyInLawEng: false, currentQId: null, searchQuery: "" },
      essaySelectedId: "ES-116-01"
    },
    studyLogs: {},        // "YYYY-MM-DD" -> { answers, cardsRead, essays }
    geminiApiKey: "",
    syncConfig: {
      mode: "local",      // "local" | "gas" | "gist" | "cloudflare"
      endpoint: "",
      syncKey: "",
      autoCloud: true
    }
  };
}

// =========================================================================
// Environment & Pairing Token Helpers
// =========================================================================
export function isGitHubPagesHost() {
  return Boolean(typeof window !== "undefined" && window.location?.hostname?.endsWith("github.io"));
}

function bytesToBase64Url(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(b64url) {
  const norm = String(b64url || "").replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (norm.length % 4)) % 4;
  const bin = atob(norm + "=".repeat(padLen));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

const GAS_EXEC_RE = /^https:\/\/script\.google\.com\/macros\/s\/([^/?#]+)\/exec\/?$/i;

export function encodeSyncPairingPayload(syncConfig, baseAppUrl) {
  const cfg = syncConfig || {};
  const mode = cfg.mode || "local";
  let e = String(cfg.endpoint || "").trim();
  const gasMatch = mode === "gas" ? e.match(GAS_EXEC_RE) : null;
  if (gasMatch) {
    e = `gas:${gasMatch[1]}`;
  }
  const obj = { m: mode, e, k: String(cfg.syncKey || "") };
  const jsonBytes = new TextEncoder().encode(JSON.stringify(obj));
  const token = bytesToBase64Url(jsonBytes);
  const fallbackBase =
    typeof window !== "undefined" && window.location
      ? `${window.location.origin}${window.location.pathname}`
      : "https://asx110110110-hub.github.io/fire-exam-116/";
  const cleanBase = String(baseAppUrl || fallbackBase).split("#")[0].split("?")[0];
  return {
    token,
    code: `FE116-${token}`,
    url: `${cleanBase}#sync=${token}`
  };
}

export function decodeSyncPairingPayload(rawInput) {
  const raw = String(rawInput || "").trim();
  if (!raw) return null;

  let token = "";
  const hashMatch = raw.match(/[#&?]sync=([A-Za-z0-9_-]+)/);
  if (hashMatch) {
    token = hashMatch[1];
  } else if (raw.startsWith("FE116-")) {
    token = raw.slice(6).trim();
  } else if (GAS_EXEC_RE.test(raw) || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(raw)) {
    return { mode: "gas", endpoint: raw, syncKey: null, isRawUrl: true };
  } else {
    return null;
  }

  try {
    const jsonStr = new TextDecoder().decode(base64UrlToBytes(token));
    const parsed = JSON.parse(jsonStr);
    if (!parsed || typeof parsed !== "object") return null;
    const mode = parsed.m;
    if (!["gas", "gist", "cloudflare"].includes(mode)) return null;
    let endpoint = String(parsed.e || "").trim();
    if (mode === "gas" && endpoint.startsWith("gas:")) {
      const id = endpoint.slice(4).trim();
      if (!id) return null;
      endpoint = `https://script.google.com/macros/s/${id}/exec`;
    }
    if (!endpoint && mode === "gas") return null;
    return {
      mode,
      endpoint,
      syncKey: String(parsed.k || "")
    };
  } catch (_) {
    return null;
  }
}

export function sanitizeForCloud(payload) {
  return {
    ...payload,
    geminiApiKey: "",
    syncConfig: {
      mode: "local",
      endpoint: "",
      syncKey: "",
      autoCloud: true
    }
  };
}

function getUtf8ByteLength(str) {
  if (typeof TextEncoder !== "undefined") {
    return new TextEncoder().encode(str).length;
  }
  return str.length * 3;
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
  if (!db) return false;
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
  if (!db) return false;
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
// Migration, Content Hash & Smart Merge (Compatible with v3 & v4 JSON files)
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
    answeredMap: raw.answeredMap && typeof raw.answeredMap === "object" ? raw.answeredMap : {},
    wrongMap: raw.wrongMap && typeof raw.wrongMap === "object" ? raw.wrongMap : {},
    clearedWrongMap: raw.clearedWrongMap && typeof raw.clearedWrongMap === "object" ? raw.clearedWrongMap : {},
    pocketCards: Array.isArray(raw.pocketCards) ? raw.pocketCards : [],
    customQuestions: Array.isArray(raw.customQuestions) ? raw.customQuestions : [],
    customChapters: Array.isArray(raw.customChapters) ? raw.customChapters : [],
    coachProgress: raw.coachProgress && typeof raw.coachProgress === "object" ? raw.coachProgress : {},
    blueprintDone: raw.blueprintDone && typeof raw.blueprintDone === "object" ? raw.blueprintDone : {},
    pastExamDone: raw.pastExamDone && typeof raw.pastExamDone === "object" ? raw.pastExamDone : {},
    essayDrafts: raw.essayDrafts && typeof raw.essayDrafts === "object" ? raw.essayDrafts : {},
    studyLogs: raw.studyLogs && typeof raw.studyLogs === "object" ? raw.studyLogs : {}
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

function canonicalizeValue(val) {
  if (Array.isArray(val)) return val.map(canonicalizeValue);
  if (val && typeof val === "object") {
    const out = {};
    Object.keys(val)
      .sort()
      .forEach((k) => {
        if (val[k] !== undefined) {
          out[k] = canonicalizeValue(val[k]);
        }
      });
    return out;
  }
  return val;
}

export function computeStateContentHash(rawState) {
  const s = normalizePersistedData(rawState);
  const normWrongMap = {};
  Object.entries(s.wrongMap).forEach(([qId, entry]) => {
    if (!entry || typeof entry !== "object") return;
    normWrongMap[qId] = {
      tag: entry.tag || "",
      streakToClear: entry.streakToClear || 0,
      addedAt: entry.addedAt || null,
      updatedAt: entry.updatedAt || entry.addedAt || null
    };
  });
  const normAnsweredMap = {};
  Object.entries(s.answeredMap).forEach(([qId, rec]) => {
    if (!rec || typeof rec !== "object") return;
    const derivedFirst =
      typeof rec.firstCorrect === "boolean"
        ? rec.firstCorrect
        : (rec.wrongCount || 0) === 0 && (rec.correctCount || 0) > 0;
    normAnsweredMap[qId] = {
      correctCount: rec.correctCount || 0,
      wrongCount: rec.wrongCount || 0,
      firstCorrect: derivedFirst,
      lastCorrect: Boolean(rec.lastCorrect),
      lastAnsweredAt: rec.lastAnsweredAt || null
    };
  });
  const progressSlice = {
    xp: s.xp || 0,
    streakDays: s.streakDays || 1,
    lastStudyDate: s.lastStudyDate || "",
    answeredMap: normAnsweredMap,
    wrongMap: normWrongMap,
    clearedWrongMap: s.clearedWrongMap,
    pocketCards: s.pocketCards,
    customQuestions: s.customQuestions,
    customChapters: s.customChapters,
    coachProgress: s.coachProgress,
    blueprintDone: s.blueprintDone,
    pastExamDone: s.pastExamDone,
    paperCounts: s.paperCounts,
    targetScores: s.targetScores,
    dailyMinutes: s.dailyMinutes,
    progressGaugeMode: s.progressGaugeMode,
    essayDrafts: s.essayDrafts,
    mockSession: s.mockSession || null,
    readingSession: s.readingSession,
    studyLogs: s.studyLogs
  };
  return JSON.stringify(canonicalizeValue(progressSlice));
}

export function hasStudyProgressDiff(stateA, stateB) {
  return computeStateContentHash(stateA) !== computeStateContentHash(stateB);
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

  // Merge clearedWrongMap taking newer ISO timestamp per q_id
  const clearedWrongMap = {};
  const clearedKeys = new Set([...Object.keys(a.clearedWrongMap), ...Object.keys(b.clearedWrongMap)]);
  clearedKeys.forEach((qId) => {
    const ta = a.clearedWrongMap[qId] || "";
    const tb = b.clearedWrongMap[qId] || "";
    const maxTs = ta >= tb ? ta : tb;
    if (maxTs) clearedWrongMap[qId] = maxTs;
  });

  // Merge wrongMap across BOTH sides, honoring newer clearedWrongMap / cleared answers
  const wrongMap = {};
  const wrongKeys = new Set([...Object.keys(a.wrongMap), ...Object.keys(b.wrongMap)]);
  wrongKeys.forEach((qId) => {
    const wa = a.wrongMap[qId];
    const wb = b.wrongMap[qId];
    const tsa = wa ? (wa.updatedAt || wa.addedAt || "") : "";
    const tsb = wb ? (wb.updatedAt || wb.addedAt || "") : "";
    let chosen = null;
    let chosenTs = "";
    let otherSide = null;
    if (wa && wb) {
      if (tsb >= tsa) {
        chosen = wb;
        chosenTs = tsb;
        otherSide = a;
      } else {
        chosen = wa;
        chosenTs = tsa;
        otherSide = b;
      }
    } else if (wa) {
      chosen = wa;
      chosenTs = tsa;
      otherSide = b;
    } else if (wb) {
      chosen = wb;
      chosenTs = tsb;
      otherSide = a;
    }
    if (!chosen) return;
    const clearedTs = clearedWrongMap[qId] || "";
    if (clearedTs && clearedTs > chosenTs) return;
    const otherAns = otherSide?.answeredMap?.[qId];
    if (
      otherSide &&
      !otherSide.wrongMap?.[qId] &&
      otherAns &&
      otherAns.lastCorrect === true &&
      (otherAns.lastAnsweredAt || "") > chosenTs
    ) {
      return;
    }
    wrongMap[qId] = {
      ...chosen,
      updatedAt: chosen.updatedAt || chosen.addedAt || null
    };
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

  // Merge customChapters deduplicated by id
  const customChMap = new Map();
  [...primary.customChapters, ...secondary.customChapters].forEach((ch) => {
    if (ch && ch.id && !customChMap.has(ch.id)) customChMap.set(ch.id, ch);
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

  const candidate = normalizePersistedData({
    ...primary,
    xp: Math.max(a.xp || 0, b.xp || 0),
    streakDays: Math.max(a.streakDays || 1, b.streakDays || 1),
    answeredMap,
    wrongMap,
    clearedWrongMap,
    coachProgress,
    essayDrafts,
    pocketCards: [...pocketMap.values()],
    customQuestions: [...customQMap.values()],
    customChapters: [...customChMap.values()],
    blueprintDone,
    pastExamDone,
    paperCounts,
    studyLogs,
    // Always preserve local device syncConfig and API key unless missing locally
    syncConfig: a.syncConfig?.mode && a.syncConfig.mode !== "local" ? a.syncConfig : b.syncConfig,
    geminiApiKey: a.geminiApiKey || b.geminiApiKey
  });

  // No-op revision stability: avoid bumping revision when no study data actually changed
  const hashA = computeStateContentHash(a);
  const hashB = computeStateContentHash(b);
  const hashMerged = computeStateContentHash(candidate);
  const maxRev = Math.max(a.revision || 0, b.revision || 0);

  if (hashMerged === hashA && hashMerged === hashB) {
    candidate.revision = maxRev;
    candidate.updatedAt = primary.updatedAt;
  } else if (hashMerged === hashB) {
    candidate.revision = maxRev;
    candidate.updatedAt = b.updatedAt || new Date().toISOString();
  } else if (hashMerged === hashA) {
    candidate.revision = maxRev;
    candidate.updatedAt = a.updatedAt || new Date().toISOString();
  } else {
    candidate.revision = maxRev + 1;
    candidate.updatedAt = new Date().toISOString();
  }

  return candidate;
}

// =========================================================================
// Auto-Save & Real-Time Cross-Device Cloud Sync Controller
// =========================================================================
export class AutoSaveEngine {
  constructor(getPayloadFn, onStatusChange, { onBeforeFlush, onRemoteMerge, firebaseAdapter } = {}) {
    this.getPayload = getPayloadFn;
    this.onStatusChange = onStatusChange;
    this.onBeforeFlush = typeof onBeforeFlush === "function" ? onBeforeFlush : null;
    this.onRemoteMerge = typeof onRemoteMerge === "function" ? onRemoteMerge : null;
    this.firebaseAdapter = firebaseAdapter || null;

    this.cloudTimer = null;
    this.syncPromise = null;
    this.pollTimer = null;
    this.lastSnapshotMs = 0;
    this.lastSyncAttemptMs = 0;
    this.initialSyncDone = false;
    this.isSyncing = false;
    this.lastLocalSavedAt = null;
    this.lastCloudSyncedAt = null;
    this.lastReason = "";
    this.lastError = "";
    this.pendingCloud = this._readPendingFlag();
    this._listeners = [];

    if (typeof window !== "undefined" && typeof document !== "undefined") {
      const bind = (target, event, handler) => {
        target.addEventListener(event, handler);
        this._listeners.push([target, event, handler]);
      };

      const flushOnHide = () => {
        try {
          this.onBeforeFlush?.();
        } catch (_) {
          // Never block unload flush
        }
        const payload = this.getPayload();
        this.writeLocalSync(payload);
        idbWriteCurrent(payload);
        if (this.pendingCloud && this.hasCloudConfigured(payload)) {
          if (this.cloudTimer) {
            clearTimeout(this.cloudTimer);
            this.cloudTimer = null;
          }
          if (this.isFirebaseActive(payload)) {
            this.pushToCloud({ keepalive: true, reason: "離開頁面自動補存" });
            return;
          }
          const cfg = payload.syncConfig;
          if (
            cfg.mode === "gas" &&
            typeof navigator !== "undefined" &&
            typeof navigator.sendBeacon === "function"
          ) {
            const url = this.buildCloudUrl(cfg);
            const bodyStr = JSON.stringify({
              action: "save",
              token: cfg.syncKey || "",
              forceOverwrite: false,
              data: sanitizeForCloud(payload)
            });
            if (getUtf8ByteLength(bodyStr) < MAX_KEEPALIVE_BYTES) {
              const sent = navigator.sendBeacon(
                url,
                new Blob([bodyStr], { type: "text/plain;charset=utf-8" })
              );
              if (sent) {
                // Keep PENDING_CLOUD_KEY = "1" on disk until next confirmed sync; clear memory flag
                this.pendingCloud = false;
                return;
              }
              this.setPendingCloud(true);
            }
          }
          this.pushToCloud({ keepalive: true, reason: "離開頁面自動補存" });
        }
      };

      bind(document, "visibilitychange", () => {
        if (document.visibilityState === "hidden") {
          flushOnHide();
        } else if (document.visibilityState === "visible") {
          this.maybeAutoSync("切回畫面自動同步", 4000);
        }
      });
      bind(window, "pagehide", flushOnHide);
      bind(window, "beforeunload", flushOnHide);
      bind(window, "pageshow", (e) => {
        if (e?.persisted) this.maybeAutoSync("恢復分頁自動同步", 1000);
      });
      bind(window, "focus", () => {
        this.maybeAutoSync("視窗喚醒自動同步", 8000);
      });
      bind(window, "online", () => {
        this.maybeAutoSync("重新連線自動同步", 500);
      });

      this.pollTimer = setInterval(() => {
        if (
          document.visibilityState === "visible" &&
          document.activeElement?.id !== "essay-draft-box" &&
          this.hasCloudConfigured(this.getPayload())
        ) {
          this.maybeAutoSync("背景定時自動同步", AUTO_POLL_INTERVAL_MS - 2000);
        }
      }, AUTO_POLL_INTERVAL_MS);
    }
  }

  setFirebaseAdapter(adapter) {
    this.firebaseAdapter = adapter || null;
    this.emitStatus();
  }

  isFirebaseActive(payload) {
    if (!this.firebaseAdapter || typeof this.firebaseAdapter.isSignedIn !== "function") return false;
    return Boolean(this.firebaseAdapter.isSignedIn());
  }

  handleRealtimeRemoteState(remoteData) {
    if (!remoteData || typeof remoteData !== "object" || Object.keys(remoteData).length === 0) return;
    const current = this.getPayload();
    const merged = smartMergeStates(current, remoteData);
    if (hasStudyProgressDiff(current, merged)) {
      this.applyMergedState(merged, "他機即時同步");
      this.onRemoteMerge?.(merged, "他機即時同步");
    }
    this.lastCloudSyncedAt = new Date().toISOString();
    this.lastError = "";
    this.emitStatus();
  }

  destroy() {
    if (this.cloudTimer) {
      clearTimeout(this.cloudTimer);
      this.cloudTimer = null;
    }
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    for (const [target, event, handler] of this._listeners) {
      target.removeEventListener(event, handler);
    }
    this._listeners = [];
  }

  _readPendingFlag() {
    try {
      return typeof localStorage !== "undefined" && localStorage.getItem(PENDING_CLOUD_KEY) === "1";
    } catch (_) {
      return false;
    }
  }

  setPendingCloud(val) {
    this.pendingCloud = Boolean(val);
    try {
      if (typeof localStorage !== "undefined") {
        if (this.pendingCloud) localStorage.setItem(PENDING_CLOUD_KEY, "1");
        else localStorage.removeItem(PENDING_CLOUD_KEY);
      }
    } catch (_) {
      // ignore storage quota/privacy errors
    }
  }

  markDirty(reason = "編輯中待同步") {
    this.setPendingCloud(true);
    this.lastReason = reason;
    this.emitStatus();
  }

  applyMergedState(mergedState, reason = "雲端智慧合併") {
    if (mergedState?.updatedAt) this.lastLocalSavedAt = mergedState.updatedAt;
    this.lastReason = reason;
    this.writeLocalSync(mergedState);
    idbWriteCurrent(mergedState);
    this.emitStatus();
  }

  hasCloudConfigured(payload) {
    if (this.isFirebaseActive(payload)) return true;
    const cfg = payload?.syncConfig;
    if (!cfg || !cfg.autoCloud) return false;
    if (cfg.mode === "gas") return Boolean(cfg.endpoint && cfg.endpoint.startsWith("http"));
    if (cfg.mode === "gist") return Boolean(cfg.syncKey && cfg.endpoint);
    if (cfg.mode === "cloudflare") {
      if (isGitHubPagesHost()) {
        return Boolean(cfg.endpoint && cfg.endpoint.startsWith("http"));
      }
      return Boolean(
        cfg.endpoint ||
        (typeof window !== "undefined" && window.location?.protocol?.startsWith("http"))
      );
    }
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

    // Layer 2: Real-Time Debounced Cloud Sync (gated until initial boot pull completes)
    if (this.hasCloudConfigured(payload)) {
      this.setPendingCloud(true);
      if (this.cloudTimer) clearTimeout(this.cloudTimer);
      if (immediateCloud && this.initialSyncDone) {
        this.pushToCloud({ reason });
      } else if (this.initialSyncDone) {
        this.cloudTimer = setTimeout(() => {
          this.pushToCloud({ reason });
        }, 600);
      }
    }

    this.emitStatus();
  }

  buildCloudUrl(cfg) {
    if (cfg.mode === "cloudflare") {
      return (cfg.endpoint || "/api/sync").trim();
    }
    if (cfg.mode === "gist") {
      return `https://api.github.com/gists/${encodeURIComponent((cfg.endpoint || "").trim())}`;
    }
    return (cfg.endpoint || "").trim();
  }

  async createInitialGist(syncKey, payload) {
    const pat = String(syncKey || "").trim();
    if (!pat) return { ok: false, error: "請填入具備 gist 權限的 GitHub Token" };
    try {
      const res = await fetch("https://api.github.com/gists", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${pat}`,
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          description: "FireExam 116 跨裝置學習進度自動同步檔",
          public: false,
          files: {
            [GIST_FILENAME]: {
              content: JSON.stringify(sanitizeForCloud(payload), null, 2)
            }
          }
        })
      });
      if (!res.ok) throw new Error(`GitHub HTTP ${res.status}`);
      const json = await res.json();
      if (!json?.id) throw new Error("未取得 Gist ID");
      return { ok: true, gistId: json.id };
    } catch (err) {
      return { ok: false, error: err?.message || "建立私密 Gist 失敗" };
    }
  }

  maybeAutoSync(reason = "自動同步", minGapMs = 5000) {
    if (typeof navigator !== "undefined" && navigator.onLine === false) return Promise.resolve({ ok: false, skipped: true });
    if (!this.hasCloudConfigured(this.getPayload())) return Promise.resolve({ ok: false, skipped: true });
    if (Date.now() - this.lastSyncAttemptMs < minGapMs) return Promise.resolve({ ok: false, skipped: true });
    return this.syncWithCloud({ reason });
  }

  async syncWithCloud({ reason = "自動同步", forcePushAfterMerge = false, isInitialBoot = false } = {}) {
    if (this.syncPromise) return this.syncPromise;

    const payload = this.getPayload();
    if (!this.hasCloudConfigured(payload)) {
      if (isInitialBoot) this.initialSyncDone = true;
      return { ok: false, skipped: true, error: "尚未設定雲端同步" };
    }

    this.lastSyncAttemptMs = Date.now();
    this.syncPromise = (async () => {
      try {
        const pull = await this.pullFromCloud();
        if (!pull.ok) {
          // Do NOT overwrite an unreachable or errored cloud save
          if (isInitialBoot) this.initialSyncDone = true;
          return pull;
        }

        const hasRemote = Boolean(pull.data && typeof pull.data === "object" && Object.keys(pull.data).length > 0);
        const current = this.getPayload();
        let localChanged = false;

        if (hasRemote) {
          const merged = smartMergeStates(current, pull.data);
          localChanged = hasStudyProgressDiff(current, merged);
          const remoteBehind = hasStudyProgressDiff(pull.data, merged);

          if (localChanged) {
            this.applyMergedState(merged, reason);
            this.onRemoteMerge?.(merged, reason);
          }

          if (remoteBehind || forcePushAfterMerge || this.pendingCloud) {
            const pushRes = await this.pushToCloud({ reason, payloadOverride: merged });
            if (!pushRes.ok) return pushRes;
          } else {
            this.setPendingCloud(false);
            this.lastCloudSyncedAt = new Date().toISOString();
            this.lastReason = reason;
            this.lastError = "";
            this.emitStatus();
          }
        } else {
          // Remote file is empty "{}"
          if (forcePushAfterMerge || this.pendingCloud || (current.revision || 0) > 0 || (current.xp || 0) > 0) {
            const pushRes = await this.pushToCloud({ reason });
            if (!pushRes.ok) return pushRes;
          } else {
            this.setPendingCloud(false);
            this.lastCloudSyncedAt = new Date().toISOString();
            this.lastReason = reason;
            this.lastError = "";
            this.emitStatus();
          }
        }

        if (isInitialBoot) this.initialSyncDone = true;
        return { ok: true, localChanged };
      } finally {
        this.syncPromise = null;
      }
    })();

    return this.syncPromise;
  }

  async pushToCloud({ keepalive = false, reason = "即時同步", forceOverwrite = false, payloadOverride = null } = {}) {
    const payload = payloadOverride || this.getPayload();
    const cfg = payload.syncConfig;
    if (!this.hasCloudConfigured(payload)) return { ok: false, error: "尚未設定雲端同步" };
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      this.setPendingCloud(true);
      this.lastError = "離線中，已暫存本機，連網自動補傳";
      this.emitStatus();
      return { ok: false, error: this.lastError };
    }

    this.isSyncing = true;
    this.lastError = "";
    this.emitStatus();

    try {
      const cleanData = sanitizeForCloud(payload);

      if (this.isFirebaseActive(payload)) {
        const res = await this.firebaseAdapter.write(cleanData, {
          forceOverwrite: Boolean(forceOverwrite),
          mergeFn: (existing, incoming) => sanitizeForCloud(smartMergeStates(existing, incoming))
        });
        if (!res?.ok) throw new Error(res?.error || "Google 帳號雲端寫入失敗");
        if (res.data && typeof res.data === "object" && !forceOverwrite) {
          const current = this.getPayload();
          if (hasStudyProgressDiff(current, res.data)) {
            const merged = smartMergeStates(current, res.data);
            this.applyMergedState(merged, reason);
            this.onRemoteMerge?.(merged, reason);
          }
        }
        this.setPendingCloud(false);
        this.isSyncing = false;
        this.lastCloudSyncedAt = new Date().toISOString();
        this.lastReason = reason;
        this.lastError = "";
        this.emitStatus();
        return { ok: true };
      }

      const url = this.buildCloudUrl(cfg);
      let res;
      if (cfg.mode === "gist") {
        const bodyStr = JSON.stringify({
          files: {
            [GIST_FILENAME]: {
              content: JSON.stringify(cleanData, null, 2)
            }
          }
        });
        const useKeepalive = keepalive && getUtf8ByteLength(bodyStr) < MAX_KEEPALIVE_BYTES;
        res = await fetch(url, {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${cfg.syncKey}`,
            Accept: "application/vnd.github+json",
            "Content-Type": "application/json"
          },
          body: bodyStr,
          keepalive: useKeepalive
        });
      } else {
        const bodyObj = {
          action: "save",
          token: cfg.syncKey || "",
          forceOverwrite: Boolean(forceOverwrite),
          data: cleanData
        };
        const bodyStr = JSON.stringify(bodyObj);
        const isGas = cfg.mode === "gas";
        const headers = isGas
          ? { "Content-Type": "text/plain;charset=utf-8" }
          : {
              "Content-Type": "application/json",
              ...(cfg.syncKey ? { "X-Sync-Key": cfg.syncKey } : {})
            };
        const useKeepalive = keepalive && getUtf8ByteLength(bodyStr) < MAX_KEEPALIVE_BYTES;
        res = await fetch(url, {
          method: "POST",
          headers,
          body: bodyStr,
          keepalive: useKeepalive
        });
      }

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json().catch(() => ({ ok: true }));
      if (json && json.ok === false) throw new Error(json.error || "雲端寫入拒絕");

      // Handle server-returned merged state if another device wrote concurrently
      if (cfg.mode !== "gist" && json?.data && typeof json.data === "object" && !forceOverwrite) {
        const current = this.getPayload();
        if (hasStudyProgressDiff(current, json.data)) {
          const merged = smartMergeStates(current, json.data);
          this.applyMergedState(merged, reason);
          this.onRemoteMerge?.(merged, reason);
        }
      }

      this.setPendingCloud(false);
      this.isSyncing = false;
      this.lastCloudSyncedAt = new Date().toISOString();
      this.lastReason = reason;
      this.lastError = "";
      this.emitStatus();
      return { ok: true };
    } catch (err) {
      this.isSyncing = false;
      this.setPendingCloud(true);
      this.lastError = err?.message || "連線失敗";
      this.emitStatus();
      return { ok: false, error: this.lastError };
    }
  }

  async pullFromCloud() {
    const payload = this.getPayload();
    if (this.isFirebaseActive(payload)) {
      this.isSyncing = true;
      this.lastError = "";
      this.emitStatus();
      try {
        const res = await this.firebaseAdapter.read();
        if (!res?.ok) throw new Error(res?.error || "雲端讀取失敗");
        this.isSyncing = false;
        this.lastCloudSyncedAt = new Date().toISOString();
        this.emitStatus();
        return { ok: true, data: res.data || null };
      } catch (err) {
        this.isSyncing = false;
        this.lastError = err?.message || "讀取失敗";
        this.emitStatus();
        return { ok: false, error: this.lastError };
      }
    }

    const cfg = payload.syncConfig;
    if (!cfg || !["gas", "gist", "cloudflare"].includes(cfg.mode)) {
      return { ok: false, error: "請先登入 Google 帳號或設定雲端同步" };
    }
    const baseUrl = this.buildCloudUrl(cfg);
    if (!baseUrl) return { ok: false, error: "同步網址不可為空" };

    this.isSyncing = true;
    this.lastError = "";
    this.emitStatus();

    try {
      let res;
      if (cfg.mode === "gist") {
        res = await fetch(baseUrl, {
          method: "GET",
          cache: "no-store",
          headers: {
            Authorization: `Bearer ${cfg.syncKey}`,
            Accept: "application/vnd.github+json"
          }
        });
        if (!res.ok) throw new Error(`GitHub HTTP ${res.status}`);
        const json = await res.json();
        const fileObj = json?.files?.[GIST_FILENAME];
        const rawContent = fileObj?.content || "{}";
        const remoteData = JSON.parse(rawContent);
        this.isSyncing = false;
        this.lastCloudSyncedAt = new Date().toISOString();
        this.emitStatus();
        return { ok: true, data: remoteData };
      }

      const sep = baseUrl.includes("?") ? "&" : "?";
      const ts = Date.now();
      const url = cfg.mode === "gas"
        ? `${baseUrl}${sep}action=load&token=${encodeURIComponent(cfg.syncKey || "")}&_ts=${ts}`
        : `${baseUrl}${sep}_ts=${ts}`;

      res = await fetch(url, {
        method: "GET",
        cache: "no-store",
        headers: cfg.mode === "cloudflare" && cfg.syncKey ? { "X-Sync-Key": cfg.syncKey } : undefined
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (json && json.ok === false) throw new Error(json.error || "雲端讀取失敗");
      const remoteData = json?.data !== undefined ? json.data : json;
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
    const isFb = this.isFirebaseActive(payload);
    const hasCloud = this.hasCloudConfigured(payload);
    if (this.isSyncing) {
      return { dot: "dot-syncing", text: "🔄 正在跨裝置雲端雙向同步...", meta: this.lastReason || "同步中" };
    }
    if (!hasCloud) {
      return {
        dot: "dot-local",
        text: "⚠️ 僅存本機｜點此登入 Google 帳號同步",
        meta: "手機／平板自動互通 ▸"
      };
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
        text: isFb
          ? `☁️ Google 帳號雲端已同步 ${formatTimeHMS(this.lastCloudSyncedAt)}`
          : `☁️ 跨裝置雲端已同步 ${formatTimeHMS(this.lastCloudSyncedAt)}`,
        meta: "手機／平板即時互通 ▸"
      };
    }
    return {
      dot: "dot-local",
      text: `💾 本機已存檔 ${formatTimeHMS(this.lastLocalSavedAt)}（待上傳雲端）`,
      meta: "即將自動同步"
    };
  }

  emitStatus() {
    if (typeof this.onStatusChange === "function") {
      this.onStatusChange(this.getStatusSnapshot());
    }
  }
}
