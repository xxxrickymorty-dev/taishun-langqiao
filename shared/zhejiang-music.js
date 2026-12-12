/*!
 * Beijian Bridge — Southern Zhejiang Instrumental Music & Real-Time Audio Engine (V8)
 * Zero external audio files / zero CDN dependencies (pure Web Audio API):
 *   1. 'caicha'  : 《采茶舞曲》（泰顺东溪民乐 · 默认）— G-Pentatonic Dizi Bamboo Flute + Guzheng + Yangqin
 *   2. 'duiniao' : 《对鸟》（温州非遗民谣 · 纯音乐）— Call-and-Response Left Dizi / Right Pipa-Guzheng
 *   3. 'yuzhou'  : 《渔舟唱晚》（江南丝竹 · 纯音乐）— Serene D-Pentatonic Guzheng Arpeggios + Warm Xiao
 *   4. 'custom'  : Local desktop audio file playback (MP3/WAV/OGG/FLAC) with 27-band & 8-band live EQ
 * Also powers Portal Start Page scroll-driven filter/melody dynamics & chapter pentatonic glissandos!
 * Exposes window.ZhejiangMusic and window.ShowcaseAudio.
 */
(function (global) {
  'use strict';

  /* Exact Beijian Bridge 8 structural anchors (matching showcase/js/bridge.js, WATER_Y = 0) */
  var ARCH_NODES = [
    { x: -14.50, y:  5.88, z: 0.0, label: '西岸牛头' },
    { x:  -9.48, y:  8.86, z: 0.0, label: '西五节骑搭' },
    { x:  -6.73, y:  9.90, z: 0.0, label: '西斜苗别压' },
    { x:  -4.74, y: 10.68, z: 0.0, label: '西平苗叠压' },
    { x:   4.74, y: 10.68, z: 0.0, label: '东平苗叠压' },
    { x:   6.73, y:  9.90, z: 0.0, label: '东斜苗别压' },
    { x:   9.48, y:  8.86, z: 0.0, label: '东五节骑搭' },
    { x:  14.50, y:  5.88, z: 0.0, label: '东岸牛头' }
  ];

  var TRACK_META = {
    caicha:  { title: '《采茶舞曲》', sub: '泰顺东溪民乐 · 默认', bpm: 98,  scale: [62, 64, 67, 69, 71, 74, 76, 79, 81, 83, 86] },
    duiniao: { title: '《对鸟》',     sub: '温州非遗民谣 · 纯音乐', bpm: 92,  scale: [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86] },
    yuzhou:  { title: '《渔舟唱晚》', sub: '江南丝竹 · 纯音乐',     bpm: 72,  scale: [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86] },
    custom:  { title: '本地音频',     sub: '实时频谱驱动',          bpm: 96,  scale: [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86] }
  };

  /* D Major diatonic & pentatonic pitches for interactive Dingbu piano & Arch strumming */
  var D_MAJOR_SCALE = [
    50, 52, 54, 55, 57, 59, 61,
    62, 64, 66, 67, 69, 71, 73,
    74, 76, 78, 79, 81, 83, 85,
    86, 88, 90, 91, 93, 95
  ];
  var D_PENTATONIC = [50, 52, 54, 57, 59, 62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86];

  /* Helper: compile concise [step, midi, durSteps, vel, voice, pan] arrays into step map */
  function compileScore(totalSteps, events) {
    var map = new Array(totalSteps);
    for (var i = 0; i < totalSteps; i++) map[i] = [];
    for (var k = 0; k < events.length; k++) {
      var e = events[k];
      var s = ((e[0] | 0) % totalSteps + totalSteps) % totalSteps;
      map[s].push({ midi: e[1], dur: e[2], vel: e[3], voice: e[4], pan: e[5] || 0 });
    }
    return { total: totalSteps, map: map };
  }

  /* ============================================================================
   * 1. 《采茶舞曲》 (Taishun Dongxi Folk Instrumental — G Major Pentatonic, 128 sixteenth steps)
   *    G4=67, A4=69, B4=71, D5=74, E5=76, G5=79, A5=81; Bass G2=43, D3=50, E3=52, A2=45
   * ============================================================================ */
  function buildCaichaScore() {
    var ev = [];
    // Warm flowing Guzheng / Bass arpeggio ground (every 8 steps = 2 beats)
    var bassLine = [43, 50, 43, 50,  45, 50, 43, 43,  52, 50, 45, 50,  43, 50, 43, 43];
    var arpChords = [
      [55, 59, 62, 67], [50, 57, 62, 69], [55, 59, 62, 67], [50, 57, 62, 67],
      [57, 62, 64, 69], [50, 57, 62, 69], [55, 59, 62, 67], [55, 59, 62, 67],
      [52, 59, 64, 67], [50, 57, 62, 69], [57, 62, 64, 69], [50, 57, 62, 69],
      [55, 59, 62, 67], [50, 57, 62, 69], [55, 59, 62, 67], [55, 59, 62, 67]
    ];
    for (var b = 0; b < 16; b++) {
      var st = b * 8;
      ev.push([st, bassLine[b], 7.2, 0.78, 0, -0.15]);
      // Gentle swaying tea-picking Guzheng broken chord
      var ch = arpChords[b];
      ev.push([st,     ch[0], 3.5, 0.56, 2, -0.35]);
      ev.push([st + 2, ch[1], 3.0, 0.48, 2, -0.15]);
      ev.push([st + 4, ch[2], 3.2, 0.54, 2,  0.18]);
      ev.push([st + 6, ch[3], 2.5, 0.46, 2,  0.35]);
    }

    // Iconic graceful Dizi Bamboo Flute & Yangqin theme of 《采茶舞曲》 (1 = G5=79, 2 = A5=81, 3 = B5=83, 5 = D5=74, 6 = E5=76)
    var mel = [
      // Phrase A1: "溪水清清溪水长，溪水两岸好呀么好风光"
      [ 0, 74, 2, 0.80], [ 2, 76, 2, 0.78], [ 4, 79, 3, 0.86], [ 7, 81, 1, 0.76],
      [ 8, 79, 2, 0.84], [10, 76, 2, 0.80], [12, 74, 4, 0.78],
      [16, 76, 2, 0.82], [18, 79, 2, 0.85], [20, 81, 2, 0.88], [22, 79, 2, 0.82],
      [24, 76, 2, 0.78], [26, 74, 2, 0.76], [28, 71, 4, 0.74],
      // Phrase A2: "哥哥呀你上茶山，妹妹呀你采茶忙"
      [32, 69, 2, 0.78], [34, 71, 2, 0.80], [36, 74, 2, 0.84], [38, 76, 2, 0.86],
      [40, 79, 3, 0.90], [43, 76, 1, 0.78], [44, 74, 4, 0.80],
      [48, 76, 2, 0.82], [50, 74, 2, 0.80], [52, 71, 2, 0.78], [54, 69, 2, 0.76],
      [56, 67, 6, 0.82], [62, 69, 2, 0.72],
      // Phrase B1: Lively tea-picking dance leap ("插秧插得喜洋洋，采茶采得心花放")
      [64, 79, 2, 0.88], [66, 79, 1, 0.78], [67, 81, 1, 0.80], [68, 83, 2, 0.92], [70, 81, 2, 0.84],
      [72, 79, 2, 0.86], [74, 76, 2, 0.80], [76, 74, 4, 0.82],
      [80, 81, 2, 0.88], [82, 79, 2, 0.84], [84, 76, 2, 0.82], [86, 74, 2, 0.80],
      [88, 76, 3, 0.85], [91, 79, 1, 0.80], [92, 74, 4, 0.80],
      // Phrase B2: Sparkling return to Taishun creek valley cadence
      [96, 74, 2, 0.82], [98, 76, 2, 0.84], [100, 79, 2, 0.88], [102, 81, 2, 0.90],
      [104, 83, 3, 0.92], [107, 81, 1, 0.82], [108, 79, 2, 0.86], [110, 76, 2, 0.82],
      [112, 74, 2, 0.80], [114, 76, 2, 0.82], [116, 79, 2, 0.86], [118, 74, 2, 0.80],
      [120, 67, 7, 0.86]
    ];
    for (var m = 0; m < mel.length; m++) {
      var n = mel[m];
      // Lead Bamboo Dizi (voice 1) + delicate octave shimmer on key phrase peaks (voice 3)
      ev.push([n[0], n[1], n[2], n[3], 1, 0.12]);
      if (n[2] >= 3 || n[1] >= 81) {
        ev.push([n[0], n[1], n[2] + 1.5, n[3] * 0.55, 3, -0.25]);
      }
    }
    return compileScore(128, ev);
  }

  /* ============================================================================
   * 2. 《对鸟》 (Wenzhou Intangible Cultural Heritage Folk Instrumental — Call & Response, 128 steps)
   *    D Major Pentatonic: D=62/74, E=64/76, F#=66/78, A=69/81, B=71/83
   * ============================================================================ */
  function buildDuiniaoScore() {
    var ev = [];
    // Steady folk drum-plucked bass (alternating left/right banks!)
    var bass = [50, 57, 50, 57,  52, 57, 50, 50,  54, 57, 52, 57,  50, 57, 50, 50];
    for (var b = 0; b < 16; b++) {
      var st = b * 8;
      var panSide = (b % 2 === 0) ? -0.35 : 0.35;
      ev.push([st, bass[b], 6.5, 0.76, 0, panSide]);
      ev.push([st + 4, bass[b] + 12, 3.2, 0.45, 2, -panSide]);
    }

    // Authentic playful Wenzhou Question (Left Dizi, voice 1) & Answer (Right Guzheng/Pipa, voice 3)
    var phrases = [
      // Q1 (Left): "呒啥鸟儿飞过青又青？"
      [ 0, 74, 2, 0.84, 1, -0.48], [ 2, 76, 2, 0.82, 1, -0.45], [ 4, 78, 2, 0.88, 1, -0.42], [ 6, 81, 2, 0.90, 1, -0.42],
      [ 8, 78, 2, 0.84, 1, -0.45], [10, 76, 2, 0.80, 1, -0.45], [12, 74, 3, 0.78, 1, -0.48],
      // A1 (Right): "翡翠鸟儿飞过青又青！"
      [16, 81, 2, 0.88, 3,  0.48], [18, 78, 2, 0.84, 3,  0.45], [20, 76, 2, 0.82, 3,  0.42], [22, 74, 2, 0.84, 3,  0.42],
      [24, 71, 2, 0.80, 3,  0.45], [26, 74, 2, 0.84, 3,  0.45], [28, 74, 3, 0.82, 3,  0.48],
      // Q2 (Left): Rising playful bird-call leap
      [32, 76, 2, 0.84, 1, -0.46], [34, 78, 2, 0.86, 1, -0.44], [36, 81, 3, 0.92, 1, -0.42], [39, 83, 1, 0.82, 1, -0.42],
      [40, 81, 2, 0.86, 1, -0.44], [42, 78, 2, 0.82, 1, -0.46], [44, 76, 3, 0.80, 1, -0.46],
      // A2 (Right): Sparkling terraced reply
      [48, 83, 2, 0.90, 3,  0.46], [50, 81, 2, 0.86, 3,  0.44], [52, 78, 2, 0.84, 3,  0.42], [54, 76, 2, 0.82, 3,  0.42],
      [56, 74, 2, 0.84, 3,  0.44], [58, 76, 2, 0.80, 3,  0.46], [60, 74, 4, 0.86, 3,  0.46],
      // B1: Duet playful bird-chirp interplay (both banks alternating every 4 steps!)
      [64, 81, 1, 0.86, 1, -0.45], [65, 83, 1, 0.84, 1, -0.45], [66, 81, 2, 0.88, 1, -0.45],
      [68, 78, 1, 0.84, 3,  0.45], [69, 81, 1, 0.86, 3,  0.45], [70, 78, 2, 0.86, 3,  0.45],
      [72, 76, 2, 0.84, 1, -0.42], [74, 78, 2, 0.86, 1, -0.42], [76, 81, 4, 0.90, 3,  0.42],
      [80, 86, 2, 0.92, 1, -0.35], [82, 83, 2, 0.86, 1, -0.35], [84, 81, 2, 0.84, 3,  0.35], [86, 78, 2, 0.82, 3,  0.35],
      [88, 76, 2, 0.82, 1, -0.25], [90, 78, 2, 0.84, 3,  0.25], [92, 74, 4, 0.86, 2,  0.00],
      // B2: Harmonious unison finale across the creek
      [96, 74, 2, 0.84, 1, -0.32], [98, 76, 2, 0.84, 3,  0.32], [100, 78, 2, 0.88, 1, -0.28], [102, 81, 2, 0.90, 3,  0.28],
      [104, 83, 3, 0.92, 1, -0.20], [107, 81, 1, 0.82, 3,  0.20], [108, 78, 2, 0.86, 1, -0.18], [110, 76, 2, 0.84, 3,  0.18],
      [112, 74, 2, 0.84, 1, -0.12], [114, 71, 2, 0.80, 3,  0.12], [116, 69, 2, 0.80, 1, -0.08], [118, 71, 2, 0.82, 3,  0.08],
      [120, 74, 7, 0.90, 1,  0.00], [120, 62, 7, 0.72, 3,  0.00]
    ];
    for (var i = 0; i < phrases.length; i++) ev.push(phrases[i]);
    return compileScore(128, ev);
  }

  /* ============================================================================
   * 3. 《渔舟唱晚》 (Jiangnan Silk & Bamboo Guzheng + Warm Xiao — D Pentatonic, 128 steps)
   * ============================================================================ */
  function buildYuzhouScore() {
    var ev = [];
    // Serene low Guzheng resonant drones
    var drones = [50, 57, 45, 50,  47, 54, 45, 50,  50, 57, 50, 57,  45, 50, 50, 50];
    for (var b = 0; b < 16; b++) {
      ev.push([b * 8, drones[b], 7.8, 0.74, 0, -0.1]);
    }

    // Poetic evening boat melody (Warm Xiao voice 1 + shimmering Guzheng water ripples voice 2 & 3)
    var mel = [
      // Section A: Slow expansive sunset over the river
      [ 0, 74, 4, 0.76, 1, -0.15], [ 4, 76, 2, 0.74, 1, -0.10], [ 6, 74, 2, 0.72, 1, -0.05],
      [ 8, 71, 4, 0.76, 1,  0.05], [12, 69, 4, 0.74, 1,  0.10],
      [16, 66, 3, 0.74, 1,  0.15], [19, 69, 1, 0.70, 1,  0.10], [20, 71, 2, 0.76, 1,  0.05], [22, 69, 2, 0.72, 1,  0.00],
      [24, 62, 6, 0.78, 1, -0.08], [30, 66, 2, 0.68, 2,  0.22],
      // Rising lyrical phrase
      [32, 69, 3, 0.78, 1, -0.12], [35, 71, 1, 0.74, 1, -0.10], [36, 74, 4, 0.82, 1,  0.00],
      [40, 76, 2, 0.80, 1,  0.10], [42, 78, 2, 0.82, 1,  0.15], [44, 74, 4, 0.78, 1,  0.05],
      [48, 71, 2, 0.76, 1, -0.05], [50, 69, 2, 0.74, 1, -0.10], [52, 66, 2, 0.72, 1, -0.15], [54, 69, 2, 0.74, 1, -0.08],
      [56, 62, 7, 0.80, 1,  0.00],
      // Section B: Rippling oar-stroke Guzheng waves ("欸乃一声山水绿")
      [64, 74, 2, 0.78, 3, -0.35], [66, 71, 2, 0.74, 3, -0.15], [68, 69, 2, 0.72, 3,  0.10], [70, 71, 2, 0.76, 3,  0.30],
      [72, 74, 2, 0.82, 3, -0.30], [74, 76, 2, 0.80, 3, -0.10], [76, 78, 2, 0.84, 3,  0.15], [78, 81, 2, 0.86, 3,  0.35],
      [80, 78, 1, 0.82, 3, -0.30], [81, 76, 1, 0.78, 3, -0.15], [82, 74, 1, 0.76, 3,  0.00], [83, 71, 1, 0.74, 3,  0.15],
      [84, 74, 2, 0.80, 3,  0.30], [86, 71, 2, 0.76, 3,  0.10], [88, 69, 2, 0.74, 3, -0.15], [90, 66, 2, 0.72, 3, -0.30],
      [92, 62, 4, 0.78, 2,  0.00],
      // Section C: Cascading sunset arpeggios settling to tranquil twilight
      [96, 62, 1, 0.65, 2, -0.40], [97, 66, 1, 0.68, 2, -0.25], [98, 69, 1, 0.72, 2, -0.10], [99, 74, 1, 0.76, 2,  0.10],
      [100, 78, 2, 0.84, 3,  0.25], [102, 76, 2, 0.80, 3,  0.15], [104, 74, 4, 0.82, 1,  0.00],
      [108, 71, 2, 0.76, 1, -0.10], [110, 69, 2, 0.74, 1, -0.05],
      [112, 66, 3, 0.74, 1,  0.05], [115, 69, 1, 0.70, 1,  0.10], [116, 64, 2, 0.70, 1,  0.05], [118, 66, 2, 0.72, 1,  0.00],
      [120, 62, 7, 0.82, 1,  0.00], [120, 74, 7, 0.62, 3,  0.18]
    ];
    for (var i = 0; i < mel.length; i++) {
      ev.push(mel[i]);
      // Soft Guzheng water accompaniment every 4 steps during Section A
      if (i < 22 && mel[i][0] % 8 === 0) {
        ev.push([mel[i][0] + 2, mel[i][1] - 12, 3.0, 0.42, 2, 0.28]);
        ev.push([mel[i][0] + 4, mel[i][1] - 5,  3.0, 0.38, 2, -0.28]);
      }
    }
    return compileScore(128, ev);
  }

  var SCORES = {
    caicha:  buildCaichaScore(),
    duiniao: buildDuiniaoScore(),
    yuzhou:  buildYuzhouScore()
  };

  function midiToFreq(m) {
    return 440.0 * Math.pow(2.0, (m - 69) / 12.0);
  }
  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }
  function midiToStoneIndex(midi) {
    var norm = (midi - 50) / 36.0;
    return clamp(Math.round(norm * 26), 0, 26);
  }
  function midiToNodeIndex(midi) {
    var norm = (midi - 52) / 32.0;
    return clamp(Math.floor(norm * 8), 0, 7);
  }

  function ZhejiangAudioEngine() {
    this.ctx = null;
    this.master = null;
    this.scrollFilter = null; // modulated smoothly by Portal page scrolling!
    this.musicBus = null;
    this.ambBus = null;
    this.sfxBus = null;
    this.reverb = null;
    this.reverbSend = null;
    this.analyser = null;
    this.freqData = null;
    this.noiseBuf = null;

    this.enabled = false;
    this.mode = 'caicha'; // DEFAULT: 《采茶舞曲》（泰顺东溪民乐）!
    this.bpm = TRACK_META.caicha.bpm;
    this.volume = 0.78;
    this.trackName = TRACK_META.caicha.title + ' · ' + TRACK_META.caicha.sub;

    this._timer = null;
    this._nextStepTime = 0;
    this._stepCounter = 0;
    this._scrollEnergy = 1.0; // 1.0 in Showcase (always bright); modulated 0.35..1.0 on Portal scroll!

    this._audioEl = null;
    this._mediaSrc = null;
    this._objectUrl = null;

    this._noteListeners = [];

    this._frame = {
      playing: false,
      mode: this.mode,
      bass: 0,
      mid: 0,
      high: 0,
      energy: 0,
      beatPhase: 0,
      barIndex: 0,
      stepIndex: 0,
      actIndex: 0,
      climax: 0,
      activeNodeIndex: 0,
      activeNodeX: ARCH_NODES[0].x,
      voiceLevels: [0, 0, 0, 0],
      chordEnergy: new Float32Array(8),
      segBands8: new Float32Array(8),
      segImpulses: new Float32Array(8),
      bins27: new Float32Array(27),
      trackName: this.trackName
    };
    this._targetVoice = [0, 0, 0, 0];
    this._synthBassPulse = 0;
    this._synthMidPulse = 0;
    this._synthHighPulse = 0;
  }

  ZhejiangAudioEngine.ARCH_NODES = ARCH_NODES;
  ZhejiangAudioEngine.TRACK_META = TRACK_META;

  ZhejiangAudioEngine.prototype._makeImpulse = function (seconds, decay) {
    var ctx = this.ctx;
    var rate = ctx.sampleRate;
    var len = Math.max(1, Math.floor(rate * seconds));
    var buf = ctx.createBuffer(2, len, rate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch);
      for (var i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  };

  ZhejiangAudioEngine.prototype._makePinkNoise = function (seconds) {
    var ctx = this.ctx;
    var len = Math.floor(ctx.sampleRate * seconds);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    var b0 = 0, b1 = 0, b2 = 0;
    for (var i = 0; i < len; i++) {
      var w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.950 * b2 + w * 0.048;
      data[i] = (b0 + b1 + b2 + w * 0.015) * 1.35;
    }
    return buf;
  };

  ZhejiangAudioEngine.prototype.init = function () {
    if (this.ctx) return this.ctx;
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;

    var ctx = new AC();
    this.ctx = ctx;

    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    comp.attack.value = 0.008;
    comp.release.value = 0.22;

    var master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(comp);
    comp.connect(ctx.destination);
    this.master = master;

    // Gentle scroll-responsive tone filter on music bus
    var scrollFilter = ctx.createBiquadFilter();
    scrollFilter.type = 'lowpass';
    scrollFilter.frequency.value = 14000;
    scrollFilter.Q.value = 0.5;
    this.scrollFilter = scrollFilter;

    var analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.76;
    this.analyser = analyser;
    this.freqData = new Uint8Array(analyser.frequencyBinCount);

    var musicBus = ctx.createGain();
    musicBus.gain.value = 0.86;
    musicBus.connect(scrollFilter);
    scrollFilter.connect(analyser);
    analyser.connect(master);
    this.musicBus = musicBus;

    var sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.92;
    sfxBus.connect(analyser);
    this.sfxBus = sfxBus;

    var ambBus = ctx.createGain();
    ambBus.gain.value = 0.28;
    ambBus.connect(master);
    this.ambBus = ambBus;

    var reverb = ctx.createConvolver();
    reverb.buffer = this._makeImpulse(1.2, 2.6);
    var wet = ctx.createGain();
    wet.gain.value = 0.36;
    reverb.connect(wet);
    wet.connect(master);
    this.reverb = reverb;

    var reverbSend = ctx.createGain();
    reverbSend.gain.value = 0.38;
    reverbSend.connect(reverb);
    this.reverbSend = reverbSend;

    this.noiseBuf = this._makePinkNoise(3.5);
    this._startCreekAmbience();
    return ctx;
  };

  ZhejiangAudioEngine.prototype._startCreekAmbience = function () {
    var ctx = this.ctx;
    if (!ctx || !this.noiseBuf) return;

    var creekSrc = ctx.createBufferSource();
    creekSrc.buffer = this.noiseBuf;
    creekSrc.loop = true;
    var bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 580;
    bp.Q.value = 0.72;
    var lfo = ctx.createOscillator();
    var lfoG = ctx.createGain();
    lfo.frequency.value = 0.19;
    lfoG.gain.value = 150;
    lfo.connect(lfoG); lfoG.connect(bp.frequency); lfo.start();
    var cg = ctx.createGain();
    cg.gain.value = 0.20;
    creekSrc.connect(bp); bp.connect(cg); cg.connect(this.ambBus);
    creekSrc.start();

    var windSrc = ctx.createBufferSource();
    windSrc.buffer = this.noiseBuf;
    windSrc.loop = true;
    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 230;
    var wg = ctx.createGain();
    wg.gain.value = 0.13;
    windSrc.connect(lp); lp.connect(wg); wg.connect(this.ambBus);
    windSrc.start();
  };

  ZhejiangAudioEngine.prototype.onNote = function (fn) {
    if (typeof fn === 'function') this._noteListeners.push(fn);
  };

  ZhejiangAudioEngine.prototype._emitNote = function (payload) {
    for (var i = 0; i < this._noteListeners.length; i++) {
      try { this._noteListeners[i](payload); } catch (e) {}
    }
  };

  /* ==================== Authentic Chinese Folk Instruments (Pure Web Audio) ==================== */
  /* 1. Bamboo Flute — Dizi (竹笛) or Warm Xiao (洞箫) with gentle vibrato & airy breath chiff */
  ZhejiangAudioEngine.prototype._playBambooFlute = function (t, midi, durSec, vel, panPos, isXiao) {
    var ctx = this.ctx;
    var f = midiToFreq(midi);
    var playDur = Math.max(0.18, durSec);

    var o1 = ctx.createOscillator();
    o1.type = 'sine';
    o1.frequency.setValueAtTime(f * (isXiao ? 0.992 : 0.985), t);
    o1.frequency.exponentialRampToValueAtTime(f, t + 0.045); // subtle folk pitch slide-in!

    var o2 = ctx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.setValueAtTime(f * 2.0, t);
    var h2 = ctx.createGain();
    h2.gain.value = isXiao ? 0.12 : 0.24; // Dizi membrane brightness vs Xiao warm hollow tone

    // Expressive bamboo vibrato
    var vib = ctx.createOscillator();
    vib.frequency.value = isXiao ? 4.6 : 5.6;
    var vibG = ctx.createGain();
    vibG.gain.setValueAtTime(0.0, t);
    vibG.gain.linearRampToValueAtTime(f * (isXiao ? 0.006 : 0.009), t + Math.min(0.24, playDur * 0.5));
    vib.connect(vibG);
    vibG.connect(o1.frequency);

    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = isXiao ? 1850 : 3800;

    var env = ctx.createGain();
    var peak = (isXiao ? 0.115 : 0.105) * vel;
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(peak, t + 0.048);
    env.gain.setValueAtTime(peak * 0.84, t + Math.max(0.06, playDur * 0.72));
    env.gain.exponentialRampToValueAtTime(0.0001, t + playDur + 0.18);

    o1.connect(lp);
    o2.connect(h2); h2.connect(lp);

    // Subtle breathy chiff transient on attack
    if (this.noiseBuf) {
      var bn = ctx.createBufferSource();
      bn.buffer = this.noiseBuf;
      var bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = Math.min(4800, f * 2.4);
      bp.Q.value = 3.2;
      var bg = ctx.createGain();
      bg.gain.setValueAtTime(0.0001, t);
      bg.gain.linearRampToValueAtTime(0.022 * vel, t + 0.025);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(0.25, playDur));
      bn.connect(bp); bp.connect(bg); bg.connect(lp);
      bn.start(t, Math.random() * 1.2);
      bn.stop(t + Math.min(0.3, playDur + 0.05));
    }

    lp.connect(env);
    this._routeWithPan(env, this.musicBus, panPos, t);

    var stopAt = t + playDur + 0.24;
    o1.start(t); o2.start(t); vib.start(t);
    o1.stop(stopAt); o2.stop(stopAt); vib.stop(stopAt);
  };

  /* 2. Guzheng / Pipa Plucked Silk String (古筝 / 琵琶) */
  ZhejiangAudioEngine.prototype._playGuzheng = function (t, midi, durSec, vel, panPos, bright) {
    var ctx = this.ctx;
    var f = midiToFreq(midi);
    var tail = Math.max(0.65, durSec + 1.15);

    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(5400, f * (bright ? 5.8 : 4.2)), t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(420, f * 1.25), t + Math.min(2.2, tail));
    lp.Q.value = 1.05;

    var o1 = ctx.createOscillator();
    o1.type = bright ? 'sawtooth' : 'triangle';
    o1.frequency.setValueAtTime(f, t);

    var o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.setValueAtTime(f * 2.003, t);
    var h2 = ctx.createGain();
    h2.gain.value = bright ? 0.30 : 0.22;

    var env = ctx.createGain();
    var peak = (bright ? 0.088 : 0.115) * vel;
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(peak, t + 0.008);
    env.gain.exponentialRampToValueAtTime(peak * 0.28, t + Math.max(0.18, durSec * 0.55));
    env.gain.exponentialRampToValueAtTime(0.0001, t + tail);

    o1.connect(lp);
    o2.connect(h2); h2.connect(lp);
    lp.connect(env);
    this._routeWithPan(env, this.musicBus, panPos, t);

    o1.start(t); o2.start(t);
    o1.stop(t + tail + 0.08); o2.stop(t + tail + 0.08);
  };

  /* 3. Warm Plucked Bass Guzheng / Low Wooden Body */
  ZhejiangAudioEngine.prototype._playFolkBass = function (t, midi, durSec, vel, panPos) {
    var ctx = this.ctx;
    var f = midiToFreq(midi);
    var tail = Math.max(0.8, durSec + 0.45);

    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(520, t);
    lp.frequency.exponentialRampToValueAtTime(190, t + tail);

    var o1 = ctx.createOscillator();
    o1.type = 'triangle';
    o1.frequency.setValueAtTime(f, t);
    var o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.setValueAtTime(f * 0.5, t);
    var subG = ctx.createGain();
    subG.gain.value = 0.42;

    var env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.18 * vel, t + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, t + tail);

    o1.connect(lp); o2.connect(subG); subG.connect(lp);
    lp.connect(env);
    this._routeWithPan(env, this.musicBus, panPos, t);

    o1.start(t); o2.start(t);
    o1.stop(t + tail + 0.08); o2.stop(t + tail + 0.08);
  };

  ZhejiangAudioEngine.prototype._routeWithPan = function (node, bus, panPos, t) {
    if (this.ctx.createStereoPanner) {
      var pan = this.ctx.createStereoPanner();
      pan.pan.setValueAtTime(clamp(panPos || 0, -0.85, 0.85), t);
      node.connect(pan);
      pan.connect(bus);
      pan.connect(this.reverbSend);
    } else {
      node.connect(bus);
      node.connect(this.reverbSend);
    }
  };

  /* ==================== Portal Scroll-Driven Dynamics & Chapter Glissando ==================== */
  ZhejiangAudioEngine.prototype.setScrollMotion = function (speed01, progress01) {
    var s = clamp(speed01 || 0, 0, 1);
    this._scrollEnergy = 0.42 + s * 0.58;
    if (!this.ctx || !this.scrollFilter) return;
    var t = this.ctx.currentTime;
    // Calm warm lowpass when reading still (~1350 Hz); opens brightly (~9500 Hz) while scrolling!
    var targetFreq = 1350 + s * 8200 + (progress01 || 0) * 600;
    try {
      this.scrollFilter.frequency.setTargetAtTime(targetFreq, t, 0.14);
    } catch (e) {}
  };

  ZhejiangAudioEngine.prototype.playChapterGlissando = function (chapterIdx) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    var t = this.ctx.currentTime + 0.01;
    var meta = TRACK_META[this.mode] || TRACK_META.caicha;
    var sc = meta.scale;
    var base = (chapterIdx % 4);
    for (var i = 0; i < 4; i++) {
      var midi = sc[clamp(base + i * 2, 0, sc.length - 1)];
      this._playGuzheng(t + i * 0.055, midi, 0.8, 0.52, -0.3 + i * 0.2, true);
    }
  };

  /* ==================== Interactive Instruments (Dingbu Piano & Arch Timber Strumming) ==================== */
  ZhejiangAudioEngine.prototype.playDingbuKey = function (index, isHigh, worldPos) {
    this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();

    var t = this.ctx.currentTime + 0.005;
    if (!this.enabled && this.master.gain.value < 0.3) {
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setValueAtTime(Math.max(0.001, this.master.gain.value), t);
      this.master.gain.linearRampToValueAtTime(this.volume, t + 0.08);
      this.ambBus.gain.setValueAtTime(0.08, t);
    }

    var idx = clamp(index | 0, 0, D_MAJOR_SCALE.length - 1);
    var midi = isHigh ? D_MAJOR_SCALE[idx] : D_PENTATONIC[idx % D_PENTATONIC.length] - 12;
    var f = midiToFreq(midi);

    var o1 = this.ctx.createOscillator();
    o1.type = isHigh ? 'triangle' : 'sine';
    o1.frequency.setValueAtTime(f, t);

    var o2 = this.ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.setValueAtTime(f * (isHigh ? 2.756 : 2.0), t);
    var h2 = this.ctx.createGain();
    h2.gain.setValueAtTime(isHigh ? 0.22 : 0.16, t);
    h2.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

    var lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(isHigh ? 3600 : 1200, t);
    lp.frequency.exponentialRampToValueAtTime(480, t + 1.8);

    var env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(isHigh ? 0.16 : 0.18, t + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, t + (isHigh ? 2.1 : 1.7));

    o1.connect(lp); o2.connect(h2); h2.connect(lp); lp.connect(env);
    this._routeWithPan(env, this.sfxBus, clamp((idx / 26) * 1.4 - 0.7, -0.75, 0.75), t);

    o1.start(t); o2.start(t);
    o1.stop(t + 2.2); o2.stop(t + 2.2);

    var nodeIdx = clamp(Math.floor((idx / 27) * 8), 0, 7);
    this._frame.chordEnergy[nodeIdx] = 1.0;
    this._frame.segImpulses[nodeIdx] = Math.max(this._frame.segImpulses[nodeIdx], isHigh ? 1.15 : 0.95);
    this._frame.activeNodeIndex = nodeIdx;
    this._frame.activeNodeX = ARCH_NODES[nodeIdx].x;
    this._synthHighPulse = Math.min(1, this._synthHighPulse + 0.65);
    this._targetVoice[isHigh ? 3 : 1] = Math.min(1, this._targetVoice[isHigh ? 3 : 1] + 0.85);

    this._emitNote({
      source: 'dingbu', voice: isHigh ? 3 : 1, midi: midi, freq: f, velocity: 0.95,
      isHigh: isHigh, keyIndex: idx, stoneIndex: idx, nodeIndex: nodeIdx,
      worldPos: worldPos || { x: (idx - 13) * 1.2, y: 0.4, z: 19.8 }
    });
  };

  ZhejiangAudioEngine.prototype.playArchTimber = function (system, ribIdx, xNorm, worldPos) {
    this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();

    var t = this.ctx.currentTime + 0.005;
    if (!this.enabled && this.master.gain.value < 0.3) {
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setValueAtTime(Math.max(0.001, this.master.gain.value), t);
      this.master.gain.linearRampToValueAtTime(this.volume, t + 0.08);
      this.ambBus.gain.setValueAtTime(0.08, t);
    }

    var pIdx = clamp(Math.floor((xNorm * 0.5 + 0.5) * 10) + (system === 'san' ? 0 : 4), 0, D_PENTATONIC.length - 1);
    var midi = D_PENTATONIC[pIdx];
    this._playGuzheng(t, midi, 1.4, 0.92, clamp(xNorm * 0.6, -0.6, 0.6), system === 'wu');

    var voice = system === 'san' ? 1 : 2;
    var nodeIdx = clamp(Math.floor((xNorm * 0.5 + 0.5) * 8), 0, 7);
    this._frame.chordEnergy[nodeIdx] = 1.0;
    this._frame.segImpulses[nodeIdx] = Math.max(this._frame.segImpulses[nodeIdx], 1.10);
    this._frame.activeNodeIndex = nodeIdx;
    this._frame.activeNodeX = ARCH_NODES[nodeIdx].x;
    this._synthMidPulse = Math.min(1, this._synthMidPulse + 0.72);
    this._synthBassPulse = Math.min(1, this._synthBassPulse + 0.45);
    this._targetVoice[voice] = Math.min(1, this._targetVoice[voice] + 0.9);

    this._emitNote({
      source: 'arch', system: system, voice: voice, midi: midi, freq: midiToFreq(midi),
      velocity: 0.90, nodeIndex: nodeIdx, stoneIndex: midiToStoneIndex(midi),
      nodeX: worldPos ? worldPos.x : 0, worldPos: worldPos || { x: 0, y: 9.8, z: 0 }
    });
  };

  /* ==================== High-Precision 25ms Lookahead Scheduler ==================== */
  ZhejiangAudioEngine.prototype._scheduleStep = function (stepNum, time) {
    var score = SCORES[this.mode];
    if (!score) return;
    var stepDur = 60.0 / this.bpm / 4.0;
    var idx = stepNum % score.total;
    var events = score.map[idx];
    if (!events || !events.length) return;

    var isXiao = (this.mode === 'yuzhou');
    var actIdx = Math.floor((idx / score.total) * 4) % 4;
    var self = this;

    for (var i = 0; i < events.length; i++) {
      var e = events[i];
      var durSec = e.dur * stepDur;
      if (e.voice === 0) {
        this._playFolkBass(time, e.midi, durSec, e.vel, e.pan);
      } else if (e.voice === 1) {
        this._playBambooFlute(time, e.midi, durSec, e.vel * (0.65 + 0.35 * this._scrollEnergy), e.pan, isXiao);
      } else {
        this._playGuzheng(time, e.midi, durSec, e.vel, e.pan, e.voice === 3);
      }

      (function (evItem, sTime, sStep, aIdx) {
        var dMs = Math.max(0, (sTime - self.ctx.currentTime) * 1000);
        setTimeout(function () {
          if (!self.enabled || self.mode === 'custom') return;
          var isBass = evItem.voice === 0;
          var nIdx = isBass ? (Math.floor(sStep / 8) % 8) : midiToNodeIndex(evItem.midi);
          // In 《对鸟》 call-and-response, bias Left phrases to West actors (0..3) & Right to East (4..7)!
          if (self.mode === 'duiniao' && !isBass) {
            nIdx = evItem.pan < 0 ? (nIdx % 4) : (4 + (nIdx % 4));
          }
          var sIdx = isBass ? Math.round(2 + (nIdx / 7) * 22) : midiToStoneIndex(evItem.midi);
          var node = ARCH_NODES[nIdx];

          self._frame.activeNodeIndex = nIdx;
          self._frame.activeNodeX = node.x;
          self._frame.actIndex = aIdx;
          self._frame.chordEnergy[nIdx] = Math.max(self._frame.chordEnergy[nIdx], isBass ? 1.0 : 0.72 * evItem.vel);
          self._frame.segImpulses[nIdx] = Math.max(self._frame.segImpulses[nIdx], isBass ? 1.15 : 0.75 * evItem.vel);
          self._targetVoice[evItem.voice] = Math.min(1.0, self._targetVoice[evItem.voice] + evItem.vel * 0.9);

          if (isBass) self._synthBassPulse = 1.0;
          else if (evItem.midi >= 76) self._synthHighPulse = Math.min(1.0, self._synthHighPulse + 0.58);
          else self._synthMidPulse = Math.min(1.0, self._synthMidPulse + 0.58);

          self._emitNote({
            source: isBass ? 'canon_bass' : 'canon_voice',
            voice: evItem.voice,
            midi: evItem.midi,
            freq: midiToFreq(evItem.midi),
            velocity: evItem.vel,
            nodeIndex: nIdx,
            stoneIndex: sIdx,
            isHigh: !isBass,
            nodeX: node.x,
            worldPos: { x: node.x, y: node.y, z: node.z }
          });
        }, dMs);
      })(e, time, idx, actIdx);
    }
  };

  ZhejiangAudioEngine.prototype._schedulerTick = function () {
    if (!this.ctx || !this.enabled || this.mode === 'custom') return;
    var now = this.ctx.currentTime;
    var stepDur = 60.0 / this.bpm / 4.0;
    var lookahead = 0.12;
    while (this._nextStepTime < now + lookahead) {
      this._scheduleStep(this._stepCounter, this._nextStepTime);
      this._nextStepTime += stepDur;
      this._stepCounter++;
    }
  };

  /* ==================== Local Audio File Support ==================== */
  ZhejiangAudioEngine.prototype.loadLocalFile = function (file) {
    if (!file) return Promise.reject(new Error('No file'));
    this.init();
    if (this.ctx.state === 'suspended') this.ctx.resume();

    if (this._objectUrl) {
      try { URL.revokeObjectURL(this._objectUrl); } catch (e) {}
    }
    this._objectUrl = URL.createObjectURL(file);
    this.trackName = file.name.replace(/\.[^.]+$/, '');

    if (!this._audioEl) {
      this._audioEl = document.createElement('audio');
      this._audioEl.crossOrigin = 'anonymous';
      this._audioEl.loop = true;
      this._mediaSrc = this.ctx.createMediaElementSource(this._audioEl);
      this._mediaSrc.connect(this.musicBus);
    }

    this._audioEl.src = this._objectUrl;
    this.mode = 'custom';
    this.enabled = true;
    this._applyMasterFade(true);
    this._ensureTimer();
    this._frame.trackName = this.trackName;

    var self = this;
    return this._audioEl.play().then(function () { return self.trackName; });
  };

  /* ==================== Playback, Track & Volume Controls ==================== */
  ZhejiangAudioEngine.prototype.setVolume = function (v) {
    this.volume = clamp(v, 0.0, 1.0);
    if (this.ctx && this.master && this.enabled) {
      this.master.gain.setTargetAtTime(Math.max(0.0001, this.volume), this.ctx.currentTime, 0.05);
    }
  };

  ZhejiangAudioEngine.prototype._applyMasterFade = function (on) {
    if (!this.ctx || !this.master) return;
    var t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), t);
    this.master.gain.linearRampToValueAtTime(on ? Math.max(0.05, this.volume) : 0.0001, t + (on ? 0.55 : 0.42));

    if (this.ambBus) {
      this.ambBus.gain.cancelScheduledValues(t);
      this.ambBus.gain.setValueAtTime(this.ambBus.gain.value, t);
      var ambTarget = !on ? 0.0001 : (this.mode === 'custom' ? 0.05 : 0.24);
      this.ambBus.gain.linearRampToValueAtTime(ambTarget, t + 0.5);
    }
  };

  ZhejiangAudioEngine.prototype._ensureTimer = function () {
    if (this._timer) return;
    var self = this;
    this._timer = setInterval(function () { self._schedulerTick(); }, 50);
  };

  ZhejiangAudioEngine.prototype.setMode = function (newMode) {
    // Graceful alias in case legacy code calls 'canon' or 'ambient'
    if (newMode === 'canon') newMode = 'caicha';
    if (newMode === 'ambient') newMode = 'yuzhou';
    if (!TRACK_META[newMode]) return this.mode;
    if (newMode === 'custom' && !this._audioEl) return this.mode;
    this.init();
    this.mode = newMode;

    if (this._audioEl) {
      if (newMode === 'custom' && this.enabled) this._audioEl.play().catch(function () {});
      else this._audioEl.pause();
    }

    if (newMode !== 'custom') {
      var m = TRACK_META[newMode];
      this.bpm = m.bpm;
      this.trackName = m.title + ' · ' + m.sub;
      this._stepCounter = 0;
      if (this.ctx) this._nextStepTime = this.ctx.currentTime + 0.08;
    }

    this._frame.mode = this.mode;
    this._frame.trackName = this.trackName;
    if (this.enabled) this._applyMasterFade(true);
    return this.mode;
  };

  ZhejiangAudioEngine.prototype.start = function (optMode) {
    this.init();
    if (!this.ctx) return false;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    if (optMode) this.setMode(optMode);

    this.enabled = true;
    this._nextStepTime = this.ctx.currentTime + 0.08;
    if (this.mode === 'custom' && this._audioEl) {
      this._audioEl.play().catch(function () {});
    }
    this._ensureTimer();
    this._applyMasterFade(true);
    return true;
  };

  ZhejiangAudioEngine.prototype.stop = function () {
    this.enabled = false;
    if (this._audioEl) this._audioEl.pause();
    this._applyMasterFade(false);
    return false;
  };

  ZhejiangAudioEngine.prototype.toggle = function () {
    return this.enabled ? this.stop() : this.start();
  };

  ZhejiangAudioEngine.prototype.restartTrack = function () {
    this._stepCounter = 0;
    if (this.ctx) this._nextStepTime = this.ctx.currentTime + 0.06;
    if (!this.enabled) this.start(this.mode);
  };
  ZhejiangAudioEngine.prototype.restartCanon = ZhejiangAudioEngine.prototype.restartTrack;

  /* ==================== Per-Frame Smoothed Audio Telemetry ==================== */
  ZhejiangAudioEngine.prototype.getFrame = function (dt) {
    var d = Math.min(dt || 0.016, 0.05);
    var f = this._frame;
    f.playing = this.enabled;
    f.mode = this.mode;
    f.trackName = this.trackName;

    var rawBass = 0, rawMid = 0, rawHigh = 0;

    if (this.analyser && this.freqData && this.ctx && this.ctx.state === 'running') {
      this.analyser.getByteFrequencyData(this.freqData);
      var bSum = 0, mSum = 0, hSum = 0;
      for (var b = 0; b <= 3; b++) bSum += this.freqData[b];
      for (var m = 4; m <= 20; m++) mSum += this.freqData[m];
      for (var h = 21; h <= 85; h++) hSum += this.freqData[h];
      rawBass = bSum / (4 * 255);
      rawMid  = mSum / (17 * 255);
      rawHigh = hSum / (65 * 255);

      var binCount = this.freqData.length;
      for (var k = 0; k < 27; k++) {
        var frac0 = Math.pow(k / 27.0, 1.55);
        var frac1 = Math.pow((k + 1) / 27.0, 1.55);
        var i0 = Math.max(1, Math.floor(frac0 * 96));
        var i1 = Math.max(i0 + 1, Math.min(binCount - 1, Math.ceil(frac1 * 96)));
        var acc = 0;
        for (var j = i0; j < i1; j++) acc += this.freqData[j];
        var val = clamp((acc / ((i1 - i0) * 255)) * 1.45, 0, 1);
        f.bins27[k] += (val - f.bins27[k]) * Math.min(1, d * (val > f.bins27[k] ? 18.0 : 5.5));
      }
    } else {
      for (var k2 = 0; k2 < 27; k2++) f.bins27[k2] *= Math.exp(-d * 5.0);
    }

    var tBass = clamp(Math.max(rawBass * 1.35, this._synthBassPulse * 0.90), 0, 1);
    var tMid  = clamp(Math.max(rawMid * 1.45,  this._synthMidPulse * 0.85), 0, 1);
    var tHigh = clamp(Math.max(rawHigh * 1.75, this._synthHighPulse * 0.85), 0, 1);

    var atk = Math.min(1, d * 18.0);
    var rel = Math.min(1, d * 4.2);
    f.bass += (tBass - f.bass) * (tBass > f.bass ? atk : rel);
    f.mid  += (tMid  - f.mid)  * (tMid  > f.mid  ? atk : rel);
    f.high += (tHigh - f.high) * (tHigh > f.high ? atk : rel);
    f.energy = clamp(f.bass * 0.45 + f.mid * 0.35 + f.high * 0.25, 0, 1);

    this._synthBassPulse *= Math.exp(-d * 3.0);
    this._synthMidPulse  *= Math.exp(-d * 4.2);
    this._synthHighPulse *= Math.exp(-d * 4.8);

    var chordDecay = Math.exp(-d * 2.2);
    for (var c = 0; c < 8; c++) f.chordEnergy[c] *= chordDecay;

    if (this.enabled && this.mode === 'custom') {
      this._targetVoice[0] = f.bass;
      this._targetVoice[1] = f.mid;
      this._targetVoice[2] = clamp((f.bass + f.mid) * 0.65, 0, 1);
      this._targetVoice[3] = f.high;
      var maxIdx = 0, maxVal = -1;
      for (var cb = 0; cb < 8; cb++) {
        var bVal = clamp(((f.bins27[cb * 3] + f.bins27[cb * 3 + 1] + f.bins27[Math.min(26, cb * 3 + 2)]) / 3.0) * 1.35, 0, 1);
        f.segBands8[cb] = bVal;
        f.chordEnergy[cb] = Math.max(f.chordEnergy[cb], bVal);
        if (bVal > maxVal) { maxVal = bVal; maxIdx = cb; }
      }
      f.activeNodeIndex = maxIdx;
      f.activeNodeX = ARCH_NODES[maxIdx].x;
      f.climax += (clamp(f.energy * 1.25, 0, 1) - f.climax) * Math.min(1, d * 2.2);
    } else if (this.enabled) {
      var targetClimax = f.actIndex === 2 ? 0.82 : (f.actIndex === 3 ? 0.65 : (f.actIndex === 1 ? 0.45 : 0.26));
      f.climax += (targetClimax - f.climax) * Math.min(1, d * 1.4);
      var beatDur = 60.0 / this.bpm;
      f.beatPhase = this.ctx ? ((this.ctx.currentTime % beatDur) / beatDur) : 0;
      f.stepIndex = this._stepCounter;
      f.barIndex = Math.floor(this._stepCounter / 16);
    } else {
      f.climax += (0.0 - f.climax) * Math.min(1, d * 2.0);
    }

    for (var vi = 0; vi < 4; vi++) {
      var tv = this._targetVoice[vi];
      f.voiceLevels[vi] += (tv - f.voiceLevels[vi]) * (tv > f.voiceLevels[vi] ? atk : rel);
      this._targetVoice[vi] *= Math.exp(-d * 2.2);
    }

    return f;
  };

  global.ZhejiangMusic = ZhejiangAudioEngine;
  global.ShowcaseAudio = ZhejiangAudioEngine;
})(window);
