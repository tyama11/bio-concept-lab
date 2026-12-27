/** Web Audio API による軽量な操作効果音 */
class SoundManager {
            ctx                      = null;
            muted = false;

           isMuted()          {
        return this.muted;
    }

           toggleMute()          {
        this.muted = !this.muted;
        return this.muted;
    }

            getContext()                      {
        if (this.muted || typeof window === 'undefined') return null;
        if (!this.ctx) {
            const AudioCtx = window.AudioContext ?? (window                                                           ).webkitAudioContext;
            if (!AudioCtx) return null;
            this.ctx = new AudioCtx();
        }
        if (this.ctx.state === 'suspended') {
            void this.ctx.resume();
        }
        return this.ctx;
    }

            playTone(freq        , duration        , type                 = 'sine', gainVal = 0.08, delay = 0)       {
        const ctx = this.getContext();
        if (!ctx) return;
        const now = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + duration + 0.02);
    }

           playClick()       {
        this.playTone(520, 0.06, 'triangle', 0.06);
    }

           playBind()       {
        this.playTone(440, 0.08, 'sine', 0.07, 0);
        this.playTone(660, 0.11, 'sine', 0.07, 0.05);
    }

           playBlocked()       {
        this.playTone(210, 0.14, 'sawtooth', 0.05, 0);
        this.playTone(170, 0.16, 'sawtooth', 0.04, 0.08);
    }

           playSpark()       {
        this.playTone(523.25, 0.08, 'triangle', 0.08, 0);
        this.playTone(659.25, 0.09, 'triangle', 0.08, 0.06);
        this.playTone(783.99, 0.12, 'sine', 0.08, 0.12);
        this.playTone(1046.5, 0.18, 'sine', 0.07, 0.18);
    }

           playStep()       {
        this.playTone(480, 0.07, 'sine', 0.06);
    }
}

export const SOUND = new SoundManager();


//# sourceURL=sound.ts