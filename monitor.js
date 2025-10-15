// monitor.js
// Real-time monitoring script

const http = require('http');

class StreamMonitor {
  constructor(host = 'localhost', port = 3000) {
    this.host = host;
    this.port = port;
    this.history = [];
    this.maxHistory = 60; // Keep 60 data points
  }
  
  async fetchStatus() {
    return new Promise((resolve, reject) => {
      http.get(`http://${this.host}:${this.port}/api/status`, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try {
            resolve(JSON.parse(data));
          } catch (e) {
            reject(e);
          }
        });
      }).on('error', reject);
    });
  }
  
  formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return (bytes / Math.pow(k, i)).toFixed(2) + ' ' + sizes[i];
  }
  
  display(status) {
    console.clear();
    console.log('╔═══════════════════════════════════════════════════════════════╗');
    console.log('║              🎵 Stream Monitor Dashboard 🎵                   ║');
    console.log('╚═══════════════════════════════════════════════════════════════╝\n');
    
    // System Status
    console.log('📊 System Status:');
    console.log(`  Uptime: ${status.uptime}`);
    console.log(`  Status: ${status.isGenerating ? '🟢 Generating' : '🔴 Stopped'}`);
    console.log(`  Current Segment: #${status.currentSegment}`);
    console.log('');
    
    // Performance Metrics
    console.log('⚡ Performance:');
    console.log(`  Segments Generated: ${status.segmentsGenerated}`);
    console.log(`  Average Gen Time: ${Math.round(status.averageGenerationTime)}ms`);
    console.log(`  Errors: ${status.errors}`);
    console.log(`  Playlist Size: ${status.segmentsInPlaylist} segments`);
    console.log('');
    
    // Music Status
    if (status.music) {
      console.log('🎼 Music Settings:');
      console.log(`  BPM: ${status.music.bpm}`);
      console.log(`  Scale: ${status.music.scale}`);
      console.log(`  Progression: ${status.music.progression}`);
      console.log(`  Current Chord: ${status.music.currentChord + 1}/4`);
      console.log('');
      
      console.log('🎹 Instruments:');
      for (const [name, inst] of Object.entries(status.music.instruments)) {
        const icon = inst.enabled ? '🟢' : '⚫';
        const vol = Math.round(inst.volume * 100);
        console.log(`  ${icon} ${name.padEnd(10)} Volume: ${vol}%`);
      }
      console.log('');
    }
    
    // Visualization Status
    if (status.visualization) {
      console.log('🎨 Visualization:');
      console.log(`  Theme: ${status.visualization.theme}`);
      console.log(`  Energy - Bass: ${status.visualization.energyLevels.bass}`);
      console.log(`  Energy - Mid: ${status.visualization.energyLevels.mid}`);
      console.log(`  Energy - Treble: ${status.visualization.energyLevels.treble}`);
      console.log(`  Particles: ${status.visualization.particles}`);
      console.log(`  Frame: ${status.visualization.frame}`);
      console.log('');
    }
    
    // History graph
    this.history.push(status.averageGenerationTime);
    if (this.history.length > this.maxHistory) {
      this.history.shift();
    }
    
    console.log('📈 Generation Time History (last 60 samples):');
    this.drawGraph(this.history, 50, 10);
    
    console.log('\n[Press Ctrl+C to exit]');
  }
  
  drawGraph(data, width, height) {
    if (data.length === 0) return;
    
    const max = Math.max(...data);
    const min = Math.min(...data);
    const range = max - min || 1;
    
    const normalized = data.map(v => Math.round(((v - min) / range) * (height - 1)));
    
    for (let y = height - 1; y >= 0; y--) {
      let line = '  ';
      for (let x = 0; x < Math.min(data.length, width); x++) {
        if (normalized[normalized.length - width + x] === y) {
          line += '█';
        } else if (normalized[normalized.length - width + x] > y) {
          line += '│';
        } else {
          line += ' ';
        }
      }
      
      if (y === height - 1) line += ` ${max.toFixed(0)}ms`;
      else if (y === 0) line += ` ${min.toFixed(0)}ms`;
      
      console.log(line);
    }
  }
  
  async start() {
    console.log('Starting stream monitor...\n');
    
    setInterval(async () => {
      try {
        const status = await this.fetchStatus();
        this.display(status);
      } catch (error) {
        console.error('Error fetching status:', error.message);
        console.log('Retrying in 2 seconds...');
      }
    }, 2000);
  }
}

// Run monitor if executed directly
if (require.main === module) {
  const monitor = new StreamMonitor();
  monitor.start().catch(console.error);
}

module.exports = StreamMonitor;