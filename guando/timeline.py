# Guion de "El Guando" + tiempos por palabra de Leo -> data/timeline.json y data/voice.npy
import json, wave, numpy as np
SCRIPT = [
"Si a medianoche oye crujir unas guaduas en la calle... no abra la ventana. Y si ve a cuatro hombres cargando un muerto, por lo que más quiera: no les ofrezca el hombro.",
"Esto pasó en San Roque, un pueblo frío en las montañas del Huila, de calles empedradas y neblina hasta las rodillas. Allá, cuando dan las doce, ni los perros se asoman.",
"Todo empezó con don Próspero, el hombre más rico y más tacaño del pueblo. No le regalaba a nadie ni un vaso de agua. El día que se murió, nadie lloró. Y nadie quiso cargarlo.",
"Al fin, cuatro peones aceptaron por unas monedas. Lo amarraron a un guando, una camilla de guaduas, y salieron bajo el aguacero. Pero el muerto pesaba cada vez más. Y en mitad del puente, renegando, lo botaron al río. Sin cruz y sin rezo.",
"Años después, Julián, un muchacho bueno para el trago y malo para creer, salió de la tienda a medianoche. Don Evaristo, el viejo sacristán, le gritó desde el atrio: —Váyase por el otro lado, mijo. Hoy pasa el Guando.",
"Julián se rió y siguió derecho. Entonces lo oyó. Chiqui, chaca... chiqui, chaca. De la neblina salieron cuatro hombres descalzos, con el sombrero hasta los ojos, cargando un bulto envuelto en una sábana.",
"El último venía doblado, sin poder más. —Si me paga, yo le ayudo —dijo Julián. El hombre no respondió. Le puso en la palma una moneda mojada... y le cedió el palo.",
"Apenas lo puso en el hombro, sintió que cargaba una montaña. Quiso soltarlo y no pudo: la mano se le había quedado pegada al palo. Y el que iba adelante volteó a mirarlo. No tenía ojos.",
"En mitad del puente, la sábana se movió. El muerto se sentó despacio, chorreando agua. —Usted ya cobró —le dijo don Próspero—. Ahora me carga hasta el fin de los tiempos.",
"Don Evaristo tocó las campanas, bajó con un cirio y gritó: —¡Rece, muchacho! ¡Que a ese muerto nadie le ha rezado! Y Julián, llorando, empezó el padrenuestro.",
"Al decir amén, la guadua le soltó la mano. Los cuatro se hundieron en la neblina del río. Julián abrió el puño: la moneda era un pedazo de hueso. Y usted... si esta noche oye chiqui, chaca, frente a su puerta... ¿se asomaría?",
]
# inicio-fin de cada palabra, en décimas de segundo (transcripción de los audios de Leo)
def T(s): return [tuple(int(x) / 10 for x in p.split('-')) for p in s.split()]
TIMES = [
T("1-2 2-3 3-11 11-14 14-18 18-22 22-26 26-28 28-29 29-36 37-40 40-43 43-44 44-50 56-56 56-58 58-59 59-60 60-65 65-69 69-74 74-75 75-82 83-85 85-86 86-87 87-90 90-96 98-100 100-102 102-107 107-108 108-112"),
T("0-4 4-7 7-8 8-11 11-16 17-18 18-22 22-26 26-27 27-28 28-34 34-35 35-40 43-44 44-48 48-56 56-56 56-61 61-63 63-65 65-71 75-80 81-84 84-85 85-87 87-93 94-95 95-97 97-101 101-102 102-107"),
T("0-3 3-8 8-9 9-12 12-18 20-21 21-24 24-27 27-31 31-32 32-34 34-39 39-40 40-44 50-52 52-53 53-58 58-58 58-62 62-64 64-65 65-68 68-70 70-74 77-79 79-81 81-82 82-83 83-88 88-92 92-96 100-101 101-104 104-107 107-113"),
T("0-1 1-7 8-12 12-16 16-21 21-23 23-25 25-32 32-34 34-40 40-40 40-42 42-48 48-51 51-55 55-56 56-64 64-65 65-70 70-72 72-73 73-80 83-85 85-86 86-90 90-94 94-97 97-98 98-103 106-107 107-108 108-112 112-114 114-119 119-128 129-131 131-135 135-136 136-142 143-145 145-150 150-151 151-153 153-158"),
T("1-4 4-9 9-15 16-17 17-22 22-25 25-28 28-29 29-33 33-34 34-37 37-39 39-46 47-50 50-51 51-52 52-56 56-57 57-65 69-71 71-78 78-79 79-83 83-91 91-93 93-96 96-100 100-101 101-105 110-115 115-117 117-118 118-120 120-123 123-128 130-132 132-135 135-136 136-141"),
T("1-5 5-7 7-10 10-11 11-14 14-20 24-30 30-31 31-33 40-45 45-52 53-58 58-60 66-67 67-68 68-72 72-77 77-82 82-85 85-94 94-96 96-97 97-101 101-104 104-106 106-112 112-117 117-118 118-122 122-127 127-128 128-130 130-134"),
T("1-2 2-6 6-10 10-16 16-19 19-22 22-26 31-33 33-34 34-38 39-40 40-41 41-46 47-50 50-55 60-62 62-65 65-66 66-74 76-78 78-81 81-82 82-83 83-87 87-89 89-93 93-100 103-104 104-105 105-109 109-110 110-114"),
T("1-5 5-6 6-9 9-10 10-11 11-17 17-21 21-22 22-26 26-28 28-34 40-42 42-49 49-50 50-51 51-56 59-60 60-63 63-64 64-65 65-68 68-72 72-76 76-77 77-83 84-85 85-86 86-87 87-90 90-95 95-99 99-100 100-106 108-110 110-114 114-119"),
T("0-2 2-5 5-7 7-13 13-14 14-19 19-20 20-24 30-32 32-36 36-37 37-40 40-48 49-54 54-59 65-68 68-70 70-76 76-77 77-80 80-82 82-92 92-95 95-97 97-101 101-103 103-104 104-106 106-107 107-109 109-115"),
T("1-2 2-8 8-11 11-12 12-21 21-24 24-26 26-27 27-32 32-33 33-41 42-47 47-54 56-58 58-58 58-61 61-65 65-69 69-71 71-72 72-80 81-82 82-88 88-95 95-99 99-100 100-108"),
T("1-2 2-5 5-10 10-12 12-17 17-18 18-21 21-22 22-27 31-33 33-37 37-38 38-42 42-43 43-44 44-49 49-51 51-59 59-63 63-66 66-66 66-73 74-75 75-80 80-82 82-83 83-87 87-88 88-96 97-98 98-105 106-108 108-111 111-114 114-117 117-121 121-126 126-129 129-130 130-131 131-138 139-141 141-147"),
]
TOTAL = 177.0
INTRO = 1.8
GAPS = [2.2, 2.0, 1.6, 2.0, 2.0, 2.4, 2.0, 1.8, 1.8, 2.2]
# silencios extra dentro de un tramo (después de la palabra n): guaduas, campanas, río
INSERT = {(6, 8): 2.2, (6, 12): 2.0, (9, 7): 1.6, (10, 4): 1.6, (11, 17): 1.8}
SR = 24000
def load(i):
    w = wave.open(f"audio/s{i+1:02d}.wav"); assert w.getframerate() == SR and w.getnchannels() == 1
    return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
def quiet_cut(a, lo, hi, win=0.06):
    w = int(win * SR); best = None
    for i in range(int(lo * SR), max(int(lo * SR) + 1, int(hi * SR) - w), SR // 200):
        e = float(np.mean(a[i:i + w] ** 2))
        if best is None or e < best[0]: best = (e, i + w // 2)
    print('corte en', round(best[1] / SR, 2), 'nivel', round(10 * np.log10(best[0] + 1e-12), 1), 'dB')
    return best[1]
voice = np.zeros(int(TOTAL * SR), np.float32)
segs = []; t = INTRO
for i, (txt, tm) in enumerate(zip(SCRIPT, TIMES)):
    a = load(i); words = txt.split()
    assert len(words) == len(tm), (i + 1, len(words), len(tm))
    tm = [list(x) for x in tm]
    for (si, k), sec in INSERT.items():
        if si == i + 1:
            cut = quiet_cut(a, tm[k][0] + 0.12, tm[k + 1][0] + 0.15)
            tm[k][1] = min(tm[k][1], cut / SR)
            a = np.concatenate([a[:cut], np.zeros(int(sec * SR), np.float32), a[cut:]])
            for j in range(k + 1, len(tm)): tm[j] = [tm[j][0] + sec, tm[j][1] + sec]
    n = int(t * SR); voice[n:n + len(a)] += a
    segs.append(dict(i=i + 1, start=round(t, 3), end=round(t + len(a) / SR, 3), words=[dict(w=w, s=round(t + s, 3), e=round(t + max(e, s + 0.08), 3)) for w, (s, e) in zip(words, tm)]))
    t += len(a) / SR + (GAPS[i] if i < len(GAPS) else 0)
print("fin de voz", round(t, 2))
assert t < TOTAL - 4.5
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
np.save("data/voice.npy", voice)
json.dump(dict(total=TOTAL, fps=FPS, end=round(t, 3), segs=[dict(i=s['i'], start=s['start'], end=s['end']) for s in segs], chunks=out, env=env, words={s['i']: s['words'] for s in segs}), open("data/timeline.json", "w"), ensure_ascii=False)
for s in segs: print(s['i'], s['start'], s['end'])
