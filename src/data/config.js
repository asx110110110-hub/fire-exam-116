export const EXAM_DATES = {
  regStart: [2027, 2, 9],  // 116/03/09 (month 0-indexed)
  regEnd: [2027, 2, 18],   // 116/03/18
  examDate: [2027, 5, 12], // 116/06/12
  phyDate: [2027, 9, 9]    // 116/10/09
};

// 考選部「公務人員特種考試一般警察人員考試規則」第 11 條（113年起適用）：
// 專業科目（消防法規、火災學）各占 35%，合計 70%；普通科目（國文、法英、物化）各占 10%，合計 30%。
export const SUBJECT_CONFIG = [
  {
    id: "fire_law",
    name: "消防與災害防救法規概要",
    short: "消防法規",
    icon: "📜",
    fullTargetQ: 400,
    defaultTarget: 76,
    examWeight: 0.35,
    isCoreWeighted: true,
    mcqWeight: 0.5,
    essayWeight: 0.5,
    examFormat: "加權35%｜測驗50分(25題)＋申論50分(2題)"
  },
  {
    id: "fire_sci",
    name: "火災學概要",
    short: "火災學",
    icon: "🔥",
    fullTargetQ: 350,
    defaultTarget: 72,
    examWeight: 0.35,
    isCoreWeighted: true,
    mcqWeight: 0.5,
    essayWeight: 0.5,
    examFormat: "加權35%｜測驗50分(25題)＋申論50分(2題)"
  },
  {
    id: "phys_chem",
    name: "普通物理學概要與普通化學概要",
    short: "物理化學",
    icon: "⚗️",
    fullTargetQ: 300,
    defaultTarget: 46,
    examWeight: 0.10,
    isCoreWeighted: false,
    mcqWeight: 1.0,
    essayWeight: 0.0,
    examFormat: "加權10%｜全測驗100分(40題)"
  },
  {
    id: "law_eng",
    name: "法學知識與英文",
    short: "法學英文",
    icon: "⚖️",
    fullTargetQ: 300,
    defaultTarget: 54,
    examWeight: 0.10,
    isCoreWeighted: false,
    mcqWeight: 1.0,
    essayWeight: 0.0,
    examFormat: "加權10%｜全測驗100分(50題：法緒憲法＋英文)"
  },
  {
    id: "chinese",
    name: "國文（作文與測驗）",
    short: "國文",
    icon: "✍️",
    fullTargetQ: 150,
    defaultTarget: 56,
    examWeight: 0.10,
    isCoreWeighted: false,
    mcqWeight: 0.2,
    essayWeight: 0.8,
    examFormat: "加權10%｜測驗20分(10題)＋作文80分(2題)"
  }
];

export const SYLLABUS_116_SCOPE = {
  officialRule: "公務人員特種考試一般警察人員考試規則第5條附表二、第11條（113年起適用，116年沿用）",
  weightingFormula: "筆試總成績 ＝ 消防法規×35% ＋ 火災學×35% ＋ 物化×10% ＋ 法英×10% ＋ 國文×10%",
  admissionRule: "111–115 連續五年第一試最低錄取分數均為 50.00 分（任一科 0 分不予錄取）；兩大專業科合計 70%，只要兩科均 72 分即已先拿 50.4 分跨過錄取線！",
  mustStudy: [
    {
      code: "D0120001",
      title: "消防法（含113/11/29最新修正）",
      weight: "約占法規 40%",
      date: "113/11/29 修正・114/06/01 施行",
      notes: "防火管理與防災中心服勤(§13)、檢修申報(§9＋115/02/25檢修辦法)、30倍保安監督人/檢查員(§15-6)、火災資訊權與退避權(§20-1/§21-1/§21-2)、職安專章(§25-1~§25-9)、天價罰則(§35~§43-2)與吹哨獎金。"
    },
    {
      code: "L0020045",
      title: "緊急醫療救護法（＋緊急救護辦法／EMT管理辦法）",
      weight: "約占法規 28%",
      date: "緊醫法102/01/16・EMT辦法113/05/15",
      notes: "119指揮中心8款任務(§12)、救護隊1車7人(§14)、AED與免責條款(§14-1/§14-2)、救護車標識/出勤2人/消毒/年檢(§17~§21)、EMT三級與三處施行地點(§24~§29)、紀錄保存7年(§34)、§41~§52分級罰則與衛生主管機關裁罰。"
    },
    {
      code: "D0120025",
      title: "公共危險物品及可燃性高壓氣體製造儲存處理場所設置標準暨安全管理辦法",
      weight: "約占法規 20%",
      date: "113/07/16 第14次修正",
      notes: "六類公共危險物品分類(§3)、安全距離50/30/20/10m與擋牆減半(§13)、保留空地3m/5m(§14)、室內儲存倉庫高度6m/1000㎡(§21)、室外儲槽防液堤110%(§37~38)、LPG串接使用80/120/300/600–1000kg門檻(§73-1)與新建建築置屋外(§73-2)。"
    },
    {
      code: "D0120014",
      title: "災害防救法（含114/05/28最新修正）",
      weight: "約占法規 12%",
      date: "114/05/28 修正 §3、§22、§48",
      notes: "災害定義與中央業務主管機關(§2、§3配合組改更名農業部/環境部/核安會)、三級防災組織與應變中心(§7四項~§13)、三級防災計畫(§17~§21)、減災增列專業知識培養(§22)、撤離/警戒區與搜救費求償(§24、§30③)、徵調徵用(§31)、災區協助與國軍支援(§35)、乘災加重與謠言罰則(§53~§56)。"
    },
    {
      code: "FIRE-SCI",
      title: "火災學概要（116 四等命題大綱）",
      weight: "筆試加權 35%",
      date: "聖經版核心架構＋近五年申論＋116電動車趨勢",
      notes: "燃燒三/四要素與火焰型態、熱傳導(傅立葉)/對流(牛頓冷卻)/輻射(T⁴)計算、建築物火災成長/閃燃/複燃/中性帶與煙囪效應、機械排煙與抽孔(Plugholing)、地下空間與高層火災、油槽沸溢(Boilover)/BLEVE/粉塵爆炸、電動車鋰電池熱失控＆搶救實證、電氣與靜電火災、自然發火與五大類滅火藥劑。"
    }
  ],
  excludedOutOfScope: [
    {
      title: "❌ 爆竹煙火管理條例及施行細則",
      reason: "113 年起考選部已正式自四等消防法規命題大綱移出！",
      action: "本 App 題庫已完全剔除 7 題舊制爆竹煙火題（0 題殘留），全站 100% 鎖定 116 四等外軌現行有效範圍，零浪費讀書時間。"
    },
    {
      title: "❌ 各類場所消防安全設備設置標準（水力／工程設計細項）",
      reason: "屬專技消防設備師／設備士及三等內軌範圍，四等外軌不考幫浦全揚程、撒水頭佈置間距、泡沫原液水力計算。",
      action: "僅需掌握消防法 §6 各類場所區分（甲乙丙丁類概念）與 §9 檢修申報頻率，切勿陷入 240 條設備工程細目。"
    },
    {
      title: "❌ 消防設備人員法（112/06/21 制定）",
      reason: "屬專技消防設備師／士考科，非四等消防警察法規命題範圍。",
      action: "只需知道消防法 §7、§9、§38 提及消防設備師／士執業與不實報告罰則即可，不須背誦設備人員法全文。"
    },
    {
      title: "❌ 四大母法施行細則冷門行政程序條文",
      reason: "113 年起附表二已刪除「及施行細則」字樣，命題高度集中母法條文。",
      action: "僅保留消防法施行細則（113/01/22 新修正17條）中連動常考的防護計畫(§5)、施工中3日前報備(§6)、火調15/30日(§14)即可。"
    },
    {
      title: "❌ 國文公文格式（函、主旨、說明、辦法）",
      reason: "112 年起國家考試國文已全面取消公文，改為測驗 20%＋作文 80%（兩題）。",
      action: "國文僅占總分 10%，專攻作文架構模板拿穩 55+ 分即可，絕不花時間背公文格式。"
    }
  ]
};

export const DIAGNOSTIC_TAGS = [
  // 消防與災害防救法規概要（35% 加權主科）
  { id: "law_fire_act", subjectId: "fire_law", subject: "消防與災害防救法規概要", group: "法規分科", label: "消防法母法", icon: "🚒", fallbackRe: /消防法|防火管理|防焰|住警器|檢修申報|火災調查|退避權|搶救資訊|職安|吹哨|熱水器|明火|義勇消防|田野引火/ },
  { id: "law_ems", subjectId: "fire_law", subject: "消防與災害防救法規概要", group: "法規分科", label: "緊急醫療救護", icon: "🚑", fallbackRe: /緊急醫療|救護車|救護技術員|EMT|AED|指揮中心|急救責任醫院|醫療指導|救護紀錄表|緊急救護辦法/ },
  { id: "law_hazmat", subjectId: "fire_law", subject: "消防與災害防救法規概要", group: "法規分科", label: "公共危險物品＆LPG", icon: "☣️", fallbackRe: /公共危險物品|可燃性高壓氣體|液化石油氣|保安監督|保安檢查|管制量|安全距離|保留空地|防液堤|串接|儲槽|容器檢驗|閃火點/ },
  { id: "law_disaster", subjectId: "fire_law", subject: "消防與災害防救法規概要", group: "法規分科", label: "災害防救法", icon: "🌪️", fallbackRe: /災害防救|災害應變中心|警戒區|撤離|徵調|徵用|防救計畫|災害防救會報|謠言|國軍支援/ },
  { id: "type_fine", subjectId: "fire_law", subject: "消防與災害防救法規概要", group: "高頻題型", label: "罰鍰金額＆刑責", icon: "💰", fallbackRe: /罰鍰|罰金|有期徒刑|拘役|停業|廢止許可|吊銷牌照|萬元|千元/ },
  { id: "type_number", subjectId: "fire_law", subject: "消防與災害防救法規概要", group: "高頻題型", label: "期限・距離・倍數數字", icon: "🔢", fallbackRe: /日內|小時|個月|年內|公尺|平方公尺|倍以上|公斤|人以上|半數|保存.*年|複訓/ },
  { id: "type_amended", subjectId: "fire_law", subject: "消防與災害防救法規概要", group: "高頻題型", label: "112–115 新修法必考", icon: "🆕", fallbackRe: /112|113|114|115|修法|修正|退避權|危害風險標示板|專人|職安|保安監督人|300萬|500萬|1,000萬|1000萬|專業知識培養/ },

  // 火災學概要（35% 加權主科）
  { id: "sci_combustion", subjectId: "fire_sci", subject: "火災學概要", group: "火災學核心", label: "燃燒基礎＆火焰型態", icon: "🔥", fallbackRe: /燃燒|四面體|連鎖反應|閃火點|著火點|發火溫度|預混|擴散火焰|燃燒界限|燃燒上下限|當量比|理論空氣|化學計量|無焰/ },
  { id: "sci_heat_smoke", subjectId: "fire_sci", subject: "火災學概要", group: "火災學核心", label: "熱傳遞・煙控・煙囪效應", icon: "💨", fallbackRe: /熱傳導|熱對流|熱輻射|傅立葉|史蒂芬|波茲曼|煙囪效應|中性帶|浮力|煙層|羽流|能見度|減光係數|排煙|抽孔|Plugholing/ },
  { id: "sci_building", subjectId: "fire_sci", subject: "火災學概要", group: "火災學核心", label: "建築火災・閃燃・複燃", icon: "🏢", fallbackRe: /閃燃|Flashover|複燃|Backdraft|滾燃|Rollover|通風控制|燃料控制|火載量|開口因子|最盛期|成長期|地下建築|高層建築|區劃/ },
  { id: "sci_hazmat_exp", subjectId: "fire_sci", subject: "火災學概要", group: "火災學核心", label: "油槽沸溢・爆炸・BLEVE", icon: "💥", fallbackRe: /沸溢|Boilover|濺溢|Slopover|BLEVE|粉塵爆炸|氣體爆炸|蒸氣雲|爆轟|爆燃|油池火災|液面下降|火焰傳播速度|最小點火能量|電動車|鋰電池|熱失控|氫氟酸|管理性燃燒/ },
  { id: "sci_electric_chem", subjectId: "fire_sci", subject: "火災學概要", group: "火災學核心", label: "電氣・靜電・鋰電池・自燃", icon: "⚡", fallbackRe: /電氣|短路|過負載|積污導電|金原現象|接觸不良|半斷線|靜電|自然發火|蓄熱|亞麻仁油|賽璐珞|活性碳|發火源|電動車|鋰電池|熱失控|SEI|氫氟酸/ },
  { id: "sci_extinguish", subjectId: "fire_sci", subject: "火災學概要", group: "火災學核心", label: "火災分類＆滅火藥劑", icon: "🧯", fallbackRe: /滅火|冷卻|窒息|移除|抑制|A類|B類|C類|D類|K類|水霧|泡沫|二氧化碳|乾粉|海龍|潔淨藥劑|膨脹比|鹼金屬|管理性燃燒|滅火毯/ },
  { id: "sci_calc", subjectId: "fire_sci", subject: "火災學概要", group: "火災學核心", label: "公式計算題", icon: "🧮", fallbackRe: /計算|公式|kW|MJ|kJ|kcal|W\/m|℃|K\b|mol|倍|%|公尺|秒|m\/s|kg|莫耳|濃度/ }
];

export const BLUEPRINT_15 = [
  { id: "bp1", subj: "消防法規", title: "消防法：防火管理與檢修申報", coachId: "ch1" },
  { id: "bp2", subj: "消防法規", title: "消防法：防焰物品、住警器與認可", coachId: "ch2" },
  { id: "bp3", subj: "消防法規", title: "消防法：搶救、退避權與工廠資訊權", coachId: "ch3" },
  { id: "bp4", subj: "消防法規", title: "消防法：火調、刑責、職安與吹哨", coachId: "ch4" },
  { id: "bp5", subj: "消防法規", title: "災害防救法（含114/05最新修正）", coachId: "ch7" },
  { id: "bp6", subj: "消防法規", title: "公共危險物品與可燃性高壓氣體管理", coachId: "ch8" },
  { id: "bp7", subj: "消防法規", title: "緊急醫療救護法與緊急救護辦法（佔28%）", coachId: "ch9" },
  { id: "bp8", subj: "火災學", title: "燃燒四面體、閃燃、複燃與沸溢", coachId: "ch5" },
  { id: "bp9", subj: "火災學", title: "火災分類、熱傳遞與煙囪效應", coachId: "ch6" },
  { id: "bp10", subj: "火災學", title: "電氣火災、化學自燃、爆炸與滅火藥劑", coachId: "ch10" },
  { id: "bp16", subj: "火災學", title: "計算公式・抽孔地下・電動車／鋰電池火災（116預測）", coachId: "ch16" },
  { id: "bp11", subj: "物理化學", title: "物理核心：力學、流體、熱力與電學", coachId: "ch11" },
  { id: "bp12", subj: "物理化學", title: "化學核心：計量、酸鹼、氧化還原與救災", coachId: "ch12" },
  { id: "bp13", subj: "法學英文", title: "憲法核心、大法官釋字與法學緒論", coachId: "ch13" },
  { id: "bp14", subj: "法學英文", title: "警消高頻單字、克漏字文法與閱讀攻略", coachId: "ch14" },
  { id: "bp15", subj: "國文", title: "作文結構模板(佔80%)、佳句與應用文", coachId: "ch15" }
];

// 16 組經全國法規資料庫逐條核實之高頻罰鍰配對（含消防法113/11/29、災防法114/05/28、緊醫法）
export const FINE_MATCH_PAIRS = [
  { id: "m1", law: "消防法", act: "田野引火燃燒未申請許可（消防法§41）", fine: "3千元以下" },
  { id: "m2", law: "消防法", act: "LPG零售資料/安技人員未複訓逕罰並限改（消防法§42-4）", fine: "3千～1萬5千元" },
  { id: "m3", law: "緊醫法", act: "EMT未填救護紀錄表／冒用名稱（緊醫法§47）", fine: "5千～2萬5千元" },
  { id: "m4", law: "消防法", act: "破壞火災現場／拒絕火調（消防法§43）", fine: "6千～10萬元" },
  { id: "m5", law: "消防法", act: "謊報火警／亂打119／不聽救災處置（消防法§36）", fine: "1萬～5萬元" },
  { id: "m6", law: "消防法", act: "不實檢修報告／非營業防火管理限改未改（消防法§38③/§40③）", fine: "2萬～10萬元" },
  { id: "m7", law: "消防法", act: "營業場所未維設備防焰／30倍未訂防災計畫（消防法§37/§42④）", fine: "2萬～30萬元" },
  { id: "m8", law: "消防法", act: "無照設計監造測試檢修／明火表演違規（消防法§38①/§41-1）", fine: "3萬～15萬元" },
  { id: "m9", law: "消防法", act: "消防機關職安專責單位限改未改（消防法§43-2）", fine: "3萬～30萬元" },
  { id: "m10", law: "緊醫法", act: "救護車違規濫用警鳴紅燈／超收費用（緊醫法§42）", fine: "6萬～30萬元" },
  { id: "m11", law: "災防法", act: "無證強闖災害警戒區／違§24②除去物件（災防法§55）", fine: "5萬～25萬元" },
  { id: "m12", law: "緊醫法", act: "救護車擅自設置／未配置2人以上出勤（緊醫法§41）", fine: "10萬～50萬元" },
  { id: "m13", law: "消防法", act: "公危場所位置構造設備不符／未設危害標示板（消防法§42②/§43-1④）", fine: "2萬～150萬元" },
  { id: "m14", law: "消防法", act: "工廠未提供平面配置圖及搶救資訊（消防法§43-1①）", fine: "5萬～300萬元" },
  { id: "m15", law: "消防法", act: "未提供化學品種類數量位置平面圖（消防法§43-1②）", fine: "10萬～500萬元" },
  { id: "m16", law: "消防法", act: "化學品工廠未立即派專人現場協助救災（消防法§43-1③）", fine: "50萬～1,000萬元" }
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
