# Banda sonora de "La Candileja": narración + viento SECO de terror con las moscas encerradas desde 0:00,
# llamas, llanto de vieja y risas de muchachos, aguacero, río, fiesta de San Juan y cuerdas del Tolima.
# Todo sintetizado aquí, sin música ni efectos ajenos.   uso: python3 audio.py 1|2|3
import sys, json, wave
import numpy as np
from scipy.signal import butter, sosfilt, resample_poly, lfilter

PART = int(sys.argv[1]) if len(sys.argv) > 1 else 1
SR = 48000
TL = json.load(open(f'data/p{PART}.json'))
TOTAL = TL['total']
N = int(TOTAL * SR)
rng = np.random.default_rng(11)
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
    k = int(n / SR * rate) + 3
    return np.interp(np.arange(n) / SR, np.arange(k) / rate, rng.random(k))
def times(d):
    return np.arange(int(d * SR)) / SR
def add(sig, at, gain=1.0, pan=0.0):
    i = int(at * SR)
    if i >= N or i < 0: return
    pan = max(-1.0, min(1.0, float(pan)))
    s = sig[:N - i] * gain
    out[i:i + len(s), 0] += s * np.sqrt((1 - pan) / 2)
    out[i:i + len(s), 1] += s * np.sqrt((1 + pan) / 2)


def band(a, b, ramp=0.8):
    return curve([(0, 0), (max(0.01, a - ramp), 0), (max(0.02, a), 1), (b, 1), (min(TOTAL - 0.001, b + ramp), 0), (TOTAL, 0)])
def chirp(a=2600, b=9000, d=.09):
    t = times(d)
    return np.sin(2 * np.pi * (a * t + b * t * t)) * np.sin(np.pi * t / d) ** 2
# ── cuerdas andinas (tiple y guitarra, pasillo lento) ──
def pluck(f, dur=1.3, g=0.996, bright=4200):
    n = int(dur * SR); period = int(round(SR / f - 0.5))
    exc = np.zeros(n); exc[:period] = lp(rng.uniform(-1, 1, period), bright)
    a = np.zeros(period + 2); a[0] = 1; a[period] = a[period + 1] = -g / 2
    x = lfilter([1], a, exc)
    return x * np.minimum(1, (dur - times(dur)[:n]) * 8)
def midi(m):
    return 440 * 2 ** ((m - 69) / 12)
CHORDS = [(45, [57, 60, 64]), (50, [57, 62, 65]), (52, [56, 59, 64]), (45, [57, 60, 64])]   # la menor
MELODY = [[76, 72, 69, 72, 76, 81], [77, 74, 69, 74, 77, 76], [74, 71, 68, 71, 76, 74], [72, 76, 72, 71, 69, 69]]
def pasillo(a, b, gain, step=0.26):
    t, k = a, 0
    while t < b:
        bar, pos = (k // 6) % 4, k % 6
        root, notes = CHORDS[bar]
        add(pluck(midi(MELODY[bar][pos]), 1.0), t, gain * (1.0 if pos in (0, 3) else 0.7), 0.25)
        if pos == 0: add(pluck(midi(root), 1.4, 0.997, 2600), t, gain * 1.6, -0.3)
        if pos in (2, 4):
            for j, m in enumerate(notes):
                add(pluck(midi(m), 0.4, 0.99, 6000), t + j * 0.012, gain * 0.45, -0.45)
        t += step; k += 1

def swish(d=0.28):
    t = times(d)
    return bp(rng.standard_normal(len(t)), 900, 6000) * np.sin(np.pi * t / d) ** 3
def thud(f=70, d=0.5):
    t = times(d)
    return (np.sin(2 * np.pi * (f * t + 20 * (1 - np.exp(-t * 30)) / 30)) * np.exp(-t * 11) + lp(rng.standard_normal(len(t)), 600) * np.exp(-t * 30) * 0.8) * np.minimum(1, t * 500)
def creak(f, d=0.34):
    t = times(d)
    ff = f * (1 + 0.28 * t / d + 0.05 * slow(40, len(t)))
    ph = np.cumsum(ff) / SR
    x = bp((np.sin(2 * np.pi * ph) > 0.7) * (0.6 + 0.8 * rng.random(len(t))), f * 3, f * 14) * 3
    return x * np.sin(np.pi * t / d) ** 1.4
def knock(f=420):
    t = times(.1)
    return (np.sin(2 * np.pi * f * t) + 0.6 * np.sin(2 * np.pi * f * 2.7 * t)) * np.exp(-t * 55) * np.minimum(1, t * 900)
def splash():
    t = times(1.5)
    return (bp(rng.standard_normal(len(t)), 300, 6000) * np.exp(-t * 3.4) + 1.4 * np.sin(2 * np.pi * (95 * t - 25 * t * t)) * np.exp(-t * 7)) * np.minimum(1, t * 90)
def coin(f=2900):
    t = times(.5)
    return (np.sin(2 * np.pi * f * t) + 0.6 * np.sin(2 * np.pi * f * 1.47 * t) + 0.35 * np.sin(2 * np.pi * f * 2.09 * t)) * np.exp(-t * 9) * np.minimum(1, t * 2000)
def step_(k=1.9):
    t = times(.14)
    x = bp(rng.standard_normal(len(t)), 180 * k, 1500 * k) * np.exp(-t * 55) + 0.6 * np.sin(2 * np.pi * 120 * k * t) * np.exp(-t * 40)
    return x * np.minimum(1, t * 900)
def pasos(a, b, gain, pan=0.0, every=0.52):
    t = a
    while t < b:
        add(step_(rng.uniform(1.7, 2.1)), t, gain, pan); t += every
def bark(k=1.0):
    t = times(.17)
    f = (520 - 1400 * t) * k
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.8 * np.sin(2 * ph) + 0.6 * np.sin(3 * ph) + bp(rng.standard_normal(len(t)), 500, 2500) * 1.1
    return bp(x, 250, 3200) * np.minimum(1, t * 260) * np.exp(-t * 14)
def rooster():
    out_ = []
    for f, d in ((620, .16), (760, .14), (900, .2), (720, .7)):
        t = times(d)
        ph = 2 * np.pi * np.cumsum(f * (1 + 0.03 * np.sin(2 * np.pi * 30 * t))) / SR
        out_.append((np.sin(ph) + 0.6 * np.sin(2 * ph) + 0.4 * np.sin(3 * ph)) * np.sin(np.pi * t / d) ** 0.4)
    return np.concatenate(out_)
# ── sustos (solo donde hay suspenso) ──
def boom(f=46, dur=2.2):
    t = times(dur)
    return (np.sin(2 * np.pi * (f * t + 30 * (1 - np.exp(-t * 6)) / 6)) * np.exp(-t * 2.2) + lp(rng.standard_normal(len(t)), 250) * np.exp(-t * 6) * 0.8) * np.minimum(1, t * 300)
def shriek(f0, f1, dur, rough=60):
    t = times(dur)
    f = np.linspace(f0, f1, len(t)) * (1 + 0.04 * np.sin(2 * np.pi * 13 * t) + 0.02 * rng.standard_normal(len(t)))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sin(ph) + 0.6 * np.sin(2.01 * ph) + 0.4 * np.sin(2.98 * ph)) * (0.6 + 0.4 * np.sin(2 * np.pi * rough * t))
    x += bp(rng.standard_normal(len(t)), 1500, 6000) * 0.5
    return x * np.minimum(1, t * 30) * np.minimum(1, (dur - t) * 3)
def echo(x, d=0.25, g=0.5, n=5):
    y = np.zeros(len(x) + int(d * n * SR))
    for k in range(n + 1):
        i = int(d * k * SR); y[i:i + len(x)] += x * g ** k
    return y
def riser(dur):
    t = times(dur)
    f = 90 * 2 ** (t / dur * 2)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) + np.sin(ph * 1.06) + 0.5 * np.sin(ph * 1.5)) * (t / dur) ** 2

def thump():
    t = times(.2)
    return np.sin(2 * np.pi * 52 * t) * np.exp(-t * 20) * np.minimum(1, t * 500)
def latidos(a, b, p0, p1, g=0.2):
    t = a
    while t < b:
        add(thump(), t, g); add(thump(), t + 0.2, g * 0.65)
        t += p0 + (p1 - p0) * (t - a) / (b - a)

# ── la Candileja: llanto de vieja y risas de muchachos (síntesis por formantes) ──
def voz(f, formants, breath=0.25):
    ph = np.cumsum(f) / SR
    src = (2 * (ph % 1) - 1) * 0.6 + np.maximum(0, np.sin(2 * np.pi * ph)) ** 3 + breath * rng.standard_normal(len(f))
    return sum(g * bp(src, fc * 0.82, fc * 1.18) for fc, g in formants)
def llanto(d=2.2, base=420):
    t = times(d)
    f = base * (1 + 0.28 * np.sin(np.pi * np.minimum(1, t / d * 1.3)) - 0.18 * (t / d) ** 2) * (1 + 0.035 * np.sin(2 * np.pi * 6.2 * t) + 0.008 * rng.standard_normal(len(t)))
    sob = 0.55 + 0.45 * np.clip(np.sin(2 * np.pi * 2.6 * t) * 2.2, -1, 1)
    x = voz(f, [(520, 1.0), (940, 0.8), (2600, 0.25)], 0.12)
    return x * sob * np.minimum(1, t * 8) * np.minimum(1, (d - t) * 2.4)
def risa(base=520, n=7, pace=0.15):
    out_ = np.zeros(int((n * pace + 0.3) * SR))
    for k in range(n):
        d = pace * 0.8; t = times(d)
        f = base * (1.12 - 0.035 * k) * (1 - 0.25 * t / d)
        x = voz(f, [(820, 1.0), (1300, 0.9), (2800, 0.35)], 0.55) * np.sin(np.pi * t / d) ** 0.8
        i = int(k * pace * SR); out_[i:i + len(x)] += x * (1 - 0.06 * k)
    return out_
def candileja(t0, g=1.0, cry=True, laugh=True, pan=0.0, fondo=True):
    if cry: add(echo(llanto(), 0.23, 0.42, 5), t0, 0.05 * g, pan)
    if laugh:
        add(echo(risa(560, 7, 0.15), 0.19, 0.38, 4), t0 + 0.55, 0.032 * g, pan - 0.6)
        add(echo(risa(440, 6, 0.17), 0.21, 0.38, 4), t0 + 0.72, 0.032 * g, pan + 0.6)
def whoosh(d=1.2):
    t = times(d)
    return bp(rng.standard_normal(len(t)), 150, 1800) * np.sin(np.pi * t / d) ** 2
def fuego(env_):
    for ch in (0, 1):
        roar = norm(bp(rng.standard_normal(N), 90, 620), 0.02) * (0.55 + 0.9 * slow(7) ** 1.5)
        imp = (rng.random(N) < 0.0009) * rng.standard_normal(N)
        crack = norm(hp(lfilter([1], [1, -0.93], imp), 1500), 0.014)
        out[:, ch] += ((roar + crack) * env_).astype(np.float32)
def aguacero(env_):
    for ch in (0, 1):
        drops = (rng.random(N) < 0.004) * rng.standard_normal(N)
        hiss = norm(bp(rng.standard_normal(N), 1400, 8000), 0.022) + norm(bp(lfilter([1], [1, -0.97], drops), 900, 6000), 0.014)
        out[:, ch] += (hiss * env_).astype(np.float32)
def rio(env_):
    for ch in (0, 1):
        flow = norm(bp(rng.standard_normal(N), 180, 1300), 0.02) * (0.5 + slow(3.1) * 0.6 + slow(11) * 0.4)
        out[:, ch] += (flow * env_).astype(np.float32)
def grillos(night):
    cr = np.sin(2 * np.pi * 4300 * T) * (np.sin(2 * np.pi * 17 * T) > 0.2) * ((T * 1.7) % 1 < 0.45)
    add((cr * night).astype(np.float32), 0, 0.0055, 0.5)
    fr = np.sin(2 * np.pi * (760 * T + 0.6 * np.sin(2 * np.pi * 34 * T))) * np.clip(np.sin(2 * np.pi * 0.9 * T) * 3 - 1.6, 0, 1)
    add((fr * night).astype(np.float32), 0, 0.006, -0.55)
def pajaros(ts):
    for t0 in ts:
        for j in range(3):
            add(chirp(2600 + rng.random() * 900), t0 + j * 0.13, 0.012, rng.uniform(-.9, .9))
def olla_rota(t0, g=0.2):
    add(thud(120, 0.3), t0, g * 0.6, -0.2)
    t = times(.5)
    add(bp(rng.standard_normal(len(t)), 900, 7000) * np.exp(-t * 14) * np.minimum(1, t * 900), t0, g, -0.2)
    for k in range(9):
        add(coin(1100 + rng.random() * 1700)[:int(.12 * SR)], t0 + 0.02 + rng.random() * 0.45, g * 0.18, rng.uniform(-.6, .4))
def gallina(t0, g=0.03, pan=0.0):
    t = times(.11)
    f = 620 - 900 * t
    x = voz(f, [(900, 1.0), (1800, 0.7)], 0.3) * np.sin(np.pi * t / .11) ** 1.5
    for k in range(3): add(x, t0 + k * 0.17 + rng.random() * 0.04, g, pan)
def cuac():
    pass
def tambora(a, b, g=0.09):
    t, k = a, 0
    pat = [1.0, 0, 0.45, 0.8, 0, 0.55]
    while t < b:
        v = pat[k % 6]
        if v: add(thud(95 if k % 6 == 0 else 150, 0.35), t, g * v, -0.15)
        if k % 6 in (2, 5):
            add(bp(rng.standard_normal(int(.06 * SR)), 1200, 6000) * np.exp(-times(.06) * 60), t, g * 0.5, 0.4)
        t += 0.17; k += 1
def fiesta(a, b, g=1.0):
    mel = [72, 76, 79, 76, 77, 81, 79, 76, 74, 77, 79, 74, 76, 72, 76, 79, 84, 79]
    t, k = a, 0
    while t < b:
        add(pluck(midi(mel[k % len(mel)]), 0.5, 0.994, 6000), t, 0.03 * g, 0.3)
        if k % 6 == 0:
            for j, m in enumerate([55, 60, 64] if (k // 6) % 2 == 0 else [55, 59, 62]):
                add(pluck(midi(m), 0.6, 0.995, 3500), t + j * 0.014, 0.022 * g, -0.4)
        t += 0.17; k += 1
    tambora(a, b, 0.085 * g)
    murmullo(a, b, 0.012 * g)
    for t0 in np.arange(a + 0.7, b - 0.4, 2.3):
        t = times(.6); f = 520 + 380 * np.sin(np.pi * t / .6)
        add(voz(f, [(800, 1.0), (1400, 0.7)], 0.3) * np.sin(np.pi * t / .6), t0, 0.012 * g, rng.uniform(-.7, .7))
def murmullo(a, b, g):
    m = band(a, b, 0.5)
    for ch in (0, 1):
        x = bp(rng.standard_normal(N), 260, 900) * (slow(5.5) ** 2 + 0.2)
        out[:, ch] += (norm(x, g) * m).astype(np.float32)

# =================== parte 1 ===================
def suspenso_1():
    return curve([(0, .95), (9, 1), (14.4, 1), (15.2, .3), (20, .35), (21, .85), (23.2, .8), (24, .15), (44.3, .2), (45.2, .95), (51.6, .95),
                  (52.5, .7), (58.5, .65), (60.5, .4), (71.5, .4), (73, .25), (82.5, .3), (84, .55), (95, .5), (105, .75), (113.5, .8), (115.5, .45),
                  (123, .55), (124.5, .95), (127.5, .5), (134, .6), (137, .95), (141, .75), (144.6, .35), (149, .65), (155, .75), (157, 1), (168, .9), (171.5, 1), (173, .65), (TOTAL, .6)])
def eventos_1():
    grillos(curve([(0, .7), (14.3, .7), (14.8, .3), (20.4, .4), (20.8, .7), (23.4, .6), (23.8, 0), (101, 0), (102, 1), (114.8, .9), (115.4, 0), (144, 0), (144.8, .7), (156, .8), (158, .15), (160.5, .1), (161, .6), (TOTAL, .7)]))
    fuego(curve([(0, .35), (3.4, .6), (6, 1), (9, .7), (11.6, .8), (12.5, 1.5), (14.3, 1.2), (14.8, 0), (20.4, 0), (21, 1.1), (23.3, .8), (23.8, 0), (34.4, 0), (35, .22), (44.6, .22), (45, 0),
                 (101.6, 0), (102.2, .28), (114.8, .28), (115.3, 0), (144, 0), (144.8, .5), (156, .55), (158.2, .15), (160.8, .4), (164.5, .7), (166.4, 1.6), (168.3, .9), (169.3, .2), (170.6, 1.1), (172, .8), (TOTAL, .5)]))
    rio(np.maximum.reduce([band(9.2, 14.2) * 0.6, band(15, 23.2) * 0.8, band(24, 29) * 0.7, band(45, 59) * 1.0]))
    aguacero(band(45.0, 51.2, 1.2))
    pajaros([24.2, 27.8, 31.0, 36.4, 40.5, 52.6, 55.9, 74.0, 84.2, 92.6, 96.8, 116.0, 120.6, 128.4, 132.6])
    # las llamas
    candileja(4.9, 0.9); add(whoosh(1.6), 3.5, 0.09, -0.4)
    candileja(12.5, 1.2); candileja(20.9, 0.7, laugh=False); add(whoosh(1.5), 20.6, 0.1, 0.4)
    candileja(169.5, 1.15); candileja(174.2, 0.55, cry=False)
    # cuerdas del Tolima en los días tranquilos
    pasillo(23.9, 34.4, 0.024, 0.25); pasillo(34.9, 44.2, 0.018, 0.27); pasillo(72.6, 76.0, 0.015, 0.27); pasillo(172.4, 177.0, 0.016, 0.3)
    # aguacero y ahogado
    for t0, g in ((46.1, .3), (47.85, .45)):
        add(boom(36, 3.0), t0, g); add(lp(rng.standard_normal(int(2.5 * SR)), 180) * np.exp(-times(2.5) * 1.3), t0, g * 0.7)
    add(splash(), 48.0, 0.2, 0.2); add(splash(), 49.1, 0.09, 0.3); latidos(46.6, 49.2, 0.7, 0.42)
    add(rooster(), 51.9, 0.02, 0.55); add(splash(), 53.3, 0.025, -0.2)
    # la tumba
    add(echo(llanto(2.6, 300), 0.3, 0.4, 4), 62.0, 0.012, -0.5)
    # ollas, perro, gallinas, empujón, vecino
    add(swish(0.3), 77.15, 0.09, -0.3); olla_rota(77.45, 0.22); add(echo(risa(600, 4, 0.14), 0.15, 0.3, 2), 78.3, 0.02, 0.3)
    for t0 in (85.05, 85.35, 86.15, 86.45): add(bark(1.0 if t0 < 86 else 1.3), t0, 0.06, -0.4)
    add(swish(0.3), 85.45, 0.1, -0.2); add(thud(140, 0.2), 85.85, 0.1, -0.4)
    for t0 in (86.7, 87.1, 87.6, 88.0): gallina(t0, 0.035, rng.uniform(-.6, .6))
    add(swish(0.25), 88.05, 0.1); add(thud(75), 88.75, 0.2, 0.2)
    add(step_(1.6), 90.6, 0.06, 0.4); pasos(90.0, 91.6, 0.05, 0.4, 0.36)
    # ventas
    for t0 in (95.6, 95.75): add(coin(2900 + rng.random() * 500), t0, 0.03, rng.uniform(-.4, .4))
    pasos(96.2, 99.2, 0.035, 0.2, 0.45); pasos(97.5, 100.6, 0.045, -0.1, 0.38); add(knock(260), 97.4, 0.09)
    # rebozo
    add(echo(llanto(2.4, 340), 0.3, 0.35, 3), 111.3, 0.014, 0.15); latidos(111.8, 114.4, 1.0, 0.85, 0.12)
    # don Isidro y la puerta
    pasos(115.3, 118.5, 0.045, 0.35, 0.5)
    add(creak(140, 0.45), 124.3, 0.06); add(thud(65, 0.6), 124.82, 0.42); add(knock(180), 124.82, 0.2); add(boom(44, 2.0), 124.85, 0.22)
    # la tienda
    pasos(127.4, 130.6, 0.045, 0.0, 0.42); murmullo(130.7, 136.2, 0.012)
    for t0 in (131.3, 132.4, 133.6): add(coin(1700 + rng.random() * 300), t0, 0.018, rng.uniform(-.3, .5))
    add(echo(risa(330, 6, 0.16), 0.15, 0.25, 2), 131.6, 0.02, 0.3)
    add(boom(40, 2.6), 136.7, 0.42); add(thud(60), 136.7, 0.2); latidos(137.2, 144.0, 0.85, 1.05)
    # San Juan
    fiesta(144.7, 149.0, 1.0); fiesta(149.0, 155.8, 0.42)
    # el freno
    for k in range(10): add(coin(1500 + rng.random() * 1500)[:int(.2 * SR)], 157.1 + k * 0.17 + rng.random() * 0.1, 0.02 * (1 - k * 0.06), rng.uniform(-.3, .3))
    add(boom(42, 2.6), 157.55, 0.34)
    latidos(158.2, 160.7, 0.95, 0.8, 0.26); latidos(161.2, 166.0, 0.85, 0.4, 0.24)
    add(riser(2.6), 163.5, 0.06)
    add(boom(36, 3.4), 166.15, 0.55); add(whoosh(1.8), 165.9, 0.2); add(echo(shriek(380, 1250, 1.5, 38)), 166.2, 0.05)
    add(riser(1.5), 168.0, 0.055); add(boom(38, 2.8), 169.5, 0.5); add(whoosh(1.4), 169.2, 0.14)
    # gancho
    add(riser(1.6), 10.95, 0.045); add(boom(40, 2.4), 12.55, 0.45); add(echo(shriek(900, 520, 0.8)), 12.57, 0.03, 0.3); add(whoosh(1.4), 12.3, 0.16)
    latidos(9.4, 12.4, 0.8, 0.45)

# =================== parte 2 ===================
def tos(t0, g=0.06, pan=0.0):
    for k in range(3):
        t = times(.17)
        add(bp(rng.standard_normal(len(t)), 260, 2200) * np.exp(-t * 20) * np.minimum(1, t * 220), t0 + k * 0.25, g * (1 - 0.22 * k), pan)
def vidrio(t0, g=0.16):
    t = times(.6)
    add(bp(rng.standard_normal(len(t)), 2400, 9500) * np.exp(-t * 11) * np.minimum(1, t * 900), t0, g, 0.3)
    for k in range(10): add(coin(2400 + rng.random() * 2600)[:int(.1 * SR)], t0 + rng.random() * 0.35, g * 0.16, rng.uniform(-.2, .7))
def derrumbe(t0):
    add(boom(34, 3.6), t0, 0.6); add(boom(52, 2.0), t0 + 0.28, 0.3)
    for k in range(14):
        add(thud(60 + rng.random() * 120, 0.4), t0 + rng.random() * 0.9, 0.09 + rng.random() * 0.09, rng.uniform(-.6, .6))
    t = times(3.2)
    add(lp(rng.standard_normal(len(t)), 900) * np.exp(-t * 1.3) * np.minimum(1, t * 30), t0, 0.22)
    add(hp(lfilter([1], [1, -0.9], (rng.random(len(t)) < 0.006) * rng.standard_normal(len(t))), 1200) * np.exp(-t * 0.9), t0 + 0.1, 0.09)
def campana(t0, m, g=0.02, pan=0.0):
    add(echo(pluck(midi(m), 1.6, 0.998, 9000), 0.21, 0.42, 4), t0, g, pan)
def coro(a, b, g):
    env_ = band(a, b, 2.2)
    for ch, det in ((0, 0.998), (1, 1.003)):
        x = sum(w * np.sin(2 * np.pi * midi(m) * det * T + 0.35 * np.sin(2 * np.pi * 4.7 * T + m)) for m, w in ((53, .7), (60, 1), (65, .8), (69, .75), (72, .5), (77, .3)))
        x *= 0.82 + 0.18 * np.sin(2 * np.pi * 0.23 * T + ch * 2)
        out[:, ch] += (x * env_ * g).astype(np.float32)

def suspenso_2():
    return curve([(0, .8), (3.2, .75), (3.6, .3), (6.1, .35), (6.6, .7), (9.4, 1), (11.8, .7), (16, .85), (20.3, 1), (23, .55), (26.3, .95), (30, .75), (36.3, .5),
                  (37, .15), (43.8, .2), (44.8, .8), (49.4, 1), (56, .95), (66, 1), (72, .95), (80.6, 1), (82.8, .8), (83.8, .25), (92, .3), (95, .5), (101, .5),
                  (102.6, .12), (108, .15), (110, .4), (117.6, .55), (119.6, .9), (126, .6), (129, .8), (134, .75), (140.2, .95), (145, .75), (150.7, .85),
                  (154, 1), (156, .75), (161.2, .45), (164.4, .85), (166, .55), (168.4, .95), (171.5, 1), (173.5, .7), (TOTAL, .6)])

def eventos_2():
    grillos(curve([(0, .8), (3.2, .8), (3.6, 0), (6.1, 0), (6.5, .8), (20, .5), (20.5, .1), (23, .6), (36.3, .5), (36.6, 0), (39.3, .4), (49.4, .3), (50.4, 0),
                   (101, 0), (119, 0), (120.5, .7), (140, .7), (154, .3), (155, .7), (161, .5), (166, .9), (168.2, .9), (168.6, 0), (TOTAL, 0)]))
    fuego(curve([(0, .45), (3.3, .45), (3.5, 0), (6.1, 0), (6.5, .45), (36, .3), (36.6, 0), (39.3, .25), (49.3, .2), (50.4, 1.3), (53.2, 1.0), (53.6, 1.7), (56.4, 1.6),
                 (58.5, 1.25), (68, 1.1), (72.4, 1.2), (74.2, .8), (77.5, 1.0), (80.6, 1.7), (82.5, 1.1), (83.6, .5), (87, .25), (95, .12), (101, 0),
                 (119.4, 0), (121, .8), (126, .9), (140, .9), (155, .8), (161, .2), (162, 0), (170, 0), (171.4, 1.3), (173, .9), (TOTAL, .55)]))
    rio(np.maximum.reduce([band(36.8, 39.0) * 0.9, band(92.2, 94.4) * 0.8, band(127, 140) * 0.75, band(144.6, 155) * 0.7, band(166.5, 170) * 0.6]))
    pajaros([3.8, 4.9, 37.0, 38.2, 84.3, 86.6, 88.4, 92.4, 93.6, 97.6])
    # el patio: la olla del horno, las burlas y el recuerdo
    latidos(8.0, 11.4, 0.95, 0.6, 0.22); add(boom(40, 2.6), 9.35, 0.45)
    add(echo(risa(300, 6, 0.15), 0.14, 0.25, 2), 3.75, 0.03, -0.4); add(echo(risa(360, 5, 0.16), 0.14, 0.25, 2), 5.35, 0.038, 0.4)
    pasos(3.5, 5.6, 0.05, 0.1, 0.44); add(swish(0.3), 5.3, 0.08, -0.2)
    # el freno
    for k in range(9): add(coin(1500 + rng.random() * 1500)[:int(.2 * SR)], 12.55 + k * 0.19 + rng.random() * 0.08, 0.022 * (1 - k * 0.06), rng.uniform(-.3, .3))
    add(creak(95, 0.5), 13.4, 0.03)
    latidos(14.4, 20.0, 1.05, 0.55, 0.24); add(riser(2.2), 18.0, 0.06)
    add(boom(38, 3.0), 20.31, 0.55); add(whoosh(1.6), 20.1, 0.16); add(echo(llanto(1.6, 300), 0.3, 0.35, 3), 20.8, 0.009, 0.2)
    # las ollas
    for t0, g in ((26.45, .24), (27.4, .26), (28.25, .3)):
        add(swish(0.3), t0 - 0.3, 0.1, -0.2); olla_rota(t0, g)
    add(boom(44, 2.0), 28.3, 0.2); pasos(29.0, 31.6, 0.055, 0.3, 0.38)
    for k in range(6): add(coin(900 + rng.random() * 900)[:int(.14 * SR)], 29.1 + k * 0.33, 0.03, rng.uniform(-.5, .5))
    # el rebozo
    add(swish(0.45), 33.15, 0.16, 0.2); add(swish(0.35), 34.3, 0.12, -0.2); add(thud(90, 0.3), 34.75, 0.09)
    add(echo(risa(380, 4, 0.17), 0.15, 0.25, 2), 35.1, 0.022, 0.4)
    pasillo(36.9, 44.3, 0.022, 0.3)
    add(echo(llanto(1.9, 330), 0.28, 0.35, 3), 42.6, 0.012, -0.2)
    # forcejeo y lámpara
    pasos(44.9, 48.6, 0.07, 0.0, 0.27)
    for t0 in (45.3, 46.2, 47.3, 47.9): add(thud(110, 0.3), t0, 0.08, rng.uniform(-.4, .4)); add(swish(0.25), t0 + 0.2, 0.08, rng.uniform(-.4, .4))
    add(creak(160, 0.4), 48.5, 0.08); vidrio(49.45, 0.18); add(thud(70, 0.5), 49.45, 0.2); add(whoosh(1.8), 49.6, 0.22)
    latidos(50.0, 53.0, 0.6, 0.4, 0.22); add(riser(2.6), 50.8, 0.07)
    add(whoosh(2.2), 53.0, 0.3); add(boom(36, 3.4), 53.45, 0.55)
    # el incendio
    for t0, g in ((56.8, .08), (57.9, .07), (58.7, .05)): tos(t0, g, -0.1)
    for t0 in (60.4, 61.0, 61.4, 62.3, 62.7, 63.6, 63.9, 64.7, 65.0, 65.6):
        add(thud(85, 0.3), t0, 0.14, -0.3); add(knock(150), t0, 0.08, -0.3)
    add(creak(120, 0.6), 65.1, 0.1); latidos(59.5, 68.0, 0.85, 0.55, 0.24); add(boom(40, 2.4), 65.45, 0.35)
    murmullo(68.3, 72.4, 0.02); pasos(68.3, 69.4, 0.07, 0.4, 0.22)
    add(whoosh(1.4), 71.5, 0.2); pasos(72.1, 74.2, 0.05, -0.1, 0.33)
    pasillo(74.3, 79.4, 0.014, 0.36)
    for t0 in (75.4, 77.6, 79.2): add(creak(70 + rng.random() * 40, 0.8), t0, 0.09, rng.uniform(-.5, .5))
    add(riser(2.4), 78.2, 0.09); derrumbe(80.75)
    # amanecer
    add(rooster(), 83.5, 0.016, 0.6); pasillo(84.0, 91.6, 0.02, 0.34)
    add(echo(llanto(1.8, 260), 0.3, 0.3, 3), 88.2, 0.008, -0.3)
    # las tres luces
    for k, m in enumerate((81, 84, 88)): campana(95.0 + k * 0.38, m, 0.022, -0.4 + k * 0.4)
    for k in range(12): campana(97.2 + k * 0.24, (81, 84, 88, 93)[k % 4], 0.012, np.sin(k * 0.9))
    add(boom(44, 2.0), 99.9, 0.14)
    # las puertas del cielo
    coro(102.6, 117.6, 0.0042)
    for t0, m in ((103.0, 77), (104.9, 81), (106.5, 84), (110.6, 81), (113.0, 77)): campana(t0, m, 0.016, rng.uniform(-.5, .5))
    add(creak(75, 1.2), 107.3, 0.035); add(whoosh(2.0), 107.3, 0.07)
    add(boom(42, 3.0), 108.95, 0.3); add(boom(40, 3.2), 117.65, 0.45); add(whoosh(1.6), 117.4, 0.14)
    # cae hecha candela
    add(riser(2.0), 117.9, 0.07); add(whoosh(2.6), 119.7, 0.28); add(echo(shriek(700, 240, 1.8, 24), 0.25, 0.4, 4), 119.75, 0.028)
    candileja(121.1, 1.1); add(boom(38, 2.8), 121.9, 0.35)
    # el playón
    candileja(127.4, 0.8); candileja(130.9, 1.0); candileja(133.3, 1.15, laugh=False); candileja(135.7, 1.2, cry=False)
    add(whoosh(1.6), 137.3, 0.12, -0.5); add(whoosh(1.6), 138.2, 0.12, 0.5)
    # borrachos, hijos y testigos
    pasos(140.2, 142.2, 0.07, -0.2, 0.34); latidos(140.3, 144.0, 0.6, 0.42, 0.24); add(whoosh(1.5), 140.8, 0.18, 0.3)
    add(vidrio_sordo(), 141.6, 0.05, 0.2)
    candileja(142.9, 0.85); add(boom(40, 2.4), 143.6, 0.35)
    candileja(147.3, 1.15); add(boom(44, 2.2), 147.65, 0.3)
    add(whoosh(1.5), 151.6, 0.18); candileja(151.8, 0.9, cry=False)
    latidos(152.6, 155.0, 0.6, 0.35, 0.24); add(riser(1.8), 152.9, 0.075); add(whoosh(1.4), 153.9, 0.24); add(boom(38, 2.6), 154.45, 0.45)
    candileja(156.7, 0.5, pan=-0.5); add(creak(130, 0.4), 158.2, 0.05, 0.3); add(thud(70, 0.5), 158.75, 0.16, 0.3)
    candileja(159.6, 0.35, pan=0.5)
    # Nicanor
    add(swish(0.35), 164.45, 0.14, -0.1); add(boom(46, 2.0), 164.75, 0.28)
    add(echo(llanto(1.1, 440), 0.2, 0.25, 2), 165.1, 0.01, -0.3)
    pasos(166.1, 169.2, 0.06, 0.1, 0.52); add(step_(1.5), 169.3, 0.05)
    latidos(168.5, 171.4, 0.8, 0.4, 0.26); add(riser(1.8), 168.4, 0.065)
    candileja(170.25, 1.3, laugh=False); add(boom(36, 3.4), 171.2, 0.55); add(whoosh(1.8), 170.9, 0.22)
    add(echo(shriek(380, 1150, 1.4, 38)), 171.3, 0.04)
    candileja(172.6, 1.0, cry=False); candileja(175.0, 0.6, cry=False)
    pasillo(173.6, 177.0, 0.014, 0.3)

def vidrio_sordo():
    t = times(.5)
    return (np.sin(2 * np.pi * 1900 * t) + 0.7 * np.sin(2 * np.pi * 2750 * t)) * np.exp(-t * 16) * np.minimum(1, t * 900) + bp(rng.standard_normal(len(t)), 2000, 8000) * np.exp(-t * 25)

# =================== parte 3 ===================
def W(i, w, n=0):
    l = [x for x in TL['words'][str(i)] if ''.join(ch for ch in x['w'].lower() if ch.isalpha()) == w]
    return l[n]['s']
def SEG(i): return TL['segs'][i - 1]['start']
def FIN(i): return TL['segs'][i - 1]['end']
def fosforo(t0):
    t = times(.5)
    add(hp(rng.standard_normal(len(t)), 2500) * (np.exp(-t * 30) + 0.25 * np.exp(-t * 5)) * np.minimum(1, t * 600), t0, 0.05, -0.2)
def portazo(t0):
    add(thud(62, 0.7), t0, 0.45, 0.2); add(knock(160), t0, 0.22, 0.2); add(knock(240), t0 + 0.09, 0.09, 0.2); add(boom(46, 2.0), t0 + 0.02, 0.2)

def suspenso_3():
    return curve([(0, .9), (W(1, 'todo'), .8), (W(1, 'error'), 1), (SEG(2), .25), (W(2, 'madre'), .2), (SEG(3), .4), (W(3, 'no'), .7), (W(3, 'empujó'), .9),
                  (SEG(4), .35), (SEG(5), .3), (W(5, 'entonces'), .6), (SEG(6), .65), (W(6, 'quieta'), .5), (W(6, 'salto'), 1), (FIN(7), .95), (W(9, 'corrió'), 1),
                  (FIN(10), 1), (SEG(11), .8), (SEG(12), .55), (SEG(13), .3), (W(13, 'reírse'), .15), (W(14, 'después'), .5), (W(14, 'nicanor'), .2),
                  (SEG(15), .12), (W(16, 'si'), .65), (W(16, 'antes'), .9), (W(16, 'perdón'), 1), (FIN(16) + 2, .7), (TOTAL, .6)])

def eventos_3():
    grillos(curve([(0, .4), (SEG(2) - 0.5, .3), (SEG(2), .6), (W(5, 'entonces') - 0.3, .8), (W(5, 'entonces'), 0), (W(14, 'después'), 0), (W(14, 'río'), .5),
                   (W(14, 'nicanor'), 0), (W(16, 'si') - 0.1, 0), (W(16, 'si'), .8), (W(16, 'antes'), .4), (TOTAL, .5)]))
    fuego(curve([(0, .8), (SEG(2) - 0.3, 1.0), (SEG(2), 0), (W(6, 'salto'), 0), (W(6, 'salto') + 0.6, 1.3), (SEG(7), 1.1), (SEG(8), 1.3), (W(8, 'más'), 1.6), (SEG(9), 1.1),
                 (W(9, 'sombrero'), 1.4), (SEG(10), 1.1), (W(10, 'la') - 0.2, 1.0), (W(10, 'la'), 0), (W(10, 'y'), 0), (W(10, 'y') + 0.3, 1.5), (SEG(11), 1.0), (SEG(12), .8),
                 (W(12, 'tanto') - 0.1, .7), (W(12, 'tanto'), .1), (W(12, 'no') - 0.2, .1), (W(12, 'no'), .7), (SEG(13), .6), (W(13, 'reírse'), .35), (W(14, 'después'), .4),
                 (W(14, 'río') + 0.6, 0), (W(16, 'antes') - 0.1, 0), (W(16, 'antes') + 1, .6), (TOTAL, .5)]))
    rio(np.maximum.reduce([band(0.1, SEG(2) - 0.6) * 0.6, band(SEG(5), FIN(9)) * 0.6, band(SEG(11), FIN(11)) * 1.0, band(SEG(12), W(14, 'nicanor') - 0.5) * 0.5, band(W(16, 'si'), TOTAL - 1) * 0.6]))
    # el gancho
    candileja(1.0, 0.8); add(whoosh(1.8), 2.0, 0.14, 0.4); latidos(3.2, W(1, 'todo'), 0.8, 0.6, 0.2)
    murmullo(W(1, 'todo'), W(1, 'y'), 0.014); candileja(W(1, 'todo') + 0.4, 0.45, pan=-0.4)
    add(riser(1.8), W(1, 'error') - 1.8, 0.07); add(boom(38, 3.0), W(1, 'error'), 0.5); add(whoosh(1.4), W(1, 'error'), 0.15)
    # la tienda y la casa
    murmullo(SEG(2), W(2, 'madre') - 0.2, 0.014)
    for k in range(5): add(coin(1700 + rng.random() * 500)[:int(.15 * SR)], SEG(2) + 0.6 + k * 0.9, 0.016, rng.uniform(-.5, .5))
    pasillo(W(2, 'madre'), FIN(2) + 1.2, 0.02, 0.33)
    # la plata
    latidos(W(3, 'no') - 0.4, W(3, 'empujó'), 0.8, 0.55, 0.22)
    add(swish(0.35), W(3, 'empujó') - 0.1, 0.16, -0.1); add(thud(80, 0.4), W(3, 'empujó') + 0.15, 0.2); add(boom(46, 1.8), W(3, 'empujó') + 0.15, 0.25)
    for k in range(7): add(coin(1900 + rng.random() * 1400)[:int(.16 * SR)], W(3, 'arrebató') + 0.2 + k * 0.07, 0.022, rng.uniform(-.4, .4))
    pasos(W(3, 'salió'), W(3, 'portazo') - 0.1, 0.07, 0.3, 0.27); portazo(W(3, 'portazo') + 0.25)
    # sola
    add(echo(llanto(2.2, 330), 0.3, 0.35, 3), SEG(4) + 0.9, 0.013, -0.2); pasillo(SEG(4) + 0.4, W(4, 'prendió') + 3.5, 0.018, 0.38)
    fosforo(W(4, 'prendió'))
    # borracho
    pasos(SEG(5) + 0.2, W(5, 'entonces') - 0.2, 0.05, 0.1, 0.62)
    for t0 in (SEG(5) + 1.3, SEG(5) + 3.1): add(vidrio_sordo(), t0, 0.022, 0.25)
    latidos(W(5, 'entonces'), W(6, 'creyó'), 0.95, 0.8, 0.22); campana(W(5, 'lucecita'), 86, 0.016, 0.4)
    add(echo(voz(np.full(int(.5 * SR), 150.0), [(600, 1.0), (1000, 0.7)], 0.2) * np.sin(np.pi * times(.5) / .5), 0.32, 0.4, 4), W(6, 'compadre') + 0.9, 0.01, -0.3)
    latidos(W(6, 'quieta'), W(6, 'salto') - 0.2, 0.7, 0.45, 0.26)
    add(riser(2.0), W(6, 'salto') - 2.0, 0.08); add(whoosh(1.6), W(6, 'salto') - 0.1, 0.3); add(boom(34, 3.6), W(6, 'salto') + 0.6, 0.6); add(splash(), W(6, 'salto') + 0.5, 0.12, 0.3)
    add(echo(shriek(420, 1100, 1.4, 34)), W(6, 'salto') + 0.55, 0.035)
    # las tres caras
    candileja(W(7, 'tres'), 1.1); add(boom(42, 2.4), W(7, 'tres'), 0.3)
    candileja(W(7, 'muertos'), 1.1, cry=False); candileja(W(7, 'anciana'), 1.1, laugh=False)
    latidos(SEG(8), SEG(9), 0.55, 0.45, 0.22)
    candileja(W(8, 'gritaban') - 0.3, 0.9, cry=False); add(boom(40, 2.4), W(8, 'más'), 0.42); candileja(W(8, 'más'), 1.3, cry=False); candileja(W(8, 'pedía'), 1.2, laugh=False)
    # la carrera
    pasos(SEG(9), W(9, 'cayó') - 0.1, 0.085, 0.0, 0.24); latidos(SEG(9), FIN(9), 0.42, 0.38, 0.24)
    add(whoosh(1.2), W(9, 'prendió'), 0.22, -0.3); candileja(W(9, 'candela'), 0.9, cry=False)
    add(thud(70, 0.6), W(9, 'rodillas'), 0.25); add(splash(), W(9, 'rodillas') + 0.05, 0.03)
    # se le acerca
    add(riser(2.4), W(10, 'más') - 2.0, 0.07); add(boom(40, 2.6), W(10, 'más'), 0.4); candileja(W(10, 'porque'), 0.8)
    add(echo(llanto(2.4, 300), 0.35, 0.4, 4), W(10, 'la'), 0.02); campana(W(10, 'abuela'), 77, 0.014, -0.3); campana(W(10, 'rezar'), 72, 0.014, 0.3)
    add(riser(1.6), W(10, 'encima') - 1.6, 0.08); add(boom(36, 3.2), W(10, 'encima'), 0.55); add(whoosh(1.6), W(10, 'encima') - 0.2, 0.28); candileja(W(10, 'escuchar'), 1.3)
    # don Isidro
    add(boom(48, 2.0), W(11, 'no'), 0.2); candileja(W(11, 'muchacho') + 0.2, 0.55, pan=-0.6); candileja(W(11, 'que'), 0.6, pan=-0.5)
    latidos(SEG(11), W(12, 'mamá'), 0.6, 0.95, 0.22)
    # la cara de la vieja
    add(echo(llanto(2.4, 380), 0.3, 0.35, 3), W(12, 'esa'), 0.02); pasillo(W(12, 'tanto'), FIN(12) + 0.8, 0.02, 0.36)
    # perdón
    pasillo(SEG(13) + 0.3, W(14, 'después') - 0.4, 0.019, 0.38); add(echo(llanto(1.8, 270), 0.3, 0.3, 3), W(13, 'abuela'), 0.009, -0.3)
    add(echo(risa(520, 3, 0.2), 0.2, 0.3, 2), W(13, 'las') - 0.2, 0.016, 0.3)
    add(echo(llanto(2.0, 360), 0.3, 0.3, 3), W(14, 'miró'), 0.012)
    add(whoosh(2.4), W(14, 'devolvió') - 0.3, 0.2, 0.5); add(splash(), W(14, 'río') + 0.2, 0.06, 0.6)
    # amanecer
    add(rooster(), W(14, 'nicanor') - 0.2, 0.02, 0.6); pajaros([W(14, 'nicanor') + 1.2, W(14, 'casa'), SEG(15) + 0.6, FIN(15) - 0.5, SEG(16) + 0.4, SEG(16) + 1.6])
    pasillo(W(14, 'nicanor') + 0.3, W(16, 'si') - 0.5, 0.026, 0.3)
    # la pregunta
    add(boom(40, 2.6), W(16, 'si'), 0.28); candileja(W(16, 'tres'), 0.6, pan=0.4)
    latidos(W(16, 'antes'), W(16, 'perdón'), 0.85, 0.5, 0.24); add(riser(2.2), W(16, 'perdón') - 2.0, 0.065)
    add(boom(34, 3.8), W(16, 'perdón') + 0.45, 0.6); candileja(FIN(16) + 0.9, 1.2); add(whoosh(1.8), FIN(16) + 0.7, 0.2)
    candileja(FIN(16) + 3.6, 0.5, cry=False)

PARTS = {1: (suspenso_1, eventos_1), 2: (suspenso_2, eventos_2), 3: (suspenso_3, eventos_3)}

susp, eventos = PARTS[PART]
S = susp()
# ── viento seco: arena contra las paredes, sin cuerpo húmedo ──
for ch, pan in ((0, -1), (1, 1)):
    noise = rng.standard_normal(N)
    grit = bp(noise, 1100, 5200)
    body = bp(noise, 260, 850)
    gust = 0.16 + 1.7 * slow(0.55) ** 2.4                  # ráfagas cortas y bruscas
    flutter = 0.45 + 0.75 * slow(17) ** 1.6                # textura rasposa
    w = norm(grit, 0.0085) * gust * flutter + norm(body, 0.0075) * gust
    # silbo delgado del viento en las rendijas (solo con suspenso)
    howl = np.zeros(N)
    fc = 640 + 760 * slow(0.28)
    BL = 1024
    zi = np.zeros(2)
    n2 = rng.standard_normal(N)
    for i in range(0, N, BL):
        f = fc[i]; r = 0.9963
        a = [1, -2 * r * np.cos(2 * np.pi * f / SR), r * r]
        howl[i:i + BL], zi = lfilter([1 - r], a, n2[i:i + BL], zi=zi)
    howl = norm(howl, 1) * slow(0.42) ** 2.2
    w += howl * 0.030 * np.clip((S - 0.35) / 0.65, 0, 1)
    # hojarasca y pasto seco que cruje
    imp = (rng.random(N) < 0.00075 * gust) * rng.standard_normal(N)
    grains = lfilter([1], [1, -0.985], imp) * rng.standard_normal(N)
    w += norm(bp(grains, 2200, 9000), 0.0055)
    out[:, ch] += (w * (0.7 + 0.75 * S)).astype(np.float32)

# ── zumbido de moscas encerradas (seco, sin resonancia de frasco) ──
flies = np.zeros((N, 2), np.float32)
for k in range(9):
    f0 = 170 + rng.random() * 120
    f = f0 * (1 + (slow(9) - 0.5) * 0.17 + (slow(0.8) - 0.5) * 0.22)
    ph = np.cumsum(f) / SR
    saw = 2 * (ph % 1) - 1
    buzz = saw * (0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(30 + 24 * slow(3)) / SR))
    near = slow(1.3 + rng.random()) ** 3
    hit = (slow(8) > 0.86) * 0.6
    buzz = buzz * (0.1 + near + hit * near)
    pan = np.clip((slow(0.9) - 0.5) * 2.2, -1, 1)
    flies[:, 0] += (buzz * np.sqrt((1 - pan) / 2)).astype(np.float32)
    flies[:, 1] += (buzz * np.sqrt((1 + pan) / 2)).astype(np.float32)
for ch in (0, 1):
    out[:, ch] += (norm(bp(flies[:, ch], 320, 3600), 0.012) * (0.55 + 1.15 * S)).astype(np.float32)

# ── zumbido grave y cuerdas agudas en los momentos de terror ──
drone = np.sin(2 * np.pi * 49 * T) + np.sin(2 * np.pi * 51.7 * T) + 0.45 * np.sin(2 * np.pi * 98.6 * T + 2 * np.sin(2 * np.pi * 0.2 * T))
drone = (drone + norm(lp(rng.standard_normal(N), 110), 0.8)) * np.clip((S - 0.5) / 0.5, 0, 1) ** 1.5
add(drone.astype(np.float32), 0, 0.02)
strings = sum(np.sin(2 * np.pi * np.cumsum(f * (1 + 0.004 * np.sin(2 * np.pi * v * T))) / SR) for f, v in ((1244, 5.1), (1318, 5.9), (1760, 6.4)))
strings *= (0.6 + 0.4 * np.sin(2 * np.pi * 9 * T)) * np.clip((S - 0.82) / 0.18, 0, 1) ** 2
add(strings.astype(np.float32), 0, 0.0022)


eventos()

# ── narración encima; el fondo baja un poco mientras habla ──
voice = resample_poly(np.load(f'data/p{PART}_voice.npy'), SR // 24000, 1)[:N]
voice = np.pad(voice, (0, N - len(voice)))
voice = hp(voice, 70)
loud = np.abs(voice) > 0.02
if loud.any(): voice *= 0.105 / np.sqrt(np.mean(voice[loud] ** 2))  # sin voz aún, solo el fondo
env = lp(np.abs(voice), 4)
duck = 1 - 0.34 * np.clip(env / 0.06, 0, 1)
out *= duck[:, None].astype(np.float32)
out *= 0.8
bed = out.copy()
if __import__('os').environ.get('FONDO'):
    w = wave.open('data/bed.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(bed, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()
out += voice[:, None].astype(np.float32)
fade = curve([(0, 1), (TOTAL - 1.0, 1), (TOTAL, 0)])
out *= fade[:, None]
out = np.tanh(out * 1.25) / 1.25
w = wave.open(f'data/mix{PART}.wav', 'wb')
w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())
w.close()
db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
for a in range(0, int(TOTAL) - 10, 12):
    i, j = int(a * SR), int((a + 12) * SR)
    print(f'{a:>4}-{a+12:<4} fondo {db(bed[i:j]):6.1f} dB   voz {db(voice[i:j]):6.1f} dB')
print('mezcla lista', round(float(np.abs(out).max()), 3))
