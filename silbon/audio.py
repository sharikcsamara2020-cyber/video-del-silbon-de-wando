# Banda sonora de "El Silbón": narración + viento SECO de terror (arena, pasto seco, silbo en las rendijas)
# con las moscas encerradas desde 0:00, el silbido de siete notas, huesos, caballo, perro y arpa llanera.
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
S = curve([(0, .9), (13.6, 1), (15.2, .35), (17, .2), (26.5, .3), (28.4, .7), (30, .2), (37.9, .45), (42, .5), (46, .55),
           (55, .75), (58.6, 1), (60.2, .7), (61.2, .2), (67, .1), (72, .15), (73.5, .6), (78, .75), (80, .95), (87, .7),
           (92, .65), (96, .85), (103, 1), (108.5, .9), (121, 1), (123.2, .85), (136, .85), (146, .7), (150.5, .5),
           (153, .75), (157, 1), (162, .55), (163.5, .25), (166.5, .3), (168, .8), (170, 1), (173, .65), (TOTAL, .55)])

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

# ── grillos, ranas y pájaros (los grillos se callan cuando lo dice el cuento) ──
NIGHT = curve([(0, .5), (13, .5), (14.6, 0), (62.6, 0), (63, 1), (67.2, .8), (72.6, .5), (73, 1), (75.2, 1), (75.8, 0), (TOTAL, 0)])
cr = np.sin(2 * np.pi * 4300 * T) * (np.sin(2 * np.pi * 17 * T) > 0.2) * ((T * 1.7) % 1 < 0.45)
add((cr * NIGHT).astype(np.float32), 0, 0.0055, 0.5)
def frog(f):
    t = times(.16)
    return np.sin(2 * np.pi * f * t + 3 * np.sin(2 * np.pi * 55 * t)) * np.sin(np.pi * t / .16) ** 2
t = 0.6
while t < 76:
    if NIGHT[int(t * SR)] > 0.5:
        f = rng.choice([420, 560, 690])
        for j in range(int(rng.integers(1, 4))):
            add(frog(f), t + j * 0.21, 0.010, rng.uniform(-.8, .8))
    t += rng.uniform(0.6, 1.9)
def chirp(a=2600, b=9000, d=.09):
    t = times(d)
    return np.sin(2 * np.pi * (a * t + b * t * t)) * np.sin(np.pi * t / d) ** 2
for t0 in [15.3, 18.1, 21.0, 24.6, 30.9, 35.6, 163.2, 164.9, 166.3]:
    for j in range(3):
        add(chirp(), t0 + j * 0.13, 0.014, rng.uniform(-.9, .9))

# ── el silbido: siete notas que suben (do re mi fa sol la si) ──
def whistle(step=0.24, base=1046.5):
    semis = [0, 2, 4, 5, 7, 9, 11]
    d = step * 7 + 0.12
    t = times(d)
    f = np.zeros(len(t)); a = np.zeros(len(t))
    for i, s in enumerate(semis):
        i0 = int(i * step * SR); ln = int(step * (1.35 if i == 6 else 0.86) * SR)
        seg = slice(i0, min(len(t), i0 + ln)); n = seg.stop - seg.start
        tt = np.arange(n) / SR
        fn = base * 2 ** (s / 12)
        f[seg] = fn * (1 - 0.045 * np.exp(-tt * 40)) * (1 + 0.009 * np.sin(2 * np.pi * 6 * tt) * np.minimum(1, tt * 6))
        a[seg] = np.minimum(1, tt * 45) * np.minimum(1, (n / SR - tt) * 30)
    f[f == 0] = base
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.06 * np.sin(2 * ph)
    breath = bp(rng.standard_normal(len(t)), 1000, 3200)
    return (x + breath * 0.22) * a
def echo(x, d=0.19, g=0.42, n=5):
    y = np.zeros(len(x) + int(d * n * SR))
    for k in range(n + 1):
        i = int(d * k * SR); y[i:i + len(x)] += x * g ** k
    return y
def far(x, f=1900):
    return echo(lp(x, f), 0.23, 0.5, 5)
add(whistle(0.215), 0.12, 0.085, -0.75)                     # pegado a la oreja
add(far(whistle(0.2)), 13.1, 0.03, 0.55)                    # lejísimos
add(whistle(0.29), 79.85, 0.095, -0.85)
add(far(whistle(0.235, 987.8)), 96.05, 0.038, 0.6)
add(far(whistle(0.27)), 171.6, 0.036, 0.5)
add(whistle(0.2), 174.55, 0.09, -0.8)

# ── huesos en el costal ──
def clack(k=1.0):
    t = times(.12)
    x = np.zeros(len(t))
    for f, g in ((1180, 1.0), (1870, 0.7), (2930, 0.45), (640, 0.6)):
        x += g * np.sin(2 * np.pi * f * k * t * (1 + 0.01 * rng.random())) * np.exp(-t * 70)
    x += bp(rng.standard_normal(len(t)), 1500, 7000) * np.exp(-t * 160) * 1.2
    return x * np.minimum(1, t * 2500)
def rattle(at, n, spread, gain, pan=0.0):
    for _ in range(n):
        add(clack(rng.uniform(0.75, 1.35)), at + rng.random() * spread, gain * rng.uniform(0.4, 1.0), pan)
for t0 in (46.5 + 10.6, 59.0):                               # la maldición: los huesos
    rattle(t0, 6, 0.4, 0.035, 0.2)
for k, t0 in enumerate(np.arange(115.45, 120.5, 0.78)):      # camina con el costal
    rattle(t0, 4, 0.14, 0.03, -0.2 + k * 0.08)
for t0 in (118.55, 119.25, 120.05):                          # clac... clac... clac
    add(clack(0.9), t0, 0.16, 0.15); add(clack(1.2), t0 + 0.05, 0.08, -0.1)
rattle(128.95, 14, 0.55, 0.075, 0.2)                         # descarga el costal
for t0 in (132.38, 133.28, 134.18):                          # uno, dos, tres
    add(clack(0.85), t0, 0.15, 0.2); add(clack(1.1), t0 + 0.06, 0.07)
for k, t0 in enumerate(np.arange(135.3, 156.6, 0.92)):       # sigue contando, apagado, afuera
    add(lp(clack(rng.uniform(0.8, 1.2)), 2400), t0, 0.05 if t0 < 150 else 0.035, 0.45)
rattle(158.9, 16, 0.7, 0.07, 0.2)                            # el costal vuelve al hombro

def thud(f=70, d=0.5):
    t = times(d)
    return (np.sin(2 * np.pi * (f * t + 20 * (1 - np.exp(-t * 30)) / 30)) * np.exp(-t * 11) + lp(rng.standard_normal(len(t)), 600) * np.exp(-t * 30) * 0.8) * np.minimum(1, t * 500)
add(thud(60), 128.85, 0.2, 0.2)
# pasos largos que se van
for k, t0 in enumerate(np.arange(159.6, 163.2, 0.72)):
    add(thud(55), t0, 0.16 * (1 - k * 0.15), 0.15 + k * 0.14)
    rattle(t0 + 0.08, 3, 0.12, 0.025 * (1 - k * 0.16), 0.15 + k * 0.14)
# pasos del Silbón al acercarse
for k, t0 in enumerate(np.arange(115.45, 120.5, 0.78)):
    add(thud(52), t0 - 0.04, 0.11, -0.2 + k * 0.08)

# ── caballo ──
def hoof(k=1.0, wood=False):
    t = times(.14)
    x = bp(rng.standard_normal(len(t)), 180 * k, 1500 * k) * np.exp(-t * 55) + 0.6 * np.sin(2 * np.pi * (260 if wood else 110) * k * t) * np.exp(-t * (30 if wood else 45))
    return x * np.minimum(1, t * 900)
def walking(a, b, gain, pan=0.0, wood=None):
    t, k = a, 0
    while t < b:
        w = bool(wood and wood[0] <= t <= wood[1])
        add(hoof(1.0 + (k % 2) * 0.18, w), t, gain * (1.4 if w else 1), pan)
        t += 0.23 if k % 2 else 0.31; k += 1
def gallop(a, b, gain, pan=0.0):
    t = a
    while t < b:
        for j, dt in enumerate((0, 0.09, 0.17)):
            add(hoof(1.0 + j * 0.15), t + dt, gain * (0.8 + 0.2 * j), pan)
        t += 0.46
gallop(29.95, 32.6, 0.1, -0.3)
walking(63.0, 67.3, 0.075, 0.1, wood=(64.4, 66.6))
walking(72.9, 78.8, 0.07, 0.2)
walking(91.7, 98.0, 0.065, 0.0)
gallop(123.05, 125.0, 0.14)
def neigh(dur=1.1):
    t = times(dur)
    f = (900 - 420 * t / dur) * (1 + 0.14 * np.sin(2 * np.pi * 11 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.7 * np.sin(2 * ph) + 0.5 * np.sin(3 * ph) + 0.35 * np.sin(4 * ph)
    x = bp(x + bp(rng.standard_normal(len(t)), 800, 3500) * 0.8, 350, 4000)
    return x * np.minimum(1, t * 14) * np.minimum(1, (dur - t) * 2.6)
add(neigh(0.9), 33.9, 0.04, -0.2)
add(neigh(1.35), 103.15, 0.075, -0.15)

# ── perro, ganado, gallo ──
def bark(k=1.0):
    t = times(.17)
    f = (520 - 1400 * t) * k
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.8 * np.sin(2 * ph) + 0.6 * np.sin(3 * ph) + bp(rng.standard_normal(len(t)), 500, 2500) * 1.1
    return bp(x, 250, 3200) * np.minimum(1, t * 260) * np.exp(-t * 14)
for t0 in (54.55, 54.85, 55.45, 55.7):
    add(bark(0.85), t0, 0.05, 0.45)
for t0 in (152.75, 153.05, 153.6, 153.85, 154.4, 154.62, 155.3, 155.62, 156.05, 156.3):
    add(bark(1.05), t0, 0.075, 0.3)
def moo(f=120, dur=1.3):
    t = times(dur)
    ff = f * (1 + 0.12 * np.sin(np.pi * t / dur))
    ph = 2 * np.pi * np.cumsum(ff) / SR
    x = sum(np.sin(k * ph) / k for k in range(1, 9))
    return bp(x, 120, 900) * np.sin(np.pi * t / dur) ** 0.7
add(moo(118), 23.7, 0.035, -0.5); add(moo(140, 1.0), 25.3, 0.025, -0.2)
def rooster():
    out_ = []
    for f, d in ((620, .16), (760, .14), (900, .2), (720, .7)):
        t = times(d)
        ph = 2 * np.pi * np.cumsum(f * (1 + 0.03 * np.sin(2 * np.pi * 30 * t))) / SR
        out_.append((np.sin(ph) + 0.6 * np.sin(2 * ph) + 0.4 * np.sin(3 * ph)) * np.sin(np.pi * t / d) ** 0.4)
    return np.concatenate(out_)
add(rooster(), 162.7, 0.022, 0.55)

# ── arpa llanera, cuatro y maracas (joropo) ──
def pluck(f, dur=1.3, g=0.996, bright=5200):
    n = int(dur * SR); period = int(round(SR / f - 0.5))
    exc = np.zeros(n); exc[:period] = lp(rng.uniform(-1, 1, period), bright)
    a = np.zeros(period + 2); a[0] = 1; a[period] = a[period + 1] = -g / 2
    x = lfilter([1], a, exc)
    return x * np.minimum(1, (dur - times(dur)[:n]) * 8)
def midi(m):
    return 440 * 2 ** ((m - 69) / 12)
CHORDS = [(48, [60, 64, 67]), (53, [60, 65, 69]), (55, [59, 62, 67]), (48, [60, 64, 67])]
MELODY = [[72, 76, 79, 76, 74, 72], [77, 81, 84, 81, 79, 77], [79, 74, 71, 74, 77, 74], [76, 72, 67, 72, 76, 79]]
def maraca():
    t = times(.07)
    return hp(rng.standard_normal(len(t)), 4500) * np.exp(-t * 55) * np.minimum(1, t * 500)
def joropo(a, b, gain, full=False, step=0.165):
    t, k = a, 0
    while t < b:
        bar, pos = (k // 6) % 4, k % 6
        root, notes = CHORDS[bar]
        add(pluck(midi(MELODY[bar][pos]), 0.9), t, gain * (1.0 if pos in (0, 3) else 0.7), 0.25)
        if pos in (2, 4): add(pluck(midi(root - 12 if pos == 2 else root - 5), 1.2, 0.997, 2500), t, gain * 1.5, -0.3)
        if pos == 0: add(pluck(midi(root), 1.3, 0.997, 3000), t, gain * 1.1, -0.3)
        if full:
            strum = gain * (0.55 if pos in (2, 5) else 0.3)
            for j, m in enumerate(notes):
                add(pluck(midi(m), 0.28 if pos in (2, 5) else 0.16, 0.985, 7000), t + j * 0.008, strum, -0.55)
            add(maraca(), t, gain * (0.55 if pos in (2, 5) else 0.25), 0.55)
        t += step; k += 1
joropo(15.3, 28.3, 0.026, step=0.215)
joropo(30.0, 34.6, 0.024, step=0.18)
# la parranda: se oye desde lejos al llegar y luego de frente
joropo(64.0, 67.3, 0.016, full=True)
joropo(67.4, 72.6, 0.055, full=True)
for k, t0 in enumerate(np.arange(70.7, 72.5, 0.33)):          # zapateo
    add(hoof(1.5, True), t0, 0.08); add(hoof(1.8, True), t0 + 0.11, 0.055)
joropo(162.8, 167.0, 0.022, step=0.22)
joropo(171.8, 174.4, 0.02, step=0.24)

# ── efectos de la casa y del castigo ──
def swish(d=0.28):
    t = times(d)
    return bp(rng.standard_normal(len(t)), 900, 6000) * np.sin(np.pi * t / d) ** 3
add(swish(), 52.15, 0.06, -0.4); add(swish(), 52.75, 0.05, -0.4)
add(thud(95), 125.68, 0.3); add(thud(160, 0.3), 126.02, 0.2)   # portazo y tranca
t = times(.5); add(hp(rng.standard_normal(len(t)), 2000) * np.exp(-t * 6) * np.minimum(1, t * 60), 137.15, 0.02, -0.2)  # fósforo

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
def riser(dur):
    t = times(dur)
    f = 90 * 2 ** (t / dur * 2)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) + np.sin(ph * 1.06) + 0.5 * np.sin(ph * 1.5)) * (t / dur) ** 2

add(riser(1.6), 11.0, 0.045)
add(boom(40, 2.4), 12.62, 0.45); add(echo(shriek(900, 520, 0.8)), 12.64, 0.04, 0.3)
add(boom(), 38.25, 0.2)
add(riser(2.6), 55.9, 0.05)
add(boom(40, 2.8), 58.55, 0.42)
add(boom(55), 76.1, 0.14)
add(boom(), 82.2, 0.18)
add(boom(50), 103.2, 0.3)
add(riser(2.2), 104.6, 0.06)
add(boom(), 106.75, 0.32)
add(riser(1.5), 119.7, 0.06)
add(boom(38, 3.2), 121.2, 0.55); add(echo(shriek(1100, 430, 2.0), 0.27, 0.5), 121.25, 0.07, -0.3)
add(boom(), 128.9, 0.2)
add(boom(), 141.6, 0.17)
add(boom(), 157.35, 0.25)
add(riser(2.0), 167.75, 0.07)
add(boom(38, 2.8), 169.75, 0.55); add(echo(shriek(700, 1250, 0.6)), 169.78, 0.065, 0.2)

# latidos
def thump():
    t = times(.2)
    return np.sin(2 * np.pi * 52 * t) * np.exp(-t * 20) * np.minimum(1, t * 500)
for a, b, p0, p1 in [(9.4, 12.5, 0.8, 0.45), (99.5, 108.4, 1.0, 0.45), (126.8, 135.6, 0.9, 0.6), (139.0, 146.0, 0.95, 0.65), (157.0, 158.6, 0.55, 0.5)]:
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
for a, b in [(0, 12), (16, 27), (68, 72), (80, 90), (108, 123), (136, 150), (162, 167), (171, 176)]:
    i, j = int(a * SR), int(b * SR)
    print(f'{a:>4}-{b:<4} fondo {db(bed[i:j]):6.1f} dB   voz {db(voice[i:j]):6.1f} dB')
print('mezcla lista', round(float(np.abs(out).max()), 3))
