# Coloca la narración de Leo (Speko, xai) sobre los mismos momentos del vídeo ya renderizado:
# corta solo en las pausas, ajusta levemente el ritmo de cada frase y reescribe data/voice.npy.
# Uso: python3 timeline.py && python3 voz_leo.py && python3 audio.py
import json, wave, subprocess, numpy as np

SR = 24000
ns = {}
src = open('timeline.py').read()
exec(src[src.index('SCRIPT = ['):src.index('TOTAL = ')], ns)
SCRIPT, DANI = ns['SCRIPT'], ns['TIMES']
TL = json.load(open('data/timeline.json'))

# inicio-fin de cada palabra de Leo, en décimas (transcripción de sus audios)
def T(s): return [tuple(int(x) / 10 for x in p.split('-')) for p in s.split()]
LEO = [
T("1-5 5-11 12-16 23-24 24-27 27-32 32-33 33-35 35-36 36-37 37-42 42-48 48-51 51-52 52-57 62-63 63-67 67-73 73-74 74-77 77-78 78-86 87-89 89-91 91-92 92-93 93-97 97-100 100-107 109-113 113-114 114-115 115-119"),
T("0-4 4-7 7-8 8-12 12-18 20-21 21-26 26-28 28-33 33-41 43-46 46-47 47-51 51-52 52-56 56-59 59-64 64-65 65-66 66-70 70-74 74-76 76-80 80-81 81-83 83-90 92-96 96-98 98-101 101-106 106-106 106-110 110-114 114-117 117-118 118-119 119-124 129-130 130-134 134-136 136-142 144-146 146-151 152-154 154-159 159-160 160-162 162-164"),
T("1-8 8-10 10-14 15-19 19-24 24-25 25-29 29-30 30-33 38-40 40-43 43-47 47-53 56-61 61-64 64-66 66-74 75-76 76-77 77-80 80-82 82-84 84-92 94-95 95-99 99-105 105-108 108-111 111-113 113-116 116-121"),
T("0-1 1-5 5-10 10-12 12-16 16-19 19-22 22-27 27-29 29-30 30-35 40-42 42-46 46-47 47-52 52-55 55-57 57-63 63-65 65-66 66-69 69-74 74-80 80-86 94-98 98-100 100-101 101-104 104-105 105-111"),
T("1-2 2-5 5-10 10-10 10-18 22-23 23-28 28-31 31-33 33-38 42-44 44-45 45-49 49-52 52-53 53-56 56-64 66-67 67-69 69-71 71-76 77-79 79-85 85-86 86-92 93-98 98-99 99-100 100-104 109-111 111-113 113-118"),
T("0-3 3-10 11-13 13-14 14-18 18-19 19-22 22-23 23-24 24-27 27-29 29-33 33-40 44-44 44-46 46-47 47-51 51-58 59-64 64-68 68-69 69-75 75-76 76-81 82-83 83-84 84-86 86-87 87-89 89-92 98-99 99-104 104-105 105-106 106-109 109-113 113-119 120-125 125-130"),
T("0-1 1-10 10-16 16-21 21-22 22-25 25-30 36-37 37-42 42-43 43-44 44-50 51-52 52-54 54-62 63-67 67-68 68-70 70-76 80-82 82-86 86-90 90-91 91-92 92-97 100-104 104-109 109-110 110-115 119-121 121-122 122-126 127-129 129-132 132-133 133-135 135-138 138-143"),
T("1-2 2-10 10-12 12-17 17-20 20-23 23-24 24-29 29-31 31-34 34-34 34-40 47-48 48-49 49-56 56-60 65-66 66-71 71-72 72-73 73-79 81-82 82-86 86-90 90-91 91-94 94-95 95-97 97-102 104-106 106-110 110-111 111-112 112-116 116-117 117-120 120-121 121-125"),
T("0-4 4-8 8-11 11-12 12-16 16-19 19-20 20-24 24-25 25-31 32-34 34-40 40-46 46-47 47-54 58-62 62-66 66-72 73-78 82-85 85-86 86-92 92-94 94-95 95-98 98-103 105-109 109-110 110-114 114-115 115-119 119-121 121-122 122-123 123-128 128-129 129-130 130-134"),
T("0-4 4-8 8-9 9-15 20-23 23-25 25-31 31-36 36-44 45-46 46-47 47-50 50-51 51-52 52-56 62-64 64-65 65-68 68-72 72-76 76-78 78-79 79-83 91-96 97-99 99-103 106-110 110-112 112-115 115-116 116-119 119-124 129-131 131-133 133-136 136-137 137-142 142-145 145-146 146-147 147-152 156-157 157-159 159-161 161-163 163-167"),
T("1-5 5-6 6-8 8-12 12-13 13-14 14-22 24-25 25-26 26-30 30-32 32-36 36-37 37-38 38-42 42-46 46-53 59-61 61-68 68-69 69-72 72-80 81-84 84-87 87-88 88-91 91-92 92-100 100-104 104-110 110-112 112-116 116-120 120-122 122-126 132-133 133-138 142-144 144-145 145-147 147-149 149-152 152-153 153-155 155-156 156-158 158-163"),
]

def load(path):
    w = wave.open(path); assert w.getframerate() == SR and w.getnchannels() == 1
    return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768

def silences(x, thr_db=-42, min_len=0.09):
    hop = SR // 100
    db = np.array([20 * np.log10(np.sqrt(np.mean(x[i:i + hop] ** 2)) + 1e-9) for i in range(0, len(x), hop)])
    quiet = db < thr_db
    out, i = [], 0
    while i < len(quiet):
        if quiet[i]:
            j = i
            while j < len(quiet) and quiet[j]: j += 1
            if (j - i) * 0.01 >= min_len: out.append((i * 0.01, j * 0.01))
            i = j
        else: i += 1
    return out

def stretch(x, tempo):
    if abs(tempo - 1) < 0.01: return x
    p = subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-',
                        '-af', f'rubberband=tempo={tempo:.4f}:formant=preserved:pitchq=quality', '-f', 'f32le', '-'],
                       input=x.astype(np.float32).tobytes(), capture_output=True, check=True)
    return np.frombuffer(p.stdout, np.float32).copy()

voice = np.zeros(int(TL['total'] * SR), np.float32)
errors, tempos, prev_end = [], [], 0.0
for i in range(11):
    x = load(f'audio/leo/s{i+1:02d}.wav')
    L, D = LEO[i], DANI[i]
    words = SCRIPT[i].split()
    assert len(L) == len(D) == len(words), (i + 1, len(L), len(D), len(words))
    t0 = TL['segs'][i]['start']
    sil = silences(x)
    # pausas de Leo asignadas al límite de palabra más cercano
    cuts = {}
    for a, b in sil:
        if a < 0.05 or b > len(x) / SR - 0.05: continue
        k = min(range(1, len(L)), key=lambda k: abs((a + b) / 2 - (L[k - 1][1] + L[k][0]) / 2))
        if abs((a + b) / 2 - (L[k - 1][1] + L[k][0]) / 2) < 0.45 and (k not in cuts or b - a > cuts[k][1] - cuts[k][0]):
            cuts[k] = (a, b)
    marks = [0] + sorted(cuts) + [len(L)]
    head = sil[0][1] if sil and sil[0][0] < 0.05 else 0.0
    tail = sil[-1][0] if sil and sil[-1][1] > len(x) / SR - 0.05 else len(x) / SR

    def unit(a, b):
        on = cuts[a][1] if a else head
        off = cuts[b][0] if b < len(L) else tail
        want = D[b - 1][1] - D[a][0]
        tempo = float(np.clip((off - on) / max(want, 0.2), 0.92, 1.14))
        err = np.array([D[a][0] + (L[k][0] - on) / tempo - D[k][0] for k in range(a, b)])
        return on, off, tempo, err

    # pocas frases y ritmo parejo, sin que ninguna palabra se aleje de su subtítulo
    best = {0: (0.0, [0])}
    for j in range(1, len(marks)):
        opts = []
        for h in range(j):
            on, off, tempo, err = unit(marks[h], marks[j])
            late = max(0.0, (off - on) / tempo - (D[marks[j] - 1][1] - D[marks[h]][0]) - 0.3)
            cost = 3 * (tempo - 1) ** 2 + float((err ** 2).sum()) + 40 * float((np.maximum(np.abs(err) - 0.25, 0) ** 2).sum()) + 6 * late ** 2 + 0.03
            opts.append((best[h][0] + cost, best[h][1] + [j]))
        best[j] = min(opts)
    bounds = [marks[j] for j in best[len(marks) - 1][1]]
    for u in range(len(bounds) - 1):
        a, b = bounds[u], bounds[u + 1]
        on, off, tempo, _ = unit(a, b)
        s0, s1 = max(0, on - 0.03), min(len(x) / SR, off + 0.06)
        piece = stretch(x[int(s0 * SR):int(s1 * SR)], tempo)
        f = int(0.012 * SR)
        piece[:f] *= np.linspace(0, 1, f); piece[-f:] *= np.linspace(1, 0, f)
        at = t0 + D[a][0] - (on - s0) / tempo
        at = max(at, prev_end - 0.05)
        n = int(at * SR)
        voice[n:n + len(piece)] += piece[:len(voice) - n]
        prev_end = at + len(piece) / SR
        tempos.append(tempo)
        for k in range(a, b):
            said = at + (L[k][0] - s0) / tempo
            errors.append((said - (t0 + D[k][0]), i + 1, words[k]))

np.save('data/voice.npy', voice)
e = np.array([abs(v[0]) for v in errors])
print(f'frases {len(tempos)}  ritmo {min(tempos):.2f}-{max(tempos):.2f} (media {np.mean(tempos):.2f})')
print(f'desfase voz/subtítulo: medio {e.mean():.2f}s  p95 {np.percentile(e, 95):.2f}s  máx {e.max():.2f}s')
print('peores:', [(round(float(v[0]), 2), v[1], v[2]) for v in sorted(errors, key=lambda v: -abs(v[0]))[:8]])
print('fin de voz', round(prev_end, 2))
