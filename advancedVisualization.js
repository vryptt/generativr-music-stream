// advancedVisualization.js
// Advanced audio visualization dengan multiple styles dan particle effects

const { createCanvas } = require('canvas');

class AdvancedVisualization {
  constructor(width, height, fps = 30) {
    this.canvas = createCanvas(width, height);
    this.ctx = this.canvas.getContext('2d');
    this.width = width;
    this.height = height;
    this.fps = fps;
    
    // FFT configuration
    this.fftSize = 512;
    this.frequencyData = new Float32Array(this.fftSize);
    this.waveformData = new Float32Array(this.fftSize);
    this.smoothingFactor = 0.75;
    
    // Particle system
    this.particles = [];
    this.maxParticles = 100;
    
    // Animation state
    this.frame = 0;
    this.rotation = 0;
    this.bassEnergy = 0;
    this.trebleEnergy = 0;
    this.midEnergy = 0;
    
    // Color themes
    this.themes = {
      cyberpunk: {
        bg1: '#0a0a0a',
        bg2: '#1a0a2e',
        primary: '#ff006e',
        secondary: '#8338ec',
        accent: '#00f5ff'
      },
      ocean: {
        bg1: '#001220',
        bg2: '#003049',
        primary: '#00d4ff',
        secondary: '#0091ad',
        accent: '#00ffb3'
      },
      sunset: {
        bg1: '#1a0a0a',
        bg2: '#2d1b00',
        primary: '#ff6b35',
        secondary: '#f7931e',
        accent: '#ffd700'
      },
      forest: {
        bg1: '#0a1a0a',
        bg2: '#1a3a1a',
        primary: '#2eb82e',
        secondary: '#66cc66',
        accent: '#90ee90'
      },
      aurora: {
        bg1: '#0d0221',
        bg2: '#1b0a3d',
        primary: '#7b2cbf',
        secondary: '#00d4ff',
        accent: '#00ff88'
      }
    };
    
    this.currentTheme = this.themes.aurora;
    
    // Visualization settings
    this.settings = {
      showParticles: true,
      showWaveform: false,
      showSpectrum: true,
      showCircular: false,
      showPeakMeters: true,
      showTitle: true,
      glowIntensity: 15,
      barStyle: 'gradient', // gradient, solid, outline
      symmetry: true
    };
  }
  
  // Analyze audio buffer dengan FFT-like processing
  analyzeAudio(audioBuffer) {
    const samples = audioBuffer.length / 2;
    const windowSize = Math.min(this.fftSize, samples);
    
    // Simple frequency analysis (FFT approximation)
    for (let i = 0; i < this.fftSize; i++) {
      if (i < windowSize) {
        const sample = audioBuffer.readInt16LE(i * 2) / 32768;
        
        // Smooth the data
        this.frequencyData[i] = this.frequencyData[i] * this.smoothingFactor + 
                                Math.abs(sample) * (1 - this.smoothingFactor);
        this.waveformData[i] = sample;
      }
    }
    
    // Calculate energy bands
    this.bassEnergy = this.calculateBandEnergy(0, this.fftSize * 0.15);
    this.midEnergy = this.calculateBandEnergy(this.fftSize * 0.15, this.fftSize * 0.5);
    this.trebleEnergy = this.calculateBandEnergy(this.fftSize * 0.5, this.fftSize);
    
    // Update particles based on audio
    this.updateParticles();
  }
  
  calculateBandEnergy(start, end) {
    let sum = 0;
    for (let i = Math.floor(start); i < Math.floor(end); i++) {
      sum += this.frequencyData[i];
    }
    return sum / (end - start);
  }
  
  // Particle system
  updateParticles() {
    if (!this.settings.showParticles) return;
    
    // Create new particles based on bass energy
    if (this.bassEnergy > 0.3 && this.particles.length < this.maxParticles) {
      this.particles.push({
        x: this.width / 2 + (Math.random() - 0.5) * 200,
        y: this.height / 2 + (Math.random() - 0.5) * 200,
        vx: (Math.random() - 0.5) * 5,
        vy: (Math.random() - 0.5) * 5,
        size: Math.random() * 4 + 2,
        life: 1.0,
        color: this.currentTheme.accent
      });
    }
    
    // Update existing particles
    this.particles = this.particles.filter(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.01;
      p.size *= 0.98;
      return p.life > 0;
    });
  }
  
  drawParticles() {
    if (!this.settings.showParticles) return;
    
    const ctx = this.ctx;
    for (const p of this.particles) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = `${p.color}${Math.floor(p.life * 255).toString(16).padStart(2, '0')}`;
      ctx.fill();
      
      // Glow effect
      ctx.shadowBlur = 10;
      ctx.shadowColor = p.color;
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }
  
  // Background rendering
  drawBackground() {
    const ctx = this.ctx;
    
    // Animated gradient background
    const gradient = ctx.createRadialGradient(
      this.width / 2, this.height / 2, 0,
      this.width / 2, this.height / 2, this.width / 2
    );
    
    // Pulse effect based on bass
    const pulseScale = 1 + this.bassEnergy * 0.3;
    
    gradient.addColorStop(0, this.currentTheme.bg2);
    gradient.addColorStop(pulseScale * 0.5, this.currentTheme.bg1);
    gradient.addColorStop(1, '#000000');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);
  }
  
  // Spectrum analyzer rendering
  drawSpectrum() {
    if (!this.settings.showSpectrum) return;
    
    const ctx = this.ctx;
    const barCount = this.fftSize / 2;
    const barWidth = this.width / barCount;
    
    // Create gradient for bars
    const barGradient = ctx.createLinearGradient(0, this.height, 0, 0);
    barGradient.addColorStop(0, this.currentTheme.primary);
    barGradient.addColorStop(0.5, this.currentTheme.secondary);
    barGradient.addColorStop(1, this.currentTheme.accent);
    
    for (let i = 0; i < barCount; i++) {
      const barHeight = this.frequencyData[i] * this.height * 0.7;
      const x = i * barWidth;
      const y = this.height - barHeight;
      
      // Draw bar
      if (this.settings.barStyle === 'gradient') {
        ctx.fillStyle = barGradient;
        ctx.fillRect(x, y, barWidth - 2, barHeight);
      } else if (this.settings.barStyle === 'outline') {
        ctx.strokeStyle = this.currentTheme.primary;
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, barWidth - 2, barHeight);
      }
      
      // Glow effect
      if (barHeight > this.height * 0.3) {
        ctx.shadowBlur = this.settings.glowIntensity;
        ctx.shadowColor = this.currentTheme.accent;
        ctx.fillRect(x, y, barWidth - 2, barHeight);
        ctx.shadowBlur = 0;
      }
      
      // Draw symmetry (mirror effect)
      if (this.settings.symmetry) {
        ctx.fillStyle = barGradient;
        ctx.globalAlpha = 0.3;
        ctx.fillRect(x, 0, barWidth - 2, barHeight * 0.5);
        ctx.globalAlpha = 1;
      }
    }
  }
  
  // Waveform rendering
  drawWaveform() {
    if (!this.settings.showWaveform) return;
    
    const ctx = this.ctx;
    const centerY = this.height / 2;
    const amplitude = this.height * 0.3;
    
    ctx.strokeStyle = this.currentTheme.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    
    for (let i = 0; i < this.fftSize; i++) {
      const x = (i / this.fftSize) * this.width;
      const y = centerY + this.waveformData[i] * amplitude;
      
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    
    ctx.stroke();
    
    // Glow effect
    ctx.shadowBlur = 20;
    ctx.shadowColor = this.currentTheme.accent;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  
  // Circular spectrum rendering
  drawCircular() {
    if (!this.settings.showCircular) return;
    
    const ctx = this.ctx;
    const centerX = this.width / 2;
    const centerY = this.height / 2;
    const baseRadius = Math.min(this.width, this.height) * 0.25;
    
    // Rotate over time
    this.rotation += 0.5;
    
    for (let i = 0; i < this.fftSize; i++) {
      const angle = (i / this.fftSize) * Math.PI * 2 + this.rotation * Math.PI / 180;
      const barLength = this.frequencyData[i] * 200;
      
      const x1 = centerX + Math.cos(angle) * baseRadius;
      const y1 = centerY + Math.sin(angle) * baseRadius;
      const x2 = centerX + Math.cos(angle) * (baseRadius + barLength);
      const y2 = centerY + Math.sin(angle) * (baseRadius + barLength);
      
      // Color based on frequency
      const hue = (i / this.fftSize) * 360;
      ctx.strokeStyle = `hsl(${hue}, 100%, 60%)`;
      ctx.lineWidth = 2;
      ctx.shadowBlur = 5;
      ctx.shadowColor = ctx.strokeStyle;
      
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    
    ctx.shadowBlur = 0;
  }
  
  // Peak meters (VU meters)
  drawPeakMeters() {
    if (!this.settings.showPeakMeters) return;
    
    const ctx = this.ctx;
    const meterWidth = 300;
    const meterHeight = 20;
    const meterX = this.width - meterWidth - 30;
    const meterY = 30;
    
    // Bass meter
    this.drawMeter(ctx, meterX, meterY, meterWidth, meterHeight, this.bassEnergy, 'BASS', this.currentTheme.primary);
    
    // Mid meter
    this.drawMeter(ctx, meterX, meterY + 30, meterWidth, meterHeight, this.midEnergy, 'MID', this.currentTheme.secondary);
    
    // Treble meter
    this.drawMeter(ctx, meterX, meterY + 60, meterWidth, meterHeight, this.trebleEnergy, 'TREBLE', this.currentTheme.accent);
  }
  
  drawMeter(ctx, x, y, width, height, level, label, color) {
    // Background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(x, y, width, height);
    
    // Level bar
    const levelWidth = Math.min(level * 2, 1) * width;
    const gradient = ctx.createLinearGradient(x, 0, x + width, 0);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, this.currentTheme.accent);
    
    ctx.fillStyle = gradient;
    ctx.fillRect(x, y, levelWidth, height);
    
    // Border
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, width, height);
    
    // Label
    ctx.fillStyle = 'white';
    ctx.font = 'bold 12px Arial';
    ctx.fillText(label, x - 50, y + 15);
  }
  
  // Title overlay
  drawTitle() {
    if (!this.settings.showTitle) return;
    
    const ctx = this.ctx;
    
    // Main title with glow
    ctx.shadowBlur = 20;
    ctx.shadowColor = this.currentTheme.accent;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.font = 'bold 48px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Generative Music Stream', this.width / 2, 80);
    
    // Subtitle
    ctx.shadowBlur = 10;
    ctx.font = '24px Arial';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.fillText('Procedural Ambient Composition', this.width / 2, 120);
    
    ctx.shadowBlur = 0;
    ctx.textAlign = 'left';
  }
  
  // Frequency spectrum bars with logarithmic scale
  drawLogarithmicSpectrum() {
    const ctx = this.ctx;
    const numBars = 64;
    const barWidth = this.width / numBars;
    
    for (let i = 0; i < numBars; i++) {
      // Logarithmic frequency mapping
      const freqIndex = Math.floor(Math.pow(i / numBars, 2) * this.fftSize);
      const barHeight = this.frequencyData[freqIndex] * this.height * 0.8;
      const x = i * barWidth;
      const y = this.height - barHeight;
      
      // Color based on frequency
      const hue = (i / numBars) * 280; // Blue to purple range
      ctx.fillStyle = `hsla(${hue}, 80%, 60%, 0.9)`;
      ctx.fillRect(x + 1, y, barWidth - 2, barHeight);
      
      // Peak cap
      if (barHeight > 10) {
        ctx.fillStyle = this.currentTheme.accent;
        ctx.fillRect(x + 1, y - 3, barWidth - 2, 3);
      }
    }
  }
  
  // Render based on selected style
  render(style = 'spectrum') {
    this.frame++;
    
    // Clear and draw background
    this.drawBackground();
    
    // Draw main visualization
    switch (style) {
      case 'spectrum':
        this.drawSpectrum();
        break;
      case 'waveform':
        this.drawWaveform();
        break;
      case 'circular':
        this.drawCircular();
        break;
      case 'logarithmic':
        this.drawLogarithmicSpectrum();
        break;
      case 'hybrid':
        this.drawSpectrum();
        this.drawCircular();
        break;
    }
    
    // Draw overlays
    this.drawParticles();
    this.drawPeakMeters();
    this.drawTitle();
    
    return this.canvas.toBuffer('raw');
  }
  
  // Control methods
  setTheme(themeName) {
    if (this.themes[themeName]) {
      this.currentTheme = this.themes[themeName];
      console.log(`Theme changed to: ${themeName}`);
    }
  }
  
  toggleSetting(setting) {
    if (this.settings[setting] !== undefined) {
      this.settings[setting] = !this.settings[setting];
      console.log(`${setting}: ${this.settings[setting] ? 'ON' : 'OFF'}`);
    }
  }
  
  setSetting(setting, value) {
    if (this.settings[setting] !== undefined) {
      this.settings[setting] = value;
    }
  }
  
  getStatus() {
    return {
      theme: Object.keys(this.themes).find(key => this.themes[key] === this.currentTheme),
      settings: this.settings,
      energyLevels: {
        bass: this.bassEnergy.toFixed(2),
        mid: this.midEnergy.toFixed(2),
        treble: this.trebleEnergy.toFixed(2)
      },
      particles: this.particles.length,
      frame: this.frame
    };
  }
}

module.exports = AdvancedVisualization;