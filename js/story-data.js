                                        

                                   
                        
                           
 

                           
                                                                                   
                           
                              
                             
                                
                                                                                       
                                  
                                                          
                                            
                              
                                  
 

export const LAB_STORIES                                      = {
    transcription: {
        labId: 'transcription',
        badge: '4. 遺伝子の発現調節（生物）',
        question: 'なぜ真核生物の転写には「基本転写因子」と「転写調節因子」の両方が必要なの？',
        purpose:
            'DNAからmRNAをつくる「転写」は一見シンプルですが、真核生物では多くのタンパク質が関わります。分子を1つずつON/OFFしたり「もし調節因子が不要だったら？」を試したりして、細胞分化を支える仕組みを突き止めましょう。',
        howToStart: '右パネルの①〜④の分子ボタンを順番にONにしたり、細胞プリセットや「🧪 思考実験」を切り替えて観察しよう！',
        missions: [
            { id: 'tr-m1', label: '基本転写因子なしでRNAポリメラーゼをONにし、結合できないことを確認' },
            { id: 'tr-m2', label: '①〜④をすべて揃えて「転写量 100%（盛んに転写！）」を達成' },
            { id: 'tr-m3', label: '「🧪 もし基本転写因子だけで100%転写できたら？」を体験' },
        ],
        summaryTitle: '真核生物の転写調節でわかったこと',
        takeaways: [
            '真核生物のRNAポリメラーゼは単独ではプロモーターに結合できず、先に「基本転写因子」が結合して足場をつくる。',
            '遠く離れた「エンハンサー」に「転写調節因子」が結合し、DNAが屈曲してプロモーター側へ近づくことで転写が強く促進される。',
            '体のすべての細胞は同じDNAと基本転写因子をもつが、細胞ごとに「転写調節因子」の種類が異なるため、働く遺伝子が変わる（細胞分化）。',
        ],
        whyBiologyWorksThisWay:
            'もし全細胞に共通の「基本転写因子」だけで100%転写できてしまうと、目の水晶体や神経細胞でも肝臓のタンパク質が作られてしまい、細胞の役割分担ができなくなります。2段階のスイッチだからこそ、精巧な細胞分化が成り立つのです。',
        nextLabId: 'gametogenesis',
        nextLabLabel: '次へ：5. 🥚 生殖細胞形成',
    },
    gametogenesis: {
        labId: 'gametogenesis',
        badge: '5. 生殖と発生・減数分裂（生物）',
        question: '始原生殖細胞から精子と卵ができるまで、染色体・DNA量・細胞の大きさはどう変わるの？',
        purpose:
            '始原生殖細胞から精原細胞・卵原細胞を経て、減数分裂で精子（4個）や卵（1個＋極体3個）ができる流れは混乱しやすい単元です。ステップを進めながら核相・DNA量グラフと「もし不等分裂しなかったら？」を確かめましょう。',
        howToStart: '「♂ 精子形成 / ♀ 卵形成」を切り替えながらステップを進め、DNA量グラフや「🧪 思考実験」を動かしてみよう！',
        missions: [
            { id: 'gm-m1', label: 'Step 5（減数第一分裂完了）まで進め、核相が 2n → n に半減する瞬間を確認' },
            { id: 'gm-m2', label: '「♀ 卵形成」でStep 6〜7まで進め、卵1個＋極体3個の不等分裂を確認' },
            { id: 'gm-m3', label: '「🧪 思考実験（卵も均等分裂 / 2nのまま受精）」のどちらかを体験' },
        ],
        summaryTitle: '生殖細胞形成と減数分裂でわかったこと',
        takeaways: [
            '始原生殖細胞はまず「体細胞分裂」で精原細胞・卵原細胞に増え、一次母細胞のS期でDNAが複製されて相対DNA量が 2C → 4C になる。',
            '減数第一分裂で相同染色体が分離して核相が 2n → n（DNA量 4C → 2C）に半減し、減数第二分裂で染色分体が分離して DNA量が 2C → C になる。',
            '精子は均等分裂で4個つくって受精の確率を高め、卵は不等分裂で3個の極体を捨てて1個の卵に栄養（卵黄）を集中させている。',
        ],
        whyBiologyWorksThisWay:
            '減数分裂で染色体数を半分（2n→n）にしておかないと受精のたびに染色体が倍増（4n→8n…）してしまい、卵が均等分裂をしてしまうと発生に必要な栄養が 1/4 に不足してしまいます。',
        nextLabId: 'action-potential',
        nextLabLabel: '次へ：6. ⚡ 活動電位・伝導',
    },
    replication: {
        labId: 'replication',
        badge: '3. DNAの複製（生物）',
        question: 'なぜDNA複製では、片方だけ「岡崎フラグメント」というブツ切れの作り方をするの？',
        purpose:
            '二本鎖DNAをほどいてコピーするとき、上側の鎖は一気に連続合成されるのに、下側の鎖は短い断片を後ろ向きにつくってつなぎ合わせます。複製フォークを動かして、この一見回りくどい仕組みの理由を解き明かしましょう。',
        howToStart: 'スライダーまたは「▶ 複製を再生」でフォークを進め、さらに「🧪 もし3\'→5\'方向にも伸ばせたら？」と比べてみよう！',
        missions: [
            { id: 'rep-m1', label: '進行度を 60% 以上にして、リーディング鎖と岡崎フラグメントの向きを比較' },
            { id: 'rep-m2', label: '進行度を 90% 以上にして、DNAリガーゼが切れ目をつなぐ様子を確認' },
            { id: 'rep-m3', label: '「🧪 もし 3\'→5\' 方向にも伸ばせたら？」を体験' },
        ],
        summaryTitle: 'DNA複製フォークでわかったこと',
        takeaways: [
            'DNAの2本鎖は互いに逆向き（逆平行）だが、DNAポリメラーゼは新生鎖を必ず「5\' → 3\'」方向にしか伸長できない。',
            'そのため、複製フォークの進行方向と同じ向きの「リーディング鎖」は連続合成され、逆向きの「ラギング鎖」はRNAプライマーを足場に短い「岡崎フラグメント」として不連続合成される。',
            '最後にDNAリガーゼが岡崎フラグメント同士の切れ目をつなぎ、2本の同じ二本鎖DNA（半保存的複製）が完成する。',
        ],
        whyBiologyWorksThisWay:
            'もしDNAポリメラーゼが両方向に伸ばせるなら岡崎フラグメントは不要ですが、実際の酵素は 5\'→3\' 方向にしかつなげない制約があります。逆向きの鎖を少しずつ後ろ向きに縫うことで、2本鎖を同時に素早く複製しているのです。',
        nextLabId: 'transcription',
        nextLabLabel: '次へ：4. 🧬 転写調節ラボ',
    },
    'action-potential': {
        labId: 'action-potential',
        badge: '6. 生物の環境応答・神経（生物）',
        question: '活動電位はどうやって発生し、なぜ後ろに逆流せず一方向へ素早く伝わるの？',
        purpose:
            '神経繊維を伝わる電気信号（興奮）は、Na⁺チャネルとK⁺チャネルの絶妙なタイミングの開閉で生み出されます。刺激の強さや神経の種類を変えたり、「不応期なし」を試したりして、正確な情報伝達の秘密を確かめましょう。',
        howToStart: '刺激の強さを変えて「⚡ 刺激を与える！」を押し、有髄/無髄の比較や「🧪 不応期なし」も試してみよう！',
        missions: [
            { id: 'ap-m1', label: '閾値未満（35以下）と閾値以上（40以上）の両方で刺激し「全か無かの法則」を確認' },
            { id: 'ap-m2', label: '「有髄神経（跳躍伝導）」に切り替えて、伝導速度の違いを観察' },
            { id: 'ap-m3', label: '「🧪 もし『不応期』がなかったら？」を体験し、逆流する様子を確認' },
        ],
        summaryTitle: '活動電位と興奮の伝導でわかったこと',
        takeaways: [
            '刺激が閾値を超えるとNa⁺チャネルが開いてNa⁺が細胞内へ流入し、膜電位が -70 mV → +30 mV に逆転（活動電位）。刺激が閾値以上なら大きさは常に一定（全か無かの法則）。',
            '続いてK⁺チャネルが開いてK⁺が流出し静止電位に戻る。興奮直後はすぐには再興奮しない「不応期」があるため、興奮は後ろへ逆流せず一方向へ伝導する。',
            '有髄神経では髄鞘のすき間（ランビエ絞輪）を飛び越える「跳躍伝導」により、無髄神経よりもはるかに速く興奮が伝わる。',
        ],
        whyBiologyWorksThisWay:
            'もし「不応期」がないと、隣に伝わった興奮がすぐ後ろの区画を再び興奮させてしまい、信号が軸索上を左右に往復し続けてしまいます。不応期があるからこそ、脳や筋肉へ正しい向きに1回ずつ信号が届くのです。',
        nextLabId: 'chromosome-cell-cycle',
        nextLabLabel: '最初へ：1. 🔬 細胞周期と染色体',
    },
};

                                    
                       
                                   
                                    
                                    
 

export function createInitialProgressMap()                                               {
    return {
        transcription: { seenIntro: false, completedMissions: new Set(), apTestedBelowThreshold: false, apTestedAboveThreshold: false },
        gametogenesis: { seenIntro: false, completedMissions: new Set(), apTestedBelowThreshold: false, apTestedAboveThreshold: false },
        replication: { seenIntro: false, completedMissions: new Set(), apTestedBelowThreshold: false, apTestedAboveThreshold: false },
        'action-potential': { seenIntro: false, completedMissions: new Set(), apTestedBelowThreshold: false, apTestedAboveThreshold: false },
    };
}


//# sourceURL=story-data.ts