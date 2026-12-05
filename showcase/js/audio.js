/*!
 * Beijian Bridge Showcase — Procedural Ambient Mountain Creek & Guqin Soundscape
 * Zero external audio files: synthesizes gentle flowing mountain brook, soft valley breeze,
 * and sparse meditative Chinese pentatonic plucked tones via Web Audio API.
 */
(function (global) {
  'use strict';

  function AmbientAudio() {
    this.ctx = null;
    this.master = null;
    this.enabled = false;
    this.chimeTimer = null;
  }

  AmbientAudio.prototype.init = function () {
    if (this.ctx) return;
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return;
    var ctx = new AC();
    this.ctx = ctx;

    var master = ctx.createGain();
    master.gain.value = 0.0;
    master.connect(ctx.destination);
    this.master = master;

    // 1. Pink-ish filtered noise for mountain creek babbling
    var bufLen = ctx.sampleRate * 3;
    var noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    var data = noiseBuf.getChannelData(0);
    var b0 = 0, b1 = 0, b2 = 0;
    for (var i = 0; i < bufLen; i++) {
      var w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.950 * b2 + w * 0.048;
      data[i] = (b0 + b1 + b2 + w * 0.015) * 1.4;
    }

    var creekSrc = ctx.createBufferSource();
    creekSrc.buffer = noiseBuf;
    creekSrc.loop = true;

    var bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 620;
    bp.Q.value = 0.65;

    var lfo = ctx.createOscillator();
    var lfoGain = ctx.createGain();
    lfo.frequency.value = 0.22;
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(bp.frequency);
    lfo.start();

    var creekGain = ctx.createGain();
    creekGain.gain.value = 0.26;
    creekSrc.connect(bp);
    bp.connect(creekGain);
    creekGain.connect(master);
    creekSrc.start();

    // 2. Soft low breeze layer
    var windSrc = ctx.createBufferSource();
    windSrc.buffer = noiseBuf;
    windSrc.loop = true;
    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 260;
    var windGain = ctx.createGain();
    windGain.gain.value = 0.18;
    windSrc.connect(lp);
    lp.connect(windGain);
    windGain.connect(master);
    windSrc.start();
  };

  AmbientAudio.prototype.playPentatonicNote = function () {
    if (!this.ctx || !this.enabled) return;
    var ctx = this.ctx;
    var now = ctx.currentTime;
    // D major pentatonic guqin-like harmonic pitches (D3, E3, F#3, A3, B3, D4, E4, A4)
    var notes = [146.83, 164.81, 185.00, 220.00, 246.94, 293.66, 329.63, 440.00];
    var freq = notes[Math.floor(Math.random() * notes.length)];

    var osc = ctx.createOscillator();
    var osc2 = ctx.createOscillator();
    osc.type = 'triangle';
    osc2.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2.0, now);

    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(240, now + 3.4);

    var env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.085, now + 0.035);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 4.2);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(env);
    env.connect(this.master);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + 4.3);
    osc2.stop(now + 4.3);
  };

  AmbientAudio.prototype.toggle = function () {
    this.init();
    if (!this.ctx) return false;
    if (this.ctx.state === 'suspended') this.ctx.resume();

    this.enabled = !this.enabled;
    var now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(this.enabled ? 0.55 : 0.0, now + 0.8);

    var self = this;
    if (this.enabled) {
      this.playPentatonicNote();
      if (!this.chimeTimer) {
        this.chimeTimer = setInterval(function () {
          if (self.enabled && Math.random() < 0.72) self.playPentatonicNote();
        }, 4200);
      }
    }
    return this.enabled;
  };

  global.ShowcaseAudio = AmbientAudio;
})(window);
