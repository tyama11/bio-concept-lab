import {
    evaluateTranscription,
                            
} from './transcription-model.js';
import {
    GAMETOGENESIS_STAGES,
    getAssortmentAlleles,
    getGametogenesisStage,
                            
} from './gametogenesis-model.js';
import {
    computeReplicationSnapshot,
                         
                          
} from './replication-model.js';
import {
    computeActionPotentialSnapshot,
    computeVoltageMv,
    MAX_TIME_MS,
    THRESHOLD_MV,
                              
                      
} from './action-potential-model.js';

function escapeXml(text        )         {
    return text
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
}

/** 1. 真核生物の転写調節ラボ SVG */
export function renderTranscriptionSvg(state                    )         {
    const evalResult = evaluateTranscription(state);
    const looped = state.isDnaLooped;
    const prog = evalResult.level === 'none' ? 0 : state.mrnaProgress;

    // DNAパス（直線 vs ループ屈曲）
    const dnaPath = looped
        ? 'M 46,355 L 140,355 C 195,355 150,155 245,155 C 335,155 345,275 370,355 L 718,355'
        : 'M 46,355 L 718,355';

    const dnaPath2 = looped
        ? 'M 46,367 L 140,367 C 207,367 162,167 245,167 C 323,167 333,287 370,367 L 718,367'
        : 'M 46,367 L 718,367';

    // エンハンサー位置（ループ時はプロモーター上方へ接近）
    const enhX = looped ? 245 : 138;
    const enhY = looped ? 161 : 361;

    // RNAポリメラーゼの位置（再生中に構造遺伝子上を移動、基本転写因子と重ならない高さに配置）
    const polX = evalResult.polBound ? 432 + (prog / 100) * 198 : 432;
    const polY = evalResult.polBound ? 298 : 220;

    // mRNAの長さ
    const mrnaLen = evalResult.polBound ? (prog / 100) * 195 : 0;
    const meterColor =
        evalResult.level === 'high'
            ? '#0E6D2F'
            : evalResult.level === 'basal'
              ? '#D97706'
              : '#94A3B8';

    return `
<svg viewBox="0 0 760 500" class="lab-svg" role="img" aria-label="真核生物の転写調節シミュレーション図">
  <defs>
    <linearGradient id="tr-bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#F6FBF9"/>
      <stop offset="100%" stop-color="#EBF5F2"/>
    </linearGradient>
    <filter id="soft-shadow" x="-15%" y="-15%" width="130%" height="130%">
      <feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#0F172A" flood-opacity="0.12"/>
    </filter>
  </defs>

  <rect x="0" y="0" width="760" height="500" rx="20" fill="url(#tr-bg)"/>

  <!-- 上部ステータス＆転写活性メーター -->
  <rect x="20" y="18" width="720" height="54" rx="14" fill="#FFFFFF" stroke="#D5E4DF" stroke-width="1.5"/>
  <text x="38" y="42" font-size="13" font-weight="700" fill="#475569">転写活性レベル</text>
  <rect x="38" y="50" width="220" height="12" rx="6" fill="#E2E8F0"/>
  <rect x="38" y="50" width="${Math.round(2.2 * evalResult.ratePercent)}" height="12" rx="6" fill="${meterColor}"/>
  <text x="270" y="61" font-size="15" font-weight="800" fill="${meterColor}">${escapeXml(evalResult.statusBadge)}</text>
  <text x="722" y="50" text-anchor="end" font-size="12" font-weight="700" fill="#006B5F">核内（真核生物・DNA二本鎖）</text>

  <!-- DNA二本鎖バックボーン -->
  <path d="${dnaPath}" fill="none" stroke="#334155" stroke-width="6" stroke-linecap="round"/>
  <path d="${dnaPath2}" fill="none" stroke="#64748B" stroke-width="6" stroke-linecap="round"/>

  <!-- エンハンサー領域（紫ハイライト） -->
  <g transform="translate(${enhX}, ${enhY})">
    <rect x="-56" y="-12" width="112" height="24" rx="8" fill="#7C3AED" filter="url(#soft-shadow)"/>
    <text x="0" y="4" text-anchor="middle" font-size="12" font-weight="800" fill="#FFFFFF">エンハンサー</text>
  </g>

  <!-- プロモーター領域（青ハイライト） -->
  <g transform="translate(392, 361)">
    <rect x="-48" y="-12" width="96" height="24" rx="8" fill="#0284C7" filter="url(#soft-shadow)"/>
    <text x="0" y="4" text-anchor="middle" font-size="12" font-weight="800" fill="#FFFFFF">プロモーター</text>
    <text x="0" y="30" text-anchor="middle" font-size="11" font-weight="700" fill="#0369A1">（TATAボックス）</text>
  </g>

  <!-- 構造遺伝子（転写される領域） -->
  <g transform="translate(592, 361)">
    <rect x="-106" y="-12" width="212" height="24" rx="8" fill="#0D9488"/>
    <text x="0" y="4" text-anchor="middle" font-size="12" font-weight="800" fill="#FFFFFF">構造遺伝子（アルブミン等）</text>
    <text x="0" y="30" text-anchor="middle" font-size="11" font-weight="700" fill="#0F766E">転写開始点 → 5'→3' 方向へmRNA合成</text>
  </g>

  <!-- 転写開始点の折れ矢印 -->
  <path d="M 482,349 L 482,324 L 512,324" fill="none" stroke="#0F766E" stroke-width="2.5" stroke-linecap="round"/>
  <polygon points="512,319 522,324 512,329" fill="#0F766E"/>

  <!-- ① 基本転写因子 (GTF) -->
  ${
      state.hasGTF
          ? `
  <g transform="translate(392, 333)" filter="url(#soft-shadow)">
    <rect x="-42" y="-18" width="84" height="30" rx="12" fill="#F59E0B" stroke="#B45309" stroke-width="2"/>
    <text x="0" y="1" text-anchor="middle" font-size="11.5" font-weight="800" fill="#FFFFFF">基本転写因子</text>
  </g>`
          : `
  <g transform="translate(392, 333)" opacity="0.45">
    <rect x="-42" y="-18" width="84" height="30" rx="12" fill="none" stroke="#B45309" stroke-width="2" stroke-dasharray="5 4"/>
    <text x="0" y="1" text-anchor="middle" font-size="10.5" font-weight="700" fill="#92400E">基本転写因子</text>
  </g>`
  }

  <!-- ③ 転写調節因子 (アクチベーター) -->
  ${
      state.hasActivator
          ? `
  <g transform="translate(${enhX}, ${enhY - 30})" filter="url(#soft-shadow)">
    <rect x="-54" y="-18" width="108" height="32" rx="14" fill="#9333EA" stroke="#581C87" stroke-width="2"/>
    <text x="0" y="2" text-anchor="middle" font-size="11.5" font-weight="800" fill="#FFFFFF">転写調節因子</text>
  </g>`
          : `
  <g transform="translate(${enhX}, ${enhY - 30})" opacity="0.4">
    <rect x="-52" y="-16" width="104" height="28" rx="12" fill="none" stroke="#7C3AED" stroke-width="2" stroke-dasharray="5 4"/>
    <text x="0" y="2" text-anchor="middle" font-size="10.5" font-weight="700" fill="#6D28D9">転写調節因子</text>
  </g>`
  }

  <!-- ④ ループ時の仲介複合体（メディエーター）接触ブリッジ -->
  ${
      evalResult.loopEffective
          ? `
  <g filter="url(#soft-shadow)">
    <path d="M 295,148 C 348,165 370,220 392,282" fill="none" stroke="#EC4899" stroke-width="10" stroke-linecap="round" opacity="0.85"/>
    <rect x="295" y="206" width="104" height="28" rx="12" fill="#EC4899"/>
    <text x="347" y="224" text-anchor="middle" font-size="11" font-weight="800" fill="#FFFFFF">活性化シグナル！</text>
  </g>`
          : ''
  }

  <!-- ② RNAポリメラーゼⅡ -->
  ${
      state.hasPolII
          ? `
  <g transform="translate(${polX}, ${polY})" filter="url(#soft-shadow)">
    <ellipse cx="0" cy="0" rx="58" ry="28" fill="${evalResult.polBound ? '#10B981' : '#EF4444'}" stroke="${evalResult.polBound ? '#047857' : '#B91C1C'}" stroke-width="2.5"/>
    <text x="0" y="-2" text-anchor="middle" font-size="12" font-weight="800" fill="#FFFFFF">RNAポリメラーゼ</text>
    <text x="0" y="13" text-anchor="middle" font-size="10" font-weight="700" fill="#ECFDF5">${
        evalResult.polBound
            ? evalResult.level === 'high'
                ? 'フル稼働中！'
                : '結合済み（低速）'
            : '結合できない！'
    }</text>
  </g>`
          : ''
  }

  <!-- 結合不可時の警告矢印 -->
  ${
      !state.hasGTF && state.hasPolII
          ? `
  <g>
    <line x1="415" y1="258" x2="415" y2="306" stroke="#DC2626" stroke-width="3" stroke-dasharray="5 4"/>
    <rect x="466" y="210" width="230" height="44" rx="12" fill="#FEE2E2" stroke="#EF4444" stroke-width="1.5"/>
    <text x="581" y="229" text-anchor="middle" font-size="12" font-weight="800" fill="#991B1B">❌ 基本転写因子がないと</text>
    <text x="581" y="245" text-anchor="middle" font-size="11.5" font-weight="700" fill="#B91C1C">プロモーターを認識できない！</text>
  </g>`
          : ''
  }

  <!-- 合成中の mRNA 鎖 -->
  ${
      mrnaLen > 4
          ? `
  <g>
    <path d="M ${polX - 18},${polY - 22} Q ${polX - 38},${polY - 62} ${Math.max(390, polX - mrnaLen)},${polY - 76}" fill="none" stroke="#E11D48" stroke-width="6" stroke-linecap="round"/>
    <circle cx="${Math.max(390, polX - mrnaLen)}" cy="${polY - 76}" r="6" fill="#E11D48"/>
    <text x="${Math.max(390, polX - mrnaLen) - 8}" y="${polY - 88}" text-anchor="middle" font-size="12" font-weight="800" fill="#BE123C">5' mRNA</text>
  </g>`
          : ''
  }

  <!-- 下部凡例バー -->
  <rect x="20" y="424" width="720" height="58" rx="14" fill="#FFFFFF" stroke="#D5E4DF" stroke-width="1.5"/>
  <text x="38" y="446" font-size="12" font-weight="800" fill="#0F172A">💡 なぜ「転写調節因子」が重要なのか？</text>
  <text x="38" y="467" font-size="11.5" font-weight="600" fill="#334155">全細胞でDNAと基本転写因子は共通だが、細胞ごとに「転写調節因子」が異なるため働く遺伝子が変わる（細胞分化）！</text>
</svg>`;
}

/** 染色体のミニ描画ヘルパー（単体 or 複製済みX字） */
function renderChromosome(
    cx        ,
    cy        ,
    length        ,
    color        ,
    replicated         ,
    angleDeg = 0,
)         {
    if (!replicated) {
        return `<g transform="translate(${cx},${cy}) rotate(${angleDeg})">
          <rect x="-3.5" y="${-length / 2}" width="7" height="${length}" rx="3.5" fill="${color}"/>
          <circle cx="0" cy="0" r="3" fill="#FFFFFF" stroke="${color}" stroke-width="1.5"/>
        </g>`;
    }
    return `<g transform="translate(${cx},${cy}) rotate(${angleDeg})">
      <rect x="-3.5" y="${-length / 2}" width="7" height="${length}" rx="3.5" fill="${color}" transform="rotate(-14)"/>
      <rect x="-3.5" y="${-length / 2}" width="7" height="${length}" rx="3.5" fill="${color}" transform="rotate(14)"/>
      <circle cx="0" cy="0" r="3.5" fill="#FFFFFF" stroke="${color}" stroke-width="1.5"/>
    </g>`;
}

/** 2. 生殖細胞形成ラボ（始原生殖細胞〜減数分裂）SVG */
export function renderGametogenesisSvg(state                    )         {
    const stage = getGametogenesisStage(state.stageIndex);
    const isSperm = state.mode === 'sperm';
    const alleles = getAssortmentAlleles(state.assortmentPattern);
    const BLUE = '#2563EB'; // 父由来
    const RED = '#E11D48';  // 母由来
    const colorOf = (origin                         )         => (origin === 'paternal' ? BLUE : RED);

    let cellsMarkup = '';

    if (stage.index === 0) {
        // 始原生殖細胞（1個、2n=4、単体染色体）
        cellsMarkup = `
          <g transform="translate(380, 200)">
            <circle cx="0" cy="0" r="76" fill="#E0F2FE" stroke="#0284C7" stroke-width="3.5"/>
            <circle cx="0" cy="0" r="54" fill="#FFFFFF" stroke="#7DD3FC" stroke-width="2" stroke-dasharray="5 3"/>
            ${renderChromosome(-24, -8, 42, BLUE, false, -10)}
            ${renderChromosome(24, -8, 42, RED, false, 10)}
            ${renderChromosome(-12, 22, 26, BLUE, false, 15)}
            ${renderChromosome(14, 22, 26, RED, false, -15)}
            <text x="0" y="102" text-anchor="middle" font-size="14" font-weight="800" fill="#0F172A">始原生殖細胞 (2n=4, 2C)</text>
          </g>`;
    } else if (stage.index === 1) {
        // 精原細胞 / 卵原細胞（体細胞分裂で増殖）
        const label = isSperm ? '精原細胞' : '卵原細胞';
        cellsMarkup = `
          <g transform="translate(260, 200)">
            <circle cx="0" cy="0" r="64" fill="#DCFCE7" stroke="#16A34A" stroke-width="3"/>
            <circle cx="0" cy="0" r="46" fill="#FFFFFF" stroke="#86EFAC" stroke-width="2"/>
            ${renderChromosome(-18, -6, 36, BLUE, false, -8)}
            ${renderChromosome(18, -6, 36, RED, false, 8)}
            ${renderChromosome(-10, 18, 22, BLUE, false, 12)}
            ${renderChromosome(12, 18, 22, RED, false, -12)}
            <text x="0" y="88" text-anchor="middle" font-size="13" font-weight="800" fill="#166534">${label} (2n, 2C)</text>
          </g>
          <text x="380" y="192" text-anchor="middle" font-size="22" font-weight="800" fill="#16A34A">⇄</text>
          <text x="380" y="216" text-anchor="middle" font-size="11.5" font-weight="800" fill="#15803D">体細胞分裂で増殖</text>
          <g transform="translate(500, 200)">
            <circle cx="0" cy="0" r="64" fill="#DCFCE7" stroke="#16A34A" stroke-width="3"/>
            <circle cx="0" cy="0" r="46" fill="#FFFFFF" stroke="#86EFAC" stroke-width="2"/>
            ${renderChromosome(-18, -6, 36, BLUE, false, -8)}
            ${renderChromosome(18, -6, 36, RED, false, 8)}
            ${renderChromosome(-10, 18, 22, BLUE, false, 12)}
            ${renderChromosome(12, 18, 22, RED, false, -12)}
            <text x="0" y="88" text-anchor="middle" font-size="13" font-weight="800" fill="#166534">${label} (2n, 2C)</text>
          </g>`;
    } else if (stage.index === 2) {
        // 一次精母細胞 / 一次卵母細胞（成長＋DNA複製 4C）
        const r = isSperm ? 84 : 104;
        const fill = isSperm ? '#E0E7FF' : '#FEF3C7';
        const stroke = isSperm ? '#4F46E5' : '#D97706';
        const label = isSperm ? '一次精母細胞 (2n=4, 4C)' : '一次卵母細胞（栄養たっぷり！ 2n=4, 4C）';
        cellsMarkup = `
          <g transform="translate(380, 198)">
            <circle cx="0" cy="0" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="3.5"/>
            <circle cx="0" cy="0" r="56" fill="#FFFFFF" stroke="${stroke}" stroke-width="1.5" stroke-dasharray="5 3"/>
            ${renderChromosome(-26, -12, 42, BLUE, true, -5)}
            ${renderChromosome(26, -12, 42, RED, true, 5)}
            ${renderChromosome(-16, 24, 26, BLUE, true, 8)}
            ${renderChromosome(18, 24, 26, RED, true, -8)}
            <text x="0" y="${r + 22}" text-anchor="middle" font-size="13.5" font-weight="800" fill="#0F172A">${label}</text>
          </g>`;
    } else if (stage.index === 3) {
        // 減数第一分裂・中期（対合・二価染色体）
        const cx = isSperm ? 380 : 418; // 卵形成では紡錘体が端に寄る！
        const cellR = isSperm ? 92 : 104;
        const fill = isSperm ? '#E0E7FF' : '#FEF3C7';
        const stroke = isSperm ? '#4F46E5' : '#D97706';
        cellsMarkup = `
          <g transform="translate(380, 198)">
            <circle cx="0" cy="0" r="${cellR}" fill="${fill}" stroke="${stroke}" stroke-width="3.5"/>
            <!-- 紡錘糸 -->
            <line x1="${cx - 380 - 65}" y1="0" x2="${cx - 380 - 14}" y2="-22" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="4 3"/>
            <line x1="${cx - 380 + 65}" y1="0" x2="${cx - 380 + 14}" y2="-22" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="4 3"/>
            <line x1="${cx - 380 - 65}" y1="0" x2="${cx - 380 - 14}" y2="24" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="4 3"/>
            <line x1="${cx - 380 + 65}" y1="0" x2="${cx - 380 + 14}" y2="24" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="4 3"/>
            <!-- 二価染色体（大の組） -->
            ${renderChromosome(cx - 380 - 15, -24, 40, colorOf(alleles.leftLarge), true, 0)}
            ${renderChromosome(cx - 380 + 15, -24, 40, colorOf(alleles.rightLarge), true, 0)}
            <!-- 二価染色体（小の組） -->
            ${renderChromosome(cx - 380 - 14, 26, 26, colorOf(alleles.leftSmall), true, 0)}
            ${renderChromosome(cx - 380 + 14, 26, 26, colorOf(alleles.rightSmall), true, 0)}
            <text x="0" y="${cellR + 22}" text-anchor="middle" font-size="13" font-weight="800" fill="#0F172A">対合して二価染色体を形成（パターン${state.assortmentPattern + 1}）${isSperm ? '' : ' ※紡錘体が端に寄る！'}</text>
          </g>`;
    } else if (stage.index === 4) {
        // 減数第一分裂完了（n=2, 2C）
        if (isSperm) {
            cellsMarkup = `
              <g transform="translate(265, 198)">
                <circle cx="0" cy="0" r="68" fill="#CCFBF1" stroke="#0D9488" stroke-width="3.5"/>
                ${renderChromosome(-14, -10, 40, colorOf(alleles.leftLarge), true, 0)}
                ${renderChromosome(16, 16, 26, colorOf(alleles.leftSmall), true, 0)}
                <text x="0" y="92" text-anchor="middle" font-size="13" font-weight="800" fill="#115E59">二次精母細胞 (n=2, 2C)</text>
              </g>
              <g transform="translate(495, 198)">
                <circle cx="0" cy="0" r="68" fill="#CCFBF1" stroke="#0D9488" stroke-width="3.5"/>
                ${renderChromosome(-14, -10, 40, colorOf(alleles.rightLarge), true, 0)}
                ${renderChromosome(16, 16, 26, colorOf(alleles.rightSmall), true, 0)}
                <text x="0" y="92" text-anchor="middle" font-size="13" font-weight="800" fill="#115E59">二次精母細胞 (n=2, 2C)</text>
              </g>`;
        } else {
            cellsMarkup = `
              <g transform="translate(320, 198)">
                <circle cx="0" cy="0" r="94" fill="#FEF3C7" stroke="#D97706" stroke-width="3.5"/>
                ${renderChromosome(-16, -12, 42, colorOf(alleles.leftLarge), true, 0)}
                ${renderChromosome(18, 18, 26, colorOf(alleles.leftSmall), true, 0)}
                <text x="0" y="116" text-anchor="middle" font-size="13.5" font-weight="800" fill="#92400E">二次卵母細胞 (n=2, 2C)</text>
              </g>
              <g transform="translate(490, 198)">
                <circle cx="0" cy="0" r="30" fill="#F1F5F9" stroke="#64748B" stroke-width="2.5"/>
                ${renderChromosome(-6, -4, 20, colorOf(alleles.rightLarge), true, 0)}
                ${renderChromosome(7, 8, 14, colorOf(alleles.rightSmall), true, 0)}
                <text x="0" y="52" text-anchor="middle" font-size="12.5" font-weight="800" fill="#475569">第一極体 (n=2, 2C)</text>
                <text x="0" y="68" text-anchor="middle" font-size="11" font-weight="700" fill="#DC2626">← 不等分裂！</text>
              </g>`;
        }
    } else if (stage.index === 5) {
        // 減数第二分裂完了（n=2, 1C）
        if (isSperm) {
            const xs = [155, 305, 455, 605];
            cellsMarkup = xs
                .map((x, idx) => {
                    const isLeft = idx < 2;
                    const cL = colorOf(isLeft ? alleles.leftLarge : alleles.rightLarge);
                    const cS = colorOf(isLeft ? alleles.leftSmall : alleles.rightSmall);
                    return `
                      <g transform="translate(${x}, 198)">
                        <circle cx="0" cy="0" r="52" fill="#E0F2FE" stroke="#0284C7" stroke-width="3"/>
                        ${renderChromosome(-10, -8, 34, cL, false, -6)}
                        ${renderChromosome(12, 12, 22, cS, false, 8)}
                        <text x="0" y="74" text-anchor="middle" font-size="12.5" font-weight="800" fill="#0369A1">精細胞 (n, C)</text>
                      </g>`;
                })
                .join('');
        } else {
            cellsMarkup = `
              <g transform="translate(290, 198)">
                <circle cx="0" cy="0" r="92" fill="#FEF3C7" stroke="#D97706" stroke-width="3.5"/>
                ${renderChromosome(-14, -10, 40, colorOf(alleles.leftLarge), false, -8)}
                ${renderChromosome(16, 16, 26, colorOf(alleles.leftSmall), false, 8)}
                <text x="0" y="114" text-anchor="middle" font-size="13.5" font-weight="800" fill="#92400E">卵細胞 ×1 (n=2, C)</text>
              </g>
              <g transform="translate(470, 145)">
                <circle cx="0" cy="0" r="24" fill="#F1F5F9" stroke="#64748B" stroke-width="2"/>
                ${renderChromosome(-5, -3, 16, colorOf(alleles.leftLarge), false, 0)}
                ${renderChromosome(6, 5, 11, colorOf(alleles.leftSmall), false, 0)}
                <text x="44" y="5" font-size="12" font-weight="700" fill="#475569">第二極体 (n, C)</text>
              </g>
              <g transform="translate(470, 205)">
                <circle cx="0" cy="0" r="22" fill="#F1F5F9" stroke="#64748B" stroke-width="2"/>
                ${renderChromosome(-5, -3, 15, colorOf(alleles.rightLarge), false, 0)}
                ${renderChromosome(6, 5, 10, colorOf(alleles.rightSmall), false, 0)}
                <text x="44" y="5" font-size="12" font-weight="700" fill="#475569">極体 (n, C)</text>
              </g>
              <g transform="translate(470, 260)">
                <circle cx="0" cy="0" r="22" fill="#F1F5F9" stroke="#64748B" stroke-width="2"/>
                ${renderChromosome(-5, -3, 15, colorOf(alleles.rightLarge), false, 0)}
                ${renderChromosome(6, 5, 10, colorOf(alleles.rightSmall), false, 0)}
                <text x="44" y="5" font-size="12" font-weight="700" fill="#475569">極体 (n, C)</text>
              </g>`;
        }
    } else {
        // ステージ6: 分化・完成（精子×4 / 卵×1＋退化する極体）
        if (isSperm) {
            const xs = [155, 305, 455, 605];
            cellsMarkup = xs
                .map((x, idx) => {
                    const isLeft = idx < 2;
                    const cL = colorOf(isLeft ? alleles.leftLarge : alleles.rightLarge);
                    const cS = colorOf(isLeft ? alleles.leftSmall : alleles.rightSmall);
                    return `
                      <g transform="translate(${x}, 182)">
                        <!-- 鞭毛（尾） -->
                        <path d="M 0,28 Q -16,58 4,82 Q 20,100 -4,116" fill="none" stroke="#0284C7" stroke-width="4" stroke-linecap="round"/>
                        <!-- 中片（ミトコンドリア） -->
                        <rect x="-6" y="16" width="12" height="16" rx="5" fill="#F59E0B"/>
                        <!-- 頭部 -->
                        <ellipse cx="0" cy="-6" rx="22" ry="26" fill="#E0F2FE" stroke="#0284C7" stroke-width="3"/>
                        ${renderChromosome(-6, -8, 20, cL, false, -5)}
                        ${renderChromosome(7, 2, 14, cS, false, 8)}
                        <text x="0" y="138" text-anchor="middle" font-size="12.5" font-weight="800" fill="#0369A1">精子 ${idx + 1} (n, C)</text>
                      </g>`;
                })
                .join('');
        } else {
            cellsMarkup = `
              <g transform="translate(290, 198)">
                <circle cx="0" cy="0" r="96" fill="#FEF08A" stroke="#CA8A04" stroke-width="4"/>
                <circle cx="0" cy="0" r="78" fill="#FEF9C3" stroke="#EAB308" stroke-width="2" stroke-dasharray="6 4"/>
                ${renderChromosome(-14, -10, 40, colorOf(alleles.leftLarge), false, -8)}
                ${renderChromosome(16, 16, 26, colorOf(alleles.leftSmall), false, 8)}
                <text x="0" y="118" text-anchor="middle" font-size="14" font-weight="800" fill="#854D0E">成熟した卵 ×1個 (n=2, C)</text>
              </g>
              <g opacity="0.45">
                <circle cx="475" cy="148" r="18" fill="#E2E8F0" stroke="#64748B" stroke-width="2" stroke-dasharray="4 3"/>
                <circle cx="475" cy="202" r="18" fill="#E2E8F0" stroke="#64748B" stroke-width="2" stroke-dasharray="4 3"/>
                <circle cx="475" cy="256" r="18" fill="#E2E8F0" stroke="#64748B" stroke-width="2" stroke-dasharray="4 3"/>
                <text x="510" y="206" font-size="13" font-weight="800" fill="#475569">3個の極体は退化・消失</text>
              </g>`;
        }
    }

    // 下部：1細胞あたりDNA量グラフ (2C -> 4C -> 2C -> C)
    const axisLabels = ['始原生殖', '原細胞', '一次母細胞', '一分裂中期', '一分裂完了', '二分裂完了', '分化完成'];
    const graphPoints = GAMETOGENESIS_STAGES.map((st, idx) => {
        const gx = 92 + idx * 102;
        const gy = st.dnaAmountC === 4 ? 386 : st.dnaAmountC === 2 ? 426 : 448;
        return { gx, gy, st, axisLabel: axisLabels[idx] ?? st.shortLabel };
    });
    const polyline = graphPoints.map((p) => `${p.gx},${p.gy}`).join(' ');
    const curPt = graphPoints[stage.index] ;

    return `
<svg viewBox="0 0 760 500" class="lab-svg" role="img" aria-label="生殖細胞形成と減数分裂のシミュレーション図">
  <rect x="0" y="0" width="760" height="500" rx="20" fill="#F8FAFC"/>

  <!-- 上部ステータスバッジ -->
  <rect x="20" y="16" width="720" height="48" rx="14" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
  <text x="36" y="45" font-size="15" font-weight="800" fill="#0F172A">Step ${stage.index + 1}/7：${escapeXml(isSperm ? stage.spermName : stage.eggName)}</text>
  <rect x="448" y="26" width="84" height="28" rx="14" fill="${stage.ploidy === '2n' ? '#DBEAFE' : '#FCE7F3'}"/>
  <text x="490" y="45" text-anchor="middle" font-size="13" font-weight="800" fill="${stage.ploidy === '2n' ? '#1D4ED8' : '#BE185D'}">核相 ${stage.ploidy}=${stage.chromosomeCount}</text>
  <rect x="542" y="26" width="90" height="28" rx="14" fill="#FEF3C7"/>
  <text x="587" y="45" text-anchor="middle" font-size="13" font-weight="800" fill="#B45309">DNA量 ${stage.dnaAmountC}C</text>
  <rect x="642" y="26" width="86" height="28" rx="14" fill="#E0F2FE"/>
  <text x="685" y="45" text-anchor="middle" font-size="12" font-weight="800" fill="#0369A1">${isSperm ? '♂ 精子形成' : '♀ 卵形成'}</text>

  <!-- 凡例（父由来・母由来） -->
  <rect x="24" y="76" width="10" height="16" rx="4" fill="${BLUE}"/>
  <text x="40" y="89" font-size="11.5" font-weight="700" fill="#334155">父由来染色体</text>
  <rect x="128" y="76" width="10" height="16" rx="4" fill="${RED}"/>
  <text x="144" y="89" font-size="11.5" font-weight="700" fill="#334155">母由来染色体</text>

  <!-- 細胞描画エリア -->
  ${cellsMarkup}

  <!-- 下部：1細胞あたりDNA量推移グラフ -->
  <rect x="20" y="346" width="720" height="138" rx="14" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
  <text x="36" y="368" font-size="12.5" font-weight="800" fill="#0F172A">📊 1細胞あたりの相対DNA量（C）の変化</text>

  <!-- 横ガイドライン -->
  <line x1="72" y1="386" x2="720" y2="386" stroke="#E2E8F0" stroke-dasharray="4 4"/>
  <text x="64" y="390" text-anchor="end" font-size="11" font-weight="700" fill="#64748B">4C</text>
  <line x1="72" y1="426" x2="720" y2="426" stroke="#E2E8F0" stroke-dasharray="4 4"/>
  <text x="64" y="430" text-anchor="end" font-size="11" font-weight="700" fill="#64748B">2C</text>
  <line x1="72" y1="448" x2="720" y2="448" stroke="#E2E8F0" stroke-dasharray="4 4"/>
  <text x="64" y="452" text-anchor="end" font-size="11" font-weight="700" fill="#64748B">1C</text>

  <!-- 現在のステップ強調帯 -->
  <rect x="${curPt.gx - 36}" y="374" width="72" height="98" rx="10" fill="#CCFBF1" opacity="0.6"/>

  <!-- 折れ線 -->
  <polyline points="${polyline}" fill="none" stroke="#006B5F" stroke-width="3.5" stroke-linejoin="round"/>
  ${graphPoints
      .map(
          (p) => `
    <circle cx="${p.gx}" cy="${p.gy}" r="${p.st.index === stage.index ? 7 : 4.5}" fill="${p.st.index === stage.index ? '#F59E0B' : '#006B5F'}" stroke="#FFFFFF" stroke-width="2"/>
    <text x="${p.gx}" y="472" text-anchor="middle" font-size="10.5" font-weight="${p.st.index === stage.index ? '800' : '600'}" fill="${p.st.index === stage.index ? '#0F172A' : '#64748B'}">${escapeXml(p.axisLabel)}</text>`,
      )
      .join('')}
</svg>`;
}

/** 3. DNA複製フォークラボ SVG */
export function renderReplicationSvg(state                  )         {
    const snap = computeReplicationSnapshot(state);
    const hl = state.highlight;
    const opacityOf = (target                 )         => (hl === 'all' || hl === target ? 1 : 0.25);

    const startX = 64;
    const endX = 696;
    const span = endX - startX;
    const forkX = startX + (snap.forkPct / 100) * span;
    const leadEndX = startX + (snap.leadingLengthPct / 100) * span;

    // 岡崎フラグメント描画
    const fragmentsMarkup = snap.fragments
        .map((frag) => {
            const xRight = startX + (frag.startPct / 100) * span;
            const xLeft = startX + (frag.endPct / 100) * span;
            const primerW = frag.hasPrimer ? Math.min(26, Math.max(10, (xRight - xLeft) * 0.22)) : 0;
            return `
              <!-- 岡崎フラグメント ${frag.id} (5'→3' 右から左へ伸長) -->
              <line x1="${xRight - primerW}" y1="304" x2="${xLeft}" y2="304" stroke="#7C3AED" stroke-width="8" stroke-linecap="round"/>
              ${
                  frag.hasPrimer
                      ? `<line x1="${xRight}" y1="304" x2="${xRight - primerW}" y2="304" stroke="#F59E0B" stroke-width="9" stroke-linecap="round" opacity="${opacityOf('primase')}"/>`
                      : ''
              }
              <!-- 伸長方向矢印（左向き 5'→3'） -->
              <polygon points="${xLeft - 10},304 ${xLeft + 2},297 ${xLeft + 2},311" fill="#7C3AED"/>
              <text x="${(xLeft + xRight) / 2}" y="284" text-anchor="middle" font-size="10.5" font-weight="800" fill="#6D28D9">断片#${frag.id} (3'←5')</text>
              ${
                  frag.ligated
                      ? `<g transform="translate(${xRight + 2}, 304)" opacity="${opacityOf('ligase')}">
                           <circle cx="0" cy="0" r="12" fill="#EC4899" stroke="#FFFFFF" stroke-width="2"/>
                           <text x="0" y="4" text-anchor="middle" font-size="10" font-weight="800" fill="#FFFFFF">結</text>
                         </g>`
                      : ''
              }`;
        })
        .join('');

    return `
<svg viewBox="0 0 760 500" class="lab-svg" role="img" aria-label="DNA複製フォークのシミュレーション図">
  <rect x="0" y="0" width="760" height="500" rx="20" fill="#F8FAFC"/>

  <!-- 上部見出し -->
  <rect x="20" y="16" width="720" height="48" rx="14" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
  <text x="38" y="45" font-size="14.5" font-weight="800" fill="#0F172A">${escapeXml(snap.phaseTitle)}</text>
  <text x="720" y="45" text-anchor="end" font-size="13" font-weight="800" fill="#006B5F">進行度：${Math.round(state.progress)}%</text>

  <!-- 進行方向ラベル -->
  <text x="380" y="92" text-anchor="middle" font-size="12.5" font-weight="800" fill="#475569">複製フォークの進行方向 ━━━▶</text>

  <!-- 親DNA（上側鋳型鎖：3'→5'） -->
  <path d="M ${startX},162 L ${forkX - 24},162 Q ${forkX + 10},162 ${Math.min(endX, forkX + 44)},236 L ${endX},236" fill="none" stroke="#1E293B" stroke-width="7" stroke-linecap="round"/>
  <text x="${startX - 8}" y="166" text-anchor="end" font-size="13" font-weight="800" fill="#1E293B">3'</text>
  <text x="${endX + 8}" y="240" font-size="13" font-weight="800" fill="#1E293B">5'</text>

  <!-- 親DNA（下側鋳型鎖：5'→3'） -->
  <path d="M ${startX},334 L ${forkX - 24},334 Q ${forkX + 10},334 ${Math.min(endX, forkX + 44)},258 L ${endX},258" fill="none" stroke="#1E293B" stroke-width="7" stroke-linecap="round"/>
  <text x="${startX - 8}" y="338" text-anchor="end" font-size="13" font-weight="800" fill="#1E293B">5'</text>
  <text x="${endX + 8}" y="262" font-size="13" font-weight="800" fill="#1E293B">3'</text>

  <!-- リーディング鎖（上側：5'→3' 連続合成！） -->
  ${
      leadEndX > startX + 8
          ? `
  <line x1="${startX + 4}" y1="190" x2="${startX + 26}" y2="190" stroke="#F59E0B" stroke-width="9" stroke-linecap="round" opacity="${opacityOf('primase')}"/>
  <line x1="${startX + 26}" y1="190" x2="${leadEndX}" y2="190" stroke="#059669" stroke-width="8" stroke-linecap="round"/>
  <polygon points="${leadEndX + 10},190 ${leadEndX - 2},183 ${leadEndX - 2},197" fill="#059669"/>
  <text x="${startX + 4}" y="142" font-size="12" font-weight="800" fill="#047857">5' リーディング鎖（連続合成 5'→3'）</text>
  <!-- DNAポリメラーゼ（リーディング側） -->
  <g transform="translate(${leadEndX}, 190)" opacity="${opacityOf('polymerase')}">
    <ellipse cx="0" cy="0" rx="34" ry="18" fill="#10B981" stroke="#047857" stroke-width="2"/>
    <text x="0" y="4" text-anchor="middle" font-size="10.5" font-weight="800" fill="#FFFFFF">DNAポリ</text>
  </g>`
          : ''
  }

  <!-- ラギング鎖（下側：不連続合成・岡崎フラグメント） -->
  ${fragmentsMarkup}
  <text x="${startX + 4}" y="366" font-size="12" font-weight="800" fill="#6D28D9">ラギング鎖（フォークと逆向きに 5'→3' 不連続合成・岡崎フラグメント）</text>

  <!-- ヘリカーゼ（複製フォーク分岐点） -->
  <g transform="translate(${Math.min(endX - 24, forkX + 10)}, 247)" opacity="${opacityOf('helicase')}">
    <polygon points="-32,-26 32,0 -32,26" fill="#0EA5E9" stroke="#0369A1" stroke-width="2.5"/>
    <text x="-7" y="4" text-anchor="middle" font-size="9.5" font-weight="800" fill="#FFFFFF">ヘリカーゼ</text>
  </g>

  <!-- 下部：酵素の色凡例＆大原則 -->
  <rect x="20" y="406" width="720" height="76" rx="14" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
  <text x="38" y="430" font-size="12.5" font-weight="800" fill="#0F172A">🔑 絶対ルール：DNAポリメラーゼは新生鎖を「5' → 3'」方向にしか伸ばせない！</text>
  <g transform="translate(38, 450)">
    <rect x="0" y="-8" width="14" height="14" rx="4" fill="#0EA5E9"/>
    <text x="20" y="3" font-size="11.5" font-weight="700" fill="#334155">ヘリカーゼ</text>
    <rect x="115" y="-8" width="14" height="14" rx="4" fill="#F59E0B"/>
    <text x="135" y="3" font-size="11.5" font-weight="700" fill="#334155">RNAプライマー</text>
    <rect x="255" y="-8" width="14" height="14" rx="4" fill="#10B981"/>
    <text x="275" y="3" font-size="11.5" font-weight="700" fill="#334155">リーディング鎖(連続)</text>
    <rect x="425" y="-8" width="14" height="14" rx="4" fill="#7C3AED"/>
    <text x="445" y="3" font-size="11.5" font-weight="700" fill="#334155">岡崎フラグメント</text>
    <rect x="575" y="-8" width="14" height="14" rx="4" fill="#EC4899"/>
    <text x="595" y="3" font-size="11.5" font-weight="700" fill="#334155">DNAリガーゼ</text>
  </g>
</svg>`;
}

function channelLabel(ch              )                                  {
    if (ch === 'open') return { text: '開（通過中！）', color: '#EA580C' };
    if (ch === 'inactivated') return { text: '不活性化（蓋閉）', color: '#7C3AED' };
    return { text: '閉', color: '#64748B' };
}

/** 4. 活動電位・興奮の伝導ラボ SVG */
export function renderActionPotentialSvg(state                      )         {
    const snap = computeActionPotentialSnapshot(state);
    const naInfo = channelLabel(snap.naChannel);
    const kInfo = channelLabel(snap.kChannel);

    // 膜電位カーブのSVGポイント生成
    const plotLeft = 78;
    const plotRight = 716;
    const plotTop = 304;
    const plotBottom = 458;
    const mvToY = (mv        )         => {
        // +40mV -> plotTop, -90mV -> plotBottom
        const ratio = (40 - mv) / 130;
        return plotTop + ratio * (plotBottom - plotTop);
    };
    const tToX = (t        )         => plotLeft + (t / MAX_TIME_MS) * (plotRight - plotLeft);

    const curvePts           = [];
    for (let i = 0; i <= 80; i++) {
        const t = (i / 80) * MAX_TIME_MS;
        const mv = computeVoltageMv(state.stimulusStrength, t);
        curvePts.push(`${tToX(t).toFixed(1)},${mvToY(mv).toFixed(1)}`);
    }

    const curX = tToX(state.timeMs);
    const curY = mvToY(snap.voltageMv);
    const threshY = mvToY(THRESHOLD_MV);

    // 軸索7区画の伝導マップ
    const segmentsMarkup = snap.segments
        .map((seg, i) => {
            const x = 392 + i * 48;
            const fill = seg === 'excited' ? '#F97316' : seg === 'refractory' ? '#8B5CF6' : '#CBD5E1';
            const label = seg === 'excited' ? '＋' : seg === 'refractory' ? '休' : '－';
            const myelinCover =
                state.nerveType === 'myelinated' && i % 2 === 1
                    ? `<rect x="${x - 2}" y="114" width="44" height="58" rx="10" fill="#FEF08A" stroke="#CA8A04" stroke-width="2" opacity="0.88"/>
                       <text x="${x + 20}" y="147" text-anchor="middle" font-size="10" font-weight="800" fill="#854D0E">髄鞘</text>`
                    : '';
            return `
              <rect x="${x}" y="122" width="40" height="42" rx="8" fill="${fill}" stroke="#334155" stroke-width="1.5"/>
              <text x="${x + 20}" y="148" text-anchor="middle" font-size="14" font-weight="800" fill="#FFFFFF">${label}</text>
              ${myelinCover}`;
        })
        .join('');

    return `
<svg viewBox="0 0 760 500" class="lab-svg" role="img" aria-label="活動電位と興奮の伝導シミュレーション図">
  <rect x="0" y="0" width="760" height="500" rx="20" fill="#F8FAFC"/>

  <!-- 上部ステータスバー -->
  <rect x="20" y="14" width="720" height="46" rx="14" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
  <text x="36" y="42" font-size="14.5" font-weight="800" fill="#0F172A">${escapeXml(snap.phaseLabel)}</text>
  <rect x="526" y="23" width="96" height="28" rx="14" fill="${snap.voltageMv > 0 ? '#FFEDD5' : '#E0F2FE'}"/>
  <text x="574" y="42" text-anchor="middle" font-size="13.5" font-weight="800" fill="${snap.voltageMv > 0 ? '#C2410C' : '#0369A1'}">${snap.voltageMv > 0 ? '+' : ''}${snap.voltageMv.toFixed(0)} mV</text>
  <text x="722" y="42" text-anchor="end" font-size="12.5" font-weight="700" fill="#475569">時刻 ${state.timeMs.toFixed(1)} ms</text>

  <!-- 左上：細胞膜とイオンチャネル拡大図 -->
  <rect x="20" y="72" width="346" height="190" rx="16" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
  <text x="36" y="93" font-size="12.5" font-weight="800" fill="#0F172A">🔬 細胞膜のイオンチャネル</text>
  <text x="352" y="93" text-anchor="end" font-size="10.5" font-weight="700" fill="#64748B">細胞外（Na⁺多い）</text>
  <!-- リン脂質二重層 -->
  <rect x="34" y="136" width="318" height="28" rx="8" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.5"/>
  <text x="36" y="180" font-size="10.5" font-weight="700" fill="#64748B">細胞内（K⁺多い）</text>

  <!-- 電位依存性Na+チャネル -->
  <g transform="translate(128, 150)">
    <rect x="-24" y="-24" width="16" height="48" rx="6" fill="#F97316"/>
    <rect x="8" y="-24" width="16" height="48" rx="6" fill="#F97316"/>
    ${
        snap.naChannel === 'open'
            ? `<line x1="0" y1="-40" x2="0" y2="38" stroke="#EA580C" stroke-width="5" stroke-linecap="round"/>
               <polygon points="0,46 -8,32 8,32" fill="#EA580C"/>
               <text x="0" y="-44" text-anchor="middle" font-size="10.5" font-weight="800" fill="#C2410C">Na⁺流入！</text>`
            : snap.naChannel === 'inactivated'
              ? `<circle cx="0" cy="22" r="9" fill="#7C3AED" stroke="#FFFFFF" stroke-width="2"/>`
              : `<line x1="-10" y1="0" x2="10" y2="0" stroke="#475569" stroke-width="4"/>`
    }
    <text x="0" y="74" text-anchor="middle" font-size="11.5" font-weight="800" fill="#0F172A">Na⁺チャネル</text>
    <text x="0" y="92" text-anchor="middle" font-size="11" font-weight="800" fill="${naInfo.color}">${naInfo.text}</text>
  </g>

  <!-- 電位依存性K+チャネル -->
  <g transform="translate(268, 150)">
    <rect x="-24" y="-24" width="16" height="48" rx="6" fill="#0284C7"/>
    <rect x="8" y="-24" width="16" height="48" rx="6" fill="#0284C7"/>
    ${
        snap.kChannel === 'open'
            ? `<line x1="0" y1="40" x2="0" y2="-36" stroke="#0284C7" stroke-width="5" stroke-linecap="round"/>
               <polygon points="0,-44 -8,-30 8,-30" fill="#0284C7"/>
               <text x="0" y="54" text-anchor="middle" font-size="10.5" font-weight="800" fill="#0369A1">K⁺流出！</text>`
            : `<line x1="-10" y1="0" x2="10" y2="0" stroke="#475569" stroke-width="4"/>`
    }
    <text x="0" y="74" text-anchor="middle" font-size="11.5" font-weight="800" fill="#0F172A">K⁺チャネル</text>
    <text x="0" y="92" text-anchor="middle" font-size="11" font-weight="800" fill="${kInfo.color}">${kInfo.text}</text>
  </g>

  <!-- 右上：軸索の伝導と不応期（一方向伝導・跳躍伝導） -->
  <rect x="378" y="72" width="362" height="190" rx="16" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
  <text x="394" y="94" font-size="12.5" font-weight="800" fill="#0F172A">⚡ 軸索の伝導（${state.nerveType === 'myelinated' ? '有髄：跳躍伝導' : '無髄：連続伝導'}）</text>
  ${segmentsMarkup}
  ${
      state.nerveType === 'myelinated'
          ? `<path d="M 412,112 Q 460,88 508,112" fill="none" stroke="#EA580C" stroke-width="2.5" stroke-dasharray="4 3"/>
             <path d="M 508,112 Q 556,88 604,112" fill="none" stroke="#EA580C" stroke-width="2.5" stroke-dasharray="4 3"/>`
          : ''
  }
  <g transform="translate(394, 198)">
    <rect x="0" y="-10" width="14" height="14" rx="4" fill="#F97316"/>
    <text x="20" y="1" font-size="11" font-weight="700" fill="#334155">興奮(＋)</text>
    <rect x="92" y="-10" width="14" height="14" rx="4" fill="#8B5CF6"/>
    <text x="112" y="1" font-size="11" font-weight="700" fill="#334155">不応期(逆流不可)</text>
    <rect x="228" y="-10" width="14" height="14" rx="4" fill="#CBD5E1"/>
    <text x="248" y="1" font-size="11" font-weight="700" fill="#334155">静止(－)</text>
  </g>
  <text x="394" y="232" font-size="11.5" font-weight="700" fill="#475569">直後の区画が「不応期」になるため、興奮は</text>
  <text x="394" y="249" font-size="11.5" font-weight="700" fill="#475569">後ろに戻らず一方向（左→右）へ伝導する！</text>

  <!-- 下段：膜電位グラフ -->
  <rect x="20" y="274" width="720" height="210" rx="16" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
  <text x="36" y="295" font-size="12.5" font-weight="800" fill="#0F172A">📈 膜電位の変化（mV）</text>

  <!-- 基準線 (+30, 0, -55閾値, -70静止) -->
  <line x1="${plotLeft}" y1="${mvToY(30)}" x2="${plotRight}" y2="${mvToY(30)}" stroke="#E2E8F0"/>
  <text x="${plotLeft - 8}" y="${mvToY(30) + 4}" text-anchor="end" font-size="10.5" font-weight="700" fill="#64748B">+30</text>
  <line x1="${plotLeft}" y1="${mvToY(0)}" x2="${plotRight}" y2="${mvToY(0)}" stroke="#CBD5E1"/>
  <text x="${plotLeft - 8}" y="${mvToY(0) + 4}" text-anchor="end" font-size="10.5" font-weight="700" fill="#64748B">0</text>
  <line x1="${plotLeft}" y1="${threshY}" x2="${plotRight}" y2="${threshY}" stroke="#EF4444" stroke-width="1.5" stroke-dasharray="5 4"/>
  <text x="${plotLeft - 8}" y="${threshY + 4}" text-anchor="end" font-size="10.5" font-weight="800" fill="#DC2626">-55</text>
  <text x="${plotRight - 4}" y="${threshY - 6}" text-anchor="end" font-size="10.5" font-weight="800" fill="#DC2626">閾値 (-55 mV)</text>
  <line x1="${plotLeft}" y1="${mvToY(-70)}" x2="${plotRight}" y2="${mvToY(-70)}" stroke="#94A3B8" stroke-dasharray="3 3"/>
  <text x="${plotLeft - 8}" y="${mvToY(-70) + 4}" text-anchor="end" font-size="10.5" font-weight="700" fill="#475569">-70</text>

  <!-- 膜電位カーブ -->
  <polyline points="${curvePts.join(' ')}" fill="none" stroke="${snap.fired ? '#006B5F' : '#94A3B8'}" stroke-width="3.5" stroke-linejoin="round"/>

  <!-- 現在時刻マーカー -->
  <line x1="${curX}" y1="${plotTop}" x2="${curX}" y2="${plotBottom}" stroke="#F59E0B" stroke-width="2" stroke-dasharray="4 3"/>
  <circle cx="${curX}" cy="${curY}" r="7" fill="#F97316" stroke="#FFFFFF" stroke-width="2.5"/>
  <text x="${plotRight}" y="476" text-anchor="end" font-size="11" font-weight="700" fill="#64748B">時間 (0 〜 8.0 ms)</text>
</svg>`;
}


//# sourceURL=renderers.ts