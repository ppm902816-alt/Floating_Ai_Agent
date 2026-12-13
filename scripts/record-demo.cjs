const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const PROJECT_DIR = path.resolve(__dirname, '..');
const ASSETS_DIR = path.join(PROJECT_DIR, 'assets');
const OUT_MP4 = path.join(ASSETS_DIR, 'ganpat-demo.mp4');
const AUDIO_WAV = path.join(os.tmpdir(), 'ganpat-demo-audio.wav');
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
        if (res.statusCode && res.statusCode < 400) {
          resolve();
        } else {
          retry();
        }
      });
      req.on('error', retry);
      req.setTimeout(1500, () => {
        req.destroy();
        retry();
      });
    };
    const retry = () => {
      if (Date.now() - start > timeoutMs) {
        reject(new Error(`Timed out waiting for ${url}`));
        return;
      }
      setTimeout(attempt, 350);
    };
    attempt();
  });
}

async function main() {
  if (!fs.existsSync(FFMPEG_EXE)) {
    throw new Error(`ffmpeg.exe not found at ${FFMPEG_EXE}`);
  }
  fs.mkdirSync(ASSETS_DIR, { recursive: true });

  console.log('[1/4] Generating ambient soundtrack + 7-chapter voiceover WAV...');
  execFileSync('python', [path.join(__dirname, 'make-demo-audio.py')], { stdio: 'inherit' });
  execFileSync(
    'powershell',
    ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'make-demo-voiceover.ps1')],
    { stdio: 'inherit' }
  );

  console.log('[2/4] Starting ffmpeg encoder ->', OUT_MP4);
  const ffmpeg = spawn(
    FFMPEG_EXE,
    [
      '-y',
      '-f', 'image2pipe',
      '-vcodec', 'mjpeg',
      '-framerate', '24',
      '-i', '-',
      '-i', AUDIO_WAV,
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-crf', '20',
      '-preset', 'medium',
      '-c:a', 'aac',
      '-b:a', '160k',
      '-shortest',
      '-movflags', '+faststart',
      OUT_MP4
    ],
    { stdio: ['pipe', 'inherit', 'pipe'] }
  );

  let ffmpegErr = '';
  ffmpeg.stderr.on('data', (d) => {
    ffmpegErr += d.toString();
  });

  let frameCount = 0;
  let viteProc = null;
  let electronProc = null;

  const cleanup = () => {
    try { electronProc?.kill(); } catch {}
    try { viteProc?.kill(); } catch {}
  };

  await new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

      if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }

      const chunks = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => {
        const body = Buffer.concat(chunks);
        if (req.url.startsWith('/frame')) {
          frameCount += 1;
          if (frameCount === 1 || frameCount % 120 === 0) {
            console.log(`   rendered frame ${frameCount}...`);
          }
          const ok = ffmpeg.stdin.write(body);
          if (!ok) {
            ffmpeg.stdin.once('drain', () => {
              res.writeHead(200);
              res.end('ok');
            });
          } else {
            res.writeHead(200);
            res.end('ok');
          }
          return;
        }

        if (req.url === '/done') {
          res.writeHead(200);
          res.end('done');
          ffmpeg.stdin.end();
          server.close();
          resolve();
          return;
        }

        if (req.url === '/error') {
          res.writeHead(200);
          res.end('err');
          server.close();
          reject(new Error(body.toString('utf8') || 'Renderer error'));
          return;
        }

        res.writeHead(404);
        res.end();
      });
    });

    server.listen(47912, '127.0.0.1', async () => {
      try {
        console.log('[3/4] Starting Vite dev server & waiting for readiness...');
        const viteJs = path.join(PROJECT_DIR, 'node_modules', 'vite', 'bin', 'vite.js');
        viteProc = spawn(
          process.execPath,
          [viteJs, '--port', '47911', '--strictPort', '--host', '127.0.0.1'],
          { cwd: PROJECT_DIR, stdio: 'inherit', windowsHide: true }
        );
        await waitForUrl('http://127.0.0.1:47911/demo-video.html', 25000);
        console.log('   Vite ready; launching Electron renderer...');
        const electronExe = path.join(PROJECT_DIR, 'node_modules', 'electron', 'dist', 'electron.exe');
        electronProc = spawn(
          electronExe,
          [path.join(__dirname, 'demo-electron.cjs')],
          { cwd: PROJECT_DIR, stdio: 'inherit' }
        );
        electronProc.on('exit', (code) => {
          if (code !== 0 && frameCount === 0) {
            server.close();
            reject(new Error(`Electron exited early with code ${code}`));
          }
        });
      } catch (err) {
        server.close();
        reject(err);
      }
    });
  }).then(
    () =>
      new Promise((res, rej) => {
        ffmpeg.on('close', (code) => {
          cleanup();
          if (code === 0) {
            console.log(`[4/4] Video written (${frameCount} frames) -> ${OUT_MP4}`);
            res();
          } else {
            rej(new Error(`ffmpeg exited with code ${code}: ${ffmpegErr.slice(-800)}`));
          }
        });
      }),
    (err) => {
      cleanup();
      try { ffmpeg.kill(); } catch {}
      throw err;
    }
  );
}

main().catch((err) => {
  console.error('FAILED:', err);
  process.exit(1);
});
