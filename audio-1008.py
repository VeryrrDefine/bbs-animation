#!/usr/bin/env python3
"""Synthesize all sound effects for the BBS #1008 short film (no external assets)."""
import math
import random
import struct
import wave
from array import array

SR = 48000
DURATION = 40.0
N = int(SR * DURATION)

# Timeline constants (keep in sync with film-1008.js)
HOVER_START = 1.0
HOVER_END = 2.25
HOVER_HIT = 2.0
CLICK_IN = 3.0
THREAD_IN = 3.2
SCROLL_WINDOWS = [
    (3.8, 6.6, 0.075),
    (6.9, 8.0, 0.070),
    (10.2, 11.0, 0.065),
    (13.2, 14.0, 0.065),
    (15.2, 16.0, 0.070),
    (18.55, 19.5, 0.065),
    (21.75, 22.6, 0.070),
    (32.35, 34.25, 0.055),
]
LIGHT_BEAT = 8.35
CARD_SPRING = 10.95
CARD_TICKS = [11.16, 11.40, 11.65, 11.92, 12.18, 12.44, 12.68]
PAY_DING = 14.0
HEAVY_BEAT = 16.35
DEAD_START = 20.20
DEAD_END = 20.80
WOOD_TONE = 20.80
SPAM_START = 22.0
SPAM_FREEZE = 29.0
ALARM_TIME = 29.34
BREAKER_TIME = 29.60
REFRESH_TIME = 35.0
FADE_START = 38.0
FADE_END = 39.6

mix = array('f', [0.0]) * N
rng = random.Random(20261218)


def clamp(v, lo, hi):
    return max(lo, min(hi, v))


def smooth(t, a, b):
    if a == b:
        return 1.0 if t >= b else 0.0
    u = clamp((t - a) / (b - a), 0.0, 1.0)
    return u * u * (3 - 2 * u)


def add_at(start, samples, gain=1.0):
    i0 = int(round(start * SR))
    for j, v in enumerate(samples):
        idx = i0 + j
        if 0 <= idx < N:
            mix[idx] += v * gain


# ---------- Ambient room hum / fan ----------
lp = 0.0
lp2 = 0.0
for i in range(N):
    t = i / SR
    env = smooth(t, 0.0, 1.2) * (1.0 - smooth(t, FADE_START, FADE_END))
    # dip before the 0.6 s dead-silence beat, mute during it, then creep back in
    if t < DEAD_START:
        env *= 1.0 - smooth(t, DEAD_START - 0.22, DEAD_START)
    elif t < DEAD_END:
        env = 0.0
    else:
        env *= smooth(t, DEAD_END, DEAD_END + 0.40)
    # slightly tucked under the spam flood
    env *= 1.0 - 0.30 * smooth(t, 22.0, 23.2) * (1.0 - smooth(t, 29.0, 29.6))
    hum = (
        0.048 * math.sin(2 * math.pi * 55.0 * t)
        + 0.026 * math.sin(2 * math.pi * 82.5 * t + 0.7)
        + 0.011 * math.sin(2 * math.pi * 110.2 * t) * (1.0 + 0.25 * math.sin(2 * math.pi * 0.11 * t))
    )
    lp += 0.012 * (rng.uniform(-1.0, 1.0) - lp)
    lp2 += 0.0025 * (lp - lp2)
    air = lp2 * 1.1 + lp * 0.20
    mix[i] += env * (hum + air)


# ---------- Mouse clicks ----------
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


add_at(CLICK_IN, mouse_click(40), 1.0)
add_at(CLICK_IN + 0.035, mouse_click(41), 0.42)
add_at(REFRESH_TIME, mouse_click(42), 0.62)

# soft hover blip
def soft_blip(freq, dur=0.09, amp=0.05):
    n = int(dur * SR)
    out = []
    for i in range(n):
        t = i / SR
        env = min(1.0, t / 0.004) * math.exp(-t * 48.0)
        out.append(math.sin(2 * math.pi * freq * t) * env * amp)
    return out


add_at(HOVER_HIT, soft_blip(1180.0, 0.10, 0.055), 1.0)


# ---------- Cursor glide (soft air) ----------
def air_slide(dur, seed, amp=0.025):
    r = random.Random(seed)
    n = int(dur * SR)
    out = []
    lp = 0.0
    for i in range(n):
        t = i / SR
        u = t / dur
        env = math.sin(math.pi * u) ** 2
        lp += 0.035 * (r.uniform(-1, 1) - lp)
        out.append(lp * env * amp)
    return out


add_at(HOVER_START, air_slide(HOVER_END - HOVER_START, 501, 0.032), 1.0)


# ---------- Keyboard / wheel ticks ----------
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


def wheel_tick(seed):
    r = random.Random(seed)
    dur = 0.026
    n = int(dur * SR)
    out = []
    for i in range(n):
        t = i / SR
        env = min(1.0, t / 0.001) * math.exp(-t * 170.0)
        out.append((r.uniform(-1, 1) * 0.30 + math.sin(2 * math.pi * 340.0 * t) * 0.16) * env)
    return out


for wi, (a, b, amp) in enumerate(SCROLL_WINDOWS):
    wt = a
    si = 0
    r = random.Random(4200 + wi)
    while wt < b:
        add_at(wt, wheel_tick(5000 + wi * 100 + si), amp)
        si += 1
        wt += r.uniform(0.11, 0.17)
        if si > 40:
            break


# ---------- Page transitions / soft camera air ----------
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


add_at(CLICK_IN, whoosh(0.62, 500, 0.10), 1.0)
add_at(3.24, whoosh(0.34, 505, 0.055), 1.0)
add_at(REFRESH_TIME, whoosh(0.44, 502, 0.085), 1.0)


# ---------- Floor 3: wheel stop / light beat ----------
def light_beat():
    dur = 0.24
    n = int(dur * SR)
    out = []
    for i in range(n):
        t = i / SR
        env = min(1.0, t / 0.003) * math.exp(-t * 20.0)
        v = (math.sin(2 * math.pi * 86.0 * t) * 0.20 +
             math.sin(2 * math.pi * 172.0 * t) * 0.07 +
             math.sin(2 * math.pi * 640.0 * t) * math.exp(-t * 70.0) * 0.05)
        out.append(v * env)
    return out


add_at(LIGHT_BEAT, light_beat(), 1.0)


# ---------- Floor 4: very light spring / digit ticks ----------
def soft_spring():
    dur = 0.20
    n = int(dur * SR)
    out = []
    phase = 0.0
    for i in range(n):
        t = i / SR
        u = t / dur
        f = 520.0 + 130.0 * math.sin(math.pi * u) - 40.0 * u
        phase += 2 * math.pi * f / SR
        env = min(1.0, t / 0.004) * math.exp(-t * 17.0)
        out.append(math.sin(phase) * env * 0.055)
    return out


add_at(CARD_SPRING, soft_spring(), 1.0)


def digit_tick(freq, seed):
    r = random.Random(seed)
    dur = 0.055
    n = int(dur * SR)
    out = []
    for i in range(n):
        t = i / SR
        env = min(1.0, t / 0.002) * math.exp(-t * 75.0)
        v = (math.sin(2 * math.pi * freq * t) * 0.75 +
             r.uniform(-1, 1) * 0.10 * math.exp(-t * 160.0))
        out.append(v * env * 0.045)
    return out


for k, ct in enumerate(CARD_TICKS):
    add_at(ct, digit_tick(960.0 + k * 65.0, 600 + k), 1.0)


# ---------- Floor 5: payment ding ----------
def ping_note(freq, dur, decay=5.0, amp=0.22, harmonic=0.18):
    n = int(dur * SR)
    out = []
    for i in range(n):
        t = i / SR
        attack = min(1.0, t / 0.006)
        v = (math.sin(2 * math.pi * freq * t) +
             harmonic * math.sin(2 * math.pi * freq * 2.0 * t) +
             harmonic * 0.35 * math.sin(2 * math.pi * freq * 3.0 * t)) * math.exp(-t * decay)
        out.append(attack * v * amp)
    return out


add_at(PAY_DING, ping_note(1318.51, 0.75, decay=6.0, amp=0.19), 1.0)
add_at(PAY_DING + 0.085, ping_note(1760.0, 0.9, decay=4.8, amp=0.14), 1.0)


def coin_tick():
    dur = 0.11
    n = int(dur * SR)
    out = []
    for i in range(n):
        t = i / SR
        env = min(1.0, t / 0.001) * math.exp(-t * 60.0)
        out.append((math.sin(2 * math.pi * 2450 * t) * 0.5 +
                    math.sin(2 * math.pi * 3300 * t) * 0.25) * env * 0.055)
    return out


add_at(PAY_DING + 0.20, coin_tick(), 1.0)


# ---------- Floor 6: heavy beat / stunned pause ----------
def heavy_beat():
    dur = 0.55
    n = int(dur * SR)
    out = []
    for i in range(n):
        t = i / SR
        env = min(1.0, t / 0.003) * math.exp(-t * 6.2)
        v = (math.sin(2 * math.pi * (68.0 - 24.0 * t) * t) * 0.42 +
             math.sin(2 * math.pi * 36.0 * t) * 0.18 * math.exp(-t * 3.5) +
             math.sin(2 * math.pi * 190.0 * t) * 0.08 * math.exp(-t * 24.0))
        out.append(v * env)
    return out


add_at(HEAVY_BEAT, heavy_beat(), 0.95)
add_at(HEAVY_BEAT, mouse_click(88), 0.35)


# ---------- Floor 7: 0.6 s dead silence + single cold wooden-fish tone ----------
def wooden_fish():
    dur = 1.50
    n = int(dur * SR)
    r = random.Random(707)
    out = []
    for i in range(n):
        t = i / SR
        attack = min(1.0, t / 0.0025)
        wood = (
            math.sin(2 * math.pi * 520.0 * t) * math.exp(-t * 34.0) * 0.46 +
            math.sin(2 * math.pi * 930.0 * t) * math.exp(-t * 52.0) * 0.22 +
            math.sin(2 * math.pi * 1580.0 * t) * math.exp(-t * 78.0) * 0.075 +
            r.uniform(-1, 1) * math.exp(-t * 150.0) * 0.22
        )
        cold = (
            math.sin(2 * math.pi * 660.0 * t) * math.exp(-t * 3.0) * 0.085 +
            math.sin(2 * math.pi * 990.0 * t) * math.exp(-t * 3.8) * 0.040 +
            math.sin(2 * math.pi * 1320.0 * t) * math.exp(-t * 4.6) * 0.020
        )
        out.append(attack * (wood + cold))
    return out


add_at(WOOD_TONE, wooden_fish(), 1.0)


# ---------- Spam flood (22.0 - 29.0): keyboard waterfall + accelerating counter beeps ----------
# (a) continuous data-stream noise and rising low tension, hard cut at freeze
lp_n = 0.0
lp_n2 = 0.0
i0 = int(SPAM_START * SR)
i1 = int(SPAM_FREEZE * SR)
for i in range(i0, i1):
    t = i / SR
    u = (t - SPAM_START) / (SPAM_FREEZE - SPAM_START)
    env = smooth(t, SPAM_START, SPAM_START + 0.7) * (1.0 - smooth(t, SPAM_FREEZE - 0.018, SPAM_FREEZE))
    x = rng.uniform(-1.0, 1.0)
    lp_n += 0.28 * (x - lp_n)
    lp_n2 += 0.055 * (lp_n - lp_n2)
    stream = (lp_n - lp_n2) * (0.020 + 0.070 * u)
    tension = (math.sin(2 * math.pi * (95.0 + 75.0 * u * u) * t) * 0.022 +
               math.sin(2 * math.pi * 47.5 * t) * 0.030) * (0.35 + 0.65 * u)
    mix[i] += env * (stream + tension)


# (b) keyboard waterfall: 220 taps, accelerating toward the freeze
KEY_N = 220
for k in range(KEY_N):
    u = (k + 0.25) / KEY_N
    kt = SPAM_START + 0.20 + (SPAM_FREEZE - SPAM_START - 0.22) * (u ** 0.55)
    amp = 0.17 + 0.12 * rng.random()
    add_at(kt, key_click(3000 + k), amp)
    if k % 3 == 0:
        add_at(kt + 0.026, key_click(6000 + k), amp * 0.35)


# (c) counter beeps: virtual count = 500 * u^2, beep at each +10
for c in range(10, 501, 10):
    u = math.sqrt(c / 500.0)
    bt = SPAM_START + 7.0 * u
    freq = 860.0 + 620.0 * (c / 500.0) + (c % 20) * 3.0
    dur = 0.050
    n = int(dur * SR)
    beep = []
    for i in range(n):
        t = i / SR
        env = min(1.0, t / 0.002) * math.exp(-t * 42.0)
        v = (math.sin(2 * math.pi * freq * t) * 0.62 +
             math.sin(2 * math.pi * freq * 1.5 * t) * 0.16)
        beep.append(v * env * 0.048)
    add_at(bt, beep, 1.0)


# (d) dragged wheel rattle under the flood
for k in range(26):
    wt = 22.35 + rng.random() * 6.45
    add_at(wt, wheel_tick(7000 + k), 0.035 + 0.025 * ((wt - 22.0) / 7.0))
    if wt > 28.95:
        continue


# freeze tick right at 29.0
add_at(SPAM_FREEZE, digit_tick(1450.0, 810), 1.4)
add_at(SPAM_FREEZE, wheel_tick(811), 0.25)


# ---------- Admin Bot alarm + breaker thud ----------
def alarm_beep(freq, dur, amp=0.12):
    n = int(dur * SR)
    out = []
    for i in range(n):
        t = i / SR
        env = min(1.0, t / 0.004) * (1.0 - smooth(t, dur - 0.018, dur))
        v = (math.sin(2 * math.pi * freq * t) * 0.70 +
             math.sin(2 * math.pi * freq * 2.0 * t) * 0.18)
        out.append(v * env * amp)
    return out


add_at(ALARM_TIME, alarm_beep(980.0, 0.105, 0.105), 1.0)
add_at(ALARM_TIME + 0.115, alarm_beep(740.0, 0.095, 0.095), 1.0)


def breaker_thud():
    dur = 0.70
    n = int(dur * SR)
    r = random.Random(909)
    out = []
    for i in range(n):
        t = i / SR
        env = min(1.0, t / 0.004) * math.exp(-t * 5.0)
        v = (math.sin(2 * math.pi * (74.0 - 26.0 * t) * t) * 0.46 +
             math.sin(2 * math.pi * 39.0 * t) * 0.20 * math.exp(-t * 3.2) +
             r.uniform(-1, 1) * math.exp(-t * 90.0) * 0.30)
        out.append(v * env)
    return out


add_at(BREAKER_TIME, breaker_thud(), 0.95)
add_at(BREAKER_TIME, mouse_click(93), 0.45)


# ---------- Electrical buzz after the ban, fading out by 35 s ----------
lp_e = 0.0
i0 = int(29.45 * SR)
i1 = int(35.15 * SR)
for i in range(i0, i1):
    t = i / SR
    env = smooth(t, 29.45, 29.95) * (1.0 - smooth(t, 32.5, 34.95))
    x = rng.uniform(-1.0, 1.0)
    lp_e += 0.08 * (x - lp_e)
    crackle = (x - lp_e) * (1.0 if rng.random() > 0.985 else 0.15)
    buzz = (math.sin(2 * math.pi * 100.0 * t) * 0.023 +
            math.sin(2 * math.pi * 200.0 * t) * 0.014 +
            math.sin(2 * math.pi * 300.0 * t) * 0.007 +
            lp_e * 0.034 + crackle * 0.030)
    mix[i] += env * buzz


# ---------- Soft camera air on key pushes ----------
for idx, (zt, dur, amp) in enumerate([
    (7.0, 0.7, 0.024),
    (10.5, 0.55, 0.022),
    (13.5, 0.5, 0.020),
    (15.5, 0.55, 0.022),
    (19.0, 0.9, 0.024),
    (22.0, 0.6, 0.030),
    (29.55, 0.5, 0.026),
]):
    add_at(zt, whoosh(dur, 520 + idx, amp), 1.0)


# ---------- Refresh / low ending pad ----------
def low_pad():
    dur = 3.3
    n = int(dur * SR)
    out = []
    for i in range(n):
        t = i / SR
        env = smooth(t, 0.0, 0.55) * (1.0 - smooth(t, 2.2, 3.3))
        v = (math.sin(2 * math.pi * 98.0 * t) * 0.050 +
             math.sin(2 * math.pi * 130.81 * t) * 0.036 +
             math.sin(2 * math.pi * 196.0 * t) * 0.022 * (1.0 + 0.25 * math.sin(2 * math.pi * 0.7 * t)))
        out.append(v * env)
    return out


add_at(REFRESH_TIME + 0.10, low_pad(), 1.0)
add_at(REFRESH_TIME, soft_blip(1568.0, 0.12, 0.045), 1.0)


# ---------- Final dead-silence window (0.6 s) + fade tail ----------
z0 = int(round(DEAD_START * SR))
z1 = int(round(DEAD_END * SR))
for i in range(z0, z1):
    mix[i] = 0.0

# Guarantee the final fade ends in true silence.
fade_n = int(round(0.35 * SR))
for i in range(N - fade_n, N):
    u = (i - (N - fade_n)) / fade_n
    mix[i] *= (1.0 - u)


# ---------- Normalize & write WAV ----------
peak = max(abs(v) for v in mix)
gain = 0.82 / peak if peak > 0.82 else 1.0
print(f'peak={peak:.3f}, gain={gain:.3f}')

frames = bytearray()
for v in mix:
    x = clamp(v * gain, -1.0, 1.0)
    frames += struct.pack('<h', int(round(x * 32767)))

with wave.open('audio-1008.wav', 'wb') as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(bytes(frames))

print('Wrote audio-1008.wav', f'({N / SR:.1f}s, {SR} Hz, mono)')
