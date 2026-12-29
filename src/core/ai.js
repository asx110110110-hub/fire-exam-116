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

export async function gradeEssayWithGemini(apiKey, topic, draftText) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const maxScore = topic.maxScore || 25;
  const blocksSummary = topic.blocks.map((b, i) => `${i + 1}. ${b.title}: ${b.key}`).join("\n");

  const prompt = [
    `你是台灣 116 年四等消防警察特考閱卷委員。請以滿分 ${maxScore} 分嚴格且具建設性地批改以下考生作答。`,
    `【考科】${topic.subject}`,
    `【題目】${topic.prompt}`,
    `【標準得分要件】\n${blocksSummary}`,
    `【考生作答】\n${draftText}`,
    `請以純 JSON 回覆（不要 markdown 圍欄），格式：{"score": 整數(0-${maxScore}), "feedback": "120字內具體評語，指出拿分點與漏寫的關鍵條號或要件"}`
  ].join("\n\n");

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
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
    source: "gemini"
  };
}

export function gradeEssayLocally(topic, draftText, checkedBlocks) {
  const maxScore = topic.maxScore || 25;
  const totalBlocks = topic.blocks.length || 1;
  const hitBlocks = topic.blocks.filter((_, i) => checkedBlocks[i]).length;
  const textLen = draftText.trim().length;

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

  const missing = topic.blocks
    .filter((_, i) => !checkedBlocks[i])
    .map((b) => b.title.split("｜")[1] || b.title);

  const lenHint = textLen < targetLen * 0.6
    ? `（目前 ${textLen} 字，國考實戰建議寫滿 ${targetLen} 字以上以避免篇幅扣分）`
    : `（篇幅 ${textLen} 字達考場水準）`;

  let feedback = "";
  if (ratio >= 0.76) {
    feedback = `🟢 架構完整、條號與法定要件精準，已達國考高分水準！${lenHint}`;
  } else if (ratio >= 0.55) {
    feedback = `🟡 大方向正確，補齊漏寫積木（${missing.join("、") || "條號細節與論述深度"}）可再衝高分！${lenHint}`;
  } else {
    feedback = `🔴 建議先對照下方完整擬答背熟積木（尚缺：${missing.join("、") || "關鍵要件"}），再計時重寫！${lenHint}`;
  }

  return { score, feedback, source: "local" };
}

