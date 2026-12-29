# FireExam 116｜116年四等外軌消防特考實戰備戰系統（現代 Web App 版）

零建置依賴、支援 PWA 離線快取（捷運地下室無網路也能順暢使用）、三層即時自動儲存與跨裝置雲端同步的模組化現代 Web App。

## 專案目錄結構

```text
fire-exam-116/
├── index.html              # 主入口與 PWA Shell
├── styles.css              # 100% 離線獨立樣式（移除對 Tailwind CDN 的依賴）
├── manifest.json           # 手機加入主畫面 PWA 設定
├── sw.js                   # Service Worker 離線快取
├── _headers                # Cloudflare Pages 安全標頭
├── functions/api/sync.js   # Cloudflare Pages KV 即時雲端同步 API
├── gas-sync/Code.gs        # Google Drive 即時雲端同步後端（對應 FireExam116_進度存檔.json）
└── src/
    ├── main.js             # 應用啟動、事件代理與即時自動存檔綁定
    ├── core/
    │   ├── storage.js      # 三層自動儲存引擎（LocalStorage + IndexedDB時光機 + 雲端即時同步）
    │   ├── scoring.js      # 116四等實戰計分模型（含選擇/申論/國文作文加權）
    │   ├── ai.js           # 本地口訣教練 + Gemini 2.5 Flash 真 AI 申論批改
    │   └── utils.js        # 工具函式
    ├── data/
    │   ├── config.js       # 考期、五科配分、15大藍圖、罰鍰配對
    │   ├── laws.js         # 中華民國現行母法主檔（44條）
    │   ├── chapters.js     # 陪跑教室圖卡（15大章節・68張精讀卡，對齊全五科15天藍圖）
    │   ├── questions.js    # 精選陪跑與新法核心題庫（52題）
    │   ├── essays.js       # 精選申論與國文作文模板（12題，含可折疊國考高分擬答）
    │   ├── bankLoader.js   # 111-115歷屆題庫與申論統一載入器（含多解與SVG圖解保留）
    │   └── past_exams/     # 111-115考選部全五科真題（850測驗題＋28申論/作文；含350題法英完整解析與48張物化SVG圖解）
    └── ui/
        ├── home.js         # 首頁（雙倒數＋一鍵接續上次閱讀／作答）
        ├── progress.js     # 55/60分上榜雷達、五科配分、15藍圖、25格歷屆打卡
        ├── coach.js        # 陪跑教室（科目篩選＋圖卡閱讀進度條＋重點遮蔽即時存檔）
        ├── practice.js     # 刷題（含搜尋與SVG圖解）、罰鍰快閃、全真模考（含111-112法英50題分卷）＋逐題檢討
        ├── wrong.js        # 錯題滅火（一鍵連續滅火）＆口訣口袋卡
        ├── essay.js        # 申論＆國文作文工坊（真實字數校準自評＋高分擬答＋AI批改）
        ├── questionCard.js # 共用題卡元件（多解判分標示＋原生SVG圖解容器）
        └── modals.js       # 雲端同步中心、時光機快照還原、母法庫與題庫匯入
```

## 部署方式（二選一，皆免費）

### 方式 A：Cloudflare Pages（推薦，可選配 KV 毫秒雲端同步）
1. 將整個 `fire-exam-116` 資料夾拖曳上傳至 Cloudflare Pages（或連結 GitHub Repo，Build command 留空、輸出目錄填 `.`）。
2. （選配）若要使用 Cloudflare KV 同步：在 Pages 專案設定 → Functions → KV namespace bindings 新增 `FIRE_EXAM_KV`，並在 App 上方「☁️ 存檔」選擇 `Cloudflare Pages KV 即時同步`，網址填 `/api/sync`。

### 方式 B：GitHub Pages + Google Drive 即時同步
1. 將 `fire-exam-116` 推送到 GitHub Repo，開啟 Settings → Pages（從 `main` 根目錄發佈）。
2. 打開你的 Google Apps Script「消防特考APP」，貼入 `gas-sync/Code.gs` 並部署為「網頁應用程式」。
3. 將網址貼入 App 上方「☁️ 存檔 → Google Drive 即時同步」，之後每次閱讀與作答都會在 1.2 秒內自動寫回你雲端的 `FireExam116_進度存檔.json`！
