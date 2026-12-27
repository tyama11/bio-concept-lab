                                                             
                                                      
                                                                

                                       
                                                
                                         
                         
                       
                          
 

                                          
                            
                               
                                     
                                    
                                
                                 
                                                           
 

export const THRESHOLD_STIMULUS = 40;
export const RESTING_MV = -70;
export const THRESHOLD_MV = -55;
export const PEAK_MV = 30;
export const HYPERPOLARIZED_MV = -80;
export const MAX_TIME_MS = 8.0;

export function createInitialActionPotentialState()                       {
    return {
        stimulusStrength: 65,
        timeMs: 0,
        nerveType: 'unmyelinated',
        isPlaying: false,
        hasTriggered: false,
    };
}

/** 刺激強度と時刻 (0〜8.0ms) から膜電位(mV)を算出する（全か無かの法則に厳密準拠） */
export function computeVoltageMv(stimulusStrength        , timeMs        )         {
    const t = Math.max(0, Math.min(MAX_TIME_MS, timeMs));
    // 時刻 0〜0.8ms は刺激前の静止状態
    if (t < 0.8) return RESTING_MV;

    const dt = t - 0.8; // 刺激からの経過時間

    // 閾値未満：小さな局所脱分極だけで活動電位は発生しない
    if (stimulusStrength < THRESHOLD_STIMULUS) {
        const amp = (stimulusStrength / THRESHOLD_STIMULUS) * 12; // 最大でも +12mV (-58mV) まで
        const bump = amp * Math.exp(-Math.pow((dt - 0.6) / 0.55, 2));
        return Math.round((RESTING_MV + bump) * 10) / 10;
    }

    // 閾値以上：刺激の強さに関係なく全く同じ大きさの活動電位（全か無かの法則）
    if (dt < 0.4) {
        // 閾値(-55mV)へ立ち上がり
        return Math.round((RESTING_MV + (THRESHOLD_MV - RESTING_MV) * (dt / 0.4)) * 10) / 10;
    }
    if (dt < 1.3) {
        // 急速な脱分極 (-55mV -> +30mV)
        const u = (dt - 0.4) / 0.9;
        const smooth = Math.sin((u * Math.PI) / 2);
        return Math.round((THRESHOLD_MV + (PEAK_MV - THRESHOLD_MV) * smooth) * 10) / 10;
    }
    if (dt < 2.8) {
        // 再分極 (+30mV -> -80mV)
        const u = (dt - 1.3) / 1.5;
        const smooth = 0.5 - 0.5 * Math.cos(u * Math.PI);
        return Math.round((PEAK_MV + (HYPERPOLARIZED_MV - PEAK_MV) * smooth) * 10) / 10;
    }
    if (dt < 4.8) {
        // 過分極からの回復 (-80mV -> -70mV)
        const u = (dt - 2.8) / 2.0;
        const smooth = 0.5 - 0.5 * Math.cos(u * Math.PI);
        return Math.round((HYPERPOLARIZED_MV + (RESTING_MV - HYPERPOLARIZED_MV) * smooth) * 10) / 10;
    }
    return RESTING_MV;
}

/** 現在の膜電位・イオンチャネル状態・軸索7区画の伝導状態を計算する */
export function computeActionPotentialSnapshot(state                      )                          {
    const fired = state.stimulusStrength >= THRESHOLD_STIMULUS;
    const t = Math.max(0, Math.min(MAX_TIME_MS, state.timeMs));
    const voltageMv = computeVoltageMv(state.stimulusStrength, t);

    let naChannel               = 'closed';
    let kChannel               = 'closed';
    let phaseLabel = '静止電位（-70 mV）';
    let explanation = 'Na⁺-K⁺ポンプなどの働きで、細胞内が細胞外より負（-70 mV）に保たれています。「⚡ 刺激を与える」を押してみよう！';

    if (t >= 0.8) {
        const dt = t - 0.8;
        if (!fired) {
            phaseLabel = '閾値未満（不発：全か無かの法則）';
            explanation = `刺激の強さ(${state.stimulusStrength})が閾値(${THRESHOLD_STIMULUS})に届かず、電位依存性Na⁺チャネルが一斉に開きませんでした。活動電位は発生しません！`;
        } else if (dt < 1.3) {
            naChannel = 'open';
            kChannel = 'closed';
            phaseLabel = '脱分極（Na⁺流入！）';
            explanation = '閾値(-55 mV)を超えると電位依存性Na⁺チャネルが一気に開き、Na⁺が細胞内へ急速流入！膜電位が一瞬で +30 mV まで逆転します。';
        } else if (dt < 2.8) {
            naChannel = 'inactivated';
            kChannel = 'open';
            phaseLabel = '再分極（K⁺流出＆Na⁺不活性化）';
            explanation = 'Na⁺チャネルが不活性化（蓋が閉じる）し、代わりに電位依存性K⁺チャネルが開いてK⁺が流出！膜電位が再びマイナスに戻ります。ここが不応期の正体！';
        } else if (dt < 4.8) {
            naChannel = 'inactivated';
            kChannel = 'open';
            phaseLabel = '過分極・不応期（-80 mV）';
            explanation = 'K⁺チャネルの閉じが少し遅れるため一時的に -80 mV まで下がります。Na⁺チャネルが不活性化しているため、興奮は後ろに逆流できません！';
        } else {
            naChannel = 'closed';
            kChannel = 'closed';
            phaseLabel = '静止電位へ回復（-70 mV）';
            explanation = 'イオンチャネルが元の閉じた状態に戻り、次の刺激を受け取れるようになりました。';
        }
    }

    // 軸索7区画の伝導シミュレーション（有髄神経は跳躍伝導で約2.2倍速い！）
    const segments                 = [];
    const speed = state.nerveType === 'myelinated' ? 2.1 : 0.95; // 区画 / ms
    for (let i = 0; i < 7; i++) {
        if (!fired || t < 0.8) {
            segments.push('resting');
            continue;
        }
        const localDt = (t - 0.8) - i / speed;
        if (localDt < 0) {
            segments.push('resting');
        } else if (localDt < 1.2) {
            segments.push('excited');
        } else if (localDt < 3.4) {
            segments.push('refractory');
        } else {
            segments.push('resting');
        }
    }

    return {
        fired,
        voltageMv,
        naChannel,
        kChannel,
        phaseLabel,
        explanation,
        segments,
    };
}


//# sourceURL=action-potential-model.ts