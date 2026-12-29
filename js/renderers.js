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

function lerp(a        , b        , t        )         {
    return a + (b - a) * t;
}

function easeInOut(t        )         {
    const c = Math.max(0, Math.min(1, t));
    return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

/** 1. 真核生物の転写調節ラボ SVG（DNA屈曲・転写調節因子の接近接触アニメーション対応） */
export function renderTranscriptionSvg(state                    )         {
    const evalResult = evaluateTranscription(state);
    const lp = easeInOut(state.loopProgress);
    const prog = evalResult.level === 'none' ? 0 : state.mrnaProgress;
    const isWhatIf = state.whatIfNoRegulator && evalResult.polBound;

    // DNA鎖の制御点を lp (0=直線 〜 1=大きくループ屈曲してプロモーター直上へ接近) で滑らかに補間
    const enhX = lerp(136, 314, lp);
    const enhY = lerp(361, 224, lp);
    // 左端からエンハンサーへ向かう曲線 → エンハンサーから大きく左上に膨らんでプロモーター(392,361)へ戻るDNAループ
    const c1x = lerp(80, 96, lp);
    const c1y = lerp(355, 224, lp);
    const c2x = lerp(110, 210, lp);
    const c2y = lerp(355, 130, lp);
    const c3x = lerp(240, 354, lp);
    const c3y = lerp(355, 160, lp);
    const c4x = lerp(320, 244, lp);
    const c4y = lerp(355, 355, lp);

    const dnaPath =
        lp < 0.01
            ? 'M 46,355 L 718,355'
            : `M 46,355 C ${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${enhX.toFixed(1)},${(enhY - 6).toFixed(1)} C ${c3x.toFixed(1)},${c3y.toFixed(1)} ${c4x.toFixed(1)},${c4y.toFixed(1)} 360,355 L 718,355`;

    const dnaPath2 =
        lp < 0.01
            ? 'M 46,367 L 718,367'
            : `M 46,367 C ${(c1x + 10).toFixed(1)},${(c1y + 12).toFixed(1)} ${(c2x + 8).toFixed(1)},${(c2y + 12).toFixed(1)} ${enhX.toFixed(1)},${(enhY + 6).toFixed(1)} C ${(c3x - 8).toFixed(1)},${(c3y + 12).toFixed(1)} ${(c4x + 10).toFixed(1)},${(c4y + 12).toFixed(1)} 360,367 L 718,367`;

    // 転写調節因子は屈曲するとエンハンサーの内側（プロモーター・RNAポリメラーゼ側）へ向きを変えてピタッと接触！
    const actX = lerp(enhX, 360, lp);
    const actY = lerp(enhY - 30, 266, lp);

    const polX = evalResult.polBound ? 434 + (prog / 100) * 196 : 434;
    const polY = evalResult.polBound ? 302 : 216;
    const isContacted = evalResult.loopEffective && lp > 0.85;

    const mrnaLen = evalResult.polBound ? (prog / 100) * 195 : 0;
    const meterColor = isWhatIf
        ? '#DC2626'
        : evalResult.level === 'high'
          ? '#0E6D2F'
          : evalResult.level === 'basal'
            ? '#D97706'
            : '#94A3B8';

    return `
<svg viewBox="0 0 760 500" class="lab-svg" role="img" aria-label="真核生物の転写調節シミュレーション図">
  <defs>
    <linearGradient id="tr-bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${isWhatIf ? '#FFF7F7' : '#F6FBF9'}"/>
      <stop offset="100%" stop-color="${isWhatIf ? '#FEE2E2' : '#EBF5F2'}"/>
    </linearGradient>
    <filter id="soft-shadow" x="-15%" y="-15%" width="130%" height="130%">
      <feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#0F172A" flood-opacity="0.12"/>
    </filter>
  </defs>

  <rect x="0" y="0" width="760" height="500" rx="20" fill="url(#tr-bg)"/>

  <!-- 上部ステータス＆転写活性メーター -->
  <rect x="20" y="18" width="720" height="54" rx="14" fill="#FFFFFF" stroke="${isWhatIf ? '#EF4444' : '#D5E4DF'}" stroke-width="1.5"/>
  <text x="38" y="42" font-size="13" font-weight="700" fill="#475569">転写のさかんさ</text>
  <rect x="38" y="50" width="210" height="12" rx="6" fill="#E2E8F0"/>
  <rect x="38" y="50" width="${Math.round(2.1 * evalResult.ratePercent)}" height="12" rx="6" fill="${meterColor}"/>
  <text x="260" y="61" font-size="14" font-weight="800" fill="${meterColor}">${escapeXml(evalResult.statusBadge)}</text>
  <text x="722" y="50" text-anchor="end" font-size="12" font-weight="700" fill="#006B5F">核内（真核生物・DNA）</text>

  <!-- 思考実験バナー -->
  ${
      isWhatIf
          ? `
  <g>
    <rect x="36" y="84" width="688" height="44" rx="12" fill="#FEF2F2" stroke="#EF4444" stroke-width="2"/>
    <text x="380" y="103" text-anchor="middle" font-size="12.5" font-weight="800" fill="#B91C1C">⚠️ 仮想実験中：基本転写因子は全細胞に共通！エンハンサーなしで100%転写されると…</text>
    <text x="380" y="120" text-anchor="middle" font-size="11.5" font-weight="700" fill="#991B1B">目の水晶体でも神経細胞でも肝臓のアルブミンが作られ、細胞分化できなくなる！</text>
  </g>`
          : ''
  }

  <!-- DNA二本鎖バックボーン -->
  <path d="${dnaPath}" fill="none" stroke="#334155" stroke-width="6" stroke-linecap="round"/>
  <path d="${dnaPath2}" fill="none" stroke="#64748B" stroke-width="6" stroke-linecap="round"/>

  <!-- ループ屈曲の方向ガイド -->
  ${
      lp > 0.2 && !isWhatIf
          ? `<text x="155" y="168" text-anchor="middle" font-size="11.5" font-weight="800" fill="#6D28D9">DNAが大きく屈曲！</text>`
          : ''
  }

  <!-- エンハンサー領域（紫） -->
  <g transform="translate(${enhX.toFixed(1)}, ${enhY.toFixed(1)}) rotate(${(lp * 28).toFixed(1)})">
    <rect x="-52" y="-11" width="104" height="22" rx="8" fill="#7C3AED" filter="url(#soft-shadow)"/>
    <text x="0" y="4" text-anchor="middle" font-size="11.5" font-weight="800" fill="#FFFFFF">エンハンサー</text>
  </g>

  <!-- プロモーター領域（青） -->
  <g transform="translate(392, 361)">
    <rect x="-48" y="-12" width="96" height="24" rx="8" fill="#0284C7" filter="url(#soft-shadow)"/>
    <text x="0" y="4" text-anchor="middle" font-size="12" font-weight="800" fill="#FFFFFF">プロモーター</text>
    <text x="0" y="30" text-anchor="middle" font-size="11" font-weight="700" fill="#0369A1">（転写開始の目印）</text>
  </g>

  <!-- 構造遺伝子 -->
  <g transform="translate(592, 361)">
    <rect x="-106" y="-12" width="212" height="24" rx="8" fill="#0D9488"/>
    <text x="0" y="4" text-anchor="middle" font-size="12" font-weight="800" fill="#FFFFFF">遺伝子（アルブミン等）</text>
    <text x="0" y="30" text-anchor="middle" font-size="11" font-weight="700" fill="#0F766E">転写開始点 → 5'→3' 方向へmRNA合成</text>
  </g>

  <!-- 転写開始点の折れ矢印 -->
  <path d="M 482,349 L 482,324 L 512,324" fill="none" stroke="#0F766E" stroke-width="2.5" stroke-linecap="round"/>
  <polygon points="512,319 522,324 512,329" fill="#0F766E"/>

  <!-- ① 基本転写因子 -->
  ${
      state.hasGTF
          ? `
  <g transform="translate(384, 336)" filter="url(#soft-shadow)">
    <rect x="-44" y="-15" width="88" height="28" rx="11" fill="#F59E0B" stroke="#B45309" stroke-width="2"/>
    <text x="0" y="3" text-anchor="middle" font-size="11.5" font-weight="800" fill="#FFFFFF">基本転写因子</text>
  </g>`
          : `
  <g transform="translate(384, 336)" opacity="0.45">
    <rect x="-44" y="-15" width="88" height="28" rx="11" fill="none" stroke="#B45309" stroke-width="2" stroke-dasharray="5 4"/>
    <text x="0" y="3" text-anchor="middle" font-size="10.5" font-weight="700" fill="#92400E">基本転写因子</text>
  </g>`
  }

  <!-- 直接接触グロー（転写調節因子がプロモーター上の複合体にピタッと接触した瞬間！） -->
  ${
      isContacted
          ? `
  <g>
    <circle cx="388" cy="296" r="34" fill="#FDE047" opacity="0.48"/>
    <rect x="466" y="162" width="166" height="30" rx="15" fill="#EC4899" filter="url(#soft-shadow)"/>
    <text x="549" y="181" text-anchor="middle" font-size="11.5" font-weight="800" fill="#FFFFFF">✨ 近づいて直接接触！</text>
    <line x1="466" y1="184" x2="404" y2="262" stroke="#EC4899" stroke-width="2" stroke-dasharray="4 3"/>
  </g>`
          : ''
  }

  <!-- ③ 転写調節因子（DNAの屈曲とともにプロモーター上へグーッと接近して接触！） -->
  ${
      state.hasActivator
          ? `
  <g transform="translate(${actX.toFixed(1)}, ${actY.toFixed(1)})" filter="url(#soft-shadow)">
    <rect x="-52" y="-17" width="104" height="32" rx="14" fill="#9333EA" stroke="${isContacted ? '#FACC15' : '#581C87'}" stroke-width="${isContacted ? 3 : 2}"/>
    <text x="0" y="3" text-anchor="middle" font-size="11.5" font-weight="800" fill="#FFFFFF">転写調節因子</text>
  </g>`
          : `
  <g transform="translate(${actX.toFixed(1)}, ${actY.toFixed(1)})" opacity="0.4">
    <rect x="-52" y="-16" width="104" height="28" rx="12" fill="none" stroke="#7C3AED" stroke-width="2" stroke-dasharray="5 4"/>
    <text x="0" y="2" text-anchor="middle" font-size="10.5" font-weight="700" fill="#6D28D9">転写調節因子</text>
  </g>`
  }

  <!-- ② RNAポリメラーゼ -->
  ${
      state.hasPolII
          ? `
  <g transform="translate(${polX.toFixed(1)}, ${polY.toFixed(1)})" filter="url(#soft-shadow)">
    <ellipse cx="0" cy="0" rx="58" ry="26" fill="${evalResult.polBound ? (isWhatIf ? '#EF4444' : '#10B981') : '#EF4444'}" stroke="${evalResult.polBound ? (isWhatIf ? '#991B1B' : '#047857') : '#B91C1C'}" stroke-width="2.5"/>
    <text x="0" y="-2" text-anchor="middle" font-size="11.5" font-weight="800" fill="#FFFFFF">RNAポリメラーゼ</text>
    <text x="0" y="13" text-anchor="middle" font-size="10" font-weight="700" fill="#ECFDF5">${
        evalResult.polBound
            ? isWhatIf
                ? '調節なしで暴走中！'
                : evalResult.level === 'high'
                  ? '盛んに転写中！'
                  : '結合済み（ごく弱い）'
            : '結合できない！'
    }</text>
  </g>`
          : ''
  }

  <!-- 結合不可時の警告 -->
  ${
      !state.hasGTF && state.hasPolII
          ? `
  <g>
    <line x1="434" y1="248" x2="434" y2="310" stroke="#DC2626" stroke-width="3" stroke-dasharray="5 4"/>
    <rect x="498" y="198" width="222" height="44" rx="12" fill="#FEE2E2" stroke="#EF4444" stroke-width="1.5"/>
    <text x="609" y="217" text-anchor="middle" font-size="12" font-weight="800" fill="#991B1B">❌ 基本転写因子がないと</text>
    <text x="609" y="233" text-anchor="middle" font-size="11.5" font-weight="700" fill="#B91C1C">プロモーターに結合できない！</text>
  </g>`
          : ''
  }

  <!-- 合成中の mRNA 鎖 -->
  ${
      mrnaLen > 4
          ? `
  <g>
    <path d="M ${(polX - 18).toFixed(1)},${(polY - 20).toFixed(1)} Q ${(polX - 38).toFixed(1)},${(polY - 58).toFixed(1)} ${Math.max(390, polX - mrnaLen).toFixed(1)},${(polY - 70).toFixed(1)}" fill="none" stroke="#E11D48" stroke-width="6" stroke-linecap="round"/>
    <circle cx="${Math.max(390, polX - mrnaLen).toFixed(1)}" cy="${(polY - 70).toFixed(1)}" r="6" fill="#E11D48"/>
    <text x="${(Math.max(390, polX - mrnaLen) - 8).toFixed(1)}" y="${(polY - 82).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="800" fill="#BE123C">5' mRNA</text>
  </g>`
          : ''
  }

  <!-- 下部まとめバー -->
  <rect x="20" y="424" width="720" height="58" rx="14" fill="#FFFFFF" stroke="#D5E4DF" stroke-width="1.5"/>
  <text x="38" y="446" font-size="12" font-weight="800" fill="#0F172A">💡 なぜ「転写調節因子」が重要なのか？</text>
  <text x="38" y="467" font-size="11.5" font-weight="600" fill="#334155">全細胞でDNAと基本転写因子は共通だが、細胞ごとに「転写調節因子」が異なるため働く遺伝子が変わる（細胞分化）！</text>
</svg>`;
}

/** 1本の染色分体を二本鎖（半保存的＝旧鎖＋新鎖、または旧鎖＋旧鎖）として描画するヘルパー */
function renderDoubleStrandChromatid(
    length        ,
    oldColor        ,
    newColor        ,
    hasNewStrand         ,
    newStrandProg = 1,
    mirror = false,
)         {
    const p = Math.max(0, Math.min(1, newStrandProg));
    const newLen = length * p;
    const isGrowing = hasNewStrand && p > 0.04 && p < 0.96;
    const oldX = mirror ? 0.5 : -3.7;
    const newX = mirror ? -3.7 : 0.5;
    const secondColor = hasNewStrand ? newColor : oldColor;

    return `
      <!-- 元のDNA鎖（鋳型） -->
      <rect x="${oldX}" y="${(-length / 2).toFixed(1)}" width="3.2" height="${length.toFixed(1)}" rx="1.6" fill="${oldColor}"/>
      <!-- 対になるDNA鎖（半保存的複製時は新しい鎖が少しずつ伸びる） -->
      ${
          newLen > 1.5
              ? `<rect x="${newX}" y="${(-newLen / 2).toFixed(1)}" width="3.2" height="${newLen.toFixed(1)}" rx="1.6" fill="${secondColor}" stroke="${isGrowing ? '#FACC15' : 'none'}" stroke-width="${isGrowing ? 0.9 : 0}"/>
                 ${
                     isGrowing
                         ? `<circle cx="${(newX + 1.6).toFixed(1)}" cy="${(-newLen / 2).toFixed(1)}" r="2.8" fill="#FDE047" stroke="#CA8A04" stroke-width="0.8"/>
                            <circle cx="${(newX + 1.6).toFixed(1)}" cy="${(newLen / 2).toFixed(1)}" r="2.8" fill="#FDE047" stroke="#CA8A04" stroke-width="0.8"/>`
                         : ''
                 }`
              : ''
      }`;
}

/** 染色体の連続モーフィング描画ヘルパー（半保存的複製後の旧鎖＋新鎖ペアも保持） */
function renderMorphChromosome(
    cx        ,
    cy        ,
    length        ,
    color        ,
    spread        ,
    angleDeg = 0,
    semiconservative = true,
)         {
    const s = Math.max(0, Math.min(1, spread));
    const newColor = color === '#2563EB' ? '#38BDF8' : '#FDA4AF';
    const halfAngle = s * 15;
    if (s < 0.05) {
        return `<g transform="translate(${cx.toFixed(1)},${cy.toFixed(1)}) rotate(${angleDeg.toFixed(1)})">
          ${renderDoubleStrandChromatid(length, color, newColor, semiconservative, 1, false)}
          <circle cx="0" cy="0" r="3" fill="#FFFFFF" stroke="${color}" stroke-width="1.5"/>
        </g>`;
    }
    return `<g transform="translate(${cx.toFixed(1)},${cy.toFixed(1)}) rotate(${angleDeg.toFixed(1)})">
      <g transform="rotate(${(-halfAngle).toFixed(1)})">
        ${renderDoubleStrandChromatid(length, color, newColor, semiconservative, 1, false)}
      </g>
      <g transform="rotate(${halfAngle.toFixed(1)})">
        ${renderDoubleStrandChromatid(length, color, newColor, semiconservative, 1, true)}
      </g>
      <circle cx="0" cy="0" r="3.5" fill="#FFFFFF" stroke="${color}" stroke-width="1.5"/>
    </g>`;
}

/** 染色体のS期「半保存的複製」描画ヘルパー（元の2本鎖が1本ずつ開き、それぞれの内側に新しい鎖が伸びていく！） */
function renderReplicatingChromosome(
    cx        ,
    cy        ,
    length        ,
    color        ,
    t        ,
    angleDeg = 0,
)         {
    const prog = Math.max(0, Math.min(1, t));
    const newColor = color === '#2563EB' ? '#38BDF8' : '#FDA4AF';
    const halfAngle = prog * 15;

    if (prog < 0.03) {
        return `<g transform="translate(${cx.toFixed(1)},${cy.toFixed(1)}) rotate(${angleDeg.toFixed(1)})">
          ${renderDoubleStrandChromatid(length, color, newColor, false, 1, false)}
          <circle cx="0" cy="0" r="3" fill="#FFFFFF" stroke="${color}" stroke-width="1.5"/>
        </g>`;
    }

    return `<g transform="translate(${cx.toFixed(1)},${cy.toFixed(1)}) rotate(${angleDeg.toFixed(1)})">
      <!-- 左の染色分体：元の鎖1本（外側）＋新しく合成される鎖（内側） -->
      <g transform="rotate(${(-halfAngle).toFixed(1)})">
        ${renderDoubleStrandChromatid(length, color, newColor, true, prog, false)}
      </g>
      <!-- 右の染色分体：元の鎖1本（外側）＋新しく合成される鎖（内側） -->
      <g transform="rotate(${halfAngle.toFixed(1)})">
        ${renderDoubleStrandChromatid(length, color, newColor, true, prog, true)}
      </g>
      <circle cx="0" cy="0" r="3.5" fill="#FFFFFF" stroke="${color}" stroke-width="1.5"/>
    </g>`;
}

/**
 * 1つの細胞が伸びてくびれ、細胞膜が切れて2つの細胞になる様子を描画するヘルパー
 * t: 0.0（1細胞）〜 0.78（くびれが極限まで細くなり膜が切れる）〜 1.0（完全に分離した2細胞）
 * 均等分裂（r1 === r2）にも、卵形成の不等分裂（r1 > r2）にも、縦方向の分裂にも対応！
 */
function renderDividingMembrane(
    x1        ,
    y1        ,
    r1        ,
    x2        ,
    y2        ,
    r2        ,
    t        ,
    fill1        ,
    stroke1        ,
    fill2 = fill1,
    stroke2 = stroke1,
    strokeWidth = 3.2,
)         {
    const c = Math.max(0, Math.min(1, t));
    const cutT = 0.78;

    // まだ1つの細胞膜としてつながっている（くびれ進行中）
    if (c < cutT) {
        const u = c / cutT; // 0 → 1（0で1個の球、1でくびれ幅がほぼ0）
        const dx = x2 - x1;
        const dy = y2 - y1;
        const dist = Math.hypot(dx, dy);
        if (dist < 1.5) {
            return `<circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="${r1.toFixed(1)}" fill="${fill1}" stroke="${stroke1}" stroke-width="${strokeWidth}"/>`;
        }
        // 単位方向ベクトル (ux, uy) と法線ベクトル (nx, ny)
        const ux = dx / dist;
        const uy = dy / dist;
        const nx = -uy;
        const ny = ux;

        // くびれ中心（不等分裂では小さい細胞寄り）
        const ratio = r1 / (r1 + r2);
        const mx = x1 + dx * ratio;
        const my = y1 + dy * ratio;
        const minR = Math.min(r1, r2);
        // くびれの半幅：最初はふっくら、cutT直前で 2.5px まで細くくびれる！
        const pinchHalf = Math.max(2.5, minR * (0.94 * (1 - Math.pow(u, 1.35))));

        // 左極・右極・上下のくびれ点
        const pL_x = x1 - ux * r1;
        const pL_y = y1 - uy * r1;
        const pR_x = x2 + ux * r2;
        const pR_y = y2 + uy * r2;
        const pT_x = mx + nx * pinchHalf;
        const pT_y = my + ny * pinchHalf;
        const pB_x = mx - nx * pinchHalf;
        const pB_y = my - ny * pinchHalf;

        // 上側・下側それぞれのベジェ制御点
        const k1 = r1 * 0.62;
        const k2 = r2 * 0.62;
        const c1T_x = pL_x + nx * (r1 * 0.96);
        const c1T_y = pL_y + ny * (r1 * 0.96);
        const c2T_x = x1 + ux * k1 + nx * (r1 * 0.96);
        const c2T_y = y1 + uy * k1 + ny * (r1 * 0.96);

        const c3T_x = x2 - ux * k2 + nx * (r2 * 0.96);
        const c3T_y = y2 - uy * k2 + ny * (r2 * 0.96);
        const c4T_x = pR_x + nx * (r2 * 0.96);
        const c4T_y = pR_y + ny * (r2 * 0.96);

        const c4B_x = pR_x - nx * (r2 * 0.96);
        const c4B_y = pR_y - ny * (r2 * 0.96);
        const c3B_x = x2 - ux * k2 - nx * (r2 * 0.96);
        const c3B_y = y2 - uy * k2 - ny * (r2 * 0.96);

        const c2B_x = x1 + ux * k1 - nx * (r1 * 0.96);
        const c2B_y = y1 + uy * k1 - ny * (r1 * 0.96);
        const c1B_x = pL_x - nx * (r1 * 0.96);
        const c1B_y = pL_y - ny * (r1 * 0.96);

        const pathD = [
            `M ${pL_x.toFixed(1)},${pL_y.toFixed(1)}`,
            `C ${c1T_x.toFixed(1)},${c1T_y.toFixed(1)} ${c2T_x.toFixed(1)},${c2T_y.toFixed(1)} ${pT_x.toFixed(1)},${pT_y.toFixed(1)}`,
            `C ${c3T_x.toFixed(1)},${c3T_y.toFixed(1)} ${c4T_x.toFixed(1)},${c4T_y.toFixed(1)} ${pR_x.toFixed(1)},${pR_y.toFixed(1)}`,
            `C ${c4B_x.toFixed(1)},${c4B_y.toFixed(1)} ${c3B_x.toFixed(1)},${c3B_y.toFixed(1)} ${pB_x.toFixed(1)},${pB_y.toFixed(1)}`,
            `C ${c2B_x.toFixed(1)},${c2B_y.toFixed(1)} ${c1B_x.toFixed(1)},${c1B_y.toFixed(1)} ${pL_x.toFixed(1)},${pL_y.toFixed(1)}`,
            'Z',
        ].join(' ');

        // くびれが深くなってきたら切断ラインを淡く強調
        const furrowMark =
            u > 0.35
                ? `<line x1="${(mx + nx * (pinchHalf + 10)).toFixed(1)}" y1="${(my + ny * (pinchHalf + 10)).toFixed(1)}" x2="${(mx - nx * (pinchHalf + 10)).toFixed(1)}" y2="${(my - ny * (pinchHalf + 10)).toFixed(1)}" stroke="#E11D48" stroke-width="2" stroke-dasharray="3 3" opacity="${((u - 0.35) * 1.2).toFixed(2)}"/>`
                : '';

        return `<path d="${pathD}" fill="${fill1}" stroke="${stroke1}" stroke-width="${strokeWidth}" stroke-linejoin="round"/>${furrowMark}`;
    }

    // 細胞膜が切れて2つの独立した細胞に分離完了！
    return `
      <circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="${r1.toFixed(1)}" fill="${fill1}" stroke="${stroke1}" stroke-width="${strokeWidth}"/>
      <circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="${r2.toFixed(1)}" fill="${fill2}" stroke="${stroke2}" stroke-width="${strokeWidth}"/>`;
}

/** 2. 生殖細胞形成ラボ SVG（progress 0.0〜6.0 の滑らかな連続アニメーション） */
export function renderGametogenesisSvg(state                    )         {
    const p = Math.max(0, Math.min(6, state.progress));
    const stage = getGametogenesisStage(Math.round(p));
    const isSperm = state.mode === 'sperm';
    const alleles = getAssortmentAlleles(state.assortmentPattern);
    const BLUE = '#2563EB';
    const RED = '#E11D48';
    const colorOf = (origin                         )         => (origin === 'paternal' ? BLUE : RED);

    let cellsMarkup = '';

    if (state.whatIf === 'no-meiosis') {
        cellsMarkup = `
          <rect x="36" y="100" width="688" height="226" rx="16" fill="#FEF2F2" stroke="#EF4444" stroke-width="2"/>
          <text x="380" y="128" text-anchor="middle" font-size="14" font-weight="800" fill="#B91C1C">⚠️ 思考実験：もし減数分裂せず「2n」のまま受精したら？</text>
          <g transform="translate(130, 212)">
            <circle cx="0" cy="0" r="40" fill="#DBEAFE" stroke="#2563EB" stroke-width="3"/>
            <text x="0" y="5" text-anchor="middle" font-size="14" font-weight="800" fill="#1D4ED8">精子 2n</text>
          </g>
          <text x="195" y="218" text-anchor="middle" font-size="22" font-weight="800" fill="#475569">+</text>
          <g transform="translate(260, 212)">
            <circle cx="0" cy="0" r="40" fill="#FEF3C7" stroke="#D97706" stroke-width="3"/>
            <text x="0" y="5" text-anchor="middle" font-size="14" font-weight="800" fill="#B45309">卵 2n</text>
          </g>
          <text x="330" y="218" text-anchor="middle" font-size="22" font-weight="800" fill="#DC2626">→</text>
          <g transform="translate(415, 212)">
            <circle cx="0" cy="0" r="48" fill="#FEE2E2" stroke="#DC2626" stroke-width="3.5"/>
            <text x="0" y="-4" text-anchor="middle" font-size="15" font-weight="800" fill="#991B1B">子：4n</text>
            <text x="0" y="16" text-anchor="middle" font-size="11" font-weight="700" fill="#B91C1C">(染色体2倍!)</text>
          </g>
          <text x="495" y="218" text-anchor="middle" font-size="20" font-weight="800" fill="#DC2626">→</text>
          <g transform="translate(575, 212)">
            <circle cx="0" cy="0" r="52" fill="#FECACA" stroke="#991B1B" stroke-width="3.5"/>
            <text x="0" y="-4" text-anchor="middle" font-size="15" font-weight="800" fill="#7F1D1D">孫：8n</text>
            <text x="0" y="16" text-anchor="middle" font-size="11" font-weight="700" fill="#991B1B">さらに16n…</text>
          </g>
          <text x="380" y="302" text-anchor="middle" font-size="12.5" font-weight="800" fill="#991B1B">世代ごとに染色体が倍増し続けてしまう！ → だから減数分裂で「2n → n」に半減させる必要がある！</text>`;
    } else if (state.whatIf === 'equal-egg') {
        const xs = [155, 305, 455, 605];
        cellsMarkup = `
          <rect x="36" y="100" width="688" height="226" rx="16" fill="#FFFBEB" stroke="#F59E0B" stroke-width="2"/>
          <text x="380" y="126" text-anchor="middle" font-size="14" font-weight="800" fill="#B45309">⚠️ 思考実験：もし卵形成も「均等分裂」で4個に分けたら？</text>
          ${xs
              .map(
                  (x, idx) => `
            <g transform="translate(${x}, 208)">
              <circle cx="0" cy="0" r="42" fill="#FEF3C7" stroke="#D97706" stroke-width="2.5" stroke-dasharray="5 3"/>
              ${renderMorphChromosome(-8, -6, 26, BLUE, 0, -6)}
              ${renderMorphChromosome(10, 8, 18, RED, 0, 8)}
              <text x="0" y="62" text-anchor="middle" font-size="11.5" font-weight="800" fill="#B45309">小さな卵 ${idx + 1}</text>
              <text x="0" y="77" text-anchor="middle" font-size="10.5" font-weight="800" fill="#DC2626">栄養 1/4（不足！）</text>
            </g>`,
              )
              .join('')}
          <text x="380" y="310" text-anchor="middle" font-size="12" font-weight="800" fill="#92400E">受精後の発生に必要な栄養（卵黄）が足りない！ → だから「不等分裂」で1個に栄養を集中させる！</text>`;
    } else if (p < 1) {
        // 0 → 0.5：体細胞分裂前のS期（半保存的複製 2C→4C） / 0.5 → 1.0：2個の精原/卵原細胞へ分配（4C→2C）
        const label = isSperm ? '精原細胞' : '卵原細胞';
        if (p < 0.5) {
            const tRep = easeInOut(p / 0.5);
            const repPct = Math.round(tRep * 100);
            const dnaNow = (2 + 2 * tRep).toFixed(1);
            cellsMarkup = `
              <g transform="translate(380, 200)">
                <circle cx="0" cy="0" r="${lerp(74, 82, tRep).toFixed(1)}" fill="#E0F2FE" stroke="#0284C7" stroke-width="3.5"/>
                <circle cx="0" cy="0" r="54" fill="#FFFFFF" stroke="#7DD3FC" stroke-width="2" stroke-dasharray="5 3"/>
                ${renderReplicatingChromosome(-24, -10, 40, BLUE, tRep, -8)}
                ${renderReplicatingChromosome(24, -10, 40, RED, tRep, 8)}
                ${renderReplicatingChromosome(-14, 22, 24, BLUE, tRep, 12)}
                ${renderReplicatingChromosome(16, 22, 24, RED, tRep, -12)}
              </g>
              <text x="380" y="314" text-anchor="middle" font-size="13" font-weight="800" fill="#0F172A">${
                  repPct < 5
                      ? '始原生殖細胞 (2n=4, 2C)'
                      : `体細胞分裂のS期：半保存的複製中（${repPct}%）旧鎖＋新鎖を合成 (DNA量 ${dnaNow}C)`
              }</text>`;
        } else {
            const tDiv = easeInOut((p - 0.5) / 0.5);
            const sep = lerp(0, 118, tDiv);
            const r = lerp(80, 62, tDiv);
            const cellFill = tDiv > 0.78 ? '#DCFCE7' : '#E0F2FE';
            const cellStroke = tDiv > 0.78 ? '#16A34A' : '#0284C7';
            cellsMarkup = `
              ${renderDividingMembrane(380 - sep, 200, r, 380 + sep, 200, r, tDiv, cellFill, cellStroke, '#DCFCE7', '#16A34A', 3.2)}
              <g transform="translate(${(380 - sep).toFixed(1)}, 200)">
                ${renderMorphChromosome(-18, -6, 36, BLUE, 0, -8, true)}
                ${renderMorphChromosome(18, -6, 36, RED, 0, 8, true)}
                ${renderMorphChromosome(-10, 18, 22, BLUE, 0, 12, true)}
                ${renderMorphChromosome(12, 18, 22, RED, 0, -12, true)}
              </g>
              <g transform="translate(${(380 + sep).toFixed(1)}, 200)">
                ${renderMorphChromosome(-18, -6, 36, BLUE, 0, -8, true)}
                ${renderMorphChromosome(18, -6, 36, RED, 0, 8, true)}
                ${renderMorphChromosome(-10, 18, 22, BLUE, 0, 12, true)}
                ${renderMorphChromosome(12, 18, 22, RED, 0, -12, true)}
              </g>
              <text x="380" y="314" text-anchor="middle" font-size="13" font-weight="800" fill="#166534">${
                  tDiv < 0.78
                      ? '体細胞分裂：中央がくびれて細胞膜が分かれていく…'
                      : `細胞膜が切れて2個に分裂！ → ${label} (2n=4, 2C)`
              }</text>`;
        }
    } else if (p < 2) {
        // 1 → 2：原細胞の1つが大きく成長し、減数分裂前のS期で半保存的複製が進行！
        const t = easeInOut(p - 1);
        const r = lerp(64, isSperm ? 84 : 102, t);
        const fill = isSperm ? '#E0E7FF' : '#FEF3C7';
        const stroke = isSperm ? '#4F46E5' : '#D97706';
        const ghostOp = Math.max(0, 1 - t * 2);
        const repPct = Math.round(t * 100);
        const dnaNow = (2 + 2 * t).toFixed(1);
        cellsMarkup = `
          ${
              ghostOp > 0.02
                  ? `<g transform="translate(${(262 - t * 44).toFixed(1)}, 200)" opacity="${ghostOp.toFixed(2)}">
                       <circle cx="0" cy="0" r="62" fill="#DCFCE7" stroke="#16A34A" stroke-width="3"/>
                       ${renderMorphChromosome(-18, -6, 36, BLUE, 0, -8, true)}
                       ${renderMorphChromosome(18, -6, 36, RED, 0, 8, true)}
                       ${renderMorphChromosome(-10, 18, 22, BLUE, 0, 12, true)}
                       ${renderMorphChromosome(12, 18, 22, RED, 0, -12, true)}
                     </g>`
                  : ''
          }
          <g transform="translate(${lerp(498, 380, t).toFixed(1)}, 198)">
            <circle cx="0" cy="0" r="${r.toFixed(1)}" fill="${t > 0.35 ? fill : '#DCFCE7'}" stroke="${t > 0.35 ? stroke : '#16A34A'}" stroke-width="3.5"/>
            <circle cx="0" cy="0" r="${lerp(44, 56, t).toFixed(1)}" fill="#FFFFFF" stroke="${stroke}" stroke-width="1.5" stroke-dasharray="5 3" opacity="${t.toFixed(2)}"/>
            ${renderReplicatingChromosome(-24, -10, 40, BLUE, t, lerp(-8, -4, t))}
            ${renderReplicatingChromosome(24, -10, 40, RED, t, lerp(8, 4, t))}
            ${renderReplicatingChromosome(-14, 22, 24, BLUE, t, lerp(12, 6, t))}
            ${renderReplicatingChromosome(16, 22, 24, RED, t, lerp(-12, -6, t))}
          </g>
          <text x="380" y="324" text-anchor="middle" font-size="13" font-weight="800" fill="#0F172A">${
              repPct < 98
                  ? `減数分裂前のS期：半保存的複製中（${repPct}%）旧鎖＋新鎖を合成 (DNA量 ${dnaNow}C)`
                  : isSperm
                    ? '半保存的複製完了 → 一次精母細胞 (2n=4, 4C)'
                    : '卵黄を蓄えて成長＋半保存的複製完了 → 一次卵母細胞 (2n=4, 4C)'
          }</text>`;
    } else if (p < 3) {
        // 2 → 3：一次母細胞の相同染色体が赤道面へ移動して対合（二価染色体）＋紡錘糸出現
        const t = easeInOut(p - 2);
        const cellR = isSperm ? lerp(84, 92, t) : 102;
        const fill = isSperm ? '#E0E7FF' : '#FEF3C7';
        const stroke = isSperm ? '#4F46E5' : '#D97706';
        const spindleCx = isSperm ? 380 : lerp(380, 418, t);
        const lLx = lerp(356, spindleCx - 15, t);
        const rLx = lerp(404, spindleCx + 15, t);
        const lLy = lerp(188, 174, t);
        const rLy = lerp(188, 174, t);
        const lSx = lerp(366, spindleCx - 14, t);
        const rSx = lerp(396, spindleCx + 14, t);
        const lSy = lerp(220, 224, t);
        const rSy = lerp(220, 224, t);
        cellsMarkup = `
          <circle cx="380" cy="198" r="${cellR.toFixed(1)}" fill="${fill}" stroke="${stroke}" stroke-width="3.5"/>
          <g opacity="${t.toFixed(2)}">
            <line x1="${(spindleCx - 64).toFixed(1)}" y1="198" x2="${lLx.toFixed(1)}" y2="${lLy.toFixed(1)}" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="4 3"/>
            <line x1="${(spindleCx + 64).toFixed(1)}" y1="198" x2="${rLx.toFixed(1)}" y2="${rLy.toFixed(1)}" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="4 3"/>
            <line x1="${(spindleCx - 64).toFixed(1)}" y1="198" x2="${lSx.toFixed(1)}" y2="${lSy.toFixed(1)}" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="4 3"/>
            <line x1="${(spindleCx + 64).toFixed(1)}" y1="198" x2="${rSx.toFixed(1)}" y2="${rSy.toFixed(1)}" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="4 3"/>
          </g>
          ${renderMorphChromosome(lLx, lLy, 40, colorOf(alleles.leftLarge), 1, 0)}
          ${renderMorphChromosome(rLx, rLy, 40, colorOf(alleles.rightLarge), 1, 0)}
          ${renderMorphChromosome(lSx, lSy, 26, colorOf(alleles.leftSmall), 1, 0)}
          ${renderMorphChromosome(rSx, rSy, 26, colorOf(alleles.rightSmall), 1, 0)}
          <text x="380" y="324" text-anchor="middle" font-size="13" font-weight="800" fill="#0F172A">相同染色体が対合して二価染色体を形成（パターン${state.assortmentPattern + 1}）${isSperm ? '' : ' ※紡錘体が端へ移動'}</text>`;
    } else if (p < 4) {
        // 3 → 4：減数第一分裂（1つの細胞がくびれて膜が切れ、均等/不等分裂！）
        const t = easeInOut(p - 3);
        const leftCx = isSperm ? lerp(380, 265, t) : lerp(380, 320, t);
        const rightCx = isSperm ? lerp(380, 495, t) : lerp(418, 492, t);
        const leftR = isSperm ? lerp(92, 68, t) : lerp(102, 92, t);
        const rightR = isSperm ? lerp(92, 68, t) : lerp(48, 30, t);
        const leftFill = isSperm ? '#CCFBF1' : '#FEF3C7';
        const leftStroke = isSperm ? '#0D9488' : '#D97706';
        const rightFill = isSperm ? '#CCFBF1' : '#F1F5F9';
        const rightStroke = isSperm ? '#0D9488' : '#64748B';

        cellsMarkup = `
          ${renderDividingMembrane(leftCx, 198, leftR, rightCx, 198, rightR, t, leftFill, leftStroke, rightFill, rightStroke, 3.5)}
          <g transform="translate(${leftCx.toFixed(1)}, 198)">
            ${renderMorphChromosome(-14, -12, 40, colorOf(alleles.leftLarge), 1, 0)}
            ${renderMorphChromosome(16, 16, 26, colorOf(alleles.leftSmall), 1, 0)}
          </g>
          <g transform="translate(${rightCx.toFixed(1)}, 198)">
            ${renderMorphChromosome(isSperm ? -14 : -6, isSperm ? -12 : -4, isSperm ? 40 : 22, colorOf(alleles.rightLarge), 1, 0)}
            ${renderMorphChromosome(isSperm ? 16 : 7, isSperm ? 16 : 8, isSperm ? 26 : 14, colorOf(alleles.rightSmall), 1, 0)}
          </g>
          <text x="380" y="324" text-anchor="middle" font-size="13" font-weight="800" fill="#0F172A">${
              t < 0.78
                  ? isSperm
                      ? '減数第一分裂：相同染色体が離れ、細胞膜が中央でくびれていく…'
                      : '減数第一分裂（不等分裂）：端が小さくくびれて第一極体がちぎれる…'
                  : isSperm
                    ? '減数第一分裂完了：細胞膜が切れて二次精母細胞 ×2 (n=2, 2C)'
                    : '減数第一分裂完了：二次卵母細胞 ＋ 第一極体 (n=2, 2C)'
          }</text>`;
    } else if (p < 5) {
        // 4 → 5：減数第二分裂（2個の細胞がそれぞれくびれて膜が切れ、4細胞へ！）
        const t = easeInOut(p - 4);
        const spread = 1 - t;
        if (isSperm) {
            const c1x = lerp(265, 155, t);
            const c2x = lerp(265, 305, t);
            const c3x = lerp(495, 455, t);
            const c4x = lerp(495, 605, t);
            const r = lerp(68, 52, t);
            const xs = [c1x, c2x, c3x, c4x];
            cellsMarkup =
                renderDividingMembrane(c1x, 198, r, c2x, 198, r, t, '#E0F2FE', '#0284C7', '#E0F2FE', '#0284C7', 3) +
                renderDividingMembrane(c3x, 198, r, c4x, 198, r, t, '#E0F2FE', '#0284C7', '#E0F2FE', '#0284C7', 3) +
                xs
                    .map((x, idx) => {
                        const isLeft = idx < 2;
                        const cL = colorOf(isLeft ? alleles.leftLarge : alleles.rightLarge);
                        const cS = colorOf(isLeft ? alleles.leftSmall : alleles.rightSmall);
                        return `
                          <g transform="translate(${x.toFixed(1)}, 198)">
                            ${renderMorphChromosome(-10, -8, 34, cL, spread, -6)}
                            ${renderMorphChromosome(12, 12, 22, cS, spread, 8)}
                          </g>`;
                    })
                    .join('') +
                `<text x="380" y="310" text-anchor="middle" font-size="13" font-weight="800" fill="#0369A1">${
                    t < 0.78
                        ? '減数第二分裂：それぞれがくびれて細胞膜が分かれていく…'
                        : '減数第二分裂完了：細胞膜が切れて精細胞 ×4 (n=2, C)'
                }</text>`;
        } else {
            const eggX = lerp(320, 290, t);
            const pb2X = lerp(360, 470, t);
            const pb2Y = lerp(180, 145, t);
            const pb3X = lerp(492, 470, t);
            const pb3Y = lerp(198, 205, t);
            const pb4X = lerp(492, 470, t);
            const pb4Y = lerp(198, 260, t);
            cellsMarkup = `
              ${renderDividingMembrane(eggX, 198, 92, pb2X, pb2Y, lerp(30, 24, t), t, '#FEF3C7', '#D97706', '#F1F5F9', '#64748B', 3.2)}
              ${renderDividingMembrane(pb3X, pb3Y, lerp(28, 22, t), pb4X, pb4Y, lerp(28, 22, t), t, '#F1F5F9', '#64748B', '#F1F5F9', '#64748B', 2.2)}
              <g transform="translate(${eggX.toFixed(1)}, 198)">
                ${renderMorphChromosome(-14, -10, 40, colorOf(alleles.leftLarge), spread, -8)}
                ${renderMorphChromosome(16, 16, 26, colorOf(alleles.leftSmall), spread, 8)}
              </g>
              <g transform="translate(${pb2X.toFixed(1)}, ${pb2Y.toFixed(1)})">
                ${renderMorphChromosome(-5, -3, 16, colorOf(alleles.leftLarge), spread, 0)}
                ${renderMorphChromosome(6, 5, 11, colorOf(alleles.leftSmall), spread, 0)}
              </g>
              <g transform="translate(${pb3X.toFixed(1)}, ${pb3Y.toFixed(1)})">
                ${renderMorphChromosome(-5, -3, 15, colorOf(alleles.rightLarge), spread, 0)}
                ${renderMorphChromosome(6, 5, 10, colorOf(alleles.rightSmall), spread, 0)}
              </g>
              <g transform="translate(${pb4X.toFixed(1)}, ${pb4Y.toFixed(1)})">
                ${renderMorphChromosome(-5, -3, 15, colorOf(alleles.rightLarge), spread, 0)}
                ${renderMorphChromosome(6, 5, 10, colorOf(alleles.rightSmall), spread, 0)}
              </g>
              <text x="512" y="206" font-size="12" font-weight="700" fill="#475569">極体 ×3 (n, C)</text>
              <text x="380" y="324" text-anchor="middle" font-size="13" font-weight="800" fill="#92400E">減数第二分裂：くびれて卵細胞 ×1 ＋ 極体 ×3 (n=2, C)</text>`;
        }
    } else {
        // 5 → 6：分化・完成（精子は頭部が細くなりべん毛がスルスル伸長／卵は成熟し極体が退化！）
        const t = easeInOut(p - 5);
        if (isSperm) {
            const xs = [155, 305, 455, 605];
            const rx = lerp(52, 22, t);
            const ry = lerp(52, 26, t);
            const tailLen = lerp(0, 92, t);
            cellsMarkup =
                xs
                    .map((x, idx) => {
                        const isLeft = idx < 2;
                        const cL = colorOf(isLeft ? alleles.leftLarge : alleles.rightLarge);
                        const cS = colorOf(isLeft ? alleles.leftSmall : alleles.rightSmall);
                        const cy = lerp(198, 176, t);
                        const wave = Math.sin(t * Math.PI * 3 + idx) * 8 * t;
                        return `
                          <g transform="translate(${x}, ${cy.toFixed(1)})">
                            ${
                                tailLen > 3
                                    ? `<path d="M 0,${ry.toFixed(1)} Q ${(-14 + wave).toFixed(1)},${(ry + tailLen * 0.45).toFixed(1)} ${(4 - wave).toFixed(1)},${(ry + tailLen * 0.75).toFixed(1)} Q ${(14 + wave).toFixed(1)},${(ry + tailLen * 0.9).toFixed(1)} 0,${(ry + tailLen).toFixed(1)}" fill="none" stroke="#0284C7" stroke-width="4" stroke-linecap="round"/>`
                                    : ''
                            }
                            ${
                                t > 0.25
                                    ? `<rect x="-6" y="${(ry - 6).toFixed(1)}" width="12" height="${(15 * t).toFixed(1)}" rx="5" fill="#F59E0B"/>`
                                    : ''
                            }
                            <ellipse cx="0" cy="0" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="#E0F2FE" stroke="#0284C7" stroke-width="3"/>
                            ${renderMorphChromosome(lerp(-10, -6, t), lerp(-8, -4, t), lerp(34, 20, t), cL, 0, -5)}
                            ${renderMorphChromosome(lerp(12, 7, t), lerp(12, 4, t), lerp(22, 14, t), cS, 0, 8)}
                          </g>`;
                    })
                    .join('') +
                `<text x="380" y="324" text-anchor="middle" font-size="13.5" font-weight="800" fill="#0369A1">分化・完成：べん毛が伸びて運動性の高い精子 ×4個 (n=2, C)</text>`;
        } else {
            const pbOp = lerp(1, 0.2, t);
            const pbScale = lerp(1, 0.68, t);
            cellsMarkup = `
              <g transform="translate(290, 198)">
                <circle cx="0" cy="0" r="${lerp(92, 96, t).toFixed(1)}" fill="${t > 0.5 ? '#FEF08A' : '#FEF3C7'}" stroke="#CA8A04" stroke-width="4"/>
                <circle cx="0" cy="0" r="78" fill="#FEF9C3" stroke="#EAB308" stroke-width="2" stroke-dasharray="6 4" opacity="${t.toFixed(2)}"/>
                ${renderMorphChromosome(-14, -10, 40, colorOf(alleles.leftLarge), 0, -8)}
                ${renderMorphChromosome(16, 16, 26, colorOf(alleles.leftSmall), 0, 8)}
              </g>
              <g opacity="${pbOp.toFixed(2)}">
                <g transform="translate(470, 145) scale(${pbScale.toFixed(2)})">
                  <circle cx="0" cy="0" r="24" fill="#E2E8F0" stroke="#64748B" stroke-width="2" stroke-dasharray="4 3"/>
                  ${renderMorphChromosome(-5, -3, 16, colorOf(alleles.leftLarge), 0, 0)}
                  ${renderMorphChromosome(6, 5, 11, colorOf(alleles.leftSmall), 0, 0)}
                </g>
                <g transform="translate(470, 205) scale(${pbScale.toFixed(2)})">
                  <circle cx="0" cy="0" r="22" fill="#E2E8F0" stroke="#64748B" stroke-width="2" stroke-dasharray="4 3"/>
                  ${renderMorphChromosome(-5, -3, 15, colorOf(alleles.rightLarge), 0, 0)}
                  ${renderMorphChromosome(6, 5, 10, colorOf(alleles.rightSmall), 0, 0)}
                </g>
                <g transform="translate(470, 260) scale(${pbScale.toFixed(2)})">
                  <circle cx="0" cy="0" r="22" fill="#E2E8F0" stroke="#64748B" stroke-width="2" stroke-dasharray="4 3"/>
                  ${renderMorphChromosome(-5, -3, 15, colorOf(alleles.rightLarge), 0, 0)}
                  ${renderMorphChromosome(6, 5, 10, colorOf(alleles.rightSmall), 0, 0)}
                </g>
                <text x="506" y="206" font-size="13" font-weight="800" fill="#475569">3個の極体は退化・消失</text>
              </g>
              <text x="380" y="324" text-anchor="middle" font-size="13.5" font-weight="800" fill="#854D0E">成熟した卵 ×1個 (n=2, C) — 栄養を1個に集中！</text>`;
        }
    }

    // 左右2つの独立グラフ（左：DNAの量 C / 右：遺伝情報の量 2n・n）
    const shortAxes = ['始原', '原', '一次', '1中', '1完', '2完', '完成'];
    const leftPts = GAMETOGENESIS_STAGES.map((st, idx) => {
        const gx = 56 + idx * 49;
        const gy = st.dnaAmountC === 4 ? 388 : st.dnaAmountC === 2 ? 426 : 450;
        return { gx, gy, st, label: shortAxes[idx] ?? '' };
    });
    const rightPts = GAMETOGENESIS_STAGES.map((st, idx) => {
        const gx = 428 + idx * 49;
        const gy = st.ploidy === '2n' ? 396 : 444;
        return { gx, gy, st, label: shortAxes[idx] ?? '' };
    });

    const lo = Math.floor(p);
    const hi = Math.min(6, lo + 1);
    const frac = p - lo;

    // 左グラフ（DNAの量 C）：0→1 の体細胞分裂は 2C → 4C → 2C の山を描く
    const liveDnaC =
        p < 1
            ? p < 0.5
                ? lerp(2, 4, easeInOut(p / 0.5))
                : lerp(4, 2, easeInOut((p - 0.5) / 0.5))
            : lerp(leftPts[lo] .st.dnaAmountC, leftPts[hi] .st.dnaAmountC, frac);
    const curLeftX = lerp(leftPts[lo] .gx, leftPts[hi] .gx, frac);
    const curLeftY =
        p < 1
            ? lerp(426, 388, (liveDnaC - 2) / 2)
            : lerp(leftPts[lo] .gy, leftPts[hi] .gy, frac);

    // 右グラフ（遺伝情報の量 2n / n）：S期では増えず、減数第一分裂(3→4)だけで 2n → n に半減！
    const curRightX = lerp(rightPts[lo] .gx, rightPts[hi] .gx, frac);
    const curRightY = lerp(rightPts[lo] .gy, rightPts[hi] .gy, frac);

    const dnaBadgeText = Math.abs(liveDnaC - Math.round(liveDnaC)) < 0.05 ? `${Math.round(liveDnaC)}C` : `${liveDnaC.toFixed(1)}C`;
    const mitoPeakX = (leftPts[0] .gx + leftPts[1] .gx) / 2;
    const dnaPolyline = [
        `${leftPts[0] .gx},${leftPts[0] .gy}`,
        `${mitoPeakX},388`,
        ...leftPts.slice(1).map((pt) => `${pt.gx},${pt.gy}`),
    ].join(' ');
    const infoPolyline = rightPts.map((pt) => `${pt.gx},${pt.gy}`).join(' ');

    return `
<svg viewBox="0 0 760 500" class="lab-svg" role="img" aria-label="生殖細胞形成と減数分裂の連続アニメーション図">
  <rect x="0" y="0" width="760" height="500" rx="20" fill="#F8FAFC"/>

  <!-- 上部ステータスバッジ -->
  <rect x="20" y="16" width="720" height="48" rx="14" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
  <text x="36" y="45" font-size="14.5" font-weight="800" fill="#0F172A">Step ${stage.index + 1}/7：${escapeXml(isSperm ? stage.spermName : stage.eggName)}</text>
  <rect x="448" y="26" width="84" height="28" rx="14" fill="${stage.ploidy === '2n' ? '#DBEAFE' : '#FCE7F3'}"/>
  <text x="490" y="45" text-anchor="middle" font-size="13" font-weight="800" fill="${stage.ploidy === '2n' ? '#1D4ED8' : '#BE185D'}">情報 ${stage.ploidy}</text>
  <rect x="542" y="26" width="90" height="28" rx="14" fill="#FEF3C7"/>
  <text x="587" y="45" text-anchor="middle" font-size="13" font-weight="800" fill="#B45309">DNA量 ${dnaBadgeText}</text>
  <rect x="642" y="26" width="86" height="28" rx="14" fill="#E0F2FE"/>
  <text x="685" y="45" text-anchor="middle" font-size="12" font-weight="800" fill="#0369A1">${isSperm ? '♂ 精子形成' : '♀ 卵形成'}</text>

  <!-- 凡例（父・母由来＆半保存的複製の旧鎖・新鎖） -->
  <rect x="24" y="76" width="5" height="16" rx="2" fill="${BLUE}"/>
  <rect x="30" y="76" width="5" height="16" rx="2" fill="#38BDF8"/>
  <text x="40" y="89" font-size="11" font-weight="700" fill="#334155">父由来（濃=旧鎖/淡=新鎖）</text>
  <rect x="196" y="76" width="5" height="16" rx="2" fill="${RED}"/>
  <rect x="202" y="76" width="5" height="16" rx="2" fill="#FDA4AF"/>
  <text x="212" y="89" font-size="11" font-weight="700" fill="#334155">母由来（濃=旧鎖/淡=新鎖）</text>
  <text x="734" y="89" text-anchor="end" font-size="11" font-weight="800" fill="#006B5F">※ 複製はすべて「半保存的複製」</text>

  <!-- 連続アニメーション細胞エリア -->
  ${cellsMarkup}

  <!-- 下部左グラフ：DNAの量（物理的な量：C） -->
  <rect x="20" y="344" width="354" height="142" rx="14" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
  <text x="34" y="366" font-size="12" font-weight="800" fill="#006B5F">📊 DNAの量（相対値 C）</text>
  <text x="362" y="366" text-anchor="end" font-size="10.5" font-weight="700" fill="#64748B">S期で2倍・分裂で半減</text>

  <line x1="48" y1="388" x2="360" y2="388" stroke="#E2E8F0" stroke-dasharray="3 3"/>
  <text x="44" y="392" text-anchor="end" font-size="10" font-weight="700" fill="#64748B">4C</text>
  <line x1="48" y1="426" x2="360" y2="426" stroke="#E2E8F0" stroke-dasharray="3 3"/>
  <text x="44" y="430" text-anchor="end" font-size="10" font-weight="700" fill="#64748B">2C</text>
  <line x1="48" y1="450" x2="360" y2="450" stroke="#E2E8F0" stroke-dasharray="3 3"/>
  <text x="44" y="454" text-anchor="end" font-size="10" font-weight="700" fill="#64748B">1C</text>

  <rect x="${(curLeftX - 18).toFixed(1)}" y="376" width="36" height="96" rx="8" fill="#CCFBF1" opacity="0.65"/>
  <polyline points="${dnaPolyline}" fill="none" stroke="#006B5F" stroke-width="3" stroke-linejoin="round"/>
  ${leftPts
      .map(
          (pt) => `
    <circle cx="${pt.gx}" cy="${pt.gy}" r="3.5" fill="#006B5F" stroke="#FFFFFF" stroke-width="1.2"/>
    <text x="${pt.gx}" y="474" text-anchor="middle" font-size="9.5" font-weight="${pt.st.index === stage.index ? '800' : '600'}" fill="${pt.st.index === stage.index ? '#0F172A' : '#64748B'}">${escapeXml(pt.label)}</text>`,
      )
      .join('')}
  <circle cx="${curLeftX.toFixed(1)}" cy="${curLeftY.toFixed(1)}" r="6.5" fill="#F59E0B" stroke="#FFFFFF" stroke-width="2"/>

  <!-- 下部右グラフ：遺伝情報の量（ゲノムセット数：2n / n） -->
  <rect x="386" y="344" width="354" height="142" rx="14" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
  <text x="400" y="366" font-size="12" font-weight="800" fill="#7C3AED">🧬 遺伝情報の量（核相 2n / n）</text>
  <text x="728" y="366" text-anchor="end" font-size="10.5" font-weight="700" fill="#64748B">複製しても増えない！</text>

  <line x1="418" y1="396" x2="728" y2="396" stroke="#E2E8F0" stroke-dasharray="3 3"/>
  <text x="414" y="400" text-anchor="end" font-size="10" font-weight="800" fill="#1D4ED8">2n</text>
  <line x1="418" y1="444" x2="728" y2="444" stroke="#E2E8F0" stroke-dasharray="3 3"/>
  <text x="414" y="448" text-anchor="end" font-size="10" font-weight="800" fill="#BE185D">n</text>

  <rect x="${(curRightX - 18).toFixed(1)}" y="376" width="36" height="96" rx="8" fill="#F3E8FF" opacity="0.75"/>
  <polyline points="${infoPolyline}" fill="none" stroke="#7C3AED" stroke-width="3" stroke-linejoin="round"/>
  ${rightPts
      .map(
          (pt) => `
    <circle cx="${pt.gx}" cy="${pt.gy}" r="3.5" fill="#7C3AED" stroke="#FFFFFF" stroke-width="1.2"/>
    <text x="${pt.gx}" y="474" text-anchor="middle" font-size="9.5" font-weight="${pt.st.index === stage.index ? '800' : '600'}" fill="${pt.st.index === stage.index ? '#0F172A' : '#64748B'}">${escapeXml(pt.label)}</text>`,
      )
      .join('')}
  <circle cx="${curRightX.toFixed(1)}" cy="${curRightY.toFixed(1)}" r="6.5" fill="#F59E0B" stroke="#FFFFFF" stroke-width="2"/>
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

    const fragmentsMarkup = state.whatIfBidirectional
        ? `
          <!-- 仮想実験：もし3'→5'方向にも伸ばせたら下側も1本で連続合成できる -->
          ${
              leadEndX > startX + 8
                  ? `
          <line x1="${startX + 4}" y1="304" x2="${leadEndX}" y2="304" stroke="#DC2626" stroke-width="8" stroke-linecap="round" stroke-dasharray="10 5"/>
          <polygon points="${leadEndX + 10},304 ${leadEndX - 2},297 ${leadEndX - 2},311" fill="#DC2626"/>
          <text x="${startX + 4}" y="284" font-size="12" font-weight="800" fill="#B91C1C">⚠️ 仮想：3'→5'方向にも連続合成（実際は不可能！）</text>`
                  : ''
          }`
        : snap.fragments
              .map((frag) => {
                  const xRight = startX + (frag.startPct / 100) * span;
                  const xLeft = startX + (frag.endPct / 100) * span;
                  const primerW = frag.hasPrimer ? Math.min(26, Math.max(10, (xRight - xLeft) * 0.22)) : 0;
                  return `
                    <line x1="${xRight - primerW}" y1="304" x2="${xLeft}" y2="304" stroke="#7C3AED" stroke-width="8" stroke-linecap="round"/>
                    ${
                        frag.hasPrimer
                            ? `<line x1="${xRight}" y1="304" x2="${xRight - primerW}" y2="304" stroke="#F59E0B" stroke-width="9" stroke-linecap="round" opacity="${opacityOf('primase')}"/>`
                            : ''
                    }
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
  <rect x="0" y="0" width="760" height="500" rx="20" fill="${state.whatIfBidirectional ? '#FFF7F7' : '#F8FAFC'}"/>

  <!-- 上部見出し -->
  <rect x="20" y="16" width="720" height="48" rx="14" fill="#FFFFFF" stroke="${state.whatIfBidirectional ? '#EF4444' : '#CBD5E1'}" stroke-width="1.5"/>
  <text x="38" y="45" font-size="14" font-weight="800" fill="${state.whatIfBidirectional ? '#B91C1C' : '#0F172A'}">${escapeXml(snap.phaseTitle)}</text>
  <text x="720" y="45" text-anchor="end" font-size="13" font-weight="800" fill="#006B5F">進行度：${Math.round(state.progress)}%</text>

  <text x="380" y="92" text-anchor="middle" font-size="12.5" font-weight="800" fill="#475569">複製フォークの進行方向 ━━━▶</text>

  <!-- 親DNA（上側鋳型鎖：3'→5'） -->
  <path d="M ${startX},162 L ${forkX - 24},162 Q ${forkX + 10},162 ${Math.min(endX, forkX + 44)},236 L ${endX},236" fill="none" stroke="#1E293B" stroke-width="7" stroke-linecap="round"/>
  <text x="${startX - 8}" y="166" text-anchor="end" font-size="13" font-weight="800" fill="#1E293B">3'</text>
  <text x="${endX + 8}" y="240" font-size="13" font-weight="800" fill="#1E293B">5'</text>

  <!-- 親DNA（下側鋳型鎖：5'→3'） -->
  <path d="M ${startX},334 L ${forkX - 24},334 Q ${forkX + 10},334 ${Math.min(endX, forkX + 44)},258 L ${endX},258" fill="none" stroke="#1E293B" stroke-width="7" stroke-linecap="round"/>
  <text x="${startX - 8}" y="338" text-anchor="end" font-size="13" font-weight="800" fill="#1E293B">5'</text>
  <text x="${endX + 8}" y="262" font-size="13" font-weight="800" fill="#1E293B">3'</text>

  <!-- リーディング鎖（上側：5'→3' 連続合成） -->
  ${
      leadEndX > startX + 8
          ? `
  <line x1="${startX + 4}" y1="190" x2="${startX + 26}" y2="190" stroke="#F59E0B" stroke-width="9" stroke-linecap="round" opacity="${opacityOf('primase')}"/>
  <line x1="${startX + 26}" y1="190" x2="${leadEndX}" y2="190" stroke="#059669" stroke-width="8" stroke-linecap="round"/>
  <polygon points="${leadEndX + 10},190 ${leadEndX - 2},183 ${leadEndX - 2},197" fill="#059669"/>
  <text x="${startX + 4}" y="142" font-size="12" font-weight="800" fill="#047857">5' リーディング鎖（連続合成 5'→3'）</text>
  <g transform="translate(${leadEndX}, 190)" opacity="${opacityOf('polymerase')}">
    <ellipse cx="0" cy="0" rx="34" ry="18" fill="#10B981" stroke="#047857" stroke-width="2"/>
    <text x="0" y="4" text-anchor="middle" font-size="10.5" font-weight="800" fill="#FFFFFF">DNAポリ</text>
  </g>`
          : ''
  }

  <!-- ラギング鎖 -->
  ${fragmentsMarkup}
  <text x="${startX + 4}" y="366" font-size="12" font-weight="800" fill="${state.whatIfBidirectional ? '#B91C1C' : '#6D28D9'}">${
      state.whatIfBidirectional
          ? '※ 実際は 5\'→3\' にしか伸ばせないため、このような連続合成はできない！'
          : 'ラギング鎖（フォークと逆向きに 5\'→3\' 不連続合成・岡崎フラグメント）'
  }</text>

  <!-- ヘリカーゼ -->
  <g transform="translate(${Math.min(endX - 24, forkX + 10)}, 247)" opacity="${opacityOf('helicase')}">
    <polygon points="-32,-26 32,0 -32,26" fill="#0EA5E9" stroke="#0369A1" stroke-width="2.5"/>
    <text x="-7" y="4" text-anchor="middle" font-size="9.5" font-weight="800" fill="#FFFFFF">ヘリカーゼ</text>
  </g>

  <!-- 下部凡例 -->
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
    if (ch === 'refractory') return { text: '閉（不応期）', color: '#7C3AED' };
    return { text: '閉', color: '#64748B' };
}

/** 4. 活動電位・興奮の伝導ラボ SVG */
export function renderActionPotentialSvg(state                      )         {
    const snap = computeActionPotentialSnapshot(state);
    const naInfo = channelLabel(snap.naChannel);
    const kInfo = channelLabel(snap.kChannel);

    const plotLeft = 78;
    const plotRight = 716;
    const plotTop = 304;
    const plotBottom = 458;
    const mvToY = (mv        )         => {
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
  <rect x="0" y="0" width="760" height="500" rx="20" fill="${state.whatIfNoRefractory ? '#FFF7F7' : '#F8FAFC'}"/>

  <!-- 上部ステータスバー -->
  <rect x="20" y="14" width="720" height="46" rx="14" fill="#FFFFFF" stroke="${state.whatIfNoRefractory ? '#EF4444' : '#CBD5E1'}" stroke-width="1.5"/>
  <text x="36" y="42" font-size="14" font-weight="800" fill="${state.whatIfNoRefractory ? '#B91C1C' : '#0F172A'}">${escapeXml(snap.phaseLabel)}</text>
  <rect x="526" y="23" width="96" height="28" rx="14" fill="${snap.voltageMv > 0 ? '#FFEDD5' : '#E0F2FE'}"/>
  <text x="574" y="42" text-anchor="middle" font-size="13.5" font-weight="800" fill="${snap.voltageMv > 0 ? '#C2410C' : '#0369A1'}">${snap.voltageMv > 0 ? '+' : ''}${snap.voltageMv.toFixed(0)} mV</text>
  <text x="722" y="42" text-anchor="end" font-size="12.5" font-weight="700" fill="#475569">時刻 ${state.timeMs.toFixed(1)} ms</text>

  <!-- 左上：細胞膜とイオンチャネル拡大図 -->
  <rect x="20" y="72" width="346" height="190" rx="16" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
  <text x="36" y="93" font-size="12.5" font-weight="800" fill="#0F172A">🔬 細胞膜のイオンチャネル</text>
  <text x="352" y="93" text-anchor="end" font-size="10.5" font-weight="700" fill="#64748B">細胞外（Na⁺多い）</text>
  <rect x="34" y="136" width="318" height="28" rx="8" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.5"/>
  <text x="36" y="180" font-size="10.5" font-weight="700" fill="#64748B">細胞内（K⁺多い）</text>

  <!-- Na+チャネル -->
  <g transform="translate(128, 150)">
    <rect x="-24" y="-24" width="16" height="48" rx="6" fill="#F97316"/>
    <rect x="8" y="-24" width="16" height="48" rx="6" fill="#F97316"/>
    ${
        snap.naChannel === 'open'
            ? `<line x1="0" y1="-40" x2="0" y2="38" stroke="#EA580C" stroke-width="5" stroke-linecap="round"/>
               <polygon points="0,46 -8,32 8,32" fill="#EA580C"/>
               <text x="0" y="-44" text-anchor="middle" font-size="10.5" font-weight="800" fill="#C2410C">Na⁺流入！</text>`
            : snap.naChannel === 'refractory'
              ? `<line x1="-10" y1="0" x2="10" y2="0" stroke="#7C3AED" stroke-width="5"/>`
              : `<line x1="-10" y1="0" x2="10" y2="0" stroke="#475569" stroke-width="4"/>`
    }
    <text x="0" y="74" text-anchor="middle" font-size="11.5" font-weight="800" fill="#0F172A">Na⁺チャネル</text>
    <text x="0" y="92" text-anchor="middle" font-size="11" font-weight="800" fill="${naInfo.color}">${naInfo.text}</text>
  </g>

  <!-- K+チャネル -->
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

  <!-- 右上：軸索の伝導と不応期 -->
  <rect x="378" y="72" width="362" height="190" rx="16" fill="#FFFFFF" stroke="${state.whatIfNoRefractory ? '#EF4444' : '#CBD5E1'}" stroke-width="1.5"/>
  <text x="394" y="94" font-size="12.5" font-weight="800" fill="${state.whatIfNoRefractory ? '#B91C1C' : '#0F172A'}">${
      state.whatIfNoRefractory
          ? '⚠️ 不応期なし：興奮が逆流して往復！'
          : `⚡ 軸索の伝導（${state.nerveType === 'myelinated' ? '有髄：跳躍伝導' : '無髄：連続伝導'}）`
  }</text>
  ${segmentsMarkup}
  ${
      state.nerveType === 'myelinated' && !state.whatIfNoRefractory
          ? `<path d="M 412,112 Q 460,88 508,112" fill="none" stroke="#EA580C" stroke-width="2.5" stroke-dasharray="4 3"/>
             <path d="M 508,112 Q 556,88 604,112" fill="none" stroke="#EA580C" stroke-width="2.5" stroke-dasharray="4 3"/>`
          : ''
  }
  <g transform="translate(394, 198)">
    <rect x="0" y="-10" width="14" height="14" rx="4" fill="#F97316"/>
    <text x="20" y="1" font-size="11" font-weight="700" fill="#334155">興奮(＋)</text>
    <rect x="92" y="-10" width="14" height="14" rx="4" fill="#8B5CF6"/>
    <text x="112" y="1" font-size="11" font-weight="700" fill="#334155">不応期(逆流防止)</text>
    <rect x="228" y="-10" width="14" height="14" rx="4" fill="#CBD5E1"/>
    <text x="248" y="1" font-size="11" font-weight="700" fill="#334155">静止(－)</text>
  </g>
  <text x="394" y="232" font-size="11.5" font-weight="700" fill="${state.whatIfNoRefractory ? '#B91C1C' : '#475569'}">${
      state.whatIfNoRefractory
          ? '不応期がないと後ろの区画もすぐ再興奮してしまい、'
          : '直後の区画が「不応期」になるため、興奮は'
  }</text>
  <text x="394" y="249" font-size="11.5" font-weight="700" fill="${state.whatIfNoRefractory ? '#B91C1C' : '#475569'}">${
      state.whatIfNoRefractory
          ? '信号が左右に往復し続けて止まらない！'
          : '後ろに戻らず一方向（左→右）へ伝導する！'
  }</text>

  <!-- 下段：膜電位グラフ -->
  <rect x="20" y="274" width="720" height="210" rx="16" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
  <text x="36" y="295" font-size="12.5" font-weight="800" fill="#0F172A">📈 膜電位の変化（mV）</text>

  <line x1="${plotLeft}" y1="${mvToY(30)}" x2="${plotRight}" y2="${mvToY(30)}" stroke="#E2E8F0"/>
  <text x="${plotLeft - 8}" y="${mvToY(30) + 4}" text-anchor="end" font-size="10.5" font-weight="700" fill="#64748B">+30</text>
  <line x1="${plotLeft}" y1="${mvToY(0)}" x2="${plotRight}" y2="${mvToY(0)}" stroke="#CBD5E1"/>
  <text x="${plotLeft - 8}" y="${mvToY(0) + 4}" text-anchor="end" font-size="10.5" font-weight="700" fill="#64748B">0</text>
  <line x1="${plotLeft}" y1="${threshY}" x2="${plotRight}" y2="${threshY}" stroke="#EF4444" stroke-width="1.5" stroke-dasharray="5 4"/>
  <text x="${plotLeft - 8}" y="${threshY + 4}" text-anchor="end" font-size="10.5" font-weight="800" fill="#DC2626">-55</text>
  <text x="${plotRight - 4}" y="${threshY - 6}" text-anchor="end" font-size="10.5" font-weight="800" fill="#DC2626">閾値 (-55 mV)</text>
  <line x1="${plotLeft}" y1="${mvToY(-70)}" x2="${plotRight}" y2="${mvToY(-70)}" stroke="#94A3B8" stroke-dasharray="3 3"/>
  <text x="${plotLeft - 8}" y="${mvToY(-70) + 4}" text-anchor="end" font-size="10.5" font-weight="700" fill="#475569">-70</text>

  <polyline points="${curvePts.join(' ')}" fill="none" stroke="${snap.fired ? '#006B5F' : '#94A3B8'}" stroke-width="3.5" stroke-linejoin="round"/>

  <line x1="${curX}" y1="${plotTop}" x2="${curX}" y2="${plotBottom}" stroke="#F59E0B" stroke-width="2" stroke-dasharray="4 3"/>
  <circle cx="${curX}" cy="${curY}" r="7" fill="#F97316" stroke="#FFFFFF" stroke-width="2.5"/>
  <text x="${plotRight}" y="476" text-anchor="end" font-size="11" font-weight="700" fill="#64748B">時間 (0 〜 8.0 ms)</text>
</svg>`;
}


//# sourceURL=renderers.ts