import { escapeHtml } from "../core/utils.js";

// =========================================================================
// FireExam 116 v4.0 兩大加權科互動動畫與視覺圖解引擎（純原生 SVG + CSS，0元完全離線）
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
    title: "☣️ 公共危險物品倉庫(§21)・防液堤(§37)・安全距離(§13/§14) 圖解",
    defaultStep: "warehouse",
    tabs: [
      { id: "warehouse", label: "🏗️ 室內倉庫(§21)" },
      { id: "dike", label: "🛢️ 儲槽防液堤(§37)" },
      { id: "distance", label: "📏 安全距離(§13/14)" }
    ],
    render(step) {
      if (step === "dike") {
        return {
          svg: `
            <svg viewBox="0 0 360 160" xmlns="http://www.w3.org/2000/svg">
              <rect width="360" height="160" fill="#0F172A"/>
              <!-- Dike walls -->
              <path d="M36 96 L52 96 L52 138 L308 138 L308 96 L324 96 L324 148 L36 148 Z" fill="#64748B"/>
              <!-- Liquid spill area -->
              <rect x="54" y="114" width="252" height="24" fill="rgba(245,158,11,0.35)"/>
              <!-- Two tanks -->
              <rect x="86" y="42" width="76" height="96" fill="#1D4ED8" stroke="#93C5FD" stroke-width="2.5" rx="4"/>
              <text x="124" y="88" fill="#FFF" font-size="11" font-weight="bold" text-anchor="middle">最大儲槽</text>
              <text x="124" y="104" fill="#FDE047" font-size="10" text-anchor="middle">100% 容量</text>
              <rect x="198" y="64" width="66" height="74" fill="#0F766E" stroke="#5EEAD4" stroke-width="2" rx="4"/>
              <text x="231" y="104" fill="#FFF" font-size="10" font-weight="bold" text-anchor="middle">次儲槽</text>
              <!-- Annotations -->
              <text x="180" y="24" fill="#FACC15" font-size="11.5" font-weight="bold" text-anchor="middle">防液堤容量 ≥ 最大儲槽之 110%！（儲槽定義 &gt;600L）</text>
              <text x="336" y="122" fill="#E2E8F0" font-size="9.5" text-anchor="middle">堤高</text>
              <text x="336" y="134" fill="#FACC15" font-size="9.5" font-weight="bold" text-anchor="middle">≥0.5m</text>
            </svg>`,
          caption: "【管理辦法§6、§37~38】儲槽＝容量超過 600 公升且不可移動；第四類室外儲槽防液堤容量須達「最大儲槽容量之 110% 以上」、堤高 ≥ 0.5m（儲槽合計逾20萬公秉堤高 ≥ 1m）、面積 ≤ 8 萬㎡、排水閥平時關閉。"
        };
      }
      if (step === "distance") {
        return {
          svg: `
            <svg viewBox="0 0 360 160" xmlns="http://www.w3.org/2000/svg">
              <rect width="360" height="160" fill="#0F172A"/>
              <rect x="18" y="54" width="68" height="62" fill="#B91C1C" stroke="#FACC15" stroke-width="2" rx="6"/>
              <text x="52" y="82" fill="#FFF" font-size="10.5" font-weight="bold" text-anchor="middle">公危製造/</text>
              <text x="52" y="96" fill="#FEF08A" font-size="10.5" font-weight="bold" text-anchor="middle">處理場所</text>
              <!-- 4 distance bars -->
              <rect x="102" y="18" width="242" height="22" rx="5" fill="#1E293B" stroke="#EF4444"/>
              <text x="110" y="33" fill="#FCA5A5" font-size="10.5" font-weight="bold">50m 以上 → 古蹟、歷史建築</text>
              <rect x="102" y="46" width="206" height="22" rx="5" fill="#1E293B" stroke="#F97316"/>
              <text x="110" y="61" fill="#FDBA74" font-size="10.5" font-weight="bold">30m 以上 → 收容300人甲乙/20人醫院社福</text>
              <rect x="102" y="74" width="176" height="22" rx="5" fill="#1E293B" stroke="#FACC15"/>
              <text x="110" y="89" fill="#FEF08A" font-size="10.5" font-weight="bold">20m 以上 → 加油加氣站・氣體儲槽</text>
              <rect x="102" y="102" width="144" height="22" rx="5" fill="#1E293B" stroke="#38BDF8"/>
              <text x="110" y="117" fill="#7DD3FC" font-size="10.5" font-weight="bold">10m 其他｜電線 5m(&gt;35kV)/3m</text>
              <text x="180" y="148" fill="#34D399" font-size="10.5" font-weight="bold" text-anchor="middle">🧱 設有效擋牆防護距離減半｜§14 保留空地：3m（≥10倍為 5m）</text>
            </svg>`,
          caption: "【管理辦法§13 安全距離 & §14 保留空地】安全距離口訣「50古蹟、30收容、20加油儲槽、10其他、電線5/3」，設擋牆得減半；保留空地未達 10 倍 3m、達 10 倍 5m（高閃火點<100℃ 仍 3m）。"
        };
      }
      return {
        svg: `
          <svg viewBox="0 0 360 160" xmlns="http://www.w3.org/2000/svg">
            <rect width="360" height="160" fill="#0F172A"/>
            <!-- Light roof blowing up for pressure relief -->
            <polygon points="80,58 180,22 280,58" fill="#334155" stroke="#FACC15" stroke-width="2.5"/>
            <path class="svg-rise" d="M180 42 L180 12" stroke="#FACC15" stroke-width="3"/>
            <text x="180" y="14" fill="#FDE047" font-size="10" font-weight="bold" text-anchor="middle">輕質不燃屋頂（向上洩壓・禁設天花板！）</text>
            <!-- Single-story walls -->
            <rect x="86" y="58" width="188" height="74" fill="#1E293B" stroke="#F87171" stroke-width="3"/>
            <text x="180" y="88" fill="#FFF" font-size="12" font-weight="bold" text-anchor="middle">獨立專用一層建築</text>
            <text x="180" y="108" fill="#FCA5A5" font-size="11" font-weight="bold" text-anchor="middle">樓地板面積 ≤ 1,000 ㎡</text>
            <!-- Height dimension -->
            <line x1="292" y1="58" x2="292" y2="132" stroke="#38BDF8" stroke-width="2"/>
            <text x="325" y="98" fill="#38BDF8" font-size="11" font-weight="bold" text-anchor="middle">高 ≤ 6m</text>
            <!-- Open space -->
            <line x1="22" y1="132" x2="84" y2="132" stroke="#34D399" stroke-width="3"/>
            <text x="52" y="148" fill="#34D399" font-size="9.5" font-weight="bold" text-anchor="middle">保留空地</text>
            <text x="210" y="148" fill="#CBD5E1" font-size="9.5" text-anchor="middle">牆壁・柱・地板：防火構造｜樑：不燃材料</text>
          </svg>`,
        caption: "【管理辦法§21 室內儲存倉庫鐵律】年年必考 5 個數字與構造：①獨立專用「一層」；②簷高/高度 ≤ 6m（常騙 7m！）；③單庫 ≤ 1,000㎡；④輕質不燃屋頂；⑤「不得設置天花板」！"
      };
    }
  },

  "anim-lpg-cascade": {
    title: "🔥 管理辦法 §73-1：LPG 容器串接四級距門檻（上限 1,000kg）",
    defaultStep: "t300",
    tabs: [
      { id: "t80", label: "80–120kg" },
      { id: "t120", label: ">120–300kg" },
      { id: "t300", label: ">300–600kg" },
      { id: "t600", label: "600–1000kg" }
    ],
    render(step) {
      const level = { t80: 1, t120: 2, t300: 3, t600: 4 }[step] || 3;
      const items = [
        { lv: 1, y: 20, label: "① 80–120kg：室外(或通風＋漏氣警報)・嚴禁煙火・≤40℃・直立固定・軟管≤1.8m" },
        { lv: 2, y: 52, label: "② >120–300kg：＋ 容器距離用火設備 ≥ 2 公尺" },
        { lv: 3, y: 84, label: "③ >300–600kg：＋ 自動緊急遮斷・圍牆柵欄＋輕質不燃頂棚(≥2.5m)・聯絡人板" },
        { lv: 4, y: 116, label: "④ 600–1,000kg：＋ 第1類保護物 16.97m / 第2類 11.31m（總量絕不逾 1,000kg！）" }
      ];
      return {
        svg: `
          <svg viewBox="0 0 360 156" xmlns="http://www.w3.org/2000/svg">
            <rect width="360" height="156" fill="#0F172A"/>
            ${items.map((it) => {
              const on = it.lv <= level;
              return `
                <rect x="12" y="${it.y}" width="336" height="26" rx="7" fill="${on ? (it.lv === level ? "#B91C1C" : "#1E3A5F") : "#1E293B"}" stroke="${on ? "#FACC15" : "#475569"}" stroke-width="${it.lv === level ? 2 : 1}"/>
                <text x="20" y="${it.y + 17}" fill="${on ? "#FEF08A" : "#64748B"}" font-size="9.5" font-weight="bold">${escapeHtml(it.label)}</text>
              `;
            }).join("")}
          </svg>`,
        caption: "【MOJ 核實 §73-1 重點】點選上方級距可見「向上累加」要求！特別注意兩大考場陷阱：①「自動緊急遮斷裝置」是超過 300kg 才強制（80kg 是氣體漏氣警報器）；②總串接使用量上限為「1,000 公斤」；另 §73-2 新建建築物 LPG 容器應置室外（≤10kg 除外）。"
      };
    }
  },

  "anim-fire-law-fines": {
    title: "💰 113/11/29 消防法天價罰則階梯＆營業直罰對照圖",
    defaultStep: "info",
    tabs: [
      { id: "info", label: "🏭 §43-1 工廠資訊權" },
      { id: "biz", label: "🏪 §37/§40 營業vs非營業" },
      { id: "hazmat", label: "☣️ §42/§35-1 公危石化" }
    ],
    render(step) {
      if (step === "biz") {
        return {
          svg: `
            <svg viewBox="0 0 360 155" xmlns="http://www.w3.org/2000/svg">
              <rect width="360" height="155" fill="#0F172A"/>
              <rect x="14" y="16" width="160" height="122" rx="10" fill="#7F1D1D" stroke="#FACC15" stroke-width="2"/>
              <text x="94" y="38" fill="#FEF08A" font-size="11.5" font-weight="bold" text-anchor="middle">🏪 供營業使用場所</text>
              <text x="94" y="60" fill="#FFF" font-size="10.5" font-weight="bold" text-anchor="middle">不先勸導・逕行開罰！</text>
              <text x="94" y="84" fill="#FCA5A5" font-size="10" text-anchor="middle">§37① 設備/住警器/防焰</text>
              <text x="94" y="100" fill="#FEF08A" font-size="12" font-weight="bold" text-anchor="middle">2萬～30萬元</text>
              <text x="94" y="122" fill="#FCA5A5" font-size="9.5" text-anchor="middle">§40①② 防火管理(得勒令停工)</text>

              <rect x="186" y="16" width="160" height="122" rx="10" fill="#1E293B" stroke="#38BDF8" stroke-width="2"/>
              <text x="266" y="38" fill="#7DD3FC" font-size="11.5" font-weight="bold" text-anchor="middle">🏠 非營業／程序違規</text>
              <text x="266" y="60" fill="#FFF" font-size="10.5" font-weight="bold" text-anchor="middle">先通知限改・未改再開罰</text>
              <text x="266" y="84" fill="#CBD5E1" font-size="10" text-anchor="middle">§37② 設備/防焰未改：</text>
              <text x="266" y="99" fill="#38BDF8" font-size="11" font-weight="bold" text-anchor="middle">2萬～30萬元</text>
              <text x="266" y="118" fill="#FDE047" font-size="9.5" font-weight="bold" text-anchor="middle">⚠️ §40③ 非營業防火管理/未備查：</text>
              <text x="266" y="132" fill="#FACC15" font-size="11" font-weight="bold" text-anchor="middle">僅 2萬～10萬元！(必考差)</text>
            </svg>`,
          caption: "【超高頻陷阱對比】§37 非營業限改未改是「2–30萬」，但 §40③ 非營業防火管理、未15日內報備查、防災中心服勤違規限改未改是「2–10萬」！且 §40① 有重大損害之虞得「勒令停工」。"
        };
      }
      if (step === "hazmat") {
        return {
          svg: `
            <svg viewBox="0 0 360 155" xmlns="http://www.w3.org/2000/svg">
              <rect width="360" height="155" fill="#0F172A"/>
              <rect x="16" y="16" width="328" height="36" rx="8" fill="#991B1B" stroke="#FACC15" stroke-width="2"/>
              <text x="26" y="39" fill="#FEF08A" font-size="11" font-weight="bold">§42② 位置・構造・設備不符標準 → 處管理權人 2萬～150萬</text>
              <rect x="16" y="60" width="328" height="36" rx="8" fill="#1E3A5F" stroke="#38BDF8"/>
              <text x="26" y="83" fill="#E0F2FE" font-size="10.5" font-weight="bold">§42① 儲存處理搬運安全管理 / §42④⑤ 30倍防災計畫 → 2萬～30萬</text>
              <rect x="16" y="104" width="328" height="36" rx="8" fill="#3B0764" stroke="#C084FC"/>
              <text x="26" y="127" fill="#F3E8FF" font-size="10.5" font-weight="bold">§35-1 石化/3000倍未通報 10–50萬｜拒進入 2–10萬（非§43-1！）</text>
            </svg>`,
          caption: "【MOJ 精準項次拆分】§42 不可混記！構造設備(§42②)是 2–150萬；安全管理(§42①)與 30 倍防災計畫(§42④⑤)是 2–30萬；石化/3000倍廠區(§19-1)罰則獨立規定在 §35-1！"
        };
      }
      return {
        svg: `
          <svg viewBox="0 0 360 160" xmlns="http://www.w3.org/2000/svg">
            <rect width="360" height="160" fill="#0F172A"/>
            <!-- 4 ascending bars -->
            <rect x="24" y="102" width="66" height="40" rx="5" fill="#0284C7"/>
            <text x="57" y="96" fill="#7DD3FC" font-size="10" font-weight="bold" text-anchor="middle">2–150萬</text>
            <text x="57" y="124" fill="#FFF" font-size="9.5" font-weight="bold" text-anchor="middle">§43-1④</text>
            <text x="57" y="136" fill="#E0F2FE" font-size="8.5" text-anchor="middle">危害標示板</text>

            <rect x="106" y="78" width="66" height="64" rx="5" fill="#D97706"/>
            <text x="139" y="72" fill="#FDE68A" font-size="10" font-weight="bold" text-anchor="middle">5–300萬</text>
            <text x="139" y="108" fill="#FFF" font-size="9.5" font-weight="bold" text-anchor="middle">§43-1①</text>
            <text x="139" y="122" fill="#FEF3C7" font-size="8.5" text-anchor="middle">未給配置圖</text>

            <rect x="188" y="52" width="66" height="90" rx="5" fill="#EA580C"/>
            <text x="221" y="46" fill="#FDBA74" font-size="10" font-weight="bold" text-anchor="middle">10–500萬</text>
            <text x="221" y="96" fill="#FFF" font-size="9.5" font-weight="bold" text-anchor="middle">§43-1②</text>
            <text x="221" y="110" fill="#FFEDD5" font-size="8.5" text-anchor="middle">未給化品圖</text>

            <rect x="270" y="24" width="66" height="118" rx="5" fill="#DC2626" stroke="#FACC15" stroke-width="2"/>
            <text x="303" y="18" fill="#FACC15" font-size="10.5" font-weight="bold" text-anchor="middle">50–1000萬</text>
            <text x="303" y="80" fill="#FFF" font-size="9.5" font-weight="bold" text-anchor="middle">§43-1③</text>
            <text x="303" y="94" fill="#FEF08A" font-size="8.5" text-anchor="middle">未派專人</text>
            <text x="303" y="108" fill="#FEE2E2" font-size="8" text-anchor="middle">(無化品5-300)</text>
          </svg>`,
        caption: "【明揚大火修法 S 級必考】口訣「板 2-150、圖 5-300、化 10-500、人 50-1000」；處罰對象均為「管理權人」，其中 §43-1④ 危害風險標示板平時未設即開罰，不須等火災發生！"
      };
    }
  },

  "anim-ems-system": {
    title: "🚑 緊急醫療救護法流程・114 EMT新制・§41–§52 罰則階梯",
    defaultStep: "flow",
    tabs: [
      { id: "flow", label: "🚨 救護全流程" },
      { id: "emt", label: "🩺 114 EMT新制" },
      { id: "fines", label: "💰 §41–§52罰則" }
    ],
    render(step) {
      if (step === "emt") {
        return {
          svg: `
            <svg viewBox="0 0 360 158" xmlns="http://www.w3.org/2000/svg">
              <rect width="360" height="158" fill="#0F172A"/>
              <rect x="12" y="14" width="108" height="130" rx="10" fill="#064E3B" stroke="#34D399" stroke-width="2"/>
              <text x="66" y="34" fill="#6EE7B7" font-size="11" font-weight="bold" text-anchor="middle">EMT-1 (§13)</text>
              <text x="66" y="50" fill="#FEF08A" font-size="9.5" font-weight="bold" text-anchor="middle">3年複訓 24hr</text>
              <text x="66" y="70" fill="#FFF" font-size="9" text-anchor="middle">CPR / AED / 給氧</text>
              <text x="66" y="86" fill="#FDE047" font-size="9" font-weight="bold" text-anchor="middle">🆕 抽吸分泌物</text>
              <text x="66" y="102" fill="#FDE047" font-size="9" font-weight="bold" text-anchor="middle">🆕 12導程心電圖</text>
              <text x="66" y="118" fill="#FDE047" font-size="9" font-weight="bold" text-anchor="middle">🆕 血糖/口服糖</text>

              <rect x="126" y="14" width="108" height="130" rx="10" fill="#78350F" stroke="#FACC15" stroke-width="2"/>
              <text x="180" y="34" fill="#FDE68A" font-size="11" font-weight="bold" text-anchor="middle">EMT-2 (§14)</text>
              <text x="180" y="50" fill="#FEF08A" font-size="9.5" font-weight="bold" text-anchor="middle">3年複訓 72hr</text>
              <text x="180" y="70" fill="#FFF" font-size="9" text-anchor="middle">含 EMT-1 全項</text>
              <text x="180" y="86" fill="#FFF" font-size="9" text-anchor="middle">周邊靜脈輸液</text>
              <text x="180" y="102" fill="#FFF" font-size="9" text-anchor="middle">LMA 聲門上呼吸道</text>
              <text x="180" y="118" fill="#FDE047" font-size="9" font-weight="bold" text-anchor="middle">EpiPen/NTG/EtCO₂</text>

              <rect x="240" y="14" width="108" height="130" rx="10" fill="#7F1D1D" stroke="#F87171" stroke-width="2"/>
              <text x="294" y="34" fill="#FCA5A5" font-size="11" font-weight="bold" text-anchor="middle">EMT-P (§15)</text>
              <text x="294" y="50" fill="#FEF08A" font-size="9.5" font-weight="bold" text-anchor="middle">3年複訓 96hr</text>
              <text x="294" y="70" fill="#FFF" font-size="9" text-anchor="middle">依預立醫療流程</text>
              <text x="294" y="86" fill="#FFF" font-size="9" text-anchor="middle">氣管插管/給藥</text>
              <text x="294" y="102" fill="#FFF" font-size="9" text-anchor="middle">手動電擊/節律器</text>
              <text x="294" y="118" fill="#FDE047" font-size="9" font-weight="bold" text-anchor="middle">指導醫師核簽!</text>
            </svg>`,
          caption: "【114/01/01 施行最新 EMT 辦法！】舊補習班講義已過時！現行 §13 已將「抽吸呼吸道分泌物、12 導程心電圖、血糖監測及給予口服葡萄糖」下放給 EMT-1；§11 懷孕/重病/服役屆滿 3 月前可展延 1 年！"
        };
      }
      if (step === "fines") {
        return {
          svg: `
            <svg viewBox="0 0 360 162" xmlns="http://www.w3.org/2000/svg">
              <rect width="360" height="162" fill="#0F172A"/>
              <rect x="14" y="10" width="332" height="24" rx="6" fill="#991B1B"/>
              <text x="22" y="26" fill="#FEF08A" font-size="9.5" font-weight="bold">§41 (10–50萬限改/重廢照)：§18出勤2人&amp;加護車・擅設救護車</text>
              <rect x="14" y="38" width="332" height="24" rx="6" fill="#9A3412"/>
              <text x="22" y="54" fill="#FFEDD5" font-size="9.5" font-weight="bold">§42 (6–30萬)：§17②警鳴紅燈・§34①未存7年・§20超收</text>
              <rect x="14" y="66" width="332" height="24" rx="6" fill="#854D0E"/>
              <text x="22" y="82" fill="#FEF9C3" font-size="9.5" font-weight="bold">§43 (5–25萬)：§21②拒年檢・§33不依指揮・§40拒派車</text>
              <rect x="14" y="94" width="332" height="24" rx="6" fill="#1E3A5F"/>
              <text x="22" y="110" fill="#E0F2FE" font-size="9.5" font-weight="bold">§44限改 / §45直罰 (1–5萬)：併病歷｜EMT地點§26/程序§27/洩密§35</text>
              <rect x="14" y="122" width="332" height="24" rx="6" fill="#065F46"/>
              <text x="22" y="138" fill="#D1FAE5" font-size="9.5" font-weight="bold">§46限改 / §47直罰 (5千–2.5萬)：外觀消毒｜冒用§28・未填紀錄§34①</text>
              <text x="180" y="158" fill="#FACC15" font-size="9.5" font-weight="bold" text-anchor="middle">§51廢照3年不得再申請｜§52一律由直轄市/縣市衛生主管機關裁罰！</text>
            </svg>`,
          caption: "【MOJ 核實緊醫法罰則口訣】「41十至五十、42六至三十、43五至二十五；44偶限改/45奇直罰(1–5萬)；46偶限改/47奇直罰(5千–2.5萬)」！全部由地方衛生主管機關處罰（§52）。"
        };
      }
      return {
        svg: `
          <svg viewBox="0 0 360 155" xmlns="http://www.w3.org/2000/svg">
            <rect width="360" height="155" fill="#0F172A"/>
            <rect x="12" y="26" width="96" height="58" rx="9" fill="#1E3A5F" stroke="#38BDF8" stroke-width="2"/>
            <text x="60" y="48" fill="#7DD3FC" font-size="10" font-weight="bold" text-anchor="middle">119 指揮中心</text>
            <text x="60" y="64" fill="#FFF" font-size="9" text-anchor="middle">§12 限「送醫前」</text>
            <text x="60" y="76" fill="#FCA5A5" font-size="8.5" text-anchor="middle">不指揮民間救護車</text>

            <path class="svg-flow" d="M110 55 L130 55" stroke="#FACC15" stroke-width="3"/>
            <rect x="132" y="26" width="96" height="58" rx="9" fill="#7F1D1D" stroke="#FACC15" stroke-width="2"/>
            <text x="180" y="48" fill="#FEF08A" font-size="10" font-weight="bold" text-anchor="middle">救護隊 / 救護車</text>
            <text x="180" y="64" fill="#FFF" font-size="9" text-anchor="middle">§14 1車7人專職過半</text>
            <text x="180" y="76" fill="#FDE68A" font-size="8.5" text-anchor="middle">§18 出勤≥2人/每月消毒</text>

            <path class="svg-flow" d="M230 55 L250 55" stroke="#FACC15" stroke-width="3"/>
            <rect x="252" y="26" width="96" height="58" rx="9" fill="#064E3B" stroke="#34D399" stroke-width="2"/>
            <text x="300" y="48" fill="#6EE7B7" font-size="10" font-weight="bold" text-anchor="middle">就近適當醫院</text>
            <text x="300" y="64" fill="#FFF" font-size="9" text-anchor="middle">§29 / 救護辦法§5</text>
            <text x="300" y="76" fill="#A7F3D0" font-size="8.5" text-anchor="middle">§34 紀錄保存≥7年</text>

            <rect x="22" y="102" width="316" height="38" rx="8" fill="#1E293B" stroke="#94A3B8"/>
            <text x="180" y="118" fill="#FACC15" font-size="10" font-weight="bold" text-anchor="middle">§26 EMT 施行三地點：①現場 ②送醫/轉診途中 ③抵院醫護尚未處置前</text>
            <text x="180" y="133" fill="#FCA5A5" font-size="9.5" text-anchor="middle">🚫 不含醫院急診室內！｜§25 醫療指導醫師｜§21 地方衛生每年定期檢查</text>
          </svg>`,
        caption: "【緊急醫療救護法全流程 6 大條號一次記牢】§12 指揮中心 → §14 1車7人 → §18 出勤2人 → §26 三地點（不含急診室）→ §29 送就近適當醫院 → §34 紀錄存 7 年！"
      };
    }
  },
  "anim-ev-battery": {
    title: "🔋 電動車／鋰電池火災：熱失控四階段・劇毒危害・115消防署實證搶救",
    defaultStep: "runaway",
    tabs: [
      { id: "runaway", label: "🔥 熱失控四階段" },
      { id: "toxicity", label: "☠️ 毒氣與HF危害" },
      { id: "tactics", label: "🚒 115實證SOP＆禁忌" }
    ],
    render(step) {
      if (step === "toxicity") {
        return {
          svg: `
            <svg viewBox="0 0 360 175" xmlns="http://www.w3.org/2000/svg">
              <rect width="360" height="175" fill="#0F172A"/>
              <text x="180" y="18" fill="#FACC15" font-size="10.5" font-weight="bold" text-anchor="middle">UL FSRI 實測：鋰電池熱失控未燃氣體組成＆劇毒二次危害</text>

              <rect x="14" y="28" width="166" height="94" rx="8" fill="#1E293B" stroke="#38BDF8" stroke-width="1.5"/>
              <text x="97" y="43" fill="#7DD3FC" font-size="9.5" font-weight="bold" text-anchor="middle">排氣主成分（極易閃火爆燃）</text>
              <text x="22" y="61" fill="#CBD5E1" font-size="9">CO₂</text>
              <rect x="52" y="52" width="84" height="11" rx="3" fill="#64748B"/>
              <text x="141" y="61" fill="#E2E8F0" font-size="9" font-weight="bold">29.0%</text>

              <text x="22" y="79" fill="#FEF08A" font-size="9" font-weight="bold">H₂</text>
              <rect class="svg-pulse" x="52" y="70" width="83" height="11" rx="3" fill="#F59E0B"/>
              <text x="141" y="79" fill="#FEF08A" font-size="9" font-weight="bold">28.7%</text>

              <text x="22" y="97" fill="#FCA5A5" font-size="9" font-weight="bold">CO</text>
              <rect x="52" y="88" width="77" height="11" rx="3" fill="#EF4444"/>
              <text x="141" y="97" fill="#FCA5A5" font-size="9" font-weight="bold">26.7%</text>

              <text x="22" y="114" fill="#A7F3D0" font-size="9">HC</text>
              <rect x="52" y="105" width="46" height="11" rx="3" fill="#10B981"/>
              <text x="103" y="114" fill="#A7F3D0" font-size="8.5" font-weight="bold">15.5% 烴類</text>

              <rect x="188" y="28" width="158" height="94" rx="8" fill="#450A0A" stroke="#F87171" stroke-width="1.5"/>
              <text x="267" y="43" fill="#FCA5A5" font-size="9.5" font-weight="bold" text-anchor="middle">☠️ 兩大隱形致死毒物</text>
              <text x="196" y="61" fill="#FEF08A" font-size="9.5" font-weight="bold">① 氫氟酸 HF（溶骨阻鈣）</text>
              <text x="196" y="74" fill="#FECACA" font-size="8.5">LiPF₆ / PVDF 遇水／汗水解</text>
              <text x="196" y="86" fill="#FECACA" font-size="8.5">50–250 ppm 數分鐘致死！</text>
              <text x="196" y="102" fill="#93C5FD" font-size="9.5" font-weight="bold">② 正極重金屬微粒</text>
              <text x="196" y="115" fill="#E0F2FE" font-size="8.5">Ni 鎳超 IDLH(10mg/m³)・Co・Mn</text>

              <rect x="14" y="130" width="332" height="36" rx="7" fill="#3B0764" stroke="#C084FC" stroke-width="1.5"/>
              <text x="180" y="145" fill="#F3E8FF" font-size="9.5" font-weight="bold" text-anchor="middle">⚠️ H₂ 爆炸範圍 4%–75% 極廣！密閉排氣蓄積遇火源即劇烈爆燃</text>
              <text x="180" y="159" fill="#DDD6FE" font-size="9" text-anchor="middle">全程（含殘火與移交）強制佩戴 SCBA ＋ 現場立即 Gross Decon 初步水霧除污！</text>
            </svg>`,
          caption: "【UL FSRI 氣體實證】鋰電池熱失控釋出近 29% 氫氣（H₂ 爆炸範圍 4–75%）與 27% 一氧化碳；電解質 LiPF₆ 遇水/汗生成劇毒氫氟酸（HF），煙流鎳微粒常超 NIOSH IDLH（10 mg/m³）！"
        };
      }
      if (step === "tactics") {
        return {
          svg: `
            <svg viewBox="0 0 360 178" xmlns="http://www.w3.org/2000/svg">
              <rect width="360" height="178" fill="#0F172A"/>
              <text x="180" y="17" fill="#6EE7B7" font-size="10.5" font-weight="bold" text-anchor="middle">消防署 115/09 最新實證搶救 SOP＆三大鐵律禁忌</text>

              <rect x="12" y="26" width="108" height="60" rx="8" fill="#1E3A5F" stroke="#38BDF8" stroke-width="1.5"/>
              <text x="66" y="42" fill="#7DD3FC" font-size="9.5" font-weight="bold" text-anchor="middle">① 快壓車廂明火</text>
              <text x="66" y="56" fill="#FFF" font-size="9" text-anchor="middle">&lt;75秒 / ≤200加侖</text>
              <text x="66" y="69" fill="#BAE6FD" font-size="8.2" text-anchor="middle">約757L 阻斷向下延燒</text>
              <text x="66" y="81" fill="#FDE68A" font-size="8" text-anchor="middle">隔離帶 ≥5m (12.5kW/m²)</text>

              <path class="svg-flow" d="M122 56 L132 56" stroke="#FACC15" stroke-width="2.5"/>
              <rect x="134" y="26" width="108" height="60" rx="8" fill="#064E3B" stroke="#34D399" stroke-width="1.5"/>
              <text x="188" y="42" fill="#6EE7B7" font-size="9.5" font-weight="bold" text-anchor="middle">② 管理性燃燒/冷卻</text>
              <text x="188" y="56" fill="#FFF" font-size="8.5" text-anchor="middle">密封IP67完好→管理燃燒</text>
              <text x="188" y="69" fill="#A7F3D0" font-size="8.2" text-anchor="middle">破損外露→持續冷卻降溫</text>
              <text x="188" y="81" fill="#FDE68A" font-size="8" text-anchor="middle">大型儲能 BESS 警戒≥100m</text>

              <path class="svg-flow" d="M244 56 L254 56" stroke="#FACC15" stroke-width="2.5"/>
              <rect x="256" y="26" width="92" height="60" rx="8" fill="#312E81" stroke="#818CF8" stroke-width="1.5"/>
              <text x="302" y="42" fill="#C7D2FE" font-size="9.5" font-weight="bold" text-anchor="middle">③ 防復燃移交</text>
              <text x="302" y="56" fill="#FFF" font-size="8.5" text-anchor="middle">TIC 連續 ≥45 分</text>
              <text x="302" y="69" fill="#E0E7FF" font-size="8.2" text-anchor="middle">無煙無音降溫</text>
              <text x="302" y="81" fill="#FDE68A" font-size="8" text-anchor="middle">平板拖吊・淨空≥15m</text>

              <rect x="12" y="95" width="336" height="75" rx="8" fill="#7F1D1D" stroke="#F87171" stroke-width="1.8"/>
              <text x="180" y="111" fill="#FEF08A" font-size="9.5" font-weight="bold" text-anchor="middle">🚫 116 必考三大救災禁忌（破除舊迷思！）</text>
              <text x="20" y="128" fill="#FFF" font-size="8.4">❌ 嚴禁室內／地下停車場用滅火毯（蓄 H₂/CO 爆燃）且禁配車底噴嘴！</text>
              <text x="20" y="144" fill="#FFF" font-size="8.4">❌ 嚴禁撬棒／穿刺噴嘴「刺穿」電池包（防連鎖短路爆炸與高壓觸電）！</text>
              <text x="20" y="160" fill="#FECACA" font-size="8.4">❌ 嚴禁貿然開冒煙「密閉儲能貨櫃門」（防爆燃）；並截流重金屬廢水！</text>
            </svg>`,
          caption: "【消防署 115/09 實證突破】EV 與燃油車自由燃燒 HRR Max 皆約 5–10 MW！勿對密封電池包盲目狂灌水：先 <75 秒快壓車廂、完整密封採管理性燃燒＋周邊防護、室內禁用滅火毯、TIC 監測 ≥45 分鐘＋暫存區 ≥15m 淨空！"
        };
      }
      return {
        svg: `
          <svg viewBox="0 0 360 176" xmlns="http://www.w3.org/2000/svg">
            <rect width="360" height="176" fill="#0F172A"/>
            <text x="180" y="17" fill="#FACC15" font-size="10.2" font-weight="bold" text-anchor="middle">鋰離子電池「熱失控 (Thermal Runaway)」四階段連鎖機理</text>

            <rect x="10" y="28" width="78" height="84" rx="7" fill="#1E3A5F" stroke="#38BDF8" stroke-width="1.5"/>
            <text x="49" y="44" fill="#7DD3FC" font-size="9.5" font-weight="bold" text-anchor="middle">① SEI 膜分解</text>
            <text x="49" y="59" fill="#FEF08A" font-size="10" font-weight="bold" text-anchor="middle">80–120℃</text>
            <text x="49" y="75" fill="#E2E8F0" font-size="8.2" text-anchor="middle">機械/電氣/熱濫用</text>
            <text x="49" y="88" fill="#CBD5E1" font-size="8.2" text-anchor="middle">負極與電解液反應</text>
            <text x="49" y="101" fill="#BAE6FD" font-size="8.2" text-anchor="middle">開始放熱產氣</text>

            <path class="svg-flow" d="M90 70 L98 70" stroke="#FACC15" stroke-width="2.5"/>
            <rect x="100" y="28" width="78" height="84" rx="7" fill="#78350F" stroke="#FBBF24" stroke-width="1.5"/>
            <text x="139" y="44" fill="#FDE68A" font-size="9.5" font-weight="bold" text-anchor="middle">② 隔膜熔融</text>
            <text x="139" y="59" fill="#FEF08A" font-size="10" font-weight="bold" text-anchor="middle">130–170℃</text>
            <text x="139" y="75" fill="#FFF" font-size="8.2" text-anchor="middle">PE/PP 隔膜收縮</text>
            <text x="139" y="88" fill="#FDE68A" font-size="8.2" text-anchor="middle">正負極內部短路</text>
            <text x="139" y="101" fill="#FED7AA" font-size="8.2" text-anchor="middle">鼓脹排白煙(H₂/CO)</text>

            <path class="svg-flow" d="M180 70 L188 70" stroke="#F97316" stroke-width="2.5"/>
            <rect x="190" y="28" width="78" height="84" rx="7" fill="#9A3412" stroke="#FB923C" stroke-width="1.8"/>
            <text x="229" y="44" fill="#FFEDD5" font-size="9.5" font-weight="bold" text-anchor="middle">③ 正極釋氧</text>
            <text x="229" y="59" fill="#FEF08A" font-size="10" font-weight="bold" text-anchor="middle">180–250℃</text>
            <text x="229" y="75" fill="#FFF" font-size="8.2" text-anchor="middle">NMC/NCA 熱分解</text>
            <text x="229" y="88" fill="#FEF08A" font-size="8.5" font-weight="bold" text-anchor="middle">自行釋放 O₂！</text>
            <text x="229" y="101" fill="#FED7AA" font-size="8.2" text-anchor="middle">窒息法完全無效</text>

            <path class="svg-flow" d="M270 70 L278 70" stroke="#EF4444" stroke-width="2.5"/>
            <rect class="svg-pulse" x="280" y="28" width="72" height="84" rx="7" fill="#7F1D1D" stroke="#F87171" stroke-width="2"/>
            <text x="316" y="44" fill="#FCA5A5" font-size="9.5" font-weight="bold" text-anchor="middle">④ 噴射火焰</text>
            <text x="316" y="59" fill="#FEF08A" font-size="9.5" font-weight="bold" text-anchor="middle">&gt;300–1000℃</text>
            <text x="316" y="75" fill="#FFF" font-size="8.2" text-anchor="middle">2.5m 噴射焰</text>
            <text x="316" y="88" fill="#FECACA" font-size="8.2" text-anchor="middle">熱傳導連鎖擴散</text>
            <text x="316" y="101" fill="#FEF08A" font-size="8.2" text-anchor="middle">殘餘電能易復燃</text>

            <rect x="12" y="122" width="336" height="44" rx="8" fill="#1E293B" stroke="#F59E0B" stroke-width="1.4"/>
            <text x="180" y="139" fill="#FDE68A" font-size="8.5" font-weight="bold" text-anchor="middle">🔥 三元鋰(NMC/NCA)自產 O₂；磷酸鐵鋰(LFP)較穩但排氣 H₂ 仍易爆</text>
            <text x="180" y="155" fill="#CBD5E1" font-size="8.2" text-anchor="middle">&gt;1,000℃ 鋁殼熔融電池脫落・殘餘電能(Stranded Energy)致延遲復燃</text>
          </svg>`,
        caption: "【116 S級必背四階段】80–120℃ SEI膜分解 → 130–170℃ 隔膜熔融內短路 → 180–250℃ 正極熱分解「自產 O₂」（窒息法失效元凶！）→ >300–1,000℃ 2.5m 噴射火焰＆連鎖傳播，撲滅後因殘餘電能極易延遲復燃！"
      };
    }
  }
};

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
      <div style="font-size:11.5px;font-weight:900;" class="text-yellow">${escapeHtml(def.title)}</div>
      <div class="row wrap" style="gap:5px;">
        ${def.tabs.map((t) => `
          <button type="button" class="btn btn-xs ${activeStep === t.id ? "btn-yellow" : "btn-glass"}" data-action="anim-step" data-animid="${escapeHtml(animId)}" data-step="${escapeHtml(t.id)}">
            ${escapeHtml(t.label)}
          </button>
        `).join("")}
      </div>
      <div class="anim-stage">${out.svg}</div>
      <div class="anim-caption">${escapeHtml(out.caption)}</div>
    </div>
  `;
}

export const ANIMATION_IDS = Object.keys(ANIMATIONS);
