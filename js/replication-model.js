                                                                                       

                                  
                        
                                                                
                                                     
                                                     
                                                      
 

                                   
                              
                               
                       
 

                                      
                             
                                      
                                                   
                                
                                 
                                       
 

export const ENZYME_DESCRIPTIONS                                  = {
    all: 'すべての酵素を表示中：ヘリカーゼが二本鎖をほどき、リーディング鎖は連続合成、ラギング鎖は岡崎フラグメントとして不連続合成されます。',
    helicase: 'ヘリカーゼ：二本鎖DNAの塩基間の水素結合を切り、複製フォークを押し広げて1本鎖にほどきます。',
    primase: 'プライマーゼ（RNAポリメラーゼの一種）：DNAポリメラーゼはゼロから合成できないため、短いRNAプライマー（足場）を置きます。ラギング鎖では何度も必要！',
    polymerase: 'DNAポリメラーゼ：必ず新生鎖の「5\' → 3\' 方向」にしかヌクレオチドをつなげません！この制約こそがラギング鎖が不連続になる原因です。',
    ligase: 'DNAリガーゼ：RNAプライマーがDNAに置き換わったあと、隣り合う岡崎フラグメント同士の切れ目（ニック）を共有結合でつなぎます。',
};

export function createInitialReplicationState()                   {
    return {
        progress: 15,
        highlight: 'all',
        isPlaying: false,
    };
}

/** 進行度 (0〜100) から、複製フォーク位置・リーディング鎖長・岡崎フラグメント配列を算出 */
export function computeReplicationSnapshot(state                  )                      {
    const p = Math.max(0, Math.min(100, state.progress));
    const forkPct = Math.min(96, 12 + p * 0.84);
    const leadingLengthPct = Math.max(0, forkPct - 10);

    // 岡崎フラグメントは3区間（0〜32%, 32〜62%, 62〜90%）に順次生成される
    const fragments                    = [];

    // フラグメント1: 開始点 32% → 左へ 4% まで (progress 15〜45 で伸長、65以降でリガーゼ準備)
    if (p >= 12) {
        const growth1 = Math.min(1, (p - 12) / 28);
        const start1 = 34;
        const end1 = start1 - growth1 * 28;
        fragments.push({
            id: 1,
            startPct: start1,
            endPct: end1,
            hasPrimer: p < 78,
            ligated: p >= 82,
        });
    }

    // フラグメント2: 開始点 62% → 左へ 35% まで (progress 42〜70 で伸長)
    if (p >= 42) {
        const growth2 = Math.min(1, (p - 42) / 26);
        const start2 = 62;
        const end2 = start2 - growth2 * 27;
        fragments.push({
            id: 2,
            startPct: start2,
            endPct: end2,
            hasPrimer: p < 88,
            ligated: p >= 92,
        });
    }

    // フラグメント3: 開始点 88% → 左へ 63% まで (progress 72〜96 で伸長)
    if (p >= 72) {
        const growth3 = Math.min(1, (p - 72) / 24);
        const start3 = 88;
        const end3 = start3 - growth3 * 25;
        fragments.push({
            id: 3,
            startPct: start3,
            endPct: end3,
            hasPrimer: p < 98,
            ligated: false,
        });
    }

    let phaseTitle = '複製フォークの開始';
    let explanation = 'ヘリカーゼが二本鎖DNAをほどき始めました。上側の鋳型（3\'→5\'）では左から右へスムーズに合成が始まります。';

    if (p >= 12 && p < 42) {
        phaseTitle = 'リーディング鎖は連続・ラギング鎖は逆向きに合成！';
        explanation = 'DNAポリメラーゼは新生鎖を「5\'→3\'」方向にしか伸ばせません。下側（ラギング鎖）はフォークと逆向き（右→左）に第1の岡崎フラグメントを合成しています。';
    } else if (p >= 42 && p < 72) {
        phaseTitle = 'フォークが開くたびに新しいRNAプライマーを配置';
        explanation = 'フォークが右へ進むと下側に新しい1本鎖領域が露出します。プライマーゼが新しいRNAプライマーを置き、第2の岡崎フラグメントを逆向きに合成します。';
    } else if (p >= 72 && p < 88) {
        phaseTitle = '第3フラグメント合成＆プライマーの置換';
        explanation = '上側のリーディング鎖は途切れず連続合成中。下側では古いRNAプライマーがDNAに置き換えられ、DNAリガーゼが断片をつなぐ準備をしています。';
    } else if (p >= 88) {
        phaseTitle = 'DNAリガーゼが岡崎フラグメントを結合！';
        explanation = 'DNAリガーゼが岡崎フラグメント同士の切れ目をつなぎ、2本の完全な二本鎖DNA（半保存的複製）が完成に近づきました！';
    }

    return {
        forkPct,
        leadingLengthPct,
        fragments,
        phaseTitle,
        explanation,
        enzymeDescription: ENZYME_DESCRIPTIONS[state.highlight],
    };
}


//# sourceURL=replication-model.ts