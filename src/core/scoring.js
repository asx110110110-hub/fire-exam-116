import { BLUEPRINT_15, EXAM_DATES, SUBJECT_CONFIG } from "../data/config.js";
import { ESSAY_TOPICS } from "../data/essays.js";
import { getTodayKey } from "./utils.js";

export function getRankInfo(xp) {
  if (xp >= 1500) return { title: "分隊長", lv: 5, next: 3000 };
  if (xp >= 800) return { title: "小隊長", lv: 4, next: 1500 };
  if (xp >= 400) return { title: "資深消防員", lv: 3, next: 800 };
  if (xp >= 150) return { title: "正式消防員", lv: 2, next: 400 };
  return { title: "見習消防員", lv: 1, next: 150 };
}

export function getDualCountdowns() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const regStart = new Date(...EXAM_DATES.regStart);
  const regEnd = new Date(...EXAM_DATES.regEnd);
  const examDate = new Date(...EXAM_DATES.examDate);
  const phyDate = new Date(...EXAM_DATES.phyDate);
  const dayMs = 86_400_000;

  const examDays = Math.max(0, Math.ceil((examDate - today) / dayMs));
  const phyDays = Math.max(0, Math.ceil((phyDate - today) / dayMs));
  let regStatus = "before";
  let regDays = 0;

  if (today < regStart) {
    regStatus = "before";
    regDays = Math.ceil((regStart - today) / dayMs);
  } else if (today <= regEnd) {
    regStatus = "open";
    regDays = Math.ceil((regEnd - today) / dayMs) + 1;
  } else {
    regStatus = "closed";
  }

  return { regStatus, regDays, examDays, phyDays };
}

export function computeProgressMetrics(state, allQuestions, allChapters, allEssays = ESSAY_TOPICS) {
  const validQs = allQuestions.filter((q) => q.legal_status !== "OUT_OF_SCOPE_116");

  const perSubject = SUBJECT_CONFIG.map((sc) => {
    const subQs = validQs.filter((q) => q.subject === sc.name);
    let appDone = 0;
    let appCorrect = 0;
    subQs.forEach((q) => {
      const rec = state.answeredMap[q.q_id];
      if (rec) {
        appDone++;
        if (rec.lastCorrect) appCorrect++;
      }
    });

    const paperDone = Number(state.paperCounts[sc.id] || 0);
    const totalDone = appDone + paperDone;
    const pct = Math.min(100, Math.round((totalDone / sc.fullTargetQ) * 100));
    const rawAcc = appDone > 0 ? Math.round((appCorrect / appDone) * 100) : 0;

    // Realistic MCQ score with Bayesian smoothing + coverage confidence
    let mcqEst = 0;
    if (totalDone > 0) {
      const smoothedAcc = appDone > 0
        ? ((appCorrect + 2 * 0.52) / (appDone + 2)) * 100
        : 55;
      const coverage = Math.min(1, totalDone / Math.max(15, sc.fullTargetQ * 0.25));
      mcqEst = Math.min(94, Math.round(smoothedAcc * (0.55 + 0.45 * coverage)));
    }

    // Realistic Essay / Composition score
    let essayEst = 0;
    let essayPracticedCount = 0;
    if (sc.essayWeight > 0) {
      const subEssays = allEssays.filter((t) => t.subjectId === sc.id);
      const gradedRatios = [];
      subEssays.forEach((t) => {
        const d = state.essayDrafts?.[t.id];
        if (d && d.bestScore > 0) {
          essayPracticedCount++;
          gradedRatios.push(Math.min(0.9, d.bestScore / (t.maxScore || 25)));
        }
      });
      if (gradedRatios.length > 0) {
        const avgRatio = gradedRatios.reduce((a, b) => a + b, 0) / gradedRatios.length;
        essayEst = Math.round(avgRatio * 100);
      } else if (totalDone > 0) {
        essayEst = sc.id === "chinese" ? 42 : Math.min(44, Math.round(mcqEst * 0.6));
      }
    }

    const estScore = totalDone === 0 && essayPracticedCount === 0
      ? 0
      : Math.round(mcqEst * sc.mcqWeight + essayEst * sc.essayWeight);

    return {
      ...sc,
      bankCount: subQs.length,
      appDone,
      paperDone,
      totalDone,
      pct,
      acc: rawAcc,
      mcqEst,
      essayEst,
      essayPracticedCount,
      estScore,
      targetScore: Number(state.targetScores[sc.id] ?? sc.defaultTarget),
      remainQ: Math.max(0, sc.fullTargetQ - totalDone)
    };
  });

  const totalTargetQ = perSubject.reduce((a, b) => a + b.fullTargetQ, 0);
  const totalDoneQ = perSubject.reduce((a, b) => a + b.totalDone, 0);
  const overallPct = Math.min(100, Math.round((totalDoneQ / totalTargetQ) * 100));

  const actualAvg = +(perSubject.reduce((a, b) => a + b.estScore, 0) / perSubject.length).toFixed(1);
  const targetAvg = +(perSubject.reduce((a, b) => a + b.targetScore, 0) / perSubject.length).toFixed(1);
  const displayAvg = state.progressGaugeMode === "target" ? targetAvg : actualAvg;
  const hasZeroSubject = perSubject.some(
    (s) => (state.progressGaugeMode === "target" ? s.targetScore : s.estScore) === 0
  );

  const blueprintDoneCount = BLUEPRINT_15.filter((b) => state.blueprintDone[b.id]).length;
  const pastDoneCount = Object.values(state.pastExamDone).filter(Boolean).length;

  // Total coaching cards read across all chapters
  let totalCards = 0;
  let readCards = 0;
  allChapters.forEach((ch) => {
    totalCards += ch.cards.length;
    const p = state.coachProgress[ch.id];
    if (p && Array.isArray(p.cardsRead)) {
      readCards += Math.min(ch.cards.length, p.cardsRead.length);
    }
  });

  const cd = getDualCountdowns();
  const finishDays = Math.max(1, cd.examDays - 28); // Target mastery 1 month before exam
  const remainTotalQ = Math.max(0, totalTargetQ - totalDoneQ);
  const dailyNeeded = Math.max(5, Math.ceil(remainTotalQ / finishDays));
  const dailyCap = Math.round(state.dailyMinutes * 0.7);
  let paceStatus = "ontrack";
  let paceLabel = "⚡ 節奏穩定";
  if (totalDoneQ === 0 && readCards === 0) {
    paceStatus = "behind";
    paceLabel = "🔥 尚未開練";
  } else if (overallPct >= 40 || (totalDoneQ >= 25 && dailyNeeded <= dailyCap * 0.8)) {
    paceStatus = "ahead";
    paceLabel = "🚀 進度超前";
  } else if (dailyNeeded > dailyCap * 1.25) {
    paceStatus = "behind";
    paceLabel = "🔥 需加速補進度";
  }

  const weakest = [...perSubject].sort((a, b) => a.estScore - b.estScore)[0];
  const todayLog = state.studyLogs?.[getTodayKey()] || { answers: 0, cardsRead: 0, essays: 0 };

  return {
    perSubject,
    totalTargetQ,
    totalDoneQ,
    overallPct,
    actualAvg,
    targetAvg,
    displayAvg,
    hasZeroSubject,
    blueprintDone: blueprintDoneCount,
    pastDoneCount,
    totalCards,
    readCards,
    finishDays,
    dailyNeeded,
    paceStatus,
    paceLabel,
    weakest,
    todayLog
  };
}
