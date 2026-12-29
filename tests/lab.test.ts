import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { LAB_META_LIST } from '../src/types.ts';

import {
    applyCellPreset,
    createInitialTranscriptionState,
    evaluateTranscription,
} from '../src/transcription-model.ts';
import {
    GAMETOGENESIS_STAGES,
    getAssortmentAlleles,
    getGametogenesisStage,
} from '../src/gametogenesis-model.ts';
import {
    computeReplicationSnapshot,
    createInitialReplicationState,
} from '../src/replication-model.ts';
import {
    computeActionPotentialSnapshot,
    computeVoltageMv,
    createInitialActionPotentialState,
    PEAK_MV,
    RESTING_MV,
    THRESHOLD_STIMULUS,
} from '../src/action-potential-model.ts';
import {
    renderActionPotentialSvg,
    renderGametogenesisSvg,
    renderReplicationSvg,
    renderTranscriptionSvg,
} from '../src/renderers.ts';

const rootDir = dirname(dirname(fileURLToPath(import.meta.url)));

test('転写調節：基本転写因子なしではRNAポリメラーゼが結合できず転写量0%', () => {
    const state = {
        ...createInitialTranscriptionState(),
        hasGTF: false,
        hasPolII: true,
        hasActivator: true,
        isDnaLooped: true,
    };
    const ev = evaluateTranscription(state);
    assert.equal(ev.polBound, false);
    assert.equal(ev.level, 'none');
    assert.equal(ev.ratePercent, 0);
});

test('転写調節：基本転写因子＋RNAポリメラーゼのみでは基底レベル(10%)、エンハンサー＋ループで100%', () => {
    const basal = {
        ...createInitialTranscriptionState(),
        hasGTF: true,
        hasPolII: true,
    };
    assert.equal(evaluateTranscription(basal).level, 'basal');
    assert.equal(evaluateTranscription(basal).ratePercent, 10);

    const liver = applyCellPreset(createInitialTranscriptionState(), 'liver');
    assert.equal(evaluateTranscription(liver).level, 'high');
    assert.equal(evaluateTranscription(liver).ratePercent, 100);
});

test('生殖細胞形成：始原生殖細胞(2n,2C)→一次母細胞(2n,4C)→第一分裂後(n,2C)→第二分裂後(n,1C)', () => {
    assert.equal(GAMETOGENESIS_STAGES.length, 7);
    const s0 = getGametogenesisStage(0);
    const s2 = getGametogenesisStage(2);
    const s4 = getGametogenesisStage(4);
    const s5 = getGametogenesisStage(5);

    assert.equal(s0.ploidy, '2n');
    assert.equal(s0.dnaAmountC, 2);
    assert.equal(s2.ploidy, '2n');
    assert.equal(s2.dnaAmountC, 4);
    assert.equal(s4.ploidy, 'n');
    assert.equal(s4.dnaAmountC, 2);
    assert.equal(s5.ploidy, 'n');
    assert.equal(s5.dnaAmountC, 1);

    const p0 = getAssortmentAlleles(0);
    const p1 = getAssortmentAlleles(1);
    assert.notEqual(p0.leftSmall, p1.leftSmall);
});

test('DNA複製フォーク：進行に応じてリーディング鎖と3つの岡崎フラグメントが生成・結合される', () => {
    const early = computeReplicationSnapshot({ ...createInitialReplicationState(), progress: 20 });
    const mid = computeReplicationSnapshot({ ...createInitialReplicationState(), progress: 60 });
    const late = computeReplicationSnapshot({ ...createInitialReplicationState(), progress: 95 });

    assert.equal(early.fragments.length, 1);
    assert.equal(mid.fragments.length, 2);
    assert.equal(late.fragments.length, 3);
    assert.equal(late.fragments[0]?.ligated, true);
    assert.ok(late.leadingLengthPct > early.leadingLengthPct);
});

test('活動電位：全か無かの法則（閾値未満は不発、閾値以上は強度に関わらず+30mV）と有髄跳躍伝導', () => {
    const belowPeak = computeVoltageMv(THRESHOLD_STIMULUS - 5, 2.1);
    const atThreshPeak = computeVoltageMv(THRESHOLD_STIMULUS, 2.1);
    const strongPeak = computeVoltageMv(100, 2.1);

    assert.ok(belowPeak < -55, `閾値未満は-55mV未満のはず: ${belowPeak}`);
    assert.equal(atThreshPeak, PEAK_MV);
    assert.equal(strongPeak, PEAK_MV);
    assert.equal(computeVoltageMv(80, 0), RESTING_MV);

    // 同じ時刻で有髄神経の方が遠くの区画まで興奮が到達する
    const unmyel = computeActionPotentialSnapshot({
        ...createInitialActionPotentialState(),
        stimulusStrength: 80,
        timeMs: 3.0,
        nerveType: 'unmyelinated',
    });
    const myel = computeActionPotentialSnapshot({
        ...createInitialActionPotentialState(),
        stimulusStrength: 80,
        timeMs: 3.0,
        nerveType: 'myelinated',
    });
    const furthestUnmyel = unmyel.segments.findLastIndex((s) => s !== 'resting');
    const furthestMyel = myel.segments.findLastIndex((s) => s !== 'resting');
    assert.ok(furthestMyel > furthestUnmyel);
});

test('SVGレンダラー：4つのラボすべてと各思考実験モードが有効なSVG文字列を出力する', () => {
    assert.ok(renderTranscriptionSvg(createInitialTranscriptionState()).includes('<svg'));
    assert.ok(
        renderTranscriptionSvg({
            ...createInitialTranscriptionState(),
            hasGTF: true,
            hasPolII: true,
            whatIfNoRegulator: true,
        }).includes('仮想実験'),
    );
    assert.ok(
        renderGametogenesisSvg({
            mode: 'egg',
            stageIndex: 4,
            progress: 3.5,
            targetProgress: null,
            assortmentPattern: 1,
            whatIf: 'equal-egg',
            isPlaying: false,
            loop: true,
            speed: 1,
        }).includes('均等分裂'),
    );
    assert.ok(
        renderGametogenesisSvg({
            mode: 'sperm',
            stageIndex: 4,
            progress: 4.5,
            targetProgress: null,
            assortmentPattern: 0,
            whatIf: 'no-meiosis',
            isPlaying: false,
            loop: true,
            speed: 1,
        }).includes('4n'),
    );
    assert.ok(
        renderReplicationSvg({
            ...createInitialReplicationState(),
            progress: 60,
            whatIfBidirectional: true,
        }).includes('仮想'),
    );
    assert.ok(
        renderActionPotentialSvg({
            ...createInitialActionPotentialState(),
            timeMs: 3.0,
            whatIfNoRefractory: true,
        }).includes('不応期なし'),
    );
});

test('高校生物範囲ガード：大学レベル・範囲外用語が画面表示コードに含まれないこと', () => {
    const srcFiles = [
        'src/transcription-model.ts',
        'src/gametogenesis-model.ts',
        'src/replication-model.ts',
        'src/action-potential-model.ts',
        'src/story-data.ts',
        'src/renderers.ts',
        'src/app.ts',
    ];
    const forbiddenTerms = [
        'TATAボックス',
        'RNAポリメラーゼⅡ',
        '姉妹染色分体',
        'プライマーゼ',
        '不活性化',
        '電位依存性',
        '基底レベル',
        '還元分裂',
        'ニック',
    ];
    for (const file of srcFiles) {
        const content = readFileSync(join(rootDir, file), 'utf8');
        for (const term of forbiddenTerms) {
            assert.equal(
                content.includes(term),
                false,
                `${file} に高校生物範囲外の用語「${term}」が含まれています`,
            );
        }
    }
});

test('DOM ID整合性＆キャッシュバスティング(?v=)一致テスト', () => {
    const html = readFileSync(join(rootDir, 'index.html'), 'utf8');
    const appTs = readFileSync(join(rootDir, 'src/app.ts'), 'utf8');

    const byIdCalls = [...appTs.matchAll(/byId(?:<[^>]+>)?\(\s*['"]([^'"]+)['"]\s*\)/g)].map((m) => m[1]!);
    assert.ok(byIdCalls.length > 0);
    for (const id of byIdCalls) {
        assert.ok(
            html.includes(`id="${id}"`),
            `src/app.ts で参照している #${id} が index.html に存在しません`,
        );
    }

    const cssVer = html.match(/href="css\/styles\.css\?v=([^"]+)"/)?.[1];
    const jsVer = html.match(/src="js\/app\.js\?v=([^"]+)"/)?.[1];
    assert.ok(cssVer && jsVer, 'CSS と JS にキャッシュバスティング ?v= が付与されていること');
    assert.equal(cssVer, jsVer, 'CSS と JS の ?v= バージョンが一致すること');
});

test('統合ラボ（細胞周期と染色体・メセルソンとスタール）のエントリHTMLが存在すること', () => {
    const embeddedLabs = LAB_META_LIST.filter((lab) => lab.embedSrc);
    assert.equal(embeddedLabs.length, 2);
    for (const lab of embeddedLabs) {
        const fullPath = join(rootDir, lab.embedSrc!);
        assert.ok(existsSync(fullPath), `${lab.embedSrc} がリポジトリ内に存在しません`);
    }
});
