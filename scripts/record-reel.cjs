const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const PROJECT_DIR = path.resolve(__dirname, '..');
const ASSETS_DIR = path.join(PROJECT_DIR, 'assets');
const DEMO_MP4 = path.join(ASSETS_DIR, 'ganpat-demo.mp4');
const OUT_MP4 = path.join(ASSETS_DIR, 'ganpat-instagram-setup.mp4');
const AUDIO_WAV = path.join(os.tmpdir(), 'ganpat-reel-audio.wav');
const FRAMES_DIR = path.join(os.tmpdir(), 'ganpat-reel-frames');
const AV_DIR = path.join(os.tmpdir(), 'ganpat-reel-av');
const FFMPEG_EXE = path.join(
  process.env.LOCALAPPDATA || '',
  'NeonClipping',
  'ffmpeg',
  'bin',
  'ffmpeg.exe'
);

function waitForUrl(url, timeoutMs = 25000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const req = http.get(url, (res) => {
        res.resume();
        if (res.statusCode && res.statusCode < 400) resolve();
        else retry();
      });
      req.on('error', retry);
      req.setTimeout(1500, () => {
        req.destroy();
        retry();
      });
    };
    const retry = () => {
      if (Date.now() - start > timeoutMs) reject(new Error(`Timed out waiting for ${url}`));
      else setTimeout(attempt, 350);
    };
    attempt();
  });
}

async function main() {
  if (!fs.existsSync(FFMPEG_EXE)) throw new Error(`ffmpeg.exe not found at ${FFMPEG_EXE}`);
  if (!fs.existsSync(DEMO_MP4)) throw new Error(`Base 3D demo video missing at ${DEMO_MP4}`);
  fs.mkdirSync(ASSETS_DIR, { recursive: true });
  fs.rmSync(FRAMES_DIR, { recursive: true, force: true });
  fs.mkdirSync(FRAMES_DIR, { recursive: true });
  fs.rmSync(AV_DIR, { recursive: true, force: true });
  fs.mkdirSync(AV_DIR, { recursive: true });

  const reuseAudio = process.argv.includes('--reuse-audio') && fs.existsSync(AUDIO_WAV);
  if (reuseAudio) {
    console.log('[1/4] Reusing existing Instagram Reel soundtrack + voiceover ->', AUDIO_WAV);
  } else {
    console.log('[1/4] Generating Instagram Reel soundtrack + voiceover...');
    execFileSync('python', [path.join(__dirname, 'make-reel-audio.py')], { stdio: 'inherit' });
    execFileSync(
      'powershell',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'make-reel-voiceover.ps1')],
      { stdio: 'inherit' }
    );
  }

  console.log('[1.5/4] Extracting real 3D Ganpat avatar sequence from ganpat-demo.mp4...');
  execFileSync(
    FFMPEG_EXE,
    [
      '-y',
      '-i', DEMO_MP4,
      '-vf', 'fps=24,crop=396:465:39:100',
      '-q:v', '3',
      path.join(AV_DIR, 'av_%04d.jpg'),
      '-loglevel', 'error'
    ],
    { stdio: 'inherit' }
  );
  console.log(`   Extracted ${fs.readdirSync(AV_DIR).length} 3D avatar frames.`);

  let viteProc = null;
  let electronProc = null;
  const cleanup = () => {
    try { electronProc?.kill(); } catch {}
    try { viteProc?.kill(); } catch {}
  };

  try {
    console.log('[2/4] Starting Vite dev server...');
    const viteJs = path.join(PROJECT_DIR, 'node_modules', 'vite', 'bin', 'vite.js');
    viteProc = spawn(
      process.execPath,
      [viteJs, '--port', '47913', '--strictPort', '--host', '127.0.0.1'],
      { cwd: PROJECT_DIR, stdio: 'inherit', windowsHide: true }
    );
    await waitForUrl('http://127.0.0.1:47913/demo-reel.html', 25000);

    console.log('[3/4] Rendering all 912 vertical 1080x1920 frames to disk...');
    const electronExe = path.join(PROJECT_DIR, 'node_modules', 'electron', 'dist', 'electron.exe');
    await new Promise((resolve, reject) => {
      electronProc = spawn(
        electronExe,
        [path.join(__dirname, 'demo-reel-electron.cjs')],
        { cwd: PROJECT_DIR, stdio: 'inherit' }
      );
      electronProc.on('exit', (code, signal) => {
        console.log(`[Electron exit] code=${code} signal=${signal}`);
        if (code === 0) resolve();
        else reject(new Error(`Electron exited with code ${code}`));
      });
      electronProc.on('error', reject);
    });
  } finally {
    cleanup();
  }

  const frameCount = fs.readdirSync(FRAMES_DIR).filter((f) => f.endsWith('.jpg')).length;
  if (frameCount < 900) {
    throw new Error(`Expected 912 rendered frames, only found ${frameCount}`);
  }

  console.log(`[4/4] Encoding ${frameCount} frames + audio -> ${OUT_MP4}...`);
  execFileSync(
    FFMPEG_EXE,
    [
      '-y',
      '-framerate', '24',
      '-i', path.join(FRAMES_DIR, 'frame_%04d.jpg'),
      '-i', AUDIO_WAV,
      '-c:v', 'libx264',
      '-profile:v', 'high',
      '-level', '4.1',
      '-pix_fmt', 'yuv420p',
      '-crf', '20',
      '-preset', 'medium',
      '-c:a', 'aac',
      '-b:a', '192k',
      '-ar', '44100',
      '-shortest',
      '-movflags', '+faststart',
      OUT_MP4
    ],
    { stdio: 'inherit' }
  );

  fs.rmSync(FRAMES_DIR, { recursive: true, force: true });
  fs.rmSync(AV_DIR, { recursive: true, force: true });
  console.log(`Done! Instagram Setup Reel ready -> ${OUT_MP4}`);
}

main().catch((err) => {
  console.error('FAILED:', err);
  process.exit(1);
});
