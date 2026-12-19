"""Shared DSP primitives for the BBS short-film soundtracks."""
import math
import random
import struct
import wave

SR = 48000


def clamp(v, lo, hi):
    return max(lo, min(hi, v))


def smooth(t, a, b):
    if a == b:
        return 1.0 if t >= b else 0.0
    u = clamp((t - a) / (b - a), 0.0, 1.0)
    return u * u * (3 - 2 * u)


def mouse_click(seed=1):
    dur = 0.075
    n = int(dur * SR)
    out = []
    r = random.Random(seed)
    for i in range(n):
        t = i / SR
        attack = min(1.0, t / 0.002)
        body = (r.uniform(-1, 1) * math.exp(-t * 95.0) * 0.30 +
                math.sin(2 * math.pi * 780 * t) * math.exp(-t * 130.0) * 0.16 +
                math.sin(2 * math.pi * 1560 * t) * math.exp(-t * 170.0) * 0.07)
        out.append(attack * body)
    return out


def key_click(seed):
    r = random.Random(seed)
    dur = 0.032
    n = int(dur * SR)
    f = r.uniform(420, 760)
    out = []
    for i in range(n):
        t = i / SR
        attack = min(1.0, t / 0.0015)
        body = (r.uniform(-1, 1) * math.exp(-t * 150.0) * 0.32 +
                math.sin(2 * math.pi * f * t) * math.exp(-t * 170.0) * 0.12)
        out.append(attack * body)
    return out


def ping_note(freq, dur, decay=5.0, amp=0.22, harmonic=0.18, third_scale=0.0):
    n = int(dur * SR)
    out = []
    for i in range(n):
        t = i / SR
        attack = min(1.0, t / 0.006)
        if third_scale:
            v = (math.sin(2 * math.pi * freq * t) +
                 harmonic * math.sin(2 * math.pi * freq * 2.0 * t) +
                 harmonic * third_scale * math.sin(2 * math.pi * freq * 3.0 * t)) * math.exp(-t * decay)
        else:
            v = (math.sin(2 * math.pi * freq * t) +
                 harmonic * math.sin(2 * math.pi * freq * 2.0 * t)) * math.exp(-t * decay)
        out.append(attack * v * amp)
    return out


def whoosh(dur, seed, amp=0.06):
    r = random.Random(seed)
    n = int(dur * SR)
    out = []
    lp = 0.0
    for i in range(n):
        t = i / SR
        u = t / dur
        env = math.sin(math.pi * u) ** 2
        lp += 0.05 * (r.uniform(-1, 1) - lp)
        out.append(lp * env * amp)
    return out


def write_wav(path, mix):
    peak = max(abs(v) for v in mix)
    gain = 0.82 / peak if peak > 0.82 else 1.0
    print(f'peak={peak:.3f}, gain={gain:.3f}')

    frames = bytearray()
    for v in mix:
        x = clamp(v * gain, -1.0, 1.0)
        frames += struct.pack('<h', int(round(x * 32767)))

    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(bytes(frames))

    print('Wrote', path, f'({len(mix) / SR:.1f}s, {SR} Hz, mono)')
