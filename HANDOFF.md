# FireExam 116｜雲端接續開發交接檔 (HANDOFF)

> ## 🚨 最高搭建鐵律（嚴格遵守，不可違反）
> **未經使用者明確授權或主動提出，嚴禁使用、導入、綁定或預設任何需要付費的服務、API、託管方案或外掛！**
> 所有架構設計、部署、同步與自動化排程一律優先採用 **0 元永久免費方案**（例如：GitHub Public Repo + GitHub Pages、Google Apps Script + Google Drive、純前端 LocalStorage / IndexedDB / PWA 離線架構、免費層功能且不得要求綁定付費方案）。若有任何功能涉及潛在費用，必須先向使用者明確說明並取得同意，否則一律改以免費替代方案實作。

> 給接手的雲端 Agent：使用者正在備戰 **116 年（2027/6/12）四等外軌消防警察人員特考**（官方加權：消防法規 35%＋火災學 35%＋物化 10%＋法英 10%＋國文 10%，近 5 年錄取線約 50 分、安全穩上線 55 分、前段班 60 分）。請先閱讀本檔並嚴格遵守上方最高鐵律，即可無縫接續開發與修改。

## 1. 目前架構總覽（v4.3 跨裝置 24H 雲端同步＆一鍵配對旗艦版）
- **定位**：零建置、100% 離線可用（PWA + 網路優先強制校驗快取 Service Worker `fire-exam-116-v4.3.0` + 自動升級重整與混載防呆）、無外部 CSS/JS CDN 依賴的原生 ES Modules 現代 Web App，專為**平板（820px+ 兩欄寬版）與手機（390px 零溢位／iOS 16px 防放大／雙模式拍照與相簿選圖）**打造，部署於 **GitHub Pages**（電腦關機後仍 24 小時在線；亦可一鍵部署 Cloudflare Pages）。
- **核心入口**：
  - `index.html`（含早期 SW 自動更新註冊＋版本號隔離＋混載防呆恢復＋誠實離線警告初始狀態）+ `styles.css` + `manifest.json` + `sw.js`
  - `src/main.js`：單一狀態樹、事件代理（`data-action`）、0ms 首屏渲染、首頁動畫切換與 12 組動畫館控制、網址 `#sync=` / `FE116-` 一鍵跨裝置配對、歷屆題庫非同步載入與前端 Canvas 圖片壓縮上傳引擎。
  - `src/core/lawFormat.js`：獨立白話條號排版引擎（將 `§12/§17①`、`§30①(2)`、`§73-1` 自動轉譯為「第12條、第17條第1項」、「第30條第1項第2款」、「第73-1條」並逐段分列，全站渲染零 `§` 殘留）。

## 2. 已完成的核心模組（v4.3 通過跨裝置模擬同步測試、27 條 MOJ 反回歸稽核與手機/平板雙尺寸瀏覽器 E2E 實測）
1. **三層即時自動儲存與 24H 跨裝置雙向雲端同步 (`src/core/storage.js`, `gas-sync/Code.gs`, `functions/api/sync.js`)**
   - Layer 1：每次閱讀圖卡、翻開遮蔽、答題（鎖定 `firstCorrect` 首刷正確紀錄與 `wrongMap.updatedAt`）、錯題滅火（記錄 `clearedWrongMap`）、模考選答與倒數、申論打字（`markDirty()` 防掉字 debounce）、勾選藍圖與歷屆打卡，0ms 寫入 `localStorage`＋非同步鏡像 `IndexedDB`（內建 600ms 防卡死保護）＋持久化 `PENDING_CLOUD_KEY` 待傳旗標。
   - Layer 2：600ms 去抖動**雙向智慧同步（先 Pull 合併再 Push）**＋`visibilitychange`/`pagehide`/`beforeunload` 離開前 `navigator.sendBeacon`（GAS `text/plain` Blob `< 60KB`）強制補傳；頁面喚醒（`visibilitychange` visible、`pageshow`、`focus`、`online`、每 45 秒可視輪詢）自動拉取他機最新進度，並以內容雜湊（`computeStateContentHash`）確保無差異時不虛增 `revision`。
   - 支援 **Google Drive (`gas-sync/Code.gs` v4.3：`LockService` 併發鎖 + `mergeSaveData_` 伺服端合併)**、**GitHub Gist（免部署 Apps Script 替代方案，留空 ID 自動建檔）**與 **Cloudflare Pages KV (`functions/api/sync.js` v4.3：`Cache-Control: no-store` + `mergeSaveData_`)** 三種 0 元後端；雲端同步自動剔除 `geminiApiKey` 與 `syncConfig` 隱私欄位。
   - **誠實連線狀態與 3 秒配對**：未連線時頂部狀態列與存檔中心明確顯示琥珀色 `⚠️ 僅存本機（換平板／手機未同步）`（並阻擋 GitHub Pages 誤用相對路徑 `/api/sync`）；連線後提供「📋 複製配對連結」（`#sync=...` / `FE116-...`，自動壓縮 GAS ID 並以 `history.replaceState` 讀後清除網址）與 `navigator.share`（AirDrop／LINE 傳送）。
   - Layer 3：IndexedDB 自動保留最近 15 份「時光機快照」可一鍵回溯（還原時帶 `forceOverwrite: true`）；存檔中心內建「🔄 強制檢查並更新至最新版（保留所有存檔）」一鍵刷新鍵。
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
   - **PWA 自動無痛更新**：`index.html` 提早註冊 `sw.js`（`updateViaCache: "none"`）並監聽 `controllerchange` 單次自動重整；`sw.js` (`fire-exam-116-v4.3.0`) 安裝強制 `cache: "reload"`、線上請求 `cache: "no-cache"`、離線支援 `ignoreSearch: true`。
7. **部署與版本狀態**
   - GitHub Pages：`https://asx110110110-hub.github.io/fire-exam-116/`（`main` 分支自動發佈，PWA 快取 `fire-exam-116-v4.3.0`）。

## 3. 可選接續項目
- **啟用跨裝置永久雲端同步**：引導使用者將 `gas-sync/Code.gs` v4.3 貼入 Google Apps Script 部署為「網頁應用程式」（`/exec`），貼回 App「☁️ 存檔」完成首機雙向合併後，按「📋 複製配對連結」傳給平板／手機 3 秒自動配對（或改用免部署的 GitHub Gist 模式）。
- **116 年考前修法追蹤**：持續留意內政部消防署與考選部命題大綱公告，有新修法即同步更新 `src/data/laws.js` 與對應舊題新解標記。
