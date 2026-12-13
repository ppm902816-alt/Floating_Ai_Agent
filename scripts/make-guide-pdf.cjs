const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

const PROJECT_DIR = path.resolve(__dirname, '..');
const OUT_PDF = path.join(PROJECT_DIR, 'assets', 'Ganpat-Complete-Guide.pdf');

// If launched via plain `node scripts/make-guide-pdf.cjs`, re-exec inside Electron
if (!process.versions.electron) {
  const electronExe = path.join(PROJECT_DIR, 'node_modules', 'electron', 'dist', 'electron.exe');
  const child = spawn(electronExe, [__filename], {
    cwd: PROJECT_DIR,
    stdio: 'inherit'
  });
  child.on('exit', (code) => process.exit(code || 0));
  return;
}

const { app, BrowserWindow } = require('electron');

function buildHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Ganpat — Complete User & Developer Guide</title>
<style>
  @page {
    size: A4;
    margin: 9mm 10mm 12mm 10mm;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif;
    color: #0f172a;
    background: #ffffff;
    font-size: 8.8pt;
    line-height: 1.34;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .page-break { page-break-before: always; }
  .avoid-break { break-inside: avoid; page-break-inside: avoid; }

  .hero {
    background: linear-gradient(135deg, #070d1f 0%, #0f172a 55%, #1e3a8a 100%);
    color: #f8fafc;
    border-radius: 12px;
    padding: 14px 18px;
    margin-bottom: 10px;
    border: 1px solid #1e40af;
  }
  .hero-badge {
    display: inline-block;
    font-size: 7pt;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #7dd3fc;
    background: rgba(56, 189, 248, 0.16);
    border: 1px solid rgba(56, 189, 248, 0.35);
    border-radius: 999px;
    padding: 2px 9px;
    margin-bottom: 6px;
  }
  .hero h1 {
    margin: 0 0 4px;
    font-size: 18pt;
    font-weight: 800;
    letter-spacing: -0.01em;
    color: #ffffff;
  }
  .hero p {
    margin: 0;
    font-size: 9pt;
    color: #cbd5e1;
  }
  .meta-strip {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 9px;
  }
  .meta-pill {
    background: rgba(15, 23, 42, 0.72);
    border: 1px solid rgba(148, 163, 184, 0.28);
    border-radius: 7px;
    padding: 3px 8px;
    font-size: 7.5pt;
    color: #e2e8f0;
  }
  .meta-pill strong { color: #38bdf8; }

  h2 {
    font-size: 11pt;
    font-weight: 800;
    color: #0f172a;
    margin: 9px 0 5px;
    padding-bottom: 3px;
    border-bottom: 2px solid #2563eb;
    display: flex;
    align-items: center;
    gap: 6px;
    break-after: avoid;
    page-break-after: avoid;
  }
  h3 {
    font-size: 9.2pt;
    font-weight: 700;
    color: #1e3a8a;
    margin: 4px 0 3px;
  }

  .grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  .grid-3 {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 7px;
  }
  .card {
    background: #f8fafc;
    border: 1px solid #cbd5e1;
    border-radius: 9px;
    padding: 8px 10px;
    break-inside: avoid;
  }
  .card.dark {
    background: #0f172a;
    color: #e2e8f0;
    border-color: #334155;
  }
  .card.dark h3 { color: #7dd3fc; }

  ul, ol {
    margin: 3px 0 3px 15px;
    padding: 0;
  }
  li { margin-bottom: 2px; }

  code {
    font-family: Consolas, 'Courier New', monospace;
    font-size: 7.8pt;
    background: #e2e8f0;
    color: #0f172a;
    padding: 0.5px 3.5px;
    border-radius: 4px;
  }
  .dark code {
    background: #1e293b;
    color: #7dd3fc;
  }
  pre {
    margin: 4px 0;
    padding: 6px 9px;
    background: #0b1120;
    color: #e2e8f0;
    border-radius: 7px;
    font-family: Consolas, monospace;
    font-size: 7.8pt;
    line-height: 1.32;
    overflow-x: auto;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    margin-top: 4px;
    font-size: 7.75pt;
    line-height: 1.28;
  }
  th {
    background: #1e293b;
    color: #f8fafc;
    text-align: left;
    padding: 4px 6px;
    font-weight: 700;
  }
  td {
    border-bottom: 1px solid #cbd5e1;
    padding: 3.4px 6px;
    vertical-align: top;
  }
  tr:nth-child(even) td { background: #f8fafc; }
  tr { break-inside: avoid; }

  .tag {
    display: inline-block;
    padding: 1px 5px;
    border-radius: 999px;
    font-size: 6.9pt;
    font-weight: 700;
    background: #dbeafe;
    color: #1e40af;
  }
  .swatch-row {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 3.5px;
    font-size: 8.1pt;
  }
  .swatch {
    width: 12px;
    height: 12px;
    border-radius: 3px;
    border: 1px solid rgba(15, 23, 42, 0.25);
    flex-shrink: 0;
  }
  .footer-note {
    margin-top: 8px;
    padding: 7px 10px;
    border-left: 3px solid #2563eb;
    background: #eff6ff;
    border-radius: 0 8px 8px 0;
    font-size: 8pt;
    break-inside: avoid;
    page-break-inside: avoid;
  }
</style>
</head>
<body>

  <!-- PAGE 1: OVERVIEW & SETUP -->
  <div class="hero">
    <div class="hero-badge">Complete Documentation &bull; GitHub Edition</div>
    <h1>Ganpat &mdash; Floating 3D AI Desktop Companion</h1>
    <p>
      Always-on-top transparent Windows 3D AI assistant built with <strong>Electron</strong>, <strong>Vite</strong>,
      <strong>Three.js</strong>, <strong>TalkingHead</strong>, and the <strong>Gemini Live API</strong>
      (<code>models/gemini-2.5-flash-native-audio-preview-12-2025</code>).
    </p>
    <div class="meta-strip">
      <div class="meta-pill"><strong>Repo:</strong> github.com/ppm902816-alt/Floating_Ai_Agent</div>
      <div class="meta-pill"><strong>Demo Video:</strong> assets/ganpat-demo.mp4 (45s HD)</div>
      <div class="meta-pill"><strong>Mic Hotkey:</strong> Ctrl + Shift + M</div>
      <div class="meta-pill"><strong>Model Studio:</strong> 127.0.0.1:47832/model-studio</div>
    </div>
  </div>

  <h2>1. Architecture &amp; Stack Summary</h2>
  <div class="grid-3">
    <div class="card">
      <h3>Core Runtime</h3>
      <ul>
        <li><code>electron</code> (^31.7.7) frameless transparent desktop overlay</li>
        <li><code>vite</code> (^5.4.11) frontend bundler (port 5173 in dev)</li>
        <li><code>three</code> (^0.186.0) + <code>@met4citizen/talkinghead</code> (^1.4.0)</li>
      </ul>
    </div>
    <div class="card">
      <h3>Voice &amp; AI Pipeline</h3>
      <ul>
        <li>Gemini Live WebSocket (<code>BidiGenerateContent</code>)</li>
        <li>16kHz PCM mic capture (<code>src/pcm-processor.js</code>)</li>
        <li>Same-language replies: English, Hindi, Marathi</li>
        <li>27 native Windows &amp; UI function-calling tools</li>
      </ul>
    </div>
    <div class="card">
      <h3>Windows Automation</h3>
      <ul>
        <li>WinRT OCR (<code>Windows.Media.Ocr</code>) screen reader</li>
        <li>VS Code editor &amp; File Explorer control</li>
        <li>Chrome search, Gmail, WhatsApp, YouTube, Media</li>
        <li>Gemini AI image editing &amp; image generation</li>
      </ul>
    </div>
  </div>

  <h2>2. Quick Start Installation &amp; Launch</h2>
  <div class="grid-2">
    <div class="card dark">
      <h3>Install &amp; Run Locally (Windows)</h3>
      <pre>git clone https://github.com/ppm902816-alt/Floating_Ai_Agent.git
cd floating-ai-avatar
npm install
npm run build
npm start</pre>
      <p style="margin:4px 0 0; font-size:8.4pt; color:#cbd5e1;">
        For hot-reload development (Vite + Electron together), run: <code>npm run dev</code>.
      </p>
    </div>
    <div class="card">
      <h3>Gemini API Key &amp; Security</h3>
      <ol>
        <li>Launch Ganpat and click <strong><code>+</code> &rarr; Settings &amp; API Key</strong> (or the hover gear button).</li>
        <li>Paste your Google AI Studio API key (<code>AIza...</code>).</li>
        <li>The key is stored locally in <code>localStorage</code> inside your Electron profile &mdash; never committed to git.</li>
        <li>Click <strong>Connect Live</strong> (auto-connects on future launches).</li>
      </ol>
    </div>
  </div>

  <h2>3. Essential Shortcuts &amp; Aurora Chat Bar Controls</h2>
  <div class="grid-2">
    <div class="card">
      <h3>Desktop &amp; Microphone Shortcuts</h3>
      <table>
        <tr><th>Control</th><th>Action</th></tr>
        <tr><td><code>Ctrl + Shift + M</code></td><td>Global Windows Mic Mute / Unmute (works across all apps)</td></tr>
        <tr><td><strong>Drag Handle / Avatar</strong></td><td>Reposition floating Ganpat anywhere on desktop</td></tr>
        <tr><td><code>Up / Down</code> in Chat</td><td>Recall previous typed prompts in the input bar</td></tr>
        <tr><td><code>+</code> Menu</td><td>Open Chat Page, Settings &amp; API Key, or Model Studio (Web)</td></tr>
      </table>
    </div>
    <div class="card">
      <h3>Aurora Command Capsule &amp; Avatar Features</h3>
      <ul>
        <li><strong>Frosted Glass Capsule:</strong> <code>+</code> menu, Camera toggle button, <code>Ask Ganpat...</code> text field, Mic mute toggle, and <code>&times;</code> clear/hide button.</li>
        <li><strong>Spoken Command Echo:</strong> Voice commands appear automatically inside the chat bar &amp; chat drawer before replies stream back.</li>
        <li><strong>Custom 3D Model:</strong> Replace <code>public/boy-default.glb</code> with a Ready Player Me <code>.glb</code> exported with <code>morphTargets=ARKit,Oculus+Visemes</code> saved at <code>public/avatar.glb</code>.</li>
      </ul>
    </div>
  </div>

  <!-- PAGE 2: COMPLETE COMMAND & TOOL REFERENCE -->
  <div class="page-break"></div>
  <h2>4. All 27 Gemini Live Tools &amp; Voice/Chat Commands</h2>
  <p style="margin:0 0 6px;">
    Every tool below can be triggered naturally by speaking in <strong>English, Hindi, or Marathi</strong>, or by typing into the Aurora Chat Bar.
  </p>

  <table>
    <thead>
      <tr>
        <th style="width:18%;">Category</th>
        <th style="width:22%;">Tool Name</th>
        <th style="width:33%;">Capabilities</th>
        <th style="width:27%;">Example Spoken / Typed Commands</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><span class="tag">VS Code</span></td>
        <td><code>vscode_edit_code</code></td>
        <td>Focus/open in VS Code; write, insert/delete/replace lines, <code>modify_code</code>, comment, format, save (<code>Ctrl+S</code>), undo/redo, run terminal.</td>
        <td>&ldquo;Go to line 42, delete 2 lines and save&rdquo; / &ldquo;Format and run terminal&rdquo;</td>
      </tr>
      <tr>
        <td><span class="tag">VS Code</span></td>
        <td><code>open_in_vscode</code></td>
        <td>Open any folder, project alias, or file in VS Code, or switch to an already-open VS Code window by title.</td>
        <td>&ldquo;Open floating-ai-avatar in VS Code&rdquo;</td>
      </tr>
      <tr>
        <td><span class="tag">VS Code</span></td>
        <td><code>show_code_snippet</code></td>
        <td>Render formatted, copyable code in a scrollable in-app Code Viewer card.</td>
        <td>&ldquo;Show me Python QuickSort code&rdquo;</td>
      </tr>
      <tr>
        <td><span class="tag">Screen OCR</span></td>
        <td><code>read_screen_content</code></td>
        <td>Full-resolution screenshot + <code>Windows.Media.Ocr</code> extraction of all visible text + foreground window title.</td>
        <td>&ldquo;Read what error is written on my screen&rdquo;</td>
      </tr>
      <tr>
        <td><span class="tag">Scrolling</span></td>
        <td><code>scroll_window</code></td>
        <td>Scroll active app, Chrome, VS Code, PDF, or Explorer (<code>up</code>, <code>down</code>, <code>left</code>, <code>right</code>, <code>top</code>, <code>bottom</code>, <code>page_down</code>, <code>page_up</code>).</td>
        <td>&ldquo;Scroll down in Chrome&rdquo; / &ldquo;Scroll to bottom&rdquo;</td>
      </tr>
      <tr>
        <td><span class="tag">Files</span></td>
        <td><code>open_file_or_folder</code></td>
        <td>Open folders/files directly in File Explorer, VS Code, or default app (Desktop, Downloads, Documents, Pictures, D:\...).</td>
        <td>&ldquo;Open Downloads in File Explorer&rdquo;</td>
      </tr>
      <tr>
        <td><span class="tag">Files</span></td>
        <td><code>list_or_find_files</code></td>
        <td>List or search files/folders inside Desktop, Downloads, Documents, Pictures, C:\, D:\, or custom paths.</td>
        <td>&ldquo;Find resume in Documents&rdquo;</td>
      </tr>
      <tr>
        <td><span class="tag">Windows</span></td>
        <td><code>focus_window</code></td>
        <td>Bring any open File Explorer, VS Code, or desktop window to foreground (or open folder if closed).</td>
        <td>&ldquo;Switch to DSA practice Explorer window&rdquo;</td>
      </tr>
      <tr>
        <td><span class="tag">Apps</span></td>
        <td><code>open_windows_app</code><br/><code>close_windows_app</code></td>
        <td>Launch or exit Windows apps (Chrome, Edge, VS Code, WhatsApp, Calculator, Notepad, Paint, Spotify, Terminal, Task Manager, etc.) + pop app emoji FX.</td>
        <td>&ldquo;Open Calculator&rdquo; / &ldquo;Close Notepad&rdquo;</td>
      </tr>
      <tr>
        <td><span class="tag">Typing</span></td>
        <td><code>type_or_press_keys</code></td>
        <td>Type/replace words, delete chars/words/lines, or press shortcuts (<code>ctrl+a/c/v/z/s/f</code>, <code>alt+tab</code>, <code>enter</code>) in any active app.</td>
        <td>&ldquo;Write hello world and press Enter&rdquo;</td>
      </tr>
      <tr>
        <td><span class="tag">Browser</span></td>
        <td><code>search_in_chrome</code></td>
        <td>Open/focus Google Chrome, focus address/search bar, type query or URL, and press Enter.</td>
        <td>&ldquo;Search Electron desktopCapturer in Chrome&rdquo;</td>
      </tr>
      <tr>
        <td><span class="tag">Browser</span></td>
        <td><code>open_website</code><br/><code>play_youtube_video</code></td>
        <td>Open Chrome web apps (YouTube, GitHub, ChatGPT, Canva, Figma, Drive, Maps, LinkedIn, Spotify...) or play top YouTube video.</td>
        <td>&ldquo;Open GitHub&rdquo; / &ldquo;Play lofi beats on YouTube&rdquo;</td>
      </tr>
      <tr>
        <td><span class="tag">Comms</span></td>
        <td><code>open_gmail</code><br/><code>open_whatsapp_chat</code></td>
        <td>Open Gmail directly to <code>inbox</code>/<code>sent</code>/<code>drafts</code>/<code>starred</code>/<code>compose</code>, or open WhatsApp Desktop chat &amp; prefill text.</td>
        <td>&ldquo;Open Gmail Sent&rdquo; / &ldquo;Open WhatsApp chat Pranav&rdquo;</td>
      </tr>
      <tr>
        <td><span class="tag">AI Image</span></td>
        <td><code>modify_desktop_image</code></td>
        <td>Screenshot the open desktop photo/window and transform it with Gemini AI image editing (or fast filters/rotate/flip/crop), saving to Desktop + live preview.</td>
        <td>&ldquo;Modify this desktop image: add cyber neon glow&rdquo;</td>
      </tr>
      <tr>
        <td><span class="tag">AI Image</span></td>
        <td><code>generate_ai_image</code><br/><code>take_screenshot</code></td>
        <td>Generate new AI images from prompts into Desktop with preview card, or save full-resolution screenshots.</td>
        <td>&ldquo;Generate an AI image of a futuristic lab&rdquo;</td>
      </tr>
      <tr>
        <td><span class="tag">Vision</span></td>
        <td><code>toggle_camera</code></td>
        <td>Turn webcam ON/OFF to recognize user face or inspect physical products/objects held on camera.</td>
        <td>&ldquo;Turn on camera and check this product&rdquo;</td>
      </tr>
      <tr>
        <td><span class="tag">System</span></td>
        <td><code>control_media</code><br/><code>read_or_copy_clipboard</code><br/><code>set_timer_reminder</code><br/><code>get_system_info</code></td>
        <td>Play/pause/next/prev/volume/mute; read or copy clipboard text; HUD countdown timers; local time/OS/screen/RAM stats.</td>
        <td>&ldquo;Set a 5-minute timer&rdquo; / &ldquo;Volume up&rdquo; / &ldquo;Copy this&rdquo;</td>
      </tr>
      <tr>
        <td><span class="tag">Avatar</span></td>
        <td><code>perform_avatar_gesture</code><br/><code>react_with_emoji</code><br/><code>shutdown_assistant</code></td>
        <td>Trigger 3D gestures &amp; moods, pop HUD emoji reactions, or gracefully trigger Sleeping Ganpat shutdown &amp; close.</td>
        <td>&ldquo;Do namaste&rdquo; / &ldquo;Shut down Ganpat&rdquo;</td>
      </tr>
    </tbody>
  </table>

  <!-- PAGE 3: MODEL STUDIO WEB CUSTOMIZER -->
  <div class="page-break"></div>
  <h2>5. 3D Model Studio Web Page (Live Customizer)</h2>
  <p style="margin:0 0 8px;">
    Open via <strong><code>+</code> &rarr; Model Studio (Web)</strong> or the top hover Settings button (served locally on <code>http://127.0.0.1:47832/model-studio</code>).
    Every edit syncs in real time with the floating desktop avatar and aurora chat bar.
  </p>

  <div class="grid-2">
    <div class="card">
      <h3>8 Built-In Full Model Themes</h3>
      <div class="swatch-row"><span class="swatch" style="background:#d6dde8;"></span><strong>Ganpat Signature</strong> &mdash; White jacket, black inner tee, round dark shades, silver chains</div>
      <div class="swatch-row"><span class="swatch" style="background:#111827;"></span><strong>All Black Agent</strong> &mdash; Matte black coat, stripes back, Heavy Cuban chains</div>
      <div class="swatch-row"><span class="swatch" style="background:#0ea5e9;"></span><strong>Cyber Neon</strong> &mdash; Cyan lapels, cyber chevron back, magenta accent, RGB aura</div>
      <div class="swatch-row"><span class="swatch" style="background:#eab308;"></span><strong>Royal Gold</strong> &mdash; Deep indigo coat, gold lapels &amp; frames, diamond crest back</div>
      <div class="swatch-row"><span class="swatch" style="background:#991b1b;"></span><strong>Crimson Iron</strong> &mdash; Crimson armor coat, gold lapels, arc core reactor back</div>
      <div class="swatch-row"><span class="swatch" style="background:#10b981;"></span><strong>Emerald Street</strong> &mdash; Forest coat, emerald rim square shades, Cuban chains</div>
      <div class="swatch-row"><span class="swatch" style="background:#fb923c;"></span><strong>Sunset Vibe</strong> &mdash; Cream coat, tangerine lapels, rose pendant</div>
      <div class="swatch-row"><span class="swatch" style="background:#f1f5f9;"></span><strong>Clean Casual</strong> &mdash; No glasses, no chains, minimal studio look</div>
    </div>

    <div class="card">
      <h3>6 Search &amp; Chat Bar Themes</h3>
      <div class="swatch-row"><span class="swatch" style="background:linear-gradient(90deg,#1e3a8a,#60a5fa);"></span><strong>Gemini Aurora</strong> (<code>aurora</code>) &mdash; Blue-white frosted glow</div>
      <div class="swatch-row"><span class="swatch" style="background:linear-gradient(90deg,#7e22ce,#22d3ee);"></span><strong>Cyberpunk Plasma</strong> (<code>cyber</code>) &mdash; Neon violet &amp; cyan edge</div>
      <div class="swatch-row"><span class="swatch" style="background:linear-gradient(90deg,#090d16,#334155);"></span><strong>Midnight Minimal</strong> (<code>midnight</code>) &mdash; Stealth obsidian rim</div>
      <div class="swatch-row"><span class="swatch" style="background:linear-gradient(90deg,#9a3412,#fb923c);"></span><strong>Sunset Fire</strong> (<code>sunset</code>) &mdash; Amber &amp; rose crescent</div>
      <div class="swatch-row"><span class="swatch" style="background:linear-gradient(90deg,#065f46,#34d399);"></span><strong>Emerald Matrix</strong> (<code>emerald</code>) &mdash; Jade green neon arc</div>
      <div class="swatch-row"><span class="swatch" style="background:linear-gradient(90deg,#78350f,#f59e0b);"></span><strong>Gold Luxury</strong> (<code>gold</code>) &mdash; Warm brushed gold glow</div>
      <h3 style="margin-top:8px;">Greeting Name Customizer</h3>
      <p style="margin:2px 0 0; font-size:8.5pt;">
        Edit <code>ownerName</code> directly in Model Studio to personalize Ganpat&rsquo;s opening sentence
        (e.g. <code>"Hello Pranav, I am Ganpat, how I can help you?"</code>) and test it via <strong>Speak Greeting</strong>.
      </p>
    </div>
  </div>

  <div class="grid-2" style="margin-top:10px;">
    <div class="card">
      <h3>3D Body, Eyewear, Chains &amp; Backside Controls</h3>
      <ul>
        <li><strong>Eyewear:</strong> Shape (<code>round</code>, <code>square</code>, <code>none</code>), Frame &amp; Lens colors, Lens Darkness slider (<code>15%–96%</code>).</li>
        <li><strong>Front Outfit &amp; Hair:</strong> Jacket, Lapels, Inner Tee, Trousers, Skin Complexion, and Scalp Hair Darkness (clean hairline).</li>
        <li><strong>Backside Customization &amp; 360&deg; View:</strong> View Angle slider (<code>0&deg;–360&deg;</code>), quick presets (Front <code>0&deg;</code>, Side <code>90&deg;</code>, Back <code>180&deg;</code>, Other <code>270&deg;</code>), Auto-Spin turntable, Back Coat &amp; Accent colors, plus 5 Back Graphic Patterns:
          <code>Arc Core Reactor Ring</code>, <code>Racing Twin Stripes</code>, <code>Cyber Chevron Wings</code>, <code>Diamond Crest Emblem</code>, <code>Clean Solid Back</code>.</li>
        <li><strong>Neck Chain Bunch:</strong> Toggle visibility; switch <code>4-Chain Bunch</code>, <code>Heavy Cuban</code>, or <code>Single</code> + chain/pendant colors.</li>
      </ul>
    </div>

    <div class="card">
      <h3>Expressive 3D Gestures</h3>
      <p style="margin:2px 0 6px; font-size:8.5pt;">
        Previewable from Model Studio or triggered automatically during speech/tools:
      </p>
      <table>
        <tr><th>Gesture</th><th>Usage Context</th></tr>
        <tr><td><code>namaste</code> / <code>handup</code></td><td>Polite greeting &amp; welcome wave</td></tr>
        <tr><td><code>pointing</code></td><td>Pointing out errors, code, or UI areas</td></tr>
        <tr><td><code>reading</code></td><td>Triggered during Screen OCR reading</td></tr>
        <tr><td><code>typing</code></td><td>Triggered while editing VS Code or typing</td></tr>
        <tr><td><code>thumbup</code> / <code>ok</code> / <code>shrug</code></td><td>Approval, confirmation, or uncertainty</td></tr>
        <tr><td><code>frustrated</code> / <code>hungry</code></td><td>Expressive humor &amp; mood reactions</td></tr>
        <tr><td><code>sleepy</code> / <code>sleeping</code></td><td>Tired pose &amp; graceful Sleeping Ganpat shutdown</td></tr>
      </table>
    </div>
  </div>

  <!-- PAGE 4: FILE STRUCTURE & SHOWCASE VIDEO SCRIPT -->
  <div class="page-break"></div>
  <h2>6. Repository Structure &amp; Windows Helper Scripts</h2>
  <div class="grid-2">
    <div class="card">
      <h3>Application Files</h3>
      <ul>
        <li><code>main.js</code> &mdash; Electron main process, global <code>Ctrl+Shift+M</code> shortcut, silent <code>desktopCapturer</code>, local HTTP server (image edit/gen, <code>/model-studio</code>), sleeping close hook, PowerShell task runner.</li>
        <li><code>preload.js</code> &mdash; Safe <code>contextBridge</code> API (<code>contextIsolation: true</code>).</li>
        <li><code>index.html</code> &amp; <code>src/style.css</code> &mdash; Transparent viewport, Aurora capsule, chat drawer, settings modal, behind-avatar FX.</li>
        <li><code>src/renderer.js</code> &mdash; Three.js / TalkingHead 3D avatar, glasses/chains/backside styling, custom gestures, viseme lip-sync.</li>
        <li><code>src/gemini-live.js</code> &mdash; WebSocket audio/screen/camera streaming, VAD, 27 tools, anti-repeat guard.</li>
        <li><code>src/pcm-processor.js</code> &mdash; 16kHz LE PCM <code>AudioWorkletProcessor</code> with noise &amp; echo gating.</li>
        <li><code>public/model-studio.html</code> &mdash; Web UI for live avatar &amp; bar customization.</li>
      </ul>
    </div>

    <div class="card">
      <h3>Scripts Directory (<code>scripts/</code>)</h3>
      <ul>
        <li><code>read-screen-ocr.ps1</code> &mdash; Full-screen <code>Windows.Media.Ocr</code> reader.</li>
        <li><code>vscode-edit.ps1</code> &mdash; Line/code editor, formatter &amp; terminal automation for VS Code.</li>
        <li><code>scroll-window.ps1</code> &mdash; Active window directional &amp; page scrolling.</li>
        <li><code>focus-window.ps1</code> &mdash; Brings Explorer, VS Code, or desktop windows to front.</li>
        <li><code>chrome-search.ps1</code> &mdash; Opens/focuses Chrome address bar &amp; searches.</li>
        <li><code>open-whatsapp-chat.ps1</code> &mdash; Opens WhatsApp Desktop chat &amp; prefills message.</li>
        <li><code>keyboard-type.ps1</code> &mdash; Types, replaces, deletes words &amp; presses hotkeys.</li>
        <li><code>capture-screen.ps1</code> &mdash; Saves full-resolution desktop PNG screenshots.</li>
        <li><code>modify-image.ps1</code> &mdash; Local image filter/transform fallback pipeline.</li>
        <li><code>native-loader.ps1</code> &amp; <code>install-shortcuts.ps1</code> &mdash; Win32 helpers &amp; shortcuts.</li>
        <li><code>record-demo.cjs</code>, <code>demo-video.js</code>, <code>demo-electron.cjs</code>, <code>make-demo-audio.py</code>, <code>make-demo-voiceover.ps1</code> &mdash; Reproducible demo video pipeline.</li>
      </ul>
    </div>
  </div>

  <h2>7. Narrated Showcase Video Guide (<code>assets/ganpat-demo.mp4</code>)</h2>
  <table>
    <thead>
      <tr>
        <th style="width:12%;">Chapter</th>
        <th style="width:14%;">Timestamp</th>
        <th style="width:26%;">Section Title</th>
        <th style="width:48%;">Voiceover Script &amp; Visual Highlights</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>01</strong></td>
        <td><code>0:00 – 0:05.5</code></td>
        <td>3D AI Desktop Companion</td>
        <td>&ldquo;Meet Ganpat, your always-on-top 3D AI desktop companion powered by Gemini Live.&rdquo; (Wave pose, RGB aura, <code>Ctrl+Shift+M</code>)</td>
      </tr>
      <tr>
        <td><strong>02</strong></td>
        <td><code>0:05.5 – 0:11.5</code></td>
        <td>Multilingual Voice &amp; Chat Bar</td>
        <td>&ldquo;Speak in English, Hindi, or Marathi. Commands echo live in the frosted Aurora chat bar.&rdquo; (OK pose, prompt recall, timers)</td>
      </tr>
      <tr>
        <td><strong>03</strong></td>
        <td><code>0:11.5 – 0:18.5</code></td>
        <td>VS Code &amp; File Explorer</td>
        <td>&ldquo;Open folders in VS Code or File Explorer, edit lines, format code, and save hands-free.&rdquo; (Typing pose, Cyberpunk bar)</td>
      </tr>
      <tr>
        <td><strong>04</strong></td>
        <td><code>0:18.5 – 0:25.5</code></td>
        <td>Screen OCR, Scrolling &amp; Apps</td>
        <td>&ldquo;Read errors with Windows OCR, scroll any active window, search Chrome, and launch desktop apps.&rdquo; (Reading pose, Emerald bar)</td>
      </tr>
      <tr>
        <td><strong>05</strong></td>
        <td><code>0:25.5 – 0:31.5</code></td>
        <td>Camera Vision &amp; Image Studio</td>
        <td>&ldquo;Use live webcam vision, edit desktop photos with AI, or generate brand new images.&rdquo; (ThumbUp pose, Sunset bar)</td>
      </tr>
      <tr>
        <td><strong>06</strong></td>
        <td><code>0:31.5 – 0:39.5</code></td>
        <td>Model Studio &amp; Backside View</td>
        <td>&ldquo;Customize themes, search bars, neck chains, backside emblems, greeting names, and gestures live in Model Studio.&rdquo; (360&deg; turn + Arc Core emblem)</td>
      </tr>
      <tr>
        <td><strong>07</strong></td>
        <td><code>0:39.5 – 0:45.0</code></td>
        <td>Sleeping Shutdown &amp; GitHub</td>
        <td>&ldquo;Say goodbye to trigger sleeping mode, or clone the repo on GitHub today.&rdquo; (Sleeping pose + floating Zzz)</td>
      </tr>
    </tbody>
  </table>

  <div class="footer-note">
    <strong>Regenerate Media Assets Anytime:</strong> Run <code>node scripts/record-demo.cjs</code> to rebuild <code>assets/ganpat-demo.mp4</code> with synthesized ambient soundtrack + 7-chapter voiceover, and run <code>node scripts/make-guide-pdf.cjs</code> to rebuild this PDF guide.
  </div>

</body>
</html>`;
}

app.whenReady().then(async () => {
  const tmpHtml = path.join(os.tmpdir(), 'ganpat-guide.html');
  fs.writeFileSync(tmpHtml, buildHtml(), 'utf8');

  const win = new BrowserWindow({
    show: false,
    width: 1000,
    height: 1400,
    webPreferences: {
      sandbox: true
    }
  });

  try {
    await win.loadFile(tmpHtml);
    const pdfBuf = await win.webContents.printToPDF({
      printBackground: true,
      pageSize: 'A4',
      margins: { top: 0, bottom: 0, left: 0, right: 0 },
      displayHeaderFooter: true,
      headerTemplate: '<div></div>',
      footerTemplate:
        '<div style="width:100%;font-size:8px;color:#64748b;padding:0 16mm;display:flex;justify-content:space-between;font-family:Segoe UI,sans-serif;">' +
        '<span>Ganpat Floating 3D AI Companion &mdash; Complete Guide</span>' +
        '<span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>' +
        '</div>'
    });
    fs.mkdirSync(path.dirname(OUT_PDF), { recursive: true });
    fs.writeFileSync(OUT_PDF, pdfBuf);
    console.log('PDF generated:', OUT_PDF, `(${pdfBuf.length} bytes)`);
  } finally {
    try { fs.unlinkSync(tmpHtml); } catch {}
    win.destroy();
    app.quit();
  }
});
