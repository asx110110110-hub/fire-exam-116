const CIRCLED_NUMS = { "①": "1", "②": "2", "③": "3", "④": "4", "⑤": "5", "⑥": "6", "⑦": "7", "⑧": "8" };

function escapeHtmlLocal(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Convert compact legal shorthand like "§12/§17①", "§30①(2)", "§37~38", "§40①②"
 * into clear, eye-friendly Traditional Chinese ("第12條、第17條第1項", "第30條第1項第2款", etc.).
 */
export function formatLawReadable(raw) {
  let s = String(raw ?? "");
  // 1. Ranges like §37~38, §41–§52, §25-1~§25-9 (keep ASCII "-" strictly for sub-articles like §73-1!)
  s = s.replace(/§\s*(\d+(?:-\d+)?)\s*[~～–—]\s*§?\s*(\d+(?:-\d+)?)/g, "第$1～$2條");
  // 2. Article + multiple circled paragraphs + optional clause e.g. §30①(2) or §40①②
  s = s.replace(/§\s*(\d+(?:-\d+)?)([①②③④⑤⑥⑦⑧]+)(?:\((\d+)\))?/g, (_, art, cirs, clause) => {
    const nums = [...cirs].map((c) => CIRCLED_NUMS[c] || c).join("、");
    return clause ? `第${art}條第${nums}項第${clause}款` : `第${art}條第${nums}項`;
  });
  // 3. Standalone article e.g. §12 or §43-1 or §73-1
  s = s.replace(/§\s*(\d+(?:-\d+)?)/g, "第$1條");
  // 4. Clean slash between adjacent articles: "第12條/第17條" -> "第12條、第17條"
  s = s.replace(/(第\d+(?:-\d+)?條(?:第[1-8、]+項)?(?:第\d+款)?)\s*\/\s*(?=第\d+)/g, "$1、");
  return s;
}

/**
 * Format dense law fullText into clean readable HTML lines with clear spacing.
 */
export function formatLawParagraphsHtml(raw) {
  const clean = formatLawReadable(raw).trim();
  if (!clean) return "";
  const broken = clean
    .replace(/\s*(第[2-9]項[：:])/g, "\n$1")
    .replace(/([。；])\s*(第\d+(?:-\d+)?條[：:])/g, "$1\n$2")
    .replace(/([。；：])\s*([一二三四五六七八九十]+、)/g, "$1\n$2")
    .replace(/([：；。])\s*([①②③④⑤⑥⑦⑧])/g, "$1\n$2 ");
  const lines = broken.split(/\n+/).map((x) => x.trim()).filter(Boolean);
  if (lines.length <= 1) return escapeHtmlLocal(clean);
  return lines.map((line) => `<div class="law-line">${escapeHtmlLocal(line)}</div>`).join("");
}
