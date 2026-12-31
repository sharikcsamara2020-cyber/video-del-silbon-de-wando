# Banda sonora de "La Tunda": narración + viento con zumbido de moscas encerradas (desde 0:00)
# + tambores, marimba, latidos y golpes de susto. Todo sintetizado aquí, sin música ajena.
import json, wave
import numpy as np
from scipy.signal import butter, sosfilt, resample_poly, lfilter

SR = 48000
TL = json.load(open('data/timeline.json'))
TOTAL = TL['total']
N = int(TOTAL * SR)
rng = np.random.default_rng(7)
T = np.arange(N) / SR
out = np.zeros((N, 2), np.float32)

def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def lp(x, f, order=2):
    return sosfilt(butter(order, f, 'lowpass', fs=SR, output='sos'), x)
def hp(x, f, order=2):
    return sosfilt(butter(order, f, 'highpass', fs=SR, output='sos'), x)
def norm(x, rms):
    return x * (rms / (np.sqrt(np.mean(x ** 2)) + 1e-12))
def curve(points):
    p = np.array(points, float)
    return np.interp(T, p[:, 0], p[:, 1]).astype(np.float32)
def slow(rate, n=N):
    # ruido lento e interpolado entre 0 y 1
    k = int(n / SR * rate) + 3
    return np.interp(np.arange(n) / SR, np.arange(k) / rate, rng.random(k))
def add(sig, at, gain=1.0, pan=0.0):
    i = int(at * SR)
    if i >= N: return
    s = sig[:N - i] * gain
    out[i:i + len(s), 0] += s * np.sqrt((1 - pan) / 2)
    out[i:i + len(s), 1] += s * np.sqrt((1 + pan) / 2)

# cuánto suspenso hay en cada momento (0..1)
S = curve([(0, .85), (12, 1), (15, .8), (16.5, .15), (27.5, .15), (30, .7), (33.6, .65), (35, .15), (41, .2), (45, .35),
           (47, .7), (55, .8), (62, 1), (71, 1), (74, .85), (88, .9), (91, .5), (96, .5), (98, .85), (104, .7),
           (106, .35), (118, .35), (121, .55), (127.6, .9), (129, .5), (136, .5), (138, .85), (144, .95), (151, 1),
           (155, .7), (158, 1), (161, .55), (166, .6), (168, 1), (170.5, 1), (172, .45), (TOTAL, .4)])

# ── viento que aúlla por las rendijas ──
for ch, pan in ((0, -1), (1, 1)):
    noise = rng.standard_normal(N)
    base = bp(noise, 120, 700)
    gust = 0.45 + 0.55 * slow(0.45)
    howl = np.zeros(N)
    fc = 330 + 520 * slow(0.22)
    BL = 2048
    zi = np.zeros(2)
    for i in range(0, N, BL):
        f = fc[i]; r = 0.992
        a = [1, -2 * r * np.cos(2 * np.pi * f / SR), r * r]
        howl[i:i + BL], zi = lfilter([1 - r], a, noise[i:i + BL], zi=zi)
    howl = norm(howl, 1) * slow(0.35) ** 1.5
    w = norm(base, 0.022) * gust + howl * 0.022 * np.clip((S - 0.3) / 0.7, 0, 1)
    out[:, ch] += (w * (0.75 + 0.6 * S)).astype(np.float32)

# ── moscas encerradas en un frasco ──
flies = np.zeros((N, 2), np.float32)
for k in range(9):
    f0 = 165 + rng.random() * 110
    f = f0 * (1 + (slow(9) - 0.5) * 0.16 + (slow(0.8) - 0.5) * 0.22)
    ph = np.cumsum(f) / SR
    saw = 2 * (ph % 1) - 1
    buzz = saw * (0.55 + 0.45 * np.sin(2 * np.pi * np.cumsum(28 + 20 * slow(3)) / SR))
    near = slow(1.3 + rng.random()) ** 3           # la mosca se acerca y se aleja
    hit = (slow(7) > 0.86) * 0.5                   # choques contra el vidrio
    buzz = buzz * (0.12 + near + hit * near)
    pan = np.clip((slow(0.9) - 0.5) * 2.2, -1, 1)
    flies[:, 0] += (buzz * np.sqrt((1 - pan) / 2)).astype(np.float32)
    flies[:, 1] += (buzz * np.sqrt((1 + pan) / 2)).astype(np.float32)
D = int(0.0027 * SR)
for ch in (0, 1):
    x = bp(flies[:, ch], 180, 2600)
    a = np.zeros(D + 1); a[0] = 1; a[D] = -0.55       # resonancia de recipiente cerrado
    x = lfilter([1], a, x)
    out[:, ch] += (norm(x, 0.017) * (0.7 + 1.1 * S)).astype(np.float32)

# ── ranas y grillos de noche, olas y pájaros de día ──
NIGHT = curve([(0, 1), (15, 1), (15.4, 0), (29, 0), (29.3, 1), (33.6, 1), (34, 0), (42, 0), (42.3, 1), (89, 1), (89.6, .1),
               (120.4, .1), (120.8, 1), (171, 1), (TOTAL, .8)])
cr = np.sin(2 * np.pi * 4300 * T) * (np.sin(2 * np.pi * 17 * T) > 0.2) * ((T * 1.7) % 1 < 0.45)
add((cr * NIGHT).astype(np.float32), 0, 0.0045, 0.5)
def frog(f):
    t = np.arange(int(.16 * SR)) / SR
    return np.sin(2 * np.pi * f * t + 3 * np.sin(2 * np.pi * 55 * t)) * np.sin(np.pi * t / .16) ** 2
t = 0.6
while t < TOTAL:
    if NIGHT[int(t * SR)] > 0.5:
        f = rng.choice([420, 560, 690])
        for j in range(int(rng.integers(1, 4))):
            add(frog(f), t + j * 0.21, 0.014, rng.uniform(-.8, .8))
    t += rng.uniform(0.5, 1.8)
lap = norm(bp(rng.standard_normal(N), 300, 1800), 0.012) * slow(0.7) ** 2
add((lap * (1 - NIGHT * 0.5)).astype(np.float32), 0, 1.0, -0.2)
def chirp():
    t = np.arange(int(.09 * SR)) / SR
    return np.sin(2 * np.pi * (2600 * t + 9000 * t * t)) * np.sin(np.pi * t / .09) ** 2
for t0 in [15.6, 18.9, 23.7, 26.9, 34.2, 37.6, 105.6, 109.3, 113.2]:
    for j in range(3):
        add(chirp(), t0 + j * 0.13, 0.016, rng.uniform(-.9, .9))

# ── marimba de chonta (tema del pueblo) ──
def marimba(f, dur=0.9):
    t = np.arange(int(dur * SR)) / SR
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 5) + 0.28 * np.sin(2 * np.pi * f * 3.9 * t) * np.exp(-t * 16) + 0.1 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t * 40)
    return x * np.minimum(1, t * 400)
NOTE = lambda n: 220 * 2 ** (n / 12)
RIFF = [3, 7, 10, 7, 12, 10, 7, 5, 3, 7, 8, 7, 5, 2, 3, None]
def play_marimba(a, b, gain):
    k, t = 0, a
    while t < b:
        n = RIFF[k % len(RIFF)]
        if n is not None:
            add(marimba(NOTE(n)), t, gain, 0.25)
            if k % 4 == 0: add(marimba(NOTE(n - 12), 1.2), t, gain * 0.8, -0.25)
        t += 0.27; k += 1
play_marimba(15.3, 27.4, 0.036)
play_marimba(33.9, 37.6, 0.028)
play_marimba(171.3, TOTAL - 1.0, 0.05)

# ── tambores: bombo y cununo ──
def bombo(f=68):
    t = np.arange(int(.7 * SR)) / SR
    x = np.sin(2 * np.pi * (f * t + 28 * (1 - np.exp(-t * 30)) / 30)) * np.exp(-t * 7)
    x += lp(rng.standard_normal(len(t)), 900) * np.exp(-t * 45) * 0.7
    return x * np.minimum(1, t * 600)
def cununo(f=190):
    t = np.arange(int(.25 * SR)) / SR
    return (np.sin(2 * np.pi * f * t) * np.exp(-t * 18) + bp(rng.standard_normal(len(t)), 600, 3000) * np.exp(-t * 60) * 0.6) * np.minimum(1, t * 900)
BEAT = 0.29
def drums(a, b, gain):
    k, t = 0, a
    while t < b:
        step = k % 8
        if step in (0, 3, 6): add(bombo(), t, gain * (1.0 if step == 0 else 0.7), -0.15)
        if step != 0: add(cununo(190 if step % 2 else 245), t + 0.01, gain * 0.45, 0.35)
        if step in (2, 7): add(cununo(150), t + BEAT / 2, gain * 0.35, -0.45)
        t += BEAT; k += 1
drums(115.9, 119.8, 0.13)
drums(120.7, 127.7, 0.15)
drums(129.2, 136.9, 0.065)
add(bombo(55), 116.0, 0.3)

# ── arrullo de Rosaura (tarareo) ──
def hum(n, dur):
    t = np.arange(int(dur * SR)) / SR
    f = NOTE(n) * (1 + 0.012 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t * 2))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph)
    return x * np.minimum(1, t * 7) * np.minimum(1, (dur - t) * 4)
t = 131.2
for n, d in [(10, .7), (7, .7), (8, .5), (7, .5), (3, 1.1), (5, .7), (7, .7), (5, .5), (2, .5), (3, 1.3)]:
    add(hum(n, d), t, 0.04, 0.2)
    add(hum(n, d), t + 0.13, 0.014, -0.6)
    t += d

# ── sustos ──
def boom(f=46, dur=2.2):
    t = np.arange(int(dur * SR)) / SR
    return (np.sin(2 * np.pi * (f * t + 30 * (1 - np.exp(-t * 6)) / 6)) * np.exp(-t * 2.2) + lp(rng.standard_normal(len(t)), 250) * np.exp(-t * 6) * 0.8) * np.minimum(1, t * 300)
def shriek(f0, f1, dur, rough=60):
    t = np.arange(int(dur * SR)) / SR
    f = np.linspace(f0, f1, len(t)) * (1 + 0.04 * np.sin(2 * np.pi * 13 * t) + 0.02 * rng.standard_normal(len(t)))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sin(ph) + 0.6 * np.sin(2.01 * ph) + 0.4 * np.sin(2.98 * ph)) * (0.6 + 0.4 * np.sin(2 * np.pi * rough * t))
    x += bp(rng.standard_normal(len(t)), 1500, 6000) * 0.5
    return x * np.minimum(1, t * 30) * np.minimum(1, (dur - t) * 3)
def riser(dur):
    t = np.arange(int(dur * SR)) / SR
    f = 90 * 2 ** (t / dur * 2)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) + np.sin(ph * 1.06) + 0.5 * np.sin(ph * 1.5)) * (t / dur) ** 2

def echo(x, d=0.19, g=0.42, n=5):
    y = np.zeros(len(x) + int(d * n * SR))
    for k in range(n + 1):
        i = int(d * k * SR); y[i:i + len(x)] += x * g ** k
    return y

add(boom(52), 0.05, 0.22)
add(boom(), 12.45, 0.3)
add(riser(2.2), 29.4, 0.03)
add(boom(), 31.35, 0.2)
add(riser(3.0), 67.8, 0.06)
add(boom(40, 3.0), 70.78, 0.55)
add(echo(shriek(520, 1050, 1.1)), 70.8, 0.075)
add(boom(50), 82.9, 0.2)
add(echo(shriek(900, 620, 0.9, 11)), 85.8, 0.035, -0.5)     # la risa bajita
add(boom(), 102.15, 0.28)
add(riser(2.6), 141.4, 0.035)
add(boom(), 143.9, 0.25)
add(boom(), 146.3, 0.2)
add(riser(2.4), 150.2, 0.06)
add(boom(), 151.75, 0.35)
add(echo(shriek(1100, 430, 2.3), 0.27, 0.5), 157.4, 0.085, -0.3)
add(boom(42, 3.0), 157.4, 0.38)
add(riser(2.0), 167.75, 0.06)
add(boom(40, 2.6), 169.75, 0.5)
add(echo(shriek(700, 1250, 0.6)), 169.78, 0.06, 0.2)

# latidos cuando mira los pies
def thump():
    t = np.arange(int(.2 * SR)) / SR
    return np.sin(2 * np.pi * 52 * t) * np.exp(-t * 20) * np.minimum(1, t * 500)
for a, b, p0, p1 in [(62.9, 70.6, 1.0, 0.55), (148.5, 154.8, 0.95, 0.5)]:
    t = a
    while t < b:
        add(thump(), t, 0.22); add(thump(), t + 0.2, 0.15)
        t += p0 + (p1 - p0) * (t - a) / (b - a)

# chapoteos y pasos en el barro
def splash():
    t = np.arange(int(.35 * SR)) / SR
    return bp(rng.standard_normal(len(t)), 700, 5000) * np.exp(-t * 11) * np.minimum(1, t * 200)
for k in range(9):
    add(splash(), 24.4 + k * 0.34, 0.05, rng.uniform(-.6, .6))
def step():
    t = np.arange(int(.12 * SR)) / SR
    return bp(rng.standard_normal(len(t)), 150, 1400) * np.exp(-t * 35)
for a, b in [(7.6, 9.6), (60.9, 61.9), (83.9, 89.0), (138.6, 142.0)]:
    for k, t0 in enumerate(np.arange(a, b, 0.42)):
        add(step(), t0, 0.07, 0.1 if k % 2 else -0.1)

# ── narración encima; el fondo baja un poco mientras habla ──
voice = resample_poly(np.load('data/voice.npy'), SR // 24000, 1)[:N]
voice = np.pad(voice, (0, N - len(voice)))
voice = hp(voice, 70)
loud = np.abs(voice) > 0.02
voice *= 0.105 / np.sqrt(np.mean(voice[loud] ** 2))
env = lp(np.abs(voice), 4)
duck = 1 - 0.3 * np.clip(env / 0.06, 0, 1)
out *= duck[:, None].astype(np.float32)
out += (voice[:, None] * 1.0).astype(np.float32)
fade = curve([(0, 1), (TOTAL - 1.4, 1), (TOTAL, 0)])
out *= fade[:, None]
out = np.tanh(out * 1.25) / 1.25
w = wave.open('data/mix.wav', 'wb')
w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())
w.close()
print('mezcla lista', round(float(np.abs(out).max()), 3))
