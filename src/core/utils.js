export function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatMMSS(sec) {
  const safe = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
}

export function formatTimeHMS(isoOrMs) {
  if (!isoOrMs) return "--:--:--";
  const d = new Date(isoOrMs);
  if (Number.isNaN(d.getTime())) return "--:--:--";
  return d.toLocaleTimeString("zh-TW", { hour12: false });
}

export function formatDateTimeShort(isoOrMs) {
  if (!isoOrMs) return "尚無紀錄";
  const d = new Date(isoOrMs);
  if (Number.isNaN(d.getTime())) return "尚無紀錄";
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  return `${mm}/${dd} ${hh}:${mi}:${ss}`;
}

export function getTodayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

let toastTimer = null;
export function showToast(msg, isWarn = false) {
  const root = document.getElementById("toast-root");
  if (!root) return;
  if (toastTimer) clearTimeout(toastTimer);
  root.innerHTML = `<div class="toast ${isWarn ? "toast-warn" : ""}">${escapeHtml(msg)}</div>`;
  toastTimer = setTimeout(() => {
    if (root) root.innerHTML = "";
  }, 2800);
}

export async function copyTextSafe(text, successMsg = "✅ 已複製到剪貼簿！") {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
      return true;
    }
  } catch (_) {
    // fallback below
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-9999px";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    if (ok) {
      showToast(successMsg);
      return true;
    }
  } catch (_) {
    // ignore
  }
  showToast("⚠️ 無法自動複製，請手動全選文字框複製", true);
  return false;
}

export function downloadJsonFile(filename, dataObj) {
  const json = typeof dataObj === "string" ? dataObj : JSON.stringify(dataObj, null, 2);
  const blob = new Blob([json], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getAcceptedAnswers(q) {
  if (!q) return [];
  if (Array.isArray(q.accepted_answers) && q.accepted_answers.length > 0) {
    return q.accepted_answers.map((x) => String(x).trim().toUpperCase());
  }
  return [String(q.current_valid_answer || q.official_original_answer || "A").trim().toUpperCase()];
}

export function isCorrectAnswer(q, chosen) {
  if (!chosen) return false;
  const pick = String(chosen).trim().toUpperCase();
  return getAcceptedAnswers(q).includes(pick);
}

export function formatAcceptedAnswers(q) {
  const list = getAcceptedAnswers(q);
  if (list.length <= 1) return `(${list[0] || "A"})`;
  return `(${list.join(" 或 ")} 均給分)`;
}

export { formatLawParagraphsHtml, formatLawReadable } from "./lawFormat.js";

