# viento seco con las moscas encerradas desde el segundo 0 (para la muestra)
import numpy as np, wave, os
from scipy.signal import butter, sosfilt, lfilter
SR = 48000; TOTAL = 11.0; N = int(TOTAL * SR); T = np.arange(N) / SR
rng = np.random.default_rng(23); out = np.zeros((N, 2))
bp = lambda x, lo, hi: sosfilt(butter(2, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
norm = lambda x, rms: x * (rms / (np.sqrt(np.mean(x ** 2)) + 1e-12))
def slow(rate):
    k = int(TOTAL * rate) + 3
    return np.interp(T, np.arange(k) / rate, rng.random(k))
S = np.interp(T, [0, 6, 8.5, 10, TOTAL], [0.15, 0.3, 0.8, 1.0, 0.9])   # la tensión sube al ver al cura
for ch in (0, 1):
    noise = rng.standard_normal(N); gust = 0.16 + 1.7 * slow(0.55) ** 2.4; flutter = 0.45 + 0.75 * slow(17) ** 1.6
    w = norm(bp(noise, 1100, 5200), 0.0085) * gust * flutter + norm(bp(noise, 260, 850), 0.0075) * gust
    imp = (rng.random(N) < 0.00075 * gust) * rng.standard_normal(N)
    w += norm(bp(lfilter([1], [1, -0.985], imp) * rng.standard_normal(N), 2200, 9000), 0.0055)
    out[:, ch] += w * (0.7 + 0.75 * S)
flies = np.zeros((N, 2))
for k in range(9):
    f = (170 + rng.random() * 120) * (1 + (slow(9) - 0.5) * 0.17 + (slow(0.8) - 0.5) * 0.22)
    saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
    buzz = saw * (0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(30 + 24 * slow(3)) / SR))
    near = slow(1.3 + rng.random()) ** 3; buzz *= 0.1 + near + (slow(8) > 0.86) * 0.6 * near
    pan = np.clip((slow(0.9) - 0.5) * 2.2, -1, 1)
    flies[:, 0] += buzz * np.sqrt((1 - pan) / 2); flies[:, 1] += buzz * np.sqrt((1 + pan) / 2)
for ch in (0, 1): out[:, ch] += norm(bp(flies[:, ch], 320, 3600), 0.012) * (0.55 + 1.15 * S)
drone = (np.sin(2 * np.pi * 49 * T) + np.sin(2 * np.pi * 51.7 * T)) * np.clip((S - 0.5) / 0.5, 0, 1) ** 1.5
out += (drone * 0.02)[:, None]
# la campana del reloj: tres toques
for at in (4.9, 6.3, 7.7):
    t = np.arange(int(3.0 * SR)) / SR
    bell = sum(a * np.sin(2 * np.pi * 262 * m * t) * np.exp(-t * d) for m, a, d in ((0.5, .5, .8), (1, 1, 1.1), (1.19, .6, 1.4), (1.5, .35, 1.8), (2.0, .5, 2.2), (2.74, .25, 3.2)))
    i = int(at * SR); seg = bell[:N - i] * 0.035; out[i:i + len(seg)] += seg[:, None]
out *= np.interp(T, [0, 0.3, TOTAL - 0.8, TOTAL], [0, 1, 1, 0])[:, None]
os.makedirs('data', exist_ok=True); w = wave.open('data/wind.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()
