                                                            
                                                      
                                                                

                                       
                                                   
                                            
                         
                                                       
                       
                          
                  
                       
 

                                          
                            
                               
                                     
                                    
                                
                                 
                                                           
 

export const THRESHOLD_STIMULUS = 40;
export const RESTING_MV = -70;
export const THRESHOLD_MV = -55;
export const PEAK_MV = 30;
export const UNDERSHOOT_MV = -80;
export const MAX_TIME_MS = 8.0;

export function createInitialActionPotentialState()                       {
    return {
        stimulusStrength: 65,
        timeMs: 0,
        nerveType: 'unmyelinated',
        whatIfNoRefractory: false,
        isPlaying: false,
        hasTriggered: false,
        loop: false,
        speed: 1,
    };
}

/** 刺激強度と時刻 (0〜8.0ms) から膜電位(mV)を算出する（全か無かの法則に厳密準拠） */
export function computeVoltageMv(stimulusStrength        , timeMs        )         {
    const t = Math.max(0, Math.min(MAX_TIME_MS, timeMs));
    if (t < 0.8) return RESTING_MV;

    const dt = t - 0.8;

    if (stimulusStrength < THRESHOLD_STIMULUS) {
        const amp = (stimulusStrength / THRESHOLD_STIMULUS) * 12;
        const bump = amp * Math.exp(-Math.pow((dt - 0.6) / 0.55, 2));
        return Math.round((RESTING_MV + bump) * 10) / 10;
    }

    if (dt < 0.4) {
        return Math.round((RESTING_MV + (THRESHOLD_MV - RESTING_MV) * (dt / 0.4)) * 10) / 10;
    }
    if (dt < 1.3) {
        const u = (dt - 0.4) / 0.9;
        const smooth = Math.sin((u * Math.PI) / 2);
        return Math.round((THRESHOLD_MV + (PEAK_MV - THRESHOLD_MV) * smooth) * 10) / 10;
    }
    if (dt < 2.8) {
        const u = (dt - 1.3) / 1.5;
        const smooth = 0.5 - 0.5 * Math.cos(u * Math.PI);
        return Math.round((PEAK_MV + (UNDERSHOOT_MV - PEAK_MV) * smooth) * 10) / 10;
    }
    if (dt < 4.8) {
        const u = (dt - 2.8) / 2.0;
        const smooth = 0.5 - 0.5 * Math.cos(u * Math.PI);
        return Math.round((UNDERSHOOT_MV + (RESTING_MV - UNDERSHOOT_MV) * smooth) * 10) / 10;
    }
    return RESTING_MV;
}

/** 現在の膜電位・イオンチャネル状態・軸索7区画の伝導状態を計算する（高校生物範囲準拠） */
export function computeActionPotentialSnapshot(state                      )                          {
    const fired = state.stimulusStrength >= THRESHOLD_STIMULUS;
    const t = Math.max(0, Math.min(MAX_TIME_MS, state.timeMs));
    const voltageMv = computeVoltageMv(state.stimulusStrength, t);

    let naChannel               = 'closed';
    let kChannel               = 'closed';
    let phaseLabel = '静止電位（-70 mV）';
    let explanation = 'ナトリウムポンプやカリウムチャネルの働きにより、細胞内が細胞外より負（-70 mV）に保たれています。「⚡ 刺激を与える」を押してみよう！';

    if (t >= 0.8) {
        const dt = t - 0.8;
        if (!fired) {
            phaseLabel = '閾値未満（不発：全か無かの法則）';
            explanation = `刺激の強さ(${state.stimulusStrength})が閾値(${THRESHOLD_STIMULUS})に届かず、Na⁺チャネルが開きませんでした。活動電位は発生しません！`;
        } else if (dt < 1.3) {
            naChannel = 'open';
            kChannel = 'closed';
            phaseLabel = '活動電位の発生（Na⁺が流入！）';
            explanation = '閾値(-55 mV)を超えるとNa⁺チャネルが一気に開き、Na⁺が細胞内へ急速に流入！細胞内がプラス（+30 mV）に逆転します。';
        } else if (dt < 2.8) {
            naChannel = state.whatIfNoRefractory ? 'closed' : 'refractory';
            kChannel = 'open';
            phaseLabel = '静止電位への回復（K⁺が流出！）';
            explanation = 'Na⁺チャネルが閉じ、代わりにK⁺チャネルが開いてK⁺が細胞外へ流出！膜電位が再びマイナスへ戻ります。この直後はNa⁺チャネルがすぐには開けない「不応期」に入ります。';
        } else if (dt < 4.8) {
            naChannel = state.whatIfNoRefractory ? 'closed' : 'refractory';
            kChannel = 'open';
            phaseLabel = '不応期（一時的に -80 mV まで低下）';
            explanation = 'K⁺の流出が続くため一時的に静止電位より下がります。この間は刺激に反応できない（不応期）ため、興奮は後ろに逆流できません！';
        } else {
            naChannel = 'closed';
            kChannel = 'closed';
            phaseLabel = '静止電位へ戻る（-70 mV）';
            explanation = 'チャネルがもとの状態に戻り、次の刺激を受け取れるようになりました。';
        }
    }

    // 思考実験：不応期がない場合、興奮が後ろへ逆流して軸索全体で往復し続ける！
    if (state.whatIfNoRefractory && fired && t >= 0.8) {
        const waveFront = Math.min(6, Math.floor((t - 0.8) * (state.nerveType === 'myelinated' ? 2.1 : 0.95)));
        const segments                 = [];
        for (let i = 0; i < 7; i++) {
            if (i <= waveFront) {
                // 不応期がないため、通り過ぎた区画もすぐ再興奮し、交互に逆流・暴走し続ける！
                const pulse = Math.floor((t - 0.8) * 3.5 + i) % 2 === 0;
                segments.push(pulse ? 'excited' : 'resting');
            } else {
                segments.push('resting');
            }
        }
        return {
            fired,
            voltageMv,
            naChannel,
            kChannel,
            phaseLabel: '⚠️ 思考実験：不応期がないと興奮が逆流・暴走！',
            explanation: '不応期がないため、隣に伝わった興奮がすぐ後ろの区画を再び興奮させてしまいます！信号が左右に往復し続けて止まらず、正しい情報伝達ができなくなります。',
            segments,
        };
    }

    // 通常：軸索7区画の伝導シミュレーション（有髄神経は跳躍伝導で約2.2倍速い）
    const segments                 = [];
    const speed = state.nerveType === 'myelinated' ? 2.1 : 0.95;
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