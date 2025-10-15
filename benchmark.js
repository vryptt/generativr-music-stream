// benchmark.js
// Performance benchmarking script

const Benchmark = {
  async testAudioGeneration() {
    console.log('\n📊 Benchmarking Audio Generation...');
    const musicGen = new AdvancedMusicGenerator();
    const durations = [1, 5, 10];
    
    for (const duration of durations) {
      const start = Date.now();
      musicGen.generateAudioBuffer(duration);
      const time = Date.now() - start;
      
      console.log(`  ${duration}s audio: ${time}ms (${(time/duration).toFixed(2)}ms per second)`);
    }
  },
  
  async testVisualization() {
    console.log('\n🎨 Benchmarking Visualization...');
    const AdvancedVisualization = require('./advancedVisualization');
    const viz = new AdvancedVisualization(1280, 720, 30);
    
    const dummyAudio = Buffer.alloc(48000 * 2); // 1 second
    const styles = ['spectrum', 'waveform', 'circular'];
    
    for (const style of styles) {
      const start = Date.now();
      viz.analyzeAudio(dummyAudio);
      
      // Render 30 frames (1 second)
      for (let i = 0; i < 30; i++) {
        viz.render(style);
      }
      
      const time = Date.now() - start;
      const fps = 30 / (time / 1000);
      
      console.log(`  ${style}: ${time}ms for 30 frames (${fps.toFixed(2)} fps)`);
    }
  },
  
  async testFullPipeline() {
    console.log('\n⚡ Benchmarking Full Pipeline...');
    const musicGen = new AdvancedMusicGenerator();
    const AdvancedVisualization = require('./advancedVisualization');
    const viz = new AdvancedVisualization(1280, 720, 30);
    
    const duration = 6; // One segment
    const fps = 30;
    const frames = duration * fps;
    
    const start = Date.now();
    
    // Generate audio
    const audioStart = Date.now();
    const audioBuffer = musicGen.generateAudioBuffer(duration);
    const audioTime = Date.now() - audioStart;
    
    // Generate video frames
    const vizStart = Date.now();
    viz.analyzeAudio(audioBuffer);
    for (let i = 0; i < frames; i++) {
      viz.render('spectrum');
    }
    const vizTime = Date.now() - vizStart;
    
    const totalTime = Date.now() - start;
    
    console.log(`  Audio generation: ${audioTime}ms`);
    console.log(`  Video generation: ${vizTime}ms (${frames} frames)`);
    console.log(`  Total time: ${totalTime}ms`);
    console.log(`  Real-time factor: ${(duration * 1000 / totalTime).toFixed(2)}x`);
    
    if (totalTime < duration * 1000) {
      console.log('  ✓ Can generate in real-time!');
    } else {
      console.log('  ⚠ Cannot keep up with real-time!');
    }
  },
  
  async runAll() {
    console.log('╔═══════════════════════════════════════════════════╗');
    console.log('║        Performance Benchmark Suite               ║');
    console.log('╚═══════════════════════════════════════════════════╝');
    
    await this.testAudioGeneration();
    await this.testVisualization();
    await this.testFullPipeline();
    
    console.log('\n✓ Benchmark complete!\n');
  }
};

// Export for use
if (require.main === module) {
  Benchmark.runAll().catch(console.error);
}

module.exports = Benchmark;