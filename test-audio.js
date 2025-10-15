// test-audio.js
// Script untuk testing audio generation tanpa video

const fs = require('fs');
const { spawn } = require('child_process');
const AdvancedMusicGenerator = require('./advancedMusicGenerator');

console.log('🎵 Testing Audio Generation...\n');

const musicGen = new AdvancedMusicGenerator();

// Test different scales
const scales = ['major', 'minor', 'pentatonicMajor', 'harmonicMinor'];
const durations = [10]; // 10 seconds test

async function generateTestAudio(scale, duration) {
  console.log(`Generating ${duration}s of ${scale} scale music...`);
  
  musicGen.setScale(scale);
  const audioBuffer = musicGen.generateAudioBuffer(duration);
  
  const outputFile = `test-audio-${scale}.wav`;
  
  return new Promise((resolve, reject) => {
    const ffmpeg = spawn('ffmpeg', [
      '-y',
      '-f', 's16le',
      '-ar', '48000',
      '-ac', '1',
      '-i', 'pipe:0',
      '-c:a', 'pcm_s16le',
      outputFile
    ]);
    
    ffmpeg.stdin.write(audioBuffer);
    ffmpeg.stdin.end();
    
    ffmpeg.on('close', (code) => {
      if (code === 0) {
        console.log(`✓ Saved: ${outputFile}`);
        resolve();
      } else {
        reject(new Error(`FFmpeg exited with code ${code}`));
      }
    });
    
    ffmpeg.stderr.on('data', (data) => {
      // Suppress ffmpeg output
    });
  });
}

async function runTests() {
  for (const scale of scales) {
    await generateTestAudio(scale, 10);
  }
  
  console.log('\n✓ All test files generated!');
  console.log('Play them with: ffplay test-audio-*.wav\n');
}

runTests().catch(console.error);