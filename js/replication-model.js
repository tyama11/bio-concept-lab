                                                                                       

                                  
                        
                                                                
                                                     
                                                     
                                                      
 

                                   
                                          
                               
                                                                     
                       
                  
                       
 

                                      
                             
                                      
                                                   
                                
                                 
                                       
 

export const ENZYME_DESCRIPTIONS                                  = {
    all: 'すべての働きを表示中：二本鎖がほどけ、リーディング鎖は連続合成、ラギング鎖は岡崎フラグメントとして不連続に合成されます。',
    helicase: 'ヘリカーゼ：二本鎖DNAの塩基対の水素結合を切り、複製フォークを押し広げて1本鎖にほどきます。',
    primase: 'RNAプライマー：DNAポリメラーゼはゼロから合成を始められないため、短いRNA（プライマー）が足場として結合します。ラギング鎖では何度も必要！',
    polymerase: 'DNAポリメラーゼ：必ず新生鎖の「5\' → 3\' 方向」にしかヌクレオチドをつなげません！この制約こそがラギング鎖が不連続になる理由です。',
    ligase: 'DNAリガーゼ：RNAプライマーがDNAに置き換わったあと、隣り合う岡崎フラグメント同士の切れ目をつなぎ合わせます。',
};

export function createInitialReplicationState()                   {
    return {
        progress: 15,
        highlight: 'all',
        whatIfBidirectional: false,
        isPlaying: false,
        loop: true,
        speed: 1,
    };
}

/** 進行度 (0〜100) から、複製フォーク位置・リーディング鎖長・岡崎フラグメント配列を算出 */
export function computeReplicationSnapshot(state                  )                      {
    const p = Math.max(0, Math.min(100, state.progress));
    const forkPct = Math.min(96, 12 + p * 0.84);
    const leadingLengthPct = Math.max(0, forkPct - 10);

    // 思考実験モード：もし3'→5'方向にも伸ばせたら、両鎖とも単純な連続合成になる！
    if (state.whatIfBidirectional) {
        return {
            forkPct,
            leadingLengthPct,
            fragments: [],
            phaseTitle: '⚠️ 思考実験：もし 3\'→5\' 方向にも伸ばせたら？',
            explanation: 'もしDNAポリメラーゼが両方向に伸ばせるなら、下側の鎖も右向きに1本で連続合成でき、岡崎フラグメントもDNAリガーゼも不要になります！',
            enzymeDescription: 'なぜ実際は不連続なの？ → 二本鎖DNAは互いに逆向き（逆平行）なのに、実際のDNAポリメラーゼは「5\'→3\'方向」にしか伸長できないため、片方は後ろ向きに少しずつ合成するしかないんだ！',
        };
    }

    const fragments                    = [];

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
        phaseTitle = 'フォークが開くたびに新しいRNAプライマーが結合';
        explanation = 'フォークが右へ進むと下側に新しい1本鎖領域が現れます。新しいRNAプライマーを足場にして、第2の岡崎フラグメントを逆向きに合成します。';
    } else if (p >= 72 && p < 88) {
        phaseTitle = '第3フラグメント合成＆プライマーの置換';
        explanation = '上側のリーディング鎖は途切れず連続合成中。下側では古いRNAプライマーがDNAに置き換えられ、DNAリガーゼが断片をつなぐ準備をしています。';
    } else if (p >= 88) {
        phaseTitle = 'DNAリガーゼが岡崎フラグメントを結合！';
        explanation = 'DNAリガーゼが岡崎フラグメント同士の切れ目をつなぎ、2本の同じ二本鎖DNA（半保存的複製）が完成に近づきました！';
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