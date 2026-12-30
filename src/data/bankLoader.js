import { BUILTIN_QUESTIONS } from "./questions.js";
import { ESSAY_TOPICS } from "./essays.js";

export const PAST_EXAM_FILES = [
  "./src/data/past_exams/fire_law.json",
  "./src/data/past_exams/fire_law_116_drill.json",
  "./src/data/past_exams/fire_law_116_mastery.json",
  "./src/data/past_exams/fire_sci.json",
  "./src/data/past_exams/fire_sci_116_drill.json",
  "./src/data/past_exams/fire_sci_116_mastery.json",
  "./src/data/past_exams/phys_chem.json",
  "./src/data/past_exams/law_eng_113_115.json",
  "./src/data/past_exams/law_eng_111_112.json",
  "./src/data/past_exams/chinese.json"
];

export const PAST_ESSAY_FILES = [
  "./src/data/past_exams/essays_fire_law.json",
  "./src/data/past_exams/essays_fire_sci.json",
  "./src/data/past_exams/essays_chinese.json"
];

let loadedPastQuestions = [];
let loadedPastEssays = [];
let bankLoadPromise = null;

function normalizeQuestion(item) {
  const ans = String(item.current_valid_answer || item.official_original_answer || "A").trim().toUpperCase();
  const orig = String(item.official_original_answer || ans).trim().toUpperCase();
  const note = item.amendment_note || "";
  const oneLiner =
    item.card_explanation?.one_liner ||
    (item.legal_status === "OUT_OF_SCOPE_116"
      ? `🚫 ${note || "113年起四等外軌已移出此法規範圍，系統預設自動隱藏。"}`
      : item.legal_status === "AMENDED_ANS_CHANGED"
        ? `⚠️ 舊題新解：當年考選部答案 (${orig}) 已因修法變動，現行正解為 (${ans})。${note}`
        : `考選部 ${item.exam_year} 年正式公告解答為 (${ans})。${note}`);

  const acceptedAnswers = Array.isArray(item.accepted_answers) && item.accepted_answers.length > 0
    ? item.accepted_answers.map((x) => String(x).trim().toUpperCase())
    : [ans];

  const defaultLights = {
    A: acceptedAnswers.includes("A") ? "🟢 正解。" : "🔴 非正確選項。",
    B: acceptedAnswers.includes("B") ? "🟢 正解。" : "🔴 非正確選項。",
    C: acceptedAnswers.includes("C") ? "🟢 正解。" : "🔴 非正確選項。",
    D: acceptedAnswers.includes("D") ? "🟢 正解。" : "🔴 非正確選項。"
  };

  const yr = Number(item.exam_year) || 115;

  return {
    q_id: item.q_id,
    chapterId: item.chapterId || null,
    subject: item.subject,
    exam_year: yr,
    q_num: Number(item.q_num) || 0,
    prediction_tier: item.prediction_tier || (yr >= 114 ? "A" : "B"),
    legal_status: item.legal_status || "VALID",
    calc_level: item.calc_level || "CONCEPT_ZERO_FORMULA",
    law_ref_ids: Array.isArray(item.law_ref_ids) ? item.law_ref_ids : [],
    exam_tags: Array.isArray(item.exam_tags) ? item.exam_tags : [],
    anim_id: item.anim_id || null,
    stem: item.stem,
    options: item.options || { A: "", B: "", C: "", D: "" },
    official_original_answer: orig,
    current_valid_answer: ans,
    accepted_answers: acceptedAnswers,
    amendment_note: note,
    figure_svg: item.figure_svg || null,
    figure_caption: item.figure_caption || "",
    card_explanation: {
      one_liner: oneLiner,
      option_lights: item.card_explanation?.option_lights || defaultLights
    },
    mnemonic: item.mnemonic || {
      rhyme: oneLiner,
      triggers: [item.subject.slice(0, 6), yr === 116 ? "116精編預測題" : `${yr}年考選部真題`],
      blindspot: note || "請比對題幹關鍵字與正確選項敘述，答錯可加入口袋卡反覆記憶。",
      note
    },
    is_past_exam: yr <= 115
  };
}

export async function loadPastExamBanks() {
  if (bankLoadPromise) return bankLoadPromise;
  bankLoadPromise = (async () => {
    const qArrays = await Promise.all(
      PAST_EXAM_FILES.map(async (url) => {
        try {
          const res = await fetch(url);
          if (!res.ok) return [];
          const data = await res.json();
          return Array.isArray(data) ? data.map(normalizeQuestion) : [];
        } catch (_) {
          return [];
        }
      })
    );
    loadedPastQuestions = qArrays.flat();

    const eArrays = await Promise.all(
      PAST_ESSAY_FILES.map(async (url) => {
        try {
          const res = await fetch(url);
          if (!res.ok) return [];
          const data = await res.json();
          return Array.isArray(data) ? data : [];
        } catch (_) {
          return [];
        }
      })
    );
    loadedPastEssays = eArrays.flat();

    return {
      pastQuestions: loadedPastQuestions,
      pastEssays: loadedPastEssays
    };
  })();
  return bankLoadPromise;
}

export function getCombinedQuestions(customQuestions = []) {
  const seen = new Set();
  const out = [];

  for (const q of BUILTIN_QUESTIONS) {
    if (q && q.q_id && !seen.has(q.q_id)) {
      seen.add(q.q_id);
      out.push(q);
    }
  }

  for (const q of loadedPastQuestions) {
    if (!q || !q.q_id) continue;
    const finalId = seen.has(q.q_id) ? `${q.q_id}-M` : q.q_id;
    seen.add(finalId);
    out.push(finalId === q.q_id ? q : { ...q, q_id: finalId });
  }

  for (const q of customQuestions || []) {
    if (q && q.q_id && !seen.has(q.q_id)) {
      seen.add(q.q_id);
      out.push(q);
    }
  }

  return out;
}

export function getCombinedEssays() {
  const seen = new Set();
  const out = [];
  for (const e of [...ESSAY_TOPICS, ...loadedPastEssays]) {
    if (e && e.id && !seen.has(e.id)) {
      seen.add(e.id);
      out.push(e);
    }
  }
  return out;
}
