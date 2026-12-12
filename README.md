# Floating 3D AI Desktop Avatar (Gemini Live)

A floating, transparent, always-on-top 3D AI desktop companion built with **Electron**, **Vite**, **Three.js**, **@met4citizen/talkinghead**, and the **Gemini Live API** (`models/gemini-2.5-flash-native-audio-preview`).

It watches your screen silently in real time, listens to your microphone, and responds with low-latency voice and synchronized Oculus Viseme lip-syncing.

---

## Features

- **Transparent Always-On-Top Overlay:** Frameless `380x500` resizable Electron window with Three.js `Raycaster` click-through transparency—empty background clicks pass through to your desktop apps, while hovering or dragging the 3D avatar captures pointer events smoothly.
- **Silent Screen Awareness:** Uses Electron's `setDisplayMediaRequestHandler` + `desktopCapturer` to capture your screen silently (without a system picker dialog) and streams resized `<=1024px` JPEG frames every 1.5 seconds via `realtimeInput.video`.
- **Real-Time Voice Input (`AudioWorklet`):** Captures microphone audio via `src/pcm-processor.js`, downsamples to 16kHz 16-bit little-endian PCM, and streams Base64 chunks over `realtimeInput.audio`.
- **Synchronized 24kHz Lip-Sync & Barge-In:** Decodes Gemini Live `audio/pcm;rate=24000` responses into `Float32Array` buffers, drives `TalkingHead` Oculus Viseme lip-syncing in real time, and flushes playback + resets lips immediately when `serverContent.interrupted === true`.
- **Minimal Floating Controls:** Hover over the avatar to reveal the bottom control pill (Gemini API Key modal stored in `localStorage`, Connect/Disconnect, Mic Mute/Unmute, and Screen Share indicator).

---

## Adding Your Ready Player Me 3D Avatar

1. Create or export a `.glb` avatar from **Ready Player Me** (or any Mixamo-compatible GLB model with ARKit + Oculus Viseme blend shapes).
2. Append the morph targets query string when downloading the `.glb` so both facial expressions and Oculus lip-sync visemes are included:

   ```text
   https://models.readyplayer.me/<YOUR_AVATAR_ID>.glb?morphTargets=ARKit,Oculus+Visemes
   ```

3. Save the downloaded file into the `public/` folder as:

   ```text
   public/avatar.glb
   ```

> **Note:** If `public/avatar.glb` is not present yet, the app automatically renders an interactive 3D placeholder companion with instructions so you can still test dragging, hover pass-through, and Gemini Live voice/screen streaming immediately.

---

## Running the App

1. Install dependencies (if not already installed):

   ```bash
   npm install
   ```

2. Start Vite + Electron in development mode:

   ```bash
   npm run dev
   ```

3. Hover over the 3D avatar to reveal the floating control pill:
   - Click the **Gear** icon and paste your Gemini API key (saved in `localStorage`).
   - Click **Connect** to start real-time microphone + screen streaming.
   - Click and drag the avatar anywhere on your desktop to reposition it.

### Production Build Preview

```bash
npm run preview
```

---

## Project Structure

- `main.js` — Transparent, frameless, always-on-top Electron `BrowserWindow`, silent `desktopCapturer` display media handler, and mouse pass-through / drag IPC handlers.
- `preload.js` — Safe `contextBridge` exposing `electronAPI`.
- `index.html` & `src/style.css` — Transparent viewport, hover-only floating control pill, and API key popover modal.
- `src/renderer.js` — `TalkingHead` setup (`cameraView: 'upper'`), fallback 3D placeholder, Three.js `Raycaster` pass-through + dragging, and 24kHz PCM viseme streaming.
- `src/gemini-live.js` — Gemini Live WebSocket lifecycle, mic `AudioWorklet` streaming, 1.5s JPEG screen capture, and barge-in interruption handling.
- `src/pcm-processor.js` — `AudioWorkletProcessor` downsampling mic input to 16kHz 16-bit LE PCM Base64 chunks.
