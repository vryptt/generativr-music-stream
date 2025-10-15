# 🎵 Complete Generative Music Streaming System

## 📁 Project Structure

```
generative-music-stream/
├── server-advanced.js           # Main server with all features
├── advancedMusicGenerator.js    # Advanced music synthesis
├── advancedVisualization.js     # Advanced visualization engine
├── package.json                 # Dependencies
├── Dockerfile                   # Docker configuration
├── docker-compose.yml           # Docker Compose setup
├── test-audio.js                # Audio testing utility
├── benchmark.js                 # Performance benchmarking
├── monitor.js                   # Real-time monitoring
├── deploy.sh                    # Deployment script
├── nginx.conf                   # Nginx reverse proxy config
├── stream/                      # HLS segments (auto-created)
└── README.md                    # This file
```

## 🚀 Quick Start

### Option 1: Direct Node.js

```bash
# 1. Install dependencies
npm install

# 2. Verify FFmpeg is installed
ffmpeg -version

# 3. Start the server
node server-advanced.js

# 4. Open browser
http://localhost:3000
```

### Option 2: Docker

```bash
# Build and run
docker build -t music-stream .
docker run -p 3000:3000 music-stream

# Or use docker-compose
docker-compose up -d
```

### Option 3: Docker Compose (Recommended)

```bash
# Start service
docker-compose up -d

# View logs
docker-compose logs -f

# Stop service
docker-compose down
```

## 📦 Installation Details

### System Requirements

- **OS**: Linux, macOS, or Windows (with WSL2)
- **Node.js**: v16.0.0 or higher
- **RAM**: Minimum 2GB, Recommended 4GB
- **CPU**: Multi-core processor recommended
- **Disk**: 500MB for application + space for segments

### Install Dependencies

**1. Install FFmpeg**

Ubuntu/Debian:
```bash
sudo apt update
sudo apt install ffmpeg build-essential
```

macOS:
```bash
brew install ffmpeg pkg-config cairo pango
```

Windows (with Chocolatey):
```bash
choco install ffmpeg nodejs
```

**2. Install Node.js packages**

```bash
npm install
```

If `canvas` fails to install:

Ubuntu/Debian:
```bash
sudo apt-get install libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev
npm install
```

macOS:
```bash
brew install pkg-config cairo pango libpng jpeg giflib librsvg
npm install
```

## 🎮 Usage Guide

### Basic Usage

1. **Start the server:**
```bash
node server-advanced.js
```

2. **Access the web interface:**
```
http://localhost:3000
```

3. **Connect video player (VLC, FFplay, etc.):**
```
http://localhost:3000/stream/stream.m3u8
```

### Advanced Features

#### 1. Real-time Controls

**Change Visualization Style:**
```bash
curl -X POST http://localhost:3000/api/visualization/spectrum
curl -X POST http://localhost:3000/api/visualization/waveform
curl -X POST http://localhost:3000/api/visualization/circular
```

**Change Color Theme:**
```bash
curl -X POST http://localhost:3000/api/theme/aurora
curl -X POST http://localhost:3000/api/theme/cyberpunk
```

**Change Musical Scale:**
```bash
curl -X POST http://localhost:3000/api/music/scale/major
curl -X POST http://localhost:3000/api/music/scale/pentatonicMinor
```

**Change Tempo:**
```bash
curl -X POST http://localhost:3000/api/music/tempo/80
```

**Toggle Instruments:**
```bash
curl -X POST http://localhost:3000/api/music/instrument/piano/toggle
curl -X POST http://localhost:3000/api/music/instrument/strings/toggle
```

#### 2. Monitoring

**Check Server Status:**
```bash
curl http://localhost:3000/api/status | jq
```

**Real-time Monitor Dashboard:**
```bash
node monitor.js
```

#### 3. Testing & Benchmarking

**Generate Test Audio Files:**
```bash
node test-audio.js
```

**Run Performance Benchmarks:**
```bash
node benchmark.js
```

## 🎨 Customization Guide

### Music Parameters

Edit `advancedMusicGenerator.js`:

```javascript
// Change default tempo
this.bpm = 75; // 60-120 recommended

// Add custom scale
this.scales.myScale = [0, 2, 3, 5, 7, 8, 10];

// Add custom chord progression
this.progressions.myProgression = [
  [0, 5, 9, 7],  // I-IV-vi-V
  [0, 7, 9, 5]   // I-V-vi-IV
];

// Adjust instrument volumes
this.instruments.piano.volume = 0.5;
this.instruments.pad.volume = 0.2;
```

### Visualization Customization

Edit `advancedVisualization.js`:

```javascript
// Add custom color theme
this.themes.myTheme = {
  bg1: '#1a1a1a',
  bg2: '#2d2d2d',
  primary: '#ff00ff',
  secondary: '#00ffff',
  accent: '#ffff00'
};

// Adjust particle system
this.maxParticles = 150;

// Modify glow intensity
this.settings.glowIntensity = 20;
```

### Video/Audio Quality

Edit `server-advanced.js`:

```javascript
const CONFIG = {
  video: {
    width: 1920,        // 1280 or 1920
    height: 1080,       // 720 or 1080
    fps: 60,            // 30 or 60
    preset: 'medium',   // ultrafast, superfast, veryfast, faster, fast, medium
    crf: 20             // 18-28 (lower = better quality)
  },
  audio: {
    sampleRate: 48000,
    bitrate: '256k'     // 128k, 192k, 256k, 320k
  }
};
```

## 📊 API Reference

### GET Endpoints

#### `GET /`
Web player interface

#### `GET /stream/stream.m3u8`
HLS playlist file

#### `GET /stream/segment*.ts`
HLS video segments

#### `GET /api/status`
Get complete system status
```json
{
  "uptime": "0h 15m 30s",
  "segmentsGenerated": 150,
  "averageGenerationTime": 450,
  "errors": 0,
  "music": {
    "bpm": 75,
    "scale": "pentatonicMajor",
    "progression": "ambient",
    "instruments": {...}
  },
  "visualization": {
    "theme": "aurora",
    "energyLevels": {...}
  }
}
```

#### `GET /api/config`
Get current configuration

#### `GET /health`
Health check endpoint

### POST Endpoints

#### `POST /api/visualization/:style`
Change visualization style
- Params: `spectrum`, `waveform`, `circular`, `logarithmic`, `hybrid`

#### `POST /api/theme/:theme`
Change color theme
- Params: `aurora`, `cyberpunk`, `ocean`, `sunset`, `forest`

#### `POST /api/music/scale/:scale`
Change musical scale
- Params: `major`, `minor`, `pentatonicMajor`, `pentatonicMinor`, `harmonicMinor`, `dorian`, `lydian`

#### `POST /api/music/progression/:progression`
Change chord progression
- Params: `ambient`, `emotional`, `jazz`, `popular`

#### `POST /api/music/tempo/:bpm`
Set tempo (60-180 BPM)

#### `POST /api/music/instrument/:instrument/toggle`
Toggle instrument on/off
- Params: `piano`, `strings`, `pad`, `bass`

#### `POST /api/config`
Update configuration
```json
{
  "video": {
    "fps": 60,
    "preset": "fast"
  },
  "audio": {
    "bitrate": "256k"
  }
}
```

## 🎯 Performance Optimization

### For Better Quality

```javascript
// Higher resolution
CONFIG.video.width = 1920;
CONFIG.video.height = 1080;

// Better encoding
CONFIG.video.preset = 'slow';
CONFIG.video.crf = 18;

// Higher audio quality
CONFIG.audio.bitrate = '320k';
```

### For Better Performance

```javascript
// Lower resolution
CONFIG.video.width = 854;
CONFIG.video.height = 480;

// Faster encoding
CONFIG.video.preset = 'ultrafast';
CONFIG.video.fps = 15;

// Reduce segment duration
CONFIG.streaming.segmentDuration = 4;
```

### Hardware Acceleration

If you have NVIDIA GPU:
```javascript
// In encodeSegment() method
'-c:v', 'h264_nvenc',
'-preset', 'fast',
```

For macOS with VideoToolbox:
```javascript
'-c:v', 'h264_videotoolbox',
```

## 🔧 Troubleshooting

### Common Issues

**1. FFmpeg not found**
```bash
# Verify installation
ffmpeg -version

# Add to PATH (Linux/Mac)
export PATH=$PATH:/usr/local/bin

# Windows: Add FFmpeg bin directory to System PATH
```

**2. Canvas installation fails**

Ubuntu/Debian:
```bash
sudo apt-get install build-essential libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev
```

macOS:
```bash
xcode-select --install
brew install pkg-config cairo pango
```

**3. Stream not playing**
- Check browser console for errors
- Verify HLS.js is loaded
- Try different browser (Chrome/Firefox recommended)
- Check network tab for 404 errors

**4. High CPU usage**
- Reduce FPS: `CONFIG.video.fps = 15`
- Use faster preset: `CONFIG.video.preset = 'ultrafast'`
- Lower resolution
- Reduce particle count

**5. Memory issues**
- Reduce segment duration
- Lower video resolution
- Restart server periodically

**6. Segments not generating**
- Check FFmpeg logs
- Verify write permissions on `stream/` directory
- Check disk space

### Debug Mode

Enable verbose logging:
```javascript
// In server-advanced.js
ffmpeg.stderr.on('data', (data) => {
  console.log('FFmpeg:', data.toString());
});
```

## 📈 Monitoring & Logging

### Real-time Dashboard

```bash
# Start monitor
node monitor.js

# Output shows:
# - System status
# - Performance metrics
# - Music settings
# - Visualization status
# - Generation time graph
```

### Docker Logs

```bash
# View live logs
docker-compose logs -f

# View last 100 lines
docker-compose logs --tail=100

# View specific service
docker logs generative-music-stream
```

### System Monitoring

```bash
# Check CPU/Memory usage
top -p $(pgrep -f "node server-advanced")

# Monitor network
netstat -tunlp | grep 3000

# Check disk usage
du -sh stream/
```

## 🚀 Production Deployment

### Using PM2 (Process Manager)

```bash
# Install PM2
npm install -g pm2

# Start application
pm2 start server-advanced.js --name music-stream

# Configure auto-restart
pm2 startup
pm2 save

# Monitor
pm2 monit

# Logs
pm2 logs music-stream
```

### Using Systemd

```bash
# Copy service file
sudo cp music-stream.service /etc/systemd/system/

# Enable and start
sudo systemctl enable music-stream
sudo systemctl start music-stream

# Check status
sudo systemctl status music-stream

# View logs
sudo journalctl -u music-stream -f
```

### Using Nginx Reverse Proxy

```bash
# Install Nginx
sudo apt install nginx

# Copy configuration
sudo cp nginx.conf /etc/nginx/sites-available/music-stream
sudo ln -s /etc/nginx/sites-available/music-stream /etc/nginx/sites-enabled/

# Test configuration
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx
```

### SSL/HTTPS Setup

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Obtain certificate
sudo certbot --nginx -d your-domain.com

# Auto-renewal
sudo certbot renew --dry-run
```

## 🔒 Security Considerations

### Basic Security

1. **Change default port:**
```javascript
const PORT = process.env.PORT || 8080;
```

2. **Add rate limiting:**
```bash
npm install express-rate-limit
```

```javascript
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100
});

app.use('/api/', limiter);
```

3. **Add authentication:**
```bash
npm install express-basic-auth
```

```javascript
const basicAuth = require('express-basic-auth');

app.use(basicAuth({
  users: { 'admin': 'password' },
  challenge: true
}));
```

4. **Use HTTPS in production**

5. **Implement CORS properly:**
```javascript
const allowedOrigins = ['https://your-domain.com'];

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  next();
});
```

## 📝 Environment Variables

Create `.env` file:

```bash
# Server Configuration
NODE_ENV=production
PORT=3000

# Video Settings
VIDEO_WIDTH=1280
VIDEO_HEIGHT=720
VIDEO_FPS=30
VIDEO_PRESET=ultrafast

# Audio Settings
AUDIO_SAMPLE_RATE=48000
AUDIO_BITRATE=192k

# Streaming Settings
SEGMENT_DURATION=6
PLAYLIST_SIZE=10

# Features
ENABLE_MONITORING=true
LOG_LEVEL=info
```

Load in application:
```javascript
require('dotenv').config();

const PORT = process.env.PORT || 3000;
CONFIG.video.width = parseInt(process.env.VIDEO_WIDTH) || 1280;
```

## 🧪 Testing

### Manual Testing

```bash
# Test audio generation
node test-audio.js

# Test with FFplay
ffplay http://localhost:3000/stream/stream.m3u8

# Test with VLC
vlc http://localhost:3000/stream/stream.m3u8

# Test with curl
curl -I http://localhost:3000/stream/stream.m3u8
```

### Load Testing

```bash
# Install Apache Bench
sudo apt install apache2-utils

# Test API endpoint
ab -n 1000 -c 10 http://localhost:3000/api/status

# Test stream
ab -n 100 -c 5 http://localhost:3000/stream/stream.m3u8
```

## 🎓 Advanced Topics

### Multiple Concurrent Streams

Modify server to support multiple rooms/channels:

```javascript
const streams = new Map();

app.get('/stream/:channel/stream.m3u8', (req, res) => {
  const channel = req.params.channel;
  if (!streams.has(channel)) {
    streams.set(channel, new StreamManager());
    streams.get(channel).startGeneration();
  }
  // Serve playlist
});
```

### Recording Streams

```bash
# Record with FFmpeg
ffmpeg -i http://localhost:3000/stream/stream.m3u8 \
  -c copy -bsf:a aac_adtstoasc \
  recording.mp4
```

### Transcoding for Multiple Qualities

Implement adaptive bitrate streaming:

```javascript
const qualities = [
  { width: 1920, height: 1080, bitrate: '5000k' },
  { width: 1280, height: 720, bitrate: '2500k' },
  { width: 854, height: 480, bitrate: '1000k' }
];
```

## 📚 Additional Resources

- [FFmpeg Documentation](https://ffmpeg.org/documentation.html)
- [HLS Specification](https://datatracker.ietf.org/doc/html/rfc8216)
- [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)
- [Canvas API](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API)
- [Node.js Best Practices](https://github.com/goldbergyoni/nodebestpractices)

## 🤝 Contributing

Contributions welcome! Areas for improvement:
- Additional visualization styles
- More musical scales and progressions
- Performance optimizations
- Better error handling
- Unit tests
- Documentation improvements

## 📄 License

MIT License - Free to use and modify

## 🙏 Acknowledgments

- Express.js for web framework
- FFmpeg for video/audio processing
- node-canvas for rendering
- HLS.js for web playback

---

**Made with ❤️ for generative music enthusiasts**

For support, open an issue or check the troubleshooting section.