# Ganpat — Floating 3D AI Desktop Companion (Gemini Live)

A transparent, always-on-top 3D AI desktop assistant built with **Electron**, **Vite**, **Three.js**, **@met4citizen/talkinghead**, and the **Gemini Live API** (`BidiGenerateContent` with `models/gemini-2.5-flash-native-audio-preview-12-2025`).

Ganpat lives on your Windows desktop with click-through transparency, synchronized Oculus Viseme lip-syncing, live voice & screen awareness, Windows OCR screen reading, window scrolling, VS Code & File Explorer automation, Chrome & app launching, AI image generation/editing, webcam vision, a live **3D Model Studio** web customizer, and persistent chat memory.

---

## Feature Showcase Video

<video src="assets/ganpat-demo.mp4" controls width="100%"></video>

> If the embedded player does not render in your viewer, open or download **[`assets/ganpat-demo.mp4`](assets/ganpat-demo.mp4)** directly (`1280x720`, `24fps`, `43s`, narrated voiceover).  
> 📱 **Instagram Setup Reel (GitHub to Windows):** Download **[`assets/ganpat-instagram-setup.mp4`](assets/ganpat-instagram-setup.mp4)** (`1080x1920`, `9:16` vertical, `38s` narrated step-by-step walkthrough).  
> 📄 **Complete All-In-One PDF Guide:** Download **[`assets/Ganpat-Complete-Guide.pdf`](assets/Ganpat-Complete-Guide.pdf)** for setup, all 27 commands, Model Studio themes, and architecture in one document.

### What the Video Demonstrates

1. **Live 3D Desktop Avatar (`0:00 – 0:05`):** Floating transparent overlay, custom round dark shades, layered neck chains, behind-avatar RGB aura, editable greeting (`"Hello <Your Name>"`), and global **`Ctrl+Shift+M`** mute/unmute.
2. **Multilingual Voice & Aurora Chat Bar (`0:05 – 0:11`):** Low-latency PCM capture, automatic language matching (**English**, **Hindi**, **Marathi**), spoken commands echoing into the frosted chat bar & drawer, prompt recall, and timers/clipboard helpers.
3. **VS Code & File Explorer Control (`0:11 – 0:18`):** Opening folders/files directly in **VS Code** or **Windows File Explorer**, switching windows by title, editing/inserting/deleting lines, formatting, saving (`Ctrl+S`), and typing/pointing gestures.
4. **Screen Reading (OCR), Scrolling & Apps (`0:18 – 0:25`):** Word-for-word Windows OCR screen reading (`read_screen_content`), scrolling active windows (`up`, `down`, `left`, `right`, `top`, `bottom`, `page`), Chrome search, Gmail/WhatsApp/YouTube, and launching/closing desktop apps.
5. **Camera Vision & AI Desktop Image Studio (`0:25 – 0:31`):** Webcam inspection/recognition, modifying any open desktop photo using AI, and generating new AI images directly from voice/text prompts.
6. **3D Model Studio Web Page & Themes (`0:31 – 0:39`):** Real-time customization of **8 model themes**, **6 search bar themes** (Aurora, Cyber, Emerald, Sunset, Gold, etc.), **backside emblems** (Arc Core, Racing Stripes, Cyber Wings, Crest), neck chains, glasses styles, and expressive 3D gestures (`pointing`, `reading`, `typing`, `frustrated`, `sleepy`, `hungry`).
7. **Sleeping Shutdown & GitHub Setup (`0:39 – 0:45`):** Graceful **Sleeping Ganpat** shutdown animation and local setup flow with zero committed secrets.

---

## Key Features

- **Transparent Always-On-Top 3D Avatar:** Frameless Electron overlay with click-through background, draggable 3D character + handle, custom round dark sunglasses, layered neck chains, customizable backside emblem/colors, behind-avatar RGB halo, and a peaceful **Sleeping Ganpat** exit animation when closing.
- **Gemini-Style Frosted Aurora Chat Bar & Chat Drawer:** Luminous frosted-glass command capsule (`+`, camera toggle, `Ask Ganpat...` input, mic mute, and `×` clear/hide) with switchable search bar themes, collapsible **Chat Page View**, and spoken-command echo into chat.
- **3D Model Studio (Web Customizer):** Accessible from **`+` → `Model Studio (Web)`** or the Settings button to customize model themes, search bar themes, greeting name (`Hello <Name>`), glasses, chains, backside styles, and preview gestures live with 360° rotation.
- **Real-Time Voice & Same-Language Replies:** Continuous 16kHz PCM streaming (`src/pcm-processor.js`) with noise gating, speaker-echo suppression, client-side anti-repeat deduplication, and natural replies matching the language you ask in (English, Hindi, or Marathi).
- **Global Windows Mic Shortcut:** Press **`Ctrl+Shift+M`** anywhere in Windows (even while working in other apps) to mute or unmute the microphone.
- **Live Screen Awareness + Windows OCR + Window Scrolling:** Streams background screen frames silently via Electron `desktopCapturer`, runs `Windows.Media.Ocr` (`scripts/read-screen-ocr.ps1`) on demand via `read_screen_content`, and scrolls active windows (`up`/`down`/`left`/`right`/`top`/`bottom`).
- **VS Code, File Explorer & Windows Task Automation:** Opens folders/windows directly in VS Code or File Explorer, inserts/deletes/replaces lines, comments, formats, saves, or runs terminal commands (`vscode_edit_code` / `scripts/vscode-edit.ps1`), alongside Chrome search, Gmail navigation, WhatsApp chat opening, app launching/closing, media playback, clipboard helpers, timers, and AI image generation/editing.
- **Expressive Gestures & App Icon Emojis:** Includes custom gestures (**Namaste**, **Wave**, **Thumbs Up**, **OK**, **Shrug**, **Pointing**, **Reading**, **Typing**, **Frustrated**, **Sleepy**, **Hungry / More Food**) and pops matching icon emojis behind the avatar when opening apps.

---

## Quick Start (Easy Setup on Any Laptop)

### Option A — One Command Directly from GitHub (No Manual Clone Required)

Requires **Node.js 18+** installed on Windows:

```bash
npx --yes github:ppm902816-alt/Floating_Ai_Agent
```

### Option B — Clone & Auto-Setup via npm CLI Tool (`bin/ganpat.cjs`)

1. **Clone the repo:**

   ```bash
   git clone https://github.com/ppm902816-alt/Floating_Ai_Agent.git
   cd Floating_Ai_Agent
   ```

2. **One-step install, build, Desktop shortcut, and launch:**

   ```bash
   npm run setup
   ```

   Or manually:

   ```bash
   npm install
   npm start        # Automatically builds dist/ if missing, then launches Electron
   ```

   Optional flags & commands:
   - `npm run dev` — Hot-reload Vite + Electron dev mode.
   - `npm run lite` — Enable local lightweight low-CPU/GPU mode (`15fps`, `0.65x` scale, local-only `public/local-perf.json`, untracked by git). Run `npm run lite -- --off` to restore full quality.
   - `node bin/ganpat.cjs --help` — Show all CLI flags (`--lite`, `--rebuild`, `--shortcut`, `--no-launch`).

3. **Configure your Gemini API key:**
   - Open **`+` → `Settings & API Key`** (or the hover gear button) and paste your Google AI Studio Gemini API key (`AIza...`, saved locally in `localStorage` — never committed to git).
   - Click **Connect Live** (auto-connects on launch once a key is saved).

---

## Optional: Custom 3D Avatar Model

You can replace the bundled default avatar (`public/boy-default.glb`) with any Ready Player Me `.glb` file exported with ARKit + Oculus Viseme morph targets:

```text
https://models.readyplayer.me/<YOUR_AVATAR_ID>.glb?morphTargets=ARKit,Oculus+Visemes
```

Save it at `public/avatar.glb`.

---

## Project Structure

- `assets/ganpat-demo.mp4` — HD narrated showcase video generated via `node scripts/record-demo.cjs` (`demo-video.html`, `scripts/demo-video.js`, `scripts/demo-electron.cjs`, `scripts/make-demo-audio.py`, `scripts/make-demo-voiceover.ps1`).
- `assets/ganpat-instagram-setup.mp4` — `1080x1920` (`9:16`) vertical Instagram Reels GitHub-to-Windows setup tutorial with voiceover & music generated via `node scripts/record-reel.cjs` (`demo-reel.html`, `scripts/demo-reel.js`, `scripts/demo-reel-electron.cjs`, `scripts/make-reel-audio.py`, `scripts/make-reel-voiceover.ps1`).
- `assets/Ganpat-Complete-Guide.pdf` — 4-page all-in-one PDF documentation generated via `node scripts/make-guide-pdf.cjs`.
- `main.js` — Electron main process: frameless transparent window, global `Ctrl+Shift+M` shortcut, silent `desktopCapturer` handler, local HTTP backend (`/api/edit-image`, `/api/generate-image`, `/api/model-studio`), sleeping close hook, and Windows/VS Code task runner.
- `preload.js` — `contextBridge` exposing `electronAPI` safely with `contextIsolation: true`.
- `index.html` & `src/style.css` — Transparent viewport, frosted glowing aurora chat bar, collapsible chat drawer, settings modal, and behind-avatar FX.
- `public/model-studio.html` — Live **3D Model Studio** web page for editing avatar themes, search bar themes, greeting name, chains, glasses, backside style, and gestures.
- `src/renderer.js` — `TalkingHead` scene, glasses/jacket/chain customization, custom gestures & sleeping exit, viseme audio playback, and tool UI feedback.
- `src/gemini-live.js` — Gemini Live WebSocket lifecycle, tool declarations, VAD config, duplicate-sentence guard, screen/camera capture, and auto-reconnect.
- `src/pcm-processor.js` — `AudioWorkletProcessor` downsampling mic audio to 16kHz LE PCM with noise gate and echo gating.
- `scripts/` — Windows PowerShell helpers (`vscode-edit.ps1`, `read-screen-ocr.ps1`, `keyboard-type.ps1`, `chrome-search.ps1`, `capture-screen.ps1`, `modify-image.ps1`, `open-whatsapp-chat.ps1`, `native-loader.ps1`, `install-shortcuts.ps1`) and showcase video recorder (`record-demo.cjs`).
