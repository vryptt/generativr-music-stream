// server-advanced.js
// Complete streaming server dengan advanced music generation dan visualization

const express = require('express');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const AdvancedMusicGenerator = require('./advancedMusicGenerator');
const AdvancedVisualization = require('./advancedVisualization');

const app = express();
const PORT = process.env.PORT || 3000;

// Configuration
const CONFIG = {
  video: {
    width: 1280,
    height: 720,
    fps: 30,
    codec: 'libx264',
    preset: 'ultrafast',
    crf: 23
  },
  audio: {
    sampleRate: 48000,
    channels: 1,
    bitrate: '192k',
    codec: 'aac'
  },
  streaming: {
    segmentDuration: 6,
    playlistSize: 10,
    segmentPrefix: 'segment'
  },
  visualization: {
    style: 'spectrum',
    theme: 'aurora'
  }
};

// HLS Stream Manager with Advanced Features
class StreamManager {
  constructor() {
    this.segments = [];
    this.segmentIndex = 0;
    this.streamDir = path.join(__dirname, 'stream');
    this.isGenerating = false;
    this.ffmpegProcess = null;
    
    // Initialize generators
    this.musicGen = new AdvancedMusicGenerator();
    this.vizGen = new AdvancedVisualization(
      CONFIG.video.width,
      CONFIG.video.height,
      CONFIG.video.fps
    );
    
    // Set initial theme
    this.vizGen.setTheme(CONFIG.visualization.theme);
    
    // Performance monitoring
    this.stats = {
      segmentsGenerated: 0,
      errors: 0,
      averageGenerationTime: 0,
      startTime: Date.now()
    };
    
    this.ensureStreamDir();
  }
  
  ensureStreamDir() {
    if (!fs.existsSync(this.streamDir)) {
      fs.mkdirSync(this.streamDir, { recursive: true });
      console.log(`Created stream directory: ${this.streamDir}`);
    }
  }
  
  async generateSegment() {
    const startTime = Date.now();
    const segmentFile = path.join(
      this.streamDir,
      `${CONFIG.streaming.segmentPrefix}${this.segmentIndex}.ts`
    );
    
    try {
      console.log(`\n[${new Date().toISOString()}] Generating segment ${this.segmentIndex}...`);
      
      // Generate audio
      const audioBuffer = this.musicGen.generateAudioBuffer(CONFIG.streaming.segmentDuration);
      console.log(`  Audio generated: ${audioBuffer.length} bytes`);
      
      // Analyze audio for visualization
      this.vizGen.analyzeAudio(audioBuffer);
      
      // Generate video frames
      const totalFrames = CONFIG.streaming.segmentDuration * CONFIG.video.fps;
      const frames = [];
      
      for (let i = 0; i < totalFrames; i++) {
        const frameBuffer = this.vizGen.render(CONFIG.visualization.style);
        frames.push(frameBuffer);
      }
      console.log(`  Video frames generated: ${frames.length} frames`);
      
      // Use FFmpeg to encode
      await this.encodeSegment(audioBuffer, frames, segmentFile);
      
      // Update segments list
      this.segments.push({
        index: this.segmentIndex,
        file: `${CONFIG.streaming.segmentPrefix}${this.segmentIndex}.ts`,
        duration: CONFIG.streaming.segmentDuration,
        timestamp: Date.now()
      });
      
      // Remove old segments
      if (this.segments.length > CONFIG.streaming.playlistSize) {
        const removed = this.segments.shift();
        const oldFile = path.join(this.streamDir, removed.file);
        if (fs.existsSync(oldFile)) {
          fs.unlinkSync(oldFile);
          console.log(`  Removed old segment: ${removed.file}`);
        }
      }
      
      // Update stats
      const generationTime = Date.now() - startTime;
      this.stats.averageGenerationTime = 
        (this.stats.averageGenerationTime * this.stats.segmentsGenerated + generationTime) /
        (this.stats.segmentsGenerated + 1);
      this.stats.segmentsGenerated++;
      
      console.log(`  ✓ Segment ${this.segmentIndex} completed in ${generationTime}ms`);
      console.log(`  Music status: ${JSON.stringify(this.musicGen.getStatus())}`);
      
      this.segmentIndex++;
      
    } catch (error) {
      console.error(`  ✗ Error generating segment ${this.segmentIndex}:`, error.message);
      this.stats.errors++;
      throw error;
    }
  }
  
  encodeSegment(audioBuffer, frames, outputFile) {
    return new Promise((resolve, reject) => {
      const ffmpegArgs = [
        '-y',
        // Audio input
        '-f', 's16le',
        '-ar', CONFIG.audio.sampleRate.toString(),
        '-ac', CONFIG.audio.channels.toString(),
        '-i', 'pipe:0',
        // Video input
        '-f', 'rawvideo',
        '-pix_fmt', 'rgba',
        '-s', `${CONFIG.video.width}x${CONFIG.video.height}`,
        '-r', CONFIG.video.fps.toString(),
        '-i', 'pipe:3',
        // Video encoding
        '-c:v', CONFIG.video.codec,
        '-preset', CONFIG.video.preset,
        '-crf', CONFIG.video.crf.toString(),
        '-pix_fmt', 'yuv420p',
        // Audio encoding
        '-c:a', CONFIG.audio.codec,
        '-b:a', CONFIG.audio.bitrate,
        // Output
        '-f', 'mpegts',
        outputFile
      ];
      
      const ffmpeg = spawn('ffmpeg', ffmpegArgs, {
        stdio: ['pipe', 'pipe', 'pipe', 'pipe']
      });
      
      let stderr = '';
      
      // Write audio data
      ffmpeg.stdin.write(audioBuffer);
      ffmpeg.stdin.end();
      
      // Write video frames
      let frameIndex = 0;
      const writeFrame = () => {
        if (frameIndex < frames.length) {
          const canWrite = ffmpeg.stdio[3].write(frames[frameIndex]);
          frameIndex++;
          
          if (canWrite) {
            writeFrame();
          } else {
            ffmpeg.stdio[3].once('drain', writeFrame);
          }
        } else {
          ffmpeg.stdio[3].end();
        }
      };
      writeFrame();
      
      ffmpeg.stderr.on('data', (data) => {
        stderr += data.toString();
      });
      
      ffmpeg.on('close', (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`FFmpeg exited with code ${code}\n${stderr}`));
        }
      });
      
      ffmpeg.on('error', (err) => {
        reject(new Error(`FFmpeg error: ${err.message}`));
      });
    });
  }
  
  generatePlaylist() {
    let playlist = '#EXTM3U\n';
    playlist += '#EXT-X-VERSION:3\n';
    playlist += `#EXT-X-TARGETDURATION:${CONFIG.streaming.segmentDuration}\n`;
    playlist += `#EXT-X-MEDIA-SEQUENCE:${Math.max(0, this.segmentIndex - this.segments.length)}\n`;
    
    for (const segment of this.segments) {
      playlist += `#EXTINF:${segment.duration.toFixed(3)},\n`;
      playlist += `${segment.file}\n`;
    }
    
    return playlist;
  }
  
  async startGeneration() {
    if (this.isGenerating) {
      console.log('Stream generation already running');
      return;
    }
    
    this.isGenerating = true;
    console.log('\n=== Starting Stream Generation ===');
    console.log(`Video: ${CONFIG.video.width}x${CONFIG.video.height} @ ${CONFIG.video.fps}fps`);
    console.log(`Audio: ${CONFIG.audio.sampleRate}Hz, ${CONFIG.audio.bitrate}`);
    console.log(`Segment duration: ${CONFIG.streaming.segmentDuration}s`);
    console.log('===================================\n');
    
    while (this.isGenerating) {
      try {
        await this.generateSegment();
        
        // Update playlist
        const playlist = this.generatePlaylist();
        fs.writeFileSync(path.join(this.streamDir, 'stream.m3u8'), playlist);
        
        // Small delay to prevent CPU overload
        await new Promise(resolve => setTimeout(resolve, 100));
        
      } catch (error) {
        console.error('Generation loop error:', error);
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
  }
  
  stop() {
    console.log('\n=== Stopping Stream Generation ===');
    this.isGenerating = false;
    if (this.ffmpegProcess) {
      this.ffmpegProcess.kill('SIGTERM');
    }
  }
  
  getStats() {
    const uptime = Math.floor((Date.now() - this.stats.startTime) / 1000);
    return {
      ...this.stats,
      uptime: `${Math.floor(uptime / 3600)}h ${Math.floor((uptime % 3600) / 60)}m ${uptime % 60}s`,
      segmentsInPlaylist: this.segments.length,
      currentSegment: this.segmentIndex,
      isGenerating: this.isGenerating
    };
  }
}

// Initialize stream manager
const streamManager = new StreamManager();

// Middleware
app.use(express.json());
app.use(express.static('public'));
app.use('/stream', express.static(streamManager.streamDir));

// Enable CORS
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  next();
});

// Routes
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Generative Music Stream</title>
      <script src="https://cdn.jsdelivr.net/npm/hls.js@latest"></script>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          background: linear-gradient(135deg, #0a0a0a 0%, #1a0a2e 100%);
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          color: white;
          min-height: 100vh;
          display: flex;
          flex-direction: column;
        }
        header {
          background: rgba(0, 0, 0, 0.5);
          padding: 20px;
          text-align: center;
          border-bottom: 2px solid #00d4ff;
        }
        h1 {
          color: #00d4ff;
          text-shadow: 0 0 20px rgba(0, 212, 255, 0.5);
          font-size: 2.5em;
          margin-bottom: 10px;
        }
        .container {
          flex: 1;
          display: flex;
          padding: 20px;
          gap: 20px;
        }
        .video-section {
          flex: 2;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        .control-section {
          flex: 1;
          background: rgba(0, 0, 0, 0.5);
          border-radius: 10px;
          padding: 20px;
          max-height: 80vh;
          overflow-y: auto;
        }
        video {
          width: 100%;
          border-radius: 10px;
          box-shadow: 0 0 40px rgba(0, 212, 255, 0.3);
        }
        .info-box {
          background: rgba(0, 0, 0, 0.5);
          border-radius: 10px;
          padding: 15px;
          border-left: 4px solid #00d4ff;
        }
        .control-group {
          margin-bottom: 25px;
        }
        .control-group h3 {
          color: #00d4ff;
          margin-bottom: 15px;
          font-size: 1.2em;
        }
        button {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border: none;
          color: white;
          padding: 12px 20px;
          border-radius: 25px;
          cursor: pointer;
          font-size: 14px;
          margin: 5px;
          transition: all 0.3s;
          font-weight: bold;
        }
        button:hover {
          transform: scale(1.05);
          box-shadow: 0 5px 15px rgba(102, 126, 234, 0.4);
        }
        button.active {
          background: linear-gradient(135deg, #00d4ff 0%, #00ff88 100%);
        }
        .slider-group {
          margin: 15px 0;
        }
        .slider-group label {
          display: block;
          margin-bottom: 8px;
          color: #aaa;
        }
        input[type="range"] {
          width: 100%;
          height: 6px;
          border-radius: 3px;
          background: rgba(255, 255, 255, 0.2);
          outline: none;
        }
        input[type="range"]::-webkit-slider-thumb {
          appearance: none;
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: #00d4ff;
          cursor: pointer;
        }
        .stats {
          font-size: 0.9em;
          line-height: 1.8;
          color: #ccc;
        }
        .stats strong {
          color: #00d4ff;
        }
        .status-indicator {
          display: inline-block;
          width: 10px;
          height: 10px;
          border-radius: 50%;
          margin-right: 8px;
          animation: pulse 2s infinite;
        }
        .status-live { background: #00ff88; }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      </style>
    </head>
    <body>
      <header>
        <h1>🎵 Generative Music Stream</h1>
        <p style="color: #aaa;">Infinite Procedural Ambient Composition</p>
      </header>
      
      <div class="container">
        <div class="video-section">
          <video id="video" controls autoplay></video>
          <div class="info-box">
            <h3><span class="status-indicator status-live"></span>Live Stream</h3>
            <p>Experiencing real-time generated ambient music with synchronized audio visualization</p>
          </div>
        </div>
        
        <div class="control-section">
          <div class="control-group">
            <h3>Visualization Style</h3>
            <button onclick="changeVisualization('spectrum')" data-viz="spectrum">Spectrum</button>
            <button onclick="changeVisualization('waveform')" data-viz="waveform">Waveform</button>
            <button onclick="changeVisualization('circular')" data-viz="circular">Circular</button>
            <button onclick="changeVisualization('logarithmic')" data-viz="logarithmic">Logarithmic</button>
            <button onclick="changeVisualization('hybrid')" data-viz="hybrid">Hybrid</button>
          </div>
          
          <div class="control-group">
            <h3>Color Theme</h3>
            <button onclick="changeTheme('aurora')">Aurora</button>
            <button onclick="changeTheme('cyberpunk')">Cyberpunk</button>
            <button onclick="changeTheme('ocean')">Ocean</button>
            <button onclick="changeTheme('sunset')">Sunset</button>
            <button onclick="changeTheme('forest')">Forest</button>
          </div>
          
          <div class="control-group">
            <h3>Musical Scale</h3>
            <button onclick="changeScale('major')">Major</button>
            <button onclick="changeScale('minor')">Minor</button>
            <button onclick="changeScale('pentatonicMajor')">Pentatonic</button>
            <button onclick="changeScale('harmonicMinor')">Harmonic Minor</button>
          </div>
          
          <div class="control-group">
            <h3>Chord Progression</h3>
            <button onclick="changeProgression('ambient')">Ambient</button>
            <button onclick="changeProgression('emotional')">Emotional</button>
            <button onclick="changeProgression('jazz')">Jazz</button>
            <button onclick="changeProgression('popular')">Popular</button>
          </div>
          
          <div class="control-group">
            <h3>Tempo Control</h3>
            <div class="slider-group">
              <label>BPM: <span id="bpm-value">75</span></label>
              <input type="range" min="60" max="120" value="75" 
                     oninput="changeTempo(this.value)">
            </div>
          </div>
          
          <div class="control-group">
            <h3>Instruments</h3>
            <button onclick="toggleInstrument('piano')">Piano</button>
            <button onclick="toggleInstrument('strings')">Strings</button>
            <button onclick="toggleInstrument('pad')">Pad</button>
            <button onclick="toggleInstrument('bass')">Bass</button>
          </div>
          
          <div class="control-group">
            <h3>Stream Statistics</h3>
            <div class="stats" id="stats">Loading...</div>
          </div>
        </div>
      </div>
      
      <script>
        const video = document.getElementById('video');
        const streamUrl = '/stream/stream.m3u8';
        let hls;
        
        // Initialize HLS player
        if (Hls.isSupported()) {
          hls = new Hls({
            enableWorker: true,
            lowLatencyMode: true,
            backBufferLength: 90,
            maxBufferLength: 30,
            maxMaxBufferLength: 60
          });
          
          hls.loadSource(streamUrl);
          hls.attachMedia(video);
          
          hls.on(Hls.Events.MANIFEST_PARSED, () => {
            console.log('Stream ready to play');
          });
          
          hls.on(Hls.Events.ERROR, (event, data) => {
            console.error('HLS error:', data);
            if (data.fatal) {
              console.log('Fatal error, reloading stream...');
              setTimeout(() => hls.loadSource(streamUrl), 3000);
            }
          });
        } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
          video.src = streamUrl;
        }
        
        // API functions
        async function apiCall(endpoint, method = 'POST', body = null) {
          try {
            const options = { method };
            if (body) {
              options.headers = { 'Content-Type': 'application/json' };
              options.body = JSON.stringify(body);
            }
            const response = await fetch(endpoint, options);
            return await response.json();
          } catch (error) {
            console.error('API call failed:', error);
          }
        }
        
        function changeVisualization(style) {
          apiCall('/api/visualization/' + style);
          document.querySelectorAll('[data-viz]').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.viz === style);
          });
        }
        
        function changeTheme(theme) {
          apiCall('/api/theme/' + theme);
        }
        
        function changeScale(scale) {
          apiCall('/api/music/scale/' + scale);
        }
        
        function changeProgression(progression) {
          apiCall('/api/music/progression/' + progression);
        }
        
        function changeTempo(bpm) {
          document.getElementById('bpm-value').textContent = bpm;
          apiCall('/api/music/tempo/' + bpm);
        }
        
        function toggleInstrument(instrument) {
          apiCall('/api/music/instrument/' + instrument + '/toggle');
        }
        
        // Update stats periodically
        async function updateStats() {
          const data = await apiCall('/api/status', 'GET');
          if (data) {
            const html = \`
              <strong>Uptime:</strong> \${data.uptime}<br>
              <strong>Segments:</strong> \${data.segmentsGenerated}<br>
              <strong>Avg Time:</strong> \${Math.round(data.averageGenerationTime)}ms<br>
              <strong>Errors:</strong> \${data.errors}<br>
              <strong>Playlist:</strong> \${data.segmentsInPlaylist} segments
            \`;
            document.getElementById('stats').innerHTML = html;
          }
        }
        
        updateStats();
        setInterval(updateStats, 5000);
        
        // Set initial active button
        changeVisualization('spectrum');
      </script>
    </body>
    </html>
  `);
});

// API Endpoints
app.post('/api/visualization/:style', (req, res) => {
  const style = req.params.style;
  CONFIG.visualization.style = style;
  console.log(`Visualization changed to: ${style}`);
  res.json({ success: true, style });
});

app.post('/api/theme/:theme', (req, res) => {
  const theme = req.params.theme;
  streamManager.vizGen.setTheme(theme);
  CONFIG.visualization.theme = theme;
  console.log(`Theme changed to: ${theme}`);
  res.json({ success: true, theme });
});

app.post('/api/music/scale/:scale', (req, res) => {
  const scale = req.params.scale;
  streamManager.musicGen.setScale(scale);
  res.json({ success: true, scale });
});

app.post('/api/music/progression/:progression', (req, res) => {
  const progression = req.params.progression;
  streamManager.musicGen.setProgression(progression);
  res.json({ success: true, progression });
});

app.post('/api/music/tempo/:bpm', (req, res) => {
  const bpm = parseInt(req.params.bpm);
  streamManager.musicGen.setTempo(bpm);
  res.json({ success: true, bpm });
});

app.post('/api/music/instrument/:instrument/toggle', (req, res) => {
  const instrument = req.params.instrument;
  streamManager.musicGen.toggleInstrument(instrument);
  res.json({ 
    success: true, 
    instrument,
    enabled: streamManager.musicGen.instruments[instrument]?.enabled
  });
});

app.get('/api/status', (req, res) => {
  const stats = streamManager.getStats();
  const musicStatus = streamManager.musicGen.getStatus();
  const vizStatus = streamManager.vizGen.getStatus();
  
  res.json({
    ...stats,
    music: musicStatus,
    visualization: vizStatus,
    config: CONFIG
  });
});

app.get('/api/config', (req, res) => {
  res.json({
    video: CONFIG.video,
    audio: CONFIG.audio,
    streaming: CONFIG.streaming,
    visualization: CONFIG.visualization
  });
});

app.post('/api/config', (req, res) => {
  const updates = req.body;
  
  if (updates.video) Object.assign(CONFIG.video, updates.video);
  if (updates.audio) Object.assign(CONFIG.audio, updates.audio);
  if (updates.streaming) Object.assign(CONFIG.streaming, updates.streaming);
  if (updates.visualization) Object.assign(CONFIG.visualization, updates.visualization);
  
  console.log('Configuration updated:', updates);
  res.json({ success: true, config: CONFIG });
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    isGenerating: streamManager.isGenerating
  });
});

// Start server
app.listen(PORT, () => {
  console.log('\n╔═══════════════════════════════════════════════════╗');
  console.log('║   🎵 Generative Music Streaming Server 🎵        ║');
  console.log('╚═══════════════════════════════════════════════════╝');
  console.log(`\n📡 Server running at: http://localhost:${PORT}`);
  console.log(`🎥 Stream URL: http://localhost:${PORT}/stream/stream.m3u8`);
  console.log(`📊 API Status: http://localhost:${PORT}/api/status`);
  console.log(`💚 Health Check: http://localhost:${PORT}/health\n`);
  
  console.log('Starting stream generation...\n');
  streamManager.startGeneration().catch(err => {
    console.error('Fatal error in stream generation:', err);
    process.exit(1);
  });
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\n╔═══════════════════════════════════════════════════╗');
  console.log('║          Shutting down gracefully...              ║');
  console.log('╚═══════════════════════════════════════════════════╝\n');
  
  streamManager.stop();
  
  setTimeout(() => {
    console.log('Server stopped. Goodbye! 👋\n');
    process.exit(0);
  }, 1000);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
  streamManager.stop();
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});