# Banda sonora de "El Guando": narración + viento SECO de terror con las moscas encerradas desde 0:00,
# crujido de guaduas (chiqui, chaca), campanas, lluvia y río, caballo, perro y cuerdas andinas.
# Todo sintetizado aquí, sin música ni efectos ajenos.
import json, wave
import numpy as np
from scipy.signal import butter, sosfilt, resample_poly, lfilter

SR = 48000
TL = json.load(open('data/timeline.json'))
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
    s = sig[:N - i] * gain
    out[i:i + len(s), 0] += s * np.sqrt((1 - pan) / 2)
    out[i:i + len(s), 1] += s * np.sqrt((1 + pan) / 2)

# cuánto suspenso hay en cada momento (0..1)
S = curve([(0, .9), (13.4, 1), (15.4, .25), (22, .2), (24.5, .45), (28, .3), (35, .35), (41, .45), (47, .6), (52, .8),
           (55.2, 1), (58.6, .8), (60, .3), (68.5, .3), (70, .65), (75, .7), (79.5, .95), (84, 1), (90, .9), (96, .85),
           (105, .95), (110, 1), (122, 1), (124, .9), (137, 1), (139.5, .75), (147, .75), (150.5, .6), (154, .9),
           (159, .9), (161, .5), (164, .85), (167, .75), (169.6, 1), (171.5, .7), (TOTAL, .55)])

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

# ── grillos y pájaros: de noche cantan hasta que pasa el Guando; de día, pajaritos ──
NIGHT = curve([(0, .4), (13, .4), (14.6, 0), (59, 0), (59.6, 1), (72, .8), (75.5, .5), (78.8, 0), (159.5, 0), (162, .45), (167, 0), (TOTAL, 0)])
cr = np.sin(2 * np.pi * 4300 * T) * (np.sin(2 * np.pi * 17 * T) > 0.2) * ((T * 1.7) % 1 < 0.45)
add((cr * NIGHT).astype(np.float32), 0, 0.0055, 0.5)
def chirp(a=2600, b=9000, d=.09):
    t = times(d)
    return np.sin(2 * np.pi * (a * t + b * t * t)) * np.sin(np.pi * t / d) ** 2
for t0 in [15.3, 18.4, 28.6, 31.9, 34.7]:
    for j in range(3):
        add(chirp(), t0 + j * 0.13, 0.013, rng.uniform(-.9, .9))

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
pasillo(15.4, 23.4, 0.026, 0.27)
pasillo(28.2, 37.4, 0.022, 0.24)
pasillo(60.0, 68.6, 0.022, 0.25)
pasillo(171.9, 175.4, 0.02, 0.28)

# ── guaduas que crujen: chiqui... chaca ──
def creak(f, d=0.34):
    t = times(d)
    ff = f * (1 + 0.28 * t / d + 0.05 * slow(40, len(t)))
    ph = np.cumsum(ff) / SR
    stick = (np.sin(2 * np.pi * ph) > 0.7) * 1.0                      # roce a tirones
    x = bp(stick * (0.6 + 0.8 * rng.random(len(t))), f * 3, f * 14) * 3
    x += 0.35 * np.sin(2 * np.pi * ph * 5.2) * (0.5 + 0.5 * np.sin(2 * np.pi * 31 * t))
    return x * np.sin(np.pi * t / d) ** 1.4
def knock(f=420):
    t = times(.1)
    return (np.sin(2 * np.pi * f * t) + 0.6 * np.sin(2 * np.pi * f * 2.7 * t)) * np.exp(-t * 55) * np.minimum(1, t * 900)
def chiqui(t0, gain, pan=0.0):
    add(creak(150), t0, gain, pan); add(knock(520), t0 + 0.3, gain * 0.35, pan)
def chaca(t0, gain, pan=0.0):
    add(creak(105, 0.4), t0, gain * 1.15, pan); add(knock(330), t0 + 0.34, gain * 0.45, pan)
def marcha(a, b, gain, pan=0.0, step=0.78):
    t, k = a, 0
    while t < b:
        (chiqui if k % 2 == 0 else chaca)(t, gain, pan); t += step; k += 1
marcha(3.3, 5.4, 0.05, 0.4)
marcha(8.0, 12.2, 0.045, -0.3)
for t0, f, g in ((82.05, chiqui, .13), (82.6, chaca, .14), (83.4, chiqui, .15), (83.92, chaca, .17)):
    f(t0, g, 0.1)
marcha(86.8, 96.0, 0.065, 0.1)
marcha(96.4, 104.5, 0.035, 0.25, 0.9)
marcha(108.6, 120.0, 0.06, -0.1, 0.82)
marcha(123.4, 127.6, 0.06, 0.15)
marcha(136.6, 138.8, 0.03, 0.3, 0.9)
marcha(156.6, 160.2, 0.06, 0.0, 0.85)
chiqui(167.4, 0.14, -0.2); chaca(167.83, 0.15, 0.2)
marcha(168.6, 171.2, 0.07, 0.0, 0.8)
marcha(172.6, 176.4, 0.022, 0.5, 0.95)

# ── campanas de la iglesia ──
def bell(f=392, d=3.2):
    t = times(d)
    x = sum(g * np.sin(2 * np.pi * f * m * t + rng.random() * 6) * np.exp(-t * k) for m, g, k in
            ((0.5, .5, .9), (1, 1, 1.3), (1.19, .65, 1.7), (1.56, .45, 2.2), (2.0, .6, 2.6), (2.51, .3, 3.4), (3.01, .2, 4.0)))
    return x * np.minimum(1, t * 600) * np.minimum(1, (d - t) * 3)
def far(x, f=1500):
    y = np.zeros(len(x) + int(0.23 * 5 * SR))
    for k in range(6):
        i = int(0.23 * k * SR); y[i:i + len(x)] += x * 0.5 ** k
    return lp(y, f)
for t0 in (0.1, 1.55):                                   # lejanas, abren el cuento
    add(far(bell(294)), t0, 0.045, -0.4)
for t0 in (24.05, 25.5):                                 # dan las doce
    add(far(bell(330), 2200), t0, 0.05, 0.4)
for k, t0 in enumerate((139.55, 140.15, 140.75, 141.35, 141.95, 142.55)):
    add(bell(392 if k % 2 == 0 else 349, 2.6), t0, 0.055, -0.2 if k % 2 == 0 else 0.2)

# ── lluvia y río ──
def band(a, b, ramp=0.8):
    return curve([(0, 0), (max(0.01, a - ramp), 0), (a, 1), (b, 1), (b + ramp, 0), (TOTAL, 0)])
rain = band(43.0, 58.6, 1.6)
river = np.maximum(band(51.5, 58.6, 2.0), np.maximum(band(123.4, 138.0, 1.0) * 0.55, band(147.2, 165.0, 1.0) * 0.65))
for ch in (0, 1):
    drops = (rng.random(N) < 0.004) * rng.standard_normal(N)
    hiss = norm(bp(rng.standard_normal(N), 1400, 8000), 0.02) + norm(bp(lfilter([1], [1, -0.97], drops), 900, 6000), 0.012)
    flow = norm(bp(rng.standard_normal(N), 180, 1300), 0.022) * (0.5 + slow(3.1) * 0.6 + slow(11) * 0.4)
    out[:, ch] += (hiss * rain + flow * river).astype(np.float32)
def swish(d=0.28):
    t = times(d)
    return bp(rng.standard_normal(len(t)), 900, 6000) * np.sin(np.pi * t / d) ** 3
def thud(f=70, d=0.5):
    t = times(d)
    return (np.sin(2 * np.pi * (f * t + 20 * (1 - np.exp(-t * 30)) / 30)) * np.exp(-t * 11) + lp(rng.standard_normal(len(t)), 600) * np.exp(-t * 30) * 0.8) * np.minimum(1, t * 500)
t = times(1.5)
splash = (bp(rng.standard_normal(len(t)), 300, 6000) * np.exp(-t * 3.4) + 1.4 * np.sin(2 * np.pi * (95 * t - 25 * t * t)) * np.exp(-t * 7)) * np.minimum(1, t * 90)
add(swish(0.6), 54.4, 0.07, 0.3); add(splash, 55.1, 0.17, 0.2)
for k, t0 in enumerate((163.95, 164.02, 164.1)):
    add(knock(900 + 260 * k), t0, 0.07, 0.1)

# ── monedas ──
def coin(f=2900):
    t = times(.7)
    return (np.sin(2 * np.pi * f * t) + 0.6 * np.sin(2 * np.pi * f * 1.47 * t) + 0.35 * np.sin(2 * np.pi * f * 2.09 * t)) * np.exp(-t * 7) * np.minimum(1, t * 2000)
for t0 in (43.55, 43.72, 43.93, 44.15):
    add(coin(2500 + rng.random() * 900), t0, 0.022, rng.uniform(-.5, .5))
add(coin(3100), 105.15, 0.045, 0.15)
add(coin(2400), 165.0, 0.018, -0.1)

# ── caballo, perro y gallo ──
def hoof(k=1.0):
    t = times(.14)
    x = bp(rng.standard_normal(len(t)), 180 * k, 1500 * k) * np.exp(-t * 55) + 0.6 * np.sin(2 * np.pi * 120 * k * t) * np.exp(-t * 40)
    return x * np.minimum(1, t * 900)
def walking(a, b, gain, pan=0.0):
    t, k = a, 0
    while t < b:                                              # cuatro apoyos: el paso de un caballo
        add(hoof(1.0 + (k % 4) * 0.09), t, gain * (1.0 if k % 2 == 0 else 0.78), pan)
        t += 0.27 if k % 2 == 0 else 0.33; k += 1
walking(14.7, 19.8, 0.045, -0.35)
walking(19.9, 23.2, 0.09, 0.15)
def neigh(dur=1.1):
    t = times(dur)
    f = (900 - 420 * t / dur) * (1 + 0.14 * np.sin(2 * np.pi * 11 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.7 * np.sin(2 * ph) + 0.5 * np.sin(3 * ph) + 0.35 * np.sin(4 * ph)
    x = bp(x + bp(rng.standard_normal(len(t)), 800, 3500) * 0.8, 350, 4000)
    return x * np.minimum(1, t * 14) * np.minimum(1, (dur - t) * 2.6)
add(neigh(1.0), 30.4, 0.045, -0.2)
def bark(k=1.0):
    t = times(.17)
    f = (520 - 1400 * t) * k
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.8 * np.sin(2 * ph) + 0.6 * np.sin(3 * ph) + bp(rng.standard_normal(len(t)), 500, 2500) * 1.1
    return bp(x, 250, 3200) * np.minimum(1, t * 260) * np.exp(-t * 14)
for t0 in (24.6, 24.95, 26.9):
    add(bark(0.85), t0, 0.04, 0.5)
def howl_dog(d=2.4):
    t = times(d)
    f = 330 + 190 * np.sin(np.pi * np.minimum(1, t / d * 1.25)) + 6 * np.sin(2 * np.pi * 5.5 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.45 * np.sin(2 * ph) + 0.22 * np.sin(3 * ph)
    return far(bp(x, 220, 2200) * np.sin(np.pi * t / d) ** 0.8, 1800)
add(howl_dog(), 84.5, 0.04, 0.6); add(howl_dog(2.0), 137.0, 0.03, -0.6)
def rooster():
    out_ = []
    for f, d in ((620, .16), (760, .14), (900, .2), (720, .7)):
        t = times(d)
        ph = 2 * np.pi * np.cumsum(f * (1 + 0.03 * np.sin(2 * np.pi * 30 * t))) / SR
        out_.append((np.sin(ph) + 0.6 * np.sin(2 * ph) + 0.4 * np.sin(3 * ph)) * np.sin(np.pi * t / d) ** 0.4)
    return np.concatenate(out_)
add(rooster(), 161.3, 0.018, 0.55)

# pasos de Julián
def pasos(a, b, gain, pan=0.0, every=0.52):
    t = a
    while t < b:
        add(hoof(1.9), t, gain, pan); t += every
pasos(64.5, 67.9, 0.028, 0.1)
pasos(75.6, 79.2, 0.035, 0.0)
pasos(99.1, 100.6, 0.03, -0.1, 0.45)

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
add(riser(1.6), 10.95, 0.045)
add(boom(40, 2.4), 12.55, 0.45); add(echo(shriek(900, 520, 0.8)), 12.57, 0.035, 0.3)
add(boom(), 55.15, 0.22)
add(boom(55), 73.15, 0.16)
add(boom(), 83.95, 0.2)
add(boom(50), 88.0, 0.2)
add(boom(), 110.9, 0.3); add(thud(60), 110.9, 0.22)
add(riser(2.0), 118.5, 0.06)
add(boom(38, 3.2), 120.55, 0.55); add(echo(shriek(1100, 430, 2.0), 0.27), 120.6, 0.065, -0.3)
add(riser(1.8), 126.7, 0.055)
add(boom(40, 2.6), 128.5, 0.42)
add(boom(), 131.8, 0.18)
add(boom(), 140.1, 0.14)
add(echo(shriek(420, 1500, 1.6, 40)), 154.6, 0.04, 0.0); add(boom(40, 2.6), 154.6, 0.4)
add(riser(2.0), 167.6, 0.07)
add(boom(38, 2.8), 169.65, 0.55); add(echo(shriek(700, 1250, 0.6)), 169.68, 0.065, 0.2)

# latidos
def thump():
    t = times(.2)
    return np.sin(2 * np.pi * 52 * t) * np.exp(-t * 20) * np.minimum(1, t * 500)
for a, b, p0, p1 in [(9.4, 12.4, 0.8, 0.45), (79.6, 86.6, 1.0, 0.55), (112.6, 120.4, 0.9, 0.45), (125.8, 137.0, 0.95, 0.6), (146.0, 154.4, 0.8, 0.5)]:
    t = a
    while t < b:
        add(thump(), t, 0.2); add(thump(), t + 0.2, 0.13)
        t += p0 + (p1 - p0) * (t - a) / (b - a)

# ── narración encima; el fondo baja un poco mientras habla ──
voice = resample_poly(np.load('data/voice.npy'), SR // 24000, 1)[:N]
voice = np.pad(voice, (0, N - len(voice)))
voice = hp(voice, 70)
loud = np.abs(voice) > 0.02
voice *= 0.105 / np.sqrt(np.mean(voice[loud] ** 2))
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
w = wave.open('data/mix.wav', 'wb')
w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())
w.close()
db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
for a, b in [(0, 12), (16, 27), (44, 57), (80, 90), (108, 123), (139, 146), (162, 167), (171, 176)]:
    i, j = int(a * SR), int(b * SR)
    print(f'{a:>4}-{b:<4} fondo {db(bed[i:j]):6.1f} dB   voz {db(voice[i:j]):6.1f} dB')
print('mezcla lista', round(float(np.abs(out).max()), 3))
