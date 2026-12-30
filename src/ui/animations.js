import { escapeHtml } from "../core/utils.js";
import { formatLawReadable } from "../core/lawFormat.js";

// =========================================================================
// FireExam 116 v5.0 兩大加權科互動動畫與視覺圖解引擎（15 組純原生 SVG + CSS，0元完全離線）
// =========================================================================

const ANIMATIONS = {
  "anim-flashover-backdraft": {
    title: "🔥 閃燃 (Flashover) vs 複燃 (Backdraft) 動態剖面模擬",
    defaultStep: "flashover",
    tabs: [
      { id: "growth", label: "① 成長期＆滾燃" },
      { id: "flashover", label: "② 閃燃 (600℃)" },
      { id: "backdraft", label: "③ 複燃 (開門爆)" }
    ],
    render(step) {
      if (step === "growth") {
        return {
          svg: `
            <svg viewBox="0 0 360 170" xmlns="http://www.w3.org/2000/svg">
              <rect width="360" height="170" fill="#0F172A"/>
              <rect x="28" y="20" width="304" height="130" fill="#1E293B" stroke="#94A3B8" stroke-width="3"/>
              <!-- Smoke layer forming at ceiling -->
              <rect x="30" y="22" width="300" height="36" fill="rgba(148,163,184,0.38)"/>
              <text x="180" y="42" fill="#E2E8F0" font-size="11" font-weight="bold" text-anchor="middle">上層熱煙層累積（250~400℃）・出現舌狀滾燃</text>
              <!-- Rollover tongues -->
              <path class="svg-flame" d="M120 58 Q145 44 170 56 Q195 42 225 56" fill="none" stroke="#F59E0B" stroke-width="4" stroke-linecap="round"/>
              <!-- Fire plume -->
              <path class="svg-flame" d="M115 148 Q128 96 140 112 Q152 72 166 112 Q178 96 188 148 Z" fill="#F97316"/>
              <path class="svg-flame" d="M132 148 Q146 108 160 124 Q168 106 176 148 Z" fill="#FACC15"/>
              <rect x="115" y="136" width="73" height="12" fill="#78350F" rx="2"/>
              <text x="151" y="146" fill="#FEF3C7" font-size="9" text-anchor="middle">局部起火家具</text>
              <!-- Fresh air intake arrow -->
              <path class="svg-flow" d="M342 128 L250 128" stroke="#38BDF8" stroke-width="3" fill="none"/>
              <polygon points="244,128 254,123 254,133" fill="#38BDF8"/>
              <text x="292" y="118" fill="#38BDF8" font-size="10" font-weight="bold" text-anchor="middle">氧氣充足 (O₂≈21%)</text>
              <!-- Unignited sofa -->
              <rect x="235" y="132" width="60" height="16" fill="#475569" rx="3"/>
              <text x="265" y="143" fill="#CBD5E1" font-size="9" text-anchor="middle">未燃家具</text>
            </svg>`,
          caption: "【成長期・燃料控制】空氣充足，火羽流帶動熱煙在天花板聚集並開始出現「滾燃（Rollover）」舌狀火焰；此時以水霧點放冷卻天花板煙層最能阻止閃燃。"
        };
      }
      if (step === "backdraft") {
        return {
          svg: `
            <svg viewBox="0 0 360 170" xmlns="http://www.w3.org/2000/svg">
              <rect width="360" height="170" fill="#0F172A"/>
              <rect x="28" y="20" width="248" height="130" fill="#422006" stroke="#F59E0B" stroke-width="3"/>
              <!-- Pulsing yellow-brown smoke -->
              <ellipse class="svg-shock" cx="150" cy="78" rx="95" ry="44" fill="rgba(217,119,6,0.45)"/>
              <text x="152" y="54" fill="#FDE68A" font-size="11" font-weight="bold" text-anchor="middle">密閉缺氧悶燒 (O₂ &lt; 10%)</text>
              <text x="152" y="72" fill="#FEF08A" font-size="10" text-anchor="middle">蓄積大量未燃 CO ＋ 熱解可燃氣體</text>
              <!-- Smoldering embers -->
              <ellipse cx="105" cy="142" rx="42" ry="8" fill="#DC2626"/>
              <text x="105" y="145" fill="#FEE2E2" font-size="9" font-weight="bold" text-anchor="middle">暗火悶燒</text>
              <!-- Door opening + oxygen rush -->
              <line x1="276" y1="74" x2="276" y2="150" stroke="#EF4444" stroke-width="3" stroke-dasharray="5 3"/>
              <path class="svg-flow" d="M350 124 L240 124" stroke="#38BDF8" stroke-width="4" fill="none"/>
              <polygon points="232,124 244,118 244,130" fill="#38BDF8"/>
              <text x="315" y="114" fill="#38BDF8" font-size="10" font-weight="bold" text-anchor="middle">破門灌入O₂!</text>
              <!-- Explosive blast out -->
              <path class="svg-shock" d="M230 96 L338 56 L316 86 L348 92 L308 110 Z" fill="#EF4444" opacity="0.88"/>
              <text x="308" y="48" fill="#FCA5A5" font-size="11" font-weight="bold" text-anchor="middle">💥 瞬間爆燃火球</text>
            </svg>`,
          caption: "【複燃 Backdraft・通風控制】密閉缺氧悶燒累積大量未燃 CO 與黃褐色脈動濃煙、玻璃焦黑震動；切忌貿然破門！防範對策：先於「高處／屋頂垂直排煙」釋放可燃氣體。"
        };
      }
      return {
        svg: `
          <svg viewBox="0 0 360 170" xmlns="http://www.w3.org/2000/svg">
            <rect width="360" height="170" fill="#0F172A"/>
            <rect x="28" y="20" width="304" height="130" fill="#450A0A" stroke="#EF4444" stroke-width="3"/>
            <!-- Hot ceiling layer 500-600C -->
            <rect x="30" y="22" width="300" height="44" fill="#DC2626"/>
            <text x="180" y="42" fill="#FEF08A" font-size="12" font-weight="bold" text-anchor="middle">天花板熱煙層達 500～600℃</text>
            <text x="180" y="58" fill="#FEE2E2" font-size="10" text-anchor="middle">強烈向下熱輻射通量 ≥ 20 kW/m²</text>
            <!-- Downward radiation waves -->
            <path class="svg-fall" d="M85 68 L85 112 M145 68 L145 112 M215 68 L215 112 M275 68 L275 112" stroke="#FACC15" stroke-width="3" stroke-dasharray="6 4"/>
            <polygon points="85,118 80,108 90,108" fill="#FACC15"/>
            <polygon points="145,118 140,108 150,108" fill="#FACC15"/>
            <polygon points="215,118 210,108 220,108" fill="#FACC15"/>
            <polygon points="275,118 270,108 280,108" fill="#FACC15"/>
            <!-- Full room simultaneous ignition -->
            <path class="svg-flame" d="M40 148 Q58 106 76 128 Q98 96 122 128 Q152 92 182 128 Q210 96 240 128 Q268 100 295 128 Q312 108 322 148 Z" fill="#F97316"/>
            <text x="180" y="144" fill="#FFF" font-size="11" font-weight="bold" text-anchor="middle">全室可燃物同時起火（進入最盛期）</text>
          </svg>`,
        caption: "【閃燃 Flashover・燃料控制轉最盛期】雙黃金數字必背：①天花板煙層 500～600℃；②地板熱輻射通量 ≥ 20 kW/m²。防範：低姿勢＋短點放水霧冷卻熱煙層！"
      };
    }
  },

  "anim-stack-effect": {
    title: "🏙️ 高層建築煙囪效應＆中性帶 (Neutral Plane) 動畫",
    defaultStep: "winter",
    tabs: [
      { id: "winter", label: "❄️ 冬季正向煙囪 (T內>T外)" },
      { id: "summer", label: "☀️ 夏季逆向煙囪 (T內<T外)" }
    ],
    render(step) {
      if (step === "summer") {
        return {
          svg: `
            <svg viewBox="0 0 360 175" xmlns="http://www.w3.org/2000/svg">
              <rect width="360" height="175" fill="#0F172A"/>
              <rect x="110" y="14" width="140" height="148" fill="#1E293B" stroke="#38BDF8" stroke-width="2.5"/>
              <rect x="160" y="16" width="40" height="144" fill="#0C4A6E" stroke="#7DD3FC" stroke-width="1.5"/>
              <line x1="95" y1="88" x2="265" y2="88" stroke="#FACC15" stroke-width="2" stroke-dasharray="6 4"/>
              <text x="52" y="92" fill="#FACC15" font-size="10" font-weight="bold" text-anchor="middle">中性帶 ΔP=0</text>
              <!-- Downward cold shaft flow -->
              <path class="svg-fall" d="M180 34 L180 144" stroke="#38BDF8" stroke-width="4"/>
              <polygon points="180,152 174,140 186,140" fill="#38BDF8"/>
              <!-- Top intake (negative) -->
              <path class="svg-flow" d="M298 44 L212 44" stroke="#FB923C" stroke-width="3"/>
              <polygon points="206,44 216,39 216,49" fill="#FB923C"/>
              <text x="308" y="34" fill="#FB923C" font-size="9.5" font-weight="bold" text-anchor="middle">上層負壓吸入</text>
              <!-- Bottom exhaust (positive) -->
              <path class="svg-flow" d="M206 134 L298 134" stroke="#94A3B8" stroke-width="3"/>
              <polygon points="304,134 294,129 294,139" fill="#94A3B8"/>
              <text x="306" y="124" fill="#CBD5E1" font-size="9.5" font-weight="bold" text-anchor="middle">下層正壓排煙</text>
              <text x="52" y="38" fill="#F97316" font-size="10" font-weight="bold" text-anchor="middle">室外炎熱 35℃</text>
              <text x="52" y="54" fill="#7DD3FC" font-size="10" font-weight="bold" text-anchor="middle">冷氣房 22℃</text>
              <text x="180" y="170" fill="#38BDF8" font-size="10" font-weight="bold" text-anchor="middle">夏季逆向煙囪：冷煙沿豎井往下沉降！</text>
            </svg>`,
          caption: "【夏季逆向煙囪效應】室內冷氣溫度低於室外（T內 < T外），冷空氣密度大向下沉降：中性帶以上負壓吸氣、以下正壓排氣，火災初期冷卻煙氣可能倒灌至低樓層與地下室。"
        };
      }
      return {
        svg: `
          <svg viewBox="0 0 360 175" xmlns="http://www.w3.org/2000/svg">
            <rect width="360" height="175" fill="#0F172A"/>
            <rect x="110" y="14" width="140" height="148" fill="#1E293B" stroke="#F87171" stroke-width="2.5"/>
            <rect x="160" y="16" width="40" height="144" fill="#450A0A" stroke="#FCA5A5" stroke-width="1.5"/>
            <line x1="95" y1="88" x2="265" y2="88" stroke="#FACC15" stroke-width="2" stroke-dasharray="6 4"/>
            <text x="52" y="92" fill="#FACC15" font-size="10" font-weight="bold" text-anchor="middle">中性帶 ΔP=0</text>
            <!-- Upward hot smoke flow -->
            <path class="svg-rise" d="M180 144 L180 34" stroke="#F97316" stroke-width="4"/>
            <polygon points="180,24 174,36 186,36" fill="#F97316"/>
            <!-- Bottom intake (negative) -->
            <path class="svg-flow" d="M298 134 L212 134" stroke="#38BDF8" stroke-width="3"/>
            <polygon points="206,134 216,129 216,139" fill="#38BDF8"/>
            <text x="308" y="124" fill="#38BDF8" font-size="9.5" font-weight="bold" text-anchor="middle">低層負壓吸入外氣</text>
            <!-- Top exhaust (positive) -->
            <path class="svg-flow" d="M206 42 L298 42" stroke="#EF4444" stroke-width="3"/>
            <polygon points="304,42 294,37 294,47" fill="#EF4444"/>
            <text x="306" y="32" fill="#FCA5A5" font-size="9.5" font-weight="bold" text-anchor="middle">高層正壓竄出濃煙</text>
            <text x="52" y="38" fill="#7DD3FC" font-size="10" font-weight="bold" text-anchor="middle">室外寒冷 10℃</text>
            <text x="52" y="54" fill="#FCA5A5" font-size="10" font-weight="bold" text-anchor="middle">室內暖/火場高溫</text>
            <text x="180" y="170" fill="#FACC15" font-size="10" font-weight="bold" text-anchor="middle">壓差公式 ΔP = 3460·h·(1/T外 − 1/T內)</text>
          </svg>`,
        caption: "【冬季正向煙囪效應】室內溫度高於室外（T內 > T外），熱煙沿樓梯間/電梯井高速向上竄升：中性帶以下負壓吸氣助燃、以上正壓排煙危害高層！上層開窗大→中性帶上移。"
      };
    }
  },

  "anim-heat-transfer": {
    title: "🌡️ 熱傳遞三態（傳導・對流・輻射 T⁴）與計算公式",
    defaultStep: "radiation",
    tabs: [
      { id: "conduction", label: "🧱 傳導 (傅立葉)" },
      { id: "convection", label: "💨 對流 (牛頓冷卻)" },
      { id: "radiation", label: "☀️ 輻射 (T⁴定律)" }
    ],
    render(step) {
      if (step === "conduction") {
        return {
          svg: `
            <svg viewBox="0 0 360 155" xmlns="http://www.w3.org/2000/svg">
              <rect width="360" height="155" fill="#0F172A"/>
              <rect x="30" y="25" width="75" height="95" fill="#DC2626" rx="6"/>
              <text x="67" y="68" fill="#FEF08A" font-size="12" font-weight="bold" text-anchor="middle">高溫面 T₁</text>
              <text x="67" y="86" fill="#FEE2E2" font-size="10" text-anchor="middle">火場側</text>
              <rect x="105" y="25" width="150" height="95" fill="#475569" stroke="#CBD5E1" stroke-width="2"/>
              <text x="180" y="52" fill="#FFF" font-size="11" font-weight="bold" text-anchor="middle">固體防火牆（厚度 Δx・導熱係數 k）</text>
              <path class="svg-flow" d="M115 76 L245 76" stroke="#FACC15" stroke-width="4"/>
              <polygon points="252,76 240,70 240,82" fill="#FACC15"/>
              <text x="180" y="102" fill="#FDE047" font-size="11" font-weight="bold" text-anchor="middle">q = k · A · (T₁ − T₂) / Δx</text>
              <rect x="255" y="25" width="75" height="95" fill="#0284C7" rx="6"/>
              <text x="292" y="68" fill="#E0F2FE" font-size="12" font-weight="bold" text-anchor="middle">低溫面 T₂</text>
              <text x="292" y="86" fill="#BAE6FD" font-size="10" text-anchor="middle">隔壁居室</text>
              <text x="180" y="142" fill="#CBD5E1" font-size="10" text-anchor="middle">113 申論真題：厚 2cm (0.02m) 木板 q''=150、ΔT=30℃ → k=0.1（必先換 m！）</text>
            </svg>`,
          caption: "【傅立葉熱傳導定律】q = k·A·(T₁−T₂)/Δx。金屬導熱係數 k 最大（鋼骨受熱易導熱坍塌）、石綿/空氣最小；熱流與面積 A、溫差 ΔT 成正比，與厚度 Δx 成反比。"
        };
      }
      if (step === "convection") {
        return {
          svg: `
            <svg viewBox="0 0 360 155" xmlns="http://www.w3.org/2000/svg">
              <rect width="360" height="155" fill="#0F172A"/>
              <rect x="26" y="18" width="308" height="106" fill="#1E293B" stroke="#64748B" stroke-width="2" rx="6"/>
              <path class="svg-flame" d="M148 122 Q165 86 180 100 Q195 82 212 122 Z" fill="#F97316"/>
              <path class="svg-rise" d="M180 95 L180 34" stroke="#FACC15" stroke-width="4"/>
              <polygon points="180,24 174,36 186,36" fill="#FACC15"/>
              <path class="svg-flow" d="M180 32 L78 32 L78 106 L142 106" stroke="#FB923C" stroke-width="2.5" fill="none"/>
              <path class="svg-flow" d="M180 32 L282 32 L282 106 L218 106" stroke="#FB923C" stroke-width="2.5" fill="none"/>
              <text x="180" y="64" fill="#FEF08A" font-size="11" font-weight="bold" text-anchor="middle">浮力驅動熱煙上升循環</text>
              <text x="180" y="143" fill="#7DD3FC" font-size="11" font-weight="bold" text-anchor="middle">牛頓冷卻定律：q = h · A · (Ts − T∞)（114 申論必背！）</text>
            </svg>`,
          caption: "【熱對流・牛頓冷卻定律】q = h·A·(Ts − T∞)（h 為對流熱傳係數 W/m²·K）。熱氣體密度降低向上浮升，是火災沿樓梯間「向上延燒」最主要傳遞機制！"
        };
      }
      return {
        svg: `
          <svg viewBox="0 0 360 155" xmlns="http://www.w3.org/2000/svg">
            <rect width="360" height="155" fill="#0F172A"/>
            <circle class="svg-shock" cx="76" cy="74" r="36" fill="rgba(239,68,68,0.35)"/>
            <circle cx="76" cy="74" r="24" fill="#EF4444"/>
            <text x="76" y="72" fill="#FEF08A" font-size="11" font-weight="bold" text-anchor="middle">火源 T</text>
            <text x="76" y="85" fill="#FFF" font-size="9" text-anchor="middle">(K = ℃+273)</text>
            <!-- Electromagnetic wave arrows (no medium needed) -->
            <path class="svg-flow" d="M110 56 L248 56 M110 74 L248 74 M110 92 L248 92" stroke="#FACC15" stroke-width="3"/>
            <polygon points="256,74 244,68 244,80" fill="#FACC15"/>
            <text x="182" y="44" fill="#FDE047" font-size="11" font-weight="bold" text-anchor="middle">真空亦能傳播（電磁波）</text>
            <text x="182" y="114" fill="#FB923C" font-size="11" font-weight="bold" text-anchor="middle">E = ε · σ · T⁴（σ = 5.67×10⁻⁸）</text>
            <rect x="260" y="38" width="76" height="72" fill="#7C2D12" stroke="#F97316" stroke-width="2" rx="6"/>
            <text x="298" y="68" fill="#FEF3C7" font-size="11" font-weight="bold" text-anchor="middle">鄰棟延燒</text>
            <text x="298" y="86" fill="#FDE047" font-size="10" font-weight="bold" text-anchor="middle">T × 2 → E × 16!</text>
            <text x="180" y="142" fill="#CBD5E1" font-size="10" text-anchor="middle">高溫火場最霸道熱傳方式・閃燃與跨越防火巷延燒主因</text>
          </svg>`,
        caption: "【史蒂芬－波茲曼熱輻射定律】E = ε·σ·T⁴（必用絕對溫度 K = ℃ + 273）。絕對溫度變 2 倍，輻射熱通量直接暴增 2⁴ = 16 倍！不需介質，是閃燃與隔空延燒主因。"
      };
    }
  },

  "anim-plugholing": {
    title: "🌀 機械排煙正常 vs 抽孔現象 (Plugholing・114 申論真題)",
    defaultStep: "plugholing",
    tabs: [
      { id: "normal", label: "✅ 正常平穩排煙" },
      { id: "plugholing", label: "⚠️ 抽孔現象 (Plugholing)" }
    ],
    render(step) {
      if (step === "normal") {
        return {
          svg: `
            <svg viewBox="0 0 360 165" xmlns="http://www.w3.org/2000/svg">
              <rect width="360" height="165" fill="#0F172A"/>
              <rect x="26" y="32" width="308" height="118" fill="#1E293B" stroke="#94A3B8" stroke-width="2.5"/>
              <!-- Exhaust duct -->
              <rect x="150" y="8" width="60" height="26" fill="#334155" stroke="#38BDF8" stroke-width="2"/>
              <text x="180" y="24" fill="#38BDF8" font-size="10" font-weight="bold" text-anchor="middle">排煙口</text>
              <!-- Thick smoke layer -->
              <rect x="28" y="34" width="304" height="52" fill="rgba(100,116,139,0.75)"/>
              <text x="90" y="64" fill="#F8FAFC" font-size="10.5" font-weight="bold" text-anchor="middle">濃煙層（厚度 d 夠厚）</text>
              <!-- Smooth smoke intake -->
              <path class="svg-rise" d="M164 68 L164 36 M180 68 L180 36 M196 68 L196 36" stroke="#FACC15" stroke-width="3"/>
              <!-- Clean air zone -->
              <rect x="28" y="86" width="304" height="62" fill="rgba(14,165,233,0.16)"/>
              <text x="180" y="122" fill="#7DD3FC" font-size="11" font-weight="bold" text-anchor="middle">✅ 下層保持潔淨無煙・安全避難空間</text>
            </svg>`,
          caption: "【正常機械排煙】排煙量低於臨界排煙量 Vmax 且煙層夠厚時，排煙口 100% 抽走上層熱煙，下層空氣界線平穩，確保人員避難能見度。"
        };
      }
      return {
        svg: `
          <svg viewBox="0 0 360 165" xmlns="http://www.w3.org/2000/svg">
            <rect width="360" height="165" fill="#0F172A"/>
            <rect x="26" y="32" width="308" height="118" fill="#1E293B" stroke="#EF4444" stroke-width="2.5"/>
            <rect x="150" y="8" width="60" height="26" fill="#7F1D1D" stroke="#FCA5A5" stroke-width="2"/>
            <text x="180" y="24" fill="#FEF08A" font-size="10" font-weight="bold" text-anchor="middle">過大風速!</text>
            <!-- Thin smoke layer pierced by air cone -->
            <path d="M28 34 L332 34 L332 76 L216 76 Q180 42 144 76 L28 76 Z" fill="rgba(100,116,139,0.78)"/>
            <!-- Clean air sucked straight up into exhaust -->
            <path class="svg-rise" d="M180 132 L180 34" stroke="#38BDF8" stroke-width="4"/>
            <polygon points="180,26 173,38 187,38" fill="#38BDF8"/>
            <path class="svg-rise" d="M150 120 Q168 85 174 44" stroke="#7DD3FC" stroke-width="2.5" fill="none"/>
            <path class="svg-rise" d="M210 120 Q192 85 186 44" stroke="#7DD3FC" stroke-width="2.5" fill="none"/>
            <text x="78" y="60" fill="#FCA5A5" font-size="10" font-weight="bold" text-anchor="middle">濃煙排不出去</text>
            <text x="282" y="60" fill="#FCA5A5" font-size="10" font-weight="bold" text-anchor="middle">煙層反而下降!</text>
            <text x="180" y="142" fill="#FDE047" font-size="10.5" font-weight="bold" text-anchor="middle">⚠️ 穿孔捲吸下層潔淨空氣 → 排煙效率暴跌！</text>
          </svg>`,
        caption: "【抽孔現象 Plugholing（114 申論真題！）】單一排煙口風速過大或煙層厚度 d 過薄，導致吸穿煙層把下層「潔淨空氣」直接吸走！改善 4 招：①改設多個分散小排煙口；②降低單口排煙風速；③設防煙垂壁增加煙層厚度 d；④控制進氣補風口風速（≤1 m/s）。"
      };
    }
  },

  "anim-boilover-bleve": {
    title: "💥 油槽沸溢 (Boilover)・濺溢 (Slopover)・BLEVE 比較動畫",
    defaultStep: "boilover",
    tabs: [
      { id: "boilover", label: "🛢️ 沸溢 Boilover" },
      { id: "slopover", label: "💧 濺溢 Slopover" },
      { id: "bleve", label: "💣 BLEVE 火球" }
    ],
    render(step) {
      if (step === "slopover") {
        return {
          svg: `
            <svg viewBox="0 0 360 165" xmlns="http://www.w3.org/2000/svg">
              <rect width="360" height="165" fill="#0F172A"/>
              <rect x="95" y="62" width="170" height="90" fill="#78350F" stroke="#CBD5E1" stroke-width="3"/>
              <rect x="98" y="66" width="164" height="20" fill="#DC2626"/>
              <text x="180" y="80" fill="#FEF08A" font-size="9.5" font-weight="bold" text-anchor="middle">高溫油面表層 (&gt;100℃)</text>
              <!-- Water stream hitting surface -->
              <path class="svg-flow" d="M22 44 Q64 44 132 72" stroke="#38BDF8" stroke-width="4" fill="none"/>
              <text x="48" y="34" fill="#38BDF8" font-size="10" font-weight="bold" text-anchor="middle">外部射水</text>
              <!-- Surface splash -->
              <path class="svg-rise" d="M135 66 Q160 28 190 54 Q212 24 238 64" stroke="#F97316" stroke-width="4" fill="none"/>
              <text x="195" y="24" fill="#FDBA74" font-size="11" font-weight="bold" text-anchor="middle">表層汽化小噴濺（規模遠小於沸溢）</text>
              <text x="180" y="130" fill="#FDE68A" font-size="10" text-anchor="middle">冷油層（不需底部積水）</text>
            </svg>`,
          caption: "【濺溢 Slopover】救災射水直接打入高溫油面表層（>100℃）瞬間汽化將表層熱油濺出；範圍與破壞力遠小於沸溢，且不須槽底積水。"
        };
      }
      if (step === "bleve") {
        return {
          svg: `
            <svg viewBox="0 0 360 165" xmlns="http://www.w3.org/2000/svg">
              <rect width="360" height="165" fill="#0F172A"/>
              <!-- Fireball shock -->
              <circle class="svg-shock" cx="180" cy="64" r="54" fill="rgba(239,68,68,0.45)"/>
              <!-- Pressure vessel -->
              <rect x="90" y="72" width="180" height="62" rx="28" fill="#334155" stroke="#F87171" stroke-width="3"/>
              <!-- Vapor space (overheated!) -->
              <path d="M118 74 L242 74 Q268 74 268 100 L92 100 Q92 74 118 74 Z" fill="#991B1B"/>
              <text x="180" y="92" fill="#FEF08A" font-size="10" font-weight="bold" text-anchor="middle">氣相區鋼板過熱軟化破裂!</text>
              <!-- Superheated liquid -->
              <path d="M92 100 L268 100 Q268 132 242 132 L118 132 Q92 132 92 100 Z" fill="#0369A1"/>
              <text x="180" y="120" fill="#E0F2FE" font-size="10" font-weight="bold" text-anchor="middle">過熱液化氣瞬間閃蒸汽化</text>
              <!-- External fire baking vessel -->
              <path class="svg-flame" d="M135 156 Q155 130 180 144 Q205 128 225 156 Z" fill="#F97316"/>
              <text x="180" y="22" fill="#FCA5A5" font-size="11.5" font-weight="bold" text-anchor="middle">💥 BLEVE：沸騰液體膨脹蒸氣爆炸＋巨大輻射火球</text>
            </svg>`,
          caption: "【BLEVE 沸騰液體膨脹蒸氣爆炸】高壓液化氣槽（如 LPG 槽車）受外部火烤，液面上方「氣相區」鋼壁無液體吸熱而軟化破裂，內部過熱液體驟減壓瞬間汽化引燃巨大火球！防範：遠距大水量冷卻「氣相區」、嚴禁站槽體兩端。"
        };
      }
      return {
        svg: `
          <svg viewBox="0 0 360 165" xmlns="http://www.w3.org/2000/svg">
            <rect width="360" height="165" fill="#0F172A"/>
            <!-- Tank -->
            <rect x="95" y="56" width="170" height="98" fill="#78350F" stroke="#CBD5E1" stroke-width="3"/>
            <!-- Bottom water layer -->
            <rect x="98" y="132" width="164" height="20" fill="#0284C7"/>
            <text x="180" y="145" fill="#FFF" font-size="10" font-weight="bold" text-anchor="middle">② 儲槽底部積水層 (1:1700汽化膨脹!)</text>
            <!-- Downward heat wave -->
            <rect x="98" y="60" width="164" height="32" fill="#DC2626"/>
            <text x="180" y="79" fill="#FEF08A" font-size="10" font-weight="bold" text-anchor="middle">① 寬沸點原油產生高溫熱波 (200~300℃)</text>
            <path class="svg-fall" d="M140 94 L140 128 M220 94 L220 128" stroke="#FACC15" stroke-width="3.5"/>
            <polygon points="140,132 134,122 146,122" fill="#FACC15"/>
            <polygon points="220,132 214,122 226,122" fill="#FACC15"/>
            <!-- Massive eruption -->
            <path class="svg-flame" d="M105 56 Q140 6 180 28 Q220 4 255 56 Z" fill="#F97316"/>
            <text x="180" y="20" fill="#FEF08A" font-size="11" font-weight="bold" text-anchor="middle">③ 遇水沸騰噴發火柱（沸溢 Boilover）</text>
          </svg>`,
        caption: "【沸溢 Boilover 三必要條件】①油料具「寬沸點範圍」（如原油、重油，純汽油/酒精單一沸點不會沸溢！）；②槽底積水；③高溫熱波下傳速度 > 液面下降速度，遇底水瞬間膨脹約 1,700 倍猛烈噴發！"
      };
    }
  },

  "anim-extinguishing": {
    title: "🔺 燃燒四面體互動拆解（移除任一面 → 四大滅火原理）",
    defaultStep: "inhibit",
    tabs: [
      { id: "cool", label: "💧 移除熱能(冷卻)" },
      { id: "smother", label: "🫧 移除氧氣(窒息)" },
      { id: "starve", label: "⛽ 移除可燃物" },
      { id: "inhibit", label: "🧪 斷連鎖(抑制)" }
    ],
    render(step) {
      const cfg = {
        cool: { active: "熱能", color: "#38BDF8", method: "冷卻法 (Cooling)", agent: "水（比熱1、汽化潛熱 539 cal/g）、水霧", note: "把可燃物溫度降至閃火點或發火點以下；適用 A 類，禁用於 C 類帶電、D 類金屬。" },
        smother: { active: "助燃物 O₂", color: "#A78BFA", method: "窒息法 (Smothering)", agent: "CO₂、泡沫（抗酒精極性）、氮氣 IG-541", note: "將氧氣濃度稀釋至燃燒下限（約 15%）以下；CO₂ 須防人員缺氧窒息。" },
        starve: { active: "可燃物", color: "#34D399", method: "移除法 (Starvation)", agent: "關閉瓦斯閥、開闢防火線、油槽轉槽", note: "切斷燃料供給，使燃燒無以為繼。" },
        inhibit: { active: "連鎖反應", color: "#FACC15", method: "抑制法 / 負觸媒 (Inhibition)", agent: "ABC/BC 乾粉、海龍替代潔淨藥劑 (FM-200)", note: "捕捉燃燒自由基（H·、OH·）瞬間中斷有焰燃燒；但對無焰深層悶燒效果弱、易復燃。" }
      }[step] || { active: "連鎖反應", color: "#FACC15", method: "抑制法", agent: "乾粉/海龍", note: "" };

      return {
        svg: `
          <svg viewBox="0 0 360 155" xmlns="http://www.w3.org/2000/svg">
            <rect width="360" height="155" fill="#0F172A"/>
            <!-- Tetrahedron 4 faces -->
            <polygon points="105,22 40,132 170,132" fill="${step === "inhibit" ? "#451A03" : "#1E293B"}" stroke="${cfg.color}" stroke-width="2.5"/>
            <line x1="105" y1="22" x2="105" y2="96" stroke="#64748B" stroke-width="1.5"/>
            <line x1="40" y1="132" x2="105" y2="96" stroke="#64748B" stroke-width="1.5"/>
            <line x1="170" y1="132" x2="105" y2="96" stroke="#64748B" stroke-width="1.5"/>
            <text x="105" y="16" fill="${step === "cool" ? "#38BDF8" : "#CBD5E1"}" font-size="10.5" font-weight="bold" text-anchor="middle">${step === "cool" ? "✂️ 熱能" : "熱能"}</text>
            <text x="38" y="146" fill="${step === "starve" ? "#34D399" : "#CBD5E1"}" font-size="10.5" font-weight="bold" text-anchor="middle">${step === "starve" ? "✂️ 可燃物" : "可燃物"}</text>
            <text x="172" y="146" fill="${step === "smother" ? "#A78BFA" : "#CBD5E1"}" font-size="10.5" font-weight="bold" text-anchor="middle">${step === "smother" ? "✂️ 氧氣O₂" : "氧氣O₂"}</text>
            <text x="105" y="114" fill="${step === "inhibit" ? "#FACC15" : "#94A3B8"}" font-size="10" font-weight="bold" text-anchor="middle">${step === "inhibit" ? "✂️ 連鎖反應" : "連鎖反應"}</text>
            <!-- Result box on right -->
            <rect x="195" y="20" width="148" height="114" rx="12" fill="#1E293B" stroke="${cfg.color}" stroke-width="2"/>
            <text x="269" y="44" fill="${cfg.color}" font-size="12" font-weight="bold" text-anchor="middle">移除「${cfg.active}」</text>
            <text x="269" y="68" fill="#FFF" font-size="11.5" font-weight="bold" text-anchor="middle">${cfg.method}</text>
            <text x="269" y="92" fill="#CBD5E1" font-size="9.5" text-anchor="middle">代表藥劑／方式：</text>
            <text x="269" y="110" fill="#FDE68A" font-size="9.5" font-weight="bold" text-anchor="middle">${escapeHtml(cfg.agent.slice(0, 18))}</text>
            <text x="269" y="124" fill="#FDE68A" font-size="9.5" font-weight="bold" text-anchor="middle">${escapeHtml(cfg.agent.slice(18))}</text>
          </svg>`,
        caption: `【${cfg.method}】代表藥劑：${cfg.agent}。考點核心：${cfg.note}`
      };
    }
  },

  "anim-hazmat-warehouse": {
    title: "☣️ 公共危險物品倉庫（第21條）・防液堤（第37條）・安全距離（第13、14條）",
    defaultStep: "warehouse",
    tabs: [
      { id: "warehouse", label: "🏗️ 室內倉庫（第21條）" },
      { id: "dike", label: "🛢️ 儲槽防液堤（第37條）" },
      { id: "distance", label: "📏 安全距離（第13、14條）" }
    ],
    render(step) {
      if (step === "dike") {
        return {
          svg: `
            <svg viewBox="0 0 380 175" xmlns="http://www.w3.org/2000/svg">
              <rect width="380" height="175" fill="#0F172A"/>
              <text x="190" y="22" fill="#FACC15" font-size="11.5" font-weight="bold" text-anchor="middle">防液堤容量 ≥ 最大儲槽之 110%（儲槽定義 ＞ 600 公升）</text>
              <!-- Dike concrete walls -->
              <path d="M34 102 L52 102 L52 146 L328 146 L328 102 L346 102 L346 158 L34 158 Z" fill="#64748B"/>
              <!-- Liquid spill area -->
              <rect x="54" y="122" width="272" height="24" fill="rgba(245,158,11,0.38)"/>
              <!-- Main tank -->
              <rect x="82" y="42" width="84" height="104" fill="#1D4ED8" stroke="#93C5FD" stroke-width="2.5" rx="6"/>
              <ellipse cx="124" cy="42" rx="42" ry="7" fill="#3B82F6" stroke="#93C5FD" stroke-width="2"/>
              <text x="124" y="90" fill="#FFF" font-size="11.5" font-weight="bold" text-anchor="middle">最大儲槽</text>
              <text x="124" y="108" fill="#FDE047" font-size="10.5" font-weight="bold" text-anchor="middle">100% 容量</text>
              <!-- Secondary tank -->
              <rect x="206" y="68" width="72" height="78" fill="#0F766E" stroke="#5EEAD4" stroke-width="2" rx="6"/>
              <ellipse cx="242" cy="68" rx="36" ry="6" fill="#14B8A6" stroke="#5EEAD4" stroke-width="1.8"/>
              <text x="242" y="110" fill="#FFF" font-size="11" font-weight="bold" text-anchor="middle">次儲槽</text>
              <!-- Dike height label -->
              <line x1="356" y1="102" x2="356" y2="158" stroke="#FACC15" stroke-width="2"/>
              <text x="364" y="126" fill="#E2E8F0" font-size="9.5" text-anchor="middle">堤高</text>
              <text x="362" y="140" fill="#FACC15" font-size="10" font-weight="bold" text-anchor="middle">≥0.5m</text>
              <text x="190" y="170" fill="#CBD5E1" font-size="9.5" text-anchor="middle">面積上限 8 萬㎡ ｜ 逾 20 萬公秉堤高 ≥ 1m ｜ 排水閥平時關閉</text>
            </svg>`,
          caption: "【管理辦法第6、37～38條】儲槽＝容量超過 600 公升且不可移動；第四類室外儲槽防液堤容量須達「最大儲槽容量之 110% 以上」、堤高 ≥ 0.5m（儲槽合計逾 20 萬公秉堤高 ≥ 1m）、面積 ≤ 8 萬㎡、排水閥平時關閉。"
        };
      }
      if (step === "distance") {
        return {
          svg: `
            <svg viewBox="0 0 380 175" xmlns="http://www.w3.org/2000/svg">
              <rect width="380" height="175" fill="#0F172A"/>
              <rect x="16" y="48" width="76" height="74" fill="#B91C1C" stroke="#FACC15" stroke-width="2.2" rx="10"/>
              <text x="54" y="78" fill="#FFF" font-size="11" font-weight="bold" text-anchor="middle">公危製造</text>
              <text x="54" y="96" fill="#FEF08A" font-size="11" font-weight="bold" text-anchor="middle">處理場所</text>
              <!-- 4 clean distance bars -->
              <rect x="108" y="18" width="256" height="26" rx="7" fill="#1E293B" stroke="#EF4444" stroke-width="1.6"/>
              <text x="118" y="35" fill="#FCA5A5" font-size="11" font-weight="bold">50m 以上 → 古蹟、歷史建築</text>
              <rect x="108" y="50" width="228" height="26" rx="7" fill="#1E293B" stroke="#F97316" stroke-width="1.6"/>
              <text x="118" y="67" fill="#FDBA74" font-size="10.8" font-weight="bold">30m 以上 → 300人甲乙 / 20人醫院</text>
              <rect x="108" y="82" width="198" height="26" rx="7" fill="#1E293B" stroke="#FACC15" stroke-width="1.6"/>
              <text x="118" y="99" fill="#FEF08A" font-size="10.8" font-weight="bold">20m 以上 → 加油加氣・氣體儲槽</text>
              <rect x="108" y="114" width="170" height="26" rx="7" fill="#1E293B" stroke="#38BDF8" stroke-width="1.6"/>
              <text x="118" y="131" fill="#7DD3FC" font-size="10.5" font-weight="bold">10m 其他 ｜ 電線 5m / 3m</text>
              <text x="190" y="162" fill="#34D399" font-size="10.5" font-weight="bold" text-anchor="middle">🧱 設擋牆距離減半 ｜ 第14條保留空地：3m（達 10 倍為 5m）</text>
            </svg>`,
          caption: "【管理辦法第13條安全距離 & 第14條保留空地】安全距離口訣「50古蹟、30收容、20加油儲槽、10其他、電線5/3」，設有效擋牆得減半；保留空地未達 10 倍 3m、達 10 倍 5m（高閃火點 <100℃ 仍 3m）。"
        };
      }
      return {
        svg: `
          <svg viewBox="0 0 380 175" xmlns="http://www.w3.org/2000/svg">
            <rect width="380" height="175" fill="#0F172A"/>
            <!-- Light roof blowing up for pressure relief -->
            <polygon points="84,64 190,26 296,64" fill="#334155" stroke="#FACC15" stroke-width="2.5"/>
            <path class="svg-rise" d="M190 46 L190 14" stroke="#FACC15" stroke-width="3.5"/>
            <text x="190" y="16" fill="#FDE047" font-size="10.5" font-weight="bold" text-anchor="middle">輕質不燃屋頂（向上洩壓・禁設天花板！）</text>
            <!-- Single-story warehouse -->
            <rect x="90" y="64" width="200" height="78" fill="#1E293B" stroke="#F87171" stroke-width="3" rx="3"/>
            <text x="190" y="96" fill="#FFF" font-size="12.5" font-weight="bold" text-anchor="middle">獨立專用一層建築</text>
            <text x="190" y="118" fill="#FCA5A5" font-size="11.5" font-weight="bold" text-anchor="middle">樓地板面積 ≤ 1,000 ㎡</text>
            <!-- Height dimension -->
            <line x1="308" y1="64" x2="308" y2="142" stroke="#38BDF8" stroke-width="2.2"/>
            <line x1="302" y1="64" x2="314" y2="64" stroke="#38BDF8" stroke-width="2"/>
            <line x1="302" y1="142" x2="314" y2="142" stroke="#38BDF8" stroke-width="2"/>
            <text x="342" y="106" fill="#38BDF8" font-size="11.5" font-weight="bold" text-anchor="middle">高 ≤ 6m</text>
            <!-- Open space -->
            <line x1="20" y1="142" x2="88" y2="142" stroke="#34D399" stroke-width="3.5"/>
            <text x="54" y="160" fill="#34D399" font-size="10" font-weight="bold" text-anchor="middle">保留空地</text>
            <text x="225" y="160" fill="#CBD5E1" font-size="10" text-anchor="middle">牆壁・柱・地板：防火構造 ｜ 樑：不燃材料</text>
          </svg>`,
        caption: "【管理辦法第21條室內儲存倉庫鐵律】年年必考 5 個數字與構造：①獨立專用「一層」；②簷高/高度 ≤ 6m（常騙 7m！）；③單庫 ≤ 1,000㎡；④輕質不燃屋頂；⑤「不得設置天花板」！"
      };
    }
  },

  "anim-lpg-cascade": {
    title: "🔥 管理辦法第73-1條：液化石油氣（LPG）串接四級距圖解（上限 1,000kg）",
    defaultStep: "t300",
    tabs: [
      { id: "t80", label: "① 80–120kg" },
      { id: "t120", label: "② 120–300kg" },
      { id: "t300", label: "③ 300–600kg" },
      { id: "t600", label: "④ 600–1000kg" }
    ],
    render(step) {
      const cfg = {
        t80: {
          lv: 1,
          cylCount: 1,
          badge: "第 1 級：80 ～ 120 公斤",
          rule1: "室外放置（室內須通風＋氣體漏氣警報器）",
          rule2: "嚴禁煙火・室溫 ≤ 40℃・直立固定・軟管 ≤ 1.8m"
        },
        t120: {
          lv: 2,
          cylCount: 2,
          badge: "第 2 級：超過 120 ～ 300 公斤（累加第 1 級）",
          rule1: "新增：容器與用火設備保持 2 公尺以上安全距離",
          rule2: "含第 1 級全部規定（直立固定・軟管 ≤ 1.8m・≤ 40℃）"
        },
        t300: {
          lv: 3,
          cylCount: 3,
          badge: "第 3 級：超過 300 ～ 600 公斤（累加前 2 級）",
          rule1: "新增：自動緊急遮斷裝置 ＋ 圍牆/柵欄 ＋ 聯絡人標示板",
          rule2: "新增：輕質不燃防雨頂棚（高度 ≥ 2.5 公尺）"
        },
        t600: {
          lv: 4,
          cylCount: 4,
          badge: "第 4 級：超過 600 ～ 1,000 公斤（最高上限！）",
          rule1: "新增：距第一類保護物 16.97m / 第二類保護物 11.31m",
          rule2: "硬上限：總串接使用量絕對不可超過 1,000 公斤！"
        }
      }[step] || { lv: 3, cylCount: 3, badge: "第 3 級", rule1: "", rule2: "" };

      const cylPositions = [58, 92, 126, 160].slice(0, cfg.cylCount);
      const cylSvg = cylPositions.map((cx) => `
        <rect x="${cx - 12}" y="62" width="24" height="44" rx="8" fill="#475569" stroke="#CBD5E1" stroke-width="2"/>
        <rect x="${cx - 6}" y="54" width="12" height="9" rx="2" fill="#94A3B8"/>
        <rect x="${cx - 10}" y="78" width="20" height="8" fill="#EF4444"/>
        <text x="${cx}" y="85" fill="#FFF" font-size="6.5" font-weight="bold" text-anchor="middle">LPG</text>
      `).join("");

      return {
        svg: `
          <svg viewBox="0 0 380 190" xmlns="http://www.w3.org/2000/svg">
            <rect width="380" height="190" fill="#0F172A"/>
            <!-- Top header badge -->
            <rect x="16" y="10" width="348" height="24" rx="12" fill="#7F1D1D" stroke="#FACC15" stroke-width="1.5"/>
            <text x="190" y="26" fill="#FEF08A" font-size="11.2" font-weight="bold" text-anchor="middle">${escapeHtml(cfg.badge)}</text>

            <!-- Illustrated LPG station -->
            <rect x="24" y="42" width="176" height="72" rx="10" fill="#1E293B" stroke="${cfg.lv >= 3 ? "#FACC15" : "#475569"}" stroke-width="${cfg.lv >= 3 ? 2 : 1.5}" stroke-dasharray="${cfg.lv >= 3 ? "none" : "5 3"}"/>
            ${cfg.lv >= 3 ? `<path d="M22 44 L112 34 L202 44" fill="none" stroke="#38BDF8" stroke-width="3"/><text x="160" y="54" fill="#7DD3FC" font-size="8.5" font-weight="bold">頂棚 ≥2.5m</text>` : ""}
            ${cylSvg}
            ${cfg.lv >= 3 ? `<circle class="svg-pulse" cx="182" cy="70" r="8" fill="#EF4444" stroke="#FEF08A" stroke-width="1.5"/><text x="182" y="73" fill="#FFF" font-size="7.5" font-weight="bold" text-anchor="middle">遮</text>` : ""}

            <!-- Right visual safety indicator -->
            <rect x="214" y="42" width="150" height="72" rx="10" fill="#1E293B" stroke="#38BDF8" stroke-width="1.5"/>
            ${cfg.lv === 1 ? `
              <text x="289" y="65" fill="#7DD3FC" font-size="11" font-weight="bold" text-anchor="middle">🔔 基礎安全配備</text>
              <text x="289" y="84" fill="#E2E8F0" font-size="10" text-anchor="middle">氣體漏氣警報器</text>
              <text x="289" y="101" fill="#FDE047" font-size="10" font-weight="bold" text-anchor="middle">軟管 ≤ 1.8m・≤ 40℃</text>
            ` : cfg.lv === 2 ? `
              <path class="svg-flow" d="M226 78 L314 78" stroke="#FACC15" stroke-width="3"/>
              <path class="svg-flame" d="M328 96 Q336 68 344 78 Q350 66 354 96 Z" fill="#F97316"/>
              <text x="272" y="66" fill="#FEF08A" font-size="11.5" font-weight="bold" text-anchor="middle">距火源 ≥ 2m</text>
              <text x="272" y="98" fill="#CBD5E1" font-size="9.5" text-anchor="middle">隔離用火設備</text>
            ` : cfg.lv === 3 ? `
              <text x="289" y="62" fill="#FEF08A" font-size="11" font-weight="bold" text-anchor="middle">🛑 超過 300kg 必裝</text>
              <text x="289" y="81" fill="#FCA5A5" font-size="10.5" font-weight="bold" text-anchor="middle">自動緊急遮斷裝置</text>
              <text x="289" y="99" fill="#7DD3FC" font-size="9.5" text-anchor="middle">圍牆＋頂棚≥2.5m＋標示板</text>
            ` : `
              <text x="289" y="62" fill="#FCA5A5" font-size="11" font-weight="bold" text-anchor="middle">📏 保護物安全距離</text>
              <text x="289" y="82" fill="#FEF08A" font-size="10.5" font-weight="bold" text-anchor="middle">第一類：16.97 公尺</text>
              <text x="289" y="100" fill="#7DD3FC" font-size="10.5" font-weight="bold" text-anchor="middle">第二類：11.31 公尺</text>
            `}

            <!-- Clean bottom requirement box -->
            <rect x="16" y="124" width="348" height="54" rx="10" fill="#1E3A5F" stroke="#60A5FA" stroke-width="1.4"/>
            <text x="28" y="146" fill="#FEF08A" font-size="10.8" font-weight="bold">✅ ${escapeHtml(cfg.rule1)}</text>
            <text x="28" y="166" fill="#E2E8F0" font-size="10">${escapeHtml(cfg.rule2)}</text>
          </svg>`,
        caption: "【MOJ 核實管理辦法第73-1條】點選上方級距看配備累加！兩大考場必考陷阱：①「自動緊急遮斷裝置」是超過 300kg 才強制（80kg 是漏氣警報器）；②總串接上限為「1,000 公斤」；另第73-2條新建建築物 LPG 容器應置室外（10kg 以下除外）。"
      };
    }
  },

  "anim-fire-law-fines": {
    title: "💰 113 年消防法最新罰則階梯＆營業場所直罰圖解",
    defaultStep: "info",
    tabs: [
      { id: "info", label: "🏭 工廠資訊權（第43-1條）" },
      { id: "biz", label: "🏪 營業 vs 非營業（第37、40條）" },
      { id: "hazmat", label: "☣️ 公危與石化廠（第42、35-1條）" }
    ],
    render(step) {
      if (step === "biz") {
        return {
          svg: `
            <svg viewBox="0 0 380 175" xmlns="http://www.w3.org/2000/svg">
              <rect width="380" height="175" fill="#0F172A"/>
              <!-- Left: Business Direct Fine -->
              <rect x="14" y="14" width="170" height="148" rx="12" fill="#7F1D1D" stroke="#FACC15" stroke-width="2"/>
              <text x="99" y="38" fill="#FEF08A" font-size="12.5" font-weight="bold" text-anchor="middle">🏪 供營業使用場所</text>
              <rect x="30" y="48" width="138" height="22" rx="11" fill="#DC2626"/>
              <text x="99" y="63" fill="#FFF" font-size="10.5" font-weight="bold" text-anchor="middle">不先勸導・直接開罰！</text>
              <text x="99" y="92" fill="#FECACA" font-size="10.5" text-anchor="middle">第 37 條 設備／住警器／防焰</text>
              <text x="99" y="112" fill="#FEF08A" font-size="14" font-weight="bold" text-anchor="middle">2 萬 ～ 30 萬元</text>
              <text x="99" y="136" fill="#FCA5A5" font-size="10" text-anchor="middle">第 40 條 防火管理</text>
              <text x="99" y="151" fill="#FDE68A" font-size="9.8" font-weight="bold" text-anchor="middle">重大損害之虞得勒令停工</text>

              <!-- Right: Non-Business Notice First -->
              <rect x="196" y="14" width="170" height="148" rx="12" fill="#1E293B" stroke="#38BDF8" stroke-width="2"/>
              <text x="281" y="38" fill="#7DD3FC" font-size="12.5" font-weight="bold" text-anchor="middle">🏠 非營業／程序違規</text>
              <rect x="212" y="48" width="138" height="22" rx="11" fill="#0369A1"/>
              <text x="281" y="63" fill="#FFF" font-size="10.5" font-weight="bold" text-anchor="middle">先通知限改・未改才罰</text>
              <text x="281" y="92" fill="#CBD5E1" font-size="10.5" text-anchor="middle">第 37 條 設備／防焰未改</text>
              <text x="281" y="110" fill="#38BDF8" font-size="12.5" font-weight="bold" text-anchor="middle">2 萬 ～ 30 萬元</text>
              <text x="281" y="134" fill="#FDE047" font-size="10" font-weight="bold" text-anchor="middle">⚠️ 第 40 條第 3 項 非營業防火管理</text>
              <text x="281" y="152" fill="#FACC15" font-size="12.5" font-weight="bold" text-anchor="middle">僅 2 萬 ～ 10 萬元！</text>
            </svg>`,
          caption: "【超高頻陷阱對比】第37條非營業限改未改是「2～30萬」，但第40條第3項非營業防火管理、未於 15 日內報備查、防災中心服勤違規限改未改是「2～10萬」！且第40條第1項有重大損害之虞得「勒令停工」。"
        };
      }
      if (step === "hazmat") {
        return {
          svg: `
            <svg viewBox="0 0 380 175" xmlns="http://www.w3.org/2000/svg">
              <rect width="380" height="175" fill="#0F172A"/>
              <!-- Tier 1 -->
              <rect x="16" y="16" width="348" height="44" rx="10" fill="#991B1B" stroke="#FACC15" stroke-width="2"/>
              <text x="28" y="34" fill="#FEF08A" font-size="11.5" font-weight="bold">消防法第 42 條第 2 項（重罰構造設備）</text>
              <text x="28" y="51" fill="#FFF" font-size="10.5">位置・構造・設備不符標準 → 處管理權人 2 萬 ～ 150 萬元</text>
              <!-- Tier 2 -->
              <rect x="16" y="68" width="348" height="44" rx="10" fill="#1E3A5F" stroke="#38BDF8" stroke-width="1.6"/>
              <text x="28" y="86" fill="#7DD3FC" font-size="11.5" font-weight="bold">消防法第 42 條第 1、4、5 項（管理與計畫）</text>
              <text x="28" y="103" fill="#E0F2FE" font-size="10.5">儲存搬運安全管理 / 30 倍保安監督＆防災計畫 → 2 萬 ～ 30 萬元</text>
              <!-- Tier 3 -->
              <rect x="16" y="120" width="348" height="44" rx="10" fill="#3B0764" stroke="#C084FC" stroke-width="1.6"/>
              <text x="28" y="138" fill="#E9D5FF" font-size="11.5" font-weight="bold">消防法第 35-1 條（石化／3,000 倍廠區專條）</text>
              <text x="28" y="155" fill="#F3E8FF" font-size="10.5">未即時通報 10 ～ 50 萬 ｜ 規避妨礙進入 2 ～ 10 萬（非第 43-1 條）</text>
            </svg>`,
          caption: "【MOJ 精準項次拆分】第42條不可混記！構造設備（第42條第2項）是 2～150 萬；安全管理（第1項）與 30 倍防災計畫（第4、5項）是 2～30 萬；石化/3,000倍廠區（第19-1條）罰則獨立規定在第35-1條！"
        };
      }
      return {
        svg: `
          <svg viewBox="0 0 380 192" xmlns="http://www.w3.org/2000/svg">
            <rect width="380" height="192" fill="#0F172A"/>
            <text x="190" y="20" fill="#FACC15" font-size="11" font-weight="bold" text-anchor="middle">消防法第 43-1 條：工廠救災資訊權四階罰鍰（處管理權人）</text>
            <!-- 4 clean ascending bars -->
            <rect x="20" y="130" width="76" height="46" rx="8" fill="#0284C7"/>
            <text x="58" y="122" fill="#7DD3FC" font-size="11" font-weight="bold" text-anchor="middle">2～150萬</text>
            <text x="58" y="150" fill="#FFF" font-size="10.5" font-weight="bold" text-anchor="middle">第 4 項</text>
            <text x="58" y="166" fill="#E0F2FE" font-size="9.5" text-anchor="middle">未設標示板</text>

            <rect x="108" y="104" width="76" height="72" rx="8" fill="#D97706"/>
            <text x="146" y="96" fill="#FDE68A" font-size="11" font-weight="bold" text-anchor="middle">5～300萬</text>
            <text x="146" y="136" fill="#FFF" font-size="10.5" font-weight="bold" text-anchor="middle">第 1 項</text>
            <text x="146" y="154" fill="#FEF3C7" font-size="9.5" text-anchor="middle">未給配置圖</text>

            <rect x="196" y="78" width="76" height="98" rx="8" fill="#EA580C"/>
            <text x="234" y="70" fill="#FDBA74" font-size="11" font-weight="bold" text-anchor="middle">10～500萬</text>
            <text x="234" y="124" fill="#FFF" font-size="10.5" font-weight="bold" text-anchor="middle">第 2 項</text>
            <text x="234" y="142" fill="#FFEDD5" font-size="9.5" text-anchor="middle">未給化品圖</text>

            <rect class="svg-pulse" x="284" y="50" width="76" height="126" rx="8" fill="#DC2626" stroke="#FACC15" stroke-width="2"/>
            <text x="322" y="42" fill="#FACC15" font-size="11" font-weight="bold" text-anchor="middle">50～1000萬</text>
            <text x="322" y="104" fill="#FFF" font-size="10.5" font-weight="bold" text-anchor="middle">第 3 項</text>
            <text x="322" y="122" fill="#FEF08A" font-size="9.5" font-weight="bold" text-anchor="middle">未派專人</text>
            <text x="322" y="138" fill="#FEE2E2" font-size="8.5" text-anchor="middle">無化品 5-300</text>
          </svg>`,
        caption: "【明揚大火修法 S 級必考】口訣「板 2-150、圖 5-300、化 10-500、人 50-1000」；處罰對象均為「管理權人」，其中第43-1條第4項危害風險標示板平時未設即開罰，不須等火災發生！"
      };
    }
  },

  "anim-ems-system": {
    title: "🚑 緊急醫療救護法：救護全流程・114 EMT 新制・衛生機關罰則圖解",
    defaultStep: "flow",
    tabs: [
      { id: "flow", label: "🚨 救護全流程" },
      { id: "emt", label: "🩺 114 EMT 三級新制" },
      { id: "fines", label: "💰 罰則 5 階速查" }
    ],
    render(step) {
      if (step === "emt") {
        return {
          svg: `
            <svg viewBox="0 0 380 182" xmlns="http://www.w3.org/2000/svg">
              <rect width="380" height="182" fill="#0F172A"/>
              <text x="190" y="19" fill="#6EE7B7" font-size="11.2" font-weight="bold" text-anchor="middle">114/01/01 施行：救護技術員（EMT）三級業務與複訓</text>
              <!-- EMT-1 -->
              <rect x="14" y="28" width="112" height="140" rx="12" fill="#064E3B" stroke="#34D399" stroke-width="2"/>
              <text x="70" y="49" fill="#6EE7B7" font-size="12" font-weight="bold" text-anchor="middle">EMT-1</text>
              <text x="70" y="64" fill="#A7F3D0" font-size="9.5" text-anchor="middle">第 13 條・初級</text>
              <rect x="24" y="72" width="92" height="20" rx="10" fill="#047857"/>
              <text x="70" y="85" fill="#FEF08A" font-size="9.5" font-weight="bold" text-anchor="middle">3 年複訓 24 hr</text>
              <text x="70" y="108" fill="#FFF" font-size="9.5" text-anchor="middle">CPR・AED・給氧</text>
              <text x="70" y="126" fill="#FDE047" font-size="9.5" font-weight="bold" text-anchor="middle">🆕 抽吸分泌物</text>
              <text x="70" y="143" fill="#FDE047" font-size="9.5" font-weight="bold" text-anchor="middle">🆕 12 導程心電圖</text>
              <text x="70" y="159" fill="#FDE047" font-size="9.5" font-weight="bold" text-anchor="middle">🆕 測血糖/口服糖</text>

              <!-- EMT-2 -->
              <rect x="134" y="28" width="112" height="140" rx="12" fill="#78350F" stroke="#FACC15" stroke-width="2"/>
              <text x="190" y="49" fill="#FDE68A" font-size="12" font-weight="bold" text-anchor="middle">EMT-2</text>
              <text x="190" y="64" fill="#FDE68A" font-size="9.5" text-anchor="middle">第 14 條・中級</text>
              <rect x="144" y="72" width="92" height="20" rx="10" fill="#B45309"/>
              <text x="190" y="85" fill="#FEF08A" font-size="9.5" font-weight="bold" text-anchor="middle">3 年複訓 72 hr</text>
              <text x="190" y="108" fill="#FFF" font-size="9.5" text-anchor="middle">含 EMT-1 全項</text>
              <text x="190" y="126" fill="#FFF" font-size="9.5" text-anchor="middle">周邊靜脈輸液</text>
              <text x="190" y="143" fill="#FFF" font-size="9.5" text-anchor="middle">LMA 聲門上呼吸道</text>
              <text x="190" y="159" fill="#FDE047" font-size="9.5" font-weight="bold" text-anchor="middle">EpiPen・NTG・EtCO₂</text>

              <!-- EMT-P -->
              <rect x="254" y="28" width="112" height="140" rx="12" fill="#7F1D1D" stroke="#F87171" stroke-width="2"/>
              <text x="310" y="49" fill="#FCA5A5" font-size="12" font-weight="bold" text-anchor="middle">EMT-P</text>
              <text x="310" y="64" fill="#FECACA" font-size="9.5" text-anchor="middle">第 15 條・高級</text>
              <rect x="264" y="72" width="92" height="20" rx="10" fill="#B91C1C"/>
              <text x="310" y="85" fill="#FEF08A" font-size="9.5" font-weight="bold" text-anchor="middle">3 年複訓 96 hr</text>
              <text x="310" y="108" fill="#FFF" font-size="9.5" text-anchor="middle">依預立醫療流程</text>
              <text x="310" y="126" fill="#FFF" font-size="9.5" text-anchor="middle">氣管插管・給藥</text>
              <text x="310" y="143" fill="#FFF" font-size="9.5" text-anchor="middle">手動電擊・節律器</text>
              <text x="310" y="159" fill="#FDE047" font-size="9.5" font-weight="bold" text-anchor="middle">指導醫師核簽！</text>
            </svg>`,
          caption: "【114/01/01 施行最新 EMT 辦法！】舊補習班講義已過時！現行第13條已將「抽吸呼吸道分泌物、12 導程心電圖、血糖監測及給予口服葡萄糖」下放給 EMT-1；第11條懷孕/重病/服役屆滿 3 個月前可申請展延 1 年！"
        };
      }
      if (step === "fines") {
        return {
          svg: `
            <svg viewBox="0 0 380 218" xmlns="http://www.w3.org/2000/svg">
              <rect width="380" height="218" fill="#0F172A"/>
              <text x="190" y="18" fill="#FACC15" font-size="11.2" font-weight="bold" text-anchor="middle">緊急醫療救護法：地方衛生機關罰鍰 5 階梯（第 41～47 條）</text>

              <!-- Row 1: 41 -->
              <rect x="14" y="26" width="352" height="30" rx="8" fill="#991B1B" stroke="#FCA5A5" stroke-width="1.2"/>
              <rect x="20" y="31" width="112" height="20" rx="6" fill="#450A0A"/>
              <text x="76" y="45" fill="#FEF08A" font-size="10.2" font-weight="bold" text-anchor="middle">第 41 條｜10～50萬</text>
              <text x="140" y="45" fill="#FFF" font-size="10.2" font-weight="bold">出勤未達 2 人・擅設救護車・加護車違規</text>

              <!-- Row 2: 42 -->
              <rect x="14" y="61" width="352" height="30" rx="8" fill="#9A3412" stroke="#FDBA74" stroke-width="1.2"/>
              <rect x="20" y="66" width="112" height="20" rx="6" fill="#431407"/>
              <text x="76" y="80" fill="#FFEDD5" font-size="10.2" font-weight="bold" text-anchor="middle">第 42 條｜6～30萬</text>
              <text x="140" y="80" fill="#FFF" font-size="10.2" font-weight="bold">濫用警鳴紅燈・未存紀錄 7 年・超收費用</text>

              <!-- Row 3: 43 -->
              <rect x="14" y="96" width="352" height="30" rx="8" fill="#854D0E" stroke="#FDE047" stroke-width="1.2"/>
              <rect x="20" y="101" width="112" height="20" rx="6" fill="#422006"/>
              <text x="76" y="115" fill="#FEF9C3" font-size="10.2" font-weight="bold" text-anchor="middle">第 43 條｜5～25萬</text>
              <text x="140" y="115" fill="#FFF" font-size="10.2" font-weight="bold">拒受年度檢查・不從指揮派遣・拒派救護車</text>

              <!-- Row 4: 44/45 -->
              <rect x="14" y="131" width="352" height="30" rx="8" fill="#1E3A5F" stroke="#7DD3FC" stroke-width="1.2"/>
              <rect x="20" y="136" width="112" height="20" rx="6" fill="#0C4A6E"/>
              <text x="76" y="150" fill="#E0F2FE" font-size="10.2" font-weight="bold" text-anchor="middle">第44/45條｜1～5萬</text>
              <text x="140" y="150" fill="#FFF" font-size="10.2" font-weight="bold">未併病歷(限改) ｜ 越界救護・洩密(直罰)</text>

              <!-- Row 5: 46/47 -->
              <rect x="14" y="166" width="352" height="30" rx="8" fill="#065F46" stroke="#6EE7B7" stroke-width="1.2"/>
              <rect x="20" y="171" width="112" height="20" rx="6" fill="#064E3B"/>
              <text x="76" y="185" fill="#D1FAE5" font-size="10" font-weight="bold" text-anchor="middle">第46/47條｜5千-2.5萬</text>
              <text x="140" y="185" fill="#FFF" font-size="10.2" font-weight="bold">外觀/消毒(限改) ｜ 冒用名稱・未填紀錄(直罰)</text>

              <text x="190" y="211" fill="#FACC15" font-size="10" font-weight="bold" text-anchor="middle">第 51 條：廢照 3 年內不得再申請 ｜ 第 52 條：地方衛生主管機關裁罰</text>
            </svg>`,
          caption: "【MOJ 核實緊醫法罰則口訣】「41 十至五十、42 六至三十、43 五至二十五；44 偶限改／45 奇直罰（1～5 萬）；46 偶限改／47 奇直罰（5 千～2.5 萬）」！全部由直轄市、縣（市）衛生主管機關處罰（第52條）。"
        };
      }
      return {
        svg: `
          <svg viewBox="0 0 380 195" xmlns="http://www.w3.org/2000/svg">
            <rect width="380" height="195" fill="#0F172A"/>
            <!-- Top Illustrated Scene: 119 Signal -> Animated Ambulance -> Hospital -->
            <!-- 119 Dispatch Icon -->
            <circle class="svg-shock" cx="56" cy="36" r="18" fill="rgba(56,189,248,0.28)"/>
            <circle cx="56" cy="36" r="13" fill="#0284C7" stroke="#7DD3FC" stroke-width="1.8"/>
            <text x="56" y="40" fill="#FFF" font-size="10" font-weight="bold" text-anchor="middle">119</text>
            <path class="svg-flow" d="M76 36 L136 36" stroke="#FACC15" stroke-width="3"/>
            <polygon points="142,36 132,31 132,41" fill="#FACC15"/>

            <!-- Illustrated Ambulance Silhouette -->
            <g>
              <rect x="150" y="20" width="54" height="30" rx="5" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.5"/>
              <path d="M204 26 L220 26 L226 36 L226 50 L204 50 Z" fill="#E2E8F0" stroke="#CBD5E1" stroke-width="1.5"/>
              <rect x="207" y="29" width="12" height="9" rx="2" fill="#38BDF8"/>
              <rect x="150" y="39" width="76" height="4" fill="#DC2626"/>
              <!-- Red Cross on ambulance -->
              <rect x="173" y="24" width="4" height="12" fill="#DC2626"/>
              <rect x="169" y="28" width="12" height="4" fill="#DC2626"/>
              <!-- Pulsing emergency beacon -->
              <rect class="svg-pulse" x="184" y="13" width="12" height="7" rx="3" fill="#EF4444" stroke="#FEF08A" stroke-width="1"/>
              <!-- Wheels -->
              <circle cx="166" cy="51" r="6" fill="#1E293B" stroke="#94A3B8" stroke-width="2"/>
              <circle cx="212" cy="51" r="6" fill="#1E293B" stroke="#94A3B8" stroke-width="2"/>
            </g>

            <path class="svg-flow" d="M234 36 L292 36" stroke="#34D399" stroke-width="3"/>
            <polygon points="298,36 288,31 288,41" fill="#34D399"/>

            <!-- Hospital Icon -->
            <rect x="304" y="16" width="40" height="38" rx="6" fill="#064E3B" stroke="#34D399" stroke-width="1.8"/>
            <rect x="321" y="23" width="6" height="18" fill="#EF4444"/>
            <rect x="315" y="29" width="18" height="6" fill="#EF4444"/>
            <text x="324" y="50" fill="#A7F3D0" font-size="8" font-weight="bold" text-anchor="middle">急救醫院</text>

            <!-- 3 Spacious Flow Cards -->
            <rect x="14" y="66" width="110" height="68" rx="10" fill="#1E3A5F" stroke="#38BDF8" stroke-width="1.6"/>
            <text x="69" y="85" fill="#7DD3FC" font-size="11" font-weight="bold" text-anchor="middle">① 指揮中心</text>
            <text x="69" y="102" fill="#FEF08A" font-size="9.8" font-weight="bold" text-anchor="middle">第 12 條・限送醫前</text>
            <text x="69" y="119" fill="#E2E8F0" font-size="9.2" text-anchor="middle">不指揮民間救護車</text>

            <rect x="135" y="66" width="110" height="68" rx="10" fill="#7F1D1D" stroke="#FACC15" stroke-width="1.6"/>
            <text x="190" y="85" fill="#FEF08A" font-size="11" font-weight="bold" text-anchor="middle">② 救護隊與車輛</text>
            <text x="190" y="102" fill="#FFF" font-size="9.8" font-weight="bold" text-anchor="middle">第 14 條・1 車 7 人</text>
            <text x="190" y="119" fill="#FDE68A" font-size="9.2" text-anchor="middle">第 18 條・出勤 ≥2 人</text>

            <rect x="256" y="66" width="110" height="68" rx="10" fill="#064E3B" stroke="#34D399" stroke-width="1.6"/>
            <text x="311" y="85" fill="#6EE7B7" font-size="11" font-weight="bold" text-anchor="middle">③ 送醫與紀錄</text>
            <text x="311" y="102" fill="#FFF" font-size="9.8" font-weight="bold" text-anchor="middle">第 29 條・就近適當</text>
            <text x="311" y="119" fill="#A7F3D0" font-size="9.2" text-anchor="middle">第 34 條・保存 7 年</text>

            <!-- Bottom Key Rule Banner -->
            <rect x="14" y="144" width="352" height="42" rx="10" fill="#1E293B" stroke="#94A3B8" stroke-width="1.4"/>
            <text x="190" y="161" fill="#FACC15" font-size="10.5" font-weight="bold" text-anchor="middle">第 26 條 救護三地點：①現場 ②送醫途中 ③抵院醫護處置前</text>
            <text x="190" y="177" fill="#FCA5A5" font-size="9.8" text-anchor="middle">🚫 不含醫院急診室內！ ｜ 第 21 條 地方衛生每年檢查一次</text>
          </svg>`,
        caption: "【緊急醫療救護法全流程 6 大條號一次記牢】第12條指揮中心（限送醫前）→ 第14條 1 車 7 人專職過半 → 第18條出勤至少 2 人 → 第26條三地點（不含急診室）→ 第29條就近適當醫院 → 第34條紀錄保存 7 年！"
      };
    }
  },

  "anim-ev-battery": {
    title: "🔋 電動車／鋰電池火災：熱失控機理・劇毒危害・115 實證搶救圖解",
    defaultStep: "runaway",
    tabs: [
      { id: "runaway", label: "🔥 熱失控四階段" },
      { id: "toxicity", label: "☠️ 毒氣與 HF 危害" },
      { id: "tactics", label: "🚒 115 實證 SOP＆禁忌" }
    ],
    render(step) {
      if (step === "toxicity") {
        return {
          svg: `
            <svg viewBox="0 0 380 190" xmlns="http://www.w3.org/2000/svg">
              <rect width="380" height="190" fill="#0F172A"/>
              <text x="190" y="20" fill="#FACC15" font-size="11.2" font-weight="bold" text-anchor="middle">UL FSRI 實測：鋰電池熱失控未燃排氣組成＆致命毒物</text>

              <!-- Left: Gas Composition Bars -->
              <rect x="14" y="30" width="178" height="104" rx="10" fill="#1E293B" stroke="#38BDF8" stroke-width="1.5"/>
              <text x="103" y="48" fill="#7DD3FC" font-size="10.2" font-weight="bold" text-anchor="middle">未燃排氣主成分（極易閃爆）</text>

              <text x="24" y="68" fill="#CBD5E1" font-size="10">CO₂</text>
              <rect x="56" y="58" width="84" height="12" rx="4" fill="#64748B"/>
              <text x="146" y="68" fill="#E2E8F0" font-size="10" font-weight="bold">29.0%</text>

              <text x="24" y="88" fill="#FEF08A" font-size="10" font-weight="bold">H₂</text>
              <rect class="svg-pulse" x="56" y="78" width="83" height="12" rx="4" fill="#F59E0B"/>
              <text x="146" y="88" fill="#FEF08A" font-size="10" font-weight="bold">28.7%</text>

              <text x="24" y="108" fill="#FCA5A5" font-size="10" font-weight="bold">CO</text>
              <rect x="56" y="98" width="77" height="12" rx="4" fill="#EF4444"/>
              <text x="146" y="108" fill="#FCA5A5" font-size="10" font-weight="bold">26.7%</text>

              <text x="24" y="126" fill="#A7F3D0" font-size="10">烴類</text>
              <rect x="56" y="116" width="46" height="12" rx="4" fill="#10B981"/>
              <text x="108" y="126" fill="#A7F3D0" font-size="10" font-weight="bold">15.5%</text>

              <!-- Right: Fatal Toxins -->
              <rect x="200" y="30" width="166" height="104" rx="10" fill="#450A0A" stroke="#F87171" stroke-width="1.6"/>
              <text x="283" y="48" fill="#FCA5A5" font-size="10.2" font-weight="bold" text-anchor="middle">☠️ 兩大隱形致死毒物</text>
              <text x="210" y="68" fill="#FEF08A" font-size="10.2" font-weight="bold">① 氫氟酸 HF（溶骨阻鈣）</text>
              <text x="210" y="83" fill="#FECACA" font-size="9.2">電解質遇水／汗水解生成</text>
              <text x="210" y="97" fill="#FECACA" font-size="9.2">50～250 ppm 數分鐘致死</text>
              <text x="210" y="114" fill="#93C5FD" font-size="10.2" font-weight="bold">② 正極重金屬微粒</text>
              <text x="210" y="128" fill="#E0F2FE" font-size="9">鎳超 IDLH(10mg/m³)・鈷・錳</text>

              <!-- Bottom Protection Banner -->
              <rect x="14" y="142" width="352" height="40" rx="9" fill="#3B0764" stroke="#C084FC" stroke-width="1.5"/>
              <text x="190" y="159" fill="#F3E8FF" font-size="10.2" font-weight="bold" text-anchor="middle">⚠️ 氫氣爆炸範圍 4%～75% 極廣！密閉排氣遇火源即爆燃</text>
              <text x="190" y="175" fill="#DDD6FE" font-size="9.5" text-anchor="middle">全程（含殘火與移交）強制佩戴 SCBA ＋ 現場初步水霧除污！</text>
            </svg>`,
          caption: "【UL FSRI 氣體實證】鋰電池熱失控釋出近 29% 氫氣（H₂ 爆炸範圍 4–75%）與 27% 一氧化碳；電解質 LiPF₆ 遇水/汗生成劇毒氫氟酸（HF），煙流鎳微粒常超 NIOSH IDLH（10 mg/m³）！"
        };
      }
      if (step === "tactics") {
        return {
          svg: `
            <svg viewBox="0 0 380 195" xmlns="http://www.w3.org/2000/svg">
              <rect width="380" height="195" fill="#0F172A"/>
              <text x="190" y="19" fill="#6EE7B7" font-size="11.2" font-weight="bold" text-anchor="middle">消防署 115/09 實證搶救三步驟＆三大鐵律禁忌</text>

              <!-- Step 1 -->
              <rect x="14" y="28" width="110" height="68" rx="10" fill="#1E3A5F" stroke="#38BDF8" stroke-width="1.6"/>
              <text x="69" y="46" fill="#7DD3FC" font-size="10.5" font-weight="bold" text-anchor="middle">① 快壓車廂明火</text>
              <text x="69" y="62" fill="#FFF" font-size="10" font-weight="bold" text-anchor="middle">＜75秒・≤200加侖</text>
              <text x="69" y="76" fill="#BAE6FD" font-size="9" text-anchor="middle">約 757L 阻斷延燒</text>
              <text x="69" y="90" fill="#FDE68A" font-size="8.8" text-anchor="middle">隔離帶 ≥5 公尺</text>

              <path class="svg-flow" d="M126 62 L135 62" stroke="#FACC15" stroke-width="2.5"/>
              <!-- Step 2 -->
              <rect x="137" y="28" width="110" height="68" rx="10" fill="#064E3B" stroke="#34D399" stroke-width="1.6"/>
              <text x="192" y="46" fill="#6EE7B7" font-size="10.5" font-weight="bold" text-anchor="middle">② 管理燃燒/冷卻</text>
              <text x="192" y="62" fill="#FFF" font-size="9.5" text-anchor="middle">IP67完好→管理燃燒</text>
              <text x="192" y="76" fill="#A7F3D0" font-size="9" text-anchor="middle">外殼破損→持續冷卻</text>
              <text x="192" y="90" fill="#FDE68A" font-size="8.8" text-anchor="middle">儲能站警戒 ≥100m</text>

              <path class="svg-flow" d="M249 62 L258 62" stroke="#FACC15" stroke-width="2.5"/>
              <!-- Step 3 -->
              <rect x="260" y="28" width="106" height="68" rx="10" fill="#312E81" stroke="#818CF8" stroke-width="1.6"/>
              <text x="313" y="46" fill="#C7D2FE" font-size="10.5" font-weight="bold" text-anchor="middle">③ 防復燃移交</text>
              <text x="313" y="62" fill="#FFF" font-size="9.5" font-weight="bold" text-anchor="middle">TIC 監測 ≥45 分</text>
              <text x="313" y="76" fill="#E0E7FF" font-size="9" text-anchor="middle">無煙無聲確認降溫</text>
              <text x="313" y="90" fill="#FDE68A" font-size="8.8" text-anchor="middle">平板拖吊・淨空≥15m</text>

              <!-- 3 Prohibitions -->
              <rect x="14" y="106" width="352" height="80" rx="10" fill="#7F1D1D" stroke="#F87171" stroke-width="1.8"/>
              <text x="190" y="123" fill="#FEF08A" font-size="10.8" font-weight="bold" text-anchor="middle">🚫 116 必考三大救災禁忌（破除舊迷思！）</text>
              <text x="24" y="142" fill="#FFF" font-size="9.5">❌ 嚴禁室內／地下室用滅火毯（蓄氫氣爆燃）且禁搭車底噴嘴！</text>
              <text x="24" y="159" fill="#FFF" font-size="9.5">❌ 嚴禁撬棒或穿刺噴嘴「刺穿」電池包（防短路爆燃與高壓觸電）</text>
              <text x="24" y="176" fill="#FECACA" font-size="9.5">❌ 嚴禁貿然打開冒煙「儲能貨櫃門」（防爆燃）；並截流重金屬廢水</text>
            </svg>`,
          caption: "【消防署 115/09 實證突破】EV 與燃油車自由燃燒 HRR Max 皆約 5–10 MW！勿對密封電池包盲目狂灌水：先 <75 秒快壓車廂、完整密封採管理性燃燒＋周邊防護、室內禁用滅火毯、TIC 監測 ≥45 分鐘＋暫存區 ≥15m 淨空！"
        };
      }
      return {
        svg: `
          <svg viewBox="0 0 380 202" xmlns="http://www.w3.org/2000/svg">
            <rect width="380" height="202" fill="#0F172A"/>
            <text x="190" y="18" fill="#FACC15" font-size="11.2" font-weight="bold" text-anchor="middle">電動車底盤鋰電池「熱失控」視覺剖面＆四階段連鎖</text>

            <!-- Top Illustrated EV Car with Underbody Battery Pack, Jetting Flame & White Smoke -->
            <!-- Rising White Toxic Smoke Plume -->
            <ellipse class="svg-rise" cx="272" cy="40" rx="22" ry="12" fill="rgba(226,232,240,0.45)"/>
            <ellipse class="svg-rise" cx="305" cy="34" rx="28" ry="14" fill="rgba(203,213,225,0.35)"/>
            <text x="316" y="54" fill="#E2E8F0" font-size="9" font-weight="bold" text-anchor="middle">白煙 (H₂/CO/HF)</text>

            <!-- EV Car Silhouette -->
            <path d="M52 72 L78 44 L168 42 L208 62 L238 66 L242 84 L46 84 Z" fill="#1E293B" stroke="#94A3B8" stroke-width="2"/>
            <!-- Car Windows -->
            <path d="M84 48 L128 47 L128 63 L69 63 Z" fill="#0EA5E9" opacity="0.45"/>
            <path d="M134 47 L166 47 L194 63 L134 63 Z" fill="#0EA5E9" opacity="0.45"/>
            <!-- Glowing Underbody Lithium Battery Pack -->
            <rect class="svg-pulse" x="94" y="75" width="102" height="11" rx="3" fill="#DC2626" stroke="#FEF08A" stroke-width="1.6"/>
            <text x="145" y="83" fill="#FEF08A" font-size="7.5" font-weight="bold" text-anchor="middle">底盤高壓電池包 (IP67)</text>
            <!-- Wheels -->
            <circle cx="80" cy="86" r="11" fill="#0F172A" stroke="#CBD5E1" stroke-width="2.5"/>
            <circle cx="208" cy="86" r="11" fill="#0F172A" stroke="#CBD5E1" stroke-width="2.5"/>
            <!-- Side Jetting Flame (2.5m) -->
            <path class="svg-flame" d="M236 78 Q266 64 294 76 Q270 84 236 86 Z" fill="#F97316"/>
            <path class="svg-flame" d="M238 80 Q258 72 276 78 Q258 83 238 84 Z" fill="#FEF08A"/>
            <text x="304" y="84" fill="#FDBA74" font-size="9.5" font-weight="bold" text-anchor="middle">2.5m 噴射焰！</text>

            <!-- 4 Crisp Stages Below -->
            <rect x="12" y="106" width="84" height="58" rx="8" fill="#1E3A5F" stroke="#38BDF8" stroke-width="1.5"/>
            <text x="54" y="122" fill="#7DD3FC" font-size="10" font-weight="bold" text-anchor="middle">① SEI 膜分解</text>
            <text x="54" y="138" fill="#FEF08A" font-size="10.2" font-weight="bold" text-anchor="middle">80–120℃</text>
            <text x="54" y="154" fill="#CBD5E1" font-size="8.6" text-anchor="middle">放熱產氣起始</text>

            <rect x="103" y="106" width="84" height="58" rx="8" fill="#78350F" stroke="#FBBF24" stroke-width="1.5"/>
            <text x="145" y="122" fill="#FDE68A" font-size="10" font-weight="bold" text-anchor="middle">② 隔膜熔融</text>
            <text x="145" y="138" fill="#FEF08A" font-size="10.2" font-weight="bold" text-anchor="middle">130–170℃</text>
            <text x="145" y="154" fill="#FED7AA" font-size="8.6" text-anchor="middle">內短路排白煙</text>

            <rect x="194" y="106" width="84" height="58" rx="8" fill="#9A3412" stroke="#FB923C" stroke-width="1.8"/>
            <text x="236" y="122" fill="#FFEDD5" font-size="10" font-weight="bold" text-anchor="middle">③ 正極釋氧</text>
            <text x="236" y="138" fill="#FEF08A" font-size="10.2" font-weight="bold" text-anchor="middle">180–250℃</text>
            <text x="236" y="154" fill="#FEF08A" font-size="8.8" font-weight="bold" text-anchor="middle">自產O₂禁窒息</text>

            <rect class="svg-pulse" x="285" y="106" width="83" height="58" rx="8" fill="#7F1D1D" stroke="#F87171" stroke-width="2"/>
            <text x="326" y="122" fill="#FCA5A5" font-size="10" font-weight="bold" text-anchor="middle">④ 噴射爆燃</text>
            <text x="326" y="138" fill="#FEF08A" font-size="9.8" font-weight="bold" text-anchor="middle">＞300–1000℃</text>
            <text x="326" y="154" fill="#FECACA" font-size="8.6" text-anchor="middle">殘餘電能復燃</text>

            <text x="190" y="185" fill="#FDE68A" font-size="9.6" font-weight="bold" text-anchor="middle">🔥 三元鋰(NMC)自產 O₂；磷酸鐵鋰(LFP)較穩但排氣 H₂ 仍極易爆燃！</text>
          </svg>`,
        caption: "【116 S級必背四階段】80–120℃ SEI膜分解 → 130–170℃ 隔膜熔融內短路 → 180–250℃ 正極熱分解「自產 O₂」（窒息法失效元凶！）→ >300–1,000℃ 2.5m 噴射火焰＆連鎖傳播，撲滅後因殘餘電能極易延遲復燃！"
      };
    }
  },

  "anim-disaster-system": {
    title: "🌪️ 災害防救法：中央四組織・三級計畫檢討・警戒區第55條＆搜救費",
    defaultStep: "org",
    tabs: [
      { id: "org", label: "🏛️ 中央四組織（第7條）" },
      { id: "plan", label: "📅 三級計畫檢討" },
      { id: "zone", label: "🚧 警戒區罰則＆搜救費" }
    ],
    render(step) {
      if (step === "plan") {
        return {
          svg: `
            <svg viewBox="0 0 380 185" xmlns="http://www.w3.org/2000/svg">
              <rect width="380" height="185" fill="#0F172A"/>
              <text x="190" y="20" fill="#FACC15" font-size="11.2" font-weight="bold" text-anchor="middle">災害防救三級計畫架構＆法定定期檢討年限（細則第 6～8 條）</text>

              <!-- Tier 1: Basic Plan -->
              <rect x="76" y="32" width="228" height="36" rx="10" fill="#991B1B" stroke="#FACC15" stroke-width="2"/>
              <text x="190" y="49" fill="#FEF08A" font-size="11.5" font-weight="bold" text-anchor="middle">① 災害防救基本計畫（中央會報核定）</text>
              <text x="190" y="63" fill="#FFF" font-size="9.8" font-weight="bold" text-anchor="middle">每 5 年檢討一次（最高位階・由行政院會報核定）</text>

              <path class="svg-fall" d="M190 69 L190 82" stroke="#FACC15" stroke-width="3"/>

              <!-- Tier 2: Operational Plan -->
              <rect x="44" y="84" width="292" height="36" rx="10" fill="#1E3A5F" stroke="#38BDF8" stroke-width="1.8"/>
              <text x="190" y="101" fill="#7DD3FC" font-size="11.5" font-weight="bold" text-anchor="middle">② 災害防救業務計畫（中央主管部會／公共事業）</text>
              <text x="190" y="115" fill="#E0F2FE" font-size="9.8" font-weight="bold" text-anchor="middle">每 2 年檢討一次（依基本計畫擬訂・報中央會報核定）</text>

              <path class="svg-fall" d="M190 121 L190 134" stroke="#38BDF8" stroke-width="3"/>

              <!-- Tier 3: Regional Plan -->
              <rect x="14" y="136" width="352" height="36" rx="10" fill="#064E3B" stroke="#34D399" stroke-width="1.8"/>
              <text x="190" y="153" fill="#6EE7B7" font-size="11.5" font-weight="bold" text-anchor="middle">③ 地區災害防救計畫（直轄市・縣市・鄉鎮市區）</text>
              <text x="190" y="167" fill="#D1FAE5" font-size="9.8" font-weight="bold" text-anchor="middle">每 2 年檢討一次（不得牴觸上位計畫・報中央會報備查）</text>
            </svg>`,
          caption: "【三級計畫年限口訣「基 5 業 2 地 2」】依災防法施行細則第6、7、8條：基本計畫「每 5 年」檢討；業務計畫、地區計畫皆「每 2 年」檢討！縣市地區計畫由縣市會報核定後報中央會報「備查」（非核定）。"
        };
      }
      if (step === "zone") {
        return {
          svg: `
            <svg viewBox="0 0 380 188" xmlns="http://www.w3.org/2000/svg">
              <rect width="380" height="188" fill="#0F172A"/>
              <text x="190" y="20" fill="#FACC15" font-size="11.2" font-weight="bold" text-anchor="middle">闖入災害警戒區罰鍰對比 ＆ 第 30 條第 3 項搜救費追償</text>

              <!-- Left: Disaster Law Art 55 -->
              <rect x="14" y="32" width="172" height="92" rx="12" fill="#7F1D1D" stroke="#FACC15" stroke-width="2"/>
              <text x="100" y="54" fill="#FEF08A" font-size="12" font-weight="bold" text-anchor="middle">🚧 災防法第 55 條</text>
              <rect x="30" y="62" width="140" height="22" rx="11" fill="#DC2626"/>
              <text x="100" y="77" fill="#FFF" font-size="10.5" font-weight="bold" text-anchor="middle">直接罰！無須先勸導</text>
              <text x="100" y="101" fill="#FEF08A" font-size="14" font-weight="bold" text-anchor="middle">5 萬 ～ 25 萬元</text>
              <text x="100" y="117" fill="#FECACA" font-size="9.2" text-anchor="middle">擅闖颱風/土石流警戒區</text>

              <!-- Right: Fire Law Art 36 comparison -->
              <rect x="194" y="32" width="172" height="92" rx="12" fill="#1E293B" stroke="#38BDF8" stroke-width="1.8"/>
              <text x="280" y="54" fill="#7DD3FC" font-size="12" font-weight="bold" text-anchor="middle">🚒 消防法第 36 條對照</text>
              <rect x="210" y="62" width="140" height="22" rx="11" fill="#0369A1"/>
              <text x="280" y="77" fill="#FFF" font-size="10.5" font-weight="bold" text-anchor="middle">火災現場警戒區</text>
              <text x="280" y="101" fill="#38BDF8" font-size="14" font-weight="bold" text-anchor="middle">1 萬 ～ 5 萬元</text>
              <text x="280" y="117" fill="#CBD5E1" font-size="9.2" text-anchor="middle">不聽從火場指揮官管制</text>

              <!-- Bottom: Rescue Fee Art 30(3) -->
              <rect x="14" y="134" width="352" height="44" rx="10" fill="#064E3B" stroke="#34D399" stroke-width="1.6"/>
              <text x="190" y="153" fill="#FEF08A" font-size="10.8" font-weight="bold" text-anchor="middle">🏔️ 災防法第 30 條第 3 項：強闖警戒區遇難 → 追償搜救費！</text>
              <text x="190" y="170" fill="#D1FAE5" font-size="9.5" text-anchor="middle">由直轄市、縣（市）政府以「書面」命當事人繳納（須有過失且違反管制）</text>
            </svg>`,
          caption: "【114/115 雙年狂考】① 111 年修法後災防法第55條已刪除「經勸導不聽」，強闖颱風/登山警戒區即直接處「5～25 萬」；② 消防法第36條火場警戒區為「1～5 萬」；③ 遇難搜救費依第30條第3項由地方政府「書面」命繳納！"
        };
      }
      return {
        svg: `
          <svg viewBox="0 0 380 192" xmlns="http://www.w3.org/2000/svg">
            <rect width="380" height="192" fill="#0F172A"/>
            <text x="190" y="19" fill="#FACC15" font-size="11.2" font-weight="bold" text-anchor="middle">災害防救法第 7 條：中央四大防救組織架構（111 修法精簡版）</text>

            <!-- Top Center: Executive Yuan -->
            <rect x="105" y="28" width="170" height="32" rx="10" fill="#991B1B" stroke="#FACC15" stroke-width="2"/>
            <text x="190" y="43" fill="#FEF08A" font-size="11" font-weight="bold" text-anchor="middle">第 1 項：中央災防會報</text>
            <text x="190" y="56" fill="#FFF" font-size="9" text-anchor="middle">行政院設・院長任召集人</text>

            <!-- Connecting lines -->
            <path class="svg-flow" d="M140 60 L95 78 M240 60 L285 78" stroke="#FACC15" stroke-width="2"/>

            <!-- Row 2 Left & Right -->
            <rect x="14" y="78" width="170" height="58" rx="10" fill="#1E3A5F" stroke="#38BDF8" stroke-width="1.6"/>
            <text x="99" y="96" fill="#7DD3FC" font-size="10.8" font-weight="bold" text-anchor="middle">第 2 項：執行與幕僚</text>
            <text x="99" y="113" fill="#FFF" font-size="9.8" text-anchor="middle">行政院災防委員會</text>
            <text x="99" y="128" fill="#BAE6FD" font-size="9.5" font-weight="bold" text-anchor="middle">＋ 行政院災防辦公室</text>

            <rect x="196" y="78" width="170" height="58" rx="10" fill="#064E3B" stroke="#34D399" stroke-width="1.6"/>
            <text x="281" y="96" fill="#6EE7B7" font-size="10.8" font-weight="bold" text-anchor="middle">第 3 項：科學與諮詢</text>
            <text x="281" y="113" fill="#FFF" font-size="9.8" text-anchor="middle">災防專家諮詢委員會</text>
            <text x="281" y="128" fill="#A7F3D0" font-size="9.5" font-weight="bold" text-anchor="middle">＋ 國家災防科技中心</text>

            <!-- Bottom Full Row: National Rescue Command Center + Reform Note -->
            <rect x="14" y="146" width="352" height="38" rx="9" fill="#312E81" stroke="#818CF8" stroke-width="1.5"/>
            <text x="190" y="162" fill="#FEF08A" font-size="10.5" font-weight="bold" text-anchor="middle">第 4 項：行政院國家搜救指揮中心（統籌海陸空重大搜救）</text>
            <text x="190" y="177" fill="#C7D2FE" font-size="9.2" text-anchor="middle">⚠️ 111 年修法已刪除舊第 5、6 項（內政部特種搜救隊移列條文他處）</text>
          </svg>`,
        caption: "【災防法第7條申論必背】中央四大組織：①第1項中央災防會報（院長召集）；②第2項災防委員會＋災防辦；③第3項專家諮詢＋災防科技中心；④第4項行政院國搜中心。特別留意 111 年已刪除舊第5、6項！"
      };
    }
  },

  "anim-electric-spontaneous": {
    title: "⚡ 電氣火災（積污導電・金原・亞酸化銅）＆自然發火五大機制圖解",
    defaultStep: "tracking",
    tabs: [
      { id: "tracking", label: "⚡ 積污導電＆金原現象" },
      { id: "overload", label: "🔌 半斷線＆亞酸化銅" },
      { id: "spontaneous", label: "🔥 自然發火五大機制" }
    ],
    render(step) {
      if (step === "overload") {
        return {
          svg: `
            <svg viewBox="0 0 380 192" xmlns="http://www.w3.org/2000/svg">
              <rect width="380" height="192" fill="#0F172A"/>
              <text x="190" y="19" fill="#FACC15" font-size="11.2" font-weight="bold" text-anchor="middle">局部高電阻發熱雙殺：半斷線 ＆ 亞酸化銅增殖現象</text>

              <!-- Top Panel: Half-broken wire -->
              <rect x="14" y="29" width="352" height="72" rx="10" fill="#1E293B" stroke="#F97316" stroke-width="1.6"/>
              <text x="26" y="46" fill="#FDBA74" font-size="10.5" font-weight="bold">① 電線半斷線（局部截面積驟縮 → 電阻 R 飆升）</text>
              <!-- Wire left & right -->
              <rect x="26" y="60" width="110" height="14" rx="4" fill="#B45309" stroke="#F59E0B" stroke-width="1.2"/>
              <line x1="136" y1="67" x2="188" y2="67" stroke="#EF4444" stroke-width="3"/>
              <path class="svg-pulse" d="M148 56 L176 78 M176 56 L148 78" stroke="#FACC15" stroke-width="2" opacity="0.8"/>
              <circle class="svg-shock" cx="162" cy="67" r="11" fill="rgba(239,68,68,0.45)"/>
              <rect x="188" y="60" width="90" height="14" rx="4" fill="#B45309" stroke="#F59E0B" stroke-width="1.2"/>
              <text x="162" y="92" fill="#FEF08A" font-size="9.2" font-weight="bold" text-anchor="middle">焦耳熱 Q = I²Rt 熔斷起火！</text>
              <text x="322" y="66" fill="#CBD5E1" font-size="9" text-anchor="middle">常見於重壓</text>
              <text x="322" y="80" fill="#FCA5A5" font-size="9" font-weight="bold" text-anchor="middle">反覆彎折處</text>

              <!-- Bottom Panel: Cu2O glowing contact -->
              <rect x="14" y="110" width="352" height="72" rx="10" fill="#3B0764" stroke="#C084FC" stroke-width="1.6"/>
              <text x="26" y="127" fill="#E9D5FF" font-size="10.5" font-weight="bold">② 接觸不良：亞酸化銅 (Cu₂O) 增殖發熱現象</text>
              <rect x="26" y="142" width="92" height="14" rx="3" fill="#D97706"/>
              <ellipse class="svg-pulse" cx="128" cy="149" rx="16" ry="12" fill="#DC2626" stroke="#FEF08A" stroke-width="1.6"/>
              <text x="128" y="152" fill="#FFF" font-size="8.2" font-weight="bold" text-anchor="middle">Cu₂O</text>
              <rect x="138" y="142" width="92" height="14" rx="3" fill="#D97706"/>
              <text x="128" y="173" fill="#FDE68A" font-size="9" font-weight="bold" text-anchor="middle">銅接點鬆動→氧化生成高阻 Cu₂O→正回饋暴熱</text>
              <rect x="242" y="135" width="114" height="36" rx="7" fill="#1E1B4B" stroke="#818CF8" stroke-width="1.2"/>
              <text x="299" y="150" fill="#FEF08A" font-size="9" font-weight="bold" text-anchor="middle">電流未超載！</text>
              <text x="299" y="164" fill="#C7D2FE" font-size="8.8" text-anchor="middle">無熔絲開關不會跳脫</text>
            </svg>`,
          caption: "【電氣火災高頻盲點】①半斷線：多芯絞線部分斷裂致殘餘線芯電流密度暴增、依 Q=I²Rt 局部高熱；②亞酸化銅(Cu₂O)增殖：銅接點鬆動微振動氧化生成高阻 Cu₂O，發熱加速氧化成惡性循環，且因未超額定電流，斷路器不會跳脫！"
        };
      }
      if (step === "spontaneous") {
        return {
          svg: `
            <svg viewBox="0 0 380 198" xmlns="http://www.w3.org/2000/svg">
              <rect width="380" height="198" fill="#0F172A"/>
              <text x="190" y="18" fill="#FACC15" font-size="11" font-weight="bold" text-anchor="middle">自然發火五大發熱機制 ＆ 蓄熱發火條件（發熱＞散熱）</text>

              <!-- 5 compact mechanism cards -->
              <rect x="12" y="27" width="114" height="58" rx="8" fill="#7F1D1D" stroke="#F87171" stroke-width="1.5"/>
              <text x="69" y="43" fill="#FEF08A" font-size="10" font-weight="bold" text-anchor="middle">① 氧化熱</text>
              <text x="69" y="58" fill="#FFF" font-size="8.8" text-anchor="middle">乾性油／亞麻仁油</text>
              <text x="69" y="73" fill="#FECACA" font-size="8.4" font-weight="bold" text-anchor="middle">碘價越高越易自燃</text>

              <rect x="133" y="27" width="114" height="58" rx="8" fill="#78350F" stroke="#FBBF24" stroke-width="1.5"/>
              <text x="190" y="43" fill="#FEF08A" font-size="10" font-weight="bold" text-anchor="middle">② 分解熱</text>
              <text x="190" y="58" fill="#FFF" font-size="8.8" text-anchor="middle">硝化纖維／賽璐珞</text>
              <text x="190" y="73" fill="#FDE68A" font-size="8.4" font-weight="bold" text-anchor="middle">第五類自反應物質</text>

              <rect x="254" y="27" width="114" height="58" rx="8" fill="#1E3A5F" stroke="#38BDF8" stroke-width="1.5"/>
              <text x="311" y="43" fill="#7DD3FC" font-size="10" font-weight="bold" text-anchor="middle">③ 吸附熱</text>
              <text x="311" y="58" fill="#FFF" font-size="8.8" text-anchor="middle">活性碳／木炭粉</text>
              <text x="311" y="73" fill="#BAE6FD" font-size="8.4" font-weight="bold" text-anchor="middle">多孔隙吸附氣體放熱</text>

              <rect x="44" y="93" width="138" height="52" rx="8" fill="#064E3B" stroke="#34D399" stroke-width="1.5"/>
              <text x="113" y="109" fill="#6EE7B7" font-size="10" font-weight="bold" text-anchor="middle">④ 發酵熱（微生物）</text>
              <text x="113" y="124" fill="#FFF" font-size="8.8" text-anchor="middle">潮濕乾草・堆肥・穀倉</text>
              <text x="113" y="138" fill="#A7F3D0" font-size="8.4" text-anchor="middle">先微生物升溫→再化學氧化</text>

              <rect x="198" y="93" width="138" height="52" rx="8" fill="#312E81" stroke="#818CF8" stroke-width="1.5"/>
              <text x="267" y="109" fill="#C7D2FE" font-size="10" font-weight="bold" text-anchor="middle">⑤ 聚合熱（單體）</text>
              <text x="267" y="124" fill="#FFF" font-size="8.8" text-anchor="middle">苯乙烯・環氧乙烷・氰化氫</text>
              <text x="267" y="138" fill="#E0E7FF" font-size="8.4" text-anchor="middle">須加聚合抑制劑並低溫避光</text>

              <!-- Bottom Prevention Rule -->
              <rect x="12" y="153" width="356" height="36" rx="8" fill="#1E293B" stroke="#FACC15" stroke-width="1.5"/>
              <text x="190" y="168" fill="#FEF08A" font-size="9.8" font-weight="bold" text-anchor="middle">🔑 自燃防制四招：降溫・通風散熱・降低堆疊高度(防蓄熱)・控濕隔氧</text>
              <text x="190" y="182" fill="#CBD5E1" font-size="8.8" text-anchor="middle">蓄熱鐵律：比表面積大＋導熱率小(易蓄熱)＋環境高溫 → 最易自然發火！</text>
            </svg>`,
          caption: "【自然發火必背五機制】口訣「氧分吸發聚」：氧化熱（亞麻仁油碘價＞130乾性油）、分解熱（硝化纖維/賽璐珞）、吸附熱（活性碳）、發酵熱（乾草堆肥）、聚合熱（苯乙烯/環氧乙烷）。當「發熱速度＞散熱速度」即蓄熱自燃！"
        };
      }
      return {
        svg: `
          <svg viewBox="0 0 380 194" xmlns="http://www.w3.org/2000/svg">
            <rect width="380" height="194" fill="#0F172A"/>
            <text x="190" y="18" fill="#FACC15" font-size="11" font-weight="bold" text-anchor="middle">絕緣體碳化起火雙星：積污導電 (Tracking) vs 金原現象</text>

            <!-- Left: Tracking on plug -->
            <rect x="12" y="28" width="174" height="122" rx="10" fill="#1E293B" stroke="#38BDF8" stroke-width="1.6"/>
            <text x="99" y="45" fill="#7DD3FC" font-size="10.5" font-weight="bold" text-anchor="middle">⚡ 積污導電（Tracking）</text>
            <!-- Plug body & two prongs -->
            <rect x="64" y="54" width="70" height="24" rx="5" fill="#475569" stroke="#94A3B8" stroke-width="1.5"/>
            <rect x="78" y="78" width="8" height="24" fill="#CBD5E1"/>
            <rect x="112" y="78" width="8" height="24" fill="#CBD5E1"/>
            <!-- Dust & moisture bridge + sparks -->
            <path class="svg-pulse" d="M86 88 Q99 81 112 88" fill="none" stroke="#EF4444" stroke-width="3.5" stroke-dasharray="3 2"/>
            <path class="svg-flame" d="M95 82 Q99 70 104 82 Z" fill="#FACC15"/>
            <text x="99" y="116" fill="#FEF08A" font-size="9" font-weight="bold" text-anchor="middle">灰塵＋水氣→微放電碳化通路</text>
            <text x="99" y="131" fill="#CBD5E1" font-size="8.6" text-anchor="middle">絕緣破壞→樹枝狀炭痕→起火</text>
            <text x="99" y="144" fill="#93C5FD" font-size="8.5" text-anchor="middle">多見於潮濕老舊插頭兩極間</text>

            <!-- Right: Kinhara phenomenon -->
            <rect x="194" y="28" width="174" height="122" rx="10" fill="#451A03" stroke="#F59E0B" stroke-width="1.6"/>
            <text x="281" y="45" fill="#FDE68A" font-size="10.5" font-weight="bold" text-anchor="middle">🪵 金原現象（炭化導電）</text>
            <!-- Wooden wall + leaking wire -->
            <rect x="218" y="58" width="126" height="44" rx="4" fill="#78350F" stroke="#D97706" stroke-width="1.4"/>
            <text x="281" y="73" fill="#FEF3C7" font-size="8.5" text-anchor="middle">建築木材受長期微漏電</text>
            <path class="svg-pulse" d="M236 86 Q260 76 282 88 Q304 78 326 86" fill="none" stroke="#F97316" stroke-width="3"/>
            <text x="281" y="97" fill="#FACC15" font-size="8.4" font-weight="bold" text-anchor="middle">水分蒸發→石墨化導電炭道</text>
            <text x="281" y="116" fill="#FEF08A" font-size="9" font-weight="bold" text-anchor="middle">長期小電流→木材低溫炭化</text>
            <text x="281" y="131" fill="#FED7AA" font-size="8.6" text-anchor="middle">炭層導電性增→局部赤熱著火</text>
            <text x="281" y="144" fill="#FDBA74" font-size="8.5" text-anchor="middle">特點：歷時數月～數年才起火</text>

            <rect x="12" y="158" width="356" height="28" rx="8" fill="#7F1D1D" stroke="#F87171" stroke-width="1.4"/>
            <text x="190" y="176" fill="#FEF08A" font-size="9.5" font-weight="bold" text-anchor="middle">🎯 區分口訣：插頭絕緣表面灰塵水氣 ＝ 積污導電；木材受潮漏電長期炭化 ＝ 金原現象！</text>
          </svg>`,
        caption: "【116 電氣火災必考分辨】積污導電（Tracking）發生於插頭/絕緣體表面受潮積塵產生微小電弧碳化通路；金原現象則為木材等有機建材長期受潮漏電，水分蒸發後木材逐漸炭化形成石墨導電路徑最終引燃！"
      };
    }
  },

  "anim-fire-calc-formulas": {
    title: "🧮 116 火災學必考計算公式速解圖解（危險度・勒沙特列・A√H・T⁴）",
    defaultStep: "flammability",
    tabs: [
      { id: "flammability", label: "💥 危險度 H＆勒沙特列" },
      { id: "ventilation", label: "🚪 開口因子 A√H＆川越率" },
      { id: "heat", label: "🌡️ T⁴ 輻射＆水汽化吸熱" }
    ],
    render(step) {
      if (step === "ventilation") {
        return {
          svg: `
            <svg viewBox="0 0 380 194" xmlns="http://www.w3.org/2000/svg">
              <rect width="380" height="194" fill="#0F172A"/>
              <text x="190" y="19" fill="#FACC15" font-size="11" font-weight="bold" text-anchor="middle">通風控制燃燒：開口因子 A√H ＆ 川越燃燒速率 R = 5.5 A√H</text>

              <!-- Compartment window diagram -->
              <rect x="18" y="32" width="142" height="106" rx="8" fill="#1E293B" stroke="#94A3B8" stroke-width="2"/>
              <rect x="52" y="54" width="74" height="62" fill="#0C4A6E" stroke="#38BDF8" stroke-width="2"/>
              <text x="89" y="82" fill="#FEF08A" font-size="10.5" font-weight="bold" text-anchor="middle">開口面積 A</text>
              <text x="89" y="98" fill="#7DD3FC" font-size="9.5" text-anchor="middle">寬 B × 高 H</text>
              <!-- Height indicator -->
              <line x1="134" y1="54" x2="134" y2="116" stroke="#FACC15" stroke-width="2"/>
              <text x="148" y="88" fill="#FACC15" font-size="10" font-weight="bold" text-anchor="middle">H</text>
              <!-- Smoke out / Air in -->
              <path class="svg-flow" d="M62 66 L116 66" stroke="#EF4444" stroke-width="3"/>
              <path class="svg-flow" d="M116 106 L62 106" stroke="#38BDF8" stroke-width="3"/>

              <!-- Right formula cards -->
              <rect x="172" y="32" width="194" height="48" rx="9" fill="#7F1D1D" stroke="#F87171" stroke-width="1.6"/>
              <text x="269" y="51" fill="#FEF08A" font-size="11.5" font-weight="bold" text-anchor="middle">R = 5.5 × A × √H (kg/min)</text>
              <text x="269" y="69" fill="#FECACA" font-size="9" text-anchor="middle">例：寬2m × 高4m → A=8, √H=2 → R=88 kg/min</text>

              <rect x="172" y="88" width="194" height="50" rx="9" fill="#064E3B" stroke="#34D399" stroke-width="1.6"/>
              <text x="269" y="107" fill="#6EE7B7" font-size="10.8" font-weight="bold" text-anchor="middle">⚡ 高度 H 比寬度 B 更關鍵！</text>
              <text x="269" y="124" fill="#D1FAE5" font-size="9" text-anchor="middle">A√H = B × H^(3/2) → 狹高窗比寬矮窗燒更猛</text>

              <!-- Bottom: Plugholing bonus -->
              <rect x="18" y="148" width="348" height="36" rx="8" fill="#312E81" stroke="#818CF8" stroke-width="1.5"/>
              <text x="192" y="164" fill="#FEF08A" font-size="9.8" font-weight="bold" text-anchor="middle">🌀 順記抽孔臨界排煙量：m_crit ∝ d^(5/2)（煙層深度 d 變 2 倍 → 排煙上限增 5.66 倍）</text>
              <text x="192" y="178" fill="#C7D2FE" font-size="8.8" text-anchor="middle">煙層能見度公式：S = K / Cs（發光標誌 K=5~10；反射標誌 K=2~4）</text>
            </svg>`,
          caption: "【計算題秒殺】通風控制最盛期燃燒速率 R = 5.5 A√H（kg/min），開口面積相同時，「高窄開口」的 √H 較大故燃燒速率更快！另記排煙抽孔 m_crit ∝ d^(5/2) 與能見度 S = K / Cs。"
        };
      }
      if (step === "heat") {
        return {
          svg: `
            <svg viewBox="0 0 380 194" xmlns="http://www.w3.org/2000/svg">
              <rect width="380" height="194" fill="#0F172A"/>
              <text x="190" y="19" fill="#FACC15" font-size="11" font-weight="bold" text-anchor="middle">兩大單位換算必考陷阱：史蒂芬-波茲曼 T⁴ ＆ 水汽化吸熱 539</text>

              <!-- Left: Radiation T^4 -->
              <rect x="14" y="30" width="174" height="114" rx="10" fill="#7F1D1D" stroke="#F87171" stroke-width="1.8"/>
              <text x="101" y="48" fill="#FEF08A" font-size="11" font-weight="bold" text-anchor="middle">☀️ 熱輻射 E = εσT⁴</text>
              <rect x="26" y="56" width="150" height="24" rx="6" fill="#991B1B"/>
              <text x="101" y="72" fill="#FFF" font-size="10" font-weight="bold" text-anchor="middle">⚠️ 必先換絕對溫度 K = ℃+273</text>
              <text x="101" y="96" fill="#FDE68A" font-size="9.5" font-weight="bold" text-anchor="middle">例：27℃(300K) → 327℃(600K)</text>
              <text x="101" y="114" fill="#FFF" font-size="10.2" font-weight="bold" text-anchor="middle">T 變 2 倍 → 輻射變 2⁴ = 16 倍!</text>
              <text x="101" y="132" fill="#FECACA" font-size="8.6" text-anchor="middle">切勿直接用 327 ÷ 27 算！</text>

              <!-- Right: Water cooling -->
              <rect x="196" y="30" width="170" height="114" rx="10" fill="#1E3A5F" stroke="#38BDF8" stroke-width="1.8"/>
              <text x="281" y="48" fill="#7DD3FC" font-size="11" font-weight="bold" text-anchor="middle">💧 水冷卻吸熱 ＆ 膨脹</text>
              <rect x="208" y="56" width="146" height="24" rx="6" fill="#0369A1"/>
              <text x="281" y="72" fill="#FFF" font-size="9.8" font-weight="bold" text-anchor="middle">Q = m(1×ΔT + 539) cal</text>
              <text x="281" y="96" fill="#BAE6FD" font-size="9.3" text-anchor="middle">20℃水 1g 變 100℃蒸氣：</text>
              <text x="281" y="114" fill="#FEF08A" font-size="10.2" font-weight="bold" text-anchor="middle">(100-20) + 539 = 619 cal</text>
              <text x="281" y="132" fill="#7DD3FC" font-size="9" font-weight="bold" text-anchor="middle">100℃汽化體積膨脹 1,700 倍</text>

              <!-- Bottom: Fourier & Electrostatic energy -->
              <rect x="14" y="152" width="352" height="34" rx="8" fill="#1E293B" stroke="#FACC15" stroke-width="1.4"/>
              <text x="190" y="167" fill="#FEF08A" font-size="9.5" font-weight="bold" text-anchor="middle">熱傳導 q = kAΔT/Δx ｜ 熱對流 q = hAΔT ｜ 靜電能量 E = ½CV² (與 MIE 比較)</text>
              <text x="190" y="180" fill="#CBD5E1" font-size="8.6" text-anchor="middle">理論空氣量：完全燃燒需 n 莫耳 O₂ → 空氣量 ＝ n × 4.76（空氣含氧 21%）</text>
            </svg>`,
          caption: "【高分避坑】熱輻射 E=εσT⁴ 第一鐵律是「℃ 先加 273 換成絕對溫度 K」，27℃(300K)升至327℃(600K)輻射增為 2⁴=16 倍！水滅火主要靠 539 cal/g 汽化潛熱（占總吸熱逾 85%）並膨脹 1,700 倍兼收窒息效果。"
        };
      }
      return {
        svg: `
          <svg viewBox="0 0 380 194" xmlns="http://www.w3.org/2000/svg">
            <rect width="380" height="194" fill="#0F172A"/>
            <text x="190" y="19" fill="#FACC15" font-size="11" font-weight="bold" text-anchor="middle">燃燒界限兩大王牌公式：危險度 H ＆ 勒沙特列混合下限</text>

            <!-- Top: Hazard degree H -->
            <rect x="14" y="29" width="352" height="68" rx="10" fill="#7F1D1D" stroke="#F87171" stroke-width="1.6"/>
            <text x="26" y="47" fill="#FEF08A" font-size="11" font-weight="bold">① 氣體危險度 H = ( U － L ) ÷ L（上限減下限，再除以下限！）</text>
            <text x="26" y="65" fill="#FFF" font-size="9.5">• 氫氣 H₂ (4%～75%)：H = (75 - 4) ÷ 4 = 17.75　｜　甲烷 CH₄ (5%～15%)：H = (15 - 5) ÷ 5 = 2.0</text>
            <text x="26" y="83" fill="#FECACA" font-size="9.2" font-weight="bold">• 乙炔 C₂H₂ (2.5%～81%)：H = 31.4　｜　二硫化碳 CS₂ (1.25%～44%)：H = 34.2（極危險！）</text>

            <!-- Bottom: Le Chatelier -->
            <rect x="14" y="105" width="352" height="79" rx="10" fill="#1E3A5F" stroke="#38BDF8" stroke-width="1.6"/>
            <text x="26" y="123" fill="#7DD3FC" font-size="11" font-weight="bold">② 勒沙特列定律：100 / L_mix = (V₁ / L₁) + (V₂ / L₂) + ...</text>
            <text x="26" y="142" fill="#FFF" font-size="9.5">例：60% 甲烷 (L₁=5%) ＋ 40% 氫氣 (L₂=4%) 混合氣體：</text>
            <text x="26" y="159" fill="#FEF08A" font-size="9.8" font-weight="bold">100 / L_mix = (60/5) + (40/4) = 12 + 10 = 22  ⇒  L_mix = 100 ÷ 22 ≈ 4.55%</text>
            <text x="26" y="175" fill="#BAE6FD" font-size="8.8">⚠️ 驗算技巧：混合下限 L_mix 必然介於最小 L (4%) 與最大 L (5%) 之間，一眼抓錯！</text>
          </svg>`,
        caption: "【每年必出計算題】①危險度 H=(U-L)/L 數值越大越危險（分母是下限 L，不是上限 U！）；②勒沙特列公式 100/L = Σ(Vi/Li)（V₁+V₂=100），算出答案必介於各成分下限之間，考場 10 秒完成驗算！"
      };
    }
  },

  "anim-fire-osh-whistle": {
    title: "🛡️ 113/11/29 消防法新專章：職安防護・吹哨者三鐵律・石化3000倍通報",
    defaultStep: "osh",
    tabs: [
      { id: "osh", label: "🛡️ 職安專章＆罰機關" },
      { id: "whistle", label: "📣 第15條吹哨三鐵律" },
      { id: "hazmat_info", label: "🏭 石化通報＆標示板" }
    ],
    render(step) {
      if (step === "whistle") {
        return {
          svg: `
            <svg viewBox="0 0 380 192" xmlns="http://www.w3.org/2000/svg">
              <rect width="380" height="192" fill="#0F172A"/>
              <text x="190" y="19" fill="#FACC15" font-size="11" font-weight="bold" text-anchor="middle">消防法第 15 條第 3～7 項：吹哨者保護＆獎金三大鐵律</text>

              <!-- 3 Pillars -->
              <rect x="12" y="32" width="112" height="104" rx="10" fill="#1E3A5F" stroke="#38BDF8" stroke-width="1.6"/>
              <text x="68" y="51" fill="#7DD3FC" font-size="10.5" font-weight="bold" text-anchor="middle">① 誰能舉發？</text>
              <text x="68" y="70" fill="#FFF" font-size="9.2" text-anchor="middle">公危＆高壓氣體</text>
              <text x="68" y="84" fill="#FFF" font-size="9.2" text-anchor="middle">場所工作者</text>
              <text x="68" y="102" fill="#FEF08A" font-size="9" font-weight="bold" text-anchor="middle">＋LPG 零售業、</text>
              <text x="68" y="116" fill="#FEF08A" font-size="9" font-weight="bold" text-anchor="middle">用戶及其員工</text>

              <rect x="134" y="32" width="112" height="104" rx="10" fill="#064E3B" stroke="#34D399" stroke-width="1.6"/>
              <text x="190" y="51" fill="#6EE7B7" font-size="10.5" font-weight="bold" text-anchor="middle">② 職場保護傘</text>
              <text x="190" y="72" fill="#FFF" font-size="9.4" font-weight="bold" text-anchor="middle">主管機關保密身分</text>
              <text x="190" y="92" fill="#A7F3D0" font-size="9" text-anchor="middle">雇主不得解僱、</text>
              <text x="190" y="106" fill="#A7F3D0" font-size="9" text-anchor="middle">調職或不利處分</text>
              <text x="190" y="124" fill="#FEF08A" font-size="9.5" font-weight="bold" text-anchor="middle">違者行為「無效」！</text>

              <rect x="256" y="32" width="112" height="104" rx="10" fill="#7F1D1D" stroke="#FACC15" stroke-width="1.8"/>
              <text x="312" y="51" fill="#FEF08A" font-size="10.5" font-weight="bold" text-anchor="middle">③ 強制給獎金</text>
              <text x="312" y="72" fill="#FFF" font-size="9.2" text-anchor="middle">查證屬實並處罰鍰</text>
              <rect x="272" y="82" width="80" height="22" rx="11" fill="#DC2626"/>
              <text x="312" y="97" fill="#FEF08A" font-size="10.2" font-weight="bold" text-anchor="middle">「應」提充獎金</text>
              <text x="312" y="120" fill="#FECACA" font-size="8.8" text-anchor="middle">以實收罰鍰一定比例</text>

              <rect x="12" y="145" width="356" height="38" rx="9" fill="#1E293B" stroke="#94A3B8" stroke-width="1.4"/>
              <text x="190" y="162" fill="#FEF08A" font-size="9.8" font-weight="bold" text-anchor="middle">⚠️ 考場陷阱：法條明定「應」提充獎金（非「得」），雇主報復處分法律效果為「無效」！</text>
              <text x="190" y="176" fill="#CBD5E1" font-size="8.8" text-anchor="middle">並準用於檢舉一般一定規模建築物及倉庫重大消防違規情形（113/11/29 擴大適用）</text>
            </svg>`,
          caption: "【113/11/29 吹哨條款必考考點】消防法第15條第3～7項三大鐵律：①擴大納管公危、LPG及一定規模場所內部吹哨；②主管機關保密身分，雇主解僱/調職/不利處分「無效」；③查證屬實罰鍰者「應」以實收罰鍰一定比例提充獎金！"
        };
      }
      if (step === "hazmat_info") {
        return {
          svg: `
            <svg viewBox="0 0 380 194" xmlns="http://www.w3.org/2000/svg">
              <rect width="380" height="194" fill="#0F172A"/>
              <text x="190" y="19" fill="#FACC15" font-size="11" font-weight="bold" text-anchor="middle">常被忽略的高分冷門條文：第 19-1・21-2・35-1・35-2 條</text>

              <!-- Row 1: Art 19-1 & 35-1 -->
              <rect x="14" y="29" width="352" height="58" rx="9" fill="#7F1D1D" stroke="#F87171" stroke-width="1.6"/>
              <text x="26" y="47" fill="#FEF08A" font-size="10.5" font-weight="bold">🏭 第 19-1 條（石化業／3,000 倍公危場所）→ 罰則在第 35-1 條！</text>
              <text x="26" y="64" fill="#FFF" font-size="9.3">• 發生災害未主動通報消防機關（消防指揮中心）→ 處「10 萬～50 萬元」罰鍰</text>
              <text x="26" y="79" fill="#FECACA" font-size="9.3">• 規避、妨礙或拒絕消防人員進入搶救或勘查 → 處「2 萬～10 萬元」罰鍰</text>

              <!-- Row 2: Art 21-2 & 43-1(4) -->
              <rect x="14" y="95" width="352" height="44" rx="9" fill="#78350F" stroke="#FBBF24" stroke-width="1.6"/>
              <text x="26" y="113" fill="#FEF08A" font-size="10.5" font-weight="bold">🪧 第 21-2 條（危害風險標示板）→ 罰則在第 43-1 條第 4 項！</text>
              <text x="26" y="130" fill="#FFF" font-size="9.3">工廠/公危/儲倉未設標示板、變動未即時更新或規格不符 → 處「2 萬～150 萬元」</text>

              <!-- Row 3: Art 35-2 -->
              <rect x="14" y="147" width="352" height="38" rx="9" fill="#312E81" stroke="#818CF8" stroke-width="1.6"/>
              <text x="26" y="164" fill="#C7D2FE" font-size="10.2" font-weight="bold">📞 第 35-2 條（外洩 119 通話錄音／個資）→ 處「2 萬～10 萬元」</text>
              <text x="26" y="178" fill="#E0E7FF" font-size="8.8">無故洩漏因職務知悉之 119 受理報案通話錄音或個人資料者（罰鍰而非刑責！）</text>
            </svg>`,
          caption: "【補齊舊題庫盲區】①第19-1條適用石油煉製業或達管制量3,000倍以上公危場所，未主動通報罰10–50萬、拒入罰2–10萬（第35-1條）；②第21-2條危害風險標示板違規罰2–150萬（第43-1條第4項）；③第35-2條洩漏119通話錄音罰2–10萬！"
        };
      }
      return {
        svg: `
          <svg viewBox="0 0 380 194" xmlns="http://www.w3.org/2000/svg">
            <rect width="380" height="194" fill="#0F172A"/>
            <text x="190" y="19" fill="#FACC15" font-size="11" font-weight="bold" text-anchor="middle">消防法第三章之一（第 25-1～25-9 條）消防員職安防護專章</text>

            <!-- 4 Key Blocks -->
            <rect x="12" y="30" width="174" height="58" rx="9" fill="#1E3A5F" stroke="#38BDF8" stroke-width="1.6"/>
            <text x="99" y="47" fill="#7DD3FC" font-size="10.2" font-weight="bold" text-anchor="middle">① 第 25-1 條 中央諮詢會</text>
            <text x="99" y="63" fill="#FFF" font-size="9" text-anchor="middle">中央主管機關設職務安衛諮詢會</text>
            <text x="99" y="78" fill="#FEF08A" font-size="9" font-weight="bold" text-anchor="middle">任一性別委員不得少於 1/3</text>

            <rect x="194" y="30" width="174" height="58" rx="9" fill="#064E3B" stroke="#34D399" stroke-width="1.6"/>
            <text x="281" y="47" fill="#6EE7B7" font-size="10.2" font-weight="bold" text-anchor="middle">② 第 25-2 條 專責單位/系統</text>
            <text x="281" y="63" fill="#FFF" font-size="9" text-anchor="middle">各級消防機關設專責單位及人員</text>
            <text x="281" y="78" fill="#A7F3D0" font-size="8.8" text-anchor="middle">未滿 200 人得僅置專責人員</text>

            <rect x="12" y="96" width="174" height="52" rx="9" fill="#312E81" stroke="#818CF8" stroke-width="1.6"/>
            <text x="99" y="113" fill="#C7D2FE" font-size="10.2" font-weight="bold" text-anchor="middle">③ 第 25-6・25-8 條 健檢＆母性</text>
            <text x="99" y="128" fill="#FFF" font-size="8.8" text-anchor="middle">區域醫院/醫學中心健檢・機關付費</text>
            <text x="99" y="141" fill="#FEF08A" font-size="8.8" text-anchor="middle">懷孕或產後未滿 2 年調整勤務</text>

            <rect class="svg-pulse" x="194" y="96" width="174" height="52" rx="9" fill="#7F1D1D" stroke="#FACC15" stroke-width="2"/>
            <text x="281" y="113" fill="#FEF08A" font-size="10.2" font-weight="bold" text-anchor="middle">④ 第 43-2 條 破天荒罰機關！</text>
            <text x="281" y="128" fill="#FFF" font-size="9.5" font-weight="bold" text-anchor="middle">處「消防機關」3萬～30萬</text>
            <text x="281" y="141" fill="#FECACA" font-size="8.6" text-anchor="middle">經通知限期改善屆期未改者</text>

            <rect x="12" y="156" width="356" height="30" rx="8" fill="#1E293B" stroke="#94A3B8" stroke-width="1.3"/>
            <text x="190" y="175" fill="#FDE68A" font-size="9.3" font-weight="bold" text-anchor="middle">⚖️ 連帶必考第 27-1 條：各級主管機關組「災害事故調查會」(含公保失能等級)！</text>
          </svg>`,
        caption: "【116 S級新法必考】113/11/29 增訂消防員職安專章最亮眼突破：第43-2條首度明定處罰「各級消防機關」本身（違反第25-2條未設專責單位/未建管理系統/未供防護設備經限期改善不改，處 3 萬～30 萬元罰鍰，不含第25-6條健檢）！並記第25-1條性別比例 ≥1/3 與第27-1條擴大至「各級主管機關」組災害事故調查會。"
      };
    }
  }
};

export const ANIMATION_META = [
  { id: "anim-ev-battery", group: "sci", icon: "🔋", shortTitle: "電動車／鋰電池熱失控", coachId: "ch16" },
  { id: "anim-flashover-backdraft", group: "sci", icon: "🔥", shortTitle: "閃燃 vs 複燃剖面", coachId: "ch5" },
  { id: "anim-stack-effect", group: "sci", icon: "🏙️", shortTitle: "煙囪效應＆中性帶", coachId: "ch6" },
  { id: "anim-heat-transfer", group: "sci", icon: "🌡️", shortTitle: "熱傳三態＆計算公式", coachId: "ch6" },
  { id: "anim-electric-spontaneous", group: "sci", icon: "⚡", shortTitle: "電氣火災＆自然發火五機制", coachId: "ch10" },
  { id: "anim-fire-calc-formulas", group: "sci", icon: "🧮", shortTitle: "火災學計算公式速解", coachId: "ch16" },
  { id: "anim-plugholing", group: "sci", icon: "🌀", shortTitle: "排煙抽孔現象", coachId: "ch16" },
  { id: "anim-boilover-bleve", group: "sci", icon: "💥", shortTitle: "沸溢・濺溢・BLEVE", coachId: "ch5" },
  { id: "anim-extinguishing", group: "sci", icon: "🔺", shortTitle: "燃燒四面體＆滅火法", coachId: "ch10" },
  { id: "anim-ems-system", group: "law", icon: "🚑", shortTitle: "緊醫法流程＆EMT罰則", coachId: "ch9" },
  { id: "anim-fire-law-fines", group: "law", icon: "💰", shortTitle: "113消防法罰則階梯", coachId: "ch3" },
  { id: "anim-fire-osh-whistle", group: "law", icon: "🛡️", shortTitle: "職安專章・吹哨・3000倍通報", coachId: "ch4" },
  { id: "anim-disaster-system", group: "law", icon: "🌪️", shortTitle: "災防法體系＆警戒區", coachId: "ch7" },
  { id: "anim-hazmat-warehouse", group: "law", icon: "☣️", shortTitle: "公危倉庫・防液堤・距離", coachId: "ch8" },
  { id: "anim-lpg-cascade", group: "law", icon: "🔥", shortTitle: "LPG 串接四級距門檻", coachId: "ch8" }
];

export function getAnimationMeta(animId) {
  return ANIMATION_META.find((m) => m.id === animId) || null;
}

export function hasAnimation(animId) {
  return Boolean(animId && ANIMATIONS[animId]);
}

export function renderAnimationHtml(animId, animStates = {}) {
  const def = ANIMATIONS[animId];
  if (!def) return "";
  const activeStep = (typeof animStates === "string" ? animStates : animStates?.[animId]) || def.defaultStep;
  const out = def.render(activeStep);
  return `
    <div class="anim-box col-sm">
      <div style="font-size:12px;font-weight:900;line-height:1.45;" class="text-yellow">${escapeHtml(formatLawReadable(def.title))}</div>
      <div class="row wrap" style="gap:5px;">
        ${def.tabs.map((t) => `
          <button type="button" class="btn btn-xs ${activeStep === t.id ? "btn-yellow" : "btn-glass"}" data-action="anim-step" data-animid="${escapeHtml(animId)}" data-step="${escapeHtml(t.id)}">
            ${escapeHtml(formatLawReadable(t.label))}
          </button>
        `).join("")}
      </div>
      <div class="anim-stage">${out.svg}</div>
      <div class="anim-caption">${escapeHtml(formatLawReadable(out.caption))}</div>
    </div>
  `;
}

export const ANIMATION_IDS = Object.keys(ANIMATIONS);
