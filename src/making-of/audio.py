#!/usr/bin/env python3
"""Synthesize the soundtrack for the making-of film (no external assets).

200 s, 48 kHz mono, aligned with the scene boundaries, captions and UI events
in src/making-of/film.js. Shared primitives live in src/common/audio_dsp.py.
"""
import math
import os
import random
import sys
from array import array

COMMON_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'common')
sys.path.insert(0, COMMON_DIR)
from audio_dsp import SR, clamp, smooth, mouse_click, key_click, ping_note, whoosh, write_wav

DURATION = 200.0
N = int(SR * DURATION)
rng = random.Random(20261219)

# Scene boundaries (keep in sync with film.js)
SCENES = [
    ('S0', 0.0, 10.0, '冷开场'),
    ('S1', 10.0, 28.0, '两部成片'),
    ('S2', 28.0, 48.0, '仓库结构'),
    ('S3', 48.0, 78.0, 'renderAt(t)'),
    ('S4', 78.0, 108.0, '视觉巧思'),
    ('S5', 108.0, 136.0, '合成声音'),
    ('S6', 136.0, 164.0, '逐帧渲染'),
    ('S7', 164.0, 184.0, '编码与封面'),
    ('S8', 184.0, 200.0, '一键重建'),
]

mix = array('f', [0.0]) * N


def add_at(start, samples, gain=1.0):
    i0 = int(round(start * SR))
    n = len(samples)
    end = i0 + n
    if i0 >= N or end <= 0:
        return
    src0 = max(0, -i0)
    dst0 = max(0, i0)
    count = min(n - src0, N - dst0)
    for j in range(count):
        mix[dst0 + j] += samples[src0 + j] * gain


# ---------------- tiny synthesis helpers ----------------

def note(t, freq, amp=0.05, dur=0.5, decay=8.0, harm=0.18, third=0.0):
    add_at(t, ping_note(freq, dur, decay=decay, amp=amp, harmonic=harm, third_scale=third))


def tick(t, seed, gain=0.30):
    add_at(t, key_click(seed), gain)


def click(t, seed, gain=0.8):
    add_at(t, mouse_click(seed), gain)


def type_burst(t, count, seed, gain=0.30, spacing=0.085, jitter=0.014):
    tt = t
    for k in range(count):
        tick(tt, seed + k, gain * (0.82 + 0.36 * rng.random()))
        tt += spacing * (0.85 + 0.3 * rng.random()) + jitter * 0.0


def type_text(t, text, step, seed, gain=0.30):
    for k, ch in enumerate(text):
        tt = t + k * step
        if ch == ' ':
            tick(tt, seed + k, gain * 0.62)
        elif ch in '，。、：；！？':
            tick(tt, seed + k, gain * 0.55)
        else:
            tick(tt, seed + k, gain * (0.86 + 0.28 * rng.random()))


def add_pad(t0, dur, notes, amp=0.075, attack=1.2, release=1.8, lfo=0.083):
    """Warm additive pad; notes = [(freq, weight), ...] (weights sum ~1)."""
    i0 = max(0, int(round(t0 * SR)))
    i1 = min(N, int(round((t0 + dur) * SR)))
    if i1 <= i0:
        return
    phases = [0.6 + 1.7 * k for k in range(len(notes))]
    for idx in range(i0, i1):
        tl = (idx - i0) / SR
        env = smooth(tl, 0.0, attack) * (1.0 - smooth(tl, dur - release, dur))
        if env <= 0.0:
            continue
        s = 0.0
        for k, (f, w) in enumerate(notes):
            wob = 1.0 + 0.16 * math.sin(2 * math.pi * lfo * tl + phases[k])
            s += w * math.sin(2 * math.pi * f * tl + phases[k]) * wob
        mix[idx] += s * env * amp


def glitch_noise(dur, seed, amp=0.06):
    r = random.Random(seed)
    n = int(dur * SR)
    out = []
    lp = 0.0
    for i in range(n):
        t = i / SR
        env = smooth(t, 0.0, 0.008) * (1.0 - smooth(t, dur * 0.5, dur))
        gate = 1.0 if (int(t * 95) % 4 != 0) else 0.18
        x = r.uniform(-1.0, 1.0)
        lp += 0.42 * (x - lp)
        out.append(lp * env * gate * amp)
    return out


def riser(dur, f0, f1, amp=0.04):
    n = int(dur * SR)
    out = []
    ph = 0.0
    for i in range(n):
        t = i / SR
        u = t / dur
        f = f0 * ((f1 / f0) ** u)
        ph += 2 * math.pi * f / SR
        env = (u ** 1.6) * (1.0 - smooth(t, dur - 0.14, dur))
        out.append(math.sin(ph) * env * amp)
    return out


def low_thump(t, amp=0.05, freq=58.0, dur=0.55):
    note(t, freq, amp=amp, dur=dur, decay=7.5, harm=0.0)


def swell(t, seed, amp=0.07, dur=0.82, low=0.045):
    add_at(t - dur * 0.52, whoosh(dur, seed, amp), 1.0)
    low_thump(t, amp=low)


# ================= pads (one gentle chord bed per scene) =================

# S0 · dark D-minor drone, fades out before the click at 9.56
add_pad(0.05, 9.85, [(73.42, 0.48), (110.0, 0.32), (146.83, 0.20)], amp=0.085, attack=2.4, release=2.0)

# S1 · warm F major -> C major -> F major
add_pad(10.05, 6.6, [(87.31, 0.42), (130.81, 0.32), (174.61, 0.26)], amp=0.074, attack=0.9, release=1.3)
add_pad(16.40, 6.3, [(87.31, 0.38), (130.81, 0.30), (196.0, 0.32)], amp=0.074, attack=0.9, release=1.3)
add_pad(22.40, 5.85, [(87.31, 0.36), (130.81, 0.28), (174.61, 0.22), (261.63, 0.14)], amp=0.074, attack=0.9, release=1.4)

# S2 · D minor -> G minor
add_pad(27.95, 10.4, [(73.42, 0.38), (110.0, 0.28), (146.83, 0.20), (174.61, 0.14)], amp=0.076, attack=1.0, release=1.4)
add_pad(37.85, 10.3, [(98.0, 0.38), (146.83, 0.28), (196.0, 0.20), (233.08, 0.14)], amp=0.076, attack=1.0, release=1.4)

# S3 · A minor -> C major
add_pad(47.95, 16.2, [(110.0, 0.40), (164.81, 0.30), (220.0, 0.18), (261.63, 0.12)], amp=0.072, attack=1.0, release=1.4)
add_pad(63.60, 14.5, [(130.81, 0.38), (196.0, 0.30), (261.63, 0.20), (329.63, 0.12)], amp=0.072, attack=1.0, release=1.4)

# S4 · D minor (1007) -> F major (1008)
add_pad(77.95, 15.4, [(73.42, 0.38), (110.0, 0.28), (146.83, 0.20), (174.61, 0.14)], amp=0.075, attack=1.0, release=1.3)
add_pad(92.80, 15.3, [(87.31, 0.38), (130.81, 0.28), (174.61, 0.20), (220.0, 0.14)], amp=0.075, attack=1.0, release=1.3)

# S5 · C minor (sound lab) -> A minor (1007 waveform)
add_pad(107.95, 13.6, [(65.41, 0.32), (98.0, 0.26), (130.81, 0.24), (155.56, 0.18)], amp=0.078, attack=1.0, release=1.4)
add_pad(121.05, 15.1, [(110.0, 0.38), (164.81, 0.28), (220.0, 0.20), (261.63, 0.14)], amp=0.072, attack=1.0, release=1.4)

# S6 · E minor -> G major pulse bed
add_pad(135.95, 14.4, [(82.41, 0.38), (123.47, 0.28), (164.81, 0.20), (196.0, 0.14)], amp=0.076, attack=0.9, release=1.3)
add_pad(149.70, 14.4, [(98.0, 0.38), (146.83, 0.28), (196.0, 0.20), (246.94, 0.14)], amp=0.076, attack=1.0, release=1.3)

# S7 · F# minor -> A major
add_pad(163.95, 12.5, [(92.5, 0.38), (138.59, 0.28), (185.0, 0.20), (221.0, 0.14)], amp=0.075, attack=0.9, release=1.3)
add_pad(175.80, 8.5, [(110.0, 0.36), (164.81, 0.28), (220.0, 0.22), (277.18, 0.14)], amp=0.075, attack=1.0, release=1.3)

# S8 · G major -> C major -> resolving C add9 tail
add_pad(183.95, 8.7, [(98.0, 0.38), (146.83, 0.28), (196.0, 0.20), (246.94, 0.14)], amp=0.078, attack=0.9, release=1.3)
add_pad(192.00, 5.6, [(65.41, 0.22), (130.81, 0.28), (196.0, 0.24), (261.63, 0.18), (329.63, 0.08)], amp=0.078, attack=1.0, release=1.3)
add_pad(196.40, 3.45, [(65.41, 0.18), (130.81, 0.24), (196.0, 0.24), (329.63, 0.20), (392.0, 0.14)], amp=0.088, attack=0.65, release=1.55)

# ================= S0 · cold open (0-10 s) =================
add_at(0.35, glitch_noise(0.30, 11, 0.055))
add_at(1.50, glitch_noise(0.30, 12, 0.050))
for tt, f in [(2.65, 659.25), (4.45, 783.99), (6.25, 987.77)]:
    note(tt, f, amp=0.055, dur=0.55, decay=8.5)
    tick(tt - 0.03, int(tt * 10), 0.22)
swell(7.46, 13, amp=0.065, dur=0.72, low=0.035)
note(7.46, 440.0, amp=0.052, dur=1.0, decay=4.6)
note(7.46, 659.25, amp=0.038, dur=1.0, decay=4.8)
note(7.53, 880.0, amp=0.032, dur=1.2, decay=4.2)
type_text(8.02, 'render --code', 1.0 / 12.5, 100, gain=0.34)
click(9.56, 101, 0.95)
click(9.595, 102, 0.34)

# ================= S1 · two films (10-28 s) =================
note(10.22, 587.33, amp=0.044, dur=0.50, decay=9.0)
note(10.42, 880.0, amp=0.042, dur=0.50, decay=9.0)
for tt, sd in [(16.45, 201), (22.45, 202)]:
    add_at(tt, whoosh(0.36, sd, 0.036))
    tick(tt + 0.07, sd + 5, 0.24)
for tt, f in [(13.02, 1046.5), (18.62, 1318.51), (22.62, 1174.66)]:
    note(tt, f, amp=0.026, dur=0.42, decay=10.0)
for tt, f in [(25.38, 880.0), (25.56, 1318.51), (25.76, 1174.66), (26.05, 1567.98)]:
    note(tt, f, amp=0.040, dur=0.5, decay=8.5)
    tick(tt - 0.02, int(tt * 20), 0.22)

# ================= S2 · repository (28-48 s) =================
# 21 tree lines appear sequentially (u = 0.45 + i * 0.145)
TREE_TOP = {0: 523.25, 1: 587.33, 7: 659.25, 13: 783.99, 20: 880.0}
for i in range(21):
    tt = 28.45 + i * 0.145 + 0.05
    tick(tt, 2000 + i, 0.36 if i in TREE_TOP else 0.27)
    if i in TREE_TOP:
        note(tt + 0.015, TREE_TOP[i], amp=0.042, dur=0.55, decay=8.0)
note(37.32, 1318.51, amp=0.040, dur=0.55, decay=8.5)
note(37.40, 987.77, amp=0.028, dur=0.65, decay=7.0)
for k, (tt, f) in enumerate(zip([39.0, 40.4, 41.8, 43.2, 44.6], [523.25, 587.33, 659.25, 783.99, 880.0])):
    add_at(tt - 0.12, whoosh(0.46, 300 + k, 0.052))
    tick(tt + 0.02, 2100 + k, 0.28)
    note(tt + 0.05, f, amp=0.048, dur=0.72, decay=6.2)
    note(tt + 0.12, f * 1.5, amp=0.022, dur=0.62, decay=6.8)
note(45.45, 659.25, amp=0.040, dur=0.85, decay=5.2)
note(45.56, 880.0, amp=0.032, dur=0.85, decay=5.2)
tick(45.40, 2119, 0.26)

# ================= S3 · renderAt(t) (48-78 s) =================
S3_STEPS = [
    (48.52, 4, 3100, 880.0),
    (51.62, 5, 3110, 987.77),
    (54.82, 6, 3120, 1109.73),
    (58.22, 6, 3130, 1174.66),
    (60.82, 5, 3140, 1318.51),
    (64.48, 4, 3150, 880.0),
    (66.60, 5, 3160, 987.77),
    (69.00, 5, 3170, 1109.73),
    (71.40, 4, 3180, 1318.51),
]
for tt, cnt, sd, f in S3_STEPS:
    type_burst(tt, cnt, sd, gain=0.29, spacing=0.092)
    note(tt, f, amp=0.032, dur=0.38, decay=10.0)
add_at(64.10, whoosh(0.46, 3201, 0.050))
# counters animate from 0 to 1380 / 1200 / 2580 (u 25.25 -> 27.10)
for k in range(12):
    tt = 73.10 + k * 0.185
    note(tt, 600.0 + k * 62.0, amp=0.026, dur=0.20, decay=15.0)
    tick(tt, 3300 + k, 0.22)
note(75.32, 1046.5, amp=0.050, dur=0.80, decay=6.8)
note(75.40, 1318.51, amp=0.036, dur=0.85, decay=6.4)
note(75.48, 1567.98, amp=0.026, dur=0.9, decay=6.0)

# ================= S4 · visual tricks (78-108 s) =================
# 1007 zoom pins highlight at film times 7.4 / 9.2 / 14.9 s
for tt, f in [(81.12, 880.0), (82.92, 783.99), (88.62, 1174.66)]:
    tick(tt - 0.02, int(tt * 10), 0.26)
    note(tt, f, amp=0.038, dur=0.45, decay=9.0)
# 1008 spam flood: fold count accelerates from 1 to 500 (abs 93.3 -> 100.3 s)
for k in range(1, 17):
    frac = math.sqrt(k / 16.0)
    tt = 93.3 + 7.0 * frac
    note(tt, 620.0 + 720.0 * frac, amp=0.025, dur=0.17, decay=15.0)
    if k % 2 == 0:
        tick(tt, 4000 + k, 0.22)
add_at(93.05, whoosh(0.42, 4100, 0.045))
low_thump(100.30, amp=0.048, freq=64.0, dur=0.5)
tick(100.30, 4120, 0.28)
note(100.64, 987.77, amp=0.040, dur=0.28, decay=11.0)
note(100.73, 783.99, amp=0.036, dur=0.28, decay=11.0)
low_thump(100.90, amp=0.060, freq=54.0, dur=0.55)
click(100.90, 4130, 0.32)
add_at(106.18, whoosh(0.42, 4140, 0.05))
note(106.34, 880.0, amp=0.040, dur=0.5, decay=8.5)
tick(106.34, 4145, 0.26)

# ================= S5 · synthesized sound (108-136 s) =================
swell(108.45, 5100, amp=0.045, dur=0.6, low=0.02)
type_burst(108.42, 4, 5101, gain=0.28, spacing=0.095)
note(108.82, 659.25, amp=0.038, dur=0.5, decay=8.5)
# zoom window pan 19 -> 23 s of the waveform (u 6.4 -> 10.4, abs 114.4 -> 118.4)
for k in range(8):
    tick(114.48 + k * 0.50, 5200 + k, 0.18)
# dead-air region 20.20-20.80 shows up as two dry edges, then the wood tone
for tt, sd in [(115.60, 5210), (116.20, 5211)]:
    tick(tt, sd, 0.30)
note(116.45, 520.0, amp=0.078, dur=0.36, decay=15.0, harm=0.26)
note(116.45, 1040.0, amp=0.022, dur=0.20, decay=22.0, harm=0.05)
note(115.32, 880.0, amp=0.030, dur=0.42, decay=9.5)
# switch to the common audio_dsp.py + 1007 46 s waveform
add_at(121.26, whoosh(0.46, 5300, 0.050))
type_burst(121.48, 4, 5301, gain=0.28, spacing=0.09)
note(121.86, 1046.5, amp=0.038, dur=0.5, decay=8.5)
BLIP_NOTES = [880.0, 987.77, 1046.5, 1174.66, 1318.51, 1396.9, 1567.98, 1760.0]
for k, f in enumerate(BLIP_NOTES):
    tt = 122.35 + k * 1.42
    note(tt, f, amp=0.030, dur=0.34, decay=9.0)
    tick(tt - 0.02, 5400 + k, 0.20)
note(130.05, 659.25, amp=0.032, dur=0.55, decay=7.5)
note(133.05, 880.0, amp=0.032, dur=0.55, decay=7.5)

# ================= S6 · frame rendering (136-164 s) =================
swell(136.42, 6100, amp=0.045, dur=0.6, low=0.02)
type_burst(136.36, 3, 6101, gain=0.28, spacing=0.09)
# render log milestones (u -> abs = 136 + u)
S6_LOGS = [
    (138.00, False), (138.50, False),
    (141.00, True), (143.50, True), (146.00, True),
    (148.50, True), (151.00, True), (153.50, True),
    (156.00, True), (158.50, True), (158.70, False),
]
MILESTONE_F = [523.25, 659.25, 783.99, 880.0, 987.77, 1174.66]
mi = 0
for i, (tt, strong) in enumerate(S6_LOGS):
    tick(tt, 6200 + i, 0.30 if strong else 0.22)
    if strong:
        note(tt + 0.015, MILESTONE_F[mi % len(MILESTONE_F)], amp=0.035, dur=0.55, decay=8.0)
        mi += 1
# worker progress ticks (p = (u - 2.5) / 20, abs 138.5 -> 158.5)
for k in range(20):
    tt = 138.5 + k * 1.0
    f = 1046.5 if k % 2 == 0 else 1318.51
    note(tt, f, amp=0.020, dur=0.16, decay=15.0)
    if k % 5 == 0:
        note(tt + 0.02, 659.25, amp=0.030, dur=0.32, decay=10.0)
# phase switches: openFilm -> renderFrame -> frame wall
for tt, sd, f in [(143.26, 6300, 659.25), (150.06, 6301, 880.0)]:
    add_at(tt, whoosh(0.38, sd, 0.045))
    note(tt + 0.10, f, amp=0.033, dur=0.42, decay=9.5)
for f in (1046.5, 1318.51, 1567.98):
    note(158.74, f, amp=0.042, dur=0.85, decay=5.8)
for k in range(8):
    note(160.66 + k * 0.10, 880.0 + k * 56.0, amp=0.020, dur=0.15, decay=16.0)

# ================= S7 · encode + cover (164-184 s) =================
swell(164.42, 7100, amp=0.045, dur=0.6, low=0.02)
add_at(164.70, riser(4.40, 180.0, 720.0, 0.042))
ENC_F = [523.25, 587.33, 659.25, 783.99, 880.0, 987.77, 1046.5, 1174.66]
for k, f in enumerate(ENC_F):
    tt = 164.86 + k * 0.55
    tick(tt, 7200 + k, 0.20)
    note(tt, f, amp=0.026, dur=0.24, decay=12.5)
for tt in [164.9, 165.3, 165.7, 166.1, 166.5, 166.9, 167.3, 167.7, 169.1, 169.2]:
    tick(tt, 7250 + int(tt * 10), 0.18)
note(169.16, 1046.5, amp=0.044, dur=0.55, decay=8.0)
# ffprobe cards
note(169.46, 880.0, amp=0.052, dur=0.75, decay=6.5)
note(169.50, 1318.51, amp=0.040, dur=0.80, decay=6.2)
for k, tt in enumerate([169.50, 169.70, 169.90, 170.10, 170.30, 170.50]):
    tick(tt + 0.06, 7300 + k, 0.20)
note(172.20, 987.77, amp=0.048, dur=0.75, decay=6.5)
note(172.24, 1174.66, amp=0.038, dur=0.80, decay=6.2)
for k, tt in enumerate([172.40, 172.60, 172.80, 173.00, 173.20, 173.40]):
    tick(tt + 0.06, 7320 + k, 0.20)
# cover render commands appear around u 11.4 (abs 175.4)
add_at(175.32, whoosh(0.62, 7400, 0.052))
for k, tt in enumerate([175.48, 175.66, 175.84, 176.02]):
    tick(tt, 7405 + k, 0.24)
note(176.82, 1046.5, amp=0.042, dur=0.6, decay=8.0)
note(176.90, 1567.98, amp=0.032, dur=0.65, decay=7.5)
note(177.52, 783.99, amp=0.042, dur=0.6, decay=8.0)
note(177.60, 1174.66, amp=0.032, dur=0.65, decay=7.5)

# ================= S8 · one command + ending (184-200 s) =================
swell(184.45, 8100, amp=0.045, dur=0.6, low=0.02)
cmd = 'bash src/1008/render.sh --workers=6'
type_text(184.25, cmd, 1.0 / len(cmd), 8101, gain=0.31)
S8_STEPS = [(185.35, 186.80), (186.90, 188.80), (188.90, 190.70), (190.80, 192.20)]
STEP_F = [(659.25, 987.77), (783.99, 1174.66), (880.0, 1318.51), (1046.5, 1567.98)]
for k, ((a, b), (f1, f2)) in enumerate(zip(S8_STEPS, STEP_F)):
    add_at(a - 0.06, whoosh(0.34, 8200 + k, 0.042))
    tick(a, 8210 + k, 0.30)
    note(b, f1, amp=0.038, dur=0.55, decay=8.5)
    note(b + 0.05, f2, amp=0.030, dur=0.6, decay=8.0)
for k, (tt, f) in enumerate(zip([185.55, 187.05, 189.05, 190.95], [523.25, 659.25, 783.99, 1046.5])):
    note(tt, f, amp=0.034, dur=0.45, decay=9.5)
    tick(tt - 0.02, 8250 + k, 0.22)
for f in (783.99, 987.77, 1318.51):
    note(192.32, f, amp=0.040, dur=0.85, decay=5.8)
# gallery cards
add_at(193.14, whoosh(0.5, 8300, 0.048))
note(193.40, 659.25, amp=0.042, dur=0.7, decay=7.5)
note(193.46, 987.77, amp=0.032, dur=0.7, decay=7.5)
note(194.05, 783.99, amp=0.042, dur=0.7, decay=7.5)
note(194.11, 1174.66, amp=0.032, dur=0.7, decay=7.5)
# ending: typed closing line (u 12.9 -> 14.45, abs 196.9 -> 198.45)
end_str = '代码写好了，电影就自己拍完了。'
type_text(196.90, end_str, 1.55 / len(end_str), 8400, gain=0.30)
for f, amp in [(261.63, 0.036), (392.0, 0.032), (523.25, 0.030), (659.25, 0.026), (1046.5, 0.022)]:
    note(198.48, f, amp=amp, dur=1.45, decay=3.0, harm=0.10)
note(198.58, 1318.51, amp=0.020, dur=1.30, decay=3.2, harm=0.08)

# ================= scene-boundary swells =================
for i, b in enumerate([10.0, 28.0, 48.0, 78.0, 93.0, 108.0, 136.0, 164.0, 184.0]):
    if b == 93.0:
        add_at(b - 0.42, whoosh(0.8, 900 + i, 0.055))
        low_thump(b, amp=0.035)
    else:
        swell(b, 900 + i, amp=0.065, dur=0.82, low=0.042)

# ================= head/tail fades =================
# tail: master fade 198.90 -> 199.86, then true silence to 200.0
fade_a = int(round(198.90 * SR))
fade_b = int(round(199.86 * SR))
for idx in range(fade_a, N):
    if idx < fade_b:
        u = (idx - fade_a) / (fade_b - fade_a)
        mix[idx] *= (1.0 - u) ** 1.4
    else:
        mix[idx] = 0.0

# head: silence during the 0.02-0.42 black fade-in
head = int(round(0.02 * SR))
head_end = int(round(0.42 * SR))
for idx in range(0, head_end):
    if idx < head:
        mix[idx] = 0.0
    else:
        mix[idx] *= (idx - head) / (head_end - head)

# ================= master gain + stats + write =================
# Bring the mix up to a comfortable listening level (~0.78 peak) before writing.
src_peak = max(abs(v) for v in mix)
gain = 0.78 / src_peak if src_peak > 0 else 1.0
if gain > 1.0:
    for idx in range(N):
        mix[idx] *= gain
peak = max(abs(v) for v in mix)
rms = math.sqrt(sum(v * v for v in mix) / N)
print('scenes:', ', '.join(f'{sid} {a:.0f}-{b:.0f}s' for sid, a, b, _ in SCENES))
print(f'duration={DURATION:.1f}s  samples={N}  master_gain={gain:.3f}  peak={peak:.3f}  rms={rms:.4f}')
WAV_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'audio.wav')
write_wav(WAV_PATH, mix)
