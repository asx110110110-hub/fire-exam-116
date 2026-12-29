import { formatAcceptedAnswers, isCorrectAnswer } from "./utils.js";

export function buildLocalMnemonic(q, style, chosenOpt) {
  const m = q.mnemonic || {
    rhyme: q.card_explanation.one_liner,
    triggers: ["核心重點"],
    blindspot: "請對照現行母法原文。",
    note: ""
  };
  const ansText = q.options[q.current_valid_answer];
  const ansLabel = formatAcceptedAnswers(q);
  let styledRhyme = m.rhyme;

  if (style === "scene") {
    styledRhyme = `🎬 想像火場畫面：遇到「${m.triggers[0] || "本題情境"}」，現場指揮官立刻大喊「${ansText}」！`;
  } else if (style === "num") {
    styledRhyme = `🔢 關鍵拆解：抓緊【${m.triggers.join(" ＋ ") || "關鍵字"}】→ 直接鎖定正解 ${ansLabel} ${ansText}`;
  } else if (style === "fast") {
    styledRhyme = `⚡ 3秒秒殺訣：看到題幹出現「${m.triggers[0] || "題眼"}」，直接秒選「${ansText}」！`;
  }

  const blindspot =
    chosenOpt && !isCorrectAnswer(q, chosenOpt)
      ? `你剛剛誤選 (${chosenOpt})：${q.card_explanation.option_lights[chosenOpt] || "非現行正解"}。👉 ${m.blindspot}`
      : m.blindspot;

  return {
    rhyme: styledRhyme,
    triggers: m.triggers || [],
    blindspot,
    note: m.note || ""
  };
}

export async function gradeEssayWithGemini(apiKey, topic, draftText = "", photoObj = null) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const maxScore = topic.maxScore || 25;
  const blocksSummary = (topic.blocks || []).map((b, i) => `${i + 1}. ${b.title}: ${b.key}`).join("\n");
  const trimmedDraft = String(draftText || "").trim();
  const hasPhoto = Boolean(photoObj && photoObj.base64);

  const answerSection = hasPhoto
    ? (trimmedDraft
        ? `【考生文字草稿】\n${trimmedDraft}\n\n【附加手寫申論紙照片】請先仔細辨識附圖中的繁體中文手寫作答內容，並綜合上述文字草稿一併評分。`
        : `【考生手寫申論紙照片】考生已直接拍照上傳手寫答案卷（如附圖）。請先仔細辨識附圖中的所有繁體中文手寫文字、條號、計算式與排版結構，再依考選部閱卷標準嚴格評分。`)
    : `【考生文字作答】\n${trimmedDraft}`;

  const prompt = [
    `你是中華民國 116 年公務人員特種考試一般警察人員四等（消防警察）資深閱卷委員。請以滿分 ${maxScore} 分、依現行最新修法（含 113/11/29 消防法、113/01/22 細則、113/07/16 公危管理辦法、114/05/28 災防法、114/01/01 EMT管理辦法）嚴格且具建設性地批改以下考生作答。`,
    `【考科】${topic.subject}`,
    `【題目】${topic.prompt}`,
    `【標準得分要件】\n${blocksSummary}`,
    answerSection,
    `請以純 JSON 回覆（不要 markdown 圍欄），格式如下：`,
    `{"score": 整數(0-${maxScore}), "feedback": "120字內總評（若含手寫照片，簡述字跡可讀性與卷面架構）", "strengths": ["得分亮點1", "得分亮點2"], "missing": ["漏寫的關鍵條號、罰則數字、公式或要件1", "遺漏點2"], "rewriteTip": "60字內最直接的衝分改寫建議"}`
  ].join("\n\n");

  const parts = [{ text: prompt }];
  if (hasPhoto) {
    parts.push({
      inline_data: {
        mime_type: photoObj.mimeType || "image/jpeg",
        data: photoObj.base64
      }
    });
  }

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts }],
      generationConfig: { temperature: 0.2 }
    })
  });

  if (!res.ok) throw new Error(`Gemini API HTTP ${res.status}`);
  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("無法解析 AI 批改格式");
  const parsed = JSON.parse(jsonMatch[0]);
  return {
    score: Math.max(0, Math.min(maxScore, Math.round(Number(parsed.score) || 0))),
    feedback: String(parsed.feedback || "AI 批改完成。"),
    strengths: Array.isArray(parsed.strengths) ? parsed.strengths.map(String).filter(Boolean).slice(0, 4) : [],
    missing: Array.isArray(parsed.missing) ? parsed.missing.map(String).filter(Boolean).slice(0, 4) : [],
    rewriteTip: parsed.rewriteTip ? String(parsed.rewriteTip) : "",
    usedPhoto: hasPhoto,
    source: "gemini"
  };
}

export function gradeEssayLocally(topic, draftText, checkedBlocks) {
  const maxScore = topic.maxScore || 25;
  const totalBlocks = (topic.blocks || []).length || 1;
  const hitList = (topic.blocks || []).filter((_, i) => checkedBlocks[i]);
  const hitBlocks = hitList.length;
  const textLen = (draftText || "").trim().length;

  // Realistic MOEX grading word-count benchmarks to avoid inflated self-check scores
  const targetLen = topic.subjectId === "chinese"
    ? (maxScore <= 25 ? 320 : 900)
    : 500;
  const lenRatio = Math.min(1, textLen / targetLen);

  // Without written text, checkboxes alone cannot exceed 50% of realistic exam score
  const blockWeight = textLen >= targetLen * 0.4 ? 0.62 : 0.48;
  const lenWeight = 1 - blockWeight;
  // Cap local self-grade at 88% (realistic top exam band for 25-pt essay is ~20-22)
  const capScore = Math.round(maxScore * 0.88);
  const rawScore = Math.round(maxScore * ((hitBlocks / totalBlocks) * blockWeight + lenRatio * lenWeight));
  const score = Math.max(1, Math.min(capScore, rawScore));
  const ratio = score / maxScore;

  const strengths = hitList.map((b) => `已涵蓋：${b.title.split("｜")[1] || b.title}`);
  const missing = (topic.blocks || [])
    .filter((_, i) => !checkedBlocks[i])
    .map((b) => b.title.split("｜")[1] || b.title);

  const lenHint = textLen < targetLen * 0.6
    ? `目前 ${textLen} 字（國考實戰建議寫滿 ${targetLen} 字以上以避免篇幅扣分）`
    : `篇幅 ${textLen} 字達考場水準`;

  let feedback = "";
  if (ratio >= 0.76) {
    feedback = `🟢 架構完整、條號與法定要件精準，已達國考高分水準！（${lenHint}）`;
  } else if (ratio >= 0.55) {
    feedback = `🟡 大方向正確，補齊漏寫積木即可再衝高分！（${lenHint}）`;
  } else {
    feedback = `🔴 建議先對照下方「國考高分格式擬答」背熟積木，再計時手寫或打字重練！（${lenHint}）`;
  }

  const rewriteTip = missing.length > 0
    ? `優先補寫「${missing[0]}」，並善用壹、貳、參列點與完整條號拉高閱卷印象分。`
    : textLen < targetLen * 0.7
      ? `積木已齊全，建議擴充實務說明或條文要件字數至 ${targetLen} 字以上。`
      : "可拍照上傳手寫答案卷，用免費 Gemini AI 做逐行閱卷檢查！";

  return { score, feedback, strengths, missing, rewriteTip, usedPhoto: false, source: "local" };
}
