/* ==========================================================================
   VECTOR DRIFT — Procedural Web Audio Synthesizer (Zero External Audio Files)
   ========================================================================== */

class SoundFX {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.lastShotAt = 0;
    }

    unlock() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                this.ctx = new AudioCtx();
            }
        }
        if (this.ctx && this.ctx.state === "suspended") {
            this.ctx.resume().catch(() => {});
        }
    }

    toggleMute() {
        this.muted = !this.muted;
        return this.muted;
    }

    _tone({ type = "triangle", freq = 440, endFreq = null, duration = 0.09, gain = 0.08, delay = 0 }) {
        if (this.muted || !this.ctx) return;
        const now = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq !== null) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), now + duration);
        }
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(gain, now + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + duration + 0.02);
    }

    shoot() {
        const now = performance.now();
        if (now - this.lastShotAt < 45) return;
        this.lastShotAt = now;
        this._tone({ type: "sawtooth", freq: 680 + Math.random() * 140, endFreq: 180, duration: 0.065, gain: 0.035 });
    }

    hit(isCrit = false) {
        if (isCrit) {
            this._tone({ type: "square", freq: 920, endFreq: 420, duration: 0.08, gain: 0.05 });
        } else {
            this._tone({ type: "triangle", freq: 260 + Math.random() * 80, endFreq: 110, duration: 0.045, gain: 0.03 });
        }
    }

    kill(isBig = false) {
        if (isBig) {
            this._tone({ type: "sawtooth", freq: 180, endFreq: 38, duration: 0.35, gain: 0.11 });
            this._tone({ type: "triangle", freq: 110, endFreq: 30, duration: 0.42, gain: 0.1, delay: 0.03 });
        } else {
            this._tone({ type: "triangle", freq: 310, endFreq: 75, duration: 0.11, gain: 0.055 });
        }
    }

    dash() {
        this._tone({ type: "sine", freq: 260, endFreq: 880, duration: 0.11, gain: 0.06 });
        this._tone({ type: "triangle", freq: 520, endFreq: 140, duration: 0.14, gain: 0.045, delay: 0.04 });
    }

    xp() {
        this._tone({ type: "sine", freq: 720 + Math.random() * 180, endFreq: 1180, duration: 0.06, gain: 0.032 });
    }

    playerHurt() {
        this._tone({ type: "sawtooth", freq: 165, endFreq: 52, duration: 0.24, gain: 0.11 });
    }

    levelUp() {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((n, i) => {
            this._tone({ type: "triangle", freq: n, duration: 0.18, gain: 0.07, delay: i * 0.065 });
        });
    }

    bossAlert() {
        this._tone({ type: "sawtooth", freq: 95, endFreq: 72, duration: 0.55, gain: 0.11 });
        this._tone({ type: "sawtooth", freq: 118, endFreq: 82, duration: 0.55, gain: 0.09, delay: 0.35 });
    }

    emp() {
        this._tone({ type: "sine", freq: 980, endFreq: 48, duration: 0.5, gain: 0.11 });
    }

    lightning() {
        this._tone({ type: "square", freq: 1200, endFreq: 260, duration: 0.06, gain: 0.03 });
    }
}

window.SoundFX = SoundFX;
