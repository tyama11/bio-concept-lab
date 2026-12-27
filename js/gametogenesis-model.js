                                         

                                     
                           
                                
                               
                             
                                
                                                         
                                                                       
                                  
                                  
                                
                              
 

                                     
                     
                                    
                                                          
                       
 

export const GAMETOGENESIS_STAGES                                = [
    {
        index: 0,
        shortLabel: '始原生殖細胞',
        spermName: '始原生殖細胞',
        eggName: '始原生殖細胞',
        ploidy: '2n',
        chromosomeCount: 4,
        dnaAmountC: 2,
        divisionType: '起源（未分化）',
        spermSummary: '胚発生の初期に現れる生殖細胞のルーツ。やがて精巣（生殖腺）へ移動します。父由来（青）と母由来（赤）の相同染色体を2組（2n=4）もちます。',
        eggSummary: '胚発生の初期に現れる生殖細胞のルーツ。やがて卵巣（生殖腺）へ移動します。父由来（青）と母由来（赤）の相同染色体を2組（2n=4）もちます。',
        keyPoint: 'ここからすべてが始まる！まだ核相は体細胞と同じ 2n、DNA量は 2C です。',
    },
    {
        index: 1,
        shortLabel: '原細胞（増殖）',
        spermName: '精原細胞',
        eggName: '卵原細胞',
        ploidy: '2n',
        chromosomeCount: 4,
        dnaAmountC: 2,
        divisionType: '体細胞分裂（増殖期）',
        spermSummary: '始原生殖細胞が「体細胞分裂」を繰り返して増えた細胞です。核相（2n）もDNA量（2C）も変わらないまま数を増やします。',
        eggSummary: '始原生殖細胞が「体細胞分裂」を繰り返して増えた細胞です。ヒトでは胎児期のうちに増殖を終えます。核相は 2n、DNA量は 2C です。',
        keyPoint: '注意！ここはまだ「減数分裂」ではなく「体細胞分裂」で数を増やす段階です。',
    },
    {
        index: 2,
        shortLabel: '一次母細胞（成長・複製）',
        spermName: '一次精母細胞',
        eggName: '一次卵母細胞',
        ploidy: '2n',
        chromosomeCount: 4,
        dnaAmountC: 4,
        divisionType: '成長＋S期DNA複製',
        spermSummary: '精原細胞が成長し、減数分裂前のS期でDNAを複製！各染色体が2本の姉妹染色分体（X字型）になり、DNA量が 2C → 4C に倍増します。',
        eggSummary: '卵原細胞が栄養（卵黄）をたっぷり蓄えて大きく成長！同時にS期でDNAを複製し、DNA量が 2C → 4C に倍増します。',
        keyPoint: 'DNA量は 4C に2倍になるが、染色体数（動原体の数）は 2n=4 のまま！',
    },
    {
        index: 3,
        shortLabel: '減数第一分裂（対合）',
        spermName: '一次精母細胞（第一分裂中期）',
        eggName: '一次卵母細胞（第一分裂中期）',
        ploidy: '2n',
        chromosomeCount: 4,
        dnaAmountC: 4,
        divisionType: '減数第一分裂（対合・二価染色体）',
        spermSummary: '父由来（青）と母由来（赤）の相同染色体どうしがピタッと対合し「二価染色体」を形成！どちらが左右に行くかはランダム（独立の法則）です。',
        eggSummary: '相同染色体どうしが対合し「二価染色体」を形成！紡錘体は細胞の端に寄って配置され、次の不等分裂に備えます。',
        keyPoint: '「🎲 染色体の並びをシャッフル」を押すと、父由来・母由来の組み合わせが変わるのを体験できるよ！',
    },
    {
        index: 4,
        shortLabel: '第一分裂完了（2n→n）',
        spermName: '二次精母細胞（×2個）',
        eggName: '二次卵母細胞＋第一極体',
        ploidy: 'n',
        chromosomeCount: 2,
        dnaAmountC: 2,
        divisionType: '減数第一分裂 完了（還元分裂）',
        spermSummary: '相同染色体が左右に分かれ、同じ大きさの「二次精母細胞」が2個できます（均等分裂）。ここで核相が 2n → n に半減し、DNA量は 4C → 2C に！',
        eggSummary: '相同染色体が分離して核相が 2n → n に半減！さらに「不等分裂」により、栄養のほとんどを1つの「二次卵母細胞」に集め、もう一方は小さな「第一極体」になります。',
        keyPoint: '最重要ポイント！核相が 2n から n に減るのは「減数第一分裂」の完了時！',
    },
    {
        index: 5,
        shortLabel: '第二分裂完了（2C→C）',
        spermName: '精細胞（×4個）',
        eggName: '卵細胞（×1）＋極体（×3）',
        ploidy: 'n',
        chromosomeCount: 2,
        dnaAmountC: 1,
        divisionType: '減数第二分裂 完了（均等/不等）',
        spermSummary: '各染色体の姉妹染色分体が分離！核相は n のまま、DNA量が 2C → C になり、丸い「精細胞」が4個完成します。',
        eggSummary: '二次卵母細胞が再び不等分裂して「卵細胞」1個＋第二極体1個に。第一極体も分裂して計3個の極体ができます（DNA量は 2C → C）。',
        keyPoint: '減数第二分裂ではDNA複製を挟まずに姉妹染色分体が分かれ、DNA量が C になる！',
    },
    {
        index: 6,
        shortLabel: '分化・完成',
        spermName: '精子（×4個）',
        eggName: '卵（×1個）※極体は退化',
        ploidy: 'n',
        chromosomeCount: 2,
        dnaAmountC: 1,
        divisionType: '形態分化（変態 / 極体退化）',
        spermSummary: '4個の精細胞は余分な細胞質を捨て、鞭毛・ミトコンドリア・先体をもつ運動性の高い「精子」4個に分化！1個の一次精母細胞から4個の精子ができます。',
        eggSummary: '1個の一次卵母細胞からできる受精可能な卵はたった1個！3個の極体は退化・消失し、発生に必要な栄養をすべて1個の卵に集中させる戦略です。',
        keyPoint: '精子＝数と運動性（4個）、卵＝栄養の集中（1個＋極体3個退化）という役割の違い！',
    },
];

export function createInitialGametogenesisState()                     {
    return {
        mode: 'sperm',
        stageIndex: 0,
        assortmentPattern: 0,
        isPlaying: false,
    };
}

export function getGametogenesisStage(index        )                     {
    const clamped = Math.max(0, Math.min(GAMETOGENESIS_STAGES.length - 1, Math.round(index)));
    const stage = GAMETOGENESIS_STAGES[clamped];
    if (!stage) {
        throw new Error(`Invalid stage index: ${index}`);
    }
    return stage;
}

/** 減数第一分裂の独立の法則による左右（または上下）の染色体由来組み合わせを返す */
export function getAssortmentAlleles(pattern       )   
                                                
                                                
                                                 
                                                 
  {
    if (pattern === 0) {
        return {
            leftLarge: 'paternal',
            leftSmall: 'paternal',
            rightLarge: 'maternal',
            rightSmall: 'maternal',
        };
    }
    return {
        leftLarge: 'paternal',
        leftSmall: 'maternal',
        rightLarge: 'maternal',
        rightSmall: 'paternal',
    };
}


//# sourceURL=gametogenesis-model.ts