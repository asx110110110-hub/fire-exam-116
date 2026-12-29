export const EXAM_DATES = {
  regStart: [2027, 2, 9],  // 116/03/09 (month 0-indexed)
  regEnd: [2027, 2, 18],   // 116/03/18
  examDate: [2027, 5, 12], // 116/06/12
  phyDate: [2027, 9, 9]    // 116/10/09
};

export const SUBJECT_CONFIG = [
  {
    id: "fire_law",
    name: "消防與災害防救法規概要",
    short: "消防法規",
    icon: "📜",
    fullTargetQ: 400,
    defaultTarget: 74,
    mcqWeight: 0.5,
    essayWeight: 0.5,
    examFormat: "測驗50分(25題)＋申論50分(2題)"
  },
  {
    id: "fire_sci",
    name: "火災學概要",
    short: "火災學",
    icon: "🔥",
    fullTargetQ: 350,
    defaultTarget: 70,
    mcqWeight: 0.5,
    essayWeight: 0.5,
    examFormat: "測驗50分(25題)＋申論50分(2題)"
  },
  {
    id: "phys_chem",
    name: "普通物理學概要與普通化學概要",
    short: "物理化學",
    icon: "⚗️",
    fullTargetQ: 300,
    defaultTarget: 48,
    mcqWeight: 1.0,
    essayWeight: 0.0,
    examFormat: "全測驗100分(40題)"
  },
  {
    id: "law_eng",
    name: "法學知識與英文",
    short: "法學英文",
    icon: "⚖️",
    fullTargetQ: 300,
    defaultTarget: 56,
    mcqWeight: 1.0,
    essayWeight: 0.0,
    examFormat: "全測驗100分(50題：法緒憲法＋英文)"
  },
  {
    id: "chinese",
    name: "國文（作文與測驗）",
    short: "國文",
    icon: "✍️",
    fullTargetQ: 150,
    defaultTarget: 58,
    mcqWeight: 0.2,
    essayWeight: 0.8,
    examFormat: "測驗20分(10題)＋作文80分(2題)"
  }
];

export const BLUEPRINT_15 = [
  { id: "bp1", subj: "消防法規", title: "消防法：防火管理與檢修申報", coachId: "ch1" },
  { id: "bp2", subj: "消防法規", title: "消防法：防焰物品、住警器與認可", coachId: "ch2" },
  { id: "bp3", subj: "消防法規", title: "消防法：搶救、退避權與工廠資訊權", coachId: "ch3" },
  { id: "bp4", subj: "消防法規", title: "消防法：火調、刑責、職安與吹哨", coachId: "ch4" },
  { id: "bp5", subj: "消防法規", title: "災害防救法（含114/05最新修正）", coachId: "ch7" },
  { id: "bp6", subj: "消防法規", title: "公共危險物品與可燃性高壓氣體管理", coachId: "ch8" },
  { id: "bp7", subj: "消防法規", title: "緊急醫療救護法與緊急救護辦法（佔35%）", coachId: "ch9" },
  { id: "bp8", subj: "火災學", title: "燃燒四面體、閃燃、複燃與沸溢", coachId: "ch5" },
  { id: "bp9", subj: "火災學", title: "火災分類、熱傳遞與煙囪效應", coachId: "ch6" },
  { id: "bp10", subj: "火災學", title: "電氣火災、化學自燃、爆炸與滅火藥劑", coachId: "ch10" },
  { id: "bp11", subj: "物理化學", title: "物理核心：力學、流體、熱力與電學", coachId: "ch11" },
  { id: "bp12", subj: "物理化學", title: "化學核心：計量、酸鹼、氧化還原與救災", coachId: "ch12" },
  { id: "bp13", subj: "法學英文", title: "憲法核心、大法官釋字與法學緒論", coachId: "ch13" },
  { id: "bp14", subj: "法學英文", title: "警消高頻單字、克漏字文法與閱讀攻略", coachId: "ch14" },
  { id: "bp15", subj: "國文", title: "作文結構模板(佔80%)、佳句與應用文", coachId: "ch15" }
];

export const FINE_MATCH_PAIRS = [
  { id: "m1", act: "破壞火災現場 / 拒絕火調 (§43)", fine: "6千～10萬元" },
  { id: "m2", act: "謊報火警 / 亂打119 (§36)", fine: "1萬～5萬元" },
  { id: "m3", act: "營業場所未維護設備/防焰 (§37)", fine: "2萬～30萬元" },
  { id: "m4", act: "工廠未提供平面配置圖 (§43-1)", fine: "5萬～300萬元" },
  { id: "m5", act: "化倉未派專人現場協助 (§43-1)", fine: "50萬～1,000萬元" },
  { id: "m6", act: "不實檢修報告 (§38③)", fine: "2萬～10萬元" },
  { id: "m7", act: "未設危害風險標示板 (§43-1④)", fine: "2萬～150萬元" },
  { id: "m8", act: "未提供化學品資訊平面圖 (§43-1②)", fine: "10萬～500萬元" }
];

export const GITHUB_ACTION_YAML = [
  "name: Monthly Law Verification (FireExam 116)",
  "on:",
  "  schedule:",
  "    - cron: '0 0 1 * *'  # 每月1日0時自動執行(免費)",
  "  workflow_dispatch:",
  "jobs:",
  "  check-laws:",
  "    runs-on: ubuntu-latest",
  "    steps:",
  "      - uses: actions/checkout@v4",
  "      - uses: actions/setup-node@v4",
  "        with: { node-version: '20' }",
  "      - name: Fetch MOJ OpenData & Verify PCODEs",
  "        run: node scripts/verify_bank.mjs"
].join("\n");
