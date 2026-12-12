# Ganpat — Floating 3D AI Desktop Companion (Gemini Live)

A transparent, always-on-top 3D AI desktop assistant built with **Electron**, **Vite**, **Three.js**, **@met4citizen/talkinghead**, and the **Gemini Live API** (`BidiGenerateContent` with `models/gemini-2.5-flash-native-audio-preview-12-2025`).

Ganpat lives on your Windows desktop with click-through transparency, synchronized Oculus Viseme lip-syncing, live voice & screen awareness, Windows OCR screen reading, VS Code & Chrome automation, AI image generation/editing, webcam product vision, and persistent chat memory.

---

## Key Features

- **Transparent Always-On-Top 3D Avatar (`320x440`):** Frameless Electron overlay with click-through background, draggable 3D character + bottom handle, custom styling (white open jacket, black inner t-shirt, round black sunglasses, metallic neck chain, behind-avatar RGB halo & launch rocket), and a peaceful **Sleeping Ganpat** exit animation when closing.
- **Gemini-Style Frosted Aurora Chat Bar & Chat Drawer:** Luminous blue frosted-glass command capsule (`+`, camera toggle, `Ask Ganpat...` input, mic mute, and `×` clear/hide) plus a collapsible **Chat Page View** and quick-actions menu.
- **Real-Time Voice & Same-Language Replies:** `40ms` 16kHz PCM streaming (`src/pcm-processor.js`) with noise gating, speaker-echo suppression, client-side anti-repeat deduplication, and natural replies matching the language you ask in (English, Hindi, or Marathi).
- **Global Windows Mic Shortcut:** Press **`Ctrl+Shift+M`** anywhere in Windows (even while working in other apps) to mute or unmute the microphone.
- **Live Screen Awareness + Windows OCR Reader:** Streams background screen frames silently via Electron `desktopCapturer` and runs full-resolution `Windows.Media.Ocr` (`scripts/read-screen-ocr.ps1`) on demand via `read_screen_content` to read code, errors, and text on screen accurately.
- **VS Code & Windows Task Automation:** Focuses VS Code to insert, delete lines, replace lines, modify code, comment, format, save, or run terminal commands (`vscode_edit_code` / `scripts/vscode-edit.ps1`), alongside Chrome search, Gmail navigation, WhatsApp chat opening, File Explorer listing, app launching/closing, media playback, clipboard helpers, timers, and AI image generation/editing.
- **Expressive Gestures & App Icon Emojis:** Includes custom gestures (**Namaste** 🙏, **Wave** 👋, **Thumbs Up** 👍, **OK** 👌, **Shrug** 🤷, **Frustrated** 😤, **Sleepy** 😴, **Hungry / More Food** 🍔) and pops matching icon emojis behind the avatar when opening Chrome web apps or desktop apps.

---

## Quick Start

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Build the production UI bundle:**

   ```bash
   npm run build
   ```

3. **Run Ganpat:**

   ```bash
   npm start
   ```

   Or start Vite + Electron in hot-reload dev mode:

   ```bash
   npm run dev
   ```

4. **Configure your Gemini API key:**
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

- `main.js` — Electron main process: frameless transparent window, global `Ctrl+Shift+M` shortcut, silent `desktopCapturer` handler, local HTTP backend (`/api/edit-image`, `/api/generate-image`), sleeping close hook, and Windows/VS Code task runner.
- `preload.js` — `contextBridge` exposing `electronAPI` safely with `contextIsolation: true`.
- `index.html` & `src/style.css` — Transparent viewport, frosted glowing aurora chat bar, collapsible chat drawer, settings modal, and behind-avatar FX.
- `src/renderer.js` — `TalkingHead` scene, glasses/jacket/chain customization, custom gestures & sleeping exit, viseme audio playback, and tool UI feedback.
- `src/gemini-live.js` — Gemini Live WebSocket lifecycle, tool declarations, VAD config, duplicate-sentence guard, screen/camera capture, and auto-reconnect.
- `src/pcm-processor.js` — `AudioWorkletProcessor` downsampling mic audio to 16kHz LE PCM with noise gate and echo gating.
- `scripts/` — Windows PowerShell helpers (`vscode-edit.ps1`, `read-screen-ocr.ps1`, `keyboard-type.ps1`, `chrome-search.ps1`, `capture-screen.ps1`, `modify-image.ps1`, `open-whatsapp-chat.ps1`, `native-loader.ps1`, `install-shortcuts.ps1`).
