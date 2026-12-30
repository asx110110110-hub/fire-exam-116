# FireExam 116｜雲端接續開發交接檔 (HANDOFF)

> ## 🚨 最高搭建鐵律（嚴格遵守，不可違反）
> **未經使用者明確授權或主動提出，嚴禁使用、導入、綁定或預設任何需要付費的服務、API、託管方案或外掛！**
> 所有架構設計、部署、同步與自動化排程一律優先採用 **0 元永久免費方案**（例如：GitHub Public Repo + GitHub Pages、Google Apps Script + Google Drive、純前端 LocalStorage / IndexedDB / PWA 離線架構、免費層功能且不得要求綁定付費方案）。若有任何功能涉及潛在費用，必須先向使用者明確說明並取得同意，否則一律改以免費替代方案實作。

> 給接手的雲端 Agent：使用者正在備戰 **116 年（2027/6/12）四等外軌消防警察人員特考**（官方加權：消防法規 35%＋火災學 35%＋物化 10%＋法英 10%＋國文 10%，近 5 年錄取線約 50 分、安全穩上線 55 分、前段班 60 分）。請先閱讀本檔並嚴格遵守上方最高鐵律，即可無縫接續開發與修改。

## 1. 目前架構總覽（v4.4 Google 帳號一鍵跨裝置即時同步旗艦版）
- **定位**：零建置、100% 離線可用（PWA + 網路優先強制校驗快取 Service Worker `fire-exam-116-v4.4.0` + 自動升級重整與混載防呆）、專為**平板（820px+ 兩欄寬版）與手機（390px 零溢位／iOS 16px 防放大／雙模式拍照與相簿選圖）**打造，同時支援 **Google Cloud Run（0 元 Starter Tier）** 與 **GitHub Pages**（兩端共用同一組雲端資料庫，電腦關機後 24 小時在線）。
- **核心入口**：
  - `index.html`（含早期 SW 自動更新註冊＋版本號隔離＋混載防呆恢復）+ `styles.css` + `manifest.json` + `sw.js` + `server.js`（零依賴 Node.js 靜態伺服器，`COOP: same-origin-allow-popups`）
  - `src/main.js`：單一狀態樹、事件代理（`data-action`）、0ms 首屏渲染、延遲載入 Google 帳號登入與即時跨裝置同步、首頁動畫切換與 12 組動畫館控制、網址 `#sync=` / `FE116-` 配對、歷屆題庫非同步載入與前端 Canvas 圖片壓縮上傳引擎。
  - `src/core/firebaseSync.js`：Google 帳號登入（`signInWithPopup`＋`127.0.0.1` 防護＋內建瀏覽器外部開啟備援）與每帳號獨立檔案交易式合併＋`onSnapshot` 即時跨裝置同步（由嚴格的 `firestore.rules` 保護）。
  - `src/core/lawFormat.js`：獨立白話條號排版引擎（將 `§12/§17①`、`§30①(2)`、`§73-1` 自動轉譯為「第12條、第17條第1項」、「第30條第1項第2款」、「第73-1條」並逐段分列，全站渲染零 `§` 殘留）。

## 2. 已完成的核心模組（v4.4 通過 5/5 安全性規則獨立稽核、跨裝置模擬同步測試與 27 條 MOJ 反回歸稽核）
1. **三層即時自動儲存與 Google 帳號 24H 跨裝置即時同步 (`src/core/storage.js`, `src/core/firebaseSync.js`, `firestore.rules`)**
   - Layer 1：每次閱讀圖卡、翻開遮蔽、答題（鎖定 `firstCorrect` 首刷正確紀錄與 `wrongMap.updatedAt`）、錯題滅火（記錄 `clearedWrongMap`）、模考選答與倒數、申論打字（`markDirty()` 防掉字 debounce）、勾選藍圖與歷屆打卡，0ms 寫入 `localStorage`＋非同步鏡像 `IndexedDB`（內建 600ms 防卡死保護）＋持久化 `PENDING_CLOUD_KEY` 待傳旗標。
   - Layer 2（**預設主力**）：**Google 帳號一鍵登入即時同步**（0 元免費層上限鎖定、免貼網址、免部署腳本）— 透過 `runTransaction` 雙向智慧合併（先 Pull 合併再 Push，保留首次登入前的本機學習進度）＋`onSnapshot` 他機秒級自動更新，雲端自動剔除 `geminiApiKey` 與 `syncConfig` 隱私欄位。
   - Layer 2（**進階備選**）：保留 **Google Drive (`gas-sync/Code.gs` v4.3：`LockService` + `mergeSaveData_`)**、**GitHub Gist**、**Cloudflare Pages KV (`functions/api/sync.js` v4.3)** 與 3 秒配對連結（`#sync=` / `FE116-`）。
   - Layer 3：IndexedDB 自動保留最近 15 份「時光機快照」可一鍵回溯；存檔中心內建「🔄 強制檢查並更新至最新版（保留所有存檔）」一鍵刷新鍵。
2. **考選部官方 35/35/10/10/10 加權計分＋首刷／複習分離診斷雷達 (`src/core/scoring.js`, `src/data/config.js`)**
   - 依考選部四等消防特考正式加權公式計算落點平均（消防法規 35%＋火災學 35%＝70% 獨立追蹤；物化／法英／國文各 10%），進度頁配備 **50 / 55 / 60 三線官方加權儀表板**。
   - 嚴格區分「**首次盲做正確率 (`firstAcc`)**」與「**複習正確率 (`acc`)**」，建置「**兩大加權科 14 項考點弱點診斷雷達**」並支援一鍵專刷弱點。
3. **65 條全國法規資料庫（MOJ 民國 115/12/24 基準）逐條核實母法庫＋白話分段排版 (`src/data/laws.js`, `src/core/lawFormat.js`, `src/ui/modals.js`)**
   - `LAWS_MASTER` 經 `law.moj.gov.tw` 逐字核實為 **65 條**現行母法，全站 27 條反回歸檢查 0 殘留（涵蓋 v4.1 13 處高隱蔽性逐條法條勘誤與 `ES-FL-112-01` 細則條號校正）。
   - **v4.2 視覺閱讀大升級**：所有畫面（首頁、陪跑、刷題、模考、錯題、申論、母法庫、數字表、動畫圖說）全面改用白話條號（`第12條、第17條第1項`）與分段 `.law-line` 排版，徹底告別眼花的 `§12/§17①` 縮寫牆。
4. **12 組純離線互動 SVG 動畫＋首頁直達動畫卡＋12 組互動動畫館 (`src/ui/animations.js`, `src/ui/home.js`, `src/ui/modals.js`, `src/data/chapters.js`)**
   - 全面重繪 5 組法規與電動車 SVG 圖解（新增動畫救護車與紅十字流程、LPG 瓦斯鋼瓶安全距離圖、電動車底盤電池包與 2.5m 噴射焰剖面、寬敞 5 階色塊緊醫法罰則表與消防法階梯圖），**全數 12 組 36 個分頁零 `§` 符號**。
   - 新增第 12 組互動動畫 `anim-disaster-system`（災防法中央四組織第 7 條、三級計畫 5/2/2 年檢討、警戒區第 55 條直罰 vs 消防法第 36 條＆第 30 條第 3 項搜救費）。
   - **首頁直接內嵌可互動的即時動畫精選卡**（附 4 顆主題快切鍵），頂部導覽列新增「**🎬 動畫**」一鍵開啟 **12 組互動動畫館 Modal**（依火災學 7 組／消防法規 5 組分類，可一鍵直跳對應陪跑課）；兩大加權科全部 11 個核心章節（`ch1`–`ch10`, `ch16`）**第 1 張圖卡即內嵌動畫**（共 31 張卡附動畫）。
5. **全五科 906 題真題與預測庫（現行 116 有效 899 題）＋41 題申論與作文工坊 (`src/data/questions.js`, `src/data/essays.js`, `src/data/past_exams/`)**
   - 含電動車／鋰電池 116 S 級預測套組（`EV-116-01`～`04`、`ES-116-11`、`ch16` 2 張專卡、`anim-ev-battery`）；31 題法規與火災學核心申論 100% 附滿分擬答，且互動動畫置於題目正下方預設展開。
6. **平板與手機專屬學習體驗 (`index.html`, `styles.css`, `src/ui/essay.js`, `sw.js`)**
   - 平板（`≥720px`）展開至 `820px`（`≥1024px` 達 `880px`）2 欄排版；窄版手機（`390px`）頂部 3 鍵（「🎬 動畫」「📜 母法」「☁️ 存檔」）單行俐落不擠壓、0 水平溢位、雙指縮放、16px 防自動放大輸入框、雙鍵拍照／相簿上傳。
   - **PWA 自動無痛更新**：`index.html` 提早註冊 `sw.js`（`updateViaCache: "none"`）並監聽 `controllerchange` 單次自動重整；`sw.js` (`fire-exam-116-v4.4.0`) 安裝強制 `cache: "reload"`、線上請求 `cache: "no-cache"`、離線支援 `ignoreSearch: true`。
7. **部署與版本狀態**
   - Cloud Run（免費 Starter Tier，`asia-east1`）＋ GitHub Pages：`https://asx110110110-hub.github.io/fire-exam-116/`（PWA 快取 `fire-exam-116-v4.4.0`）。

## 3. 可選接續項目
- **116 年考前修法追蹤**：持續留意內政部消防署與考選部命題大綱公告，有新修法即同步更新 `src/data/laws.js` 與對應舊題新解標記。
