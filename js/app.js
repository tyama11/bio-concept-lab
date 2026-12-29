import { byId } from './dom.js';
import { SOUND } from './sound.js';
import { LAB_META_LIST,            } from './types.js';
import {
    createInitialProgressMap,
    LAB_STORIES,
                  
} from './story-data.js';
import {
    applyCellPreset,
    CELL_PRESETS,
    createInitialTranscriptionState,
    evaluateTranscription,
                        
                            
} from './transcription-model.js';
import {
    createInitialGametogenesisState,
    GAMETOGENESIS_STAGES,
    getGametogenesisStage,
    getGametogenesisWhatIfMessage,
                      
                            
} from './gametogenesis-model.js';
import {
    computeReplicationSnapshot,
    createInitialReplicationState,
                         
                          
} from './replication-model.js';
import {
    computeActionPotentialSnapshot,
    createInitialActionPotentialState,
    MAX_TIME_MS,
    THRESHOLD_STIMULUS,
                              
} from './action-potential-model.js';
import {
    renderActionPotentialSvg,
    renderGametogenesisSvg,
    renderReplicationSvg,
    renderTranscriptionSvg,
} from './renderers.js';

let activeLab        = 'chromosome-cell-cycle';
let currentEmbedSrc = '';
let trState                     = createInitialTranscriptionState();
let gmState                     = createInitialGametogenesisState();
let repState                   = createInitialReplicationState();
let apState                       = createInitialActionPotentialState();
const progressMap = createInitialProgressMap();
let activeModalMode                               = 'none';

let lastFrameMs = 0;

function isStoryLab(id       )                          {
    return id === 'transcription' || id === 'gametogenesis' || id === 'replication' || id === 'action-potential';
}

/** 現在の操作状態から探究ミッション達成を自動判定し、全3達成時にまとめモーダルを案内 */
function evaluateMissions(labId                   )          {
    const rec = progressMap[labId];
    const prevCount = rec.completedMissions.size;

    if (labId === 'transcription') {
        const ev = evaluateTranscription(trState);
        if (!trState.hasGTF && trState.hasPolII) rec.completedMissions.add('tr-m1');
        if (ev.loopEffective && ev.ratePercent === 100) rec.completedMissions.add('tr-m2');
        if (trState.whatIfNoRegulator && ev.polBound) rec.completedMissions.add('tr-m3');
    } else if (labId === 'gametogenesis') {
        if (gmState.stageIndex >= 4 && gmState.whatIf === 'none') rec.completedMissions.add('gm-m1');
        if (gmState.mode === 'egg' && gmState.stageIndex >= 5 && gmState.whatIf === 'none') rec.completedMissions.add('gm-m2');
        if (gmState.whatIf !== 'none') rec.completedMissions.add('gm-m3');
    } else if (labId === 'replication') {
        if (repState.progress >= 60 && !repState.whatIfBidirectional) rec.completedMissions.add('rep-m1');
        if (repState.progress >= 90 && !repState.whatIfBidirectional) rec.completedMissions.add('rep-m2');
        if (repState.whatIfBidirectional) rec.completedMissions.add('rep-m3');
    } else if (labId === 'action-potential') {
        if (rec.apTestedBelowThreshold && rec.apTestedAboveThreshold) rec.completedMissions.add('ap-m1');
        if (apState.nerveType === 'myelinated') rec.completedMissions.add('ap-m2');
        if (apState.whatIfNoRefractory) rec.completedMissions.add('ap-m3');
    }

    return prevCount < 3 && rec.completedMissions.size === 3;
}

function openStoryModal(mode                     )       {
    if (!isStoryLab(activeLab)) return;
    activeModalMode = mode;
    const story = LAB_STORIES[activeLab];
    const rec = progressMap[activeLab];
    if (mode === 'intro') rec.seenIntro = true;

    const backdrop = byId                ('story-modal-backdrop');
    const card = byId                ('story-modal-card');
    backdrop.hidden = false;

    const missionsHtml = story.missions
        .map((m) => {
            const done = rec.completedMissions.has(m.id);
            return `<li class="mission-item ${done ? 'done' : ''}"><span>${done ? '✅' : '⬜'}</span><span>${m.label}</span></li>`;
        })
        .join('');

    if (mode === 'intro') {
        card.innerHTML = `
          <div class="modal-header">
            <span class="modal-badge">${story.badge}</span>
            <button type="button" class="modal-close" data-modal-action="close" aria-label="閉じる">✕</button>
          </div>
          <h2 id="story-modal-title" class="modal-title">🎯 今日の問い：${story.question}</h2>
          <p class="modal-lead">${story.purpose}</p>
          <div class="modal-box">
            <div class="modal-box-title">🔬 このラボで確かめる3つのミッション（${rec.completedMissions.size} / 3 達成）</div>
            <ul class="mission-list">${missionsHtml}</ul>
            <p class="modal-howto">💡 ${story.howToStart}</p>
          </div>
          <div class="modal-actions">
            <button type="button" class="primary-btn" data-modal-action="close">🔬 実験をはじめる</button>
            <button type="button" class="secondary-btn" data-modal-action="switch-summary">📝 まとめを先に見る</button>
          </div>`;
    } else {
        const allDone = rec.completedMissions.size === 3;
        const takeawaysHtml = story.takeaways
            .map((t, i) => `<li><span class="takeaway-num">${i + 1}</span><span>${t}</span></li>`)
            .join('');
        card.innerHTML = `
          <div class="modal-header">
            <span class="modal-badge ${allDone ? 'done' : ''}">${allDone ? '🎉 全3ミッション達成！' : `${story.badge}・まとめ`}</span>
            <button type="button" class="modal-close" data-modal-action="close" aria-label="閉じる">✕</button>
          </div>
          <h2 id="story-modal-title" class="modal-title">📝 ${story.summaryTitle}</h2>
          <div class="modal-question-recap"><strong>最初の問い：</strong>${story.question}</div>
          <div class="modal-box summary-box">
            <div class="modal-box-title">✅ 実験からわかった3つのポイント</div>
            <ol class="takeaway-list">${takeawaysHtml}</ol>
          </div>
          <div class="modal-why-box">
            <div class="modal-box-title">💡 なぜ実際の生物はこの仕組みなの？</div>
            <p>${story.whyBiologyWorksThisWay}</p>
          </div>
          <div class="modal-actions">
            <button type="button" class="secondary-btn" data-modal-action="close">実験画面に戻る</button>
            <button type="button" class="primary-btn" data-modal-action="next-lab" data-next-lab="${story.nextLabId}">${story.nextLabLabel} →</button>
          </div>`;
    }
}

function closeStoryModal()       {
    activeModalMode = 'none';
    byId                ('story-modal-backdrop').hidden = true;
}

function updateStoryToolbar()       {
    if (!isStoryLab(activeLab)) return;
    const rec = progressMap[activeLab];
    const count = rec.completedMissions.size;
    const summaryBtn = byId                   ('open-summary-btn');
    summaryBtn.textContent = count === 3 ? '🎉 まとめを見る (3/3)' : `📝 まとめ (${count}/3)`;
    summaryBtn.classList.toggle('all-done', count === 3);
}

function stopAllAnimations()       {
    trState.isPlaying = false;
    gmState.isPlaying = false;
    repState.isPlaying = false;
    apState.isPlaying = false;
}

function renderStage()       {
    const stageEl = byId                ('svg-stage');
    if (activeLab === 'transcription') {
        stageEl.innerHTML = renderTranscriptionSvg(trState);
    } else if (activeLab === 'gametogenesis') {
        stageEl.innerHTML = renderGametogenesisSvg(gmState);
    } else if (activeLab === 'replication') {
        stageEl.innerHTML = renderReplicationSvg(repState);
    } else {
        stageEl.innerHTML = renderActionPotentialSvg(apState);
    }
}

function renderHeader()       {
    const meta = LAB_META_LIST.find((m) => m.id === activeLab) ?? LAB_META_LIST[0] ;
    byId('lab-title').textContent = `${meta.icon} ${meta.title}`;
    byId('lab-subtitle').textContent = meta.subtitle;

    document.querySelectorAll                   ('.lab-tab').forEach((btn) => {
        const isCurrent = btn.dataset.lab === activeLab;
        btn.classList.toggle('active', isCurrent);
        btn.setAttribute('aria-selected', String(isCurrent));
    });
}

function renderControlPanel()       {
    const panel = byId                ('control-panel');

    if (activeLab === 'transcription') {
        const ev = evaluateTranscription(trState);
        panel.innerHTML = `
          <div class="panel-section">
            <div class="section-label">① 分子を組み立ててみよう（クリックでON/OFF）</div>
            <div class="toggle-grid">
              <button type="button" class="toggle-btn ${trState.hasGTF ? 'on' : ''}" data-action="tr-gtf">
                <span class="toggle-dot"></span><span>① 基本転写因子</span>
              </button>
              <button type="button" class="toggle-btn ${trState.hasPolII ? 'on' : ''}" data-action="tr-pol">
                <span class="toggle-dot"></span><span>② RNAポリメラーゼ</span>
              </button>
              <button type="button" class="toggle-btn ${trState.hasActivator ? 'on' : ''}" data-action="tr-act">
                <span class="toggle-dot"></span><span>③ 転写調節因子</span>
              </button>
              <button type="button" class="toggle-btn ${trState.isDnaLooped ? 'on' : ''}" data-action="tr-loop">
                <span class="toggle-dot"></span><span>④ DNAを屈曲させる</span>
              </button>
            </div>
            <div class="action-row">
              <button type="button" class="primary-btn" data-action="tr-play">${trState.isPlaying ? '⏸ 停止' : '▶ 転写を再生'}</button>
              <button type="button" class="secondary-btn" data-action="tr-reset">↺ リセット</button>
            </div>
          </div>

          <div class="panel-section">
            <div class="section-label">② 細胞分化プリセット＆思考実験</div>
            <div class="preset-list">
              ${CELL_PRESETS.map(
                  (p) => `
                <button type="button" class="preset-btn ${trState.cellPreset === p.id && !trState.whatIfNoRegulator ? 'active' : ''}" data-action="tr-preset" data-preset="${p.id}">
                  ${p.label}
                </button>`,
              ).join('')}
              <button type="button" class="whatif-btn ${trState.whatIfNoRegulator ? 'active' : ''}" data-action="tr-whatif">
                🧪 もし基本転写因子だけで100%転写できたら？
              </button>
            </div>
          </div>

          <div class="info-card ${trState.whatIfNoRegulator ? 'level-whatif' : `level-${ev.level}`}">
            <div class="info-title">${ev.headline}</div>
            <p class="info-body">${ev.explanation}</p>
            <div class="info-tip">💡 ${ev.tip}</div>
          </div>`;
        return;
    }

    if (activeLab === 'gametogenesis') {
        const st = getGametogenesisStage(gmState.stageIndex);
        const isSperm = gmState.mode === 'sperm';
        const whatIfMsg = getGametogenesisWhatIfMessage(gmState.whatIf);
        const pillLabels = ['始原生殖', '原細胞', '一次母細胞', '1分裂中', '1分裂完', '2分裂完', '完成'];
        panel.innerHTML = `
          <div class="panel-section">
            <div class="section-label">① 精子形成と卵形成を切り替え</div>
            <div class="segmented-row">
              <button type="button" class="seg-btn ${isSperm && gmState.whatIf === 'none' ? 'active' : ''}" data-action="gm-mode" data-mode="sperm">♂ 精子形成（均等・4個）</button>
              <button type="button" class="seg-btn ${!isSperm && gmState.whatIf === 'none' ? 'active' : ''}" data-action="gm-mode" data-mode="egg">♀ 卵形成（不等・1個＋極体）</button>
            </div>
          </div>

          <div class="panel-section">
            <div class="section-label">② 時期・再生コントロール（Step ${gmState.stageIndex + 1} / ${GAMETOGENESIS_STAGES.length}）</div>
            <div class="phase-pill-row" role="group" aria-label="時期ジャンプ">
              ${pillLabels
                  .map(
                      (lbl, idx) => `
                <button type="button" class="phase-pill ${gmState.stageIndex === idx && gmState.whatIf === 'none' ? 'active' : ''}" data-action="gm-jump" data-stage="${idx}">${lbl}</button>`,
                  )
                  .join('')}
            </div>
            <input type="range" id="gm-slider" class="range-input" min="0" max="${GAMETOGENESIS_STAGES.length - 1}" step="0.02" value="${gmState.progress.toFixed(2)}" aria-label="生殖細胞形成のタイムライン"/>
            <div class="transport-bar">
              <button type="button" class="mini-ctrl-btn" data-action="gm-prev" title="前の時期 (←)">⏮</button>
              <button type="button" class="mini-ctrl-btn" data-action="gm-step-back" title="少し戻す">◀</button>
              <button type="button" class="primary-btn compact-play" data-action="gm-play" title="再生/停止 (Space)">${gmState.isPlaying ? '⏸ 停止' : '▶ 再生'}</button>
              <button type="button" class="mini-ctrl-btn" data-action="gm-step-fwd" title="少し進める">▶</button>
              <button type="button" class="mini-ctrl-btn" data-action="gm-next" title="次の時期 (→)">⏭</button>
              <button type="button" class="mini-ctrl-btn" data-action="gm-reset" title="最初に戻す">↺</button>
            </div>
            <div class="speed-loop-row">
              <button type="button" class="chip-btn ${gmState.loop ? 'active' : ''}" data-action="gm-loop" aria-pressed="${gmState.loop}">🔁 ループ</button>
              <label class="speed-select-wrap">速度
                <select id="gm-speed" class="speed-select" aria-label="再生速度">
                  <option value="0.5" ${gmState.speed === 0.5 ? 'selected' : ''}>0.5x</option>
                  <option value="1" ${gmState.speed === 1 ? 'selected' : ''}>1.0x</option>
                  <option value="2" ${gmState.speed === 2 ? 'selected' : ''}>2.0x</option>
                </select>
              </label>
              <button type="button" class="chip-btn accent-chip" data-action="gm-shuffle">🎲 並びシャッフル</button>
            </div>
          </div>

          <div class="panel-section">
            <div class="section-label">③ 思考実験（もし実際と違ったら？）</div>
            <div class="segmented-row">
              <button type="button" class="whatif-btn ${gmState.whatIf === 'equal-egg' ? 'active' : ''}" data-action="gm-whatif" data-whatif="equal-egg">
                🧪 卵も均等分裂？
              </button>
              <button type="button" class="whatif-btn ${gmState.whatIf === 'no-meiosis' ? 'active' : ''}" data-action="gm-whatif" data-whatif="no-meiosis">
                🧪 2nのまま受精？
              </button>
            </div>
          </div>

          <div class="info-card ${whatIfMsg ? 'level-whatif' : ''}">
            ${whatIfMsg ? '' : `<div class="info-meta">${st.divisionType}</div>`}
            <div class="info-title">${whatIfMsg ? whatIfMsg.title : isSperm ? st.spermName : st.eggName}</div>
            <p class="info-body">${whatIfMsg ? whatIfMsg.body : isSperm ? st.spermSummary : st.eggSummary}</p>
            <div class="info-tip">💡 ${whatIfMsg ? whatIfMsg.tip : st.keyPoint}</div>
            <div class="kbd-hint">⌨️ <kbd>Space</kbd> 再生/停止 ・ <kbd>←</kbd> <kbd>→</kbd> 時期移動</div>
          </div>`;
        return;
    }

    if (activeLab === 'replication') {
        const snap = computeReplicationSnapshot(repState);
        const enzymes                                                    = [
            { id: 'all', label: 'すべて' },
            { id: 'helicase', label: 'ヘリカーゼ' },
            { id: 'primase', label: 'RNAプライマー' },
            { id: 'polymerase', label: 'DNAポリメラーゼ' },
            { id: 'ligase', label: 'DNAリガーゼ' },
        ];
        panel.innerHTML = `
          <div class="panel-section">
            <div class="section-label">① 複製フォークを進める（進行度 ${Math.round(repState.progress)}%）</div>
            <input type="range" id="rep-slider" class="range-input" min="0" max="100" step="1" value="${Math.round(repState.progress)}" aria-label="DNA複製の進行度"/>
            <div class="action-row">
              <button type="button" class="primary-btn" data-action="rep-play">${repState.isPlaying ? '⏸ 停止' : '▶ 再生'}</button>
              <button type="button" class="secondary-btn" data-action="rep-reset">↺ リセット</button>
            </div>
            <div class="speed-loop-row">
              <button type="button" class="chip-btn ${repState.loop ? 'active' : ''}" data-action="rep-loop" aria-pressed="${repState.loop}">🔁 ループ</button>
              <label class="speed-select-wrap">速度
                <select id="rep-speed" class="speed-select" aria-label="再生速度">
                  <option value="0.5" ${repState.speed === 0.5 ? 'selected' : ''}>0.5x</option>
                  <option value="1" ${repState.speed === 1 ? 'selected' : ''}>1.0x</option>
                  <option value="2" ${repState.speed === 2 ? 'selected' : ''}>2.0x</option>
                </select>
              </label>
            </div>
          </div>

          <div class="panel-section">
            <div class="section-label">② 注目する働きをハイライト＆思考実験</div>
            <div class="chip-grid">
              ${enzymes
                  .map(
                      (e) => `
                <button type="button" class="chip-btn ${repState.highlight === e.id ? 'active' : ''}" data-action="rep-hl" data-hl="${e.id}">${e.label}</button>`,
                  )
                  .join('')}
            </div>
            <button type="button" class="whatif-btn ${repState.whatIfBidirectional ? 'active' : ''}" data-action="rep-whatif">
              🧪 もし 3'→5' 方向にも伸ばせたら？（なぜ岡崎フラグメントが必要？）
            </button>
          </div>

          <div class="info-card ${repState.whatIfBidirectional ? 'level-whatif' : ''}">
            <div class="info-title">${snap.phaseTitle}</div>
            <p class="info-body">${snap.explanation}</p>
            <div class="info-tip">💡 ${snap.enzymeDescription}</div>
          </div>`;
        return;
    }

    // action-potential
    const snap = computeActionPotentialSnapshot(apState);
    panel.innerHTML = `
      <div class="panel-section">
        <div class="section-label">① 刺激の強さ（閾値 = ${THRESHOLD_STIMULUS}）</div>
        <div class="slider-header">
          <span>強さ：<strong>${apState.stimulusStrength}</strong></span>
          <span class="badge ${apState.stimulusStrength >= THRESHOLD_STIMULUS ? 'ok' : 'warn'}">${apState.stimulusStrength >= THRESHOLD_STIMULUS ? '閾値以上（発火！）' : '閾値未満（不発）'}</span>
        </div>
        <input type="range" id="ap-stim-slider" class="range-input" min="10" max="100" step="5" value="${apState.stimulusStrength}" aria-label="刺激の強さ"/>
        <div class="action-row">
          <button type="button" class="primary-btn" data-action="ap-trigger">⚡ 刺激を与える！</button>
          <button type="button" class="secondary-btn" data-action="ap-play">${apState.isPlaying ? '⏸ 停止' : '▶ 続きを再生'}</button>
        </div>
        <div class="speed-loop-row">
          <button type="button" class="chip-btn ${apState.loop ? 'active' : ''}" data-action="ap-loop" aria-pressed="${apState.loop}">🔁 ループ</button>
          <label class="speed-select-wrap">速度
            <select id="ap-speed" class="speed-select" aria-label="再生速度">
              <option value="0.5" ${apState.speed === 0.5 ? 'selected' : ''}>0.5x</option>
              <option value="1" ${apState.speed === 1 ? 'selected' : ''}>1.0x</option>
              <option value="2" ${apState.speed === 2 ? 'selected' : ''}>2.0x</option>
            </select>
          </label>
        </div>
      </div>

      <div class="panel-section">
        <div class="section-label">② 時間（${apState.timeMs.toFixed(1)} ms）・神経タイプ・思考実験</div>
        <input type="range" id="ap-time-slider" class="range-input" min="0" max="${MAX_TIME_MS}" step="0.1" value="${apState.timeMs.toFixed(1)}" aria-label="経過時間"/>
        <div class="segmented-row">
          <button type="button" class="seg-btn ${apState.nerveType === 'unmyelinated' ? 'active' : ''}" data-action="ap-nerve" data-nerve="unmyelinated">無髄神経（通常）</button>
          <button type="button" class="seg-btn ${apState.nerveType === 'myelinated' ? 'active' : ''}" data-action="ap-nerve" data-nerve="myelinated">有髄神経（跳躍伝導）</button>
        </div>
        <button type="button" class="whatif-btn ${apState.whatIfNoRefractory ? 'active' : ''}" data-action="ap-whatif">
          🧪 もし「不応期」がなかったら？（逆流を体験！）
        </button>
      </div>

      <div class="info-card ${apState.whatIfNoRefractory ? 'level-whatif' : ''}">
        <div class="info-title">${snap.phaseLabel}</div>
        <p class="info-body">${snap.explanation}</p>
        <div class="info-tip">💡 刺激を「35（閾値未満）」と「40 / 100（閾値以上）」で比べると「全か無かの法則」も体感できるよ！</div>
      </div>`;
}

function renderAll()       {
    renderHeader();
    const meta = LAB_META_LIST.find((m) => m.id === activeLab) ?? LAB_META_LIST[0] ;
    const workspaceEl = byId             ('workspace-main');
    const embedStageEl = byId             ('embed-stage');
    const embedFrameEl = byId                   ('embed-frame');

    if (meta.embedSrc) {
        workspaceEl.hidden = true;
        embedStageEl.hidden = false;
        embedFrameEl.title = meta.title;
        if (currentEmbedSrc !== meta.embedSrc) {
            currentEmbedSrc = meta.embedSrc;
            embedFrameEl.src = meta.embedSrc;
        }
        return;
    }

    workspaceEl.hidden = false;
    embedStageEl.hidden = true;
    renderStage();
    renderControlPanel();
    if (isStoryLab(activeLab)) {
        const justFinishedAll = evaluateMissions(activeLab);
        updateStoryToolbar();
        if (justFinishedAll && activeModalMode === 'none') {
            SOUND.playSpark();
            openStoryModal('summary');
        }
    }
}

function handlePanelClick(event            )       {
    const target = (event.target                      )?.closest                   ('button[data-action]');
    if (!target) return;
    const action = target.dataset.action;

    if (action === 'tr-gtf') {
        trState.hasGTF = !trState.hasGTF;
        trState.cellPreset = 'custom';
        trState.mrnaProgress = 0;
        SOUND.playBind();
    } else if (action === 'tr-pol') {
        trState.hasPolII = !trState.hasPolII;
        trState.cellPreset = 'custom';
        trState.mrnaProgress = 0;
        if (trState.hasPolII && !trState.hasGTF) SOUND.playBlocked();
        else SOUND.playBind();
    } else if (action === 'tr-act') {
        trState.hasActivator = !trState.hasActivator;
        trState.cellPreset = 'custom';
        SOUND.playBind();
    } else if (action === 'tr-loop') {
        trState.isDnaLooped = !trState.isDnaLooped;
        trState.cellPreset = 'custom';
        const ev = evaluateTranscription(trState);
        if (ev.loopEffective) SOUND.playSpark();
        else SOUND.playClick();
    } else if (action === 'tr-whatif') {
        trState.whatIfNoRegulator = !trState.whatIfNoRegulator;
        if (trState.whatIfNoRegulator) {
            trState.hasGTF = true;
            trState.hasPolII = true;
            trState.hasActivator = false;
            trState.isDnaLooped = false;
            SOUND.playBlocked();
        } else {
            SOUND.playClick();
        }
    } else if (action === 'tr-play') {
        const ev = evaluateTranscription(trState);
        if (ev.level === 'none') {
            SOUND.playBlocked();
            return;
        }
        trState.isPlaying = !trState.isPlaying;
        if (trState.isPlaying && trState.mrnaProgress >= 100) trState.mrnaProgress = 0;
        SOUND.playClick();
    } else if (action === 'tr-reset') {
        trState = createInitialTranscriptionState();
        SOUND.playClick();
    } else if (action === 'tr-preset') {
        const presetId = (target.dataset.preset ?? 'custom')                  ;
        trState = applyCellPreset(trState, presetId);
        const ev = evaluateTranscription(trState);
        if (ev.level === 'high') SOUND.playSpark();
        else if (ev.level === 'none') SOUND.playBlocked();
        else SOUND.playClick();
    } else if (action === 'gm-mode') {
        gmState.mode = target.dataset.mode === 'egg' ? 'egg' : 'sperm';
        gmState.whatIf = 'none';
        SOUND.playClick();
    } else if (action === 'gm-jump') {
        gmState.isPlaying = false;
        gmState.whatIf = 'none';
        const nextStage = Number(target.dataset.stage ?? '0');
        gmState.stageIndex = nextStage;
        gmState.targetProgress = nextStage;
        SOUND.playStep();
    } else if (action === 'gm-step-back') {
        gmState.isPlaying = false;
        gmState.targetProgress = null;
        gmState.whatIf = 'none';
        gmState.progress = Math.max(0, gmState.progress - 0.18);
        gmState.stageIndex = Math.round(gmState.progress);
        SOUND.playClick();
    } else if (action === 'gm-step-fwd') {
        gmState.isPlaying = false;
        gmState.targetProgress = null;
        gmState.whatIf = 'none';
        gmState.progress = Math.min(GAMETOGENESIS_STAGES.length - 1, gmState.progress + 0.18);
        gmState.stageIndex = Math.round(gmState.progress);
        SOUND.playClick();
    } else if (action === 'gm-reset') {
        gmState.isPlaying = false;
        gmState.targetProgress = null;
        gmState.whatIf = 'none';
        gmState.progress = 0;
        gmState.stageIndex = 0;
        SOUND.playClick();
    } else if (action === 'gm-loop') {
        gmState.loop = !gmState.loop;
        SOUND.playClick();
    } else if (action === 'gm-prev') {
        gmState.isPlaying = false;
        gmState.whatIf = 'none';
        const target = Math.max(0, Math.round(gmState.progress) - 1);
        gmState.stageIndex = target;
        gmState.targetProgress = target;
        SOUND.playStep();
    } else if (action === 'gm-next') {
        gmState.isPlaying = false;
        gmState.whatIf = 'none';
        const target = Math.min(GAMETOGENESIS_STAGES.length - 1, Math.round(gmState.progress) + 1);
        gmState.stageIndex = target;
        gmState.targetProgress = target;
        SOUND.playStep();
    } else if (action === 'gm-play') {
        gmState.whatIf = 'none';
        gmState.targetProgress = null;
        gmState.isPlaying = !gmState.isPlaying;
        if (gmState.isPlaying && gmState.progress >= GAMETOGENESIS_STAGES.length - 1) {
            gmState.progress = 0;
            gmState.stageIndex = 0;
        }
        SOUND.playClick();
    } else if (action === 'gm-shuffle') {
        gmState.whatIf = 'none';
        gmState.assortmentPattern = gmState.assortmentPattern === 0 ? 1 : 0;
        SOUND.playBind();
    } else if (action === 'gm-whatif') {
        const next = (target.dataset.whatif ?? 'none')                ;
        gmState.isPlaying = false;
        gmState.whatIf = gmState.whatIf === next ? 'none' : next;
        SOUND.playBlocked();
    } else if (action === 'rep-play') {
        repState.isPlaying = !repState.isPlaying;
        if (repState.isPlaying && repState.progress >= 100) repState.progress = 0;
        SOUND.playClick();
    } else if (action === 'rep-loop') {
        repState.loop = !repState.loop;
        SOUND.playClick();
    } else if (action === 'rep-reset') {
        repState.isPlaying = false;
        repState.progress = 0;
        repState.whatIfBidirectional = false;
        SOUND.playClick();
    } else if (action === 'rep-hl') {
        repState.highlight = (target.dataset.hl ?? 'all')                   ;
        SOUND.playClick();
    } else if (action === 'rep-whatif') {
        repState.whatIfBidirectional = !repState.whatIfBidirectional;
        if (repState.whatIfBidirectional && repState.progress < 35) repState.progress = 55;
        SOUND.playBlocked();
    } else if (action === 'ap-trigger') {
        apState.timeMs = 0.2;
        apState.isPlaying = true;
        apState.hasTriggered = true;
        if (apState.stimulusStrength >= THRESHOLD_STIMULUS) {
            progressMap['action-potential'].apTestedAboveThreshold = true;
            SOUND.playSpark();
        } else {
            progressMap['action-potential'].apTestedBelowThreshold = true;
            SOUND.playBlocked();
        }
    } else if (action === 'ap-play') {
        apState.isPlaying = !apState.isPlaying;
        if (apState.isPlaying && apState.timeMs >= MAX_TIME_MS) apState.timeMs = 0;
        SOUND.playClick();
    } else if (action === 'ap-loop') {
        apState.loop = !apState.loop;
        SOUND.playClick();
    } else if (action === 'ap-nerve') {
        apState.nerveType = target.dataset.nerve === 'myelinated' ? 'myelinated' : 'unmyelinated';
        SOUND.playClick();
    } else if (action === 'ap-whatif') {
        apState.whatIfNoRefractory = !apState.whatIfNoRefractory;
        if (apState.whatIfNoRefractory) {
            apState.stimulusStrength = Math.max(apState.stimulusStrength, 65);
            apState.timeMs = 0.2;
            apState.isPlaying = true;
            SOUND.playBlocked();
        } else {
            SOUND.playClick();
        }
    }

    renderAll();
}

function handlePanelInput(event       )       {
    const input = event.target                           ;
    if (!input) return;

    if (input.id === 'gm-slider') {
        gmState.isPlaying = false;
        gmState.targetProgress = null;
        gmState.whatIf = 'none';
        gmState.progress = Number(input.value);
        const nextStage = Math.round(gmState.progress);
        const changedStage = nextStage !== gmState.stageIndex;
        gmState.stageIndex = nextStage;
        renderStage();
        if (changedStage) {
            renderControlPanel();
            const justFinished = evaluateMissions('gametogenesis');
            updateStoryToolbar();
            if (justFinished && activeModalMode === 'none') {
                SOUND.playSpark();
                openStoryModal('summary');
            }
        }
    } else if (input.id === 'rep-slider') {
        repState.isPlaying = false;
        repState.progress = Number(input.value);
        renderStage();
        const label = document.querySelector('#control-panel .section-label');
        if (label) label.textContent = `① 複製フォークを進める（進行度 ${Math.round(repState.progress)}%）`;
        const snap = computeReplicationSnapshot(repState);
        const titleEl = document.querySelector('#control-panel .info-title');
        const bodyEl = document.querySelector('#control-panel .info-body');
        if (titleEl) titleEl.textContent = snap.phaseTitle;
        if (bodyEl) bodyEl.textContent = snap.explanation;
        const justFinished = evaluateMissions('replication');
        updateStoryToolbar();
        if (justFinished && activeModalMode === 'none') {
            SOUND.playSpark();
            openStoryModal('summary');
        }
    } else if (input.id === 'ap-stim-slider') {
        apState.stimulusStrength = Number(input.value);
        renderAll();
    } else if (input.id === 'ap-time-slider') {
        apState.isPlaying = false;
        apState.timeMs = Number(input.value);
        renderAll();
    }
}

function handlePanelChange(event       )       {
    const sel = event.target                            ;
    if (!sel) return;
    const raw = Number(sel.value);
    const speed              = raw === 0.5 ? 0.5 : raw === 2 ? 2 : 1;
    if (sel.id === 'gm-speed') {
        gmState.speed = speed;
        SOUND.playClick();
    } else if (sel.id === 'rep-speed') {
        repState.speed = speed;
        SOUND.playClick();
    } else if (sel.id === 'ap-speed') {
        apState.speed = speed;
        SOUND.playClick();
    }
}

function tick(nowMs        )       {
    const dt = lastFrameMs === 0 ? 0.016 : Math.min(0.08, (nowMs - lastFrameMs) / 1000);
    lastFrameMs = nowMs;

    if (activeLab === 'transcription') {
        let dirty = false;
        const targetLoop = trState.isDnaLooped ? 1 : 0;
        if (Math.abs(trState.loopProgress - targetLoop) > 0.005) {
            const step = 1.9 * dt;
            trState.loopProgress =
                trState.loopProgress < targetLoop
                    ? Math.min(1, trState.loopProgress + step)
                    : Math.max(0, trState.loopProgress - step);
            dirty = true;
        } else if (trState.loopProgress !== targetLoop) {
            trState.loopProgress = targetLoop;
            dirty = true;
        }

        if (trState.isPlaying) {
            const ev = evaluateTranscription(trState);
            if (ev.level === 'none') {
                trState.isPlaying = false;
            } else {
                const speed = ev.level === 'high' ? 42 : 11;
                trState.mrnaProgress += speed * dt;
                if (trState.mrnaProgress >= 100) trState.mrnaProgress = 0;
                dirty = true;
            }
        }
        if (dirty) renderStage();
    } else if (activeLab === 'gametogenesis') {
        let dirty = false;
        if (gmState.isPlaying) {
            gmState.progress += 0.52 * gmState.speed * dt;
            if (gmState.progress >= GAMETOGENESIS_STAGES.length - 1) {
                if (gmState.loop) {
                    gmState.progress = 0;
                } else {
                    gmState.progress = GAMETOGENESIS_STAGES.length - 1;
                    gmState.isPlaying = false;
                }
            }
            dirty = true;
        } else if (gmState.targetProgress !== null) {
            const diff = gmState.targetProgress - gmState.progress;
            const step = 1.65 * dt;
            if (Math.abs(diff) <= step) {
                gmState.progress = gmState.targetProgress;
                gmState.targetProgress = null;
            } else {
                gmState.progress += Math.sign(diff) * step;
            }
            dirty = true;
        }
        if (dirty) {
            const rounded = Math.round(gmState.progress);
            const stageChanged = rounded !== gmState.stageIndex;
            gmState.stageIndex = rounded;
            renderStage();
            const slider = document.getElementById('gm-slider')                           ;
            if (slider) slider.value = gmState.progress.toFixed(2);
            if (stageChanged || (!gmState.isPlaying && gmState.targetProgress === null)) {
                renderControlPanel();
                const justFinished = evaluateMissions('gametogenesis');
                updateStoryToolbar();
                if (justFinished && activeModalMode === 'none') {
                    SOUND.playSpark();
                    openStoryModal('summary');
                }
            }
        }
    } else if (activeLab === 'replication' && repState.isPlaying) {
        repState.progress += 18 * repState.speed * dt;
        if (repState.progress >= 100) {
            if (repState.loop) {
                repState.progress = 0;
            } else {
                repState.progress = 100;
                repState.isPlaying = false;
                renderAll();
            }
        } else {
            renderStage();
            const slider = document.getElementById('rep-slider')                           ;
            if (slider) slider.value = String(Math.round(repState.progress));
        }
    } else if (activeLab === 'action-potential' && apState.isPlaying) {
        apState.timeMs += 2.2 * apState.speed * dt;
        if (apState.timeMs >= MAX_TIME_MS) {
            if (apState.loop) {
                apState.timeMs = 0;
            } else {
                apState.timeMs = MAX_TIME_MS;
                apState.isPlaying = false;
                renderAll();
            }
        } else {
            renderStage();
            const slider = document.getElementById('ap-time-slider')                           ;
            if (slider) slider.value = apState.timeMs.toFixed(1);
        }
    }

    window.requestAnimationFrame(tick);
}

function switchLab(nextLab       )       {
    if (nextLab === activeLab) return;
    stopAllAnimations();
    closeStoryModal();
    activeLab = nextLab;
    SOUND.playClick();
    renderAll();
    if (isStoryLab(activeLab) && !progressMap[activeLab].seenIntro) {
        openStoryModal('intro');
    }
}

function init()       {
    const tabContainer = byId                ('lab-tabs');
    tabContainer.innerHTML = LAB_META_LIST.map(
        (lab) => `
      <button type="button" class="lab-tab ${lab.id === activeLab ? 'active' : ''}" data-lab="${lab.id}" role="tab" aria-selected="${lab.id === activeLab}">
        <span class="tab-icon">${lab.icon}</span>
        <span>${lab.shortTitle}</span>
      </button>`,
    ).join('');

    tabContainer.addEventListener('click', (e) => {
        const btn = (e.target                      )?.closest                   ('.lab-tab');
        if (!btn) return;
        const nextLab = btn.dataset.lab                     ;
        if (nextLab) switchLab(nextLab);
    });

    const muteBtn = byId                   ('sound-toggle');
    muteBtn.addEventListener('click', () => {
        const muted = SOUND.toggleMute();
        muteBtn.textContent = muted ? '🔇 音OFF' : '🔊 音ON';
        muteBtn.setAttribute('aria-pressed', String(!muted));
        if (!muted) SOUND.playClick();
    });

    byId                   ('open-intro-btn').addEventListener('click', () => {
        SOUND.playClick();
        openStoryModal('intro');
    });

    byId                   ('open-summary-btn').addEventListener('click', () => {
        SOUND.playClick();
        openStoryModal('summary');
    });

    const backdrop = byId                ('story-modal-backdrop');
    backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) {
            closeStoryModal();
            return;
        }
        const btn = (e.target                      )?.closest                   ('[data-modal-action]');
        if (!btn) return;
        const modalAction = btn.dataset.modalAction;
        if (modalAction === 'close') {
            SOUND.playClick();
            closeStoryModal();
        } else if (modalAction === 'switch-summary') {
            SOUND.playClick();
            openStoryModal('summary');
        } else if (modalAction === 'next-lab') {
            const nextLab = btn.dataset.nextLab                     ;
            if (nextLab) switchLab(nextLab);
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && activeModalMode !== 'none') {
            closeStoryModal();
            return;
        }
        if (activeModalMode !== 'none') return;
        const tag = (e.target                      )?.tagName;
        if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

        if (e.code === 'Space' && isStoryLab(activeLab)) {
            e.preventDefault();
            if (activeLab === 'gametogenesis') {
                gmState.whatIf = 'none';
                gmState.targetProgress = null;
                gmState.isPlaying = !gmState.isPlaying;
            } else if (activeLab === 'replication') {
                repState.isPlaying = !repState.isPlaying;
            } else if (activeLab === 'action-potential') {
                apState.isPlaying = !apState.isPlaying;
            } else if (activeLab === 'transcription') {
                const ev = evaluateTranscription(trState);
                if (ev.level !== 'none') trState.isPlaying = !trState.isPlaying;
            }
            SOUND.playClick();
            renderAll();
        } else if (activeLab === 'gametogenesis' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
            e.preventDefault();
            gmState.isPlaying = false;
            gmState.whatIf = 'none';
            const delta = e.key === 'ArrowRight' ? 1 : -1;
            const target = Math.max(0, Math.min(GAMETOGENESIS_STAGES.length - 1, Math.round(gmState.progress) + delta));
            gmState.stageIndex = target;
            gmState.targetProgress = target;
            SOUND.playStep();
            renderAll();
        }
    });

    const panel = byId                ('control-panel');
    panel.addEventListener('click', handlePanelClick);
    panel.addEventListener('input', handlePanelInput);
    panel.addEventListener('change', handlePanelChange);

    renderAll();
    if (isStoryLab(activeLab)) {
        openStoryModal('intro');
    }
    window.requestAnimationFrame(tick);
}

init();


//# sourceURL=app.ts