# uso: python3 timeline.py 1|2|3  -> data/pN.json y data/pN_voice.npy
import sys, json, wave, numpy as np
from align import align
exec(open('guion.py').read())
N = int(sys.argv[1]); SCRIPT = [P1, P2, P3][N - 1]
TOTAL, INTRO, VOICE_END = 178.0, 1.8, 171.6
# silencios dentro de un tramo, después de la palabra indicada (para que se vea y se oiga la escena)
INSERT = {1: {(1, 'quiera.'): 1.3, (5, 'río.'): 2.2, (6, 'juró:'): 0.7, (14, 'moneda.'): 1.0, (15, 'freno.'): 2.2, (15, 'pie.'): 1.6},
          2: {(2, 'dijo:'): 1.4, (4, 'suelo.'): 1.4, (6, 'oyó:'): 0.8, (8, 'abajo.'): 2.0, (10, 'preguntó:'): 1.0},
          3: {}}[N]
SR = 24000
def load(i):
    w = wave.open(f"audio/p{N}_s{i+1:02d}.wav"); assert w.getframerate() == SR and w.getnchannels() == 1
    return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
def quiet_cut(a, lo, hi, win=0.06):
    w = int(win * SR); best = None
    for i in range(int(lo * SR), max(int(lo * SR) + 1, int(hi * SR) - w), SR // 200):
        e = float(np.mean(a[i:i + w] ** 2))
        if best is None or e < best[0]: best = (e, i + w // 2)
    return best[1]
audios = [load(i) for i in range(len(SCRIPT))]
talk = sum(len(a) for a in audios) / SR
extra = sum(INSERT.values())
gap = (VOICE_END - INTRO - talk - extra) / (len(SCRIPT) - 1)
print('voz %.1f s, silencio entre tramos %.2f s' % (talk, gap))
assert 0.6 < gap < 3.2
voice = np.zeros(int(TOTAL * SR), np.float32)
segs = []; t = INTRO
for i, (txt, a) in enumerate(zip(SCRIPT, audios)):
    words = txt.split()
    tm = [list(x) for x in align(f"audio/p{N}_s{i+1:02d}.wav", txt)]
    for (si, word), sec in INSERT.items():
        if si == i + 1:
            k = words.index(word)
            cut = quiet_cut(a, max(tm[k][0] + 0.1, tm[k][1] - 0.12), tm[k + 1][0] + 0.12)
            tm[k][1] = min(tm[k][1], cut / SR)
            a = np.concatenate([a[:cut], np.zeros(int(sec * SR), np.float32), a[cut:]])
            for j in range(k + 1, len(tm)): tm[j] = [tm[j][0] + sec, tm[j][1] + sec]
    n = int(t * SR); voice[n:n + len(a)] += a
    segs.append(dict(i=i + 1, start=round(t, 3), end=round(t + len(a) / SR, 3), words=[dict(w=w, s=round(t + s, 3), e=round(t + max(e, s + 0.08), 3)) for w, (s, e) in zip(words, tm)]))
    t += len(a) / SR + gap
FPS = 24
hop = SR // FPS
env = [float(np.sqrt(np.mean(voice[k * hop:(k + 1) * hop] ** 2))) for k in range(int(TOTAL * FPS))]
m = np.percentile([e for e in env if e > 0.01], 90)
env = [round(min(1, e / m), 3) for e in env]
chunks = []
for s in segs:
    cur = []
    for w in s['words']:
        L = len(" ".join(x['w'] for x in cur + [w]))
        if cur and (L > 30 or len(cur) >= 6): chunks.append(cur); cur = []
        cur.append(w)
        if w['w'][-1] in '.?!:' or (w['w'][-1] in ',—' and len(" ".join(x['w'] for x in cur)) >= 14): chunks.append(cur); cur = []
    if cur: chunks.append(cur)
out = []
for k, c in enumerate(chunks):
    nxt = chunks[k + 1][0]['s'] if k + 1 < len(chunks) else TOTAL
    out.append(dict(s=c[0]['s'], e=round(min(nxt, c[-1]['e'] + 0.9), 3), words=c))
np.save(f"data/p{N}_voice.npy", voice)
json.dump(dict(total=TOTAL, fps=FPS, end=round(segs[-1]['end'], 3), segs=[dict(i=s['i'], start=s['start'], end=s['end']) for s in segs], chunks=out, env=env, words={s['i']: s['words'] for s in segs}), open(f"data/p{N}.json", "w"), ensure_ascii=False)
for s in segs: print(s['i'], s['start'], s['end'], ' '.join('%s@%.1f' % (w['w'], w['s']) for w in s['words']))
