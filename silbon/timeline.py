# Guion de "El Silbón" + tiempos por palabra de Leo -> data/timeline.json y data/voice.npy
import json, wave, numpy as np
SCRIPT = [
"Si de noche oye un silbido ahí mismo, junto a la oreja... tranquilo: todavía está lejos. Pero si lo oye lejísimos... no se mueva. Porque ya lo tiene a la espalda.",
"Esto pasó en Las Ánimas, un hato del Casanare donde la sabana no tiene fin, el verano raja la tierra y el viento no deja hablar. Allá encierran el ganado antes de que caiga el sol. Y después, nadie silba. Nadie.",
"Ramiro era el mejor vaquero del hato... y también el más alzado. Una tarde le gritó a su papá delante de todos, y le levantó la mano. La abuela Encarnación se santiguó. —Cuidado, mijo —dijo—. Así empezó el otro.",
"El otro fue un muchacho que le quitó la vida a su propio padre. Su abuelo lo amarró a un poste, lo castigó a rejo, le soltó un perro bravo y lo maldijo: —Vas a cargar los huesos de tu padre hasta el fin de los tiempos.",
"Ramiro se burló. Esa misma noche ensilló su caballo y se fue de parranda al otro lado del caño. Sonaban el arpa, el cuatro y las maracas, y él zapateó hasta la medianoche. Cuando salió, no había luna... y hasta los grillos se habían callado.",
"Entonces lo oyó. Siete notas, subiendo despacio. Clarito, ahí mismo, junto a la oreja. Ramiro soltó la carcajada: —Si suena cerca, es que está lejos. Y siguió su camino.",
"Al rato volvió a sonar. Pero ahora lejos, lejísimos, como al otro lado de la sabana. El caballo se frenó en seco, temblando. Y Ramiro miró hacia atrás.",
"Era más alto que las palmas. Flaco como un garabato, con un sombrero enorme que le tapaba la cara. Y al hombro, un costal que a cada paso sonaba: clac... clac... clac. Era el Silbón.",
"Ramiro galopó hasta la casa y trancó la puerta. Afuera, en el corredor, alguien descargó el costal... y empezó a contar los huesos. Uno. Dos. Tres.",
"La abuela prendió una vela. —Si nadie lo oye contar, al amanecer falta alguien en esta casa. Despiértense todos. Y usted, mijo, pida perdón. Ramiro, llorando, se arrodilló delante de su papá.",
"El viejo lo abrazó. Y Tigre, el perro de la casa, se puso a ladrar como loco. El conteo paró. Se oyó el costal volver al hombro, y unos pasos largos que se iban. Desde entonces, en Las Ánimas, nadie le alza la mano a su papá. ¿Y usted? Ese silbido... ¿lo oye cerca, o lejos?",
]
# inicio-fin de cada palabra, en décimas de segundo (transcripción de los audios de Leo)
def T(s): return [tuple(int(x) / 10 for x in p.split('-')) for p in s.split()]
TIMES = [
T("1-2 2-4 4-8 8-11 11-12 12-17 17-18 18-24 24-27 27-27 27-28 28-33 39-45 50-54 54-56 56-62 67-69 69-71 71-73 73-75 75-84 87-89 89-90 90-95 99-102 102-104 104-105 105-108 108-108 108-109 109-114"),
T("0-4 4-7 7-8 8-10 10-15 15-18 18-20 20-22 22-28 28-30 30-32 32-36 36-38 38-41 41-46 48-50 50-54 54-58 58-58 58-63 63-64 64-65 65-69 69-71 71-74 74-78 82-85 85-90 90-91 91-96 96-99 99-100 100-101 101-104 104-105 105-109 112-113 113-119 120-124 124-129 132-137"),
T("1-6 6-8 8-9 9-12 12-17 17-18 18-25 26-27 27-32 32-33 33-35 35-40 45-47 47-51 51-52 52-56 56-56 56-58 58-61 61-65 65-66 66-73 74-75 75-76 76-80 80-81 81-84 90-92 92-95 95-102 102-103 103-109 114-119 119-125 125-130 133-136 136-140 140-141 141-145"),
T("1-2 2-5 5-7 7-8 8-13 13-14 14-15 15-18 18-19 19-23 23-23 23-25 25-28 28-32 37-39 39-42 42-43 43-48 48-48 48-50 50-55 56-57 57-61 61-62 62-68 70-71 71-74 74-76 76-79 79-84 84-84 84-85 85-94 96-99 99-100 100-103 103-105 105-109 109-110 110-111 111-115 115-117 117-118 118-120 120-121 121-123 123-128"),
T("1-7 7-8 8-13 18-20 20-23 23-26 26-31 31-32 32-37 37-37 37-39 39-41 41-42 42-47 47-49 49-51 51-54 54-55 55-60 65-70 70-71 71-76 76-77 77-83 83-84 84-86 86-93 95-96 96-98 98-103 103-106 106-107 107-114 119-121 121-126 127-129 129-131 131-136 140-140 140-142 142-144 144-148 148-149 149-152 152-157"),
T("1-7 7-8 8-12 18-22 22-27 27-32 32-38 42-49 50-52 52-57 58-60 60-61 61-62 62-67 72-76 76-79 79-80 80-87 91-92 92-95 95-101 101-102 102-103 103-105 105-110 113-114 114-117 117-118 118-123"),
T("1-2 2-5 5-10 10-11 11-15 21-23 23-26 26-32 33-42 45-47 47-49 49-51 51-54 54-55 55-56 56-60 66-68 68-72 72-74 74-77 77-78 78-83 84-91 94-96 96-100 100-103 103-106 106-110"),
T("0-3 3-5 5-8 8-9 9-11 11-18 20-24 24-26 26-27 27-36 37-39 39-40 40-45 45-50 50-51 51-52 52-56 56-57 57-64 65-66 66-67 67-74 74-76 76-81 81-82 82-82 82-85 85-89 89-95 97-104 104-112 112-118 120-123 123-124 124-129"),
T("1-6 6-11 11-13 13-14 14-18 18-19 19-23 23-24 24-31 34-40 40-41 41-42 42-50 51-54 54-59 59-60 60-66 72-73 73-76 76-76 76-81 81-82 82-90 91-95 100-105 109-114"),
T("0-3 3-6 6-10 10-11 11-15 20-21 21-25 25-26 26-30 30-36 36-38 38-43 43-47 47-51 51-52 52-54 54-61 63-70 70-76 78-79 79-83 83-88 88-91 91-96 100-106 107-112 112-114 114-119 119-123 123-124 124-125 125-129"),
T("0-1 1-6 6-8 8-13 19-20 20-26 26-27 27-31 31-32 32-33 33-39 40-41 41-44 44-44 44-48 48-51 51-55 60-61 61-66 66-70 74-76 76-78 78-78 78-83 83-86 86-87 87-94 95-96 96-99 99-102 102-107 107-108 108-110 110-114 119-122 122-128 129-130 130-132 132-138 140-144 144-146 146-148 148-149 149-152 152-153 153-154 154-158 164-165 165-169 174-176 176-182 187-188 188-191 191-196 196-197 197-203"),
]
TOTAL = 177.0
INTRO = 1.8
GAPS = [1.6, 1.2, 1.3, 1.4, 1.4, 1.4, 1.6, 1.5, 1.5, 1.2]
# silencios extra dentro de un tramo (después de la palabra n) para que suene el silbido
INSERT = {(6, 2): 2.0, (7, 4): 1.7}
SR = 24000
def load(i):
    w = wave.open(f"audio/s{i+1:02d}.wav"); assert w.getframerate() == SR and w.getnchannels() == 1
    return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
voice = np.zeros(int(TOTAL * SR), np.float32)
segs = []; t = INTRO
for i, (txt, tm) in enumerate(zip(SCRIPT, TIMES)):
    a = load(i); words = txt.split()
    assert len(words) == len(tm), (i + 1, len(words), len(tm))
    tm = [list(x) for x in tm]
    for (si, k), sec in INSERT.items():
        if si == i + 1:
            cut = int((tm[k][1] + tm[k + 1][0]) / 2 * SR)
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
