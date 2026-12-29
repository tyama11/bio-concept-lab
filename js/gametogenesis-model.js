                                         
                                                               

                                     
                           
                                
                               
                             
                                
                                                         
                                                                       
                                  
                                  
                                
                              
 

                                     
                     
                                                    
                                                           
                                                 
                                                               
                                             
                       
                                       ﻿      
                                                               
 

export const GAMETOGENESIS_STAGES                                = [
    {
        index: 0,
        shortLabel: '始原生殖細胞',
        spermName: '始原生殖細胞',
        eggName: '始原生殖細胞',
        ploidy: '2n',
        chromosomeCount: 4,
        dnaAmountC: 2,
        divisionType: '起源（生殖細胞のもと）',
        spermSummary: '発生の初期に生じる生殖細胞のもとです。やがて精巣へ移動します。父由来（青）と母由来（赤）の相同染色体を2組（2n=4）もちます。',
        eggSummary: '発生の初期に生じる生殖細胞のもとです。やがて卵巣へ移動します。父由来（青）と母由来（赤）の相同染色体を2組（2n=4）もちます。',
        keyPoint: 'ここからすべてが始まる！まだ核相は体細胞と同じ 2n、相対DNA量は 2C です。',
    },
    {
        index: 1,
        shortLabel: '原細胞',
        spermName: '精原細胞',
        eggName: '卵原細胞',
        ploidy: '2n',
        chromosomeCount: 4,
        dnaAmountC: 2,
        divisionType: '体細胞分裂（増殖）',
        spermSummary: '始原生殖細胞が「体細胞分裂」を繰り返して増えた細胞です。核相（2n）もDNA量（2C）も変わらないまま数を増やします。',
        eggSummary: '始原生殖細胞が「体細胞分裂」を繰り返して増えた細胞です。核相（2n）もDNA量（2C）も変わらないまま数を増やします。',
        keyPoint: '注意！ここはまだ「減数分裂」ではなく「体細胞分裂」で数を増やす段階です。',
    },
    {
        index: 2,
        shortLabel: '一次母細胞',
        spermName: '一次精母細胞',
        eggName: '一次卵母細胞',
        ploidy: '2n',
        chromosomeCount: 4,
        dnaAmountC: 4,
        divisionType: '成長＋DNA複製（間期S期）',
        spermSummary: '精原細胞が成長し、減数分裂前の間期（S期）でDNAを複製！各染色体が2本の染色分体になり、DNA量が 2C → 4C に倍増します。',
        eggSummary: '卵原細胞が栄養（卵黄）をたっぷり蓄えて大きく成長！同時にS期でDNAを複製し、DNA量が 2C → 4C に倍増します。',
        keyPoint: 'DNA量は 4C に2倍になるが、染色体数（2n=4）は変わらない！',
    },
    {
        index: 3,
        shortLabel: '第一分裂中期',
        spermName: '一次精母細胞（第一分裂中期）',
        eggName: '一次卵母細胞（第一分裂中期）',
        ploidy: '2n',
        chromosomeCount: 4,
        dnaAmountC: 4,
        divisionType: '減数第一分裂（対合・二価染色体）',
        spermSummary: '父由来（青）と母由来（赤）の相同染色体どうしが対合して「二価染色体」をつくり赤道面に並びます。左右の並びはランダム（独立の法則）です。',
        eggSummary: '相同染色体どうしが対合して「二価染色体」を形成！紡錘体が細胞の端に寄って配置され、次の不等分裂に備えます。',
        keyPoint: '「🎲 染色体の並びをシャッフル」を押すと、父由来・母由来の組み合わせが変わるのを体験できるよ！',
    },
    {
        index: 4,
        shortLabel: '第一分裂完了',
        spermName: '二次精母細胞（×2個）',
        eggName: '二次卵母細胞＋第一極体',
        ploidy: 'n',
        chromosomeCount: 2,
        dnaAmountC: 2,
        divisionType: '減数第一分裂 完了（相同染色体の分離）',
        spermSummary: '相同染色体が左右に分かれ、同じ大きさの「二次精母細胞」が2個できます（均等分裂）。ここで核相が 2n → n に半減し、DNA量は 4C → 2C に！',
        eggSummary: '相同染色体が分離して核相が 2n → n に半減！「不等分裂」により栄養のほとんどを「二次卵母細胞」に集め、もう一方は小さな「第一極体」になります。',
        keyPoint: '最重要！核相が 2n から n に減るのは「減数第一分裂」の完了時！',
    },
    {
        index: 5,
        shortLabel: '第二分裂完了',
        spermName: '精細胞（×4個）',
        eggName: '卵細胞（×1）＋極体（×3）',
        ploidy: 'n',
        chromosomeCount: 2,
        dnaAmountC: 1,
        divisionType: '減数第二分裂 完了（染色分体の分離）',
        spermSummary: '各染色体の2本の染色分体が分離！核相は n のまま、DNA量が 2C → C になり、丸い「精細胞」が4個完成します。',
        eggSummary: '二次卵母細胞が再び不等分裂して「卵細胞」1個＋第二極体1個に。第一極体も分裂して計3個の極体ができます（DNA量は 2C → C）。',
        keyPoint: '減数第二分裂ではDNA複製を挟まずに染色分体が分かれ、DNA量が C になる！',
    },
    {
        index: 6,
        shortLabel: '分化・完成',
        spermName: '精子（×4個）',
        eggName: '卵（×1個）※極体は退化',
        ploidy: 'n',
        chromosomeCount: 2,
        dnaAmountC: 1,
        divisionType: '分化（形の変化 / 極体の退化）',
        spermSummary: '4個の精細胞は余分な細胞質を捨て、ミトコンドリアやべん毛をもつ運動性の高い「精子」4個に分化！1個の一次精母細胞から4個の精子ができます。',
        eggSummary: '1個の一次卵母細胞からできる卵は1個だけ！3個の極体は退化・消失し、受精後の発生に必要な栄養をすべて1個の卵に集中させています。',
        keyPoint: '下の「🧪 もし〜だったら？」で、もし卵も均等分裂だったらどう困るか試してみよう！',
    },
];

export function createInitialGametogenesisState()                     {
    return {
        mode: 'sperm',
        stageIndex: 0,
        progress: 0,
        targetProgress: null,
        assortmentPattern: 0,
        whatIf: 'none',
        isPlaying: false,
        loop: true,
        speed: 1,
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

/** 思考実験モードに応じた解説メッセージを取得 */
export function getGametogenesisWhatIfMessage(whatIf              )   
                           
                          
                         
         {
    if (whatIf === 'equal-egg') {
        return {
            title: '⚠️ 思考実験：もし卵形成も「均等分裂」だったら？',
            body: '1個の一次卵母細胞から小さな卵が4個できますが、1個あたりの細胞質・栄養（卵黄）が 1/4 に激減してしまいます！これでは受精後に発生を進めるエネルギーが足りません。',
            tip: 'だから実際の卵形成は「不等分裂」で3個の極体を捨て、1個の卵に栄養をすべて集中させているんだ！',
        };
    }
    if (whatIf === 'no-meiosis') {
        return {
            title: '⚠️ 思考実験：もし減数分裂せず「2nのまま」配偶子ができたら？',
            body: '精子(2n)と卵(2n)が受精すると受精卵は 4n に！次の世代は 8n、さらに 16n…と世代ごとに染色体数が倍増し続けてしまい、種の染色体数を一定に保てません！',
            tip: 'だから生殖細胞をつくるときに必ず「減数分裂（2n → n）」で染色体数を半分にしておくんだ！',
        };
    }
    return null;
}

/** 減数第一分裂の独立の法則による左右の染色体由来組み合わせを返す */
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