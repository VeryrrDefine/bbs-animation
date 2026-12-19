#!/usr/bin/env python3
"""Synthesize all sound effects for the BBS #1007 short film (no external assets)."""
import math
import os
import random
import sys
from array import array

COMMON_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'common')
sys.path.insert(0, COMMON_DIR)
from audio_dsp import SR, clamp, smooth, mouse_click, key_click, ping_note, whoosh, write_wav

DURATION = 46.0
N = int(SR * DURATION)

# Timeline constants (keep in sync with film.js)
TYPE_START = 15.15
TYPE_INTERVALS = [0.3, 0.24, 0.22, 0.26, 0.2, 0.24, 0.22, 0.42, 0.24, 0.2, 0.26, 0.26, 0.24]
TYPE_COUNT = 13
CLICK_TIMES = [6.6, 14.9, 19.85]
NOTIFY_TIME = 25.05
CLOCK_FLIP_TIME = 23.8
GLITCH_PRE_START = 30.4
GLITCH_START = 31.0
CUT_TIME = 31.6
FADE_START = 41.2
FADE_END = 43.6
MAG_POP_TIMES = [4.3, 7.4, 14.9, 22.7, 26.05, 33.4]
MAG_CLOSE_TIMES = [6.35, 8.7, 22.0, 24.2, 37.05]

mix = array('f', [0.0]) * N
rng = random.Random(20261218)


def add_at(start, samples, gain=1.0):
    i0 = int(round(start * SR))
    for j, v in enumerate(samples):
        idx = i0 + j
        if 0 <= idx < N:
            mix[idx] += v * gain


# ---------- Ambient room hum / night air ----------
lp = 0.0
for i in range(N):
    t = i / SR
    env = smooth(t, 0.0, 2.2) * (1.0 - smooth(t, 41.5, 44.6))
    hum = (
        0.050 * math.sin(2 * math.pi * 55.0 * t)
        + 0.028 * math.sin(2 * math.pi * 82.5 * t + 0.7)
        + 0.012 * math.sin(2 * math.pi * 110.2 * t) * (1.0 + 0.25 * math.sin(2 * math.pi * 0.11 * t))
    )
    # soft low-passed room noise
    lp += 0.012 * (rng.uniform(-1.0, 1.0) - lp)
    air = lp * 0.8
    mix[i] += env * (hum + air)


# ---------- Mouse clicks ----------
for idx, click_t in enumerate(CLICK_TIMES):
    add_at(click_t, mouse_click(40 + idx), 1.0)

# soft click for click on textarea / submit (lighter tick)
for idx, click_t in enumerate(CLICK_TIMES[1:], 1):
    add_at(click_t + 0.035, mouse_click(70 + idx), 0.45)


# ---------- Keyboard typing ----------
acc = TYPE_START
for i in range(TYPE_COUNT):
    add_at(acc, key_click(1000 + i), 0.9)
    add_at(acc + 0.045, key_click(2000 + i), 0.25)  # key release
    acc += TYPE_INTERVALS[i] if i < len(TYPE_INTERVALS) else 0.22


# ---------- Clock flip tick (00:12 -> 00:13) ----------
def clock_tick(seed=1):
    r = random.Random(seed)
    dur = 0.07
    n = int(dur * SR)
    out = []
    for i in range(n):
        t = i / SR
        body = (r.uniform(-1, 1) * math.exp(-t * 220.0) * 0.45 +
                math.sin(2 * math.pi * 1450.0 * t) * math.exp(-t * 190.0) * 0.28 +
                math.sin(2 * math.pi * 2400.0 * t) * math.exp(-t * 260.0) * 0.12)
        out.append(min(1.0, t / 0.0015) * body)
    return out


add_at(CLOCK_FLIP_TIME, clock_tick(31), 0.55)
add_at(CLOCK_FLIP_TIME + 0.055, clock_tick(32), 0.28)


# ---------- Notification ping (new reply from OP) ----------
add_at(NOTIFY_TIME, ping_note(880.0, 0.7, decay=6.5, amp=0.20), 1.0)
add_at(NOTIFY_TIME + 0.13, ping_note(1318.5, 0.85, decay=5.0, amp=0.18), 1.0)


# ---------- Glitch burst before deletion ----------
def glitch_noise(dur, seed):
    r = random.Random(seed)
    n = int(dur * SR)
    out = []
    hold_val = 0.0
    hold_count = 0
    for i in range(n):
        t = i / SR
        u = t / dur
        env = (smooth(t, 0.0, 0.06) * (1.0 - smooth(t, dur - 0.05, dur))) * (0.55 + 0.45 * u)
        if hold_count <= 0:
            hold_val = r.uniform(-1.0, 1.0)
            hold_count = r.randint(35, 140)
        hold_count -= 1
        chirp = math.sin(2 * math.pi * (180.0 + 1400.0 * (1.0 - u) ** 2) * t) * 0.18
        out.append((hold_val * 0.45 + chirp) * env * 0.28)
    return out


# faint current crackle before the main glitch burst
add_at(GLITCH_PRE_START, glitch_noise(GLITCH_START - GLITCH_PRE_START, 78), 0.35)

add_at(GLITCH_START, glitch_noise(CUT_TIME - GLITCH_START, 77), 1.0)

# tiny digital stutter right before the cut
for k in range(6):
    st = CUT_TIME - 0.12 + k * 0.018
    add_at(st, glitch_noise(0.012, 300 + k), 0.45)


# ---------- Deletion / cut thump ----------
def thump():
    dur = 0.6
    n = int(dur * SR)
    out = []
    for i in range(n):
        t = i / SR
        env = math.exp(-t * 5.5) * min(1.0, t / 0.004)
        v = math.sin(2 * math.pi * (72.0 - 22.0 * t) * t) * 0.40
        v += math.sin(2 * math.pi * 38.0 * t) * 0.18 * math.exp(-t * 3.0)
        out.append(v * env)
    return out


add_at(CUT_TIME, thump(), 1.0)

# low mechanical tick at cut
add_at(CUT_TIME, mouse_click(99), 0.5)


# ---------- Light page transition sweep ----------
add_at(6.75, whoosh(0.7, 500, 0.08))
add_at(19.9, whoosh(0.4, 503, 0.045))
add_at(25.95, whoosh(0.9, 504, 0.045))
add_at(CUT_TIME, whoosh(0.5, 501, 0.07))
add_at(FADE_END, whoosh(0.8, 502, 0.03))


# ---------- Screen zoom in / out blips ----------
def mag_blip(f0, f1, dur, amp, seed=1):
    r = random.Random(seed)
    n = int(dur * SR)
    out = []
    phase = 0.0
    for i in range(n):
        t = i / SR
        u = t / dur
        f = f0 + (f1 - f0) * (u ** 0.6)
        phase += 2 * math.pi * f / SR
        env = min(1.0, t / 0.004) * math.exp(-t * 16.0) * (1.0 - smooth(t, dur - 0.02, dur))
        v = math.sin(phase) * 0.80 + r.uniform(-1.0, 1.0) * 0.12 * math.exp(-t * 90.0)
        out.append(v * env * amp)
    return out


for idx, pop_t in enumerate(MAG_POP_TIMES):
    add_at(pop_t, mag_blip(520.0, 920.0, 0.20, 0.085, 600 + idx), 1.0)

for idx, close_t in enumerate(MAG_CLOSE_TIMES):
    add_at(close_t, mag_blip(760.0, 440.0, 0.18, 0.060, 700 + idx), 1.0)


# ---------- Normalize & write WAV ----------
WAV_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'audio.wav')
write_wav(WAV_PATH, mix)
