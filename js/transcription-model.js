                                                                    

                                     
                                                  
                                           
                                                  
                                                       
                               
                       
                                      
 

                                                           

                                          
                                       
                                 
                               
                                    
                                 
                              
                                 
                         
 

                                 
                                
                           
                              
                                 
                             
                               
                                   
                                  
 

export const CELL_PRESETS                            = [
    {
        id: 'liver',
        label: '肝細胞（アルブミン遺伝子）',
        geneName: 'アルブミン遺伝子',
        description: '肝細胞には「アルブミン用エンハンサー」に結合する転写調節因子があるため、DNAが屈曲して大量のmRNAが転写されます。',
        hasGTF: true,
        hasPolII: true,
        hasActivator: true,
        isDnaLooped: true,
    },
    {
        id: 'lens',
        label: '水晶体細胞（アルブミン遺伝子）',
        geneName: 'アルブミン遺伝子',
        description: '水晶体細胞も全く同じアルブミン遺伝子（DNA）を持っていますが、対応する転写調節因子がないため、ほとんど転写されません（代わりにクリスタリン遺伝子が働きます）。',
        hasGTF: true,
        hasPolII: true,
        hasActivator: false,
        isDnaLooped: false,
    },
    {
        id: 'neuron',
        label: '神経細胞（基本転写因子のみ欠損実験）',
        geneName: 'アルブミン遺伝子',
        description: 'エンハンサーに調節因子があっても、プロモーターに「基本転写因子」が結合していなければRNAポリメラーゼは結合できず、転写は完全にゼロになります。',
        hasGTF: false,
        hasPolII: true,
        hasActivator: true,
        isDnaLooped: true,
    },
];

export function createInitialTranscriptionState()                     {
    return {
        hasGTF: false,
        hasPolII: false,
        hasActivator: false,
        isDnaLooped: false,
        cellPreset: 'custom',
        isPlaying: false,
        mrnaProgress: 0,
    };
}

/** 現在の分子の組み立て状態から、転写の成否・速度・解説を厳密に評価する */
export function evaluateTranscription(state                    )                          {
    // RNAポリメラーゼは基本転写因子がないとプロモーターに結合できない
    const polBound = state.hasGTF && state.hasPolII;
    const loopEffective = polBound && state.hasActivator && state.isDnaLooped;

    if (!state.hasGTF && state.hasPolII) {
        return {
            level: 'none',
            ratePercent: 0,
            polBound: false,
            loopEffective: false,
            statusBadge: '転写量 0%（結合不可）',
            headline: 'RNAポリメラーゼがプロモーターに結合できない！',
            explanation: '真核生物のRNAポリメラーゼは、単独ではプロモーター（TATAボックス）を認識できません。先に「基本転写因子」が結合して足場（目印）を作る必要があります。',
            tip: 'まずは「① 基本転写因子」をONにしてプロモーターに結合させてみよう！',
        };
    }

    if (!polBound) {
        return {
            level: 'none',
            ratePercent: 0,
            polBound: false,
            loopEffective: false,
            statusBadge: '転写量 0%（未開始）',
            headline: '転写開始複合体がまだ完成していません',
            explanation: state.hasGTF
                ? '基本転写因子がプロモーターに結合し、足場ができました！ここにRNAポリメラーゼがやってくると転写開始複合体ができます。'
                : 'プロモーター領域が空いています。まずは基本転写因子を結合させ、次にRNAポリメラーゼを呼び込みましょう。',
            tip: state.hasGTF
                ? '次に「② RNAポリメラーゼ」をONにして結合させてみよう！'
                : '「① 基本転写因子」と「② RNAポリメラーゼ」を順にONにしてみよう！',
        };
    }

    if (loopEffective) {
        return {
            level: 'high',
            ratePercent: 100,
            polBound: true,
            loopEffective: true,
            statusBadge: '転写量 100%（高発現！）',
            headline: '転写が大活性化！mRNAが次々と合成される！',
            explanation: '遠く離れたエンハンサーに結合した「転写調節因子」が、DNAの屈曲（ループ形成）によってプロモーター上の転写開始複合体に接触！RNAポリメラーゼが強く活性化され、盛んに転写が進みます。',
            tip: '「▶ 転写を再生」でmRNAが伸びる様子を見たり、下の「細胞の種類プリセット」で細胞分化のしくみを比べてみよう！',
        };
    }

    if (state.hasActivator && !state.isDnaLooped) {
        return {
            level: 'basal',
            ratePercent: 15,
            polBound: true,
            loopEffective: false,
            statusBadge: '転写量 15%（基底レベル）',
            headline: 'エンハンサーが離れすぎていて、まだ届かない！',
            explanation: '転写調節因子はエンハンサーに結合しましたが、DNAがまっすぐなままだとプロモーターから遠く離れているため、RNAポリメラーゼを強く活性化できません。',
            tip: '「④ DNAを屈曲（ループ形成）」をONにして、転写調節因子を複合体に接触させてみよう！',
        };
    }

    return {
        level: 'basal',
        ratePercent: 10,
        polBound: true,
        loopEffective: false,
        statusBadge: '転写量 10%（ごくわずか）',
        headline: '基本転写因子＋RNAポリメラーゼだけではごく弱い転写',
        explanation: '転写開始複合体はできましたが、真核生物ではこれだけではごくわずかな（基底レベルの）転写しか起きません。エンハンサーに働く「転写調節因子」の助けが必要です。',
        tip: '「③ 転写調節因子（エンハンサー）」と「④ DNAを屈曲」をONにすると劇的に変わるよ！',
    };
}

export function applyCellPreset(state                    , presetId                )                     {
    const preset = CELL_PRESETS.find((p) => p.id === presetId);
    if (!preset) {
        return { ...state, cellPreset: 'custom' };
    }
    return {
        ...state,
        hasGTF: preset.hasGTF,
        hasPolII: preset.hasPolII,
        hasActivator: preset.hasActivator,
        isDnaLooped: preset.isDnaLooped,
        cellPreset: preset.id,
        mrnaProgress: 0,
    };
}


//# sourceURL=transcription-model.ts