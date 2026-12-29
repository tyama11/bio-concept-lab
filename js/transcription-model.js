                                                                    

                                     
                                                    
                                            
                                                    
                                                
                                                                
                                                              
                               
                       
                                        
 

                                                           

                                          
                                       
                                 
                               
                                    
                                 
                              
                                 
                         
 

                                 
                                
                           
                              
                                 
                             
                               
                                   
                                  
 

export const CELL_PRESETS                            = [
    {
        id: 'liver',
        label: '肝細胞（アルブミン遺伝子）',
        geneName: 'アルブミン遺伝子',
        description: '肝細胞にはアルブミン遺伝子のエンハンサーに結合する転写調節因子があるため、DNAが屈曲して大量のmRNAが転写されます。',
        hasGTF: true,
        hasPolII: true,
        hasActivator: true,
        isDnaLooped: true,
    },
    {
        id: 'lens',
        label: '水晶体細胞（アルブミン遺伝子）',
        geneName: 'アルブミン遺伝子',
        description: '水晶体細胞も同じアルブミン遺伝子を持っていますが、対応する転写調節因子がないためほとんど転写されません（代わりにクリスタリン遺伝子が働きます）。',
        hasGTF: true,
        hasPolII: true,
        hasActivator: false,
        isDnaLooped: false,
    },
    {
        id: 'neuron',
        label: '基本転写因子がない場合（比較実験）',
        geneName: 'アルブミン遺伝子',
        description: 'エンハンサーに転写調節因子があっても、プロモーターに基本転写因子が結合していなければRNAポリメラーゼは結合できず、転写は起きません。',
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
        loopProgress: 0,
        whatIfNoRegulator: false,
        cellPreset: 'custom',
        isPlaying: false,
        mrnaProgress: 0,
    };
}

/** 現在の分子の組み立て状態から、転写の成否・速度・解説を評価する（高校生物範囲準拠） */
export function evaluateTranscription(state                    )                          {
    const polBound = state.hasGTF && state.hasPolII;
    const loopEffective = polBound && state.hasActivator && state.isDnaLooped;

    // 思考実験モード：もし基本転写因子だけで100%転写できたら？
    if (state.whatIfNoRegulator && polBound) {
        return {
            level: 'high',
            ratePercent: 100,
            polBound: true,
            loopEffective: false,
            statusBadge: '⚠️ 仮想実験：全細胞で暴走 100%',
            headline: 'もし基本転写因子だけで十分なら…全細胞で同じタンパク質が作られる！',
            explanation: '基本転写因子は体のすべての細胞に共通して存在します。もしこれだけで大量に転写できてしまうと、目の水晶体や神経細胞でも肝臓のアルブミンが作られ、細胞の分化（役割分担）ができなくなります！',
            tip: 'だから実際の生物は「共通の基本転写因子（土台）」＋「細胞ごとに異なる転写調節因子（本スイッチ）」の2段階になっているんだ！',
        };
    }

    if (!state.hasGTF && state.hasPolII) {
        return {
            level: 'none',
            ratePercent: 0,
            polBound: false,
            loopEffective: false,
            statusBadge: '転写量 0%（結合不可）',
            headline: 'RNAポリメラーゼがプロモーターに結合できない！',
            explanation: '真核生物のRNAポリメラーゼは、単独ではプロモーターに結合できません。先に「基本転写因子」がプロモーターに結合して足場を作る必要があります。',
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
            headline: '転写開始の準備がまだ整っていません',
            explanation: state.hasGTF
                ? '基本転写因子がプロモーターに結合しました！ここにRNAポリメラーゼが結合すると転写開始の足場ができます。'
                : 'プロモーターが空いています。まずは基本転写因子を結合させ、次にRNAポリメラーゼを結合させましょう。',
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
            statusBadge: '転写量 100%（盛んに転写！）',
            headline: '転写が促進！mRNAが次々と合成される！',
            explanation: '遠く離れたエンハンサーに結合した「転写調節因子」が、DNAの屈曲によってプロモーター上の基本転写因子・RNAポリメラーゼに近づくことで、転写が強く促進されます。',
            tip: '下の「🧪 もし基本転写因子だけで100%転写できたら？」も試して、転写調節因子が必要な理由を考えてみよう！',
        };
    }

    if (state.hasActivator && !state.isDnaLooped) {
        return {
            level: 'basal',
            ratePercent: 15,
            polBound: true,
            loopEffective: false,
            statusBadge: '転写量 15%（ごく弱い）',
            headline: 'エンハンサーが離れすぎていて、まだ届かない！',
            explanation: '転写調節因子はエンハンサーに結合しましたが、DNAがまっすぐなままだとプロモーターから遠く離れているため、転写を十分に促進できません。',
            tip: '「④ DNAを屈曲させる」をONにして、転写調節因子をプロモーター側へ近づけてみよう！',
        };
    }

    return {
        level: 'basal',
        ratePercent: 10,
        polBound: true,
        loopEffective: false,
        statusBadge: '転写量 10%（ごく弱い）',
        headline: '基本転写因子＋RNAポリメラーゼだけではごく弱い転写',
        explanation: 'プロモーターに結合はできましたが、真核生物ではこれだけではほとんど転写が進みません。エンハンサーに結合する「転写調節因子」の働きが必要です。',
        tip: '「③ 転写調節因子」と「④ DNAを屈曲させる」をONにするとどう変わるか試してみよう！',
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
        loopProgress: state.loopProgress,
        whatIfNoRegulator: false,
        cellPreset: preset.id,
        mrnaProgress: 0,
    };
}


//# sourceURL=transcription-model.ts