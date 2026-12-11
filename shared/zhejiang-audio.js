/*!
 * Shared Southern Zhejiang Folk Instrumental Audio Engine (V8)
 * Pure Web Audio API (Zero External Audio Files · Zero CDN · Classic <script>):
 *   - 3 Built-in Southern Zhejiang Pure Instrumental Tracks:
 *       1) caicha  : 《采茶舞曲》 (泰顺东溪本土民乐 · 默认曲目 · G宫五声调式)
 *       2) duiniao : 《对鸟》     (温州非遗民谣器乐版 · 左右声部问答结构)
 *       3) yuzhou  : 《渔舟唱晚》 (江南丝竹古筝曲 · 暮霭丹青意境)
 *   - 1 Local Desktop Audio Mode:
 *       4) custom  : 支持 MP3 / WAV / OGG / FLAC 拖入与实时 27 段石琴频谱
 *   - Synthesized Folk Instruments:
 *       竹笛 (Breathy Bamboo Dizi + Vibrato) + 古筝 (Guzheng Pluck & Glissando)
 *       + 扬琴/琵琶 (Yangqin/Pipa Crisp Hammer/Pluck) + 溪水混响 (Creek Reverb) + 木鱼 (Muyu)
 *   - Supports both 3D Showcase (AnalyserNode FFT 512 + onNote() bus + 27-stone Dingbu)
 *     and Portal Start Page (Scroll-driven low-pass & Bamboo Dizi modulation + Luban chapter chimes).
 */
(function (global) {
  'use strict';

  var ARCH_NODES = [
    { x: -14.50, y:  5.88, z: 0.0, label: '西岸牛头 · 宫' },
    { x:  -9.48, y:  8.86, z: 0.0, label: '西五节骑搭 · 商' },
    { x:  -6.73, y:  9.90, z: 0.0, label: '西斜苗别压 · 角' },
    { x:  -4.74, y: 10.68, z: 0.0, label: '西平苗叠压 · 徵' },
    { x:   4.74, y: 10.68, z: 0.0, label: '东平苗叠压 · 羽' },
    { x:   6.73, y:  9.90, z: 0.0, label: '东斜苗别压 · 宫' },
    { x:   9.48, y:  8.86, z: 0.0, label: '东五节骑搭 · 商' },
    { x:  14.50, y:  5.88, z: 0.0, label: '东岸牛头 · 徵' }
  ];

  var TRACKS = {
    caicha: {
      id: 'caicha',
      title: '采茶舞曲',
      fullTitle: '《采茶舞曲》· 泰顺东溪民乐',
      shortTag: 'G宫五声 · 竹笛古筝',
      bpm: 96,
      acts: ['起舞 · 溪风拂茶', '采青 · 竹笛清扬', '欢歌 · 扬琴跃动', '丰收 · 廊桥合奏'],
      scale: [55, 57, 59, 62, 64, 67, 69, 71, 74, 76, 79, 81, 83, 86, 88, 91] // G pentatonic
    },
    duiniao: {
      id: 'duiniao',
      title: '对鸟',
      fullTitle: '《对鸟》· 温州非遗器乐问答',
      shortTag: '左右声部 · 山谷呼应',
      bpm: 84,
      acts: ['西岸问 · 竹笛试啼', '东岸答 · 古筝回响', '双溪对 · 隔岸相和', '群鸟鸣 · 凌波共舞'],
      scale: [50, 52, 55, 57, 59, 62, 64, 67, 69, 71, 74, 76, 79, 81, 83, 86] // D Zhi / G Gong
    },
    yuzhou: {
      id: 'yuzhou',
      title: '渔舟唱晚',
      fullTitle: '《渔舟唱晚》· 江南丝竹古筝',
      shortTag: '古筝慢板 · 暮霭丹青',
      bpm: 64,
      acts: ['夕照 · 晚霞映水', '归舟 · 古筝慢吟', '摇橹 · 涟漪微漾', '唱晚 · 满溪清音'],
      scale: [50, 52, 54, 57, 59, 62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86] // D pentatonic
    }
  };

  /* Interactive 27-key G-major / pentatonic scales for Dingbu stepping-stone piano */
  var DINGBU_SCALE = [
    55, 57, 59, 60, 62, 64, 66,
    67, 69, 71, 72, 74, 76, 78,
    79, 81, 83, 84, 86, 88, 90,
    91, 93, 95, 96, 98, 100
  ];
  var G_PENTATONIC = [55, 57, 59, 62, 64, 67, 69, 71, 74, 76, 79, 81, 83, 86, 88, 91];

  /* ---------- Curated 64-step (4-bar / 16th-note) Folk Score Builders ---------- */
  // 1) 《采茶舞曲》 — Iconic Taishun Dongxi joyful G-pentatonic tea-picking dance!
  function buildCaichaScore() {
    // 128 sixteenth steps (8 bars of 4/4)
    var lead = new Array(128).fill(null);   // Bamboo Dizi (voice 1)
    var acc  = new Array(128).fill(null);   // Yangqin / Pipa sparkling counterpoint (voice 2)
    var high = new Array(128).fill(null);   // High Guzheng / Xiao ornament (voice 3)
    var bass = [55, 50, 52, 50, 55, 57, 50, 55]; // G3 D3 E3 D3 G3 A3 D3 G3 (1 per 16 steps -> 8 stations)
    var chords = [
      [55, 62, 67, 71], [50, 57, 62, 67], [52, 59, 64, 67], [50, 57, 62, 69],
      [55, 62, 67, 74], [57, 64, 69, 74], [50, 57, 62, 69], [55, 62, 67, 71]
    ];

    // Phrase A (bars 1-2): 溪水清清溪水长 — bright G-A-B-D-E dancing contour
    var motifA = [
      [0, 74, 3, 0.85], [4, 76, 2, 0.80], [6, 79, 2, 0.88], [8, 76, 3, 0.82], [12, 74, 4, 0.78],
      [16, 71, 2, 0.80], [18, 74, 2, 0.84], [20, 76, 4, 0.88], [24, 74, 2, 0.78], [26, 71, 2, 0.76], [28, 69, 4, 0.82],
      // Phrase B (bars 3-4): 采茶姑娘满山岗
      [32, 67, 2, 0.80], [34, 69, 2, 0.82], [36, 71, 3, 0.86], [40, 74, 2, 0.84], [42, 71, 2, 0.80], [44, 69, 4, 0.78],
      [48, 71, 2, 0.84], [50, 74, 2, 0.88], [52, 79, 4, 0.94], [56, 76, 2, 0.84], [58, 74, 2, 0.80], [60, 74, 4, 0.76],
      // Phrase C (bars 5-6): 双手采茶乐洋洋 (soaring upper octave leap)
      [64, 79, 3, 0.92], [68, 81, 2, 0.88], [70, 79, 2, 0.84], [72, 76, 3, 0.86], [76, 79, 4, 0.90],
      [80, 81, 2, 0.88], [82, 83, 2, 0.92], [84, 81, 2, 0.86], [86, 79, 2, 0.84], [88, 76, 4, 0.85], [92, 74, 4, 0.80],
      // Phrase D (bars 7-8): 泰顺茶香飘四方 (cadence home to G5)
      [96, 76, 2, 0.84], [98, 79, 2, 0.88], [100, 76, 2, 0.82], [102, 74, 2, 0.80], [104, 71, 3, 0.84], [108, 69, 4, 0.80],
      [112, 71, 2, 0.82], [114, 74, 2, 0.86], [116, 76, 2, 0.88], [118, 74, 2, 0.84], [120, 71, 2, 0.80], [122, 69, 2, 0.78], [124, 67, 4, 0.92]
    ];
    motifA.forEach(function (n) { lead[n[0]] = { midi: n[1], dur: n[2], vel: n[3], inst: 'dizi', pan: -0.22 }; });

    // Sparkling Yangqin/Pipa 8th-note rhythmic arpeggios dancing under the Dizi
    var yqPattern = [67, 71, 74, 71, 69, 74, 76, 74];
    for (var s = 0; s < 128; s += 2) {
      var bar = Math.floor(s / 16);
      var ch = chords[bar % 8];
      var noteMidi = (s % 4 === 0) ? ch[1] + 12 : (s % 8 === 2 ? ch[2] : yqPattern[(s / 2) % yqPattern.length]);
      acc[s] = { midi: noteMidi, dur: 1.6, vel: (s % 4 === 0 ? 0.62 : 0.44), inst: 'yangqin', pan: 0.28 };
    }

    // High Guzheng decorative flourishes on bar transitions & climax
    var gzFl = [
      [14, 86], [15, 83], [30, 81], [31, 79], [46, 83], [47, 86], [62, 88], [63, 86],
      [78, 88], [79, 91], [94, 86], [95, 83], [110, 83], [111, 81], [126, 79], [127, 86]
    ];
    gzFl.forEach(function (g) { high[g[0]] = { midi: g[1], dur: 2.2, vel: 0.72, inst: 'guzheng', pan: 0.08 }; });

    return { length: 128, lead: lead, acc: acc, high: high, bass: bass, chords: chords, chordSteps: 16 };
  }

  // 2) 《对鸟》 — Wenzhou Intangible Heritage Antiphonal Folk Song (Left Call <-> Right Response!)
  function buildDuiniaoScore() {
    var lead = new Array(128).fill(null); // West-bank Bamboo Dizi "Question" (pan -0.62, west nodes)
    var acc  = new Array(128).fill(null); // East-bank Pipa/Guzheng "Answer" (pan +0.62, east nodes)
    var high = new Array(128).fill(null); // Valley bird-call trill ornaments
    var bass = [50, 55, 57, 50, 52, 55, 57, 50]; // D3 G3 A3 D3 E3 G3 A3 D3
    var chords = [
      [50, 57, 62, 67], [55, 62, 67, 71], [57, 64, 69, 74], [50, 57, 62, 69],
      [52, 59, 64, 69], [55, 62, 67, 74], [57, 64, 69, 74], [50, 57, 62, 67]
    ];

    // Antiphonal structure: odd bars = West Bamboo Dizi asks; even bars = East Guzheng/Pipa answers!
    var calls = [
      // Bar 1 (West asks: 什么鸟儿飞上天?)
      [0, 74, 3, 0.88], [3, 76, 1, 0.76], [4, 79, 4, 0.90], [8, 76, 2, 0.84], [10, 74, 2, 0.80], [12, 71, 4, 0.82],
      // Bar 3 (West asks higher)
      [32, 79, 2, 0.90], [34, 81, 2, 0.92], [36, 79, 3, 0.88], [40, 76, 2, 0.84], [42, 74, 2, 0.80], [44, 76, 4, 0.86],
      // Bar 5 (West spirited motif)
      [64, 74, 2, 0.86], [66, 71, 2, 0.82], [68, 74, 2, 0.88], [70, 79, 2, 0.90], [72, 81, 4, 0.94], [76, 79, 4, 0.84],
      // Bar 7 (Duet call converging)
      [96, 81, 2, 0.90], [98, 79, 2, 0.86], [100, 76, 2, 0.84], [102, 74, 2, 0.82], [104, 76, 4, 0.88], [108, 74, 4, 0.85]
    ];
    calls.forEach(function (n) {
      lead[n[0]] = { midi: n[1], dur: n[2], vel: n[3], inst: 'dizi', pan: -0.62, side: 'west' };
    });

    var answers = [
      // Bar 2 (East answers on Guzheng/Pipa)
      [16, 79, 2, 0.88], [18, 76, 2, 0.84], [20, 74, 3, 0.88], [24, 71, 2, 0.82], [26, 74, 2, 0.84], [28, 74, 4, 0.80],
      // Bar 4 (East playful reply)
      [48, 76, 2, 0.86], [50, 79, 2, 0.90], [52, 81, 2, 0.92], [54, 79, 2, 0.86], [56, 76, 2, 0.84], [58, 74, 2, 0.82], [60, 71, 4, 0.80],
      // Bar 6 (East echoing upward)
      [80, 79, 2, 0.88], [82, 81, 2, 0.92], [84, 83, 4, 0.94], [88, 81, 2, 0.88], [90, 79, 2, 0.85], [92, 76, 4, 0.84],
      // Bar 8 (East & West harmonic cadence)
      [112, 79, 2, 0.88], [114, 76, 2, 0.84], [116, 74, 2, 0.84], [118, 71, 2, 0.80], [120, 69, 2, 0.82], [122, 71, 2, 0.84], [124, 74, 4, 0.92]
    ];
    answers.forEach(function (n) {
      acc[n[0]] = { midi: n[1], dur: n[2] + 1.2, vel: n[3], inst: 'guzheng', pan: 0.62, side: 'east' };
    });

    // Gentle Pipa rhythmic pulse on alternating off-beats + bird-call high trills
    for (var k = 0; k < 128; k += 4) {
      var isWestBar = (Math.floor(k / 16) % 2 === 0);
      if (!acc[k] && (k % 8 === 4)) {
        var ch = chords[Math.floor(k / 16) % 8];
        acc[k] = { midi: ch[2], dur: 1.8, vel: 0.42, inst: 'yangqin', pan: isWestBar ? 0.45 : -0.45 };
      }
    }
    var trills = [
      [14, 86, -0.5], [15, 88, -0.5], [30, 86, 0.5], [31, 83, 0.5],
      [46, 88, -0.5], [47, 91, -0.5], [62, 86, 0.5], [63, 83, 0.5],
      [78, 91, -0.4], [79, 88, -0.4], [94, 88, 0.4], [95, 86, 0.4],
      [110, 86, -0.2], [111, 88, 0.2], [126, 86, 0.0]
    ];
    trills.forEach(function (tr) {
      high[tr[0]] = { midi: tr[1], dur: 1.5, vel: 0.70, inst: 'dizi', pan: tr[2] };
    });

    return { length: 128, lead: lead, acc: acc, high: high, bass: bass, chords: chords, chordSteps: 16 };
  }

  // 3) 《渔舟唱晚》 — Iconic Jiangnan Guzheng & Bamboo Flute Sunset Piece
  function buildYuzhouScore() {
    var lead = new Array(128).fill(null); // Expressive Guzheng melody (voice 1)
    var acc  = new Array(128).fill(null); // Flowing Guzheng arpeggio ripples (voice 2)
    var high = new Array(128).fill(null); // Poetic Bamboo Dizi / Xiao sustained counter-melody (voice 3)
    var bass = [50, 57, 54, 50, 47, 50, 57, 50]; // D3 A3 F#3 D3 B2 D3 A3 D3
    var chords = [
      [50, 57, 62, 66], [57, 62, 66, 69], [54, 59, 62, 66], [50, 57, 62, 69],
      [47, 54, 59, 62], [50, 57, 62, 66], [57, 64, 69, 74], [50, 57, 62, 66]
    ];

    // Part 1 (bars 1-4): Serene sunset over Sixi creek (spacious lyrical phrases)
    var gzMel = [
      [0, 69, 6, 0.86], [6, 71, 2, 0.78], [8, 74, 4, 0.90], [12, 71, 4, 0.80],
      [16, 69, 4, 0.84], [20, 66, 4, 0.80], [24, 64, 4, 0.78], [28, 62, 4, 0.82],
      [32, 66, 4, 0.82], [36, 69, 4, 0.86], [40, 71, 4, 0.88], [44, 69, 4, 0.82],
      [48, 66, 4, 0.80], [52, 64, 2, 0.76], [54, 66, 2, 0.78], [56, 62, 8, 0.86],
      // Part 2 (bars 5-8): Gentle rowing homeward (flowing pentatonic waves)
      [64, 74, 3, 0.88], [67, 76, 1, 0.80], [68, 78, 2, 0.90], [70, 76, 2, 0.84], [72, 74, 2, 0.84], [74, 71, 2, 0.80], [76, 69, 4, 0.84],
      [80, 71, 2, 0.82], [82, 74, 2, 0.86], [84, 76, 2, 0.88], [86, 74, 2, 0.84], [88, 71, 2, 0.80], [90, 69, 2, 0.78], [92, 66, 4, 0.82],
      [96, 69, 2, 0.84], [98, 71, 2, 0.86], [100, 74, 2, 0.90], [102, 78, 2, 0.92], [104, 81, 4, 0.94], [108, 78, 2, 0.86], [110, 74, 2, 0.84],
      [112, 76, 2, 0.86], [114, 74, 2, 0.82], [116, 71, 2, 0.80], [118, 69, 2, 0.78], [120, 66, 2, 0.76], [122, 64, 2, 0.74], [124, 62, 4, 0.88]
    ];
    gzMel.forEach(function (n) { lead[n[0]] = { midi: n[1], dur: n[2] + 2.5, vel: n[3], inst: 'guzheng', pan: -0.18 }; });

    // Flowing water-ripple Guzheng accompaniment
    for (var s = 0; s < 128; s += 4) {
      var bar = Math.floor(s / 16);
      var ch = chords[bar % 8];
      var sub = (s / 4) % 4;
      acc[s] = { midi: ch[sub], dur: 4.2, vel: 0.48, inst: 'guzheng', pan: 0.25 };
    }

    // Floating Bamboo Dizi sustained counter-melody over the sunset
    var diziFloat = [
      [8, 81, 8, 0.68], [24, 78, 8, 0.64], [40, 83, 8, 0.70], [56, 74, 8, 0.66],
      [68, 86, 6, 0.76], [84, 83, 6, 0.72], [104, 86, 6, 0.78], [120, 74, 8, 0.70]
    ];
    diziFloat.forEach(function (d) { high[d[0]] = { midi: d[1], dur: d[2], vel: d[3], inst: 'dizi', pan: 0.14 }; });

    return { length: 128, lead: lead, acc: acc, high: high, bass: bass, chords: chords, chordSteps: 16 };
  }

  var SCORES = {
    caicha: buildCaichaScore(),
    duiniao: buildDuiniaoScore(),
    yuzhou: buildYuzhouScore()
  };

  function midiToFreq(m) {
    return 440.0 * Math.pow(2.0, (m - 69) / 12.0);
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function midiToStoneIndex(midi) {
    var norm = (midi - 50) / 40.0;
    return clamp(Math.round(norm * 26), 0, 26);
  }

  function midiToSegIndex(midi, side) {
    if (side === 'west') return clamp(Math.floor(((midi - 66) / 18.0) * 4), 0, 3);
    if (side === 'east') return clamp(4 + Math.floor(((midi - 66) / 18.0) * 4), 4, 7);
    var norm = (midi - 52) / 36.0;
    return clamp(Math.floor(norm * 8), 0, 7);
  }

  function ZhejiangAudio() {
    this.ctx = null;
    this.master = null;
    this.musicBus = null;
    this.leadBus = null;       // Bamboo Dizi / lead melody bus (scroll-modulated on portal!)
    this.leadFilter = null;    // Scroll-driven lowpass filter
    this.ambBus = null;
    this.sfxBus = null;
    this.reverb = null;
    this.reverbSend = null;
    this.analyser = null;
    this.freqData = null;
    this.noiseBuf = null;

    this.enabled = false;
    this.mode = 'caicha'; // 'caicha' | 'duiniao' | 'yuzhou' | 'custom'
    this.bpm = TRACKS.caicha.bpm;
    this.trackName = TRACKS.caicha.fullTitle;
    this._scrollModEnabled = false;
    this._scrollActivity = 1.0;

    this._timer = null;
    this._nextStepTime = 0;
    this._stepCounter = 0;

    this._audioEl = null;
    this._mediaSrc = null;
    this._objectUrl = null;
    this._noteListeners = [];

    var chordEnergy = new Float32Array(8);
    var segBands8 = new Float32Array(8);
    var segImpulses = new Float32Array(8);
    var bins27 = new Float32Array(27);

    this._frame = {
      playing: false,
      mode: 'caicha',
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
      chordEnergy: chordEnergy,
      segBands8: segBands8,
      segImpulses: segImpulses,
      bins27: bins27,
      trackName: this.trackName
    };
    this._targetVoice = [0, 0, 0, 0];
    this._synthBassPulse = 0;
    this._synthMidPulse = 0;
    this._synthHighPulse = 0;
  }

  ZhejiangAudio.ARCH_NODES = ARCH_NODES;
  ZhejiangAudio.TRACKS = TRACKS;

  ZhejiangAudio.prototype._makeImpulse = function (seconds, decay) {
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

  ZhejiangAudio.prototype._makePinkNoise = function (seconds) {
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

  ZhejiangAudio.prototype.init = function () {
    if (this.ctx) return this.ctx;
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;

    var ctx = new AC();
    this.ctx = ctx;

    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 18;
    comp.ratio.value = 3.8;
    comp.attack.value = 0.008;
    comp.release.value = 0.22;

    var master = ctx.createGain();
    master.gain.value = 0.0001;
    master.connect(comp);
    comp.connect(ctx.destination);
    this.master = master;

    var analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.76;
    this.analyser = analyser;
    this.freqData = new Uint8Array(analyser.frequencyBinCount);

    var musicBus = ctx.createGain();
    musicBus.gain.value = 0.88;
    musicBus.connect(analyser);
    analyser.connect(master);
    this.musicBus = musicBus;

    // Dedicated scroll-modulated filter + lead voice bus (open by default for 3D showcase)
    var leadFilter = ctx.createBiquadFilter();
    leadFilter.type = 'lowpass';
    leadFilter.frequency.value = 6800;
    leadFilter.Q.value = 0.65;
    var leadBus = ctx.createGain();
    leadBus.gain.value = 1.0;
    leadBus.connect(leadFilter);
    leadFilter.connect(musicBus);
    this.leadFilter = leadFilter;
    this.leadBus = leadBus;

    var sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.94;
    sfxBus.connect(analyser);
    this.sfxBus = sfxBus;

    var ambBus = ctx.createGain();
    ambBus.gain.value = 0.34;
    ambBus.connect(master);
    this.ambBus = ambBus;

    // Lush Taishun creek valley reverb
    var reverb = ctx.createConvolver();
    reverb.buffer = this._makeImpulse(2.4, 2.4);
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

    if (this._scrollModEnabled) {
      this.setScrollModulation(this._scrollActivity);
    }

    return ctx;
  };

  ZhejiangAudio.prototype._startCreekAmbience = function () {
    var ctx = this.ctx;
    if (!ctx || !this.noiseBuf) return;

    var creekSrc = ctx.createBufferSource();
    creekSrc.buffer = this.noiseBuf;
    creekSrc.loop = true;
    var bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 620;
    bp.Q.value = 0.75;

    var lfo = ctx.createOscillator();
    var lfoGain = ctx.createGain();
    lfo.frequency.value = 0.18;
    lfoGain.gain.value = 175;
    lfo.connect(lfoGain);
    lfoGain.connect(bp.frequency);
    lfo.start();

    var cg = ctx.createGain();
    cg.gain.value = 0.24;
    creekSrc.connect(bp);
    bp.connect(cg);
    cg.connect(this.ambBus);
    creekSrc.start();

    var windSrc = ctx.createBufferSource();
    windSrc.buffer = this.noiseBuf;
    windSrc.loop = true;
    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 230;
    var wg = ctx.createGain();
    wg.gain.value = 0.14;
    windSrc.connect(lp);
    lp.connect(wg);
    wg.connect(this.ambBus);
    windSrc.start();
  };

  /* Portal Start-Page Scroll Modulation (Quiet reading -> warm Guzheng + Creek; Scrolling -> bright Bamboo Dizi!) */
  ZhejiangAudio.prototype.enableScrollModulation = function (on) {
    this._scrollModEnabled = !!on;
    if (on) this.setScrollModulation(0.0);
    else if (this.ctx && this.leadFilter && this.leadBus) {
      var t = this.ctx.currentTime;
      this.leadFilter.frequency.setTargetAtTime(6800, t, 0.12);
      this.leadBus.gain.setTargetAtTime(1.0, t, 0.12);
    }
  };

  ZhejiangAudio.prototype.setScrollModulation = function (activity) {
    var a = clamp(Number(activity) || 0, 0, 1);
    this._scrollActivity = a;
    if (!this.ctx || !this.leadFilter || !this.leadBus) return;
    var t = this.ctx.currentTime;
    // Resting: soft 720 Hz warmth, Bamboo Dizi ducked to 0.14; Scrolling: opens to 5600 Hz & full Dizi!
    var freq = 720 + Math.pow(a, 0.85) * 4880;
    var diziGain = 0.14 + a * 0.86;
    this.leadFilter.frequency.setTargetAtTime(freq, t, 0.14);
    this.leadBus.gain.setTargetAtTime(diziGain, t, 0.14);
  };

  ZhejiangAudio.prototype.onNote = function (fn) {
    if (typeof fn === 'function') this._noteListeners.push(fn);
  };

  ZhejiangAudio.prototype._emitNote = function (payload) {
    for (var i = 0; i < this._noteListeners.length; i++) {
      try { this._noteListeners[i](payload); } catch (e) {}
    }
  };

  ZhejiangAudio.prototype._connectPanned = function (node, panPos, targetBus, wetGain) {
    var ctx = this.ctx;
    var dest = targetBus || this.musicBus;
    if (ctx.createStereoPanner) {
      var pan = ctx.createStereoPanner();
      pan.pan.value = clamp(panPos || 0, -0.85, 0.85);
      node.connect(pan);
      pan.connect(dest);
      if (wetGain !== 0) pan.connect(this.reverbSend);
    } else {
      node.connect(dest);
      if (wetGain !== 0) node.connect(this.reverbSend);
    }
  };

  /* ==================== Southern Zhejiang Folk Instrument Synthesizers ==================== */

  /* 1. 竹笛 (Bamboo Dizi): pure woodwind fundamental + 2nd/3rd harmonics + breath chiff + vibrato */
  ZhejiangAudio.prototype._playDizi = function (t, midi, durSec, vel, panPos, useLeadBus) {
    var ctx = this.ctx;
    var f = midiToFreq(midi);
    var d = Math.max(0.16, durSec);

    var o1 = ctx.createOscillator();
    o1.type = 'sine';
    o1.frequency.setValueAtTime(f * 0.992, t);
    o1.frequency.exponentialRampToValueAtTime(f, t + 0.045);

    var o2 = ctx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.setValueAtTime(f * 2.0, t);
    var h2 = ctx.createGain();
    h2.gain.value = 0.22;

    var o3 = ctx.createOscillator();
    o3.type = 'sine';
    o3.frequency.setValueAtTime(f * 3.0, t);
    var h3 = ctx.createGain();
    h3.gain.value = 0.06;

    // Expressive bamboo-membrane vibrato
    var vib = ctx.createOscillator();
    vib.frequency.value = 5.4;
    var vibG = ctx.createGain();
    vibG.gain.setValueAtTime(0.0, t);
    vibG.gain.linearRampToValueAtTime(f * 0.011, t + Math.min(0.28, d * 0.55));
    vib.connect(vibG);
    vibG.connect(o1.frequency);
    vibG.connect(o2.frequency);

    // Subtle airy flute breath chiff
    var breath = null;
    if (this.noiseBuf) {
      breath = ctx.createBufferSource();
      breath.buffer = this.noiseBuf;
      var bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(Math.min(4800, f * 2.4), t);
      bp.Q.value = 3.2;
      var bg = ctx.createGain();
      bg.gain.setValueAtTime(0.0001, t);
      bg.gain.linearRampToValueAtTime(0.042 * vel, t + 0.03);
      bg.gain.exponentialRampToValueAtTime(0.004 * vel, t + Math.min(0.22, d));
      bg.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.08);
      breath.connect(bp); bp.connect(bg);
      this._connectPanned(bg, panPos, useLeadBus ? this.leadBus : this.musicBus);
      breath.start(t);
      breath.stop(t + d + 0.12);
    }

    var env = ctx.createGain();
    var peak = 0.115 * vel;
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(peak, t + 0.045);
    env.gain.setValueAtTime(peak * 0.88, t + Math.max(0.06, d * 0.72));
    env.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.22);

    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(5400, f * 4.2), t);

    o1.connect(lp);
    o2.connect(h2); h2.connect(lp);
    o3.connect(h3); h3.connect(lp);
    lp.connect(env);

    this._connectPanned(env, panPos, useLeadBus ? this.leadBus : this.musicBus);

    o1.start(t); o2.start(t); o3.start(t); vib.start(t);
    var stopAt = t + d + 0.28;
    o1.stop(stopAt); o2.stop(stopAt); o3.stop(stopAt); vib.stop(stopAt);
  };

  /* 2. 古筝 (Guzheng): silk-steel plucked string with shimmering fingernail transient & warm body decay */
  ZhejiangAudio.prototype._playGuzheng = function (t, midi, durSec, vel, panPos, bus) {
    var ctx = this.ctx;
    var f = midiToFreq(midi);
    var d = Math.max(0.45, durSec);

    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(6200, f * 6.5), t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(380, f * 1.45), t + Math.min(2.4, d + 0.5));
    lp.Q.value = 1.1;

    var o1 = ctx.createOscillator();
    o1.type = 'sawtooth';
    o1.frequency.setValueAtTime(f, t);

    var o2 = ctx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.setValueAtTime(f * 2.001, t);
    var h2 = ctx.createGain();
    h2.gain.value = 0.30;

    var env = ctx.createGain();
    var peak = 0.095 * vel;
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(peak, t + 0.006);
    env.gain.exponentialRampToValueAtTime(peak * 0.34, t + Math.max(0.18, d * 0.35));
    env.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.95);

    o1.connect(lp);
    o2.connect(h2); h2.connect(lp);
    lp.connect(env);

    this._connectPanned(env, panPos, bus || this.musicBus);

    var stopAt = t + d + 1.05;
    o1.start(t); o2.start(t);
    o1.stop(stopAt); o2.stop(stopAt);
  };

  /* 3. 扬琴 / 琵琶 (Yangqin / Pipa): crisp bamboo-hammered / plucked metallic sparkle */
  ZhejiangAudio.prototype._playYangqin = function (t, midi, durSec, vel, panPos) {
    var ctx = this.ctx;
    var f = midiToFreq(midi);
    var d = Math.max(0.22, durSec);

    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(7200, f * 7.5), t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(600, f * 1.8), t + d + 0.35);

    var o1 = ctx.createOscillator();
    o1.type = 'triangle';
    o1.frequency.setValueAtTime(f, t);

    var o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.setValueAtTime(f * 3.004, t);
    var h2 = ctx.createGain();
    h2.gain.setValueAtTime(0.24, t);
    h2.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

    var env = ctx.createGain();
    var peak = 0.072 * vel;
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(peak, t + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.42);

    o1.connect(lp);
    o2.connect(h2); h2.connect(lp);
    lp.connect(env);
    this._connectPanned(env, panPos, this.musicBus);

    var stopAt = t + d + 0.48;
    o1.start(t); o2.start(t);
    o1.stop(stopAt); o2.stop(stopAt);
  };

  /* 4. 低音古筝 / 箫垫底 (Warm Pentatonic Bass & Silk Pad) */
  ZhejiangAudio.prototype._playBassGuzheng = function (t, midi, durSec, vel) {
    var ctx = this.ctx;
    var f = midiToFreq(midi);

    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(720, t);
    lp.frequency.exponentialRampToValueAtTime(220, t + durSec + 0.4);

    var o1 = ctx.createOscillator();
    o1.type = 'triangle';
    o1.frequency.setValueAtTime(f, t);

    var o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.setValueAtTime(f * 0.5, t);
    var subG = ctx.createGain();
    subG.gain.value = 0.36;

    var env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(0.16 * vel, t + 0.012);
    env.gain.exponentialRampToValueAtTime(0.055 * vel, t + durSec * 0.55);
    env.gain.exponentialRampToValueAtTime(0.0001, t + durSec + 0.55);

    o1.connect(lp);
    o2.connect(subG); subG.connect(lp);
    lp.connect(env);
    env.connect(this.musicBus);
    env.connect(this.reverbSend);

    o1.start(t); o2.start(t);
    o1.stop(t + durSec + 0.62);
    o2.stop(t + durSec + 0.62);
  };

  ZhejiangAudio.prototype._playSilkPad = function (t, notes, durSec) {
    var ctx = this.ctx;
    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(740, t);
    var env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.036, t + 0.42);
    env.gain.exponentialRampToValueAtTime(0.0001, t + durSec + 0.55);
    lp.connect(env);
    env.connect(this.musicBus);
    env.connect(this.reverbSend);

    for (var i = 0; i < notes.length; i++) {
      var o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(midiToFreq(notes[i]), t);
      o.detune.value = (i - 1.5) * 4.0;
      o.connect(lp);
      o.start(t);
      o.stop(t + durSec + 0.6);
    }
  };

  /* 5. Portal Luban Chapter Crossing SFX: 五声古筝刮奏 (Guzheng Glissando) + 木鱼轻叩 (Muyu) */
  ZhejiangAudio.prototype.playGuzhengGlissando = function (chapterIdx) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();

    var track = TRACKS[this.mode] || TRACKS.caicha;
    var sc = track.scale || G_PENTATONIC;
    var startIdx = clamp(3 + ((chapterIdx || 0) % 5), 0, sc.length - 6);
    var now = this.ctx.currentTime + 0.01;
    for (var i = 0; i < 5; i++) {
      var midi = sc[startIdx + i];
      var pan = -0.35 + i * 0.18;
      this._playGuzheng(now + i * 0.048, midi, 1.35, 0.52 + i * 0.06, pan, this.sfxBus);
    }
  };

  ZhejiangAudio.prototype.playMuyuTap = function (freqMul) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();

    var now = this.ctx.currentTime + 0.005;
    var f = 320 * (freqMul || 1.0);
    var o = this.ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(f * 1.18, now);
    o.frequency.exponentialRampToValueAtTime(f, now + 0.035);

    var bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = f * 1.3;
    bp.Q.value = 4.2;

    var g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.11, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    o.connect(bp); bp.connect(g);
    g.connect(this.sfxBus);
    g.connect(this.reverbSend);
    o.start(now);
    o.stop(now + 0.18);
  };

  /* Interactive Instrument 1: Dingbu Stepping-Stone Water-Piano (碇步琴桥) */
  ZhejiangAudio.prototype.playDingbuKey = function (index, isHigh, worldPos) {
    this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();

    var t = this.ctx.currentTime + 0.005;
    if (!this.enabled && this.master.gain.value < 0.3) {
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setValueAtTime(Math.max(0.001, this.master.gain.value), t);
      this.master.gain.linearRampToValueAtTime(0.72, t + 0.08);
      this.ambBus.gain.setValueAtTime(0.08, t);
    }

    var idx = clamp(index | 0, 0, DINGBU_SCALE.length - 1);
    var midi = isHigh ? DINGBU_SCALE[idx] : G_PENTATONIC[idx % G_PENTATONIC.length] - 12;
    var f = midiToFreq(midi);
    var panVal = clamp((idx / 26) * 1.4 - 0.7, -0.75, 0.75);

    this._playGuzheng(t, midi, isHigh ? 1.8 : 1.5, isHigh ? 1.0 : 0.92, panVal, this.sfxBus);

    var nodeIdx = clamp(Math.floor((idx / 27) * 8), 0, 7);
    this._frame.chordEnergy[nodeIdx] = 1.0;
    this._frame.segImpulses[nodeIdx] = Math.max(this._frame.segImpulses[nodeIdx], isHigh ? 1.15 : 0.95);
    this._frame.activeNodeIndex = nodeIdx;
    this._frame.activeNodeX = ARCH_NODES[nodeIdx].x;
    this._synthHighPulse = Math.min(1, this._synthHighPulse + 0.65);
    this._targetVoice[isHigh ? 3 : 1] = Math.min(1, this._targetVoice[isHigh ? 3 : 1] + 0.85);

    this._emitNote({
      source: 'dingbu',
      voice: isHigh ? 3 : 1,
      midi: midi,
      freq: f,
      velocity: 0.95,
      isHigh: isHigh,
      keyIndex: idx,
      stoneIndex: idx,
      nodeIndex: nodeIdx,
      worldPos: worldPos || { x: (idx - 13) * 1.2, y: 0.4, z: 19.8 }
    });
  };

  /* Interactive Instrument 2: Woven Timber Arch Strumming (编木如弦) */
  ZhejiangAudio.prototype.playArchTimber = function (system, ribIdx, xNorm, worldPos) {
    this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();

    var t = this.ctx.currentTime + 0.005;
    if (!this.enabled && this.master.gain.value < 0.3) {
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setValueAtTime(Math.max(0.001, this.master.gain.value), t);
      this.master.gain.linearRampToValueAtTime(0.72, t + 0.08);
      this.ambBus.gain.setValueAtTime(0.08, t);
    }

    var pIdx = clamp(Math.floor((xNorm * 0.5 + 0.5) * 10) + (system === 'san' ? 0 : 4), 0, G_PENTATONIC.length - 1);
    var midi = G_PENTATONIC[pIdx];
    var f = midiToFreq(midi);
    this._playGuzheng(t, midi, 2.0, 0.95, clamp(xNorm * 0.6, -0.65, 0.65), this.sfxBus);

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
      source: 'arch',
      system: system,
      voice: voice,
      midi: midi,
      freq: f,
      velocity: 0.90,
      nodeIndex: nodeIdx,
      stoneIndex: midiToStoneIndex(midi),
      nodeX: worldPos ? worldPos.x : 0,
      worldPos: worldPos || { x: 0, y: 9.8, z: 0 }
    });
  };

  /* ==================== 25ms Lookahead Southern Zhejiang Folk Scheduler ==================== */
  ZhejiangAudio.prototype._playFolkNote = function (time, note, stepDur, voiceId) {
    var durSec = note.dur * stepDur;
    var isLead = (voiceId === 1 && note.inst === 'dizi') || (voiceId === 3 && note.inst === 'dizi');
    if (note.inst === 'dizi') {
      this._playDizi(time, note.midi, durSec, note.vel, note.pan, isLead);
    } else if (note.inst === 'yangqin') {
      this._playYangqin(time, note.midi, durSec, note.vel, note.pan);
    } else {
      this._playGuzheng(time, note.midi, durSec, note.vel, note.pan);
    }
  };

  ZhejiangAudio.prototype._scheduleStep = function (stepNum, time) {
    var score = SCORES[this.mode];
    if (!score) return;

    var stepDur = 60.0 / this.bpm / 4.0;
    var sIdx = stepNum % score.length;
    var cSteps = score.chordSteps || 16;
    var actIndex = Math.floor((sIdx / score.length) * 4) % 4;
    var self = this;

    // 1. Ground Bass Guzheng & Silk Pad every bar (drives the 8 bridge/landscape anchors)
    if (sIdx % cSteps === 0) {
      var chordIdx = Math.floor(sIdx / cSteps) % 8;
      var bassMidi = score.bass[chordIdx];
      var node = ARCH_NODES[chordIdx];
      var bassStoneIdx = Math.round(2 + (chordIdx / 7) * 22);

      this._playBassGuzheng(time, bassMidi, stepDur * (cSteps - 0.5), 0.92);
      this._playSilkPad(time, score.chords[chordIdx], stepDur * (cSteps - 0.5));

      var delayMs = Math.max(0, (time - this.ctx.currentTime) * 1000);
      var modeSnap = this.mode;
      setTimeout(function () {
        if (!self.enabled || self.mode !== modeSnap) return;
        self._frame.activeNodeIndex = chordIdx;
        self._frame.activeNodeX = node.x;
        self._frame.actIndex = actIndex;
        self._frame.chordEnergy[chordIdx] = 1.0;
        self._frame.segImpulses[chordIdx] = Math.max(self._frame.segImpulses[chordIdx], 1.15);
        self._synthBassPulse = 1.0;
        self._targetVoice[0] = 1.0;
        self._emitNote({
          source: 'canon_bass',
          voice: 0,
          midi: bassMidi,
          freq: midiToFreq(bassMidi),
          velocity: 0.94,
          nodeIndex: chordIdx,
          stoneIndex: bassStoneIdx,
          isHigh: false,
          nodeX: node.x,
          worldPos: { x: node.x, y: node.y, z: node.z }
        });
      }, delayMs);
    }

    // 2. Three Folk Voices: Lead (Voice 1), Accompaniment/Answer (Voice 2), High Ornaments (Voice 3)
    var layers = [
      { v: 1, note: score.lead[sIdx] },
      { v: 2, note: score.acc[sIdx] },
      { v: 3, note: score.high[sIdx] }
    ];

    for (var i = 0; i < layers.length; i++) {
      var ln = layers[i].note;
      if (!ln) continue;
      var voiceId = layers[i].v;
      this._playFolkNote(time, ln, stepDur, voiceId);

      (function (vId, nObj, sTime, mSnap) {
        var dMs = Math.max(0, (sTime - self.ctx.currentTime) * 1000);
        setTimeout(function () {
          if (!self.enabled || self.mode !== mSnap) return;
          self._targetVoice[vId] = Math.min(1.0, self._targetVoice[vId] + nObj.vel * 0.88);
          if (nObj.midi >= 76) self._synthHighPulse = Math.min(1.0, self._synthHighPulse + 0.56);
          else self._synthMidPulse = Math.min(1.0, self._synthMidPulse + 0.56);

          var stoneIdx = nObj.side === 'west'
            ? clamp(Math.round(((nObj.midi - 66) / 18.0) * 12), 1, 12)
            : (nObj.side === 'east'
              ? clamp(14 + Math.round(((nObj.midi - 66) / 18.0) * 12), 14, 25)
              : midiToStoneIndex(nObj.midi));
          var nodeIdx = midiToSegIndex(nObj.midi, nObj.side);
          self._frame.chordEnergy[nodeIdx] = Math.max(self._frame.chordEnergy[nodeIdx], 0.72 * nObj.vel);
          self._frame.segImpulses[nodeIdx] = Math.max(self._frame.segImpulses[nodeIdx], 0.68 + 0.24 * nObj.vel);

          self._emitNote({
            source: 'canon_voice',
            voice: vId,
            midi: nObj.midi,
            freq: midiToFreq(nObj.midi),
            velocity: nObj.vel,
            stoneIndex: stoneIdx,
            isHigh: true,
            nodeIndex: nodeIdx,
            nodeX: ARCH_NODES[nodeIdx].x
          });
        }, dMs);
      })(voiceId, ln, time, this.mode);
    }
  };

  ZhejiangAudio.prototype._schedulerTick = function () {
    if (!this.ctx || !this.enabled) return;
    if (this.mode === 'custom') return;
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
  ZhejiangAudio.prototype.loadLocalFile = function (file) {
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
    return this._audioEl.play().then(function () {
      return self.trackName;
    });
  };

  /* ==================== Playback & Track Switching ==================== */
  ZhejiangAudio.prototype._applyMasterFade = function (on) {
    if (!this.ctx || !this.master) return;
    var t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), t);
    this.master.gain.linearRampToValueAtTime(on ? 0.78 : 0.0001, t + (on ? 0.50 : 0.40));

    if (this.ambBus) {
      this.ambBus.gain.cancelScheduledValues(t);
      this.ambBus.gain.setValueAtTime(this.ambBus.gain.value, t);
      var ambTarget = !on ? 0.0001 : (this.mode === 'custom' ? 0.06 : (this.mode === 'yuzhou' ? 0.34 : 0.24));
      this.ambBus.gain.linearRampToValueAtTime(ambTarget, t + 0.5);
    }
  };

  ZhejiangAudio.prototype._ensureTimer = function () {
    if (this._timer) return;
    var self = this;
    this._timer = setInterval(function () { self._schedulerTick(); }, 25);
  };

  ZhejiangAudio.prototype.setMode = function (newMode) {
    // Legacy alias compatibility
    if (newMode === 'canon') newMode = 'caicha';
    if (newMode === 'ambient') newMode = 'yuzhou';
    if (!TRACKS[newMode] && newMode !== 'custom') return this.mode;
    if (newMode === 'custom' && !this._audioEl) return this.mode;

    this.init();
    this.mode = newMode;

    if (this._audioEl) {
      if (newMode === 'custom' && this.enabled) this._audioEl.play().catch(function () {});
      else this._audioEl.pause();
    }

    if (TRACKS[newMode]) {
      this.bpm = TRACKS[newMode].bpm;
      this.trackName = TRACKS[newMode].fullTitle;
      this._stepCounter = 0;
      if (this.ctx) this._nextStepTime = this.ctx.currentTime + 0.08;
    }

    this._frame.mode = this.mode;
    this._frame.trackName = this.trackName;
    if (this.enabled) this._applyMasterFade(true);
    return this.mode;
  };

  ZhejiangAudio.prototype.getTrackMeta = function () {
    if (this.mode === 'custom') {
      return { id: 'custom', title: '本地音频', fullTitle: this.trackName, shortTag: '本地声源', acts: ['实时频谱驱动'] };
    }
    return TRACKS[this.mode] || TRACKS.caicha;
  };

  ZhejiangAudio.prototype.start = function (optMode) {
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

  ZhejiangAudio.prototype.stop = function () {
    this.enabled = false;
    if (this._audioEl) this._audioEl.pause();
    this._applyMasterFade(false);
    return false;
  };

  ZhejiangAudio.prototype.toggle = function () {
    return this.enabled ? this.stop() : this.start();
  };

  ZhejiangAudio.prototype.restart = function () {
    this._stepCounter = 0;
    if (this.ctx) this._nextStepTime = this.ctx.currentTime + 0.06;
    if (!this.enabled) this.start(this.mode);
  };
  ZhejiangAudio.prototype.restartCanon = ZhejiangAudio.prototype.restart;

  /* ==================== Per-Frame Smoothed Audio Telemetry ==================== */
  ZhejiangAudio.prototype.getFrame = function (dt) {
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
      rawBass = (bSum / (4 * 255));
      rawMid  = (mSum / (17 * 255));
      rawHigh = (hSum / (65 * 255));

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
        var b0 = f.bins27[cb * 3] || 0;
        var b1 = f.bins27[cb * 3 + 1] || 0;
        var b2 = f.bins27[Math.min(26, cb * 3 + 2)] || 0;
        var bVal = clamp(((b0 + b1 + b2) / 3.0) * 1.35, 0, 1);
        f.segBands8[cb] = bVal;
        f.chordEnergy[cb] = Math.max(f.chordEnergy[cb], bVal);
        if (bVal > maxVal) { maxVal = bVal; maxIdx = cb; }
      }
      f.activeNodeIndex = maxIdx;
      f.activeNodeX = ARCH_NODES[maxIdx].x;
      f.climax += (clamp(f.energy * 1.25, 0, 1) - f.climax) * Math.min(1, d * 2.2);
    } else if (this.enabled) {
      var targetClimax = f.actIndex === 3 ? 0.92 : (f.actIndex === 2 ? 0.62 : (f.actIndex === 1 ? 0.38 : 0.22));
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

  global.ZhejiangAudio = ZhejiangAudio;
  global.ShowcaseAudio = ZhejiangAudio;
})(window);
