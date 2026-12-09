"""Synthesize soft, child-friendly sound effects (no samples, no downloads) as 44.1 kHz mono WAV.
Usage: python -I am_thanh.py <out_dir>"""
import sys, os, wave
import numpy as np
from scipy.signal import butter, sosfilt

SR = 44100
rng = np.random.default_rng(7)
out = sys.argv[1]; os.makedirs(out, exist_ok=True)

def t(d): return np.arange(int(SR * d)) / SR

def bell(f, d, bright=1.0):
    """Marimba/celesta-like tone: few inharmonic partials, soft attack, exponential decay."""
    x = t(d); s = np.zeros_like(x)
    for mul, amp, dec in [(1, 1, 3.5), (2.0, .35 * bright, 6), (3.0, .12 * bright, 9), (4.2, .06 * bright, 12)]:
        s += amp * np.sin(2 * np.pi * f * mul * x) * np.exp(-dec * x)
    att = np.minimum(1, x / 0.006)
    return s * att

def place(buf, snd, at):
    i = int(at * SR); n = min(len(snd), len(buf) - i)
    if n > 0: buf[i:i + n] += snd[:n]

def reverb(s, rt=0.9, mix=0.22):
    n = int(SR * rt); ir = rng.standard_normal(n) * np.exp(-6.9 * np.arange(n) / n)
    ir = sosfilt(butter(2, 5000, 'low', fs=SR, output='sos'), ir); ir /= np.abs(ir).sum() / 8
    wet = np.convolve(s, ir); dry = np.concatenate([s, np.zeros(len(wet) - len(s))])
    return dry * (1 - mix) + wet * mix

def save(name, s, gain_db=-3):
    s = s / (np.abs(s).max() + 1e-9) * 10 ** (gain_db / 20)
    fade = int(SR * 0.02); s[-fade:] *= np.linspace(1, 0, fade)
    with wave.open(os.path.join(out, name + '.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((s * 32767).astype('<i2').tobytes())
    print(name, f'{len(s) / SR:.2f}s')

N = lambda n: 440 * 2 ** ((n - 69) / 12)  # midi -> Hz

# 1. dung: correct answer, two rising bell notes (G5 -> C6)
b = np.zeros(int(SR * 0.9)); place(b, bell(N(79), .5), 0); place(b, bell(N(84), .8), .11)
save('dung', reverb(b), -4)

# 2. sai: wrong answer, gentle low "hmm-hmm" (soft sine, falling, no harshness)
x = t(0.22)
def soft(f0, f1):
    f = np.linspace(f0, f1, len(x)); ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.sin(np.pi * x / x[-1]) ** 1.5
b = np.zeros(int(SR * 0.6)); place(b, soft(392, 370), 0); place(b, soft(330, 300), .24)
save('sai', reverb(b, .5, .15), -8)

# 3. chon: tap / pick, tiny wooden pop
x = t(0.08); s = np.sin(2 * np.pi * 900 * x * (1 - x * 3)) * np.exp(-60 * x)
save('chon', s, -10)

# 4. sao: star sparkle, quick shimmering high arpeggio
b = np.zeros(int(SR * 1.3))
for i, n in enumerate([84, 88, 91, 96, 100, 103]): place(b, bell(N(n), .7, .6) * (0.9 - i * .08), i * .06)
save('sao', reverb(b, 1.2, .3), -5)

# 5. chuc_mung: little fanfare (C-E-G-C' then sustained chord) on celesta
b = np.zeros(int(SR * 2.4))
for i, n in enumerate([72, 76, 79, 84]): place(b, bell(N(n), .6), i * .13)
for n in [72, 76, 79, 84, 88]: place(b, bell(N(n), 1.9) * .55, .6)
for i, n in enumerate([96, 100, 103, 108]): place(b, bell(N(n), .6, .4) * .25, .7 + i * .09)
save('chuc_mung', reverb(b, 1.4, .28), -3)

# 6. vo_tay: applause, many clappers, ~2.8 s with swell and fade
D = 2.8; b = np.zeros(int(SR * D))
clap_bp = [butter(2, [lo, hi], 'band', fs=SR, output='sos') for lo, hi in [(700, 2600), (900, 3200), (1100, 3800), (600, 2200)]]
for k in range(14):                                   # 14 clappers, each with own tone and tempo
    sos = clap_bp[k % 4]; rate = rng.uniform(3.6, 5.2); tt = rng.uniform(0, .25)
    while tt < D - .05:
        n = int(SR * .045); burst = rng.standard_normal(n) * np.exp(-np.arange(n) / (SR * .007))
        c = sosfilt(sos, burst) * rng.uniform(.5, 1.0)
        place(b, c, tt); tt += 1 / rate * rng.uniform(.85, 1.15)
env = np.minimum(1, t(D) / .35) * np.clip((D - t(D)) / .9, 0, 1) ** 1.3
save('vo_tay', reverb(b * env, .8, .2), -4)

# 7. vo_tay_chuc_mung: fanfare over applause (end of lesson)
fan = np.zeros(int(SR * 3.4))
for i, n in enumerate([72, 76, 79, 84]): place(fan, bell(N(n), .6), i * .13)
for n in [72, 76, 79, 84, 88]: place(fan, bell(N(n), 1.9) * .55, .6)
app = b * env; place(fan, app / np.abs(app).max() * .45, .45)
save('vo_tay_chuc_mung', reverb(fan, 1.2, .22), -3)
