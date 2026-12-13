import math
import os
import struct
import wave

SAMPLE_RATE = 44100
DURATION = 45.0
OUT_PATH = os.path.join(os.environ.get('TEMP', '.'), 'ganpat-demo-audio.wav')

# Soft ambient cyber pad chords (Am -> F -> C -> G) + soft transition chimes
CHORDS = [
    (0.0, 11.5, [220.0, 261.63, 329.63, 440.0]),
    (11.5, 25.5, [174.61, 220.0, 261.63, 349.23]),
    (25.5, 39.5, [196.0, 246.94, 293.66, 392.0]),
    (39.5, 45.0, [220.0, 261.63, 329.63, 440.0]),
]
CHIMES = [0.15, 5.5, 11.5, 18.5, 25.5, 31.5, 39.5]

total_samples = int(SAMPLE_RATE * DURATION)
frames = bytearray()

for i in range(total_samples):
    t = i / SAMPLE_RATE
    # Gentle master fade in/out
    env_master = 1.0
    if t < 1.2:
        env_master = t / 1.2
    elif t > DURATION - 2.0:
        env_master = max(0.0, (DURATION - t) / 2.0)

    # Warm ambient pad
    pad = 0.0
    for start, end, freqs in CHORDS:
        if start <= t <= end + 0.8:
            local = t - start
            fade_in = min(1.0, max(0.0, local / 1.2))
            fade_out = 1.0 if t <= end else max(0.0, 1.0 - (t - end) / 0.8)
            w = fade_in * fade_out
            for idx, f in enumerate(freqs):
                pad += math.sin(2 * math.pi * f * t + idx * 0.4) * (0.045 / (idx + 1.1)) * w

    # Soft futuristic chime ping at chapter changes
    chime = 0.0
    for c in CHIMES:
        dt = t - c
        if 0.0 <= dt < 1.35:
            decay = math.exp(-dt * 4.2) * (1.0 - math.exp(-dt * 60.0))
            chime += (math.sin(2 * math.pi * 880.0 * dt) * 0.09 + math.sin(2 * math.pi * 1318.5 * dt) * 0.05) * decay

    left = max(-0.95, min(0.95, (pad + chime * 0.9) * env_master))
    right = max(-0.95, min(0.95, (pad * 0.96 + chime * 1.05) * env_master))
    frames += struct.pack('<hh', int(left * 32767), int(right * 32767))

with wave.open(OUT_PATH, 'wb') as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(SAMPLE_RATE)
    wf.writeframes(frames)

print(OUT_PATH)
