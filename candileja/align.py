# Tiempos por palabra sin gastar crédito: voz guía local (espeak-ng) alineada por DTW con la voz de Leo.
import subprocess, wave, io, re, numpy as np
from scipy.signal import resample_poly
from scipy.fft import dct
SR = 16000
def read(path):
    w = wave.open(path); sr = w.getframerate()
    a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    if w.getnchannels() > 1: a = a.reshape(-1, w.getnchannels()).mean(1)
    return resample_poly(a, SR, sr) if sr != SR else a
def trim(a, th=0.012):
    idx = np.where(np.abs(a) > th)[0]
    return a[idx[0]:idx[-1] + 1] if len(idx) else a
_cache = {}
def speak(word):
    if word not in _cache:
        raw = subprocess.run(['espeak-ng', '-v', 'es-419', '-s', '165', '--stdout', word], capture_output=True, check=True).stdout
        w = wave.open(io.BytesIO(raw)); sr = w.getframerate()
        a = np.frombuffer(w.readframes(10 ** 7), np.int16).astype(np.float32) / 32768
        _cache[word] = trim(resample_poly(a, SR, sr))
    return _cache[word]
def melbank(n=26, nfft=512):
    mel = lambda f: 2595 * np.log10(1 + f / 700); inv = lambda m: 700 * (10 ** (m / 2595) - 1)
    pts = np.floor((nfft + 1) * inv(np.linspace(mel(80), mel(7600), n + 2)) / SR).astype(int)
    fb = np.zeros((n, nfft // 2 + 1))
    for i in range(n):
        l, c, r = pts[i:i + 3]
        fb[i, l:c] = (np.arange(l, c) - l) / max(1, c - l); fb[i, c:r] = (r - np.arange(c, r)) / max(1, r - c)
    return fb
FB = melbank()
def feats(a):
    a = np.concatenate([np.zeros(200, np.float32), a, np.zeros(200, np.float32)])
    n = 1 + (len(a) - 400) // 160
    fr = a[np.arange(400)[None] + 160 * np.arange(n)[:, None]] * np.hamming(400)
    pw = np.abs(np.fft.rfft(fr, 512)) ** 2
    lm = np.log(pw @ FB.T + 1e-6)
    c = dct(lm, norm='ortho', axis=1)[:, 1:13]
    e = np.log((fr ** 2).sum(1) + 1e-6)
    voiced = e > e.max() - 8.5
    c = (c - c[voiced].mean(0)) / (c[voiced].std(0) + 1e-6)
    c[~voiced] = 0
    sil = np.where(voiced, 0.0, 4.0)[:, None]
    return np.hstack([c, sil])
def dtw(X, Y):
    nx = np.linalg.norm(X, axis=1)[:, None]; ny = np.linalg.norm(Y, axis=1)[None]
    C = np.sqrt(np.maximum(0, nx ** 2 + ny ** 2 - 2 * X @ Y.T)) + 0.05
    n, m = C.shape
    D = np.empty((n, m)); D[0] = np.cumsum(C[0])
    for i in range(1, n):
        prev = D[i - 1]
        best = prev.copy(); best[1:] = np.minimum(best[1:], prev[:-1])
        tmp = C[i] + best
        S = np.cumsum(C[i])
        D[i] = S + np.minimum.accumulate(tmp - S)
    i, j = n - 1, m - 1; path = [(i, j)]
    while i > 0 or j > 0:
        if i == 0: j -= 1
        elif j == 0: i -= 1
        else:
            k = int(np.argmin((D[i - 1, j - 1], D[i - 1, j], D[i, j - 1])))
            if k == 0: i, j = i - 1, j - 1
            elif k == 1: i -= 1
            else: j -= 1
        path.append((i, j))
    return path[::-1]
def align(path, text):
    """[(inicio, fin)] en segundos para cada palabra de text.split()"""
    words = text.split()
    ref = [np.zeros(int(0.05 * SR), np.float32)]; marks = []; t = 0.05
    for w in words:
        clean = re.sub(r'[^0-9A-Za-zÁÉÍÓÚÜÑáéíóúüñ]', '', w)
        a = speak(clean) if clean else np.zeros(160, np.float32)
        marks.append((t, t + len(a) / SR)); ref.append(a); t += len(a) / SR
        gap = 0.5 if w.endswith('...') else 0.4 if w[-1] in '.?!:' else 0.18 if w[-1] in ',;' or w.startswith('—') else 0.01
        ref.append(np.zeros(int(gap * SR), np.float32)); t += int(gap * SR) / SR
    ref = np.concatenate(ref)
    real = read(path)
    p = dtw(feats(ref), feats(real))
    mapping = {}
    for i, j in p: mapping.setdefault(i, []).append(j)
    keys = np.array(sorted(mapping))
    def at(sec, first):
        i = int(np.clip(round(sec * 100), keys[0], keys[-1]))
        js = mapping[i]
        return (js[0] if first else js[-1]) / 100
    energy = np.array([np.sqrt(np.mean(real[k * 160:(k + 1) * 160] ** 2)) if len(real[k * 160:(k + 1) * 160]) else 0 for k in range(len(real) // 160 + 1)])
    loud = energy > max(0.008, np.percentile(energy, 90) * 0.08)
    out = []
    for s, e in marks:
        a, b = at(s, False), at(e, True)
        ka, kb = int(a * 100), max(int(a * 100) + 1, int(b * 100))
        seg = np.where(loud[ka:kb])[0]                       # recorta el silencio de los bordes
        if len(seg): a, b = (ka + seg[0]) / 100, (ka + seg[-1] + 1) / 100
        out.append((round(a, 2), round(max(b, a + 0.06), 2)))
    return out
