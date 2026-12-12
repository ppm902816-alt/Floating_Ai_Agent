const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

class PcmProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.targetSampleRate = 16000;
    // 640 samples @ 16kHz = 40ms chunks (halves WS/IPC overhead while staying low-latency)
    this.chunkSamples = 640;
    this.pcmBytes = new Uint8Array(this.chunkSamples * 2);
    this.pcmView = new DataView(this.pcmBytes.buffer);
    this.b64Buffer = new Array(Math.ceil((this.chunkSamples * 2) / 3) * 4);
    this.sampleIndex = 0;
    this.chunkEnergySq = 0;

    this.phase = 0;
    this.acc = 0;
    this.accCount = 0;
    this.muted = false;
    this.avatarSpeaking = false;
    this.lastListeningNotifyMs = 0;
    this.speechHangoverChunks = 0;
    this.quietCounter = 0;

    this.port.onmessage = (event) => {
      if (!event.data) return;
      if (event.data.type === 'set-muted') {
        this.muted = Boolean(event.data.muted);
        if (this.muted) {
          this.resetAccumulators();
        }
      } else if (event.data.type === 'set-avatar-speaking') {
        this.avatarSpeaking = Boolean(event.data.speaking);
      }
    };
  }

  resetAccumulators() {
    this.sampleIndex = 0;
    this.chunkEnergySq = 0;
    this.phase = 0;
    this.acc = 0;
    this.accCount = 0;
  }

  encodeChunkToBase64() {
    const bytes = this.pcmBytes;
    const len = bytes.length;
    const out = this.b64Buffer;
    let outIdx = 0;

    for (let i = 0; i < len; i += 3) {
      const b0 = bytes[i];
      const hasB1 = i + 1 < len;
      const hasB2 = i + 2 < len;
      const b1 = hasB1 ? bytes[i + 1] : 0;
      const b2 = hasB2 ? bytes[i + 2] : 0;

      const triplet = (b0 << 16) | (b1 << 8) | b2;

      out[outIdx++] = BASE64_CHARS[(triplet >> 18) & 0x3f];
      out[outIdx++] = BASE64_CHARS[(triplet >> 12) & 0x3f];
      out[outIdx++] = hasB1 ? BASE64_CHARS[(triplet >> 6) & 0x3f] : '=';
      out[outIdx++] = hasB2 ? BASE64_CHARS[triplet & 0x3f] : '=';
    }

    return out.join('');
  }

  pushSample(floatSample) {
    const clamped = Math.max(-1, Math.min(1, floatSample));
    this.chunkEnergySq += clamped * clamped;

    const int16 = clamped < 0
      ? Math.max(-32768, Math.round(clamped * 32768))
      : Math.min(32767, Math.round(clamped * 32767));

    this.pcmView.setInt16(this.sampleIndex * 2, int16, true);
    this.sampleIndex += 1;

    if (this.sampleIndex >= this.chunkSamples) {
      const rms = Math.sqrt(this.chunkEnergySq / this.chunkSamples);
      this.sampleIndex = 0;
      this.chunkEnergySq = 0;

      // While the avatar is playing audio, drop speaker echo completely
      // so laptop speaker bleed can never feed back into Gemini and cause repeated sentences.
      if (this.avatarSpeaking) {
        this.speechHangoverChunks = 0;
        return;
      }

      if (rms >= 0.009) {
        this.speechHangoverChunks = 18; // ~720ms tail after active speech
        this.quietCounter = 0;
        if (rms >= 0.015) {
          const nowMs = currentTime * 1000;
          if (nowMs - this.lastListeningNotifyMs > 650) {
            this.lastListeningNotifyMs = nowMs;
            this.port.postMessage({ type: 'listening', rms });
          }
        }
        const base64 = this.encodeChunkToBase64();
        this.port.postMessage({ type: 'audio', data: base64 });
        return;
      }

      if (this.speechHangoverChunks > 0) {
        this.speechHangoverChunks -= 1;
        const base64 = this.encodeChunkToBase64();
        this.port.postMessage({ type: 'audio', data: base64 });
        return;
      }

      // When room is silent, throttle keepalive chunks cleanly (~320ms) and zero out background noise
      this.quietCounter += 1;
      if (this.quietCounter >= 8) {
        this.quietCounter = 0;
        this.pcmBytes.fill(0);
        const silentB64 = this.encodeChunkToBase64();
        this.port.postMessage({ type: 'audio', data: silentB64 });
      }
    }
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || input.length === 0 || !input[0] || input[0].length === 0) {
      return true;
    }

    if (this.muted) {
      return true;
    }

    const channel = input[0];
    // `sampleRate` is provided by AudioWorkletGlobalScope
    const ratio = sampleRate / this.targetSampleRate;

    if (ratio <= 1) {
      for (let i = 0; i < channel.length; i += 1) {
        this.pushSample(channel[i]);
      }
      return true;
    }

    for (let i = 0; i < channel.length; i += 1) {
      this.acc += channel[i];
      this.accCount += 1;
      this.phase += 1;

      if (this.phase >= ratio) {
        this.phase -= ratio;
        this.pushSample(this.acc / this.accCount);
        this.acc = 0;
        this.accCount = 0;
      }
    }

    return true;
  }
}

registerProcessor('pcm-processor', PcmProcessor);
