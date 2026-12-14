import math
import os
import struct
import wave

SAMPLE_RATE = 44100
DURATION = 38.0
OUT_PATH = os.path.join(os.environ.get('TEMP', '.'), 'ganpat-reel-audio.wav')

# Modern upbeat cyber-tech synth progression (Em -> C -> G -> D) + subtle pulse + step chimes
CHORDS = [
    (0.0, 12.0, [164.81, 196.00, 246.94, 329.63]),
    (12.0, 24.0, [130.81, 164.81, 196.00, 261.63]),
    (24.0, 30.5, [196.00, 246.94, 293.66, 392.00]),
    (30.5, 38.0, [146.83, 185.00, 220.00, 293.66]),
]
STEPS = [0.1, 5.5, 12.0, 18.5, 24.0, 30.5]
BPM = 112.0
BEAT_SEC = 60.0 / BPM

total_samples = int(SAMPLE_RATE * DURATION)
frames = bytearray()

for i in range(total_samples):
    t = i / SAMPLE_RATE
    env_master = 1.0
    if t < 0.8:
        env_master = t / 0.8
    elif t > DURATION - 1.6:
        env_master = max(0.0, (DURATION - t) / 1.6)

    # Warm pad
    pad = 0.0
    for start, end, freqs in CHORDS:
        if start <= t <= end + 0.6:
            local = t - start
            fade_in = min(1.0, max(0.0, local / 0.9))
            fade_out = 1.0 if t <= end else max(0.0, 1.0 - (t - end) / 0.6)
            w = fade_in * fade_out
            for idx, f in enumerate(freqs):
                pad += math.sin(2 * math.pi * f * t + idx * 0.35) * (0.040 / (idx + 1.05)) * w

    # Gentle tech pluck on eighth notes
    step_idx = int(t / (BEAT_SEC * 0.5))
    beat_dt = t - step_idx * (BEAT_SEC * 0.5)
    pluck_freqs = [329.63, 392.0, 493.88, 659.25, 587.33, 493.88, 392.0, 440.0]
    pf = pluck_freqs[step_idx % len(pluck_freqs)]
    pluck_env = math.exp(-beat_dt * 11.0) * (1.0 - math.exp(-beat_dt * 120.0))
    pluck = math.sin(2 * math.pi * pf * beat_dt) * 0.028 * pluck_env

    # Soft kick pulse on beats
    kick_dt = t - int(t / BEAT_SEC) * BEAT_SEC
    kick_env = math.exp(-kick_dt * 14.0)
    kick_freq = 54.0 + 75.0 * math.exp(-kick_dt * 28.0)
    kick = math.sin(2 * math.pi * kick_freq * kick_dt) * 0.075 * kick_env

    # Crisp transition chime
    chime = 0.0
    for s in STEPS:
        dt = t - s
        if 0.0 <= dt < 1.1:
            decay = math.exp(-dt * 4.5) * (1.0 - math.exp(-dt * 70.0))
            chime += (math.sin(2 * math.pi * 987.77 * dt) * 0.085 + math.sin(2 * math.pi * 1479.98 * dt) * 0.045) * decay

    left = max(-0.95, min(0.95, (pad + pluck + kick + chime * 0.85) * env_master))
    right = max(-0.95, min(0.95, (pad * 0.96 + pluck * 1.08 + kick + chime * 1.05) * env_master))
    frames += struct.pack('<hh', int(left * 32767), int(right * 32767))

with wave.open(OUT_PATH, 'wb') as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(SAMPLE_RATE)
    wf.writeframes(frames)

print(OUT_PATH)
