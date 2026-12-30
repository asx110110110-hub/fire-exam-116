# FireExam 116｜雲端接續開發交接檔 (HANDOFF)

> ## 🚨 最高搭建鐵律（嚴格遵守，不可違反）
> **未經使用者明確授權或主動提出，嚴禁使用、導入、綁定或預設任何需要付費的服務、API、託管方案或外掛！**
> 所有架構設計、部署、同步與自動化排程一律優先採用 **0 元永久免費方案**（例如：GitHub Public Repo + GitHub Pages、Google Apps Script + Google Drive、純前端 LocalStorage / IndexedDB / PWA 離線架構、免費層功能且不得要求綁定付費方案）。若有任何功能涉及潛在費用，必須先向使用者明確說明並取得同意，否則一律改以免費替代方案實作。

> 給接手的雲端 Agent：使用者正在備戰 **116 年（2027/6/12）四等外軌消防警察人員特考**（官方加權：消防法規 35%＋火災學 35%＋物化 10%＋法英 10%＋國文 10%，近 5 年錄取線約 50 分、安全穩上線 55 分、前段班 60 分）。請先閱讀本檔並嚴格遵守上方最高鐵律，即可無縫接續開發與修改。

## 1. 目前架構總覽（v5.0 兩大主科 70% 穩上旗艦版＋刷題隨機與未寫修正）
- **定位**：零建置、100% 離線可用（PWA + 網路優先強制校驗快取 Service Worker `fire-exam-116-v5.0.0` + 自動升級重整與混載防呆）、專為**平板（820px+ 兩欄寬版）與手機（390px 零溢位／iOS 16px 防放大／雙模式拍照與相簿選圖）**打造，同時支援 **Google Cloud Run（0 元 Starter Tier）** 與 **GitHub Pages**（兩端共用同一組雲端資料庫，電腦關機後 24 小時在線）。
- **核心入口**：
  - `index.html`（含早期 SW 自動更新註冊＋版本號隔離＋混載防呆恢復）+ `styles.css` + `manifest.json` + `sw.js` + `server.js`（零依賴 Node.js 靜態伺服器，`COOP: same-origin-allow-popups`）
  - `src/main.js`：單一狀態樹、事件代理（`data-action`）、0ms 首屏渲染、延遲載入 Google 帳號登入與即時跨裝置同步、首頁動畫切換與 15 組動畫館控制、刷題「僅看未寫」題卡鎖定（`practicePinnedQId`＋`data-qid` 防呆）、獨立隨機題序與選項隨機／隨機跳題、網址 `#sync=` / `FE116-` 配對、歷屆＋116 精編題庫非同步載入與前端 Canvas 圖片壓縮上傳引擎。
  - `src/core/firebaseSync.js`：Google 帳號登入（`signInWithPopup`＋`127.0.0.1` 防護＋內建瀏覽器外部開啟備援）與每帳號獨立檔案交易式合併＋`onSnapshot` 即時跨裝置同步（由嚴格的 `firestore.rules` 保護）。
  - `src/core/lawFormat.js`：獨立白話條號排版引擎（將 `§12/§17①`、`§30①(2)`、`§73-1` 自動轉譯為「第12條、第17條第1項」、「第30條第1項第2款」、「第73-1條」並逐段分列，全站渲染零 `§` 殘留）。

## 2. 已完成的核心模組（v5.0 通過 5/5 安全性規則獨立稽核、跨裝置模擬同步測試、數學計算覆核與全庫 MOJ 反回歸稽核）
1. **三層即時自動儲存與 Google 帳號 24H 跨裝置即時同步 (`src/core/storage.js`, `src/core/firebaseSync.js`, `firestore.rules`)**
   - Layer 1：每次閱讀圖卡、翻開遮蔽、答題（鎖定 `firstCorrect` 首刷正確紀錄與 `wrongMap.updatedAt`）、錯題滅火（記錄 `clearedWrongMap`）、模考選答與倒數、申論打字（`markDirty()` 防掉字 debounce）、刷題偏好（含 `shuffleMode` / `shuffleOptions` / `shuffleSeed` / `lawOnlyInLawEng`）、勾選藍圖與歷屆打卡，0ms 寫入 `localStorage`＋非同步鏡像 `IndexedDB`（內建 600ms 防卡死保護）＋持久化 `PENDING_CLOUD_KEY` 待傳旗標。
   - Layer 2（**預設主力**）：**Google 帳號一鍵登入即時同步**（0 元免費層上限鎖定、免貼網址、免部署腳本）— 透過 `runTransaction` 雙向智慧合併（先 Pull 合併再 Push，保留首次登入前的本機學習進度）＋`onSnapshot` 他機秒級自動更新，雲端自動剔除 `geminiApiKey` 與 `syncConfig` 隱私欄位。
   - Layer 2（**進階備選**）：保留 **Google Drive (`gas-sync/Code.gs` v4.3：`LockService` + `mergeSaveData_`)**、**GitHub Gist**、**Cloudflare Pages KV (`functions/api/sync.js` v4.3)** 與 3 秒配對連結（`#sync=` / `FE116-`）。
   - Layer 3：IndexedDB 自動保留最近 15 份「時光機快照」可一鍵回溯；存檔中心內建「🔄 強制檢查並更新至最新版（保留所有存檔）」一鍵刷新鍵。
2. **兩大加權主科（70%）旗艦級 713 題有效大庫＋64/64 現行母法 100% 覆蓋 (`src/data/past_exams/fire_law_116_drill.json`, `fire_sci_116_drill.json`, `src/data/bankLoader.js`)**
   - 全站擴充至 **1,331 題（現行 116 有效 1,324 題）**，兩大 35% 主科有效題庫由 288 題暴增 2.48 倍至 **713 題**（消防法規 **359 題**＋火災學 **354 題**），新增 **425 題** 100% 嚴守 116 四等外軌命題範圍之高密度實戰題（含 210 題法規精編＋215 題火災學精編，內含 35 題逐題驗算無誤的量化公式計算題），全數配備 A/B/C/D 四選項拆彈解析與口訣。
   - 現行有效母法庫（65 條中扣除 1 條汰除基準條文共 **64 條**現行母法）達成 **64/64（100%）母法選擇題覆蓋**（徹底補齊先前 9 條零題目空白條文，含消防法第 7、14、19-1、21-2、26、33、35-1、43-2 條與公危管理辦法第 14 條，且 `D0120054` 檢修申報頻率、第 43-2 條適用範圍、第 27-1 條各級主管機關均經 MOJ 逐字核實）。
   - 進度頁新增「**🔥 兩大主科（70%）穩上檢核 ＆ 母法覆蓋率**」面板，首頁與進度頁提供「🎯 一鍵直刷兩大加權主科未寫題」與「⚖️ 法英只刷純法條（192 題，自動略過英文）」快切鍵；模考新增「116 消防法規 25 題」「116 火災學 25 題」「兩大主科綜合 50 題」三種未寫優先實戰模考。
3. **刷題體驗全面重構與「僅看未寫」亂跳 Bug 根治 (`src/ui/practice.js`, `src/ui/questionCard.js`, `src/main.js`)**
   - **根治「僅看未寫」答題後亂跳與答案不匹配**：作答瞬間以 `data-qid` 鎖定點擊題目並設定 `runtime.practicePinnedQId`，在 `getFilteredPracticeQs` 中保留該題直到按「下一題／上一題／隨機跳題」才解除鎖定；答完最後一題自動跳出慶祝頁與一鍵關閉「僅看未寫」。
   - **完整防背位置＆防重複刷題功能**：獨立持久化「**🔀 隨機題序**」「**🎲 選項隨機**（智慧偵測避開『以上皆是／前列』題）」「**🔄 換一批**」「**🎲 隨機跳題**（優先抽未寫題）」，切換考科／年度時自動定位到「**第一題未寫題**」不再每次從第 1 題重頭開始，且**全真模考與交卷檢討**同步支援選項隨機重排。
4. **15 組純離線互動 SVG 動畫＋83 張精讀圖卡＋46 題申論作文工坊 (`src/ui/animations.js`, `src/data/chapters.js`, `src/data/essays.js`)**
   - 互動動畫由 12 組擴充至 **15 組**（新增 `anim-electric-spontaneous` 電氣火災與五類自燃、`anim-fire-calc-formulas` 火災學五大定量計算公式圖解、`anim-fire-osh-whistle` 消防職安第 25-1~25-9 條＆吹哨者＆廠區資訊權），全數 15 組 45 個分頁零 `§` 符號；首頁動畫快切升級為 6 組精選。
   - 陪跑教室擴充至 **16 章 83 張精讀圖卡**（+8 張兩大主科高頻盲點與公式速查卡）；申論工坊擴充至 **46 題（兩大主科 36 題 100% 附滿分擬答＋國文 10 題作文模板）**，新增 `ES-116-12`～`ES-116-16` 五道 116 S 級必考申論題。
5. **平板與手機專屬學習體驗 (`index.html`, `styles.css`, `src/ui/essay.js`, `sw.js`)**
   - 平板（`≥720px`）展開至 `820px`（`≥1024px` 達 `880px`）2 欄排版；窄版手機（`390px`）頂部 3 鍵（「🎬 動畫」「📜 母法」「☁️ 存檔」）單行俐落不擠壓、0 水平溢位、雙指縮放、16px 防自動放大輸入框、雙鍵拍照／相簿上傳。
   - **PWA 自動無痛更新**：`index.html` 提早註冊 `sw.js`（`updateViaCache: "none"`）並監聽 `controllerchange` 單次自動重整；`sw.js` (`fire-exam-116-v5.0.0`) 安裝強制 `cache: "reload"`、線上請求 `cache: "no-cache"`、離線支援 `ignoreSearch: true`。
6. **部署與版本狀態**
   - Cloud Run（免費 Starter Tier，`asia-east1`）：`https://fire-exam-116-fawy2bjcuq-de.a.run.app`
   - GitHub Pages：`https://asx110110110-hub.github.io/fire-exam-116/`（PWA 快取 `fire-exam-116-v5.0.0`）。

## 3. 可選接續項目
- **116 年考前修法追蹤**：持續留意內政部消防署與考選部命題大綱公告，有新修法即同步更新 `src/data/laws.js` 與對應舊題新解標記。
