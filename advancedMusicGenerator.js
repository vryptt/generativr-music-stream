// advancedMusicGenerator.js
// Advanced procedural music generation dengan multiple instruments dan effects

class AdvancedMusicGenerator {
  constructor() {
    this.bpm = 75;
    this.sampleRate = 48000;
    this.time = 0;
    
    // Musical scales
    this.scales = {
      major: [0, 2, 4, 5, 7, 9, 11],
      minor: [0, 2, 3, 5, 7, 8, 10],
      pentatonicMajor: [0, 2, 4, 7, 9],
      pentatonicMinor: [0, 3, 5, 7, 10],
      harmonicMinor: [0, 2, 3, 5, 7, 8, 11],
      dorian: [0, 2, 3, 5, 7, 9, 10],
      lydian: [0, 2, 4, 6, 7, 9, 11]
    };
    
    this.currentScale = this.scales.pentatonicMajor;
    
    // Chord progressions
    this.progressions = {
      popular: [[0, 7, 9, 5], [0, 5, 9, 7]], // I-V-vi-IV, I-IV-vi-V
      jazz: [[2, 7, 0, 5], [2, 7, 0, 0]], // ii-V-I-IV, ii-V-I-I
      emotional: [[9, 0, 5, 7], [9, 5, 0, 7]], // vi-I-IV-V, vi-IV-I-V
      ambient: [[0, 5, 9, 5], [0, 7, 9, 0]] // I-IV-vi-IV, I-V-vi-I
    };
    
    this.currentProgressionType = 'ambient';
    this.currentProgression = this.progressions.ambient[0];
    this.currentChordIndex = 0;
    this.chordChangeProbability = 0.15;
    
    // Instruments state
    this.instruments = {
      piano: { enabled: true, volume: 0.4, octaveRange: [3, 5] },
      strings: { enabled: true, volume: 0.3, octaveRange: [4, 6] },
      pad: { enabled: true, volume: 0.25, octaveRange: [2, 4] },
      bass: { enabled: true, volume: 0.35, octaveRange: [1, 2] }
    };
    
    // Effects state
    this.effects = {
      reverb: { enabled: true, decay: 0.3, mix: 0.35 },
      delay: { enabled: true, time: 0.15, feedback: 0.4, mix: 0.25 },
      chorus: { enabled: true, depth: 0.02, rate: 0.5, mix: 0.2 },
      lowpass: { enabled: true, cutoff: 0.85 }
    };
    
    // Generative parameters
    this.markovChain = this.buildMarkovChain();
    this.lastNote = 0;
    this.rhythmPattern = [1, 0, 1, 0, 1, 0, 0, 1]; // Beat pattern
    this.beatIndex = 0;
    
    // Melody memory for coherence
    this.melodyHistory = [];
    this.maxHistoryLength = 8;
  }
  
  buildMarkovChain() {
    // Markov chain for note transitions
    return {
      0: [0, 2, 4], // Root -> Root, Second, Third
      2: [0, 2, 4, 5], // Second -> various
      4: [2, 4, 5, 7], // Third -> various
      5: [4, 5, 7], // Fourth -> various
      7: [5, 7, 9], // Fifth -> various
      9: [7, 9, 11], // Sixth -> various
      11: [9, 11, 0] // Seventh -> various
    };
  }
  
  getNextNoteFromMarkov(currentNote) {
    const scaleDegree = currentNote % 12;
    const possibleNotes = this.markovChain[scaleDegree] || [0, 4, 7];
    return possibleNotes[Math.floor(Math.random() * possibleNotes.length)];
  }
  
  generateMelodyNote(instrument) {
    const chordRoot = this.currentProgression[this.currentChordIndex];
    const scaleNote = this.currentScale[chordRoot % this.currentScale.length];
    
    // Use Markov chain for melody progression
    let nextScaleDegree;
    if (Math.random() > 0.6 && this.melodyHistory.length > 0) {
      // Follow Markov chain
      nextScaleDegree = this.getNextNoteFromMarkov(this.lastNote);
    } else {
      // Choose from chord tones
      const chordTones = [
        chordRoot,
        (chordRoot + 2) % this.currentScale.length,
        (chordRoot + 4) % this.currentScale.length
      ];
      nextScaleDegree = chordTones[Math.floor(Math.random() * chordTones.length)];
    }
    
    const octaveMin = instrument.octaveRange[0];
    const octaveMax = instrument.octaveRange[1];
    const octave = octaveMin + Math.floor(Math.random() * (octaveMax - octaveMin + 1));
    
    const note = this.currentScale[nextScaleDegree % this.currentScale.length] + (octave * 12);
    
    this.lastNote = nextScaleDegree;
    this.melodyHistory.push(note);
    if (this.melodyHistory.length > this.maxHistoryLength) {
      this.melodyHistory.shift();
    }
    
    return note;
  }
  
  advanceChordProgression() {
    if (Math.random() < this.chordChangeProbability) {
      this.currentChordIndex = (this.currentChordIndex + 1) % this.currentProgression.length;
      
      // Occasionally switch progression
      if (this.currentChordIndex === 0 && Math.random() < 0.3) {
        const progressions = this.progressions[this.currentProgressionType];
        this.currentProgression = progressions[Math.floor(Math.random() * progressions.length)];
      }
    }
  }
  
  midiToFreq(note) {
    return 440 * Math.pow(2, (note - 69) / 12);
  }
  
  // Advanced ADSR envelope with custom shapes
  adsr(t, duration, attackTime = 0.1, decayTime = 0.2, sustainLevel = 0.7, releaseTime = 0.3) {
    const attack = duration * attackTime;
    const decay = duration * decayTime;
    const release = duration * releaseTime;
    
    if (t < attack) {
      // Exponential attack
      return Math.pow(t / attack, 0.5);
    }
    if (t < attack + decay) {
      // Exponential decay
      const decayProgress = (t - attack) / decay;
      return 1 - (1 - sustainLevel) * Math.pow(decayProgress, 2);
    }
    if (t < duration - release) {
      return sustainLevel;
    }
    // Exponential release
    const releaseProgress = (t - (duration - release)) / release;
    return sustainLevel * Math.pow(1 - releaseProgress, 2);
  }
  
  // Piano synthesis with realistic timbre
  synthesizePiano(freq, t, duration, velocity = 0.8) {
    const envelope = this.adsr(t, duration, 0.05, 0.15, 0.6, 0.25);
    const phase = this.time * freq / this.sampleRate;
    
    // Multiple harmonics for piano-like sound
    let sample = 0;
    const harmonics = [
      { mult: 1, amp: 1.0 },
      { mult: 2, amp: 0.5 },
      { mult: 3, amp: 0.3 },
      { mult: 4, amp: 0.2 },
      { mult: 5, amp: 0.1 },
      { mult: 6, amp: 0.05 }
    ];
    
    for (const h of harmonics) {
      sample += Math.sin(2 * Math.PI * phase * h.mult) * h.amp;
    }
    
    // Add subtle inharmonicity (makes it more piano-like)
    sample += Math.sin(2 * Math.PI * phase * 2.01) * 0.15;
    
    return sample * envelope * velocity;
  }
  
  // String section synthesis
  synthesizeStrings(freq, t, duration) {
    const envelope = this.adsr(t, duration, 0.15, 0.2, 0.8, 0.4);
    const phase = this.time * freq / this.sampleRate;
    
    // Sawtooth-like wave for strings
    let sample = 0;
    for (let h = 1; h <= 6; h++) {
      sample += Math.sin(2 * Math.PI * phase * h) / h;
    }
    
    // Add vibrato
    const vibrato = Math.sin(2 * Math.PI * this.time * 5 / this.sampleRate) * 0.005;
    sample *= 1 + vibrato;
    
    return sample * envelope * 0.5;
  }
  
  // Pad synthesis with detuned oscillators
  synthesizePad(freq, t, duration) {
    const envelope = this.adsr(t, duration, 0.3, 0.3, 0.9, 0.5);
    const phase = this.time * freq / this.sampleRate;
    
    // Multiple detuned oscillators
    let sample = 0;
    const detunes = [-0.02, -0.01, 0, 0.01, 0.02];
    
    for (const detune of detunes) {
      const detunePhase = this.time * freq * (1 + detune) / this.sampleRate;
      sample += Math.sin(2 * Math.PI * detunePhase) * 0.2;
    }
    
    // Add filtered noise for texture
    const noise = (Math.random() * 2 - 1) * 0.05;
    sample += noise;
    
    return sample * envelope;
  }
  
  // Bass synthesis
  synthesizeBass(freq, t, duration) {
    const envelope = this.adsr(t, duration, 0.08, 0.15, 0.7, 0.2);
    const phase = this.time * freq / this.sampleRate;
    
    // Sine wave with sub-harmonic
    let sample = Math.sin(2 * Math.PI * phase);
    sample += Math.sin(2 * Math.PI * phase * 0.5) * 0.5; // Sub-octave
    sample += Math.sin(2 * Math.PI * phase * 2) * 0.3; // First harmonic
    
    return sample * envelope * 0.6;
  }
  
  // Apply reverb effect
  applyReverb(buffer, sample, i) {
    if (!this.effects.reverb.enabled) return sample;
    
    const delay = this.sampleRate * this.effects.reverb.decay;
    if (i > delay) {
      const delayedSample = buffer.readInt16LE((i - Math.floor(delay)) * 2) / 32768;
      sample += delayedSample * this.effects.reverb.mix;
    }
    
    return sample;
  }
  
  // Apply delay effect
  applyDelay(buffer, sample, i) {
    if (!this.effects.delay.enabled) return sample;
    
    const delayTime = this.sampleRate * this.effects.delay.time;
    if (i > delayTime) {
      const delayedSample = buffer.readInt16LE((i - Math.floor(delayTime)) * 2) / 32768;
      sample += delayedSample * this.effects.delay.feedback * this.effects.delay.mix;
    }
    
    return sample;
  }
  
  // Apply lowpass filter
  applyLowpass(sample, lastSample) {
    if (!this.effects.lowpass.enabled) return sample;
    
    const cutoff = this.effects.lowpass.cutoff;
    return sample * cutoff + lastSample * (1 - cutoff);
  }
  
  generateAudioBuffer(duration) {
    const samples = Math.floor(duration * this.sampleRate);
    const buffer = Buffer.alloc(samples * 2); // 16-bit audio
    
    const beatsPerSecond = this.bpm / 60;
    const beatDuration = this.sampleRate / beatsPerSecond;
    const noteDuration = beatDuration * 2; // Half note
    
    let lastSample = 0;
    
    for (let i = 0; i < samples; i++) {
      let sample = 0;
      const beatPosition = (i % beatDuration) / beatDuration;
      const notePosition = i % noteDuration;
      
      // Check if we should play a note based on rhythm pattern
      const currentBeat = Math.floor((i / beatDuration)) % this.rhythmPattern.length;
      const shouldPlay = this.rhythmPattern[currentBeat] === 1;
      
      if (shouldPlay) {
        // Piano melody
        if (this.instruments.piano.enabled) {
          const pianoNote = this.generateMelodyNote(this.instruments.piano);
          const pianoFreq = this.midiToFreq(pianoNote);
          sample += this.synthesizePiano(pianoFreq, notePosition, noteDuration, 0.7) 
                   * this.instruments.piano.volume;
        }
        
        // Strings harmony
        if (this.instruments.strings.enabled && Math.random() > 0.3) {
          const stringsNote = this.generateMelodyNote(this.instruments.strings);
          const stringsFreq = this.midiToFreq(stringsNote);
          sample += this.synthesizeStrings(stringsFreq, notePosition, noteDuration) 
                   * this.instruments.strings.volume;
        }
      }
      
      // Pad (continuous)
      if (this.instruments.pad.enabled) {
        const padNote = this.currentScale[this.currentProgression[this.currentChordIndex] % this.currentScale.length] + (3 * 12);
        const padFreq = this.midiToFreq(padNote);
        sample += this.synthesizePad(padFreq, i, noteDuration * 4) 
                 * this.instruments.pad.volume;
      }
      
      // Bass (on downbeat)
      if (this.instruments.bass.enabled && beatPosition < 0.1) {
        const bassNote = this.currentScale[this.currentProgression[this.currentChordIndex] % this.currentScale.length] + (2 * 12);
        const bassFreq = this.midiToFreq(bassNote);
        sample += this.synthesizeBass(bassFreq, notePosition, beatDuration) 
                 * this.instruments.bass.volume;
      }
      
      // Apply effects
      sample = this.applyReverb(buffer, sample, i);
      sample = this.applyDelay(buffer, sample, i);
      sample = this.applyLowpass(sample, lastSample);
      
      lastSample = sample;
      
      // Advance progression
      if (i % Math.floor(beatDuration * 4) === 0) {
        this.advanceChordProgression();
      }
      
      // Clamp and write
      sample = Math.max(-1, Math.min(1, sample));
      buffer.writeInt16LE(Math.floor(sample * 32767), i * 2);
      
      this.time++;
    }
    
    return buffer;
  }
  
  // Control methods
  setScale(scaleName) {
    if (this.scales[scaleName]) {
      this.currentScale = this.scales[scaleName];
      console.log(`Scale changed to: ${scaleName}`);
    }
  }
  
  setProgression(progressionName) {
    if (this.progressions[progressionName]) {
      this.currentProgressionType = progressionName;
      this.currentProgression = this.progressions[progressionName][0];
      console.log(`Progression changed to: ${progressionName}`);
    }
  }
  
  setTempo(bpm) {
    this.bpm = Math.max(40, Math.min(180, bpm));
    console.log(`Tempo changed to: ${this.bpm} BPM`);
  }
  
  setInstrumentVolume(instrument, volume) {
    if (this.instruments[instrument]) {
      this.instruments[instrument].volume = Math.max(0, Math.min(1, volume));
    }
  }
  
  toggleInstrument(instrument) {
    if (this.instruments[instrument]) {
      this.instruments[instrument].enabled = !this.instruments[instrument].enabled;
      console.log(`${instrument}: ${this.instruments[instrument].enabled ? 'ON' : 'OFF'}`);
    }
  }
  
  setEffect(effectName, param, value) {
    if (this.effects[effectName] && this.effects[effectName][param] !== undefined) {
      this.effects[effectName][param] = value;
    }
  }
  
  getStatus() {
    return {
      bpm: this.bpm,
      scale: Object.keys(this.scales).find(key => this.scales[key] === this.currentScale),
      progression: this.currentProgressionType,
      currentChord: this.currentChordIndex,
      instruments: this.instruments,
      effects: this.effects
    };
  }
}

module.exports = AdvancedMusicGenerator;