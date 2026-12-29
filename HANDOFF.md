# FireExam 116｜雲端接續開發交接檔 (HANDOFF)

> ## 🚨 最高搭建鐵律（嚴格遵守，不可違反）
> **未經使用者明確授權或主動提出，嚴禁使用、導入、綁定或預設任何需要付費的服務、API、託管方案或外掛！**
> 所有架構設計、部署、同步與自動化排程一律優先採用 **0 元永久免費方案**（例如：GitHub Public Repo + GitHub Pages、Google Apps Script + Google Drive、純前端 LocalStorage / IndexedDB / PWA 離線架構、免費層功能且不得要求綁定付費方案）。若有任何功能涉及潛在費用，必須先向使用者明確說明並取得同意，否則一律改以免費替代方案實作。

> 給接手的雲端 Agent：使用者正在備戰 **116 年（2027/6/12）四等外軌消防警察人員特考**（目標平均 55 分以上、安全線 60 分）。請先閱讀本檔並嚴格遵守上方最高鐵律，即可無縫接續開發與修改。

## 1. 目前架構總覽
- **定位**：零建置、100% 離線可用（PWA + Service Worker）、無外部 CSS CDN 依賴的原生 ES Modules 現代 Web App，目標部署於 **Cloudflare Pages** 或 **GitHub Pages**。
- **核心入口**：
  - `index.html` + `styles.css` + `manifest.json` + `sw.js`
  - `src/main.js`：單一狀態樹、事件代理（`data-action`）、0ms 首屏渲染、Service Worker 註冊與歷屆題庫非同步載入。

## 2. 已完成的核心模組
1. **三層即時自動儲存與雲端同步 (`src/core/storage.js`)**
   - Layer 1：每次閱讀圖卡、翻開遮蔽、答題、模考選答與倒數、申論打字（防掉字 debounce）、勾選藍圖與歷屆打卡，0ms 寫入 `localStorage`＋非同步鏡像 `IndexedDB`（內建 600ms 防卡死保護）。
   - Layer 2：1.2 秒自動雲端同步＋`visibilitychange`/`pagehide` 離開頁面前強制補傳，支援兩種免費後端：
     - **Google Drive 即時同步**：`gas-sync/Code.gs`（對應雲端 `FireExam_116_消防特考 / FireExam116_進度存檔.json`，自動避開 Google Doc 副本）。
     - **Cloudflare Pages KV 同步**：`functions/api/sync.js`（綁定 `FIRE_EXAM_KV`）。
   - Layer 3：IndexedDB 自動保留最近 15 份「時光機快照」可一鍵回溯；支援匯出 `.json` 與匯入舊版 v3/v4 存檔智慧合併。
2. **完整題庫與 116 現行母法核實 (`src/data/`) — v3.0.0 全面補強版**
   - `laws.js`：**44 條**現行核實母法（補齊 113/11/29 消防法 §14-1、§15-2、§19-1、§27-1、§42、§43-2；公危管理辦法；災防法 114/05/28 修正；緊醫法與緊急救護辦法等高頻條文）。
   - `chapters.js` + `config.js`：**15 大陪跑教室章節（`ch1`–`ch15`）、共 68 張精讀圖卡**，完整對齊 15 天核心藍圖（涵蓋消防法規、災防法、公危、緊醫法、火災學上下、普通物理、普通化學、憲法法緒、英文、國文），支援科目篩選標籤、`{{重點遮蔽}}`、單卡閱讀進度紀錄與各章專屬 `quizFilter` 精華快考。
   - `questions.js`（52 題精選）＋ `past_exams/*.json`（**111–115 考選部全五科 850 題真題**，標準答案與更正答案皆經核實，合併去重後共 **902 題**、現行有效 **895 題**）：
     - `fire_law.json` (125 題，已標記 6 題 `OUT_OF_SCOPE_116` 爆竹煙火自動隱藏＋修法 `amendment_note` 與 3 題考選部更正多解 `accepted_answers`)
     - `fire_sci.json` (125 題，含 4 題考選部更正多解＋計算難度標記)
     - `phys_chem.json` (200 題，含 1 題更正多解、**48 題缺圖題全數補齊原生 SVG 示意圖與圖說**，零外部圖床依賴)
     - `law_eng_113_115.json` (150 題) ＋ `law_eng_111_112.json` (200 題)：**350 題 100% 補齊繁中解析 `one_liner` 與修法說明**，且 111–112 舊制 100 題原卷於模考介面自動拆分為「法學知識 50 題」與「英文 50 題」分卷（各限時 60 分鐘）。
     - `chinese.json` (50 題)
   - `essays.js`（**12 題**精選申論／作文，全數內建可折疊「國考高分格式擬答示範」，含國文短文 20＋長文 60 雙題組）＋ `past_exams/essays_*.json`（28 題 111–115 歷屆申論／作文）＝ **40 題**，支援依真實國考字數校準的本地積木自評（上限 88%）與免費自帶 Key 的 Gemini 2.5 Flash 閱卷批改（`src/core/ai.js`）。
3. **實戰計分與判分引擎 (`src/core/scoring.js`, `src/core/utils.js`)**
   - 全面支援考選部更正多解（`accepted_answers`）於刷題、模考、錯題統計與檢討矩陣中同時認列給分。
   - 依 116 四等考科配分（法規/火災學 50%選擇+50%申論、物化/法英 100%選擇、國文 20%選擇+80%作文）搭配貝氏平滑＋覆蓋率加權，真實評估是否跨過 55 分錄取線與 60 分安全線。
4. **部署狀態**
   - 已部署至 GitHub Pages：`https://asx110110110-hub.github.io/fire-exam-116/`（`main` 分支自動發佈），PWA Service Worker 快取版本已升至 `fire-exam-116-v3.0.0`。

## 3. 尚未完成／可選接續項目
- **可選免費雲端同步**：尚未協助使用者將 `gas-sync/Code.gs` 貼入 Google Apps Script 部署為「網頁應用程式」並貼回 App「☁️ 存檔」啟用跨裝置即時同步（純本機 localStorage + IndexedDB 時光機已可完整使用）。
- 後續可視使用者刷題與模考紀錄，針對弱科或新增修法動態再做微調。
