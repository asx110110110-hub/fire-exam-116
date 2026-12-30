import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  runTransaction,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const COLLECTION = "studyProgress";
const MAX_PAYLOAD_BYTES = 740_000;

export const OperationType = Object.freeze({
  CREATE: "create",
  UPDATE: "update",
  DELETE: "delete",
  LIST: "list",
  GET: "get",
  WRITE: "write"
});

let app = null;
let db = null;
let auth = null;
let initPromise = null;

export async function ensureFirebaseInitialized() {
  if (app && db && auth) return { app, db, auth };
  if (initPromise) return initPromise;
  initPromise = (async () => {
    const cfgUrl = new URL("../../firebase-applet-config.json", import.meta.url);
    const res = await fetch(cfgUrl, { cache: "no-cache" });
    if (!res.ok) throw new Error(`無法載入雲端設定（HTTP ${res.status}）`);
    const firebaseConfig = await res.json();
    app = initializeApp(firebaseConfig);
    db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
    auth = getAuth(app);
    return { app, db, auth };
  })();
  try {
    return await initPromise;
  } catch (err) {
    initPromise = null;
    throw err;
  }
}

export function handleFirestoreError(error, operationType, path) {
  const u = auth?.currentUser || null;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid || null,
      email: u?.email || null,
      emailVerified: u?.emailVerified ?? null,
      isAnonymous: u?.isAnonymous ?? null,
      tenantId: u?.tenantId || null,
      providerInfo: (u?.providerData || []).map((p) => ({
        providerId: p.providerId || null,
        email: p.email || null
      }))
    }
  };
  const serialized = JSON.stringify(errInfo);
  console.error("Firestore Error: ", serialized);
  throw new Error(serialized);
}

export function getStandaloneAppUrl() {
  if (typeof window === "undefined") return "";
  const url = new URL(window.location.href);
  if (url.hostname === "127.0.0.1") {
    url.hostname = "localhost";
  }
  return url.toString();
}

export function isEmbeddedWebview() {
  try {
    return typeof window !== "undefined" && window.self !== window.top;
  } catch {
    return true;
  }
}

export function isPopupFallbackError(err) {
  const code = String(err?.code || "");
  return (
    code === "auth/popup-blocked" ||
    code === "auth/popup-closed-by-user" ||
    code === "auth/cancelled-popup-request" ||
    code === "auth/unauthorized-domain"
  );
}

export function getCurrentUser() {
  return auth?.currentUser || null;
}

export function formatUserSummary(user) {
  if (!user) return null;
  return {
    uid: user.uid,
    email: user.email || "",
    displayName: user.displayName || "",
    photoURL: user.photoURL || ""
  };
}

export async function subscribeAuthState(callback) {
  const { auth: authInst } = await ensureFirebaseInitialized();
  return onAuthStateChanged(authInst, (user) => {
    callback(formatUserSummary(user));
  });
}

export async function signInWithGoogleAccount() {
  if (typeof window !== "undefined") {
    const standaloneUrl = new URL(window.location.href);
    if (standaloneUrl.hostname === "127.0.0.1") {
      standaloneUrl.hostname = "localhost";
      window.location.replace(standaloneUrl.toString());
      return { ok: false, redirected: true };
    }
  }

  try {
    const { auth: authInst } = await ensureFirebaseInitialized();
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    const cred = await signInWithPopup(authInst, provider);
    return {
      ok: true,
      user: formatUserSummary(cred.user)
    };
  } catch (err) {
    return {
      ok: false,
      code: String(err?.code || ""),
      needsExternalBrowser: isEmbeddedWebview() || isPopupFallbackError(err),
      standaloneUrl: getStandaloneAppUrl(),
      error: err?.message || "Google 登入失敗"
    };
  }
}

export async function signOutGoogleAccount() {
  const { auth: authInst } = await ensureFirebaseInitialized();
  await signOut(authInst);
}

function getUtf8Length(str) {
  return new TextEncoder().encode(str).length;
}

function parseDocPayload(snapData) {
  if (!snapData || typeof snapData !== "object") return null;
  if (typeof snapData.payloadJson !== "string" || !snapData.payloadJson.trim()) return null;
  try {
    const parsed = JSON.parse(snapData.payloadJson);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function buildProgressDoc(uid, sanitizedState, createdAtVal) {
  const payloadJson = JSON.stringify(sanitizedState);
  if (getUtf8Length(payloadJson) > MAX_PAYLOAD_BYTES) {
    throw new Error("存檔資料超過雲端單筆上限（740 KB），請匯出 JSON 備份");
  }
  const answeredCount = Object.keys(sanitizedState.answeredMap || {}).length;
  const rawUpdated = typeof sanitizedState.updatedAt === "string" && sanitizedState.updatedAt.trim().length >= 10
    ? sanitizedState.updatedAt.trim()
    : new Date().toISOString();
  return {
    ownerId: uid,
    schemaVersion: 4,
    revision: Math.max(0, Math.min(100_000_000, Math.trunc(Number(sanitizedState.revision) || 0))),
    xp: Math.max(0, Math.min(10_000_000, Math.trunc(Number(sanitizedState.xp) || 0))),
    answeredCount: Math.max(0, Math.min(100_000, Math.trunc(answeredCount))),
    payloadJson,
    clientUpdatedAt: rawUpdated.slice(0, 40),
    createdAt: createdAtVal || serverTimestamp(),
    updatedAt: serverTimestamp()
  };
}

export async function readCloudProgress() {
  const { auth: authInst, db: dbInst } = await ensureFirebaseInitialized();
  const user = authInst.currentUser;
  if (!user) return { ok: false, error: "尚未登入 Google 帳號" };
  const docPath = `${COLLECTION}/${user.uid}`;
  try {
    const snap = await getDoc(doc(dbInst, COLLECTION, user.uid));
    if (!snap.exists()) {
      return { ok: true, data: null };
    }
    return { ok: true, data: parseDocPayload(snap.data()) };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.toLowerCase().includes("missing or insufficient permissions")) {
      handleFirestoreError(err, OperationType.GET, docPath);
    }
    return { ok: false, error: msg };
  }
}

export async function writeCloudProgress(sanitizedState, { forceOverwrite = false, mergeFn = null } = {}) {
  const { auth: authInst, db: dbInst } = await ensureFirebaseInitialized();
  const user = authInst.currentUser;
  if (!user) return { ok: false, error: "尚未登入 Google 帳號" };
  const uid = user.uid;
  const ref = doc(dbInst, COLLECTION, uid);
  const docPath = `${COLLECTION}/${uid}`;

  try {
    let finalMerged = sanitizedState;
    await runTransaction(dbInst, async (tx) => {
      const snap = await tx.get(ref);
      let createdAtVal = serverTimestamp();
      if (snap.exists()) {
        const existingDoc = snap.data();
        createdAtVal = existingDoc.createdAt || serverTimestamp();
        if (!forceOverwrite && typeof mergeFn === "function") {
          const existingPayload = parseDocPayload(existingDoc);
          if (existingPayload) {
            finalMerged = mergeFn(existingPayload, sanitizedState);
          }
        }
      }
      const nextDoc = buildProgressDoc(uid, finalMerged, createdAtVal);
      tx.set(ref, nextDoc);
    });
    return { ok: true, data: finalMerged };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.toLowerCase().includes("missing or insufficient permissions")) {
      handleFirestoreError(err, OperationType.WRITE, docPath);
    }
    return { ok: false, error: msg };
  }
}

export async function subscribeCloudProgress(onRemoteData, onError) {
  const { auth: authInst, db: dbInst } = await ensureFirebaseInitialized();
  const user = authInst.currentUser;
  if (!user) return () => {};
  const docPath = `${COLLECTION}/${user.uid}`;
  const ref = doc(dbInst, COLLECTION, user.uid);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) return;
      if (snap.metadata?.hasPendingWrites) return;
      const parsed = parseDocPayload(snap.data());
      if (parsed) onRemoteData(parsed);
    },
    (err) => {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.toLowerCase().includes("missing or insufficient permissions")) {
        try {
          handleFirestoreError(err, OperationType.GET, docPath);
        } catch (wrapped) {
          onError?.(wrapped);
          return;
        }
      }
      onError?.(err);
    }
  );
}
