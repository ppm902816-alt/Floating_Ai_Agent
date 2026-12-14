const fs = window.require('fs');
const path = window.require('path');
const os = window.require('os');

const FRAMES_DIR = path.join(os.tmpdir(), 'ganpat-reel-frames');
const AV_DIR = path.join(os.tmpdir(), 'ganpat-reel-av');

const W = 1080;
const H = 1920;
const FPS = 24;
const DURATION = 38.0;
const TOTAL_FRAMES = Math.round(DURATION * FPS);

const outCanvas = document.getElementById('stage-out');
const ctx = outCanvas.getContext('2d', { alpha: false });

let currentAvImg = null;
const avCache = new Map();

async function loadAvatarFrame(avIdx) {
  const padded = String(avIdx).padStart(4, '0');
  if (avCache.has(padded)) return avCache.get(padded);
  const fullPath = path.join(AV_DIR, `av_${padded}.jpg`);
  if (!fs.existsSync(fullPath)) return currentAvImg;
  const buf = fs.readFileSync(fullPath);
  const bmp = await createImageBitmap(new Blob([buf], { type: 'image/jpeg' }));
  if (avCache.size > 32) {
    const firstKey = avCache.keys().next().value;
    const oldBmp = avCache.get(firstKey);
    avCache.delete(firstKey);
    if (oldBmp && oldBmp !== currentAvImg && typeof oldBmp.close === 'function') {
      oldBmp.close();
    }
  }
  avCache.set(padded, bmp);
  return bmp;
}

const STEPS = [
  {
    id: '01',
    start: 0.0,
    end: 5.5,
    badge: 'GITHUB TO WINDOWS • 60s SETUP',
    title: '3D AI Companion on Windows',
    subtitle: 'Free open-source desktop assistant powered by Gemini Live',
    voText: 'Want a 3D AI companion on Windows? Here is how to install Ganpat from GitHub.',
    avRange: [18, 125],
    emoji: '🚀',
    accent: '#38bdf8',
    barTheme: 'aurora',
    commands: ['Repo: ppm902816-alt/Floating_Ai_Agent', 'Runs natively on Windows 10 / 11']
  },
  {
    id: '02',
    start: 5.5,
    end: 12.0,
    badge: 'PREREQUISITES + CLONE',
    title: 'Clone from GitHub',
    subtitle: 'Install Node.js LTS & clone the repository in Terminal',
    voText: 'Step one: Check Node JS, open Windows Terminal, and git clone the Floating AI Agent repository.',
    avRange: [148, 270],
    emoji: '💻',
    accent: '#22d3ee',
    barTheme: 'aurora',
    commands: [
      'git clone https://github.com/ppm902816-alt/Floating_Ai_Agent.git',
      'cd Floating_Ai_Agent'
    ]
  },
  {
    id: '03',
    start: 12.0,
    end: 18.5,
    badge: 'DEPENDENCIES + PRODUCTION BUILD',
    title: 'Install & Build App',
    subtitle: 'Fetch Electron, Three.js & TalkingHead then bundle with Vite',
    voText: 'Step two: Run npm install to fetch dependencies, then npm run build to compile the app.',
    avRange: [290, 435],
    emoji: '⚙️',
    accent: '#a855f7',
    barTheme: 'cyber',
    commands: ['npm install', 'npm run build']
  },
  {
    id: '04',
    start: 18.5,
    end: 24.0,
    badge: 'LAUNCH DESKTOP OVERLAY',
    title: 'Start Ganpat on Windows',
    subtitle: 'Launch transparent always-on-top 3D avatar over any app',
    voText: 'Step three: Type npm start to launch Ganpat transparently over your Windows desktop.',
    avRange: [460, 588],
    emoji: '✨',
    accent: '#34d399',
    barTheme: 'emerald',
    commands: ['npm start', 'Or dev hot-reload: npm run dev']
  },
  {
    id: '05',
    start: 24.0,
    end: 30.5,
    badge: 'API KEY + LIVE CONNECTION',
    title: 'Connect Google Gemini Key',
    subtitle: 'Saved locally inside your app — zero secrets committed',
    voText: 'Step four: Click plus, open Settings, paste your free Google Gemini key, and hit Connect Live.',
    avRange: [625, 745],
    emoji: '🔑',
    accent: '#fb923c',
    barTheme: 'sunset',
    commands: ['1. Click "+" -> Settings & API Key', '2. Paste AIza... key -> Connect Live']
  },
  {
    id: '06',
    start: 30.5,
    end: 38.0,
    badge: 'READY TO TALK • SAVE & CLONE',
    title: 'Talk, Customize & Automate!',
    subtitle: 'Ctrl+Shift+M to mute/unmute • Customize look in Model Studio',
    voText: 'Press Control Shift M to talk in English, Hindi, or Marathi. Save this reel and clone from GitHub!',
    avRange: [770, 940],
    emoji: '🔥',
    accent: '#fbbf24',
    barTheme: 'gold',
    commands: ['Ctrl + Shift + M  (Global Mic Hotkey)', 'github.com/ppm902816-alt/Floating_Ai_Agent']
  }
];

const BAR_THEMES = {
  aurora: { bg0: '#1b2436', bg1: '#1d4ed8', glow: 'rgba(147,197,253,0.8)', border: 'rgba(147,197,253,0.6)' },
  cyber: { bg0: '#161030', bg1: '#a21caf', glow: 'rgba(34,211,238,0.85)', border: 'rgba(232,121,249,0.65)' },
  emerald: { bg0: '#0a201c', bg1: '#059669', glow: 'rgba(110,231,183,0.8)', border: 'rgba(52,211,153,0.6)' },
  sunset: { bg0: '#271319', bg1: '#ea580c', glow: 'rgba(253,186,116,0.8)', border: 'rgba(251,146,60,0.65)' },
  gold: { bg0: '#201a0e', bg1: '#d97706', glow: 'rgba(253,224,71,0.8)', border: 'rgba(251,191,36,0.65)' }
};

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function wrapLines(text, maxW, font) {
  ctx.font = font;
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    if (ctx.measureText(w).width > maxW) {
      if (cur) {
        lines.push(cur);
        cur = '';
      }
      let chunk = '';
      for (const ch of w) {
        if (ctx.measureText(chunk + ch).width > maxW && chunk) {
          lines.push(chunk);
          chunk = ch;
        } else {
          chunk += ch;
        }
      }
      cur = chunk;
      continue;
    }
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawTerminalWindow(x, y, w, h, titleText, lines) {
  roundRect(x, y, w, h, 24);
  ctx.fillStyle = '#090e1a';
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Title bar
  roundRect(x, y, w, 54, [24, 24, 0, 0]);
  ctx.fillStyle = '#141d31';
  ctx.fill();
  ['#ef4444', '#f59e0b', '#22c55e'].forEach((c, idx) => {
    ctx.beginPath();
    ctx.arc(x + 32 + idx * 24, y + 27, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = c;
    ctx.fill();
  });
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '700 19px Segoe UI, sans-serif';
  ctx.fillText(titleText, x + 114, y + 34);

  let cy = y + 102;
  for (const ln of lines) {
    ctx.fillStyle = ln.color || '#e2e8f0';
    ctx.font = ln.font || '600 22px Consolas, Segoe UI, monospace';
    ctx.fillText(ln.text, x + 32, cy);
    cy += ln.gap || 44;
  }
}

function drawStageVisual(step, stepProgress, tSec) {
  const sx = 46;
  const sy = 286;
  const sw = 988;
  const sh = 918;

  roundRect(sx, sy, sw, sh, 34);
  ctx.fillStyle = 'rgba(10, 17, 34, 0.84)';
  ctx.fill();
  ctx.strokeStyle = step.accent + '55';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (step.id === '01') {
    // Showcase GitHub Hero + Windows Overlay Preview
    roundRect(sx + 38, sy + 36, sw - 76, 130, 22);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.stroke();

    ctx.fillStyle = '#7dd3fc';
    ctx.font = '700 18px Segoe UI, sans-serif';
    ctx.fillText('GITHUB REPOSITORY', sx + 68, sy + 76);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 28px Consolas, sans-serif';
    ctx.fillText('ppm902816-alt / Floating_Ai_Agent', sx + 68, sy + 120);

    // Mini Windows 11 glass preview box with 3 feature cards
    const feats = [
      { icon: '🎙️', title: 'Live Multilingual Voice', desc: 'English, Hindi & Marathi + Ctrl+Shift+M mute' },
      { icon: '💻', title: 'VS Code & Windows Control', desc: 'Open Explorer folders, edit code, scroll & OCR' },
      { icon: '🎨', title: '3D Model Studio + AI Images', desc: 'Live themes, backside emblems & webcam vision' }
    ];
    feats.forEach((f, idx) => {
      const fy = sy + 200 + idx * 182;
      roundRect(sx + 38, fy, sw - 76, 152, 24);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.stroke();

      ctx.font = '46px Segoe UI Emoji, sans-serif';
      ctx.fillText(f.icon, sx + 74, fy + 92);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 30px Segoe UI, sans-serif';
      ctx.fillText(f.title, sx + 154, fy + 66);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 23px Segoe UI, sans-serif';
      ctx.fillText(f.desc, sx + 154, fy + 110);
    });

    // Bottom floating pill preview
    roundRect(sx + 170, sy + 768, sw - 340, 102, 51);
    const barG = ctx.createLinearGradient(sx + 170, sy + 768, sx + sw - 170, sy + 870);
    barG.addColorStop(0, '#172554');
    barG.addColorStop(0.5, '#2563eb');
    barG.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = barG;
    ctx.fill();
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.8)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 28px Segoe UI, sans-serif';
    ctx.fillText('+   📷   Ask Ganpat...                 🎙️   ×', sx + 225, sy + 830);
    return;
  }

  if (step.id === '02') {
    // Prereq pill + live typing terminal for git clone
    roundRect(sx + 36, sy + 32, sw - 72, 112, 20);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.5)';
    ctx.stroke();
    ctx.fillStyle = '#6ee7b7';
    ctx.font = '700 24px Segoe UI, sans-serif';
    ctx.fillText('PREREQUISITE: Node.js 18+ & Git installed on Windows', sx + 68, sy + 80);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 21px Segoe UI, sans-serif';
    ctx.fillText('Open Windows PowerShell or Command Prompt (Win + R -> wt)', sx + 68, sy + 118);

    const cmd1 = 'git clone https://github.com/ppm902816-alt/Floating_Ai_Agent.git';
    const typed1Len = Math.min(cmd1.length, Math.floor(stepProgress * 1.65 * cmd1.length));
    const cursor1 = stepProgress < 0.65 && Math.floor(tSec * 4) % 2 === 0 ? '_' : '';

    const lines = [
      { text: 'PS D:\\> node -v', color: '#7dd3fc', gap: 38 },
      { text: 'v20.18.0  (Ready)', color: '#4ade80', gap: 56 },
      { text: 'PS D:\\> ' + cmd1.slice(0, 42), color: '#f8fafc', gap: 36 }
    ];
    if (typed1Len <= 42) {
      lines[2].text = 'PS D:\\> ' + cmd1.slice(0, typed1Len) + cursor1;
    } else {
      lines.push({ text: '        ' + cmd1.slice(42, typed1Len) + cursor1, color: '#f8fafc', gap: 50 });
    }
    if (stepProgress > 0.62) {
      lines.push({ text: "Cloning into 'Floating_Ai_Agent'...", color: '#94a3b8', gap: 38 });
      lines.push({ text: 'Receiving objects: 100% — done.', color: '#4ade80', gap: 56 });
    }
    if (stepProgress > 0.78) {
      lines.push({ text: 'PS D:\\> cd Floating_Ai_Agent', color: '#38bdf8', gap: 44 });
    }
    drawTerminalWindow(sx + 36, sy + 174, sw - 72, 706, 'Windows PowerShell — Clone Repository', lines);
    return;
  }

  if (step.id === '03') {
    const pct = Math.min(100, Math.round(stepProgress * 145));
    const filled = Math.round((pct / 100) * 26);
    const bar = '█'.repeat(filled) + '░'.repeat(26 - filled);
    const lines = [
      { text: 'PS D:\\Floating_Ai_Agent> npm install', color: '#7dd3fc', gap: 42 },
      { text: 'Installing Electron, Three.js, Vite, TalkingHead...', color: '#94a3b8', gap: 38 },
      { text: `[${bar}] ${pct}%`, color: '#c084fc', gap: 56 }
    ];
    if (stepProgress > 0.42) {
      lines.push({ text: 'added packages cleanly (0 vulnerabilities)', color: '#4ade80', gap: 60 });
      lines.push({ text: 'PS D:\\Floating_Ai_Agent> npm run build', color: '#7dd3fc', gap: 44 });
      lines.push({ text: 'vite v5.4.21 building for production...', color: '#94a3b8', gap: 38 });
    }
    if (stepProgress > 0.72) {
      lines.push({ text: '✓ 25 modules transformed.', color: '#4ade80', gap: 36 });
      lines.push({ text: '✓ dist/index.html + assets built cleanly!', color: '#4ade80', gap: 52 });
      lines.push({ text: 'READY TO LAUNCH ON WINDOWS!', color: '#fbbf24', font: '700 26px Segoe UI, sans-serif' });
    }
    drawTerminalWindow(sx + 36, sy + 36, sw - 72, 844, 'Windows PowerShell — Install & Build', lines);
    return;
  }

  if (step.id === '04') {
    drawTerminalWindow(sx + 36, sy + 34, sw - 72, 236, 'Windows PowerShell — Launch App', [
      { text: 'PS D:\\Floating_Ai_Agent> npm start', color: '#38bdf8', gap: 40 },
      { text: '> electron .', color: '#94a3b8', gap: 38 },
      { text: '✓ Transparent 3D overlay initialized on Desktop', color: '#4ade80', gap: 36 }
    ]);

    // Windows 11 Simulated Desktop with Ganpat floating transparently!
    const dy = sy + 298;
    const dh = 582;
    roundRect(sx + 36, dy, sw - 72, dh, 24);
    const deskG = ctx.createLinearGradient(sx + 36, dy, sx + sw - 36, dy + dh);
    deskG.addColorStop(0, '#0f172a');
    deskG.addColorStop(0.6, '#1e1b4b');
    deskG.addColorStop(1, '#0c4a6e');
    ctx.fillStyle = deskG;
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.stroke();

    // VS Code backdrop window inside Windows desktop
    roundRect(sx + 74, dy + 38, 560, 440, 16);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 18px Segoe UI, sans-serif';
    ctx.fillText('Visual Studio Code — main.js', sx + 98, dy + 72);
    const codeRows = [
      'const win = new BrowserWindow({',
      '  transparent: true,',
      '  frame: false,',
      '  alwaysOnTop: true',
      '});',
      '// Ganpat floats above ANY app!'
    ];
    codeRows.forEach((cr, idx) => {
      ctx.fillStyle = idx === 5 ? '#34d399' : '#7dd3fc';
      ctx.font = '500 20px Consolas, monospace';
      ctx.fillText(cr, sx + 98, dy + 132 + idx * 42);
    });

    // Floating Avatar Card popping into top-right of desktop preview
    const popScale = Math.min(1, stepProgress * 2.1);
    ctx.save();
    ctx.globalAlpha = popScale;
    roundRect(sx + 610, dy + 46, 300, 396, 28);
    ctx.fillStyle = 'rgba(10, 15, 30, 0.65)';
    ctx.fill();
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    if (currentAvImg) {
      ctx.save();
      roundRect(sx + 616, dy + 54, 288, 312, 22);
      ctx.clip();
      ctx.drawImage(currentAvImg, sx + 616, dy + 54, 288, 338);
      ctx.restore();
    }
    roundRect(sx + 628, dy + 372, 264, 48, 24);
    ctx.fillStyle = '#065f46';
    ctx.fill();
    ctx.strokeStyle = '#34d399';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 18px Segoe UI, sans-serif';
    ctx.fillText('+  📷  Ask Ganpat...  🎙️', sx + 650, dy + 403);
    ctx.restore();

    // Windows 11 taskbar
    roundRect(sx + 36, dy + dh - 56, sw - 72, 56, [0, 0, 24, 24]);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 18px Segoe UI, sans-serif';
    ctx.fillText('🪟   🔍 Search   📁 Explorer   💻 VS Code   🤖 Ganpat Running', sx + 74, dy + dh - 21);
    return;
  }

  if (step.id === '05') {
    // Interactive Settings & Gemini API Key Modal Mockup
    roundRect(sx + 56, sy + 42, sw - 112, 834, 28);
    ctx.fillStyle = '#0b1224';
    ctx.fill();
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 32px Segoe UI, sans-serif';
    ctx.fillText('Settings & Gemini API Key', sx + 102, sy + 110);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 21px Segoe UI, sans-serif';
    ctx.fillText('Menu: Click "+" -> Settings & API Key', sx + 102, sy + 150);

    // Step 1 box: Google AI Studio
    roundRect(sx + 102, sy + 190, sw - 204, 150, 20);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.8)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.stroke();
    ctx.fillStyle = '#fdba74';
    ctx.font = '700 22px Segoe UI, sans-serif';
    ctx.fillText('1. Get Free API Key (aistudio.google.com)', sx + 132, sy + 238);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '500 21px Segoe UI, sans-serif';
    ctx.fillText('Sign in -> "Create API Key" -> Copy key (AIza...)', sx + 132, sy + 286);

    // Step 2 box: Key Input Field
    roundRect(sx + 102, sy + 372, sw - 204, 204, 20);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.8)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.stroke();
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '700 22px Segoe UI, sans-serif';
    ctx.fillText('2. Paste Key into Ganpat Settings', sx + 132, sy + 422);

    roundRect(sx + 132, sy + 452, sw - 264, 68, 14);
    ctx.fillStyle = '#040814';
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.stroke();
    const maskKey = 'AIzaSyD9x•••••••••••••••kL4mQ8w';
    const showKeyLen = Math.min(maskKey.length, Math.floor(Math.max(0, stepProgress - 0.12) * 2.2 * maskKey.length));
    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 24px Consolas, monospace';
    ctx.fillText(maskKey.slice(0, showKeyLen) || 'Paste AIza... key here', sx + 158, sy + 495);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 18px Segoe UI, sans-serif';
    ctx.fillText('Saved locally in Electron localStorage — never uploaded to git', sx + 132, sy + 554);

    // Step 3 Connect Live Button
    const connected = stepProgress > 0.56;
    roundRect(sx + 102, sy + 618, sw - 204, 108, 22);
    ctx.fillStyle = connected ? '#059669' : '#2563eb';
    ctx.fill();
    ctx.strokeStyle = connected ? '#6ee7b7' : '#93c5fd';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 30px Segoe UI, sans-serif';
    ctx.fillText(connected ? '✓   GEMINI LIVE CONNECTED!' : '⚡  Save & Connect Live', sx + 250, sy + 683);

    // Live Model badge
    roundRect(sx + 102, sy + 756, sw - 204, 78, 16);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fill();
    ctx.fillStyle = '#34d399';
    ctx.font = '600 20px Consolas, sans-serif';
    ctx.fillText('Model: gemini-2.5-flash-native-audio-preview-12-2025', sx + 132, sy + 804);
    return;
  }

  // Step 06: Ctrl+Shift+M + Model Studio + Call To Action
  roundRect(sx + 48, sy + 36, sw - 96, 172, 24);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#fde047';
  ctx.font = '700 20px Segoe UI, sans-serif';
  ctx.fillText('GLOBAL WINDOWS MIC SHORTCUT', sx + 82, sy + 82);

  ['Ctrl', 'Shift', 'M'].forEach((k, idx) => {
    const kx = sx + 82 + idx * 145;
    roundRect(kx, sy + 106, 118, 72, 16);
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 30px Segoe UI, sans-serif';
    ctx.fillText(k, kx + (k.length === 1 ? 44 : 26), sy + 153);
    if (idx < 2) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 28px Segoe UI, sans-serif';
      ctx.fillText('+', kx + 123, sy + 152);
    }
  });
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 24px Segoe UI, sans-serif';
  ctx.fillText('Mute / Unmute Anywhere', sx + 545, sy + 152);

  // Model Studio Showcase Card
  roundRect(sx + 48, sy + 236, sw - 96, 376, 24);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.stroke();
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '700 20px Segoe UI, sans-serif';
  ctx.fillText('CUSTOMIZE LIVE IN MODEL STUDIO ("+" -> MODEL STUDIO)', sx + 82, sy + 282);

  const items = [
    '8 Full 3D Themes + 6 Search Bar Themes (Aurora, Cyber, Gold...)',
    'Backside Emblems (Arc Core, Stripes, Cyber Wings, Crest)',
    'Custom Greeting Name: "Hello <Your Name>, I am Ganpat!"',
    'Speaks English, Hindi & Marathi + 27 Windows Tools'
  ];
  items.forEach((it, idx) => {
    ctx.fillStyle = '#34d399';
    ctx.font = '700 24px Segoe UI, sans-serif';
    ctx.fillText('✓', sx + 82, sy + 340 + idx * 62);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 24px Segoe UI, sans-serif';
    ctx.fillText(it, sx + 120, sy + 340 + idx * 62);
  });

  // Big Instagram CTA Banner
  roundRect(sx + 48, sy + 644, sw - 96, 230, 26);
  const ctaG = ctx.createLinearGradient(sx + 48, sy + 644, sx + sw - 48, sy + 874);
  ctaG.addColorStop(0, '#1e3a8a');
  ctaG.addColorStop(0.55, '#6d28d9');
  ctaG.addColorStop(1, '#db2777');
  ctx.fillStyle = ctaG;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 36px Segoe UI, sans-serif';
  ctx.fillText('Save This Reel & Try Ganpat Today!', sx + 135, sy + 722);
  ctx.fillStyle = '#fde047';
  ctx.font = '700 25px Consolas, sans-serif';
  ctx.fillText('github.com/ppm902816-alt/Floating_Ai_Agent', sx + 165, sy + 784);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 22px Segoe UI, sans-serif';
  ctx.fillText('Full Setup Guide PDF + Feature Demo Included in Repo', sx + 215, sy + 834);
}

let bgCanvas = null;

function ensureBgCanvas() {
  if (bgCanvas) return bgCanvas;
  bgCanvas = document.createElement('canvas');
  bgCanvas.width = W;
  bgCanvas.height = H;
  const bctx = bgCanvas.getContext('2d', { alpha: false });
  const bg = bctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#040712');
  bg.addColorStop(0.5, '#081024');
  bg.addColorStop(1, '#040711');
  bctx.fillStyle = bg;
  bctx.fillRect(0, 0, W, H);
  bctx.strokeStyle = 'rgba(148, 163, 184, 0.045)';
  bctx.lineWidth = 1;
  for (let gx = 0; gx < W; gx += 60) {
    bctx.beginPath();
    bctx.moveTo(gx, 0);
    bctx.lineTo(gx, H);
    bctx.stroke();
  }
  for (let gy = 0; gy < H; gy += 60) {
    bctx.beginPath();
    bctx.moveTo(0, gy);
    bctx.lineTo(W, gy);
    bctx.stroke();
  }
  return bgCanvas;
}

function drawFrame(tSec, step, stepIdx, stepProgress) {
  // 1. Cached Vertical Dark Studio Backdrop
  ctx.drawImage(ensureBgCanvas(), 0, 0);

  // Accent radial glow
  const orbTop = ctx.createRadialGradient(540, 200, 10, 540, 200, 520);
  orbTop.addColorStop(0, step.accent + '33');
  orbTop.addColorStop(1, 'transparent');
  ctx.fillStyle = orbTop;
  ctx.fillRect(0, 0, W, 720);

  // 2. Top Segmented Progress & Step Header Card (y=58..258)
  const segGap = 10;
  const segW = (W - 92 - segGap * (STEPS.length - 1)) / STEPS.length;
  STEPS.forEach((st, idx) => {
    const sx = 46 + idx * (segW + segGap);
    roundRect(sx, 54, segW, 8, 4);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.fill();
    let fillRatio = idx < stepIdx ? 1 : idx === stepIdx ? stepProgress : 0;
    if (fillRatio > 0) {
      roundRect(sx, 54, Math.max(8, segW * fillRatio), 8, 4);
      ctx.fillStyle = step.accent;
      ctx.fill();
    }
  });

  // Badge pill dynamically sized via measureText!
  const badgeText = `STEP ${step.id} / 06  •  ${step.badge}`;
  ctx.font = '800 20px Segoe UI, sans-serif';
  const badgeW = ctx.measureText(badgeText).width + 44;
  roundRect(46, 84, badgeW, 40, 20);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fill();
  ctx.strokeStyle = step.accent;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = step.accent;
  ctx.fillText(badgeText, 68, 111);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 50px Segoe UI, sans-serif';
  ctx.fillText(step.title, 46, 184);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 25px Segoe UI, sans-serif';
  ctx.fillText(step.subtitle, 46, 230);

  // 3. Center Tutorial Stage
  drawStageVisual(step, stepProgress, tSec);

  // 4. Bottom Presenter + Instagram Karaoke Subtitles (y=1230..1782)
  // Left Card: Subtitles + Copyable Commands
  roundRect(46, 1230, 566, 550, 30);
  ctx.fillStyle = 'rgba(11, 17, 34, 0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#7dd3fc';
  ctx.font = '800 18px Segoe UI, sans-serif';
  ctx.fillText('VOICEOVER GUIDE', 80, 1276);

  const subLines = wrapLines(step.voText, 496, '700 29px Segoe UI, sans-serif');
  subLines.forEach((ln, idx) => {
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 29px Segoe UI, sans-serif';
    ctx.fillText(ln, 80, 1326 + idx * 42);
  });

  ctx.fillStyle = '#a5b4fc';
  ctx.font = '800 17px Segoe UI, sans-serif';
  ctx.fillText('QUICK COMMANDS / ACTIONS', 80, 1554);

  step.commands.forEach((cmd, idx) => {
    const cy = 1574 + idx * 92;
    roundRect(76, cy, 506, 76, 16);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.86)';
    ctx.fill();
    ctx.strokeStyle = step.accent + '66';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    let cmdFont = '600 17px Consolas, Segoe UI, monospace';
    let cmdLines = wrapLines(cmd, 466, cmdFont);
    if (cmdLines.length > 2) {
      cmdFont = '600 14.5px Consolas, Segoe UI, monospace';
      cmdLines = wrapLines(cmd, 466, cmdFont);
    }
    ctx.fillStyle = '#7dd3fc';
    ctx.font = cmdFont;
    if (cmdLines.length === 1) {
      ctx.fillText(cmdLines[0], 96, cy + 45);
    } else {
      ctx.fillText(cmdLines[0], 96, cy + 32);
      ctx.fillText(cmdLines[1] || '', 96, cy + 58);
    }
  });

  // Right Card: Live 3D Ganpat Presenter
  ctx.save();
  roundRect(634, 1230, 400, 550, 30);
  ctx.fillStyle = '#090e1c';
  ctx.fill();
  ctx.clip();

  if (currentAvImg) {
    ctx.drawImage(currentAvImg, 636, 1236, 396, 465);
  }
  ctx.restore();

  roundRect(634, 1230, 400, 550, 30);
  ctx.strokeStyle = step.accent + '88';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Emoji bubble in crisp floating pill
  ctx.font = '44px Segoe UI Emoji, sans-serif';
  ctx.fillText(step.emoji, 956, 1296);

  // Synced mini chat bar pill at base of presenter card
  const barTheme = BAR_THEMES[step.barTheme] || BAR_THEMES.aurora;
  roundRect(660, 1700, 348, 56, 28);
  const bGrad = ctx.createLinearGradient(660, 1700, 1008, 1756);
  bGrad.addColorStop(0, barTheme.bg0);
  bGrad.addColorStop(0.7, barTheme.bg1);
  bGrad.addColorStop(1, barTheme.bg0);
  ctx.fillStyle = bGrad;
  ctx.fill();
  ctx.strokeStyle = barTheme.border;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 18px Segoe UI, sans-serif';
  ctx.fillText('+  📷   Ask Ganpat...       🎙️  ×', 686, 1735);
}

function yieldUnthrottled() {
  return new Promise((resolve) => {
    const mc = new MessageChannel();
    mc.port1.onmessage = () => resolve();
    mc.port2.postMessage(null);
  });
}

async function runReelRender() {
  console.log('[Reel] Starting synchronous pure-2D 912-frame composition...');
  fs.mkdirSync(FRAMES_DIR, { recursive: true });

  for (let frameIdx = 0; frameIdx < TOTAL_FRAMES; frameIdx += 1) {
    const tSec = frameIdx / FPS;
    let stepIdx = STEPS.findIndex((s) => tSec >= s.start && tSec < s.end);
    if (stepIdx === -1) stepIdx = STEPS.length - 1;
    const step = STEPS[stepIdx];
    const stepProgress = Math.max(0, Math.min(1, (tSec - step.start) / (step.end - step.start)));

    const [avStart, avEnd] = step.avRange;
    const avSpan = Math.max(1, avEnd - avStart);
    const avIdx = avStart + Math.min(avSpan, Math.floor(stepProgress * avSpan));
    currentAvImg = await loadAvatarFrame(avIdx);

    drawFrame(tSec, step, stepIdx, stepProgress);

    const dataUrl = outCanvas.toDataURL('image/jpeg', 0.90);
    const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
    const outFile = path.join(FRAMES_DIR, `frame_${String(frameIdx).padStart(4, '0')}.jpg`);
    fs.writeFileSync(outFile, Buffer.from(base64, 'base64'));

    if (frameIdx === 0 || (frameIdx + 1) % 100 === 0 || frameIdx === TOTAL_FRAMES - 1) {
      console.log(`[Reel] rendered frame ${frameIdx + 1} / ${TOTAL_FRAMES}`);
    }
    if (frameIdx % 16 === 0) {
      await yieldUnthrottled();
    }
  }

  console.log('[Reel] All 912 frames saved; closing window.');
  window.close();
}

runReelRender().catch((err) => {
  console.error('[ReelFATAL]', err.stack || err.message || err);
  setTimeout(() => window.close(), 1200);
});
