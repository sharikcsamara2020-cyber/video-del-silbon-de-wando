# Une guion + tiempos por palabra + envolvente de voz -> data/timeline.json
import json, wave, numpy as np
SCRIPT = [
"—Nayeli, mija... venga. La niña reconoció la voz de su mamá, llamándola desde el monte. Se levantó descalza y salió a buscarla, sin ver que su mamá seguía dormida... justo a su lado.",
"Esto pasó en Punta Marimba, un caserío del Pacífico colombiano, donde las casas se paran sobre palos y la marea entra hasta debajo de las camas. Allá los niños aprenden a nadar casi antes que a caminar. Y aprenden otra cosa: de noche, al manglar no se va.",
"Rosaura, su mamá, vendía pescado de sol a sol. Esa tarde habían peleado. Nayeli quería unos zapatos, y no había con qué comprarlos. Se acostó llorando, sin darle las buenas noches.",
"Por eso, cuando oyó aquella voz tan dulce, no lo pensó. Allá estaba su mamá, entre las raíces, con el mismo turbante amarillo, sonriéndole. —Venga, que le tengo sus zapatos.",
"La niña corrió a abrazarla. Y entonces miró hacia abajo. De la falda salía un pie descalzo... y al otro lado, un molinillo de madera, hundido en el barro. Era la Tunda.",
"Quiso gritar, pero la mujer le metió en la boca un camarón caliente. Y con el primer bocado, Nayeli olvidó su nombre, su casa y la cara de su mamá. La Tunda se la llevó monte adentro, riéndose bajito.",
"Al amanecer, Rosaura encontró la cama vacía. La buscaron en la playa, en los esteros, debajo de las casas. Solo hallaron huellas en el barro: unos piecitos de niña... y al lado, un pie y un hueco redondo.",
"Don Bonifacio, el tamborero más viejo del pueblo, se quitó el sombrero. —Se la entundaron —dijo—. Con machete no se puede. La Tunda solo le teme a una cosa: al tambor de la gente que quiere de verdad.",
"Esa noche, todo el pueblo entró al manglar en canoas, con bombos, cununos y antorchas. Tocaron durante horas. Nada. Hasta que Rosaura, con la voz rota, empezó a cantar la canción con la que dormía a su niña.",
"Los tambores se callaron. Entre las raíces apareció Nayeli, de la mano de su mamá. Pero su mamá estaba allí, en la canoa. —Mija, soy yo —dijeron las dos al mismo tiempo. La niña miró a una, miró a la otra... y les miró los pies.",
"Saltó a los brazos de la verdadera, y la Tunda se hundió en el monte pegando alaridos. Desde entonces, en Punta Marimba, cuando alguien lo llama de noche, nadie contesta sin mirarle primero los pies. ¿Y usted? ¿Ya le miró los pies a quien lo está llamando?",
]
# tiempos [inicio, fin] en décimas de segundo, medidos con la transcripción
def T(s): return [tuple(int(x)/10 for x in p.split('-')) for p in s.split()]
TIMES = [
T("1-6 7-14 16-19 27-28 28-31 31-35 35-36 36-38 38-39 39-40 40-44 45-50 50-53 53-54 54-58 64-65 65-69 69-74 74-74 74-77 77-78 78-85 86-88 88-90 90-91 91-92 92-95 95-99 99-105 108-112 112-112 112-114 114-117"),
T("1-5 5-8 8-9 9-13 13-18 21-23 23-28 28-30 30-35 35-42 43-46 46-48 48-51 51-52 52-56 56-59 59-64 65-66 66-66 66-70 70-74 74-76 76-80 80-81 81-82 82-91 92-95 95-96 96-100 100-104 104-104 104-108 108-111 111-114 114-116 116-116 116-122 125-126 126-130 130-132 132-137 140-141 141-146 148-149 149-156 156-159 159-161 161-163"),
T("1-6 6-7 7-12 13-17 17-22 22-23 23-24 24-26 26-31 33-35 35-39 39-41 41-47 49-53 53-56 56-58 58-64 65-66 66-66 66-69 69-71 71-72 72-79 83-84 84-88 88-93 94-96 96-99 99-100 100-103 103-107"),
T("1-2 2-5 5-9 9-11 11-14 14-16 16-19 19-25 26-28 28-29 29-33 39-41 41-45 45-46 46-51 52-55 55-57 57-64 66-67 67-68 68-72 72-77 77-83 84-93 99-103 103-105 105-106 106-108 108-110 110-115"),
T("1-2 2-5 5-10 10-10 10-16 23-24 24-28 28-31 31-33 33-37 42-43 43-44 44-48 48-51 51-52 52-54 54-60 64-65 65-66 66-68 68-73 74-75 75-80 80-81 81-86 86-91 91-92 92-93 93-96 102-104 104-105 105-109"),
T("1-4 4-12 12-14 14-15 15-18 18-19 19-22 22-23 23-24 24-27 27-29 29-33 33-40 44-45 45-46 46-47 47-51 51-56 57-61 61-66 66-66 66-71 72-74 74-79 80-81 81-82 82-85 85-86 86-87 87-91 96-98 98-101 101-102 102-103 103-106 106-110 110-115 116-122 122-127"),
T("1-1 1-11 12-17 17-21 21-22 22-24 24-29 35-36 36-40 40-41 41-42 42-48 48-50 50-51 51-58 58-62 62-63 63-64 64-70 74-76 76-80 80-83 83-84 84-85 85-92 93-96 96-101 101-102 102-107 109-110 110-111 111-116 116-119 119-121 121-123 123-124 124-127 127-132"),
T("1-2 2-11 11-12 12-18 18-20 20-23 23-24 24-31 32-33 33-36 36-37 37-41 47-49 49-50 50-57 59-65 68-70 70-74 74-75 75-76 76-80 86-87 87-90 90-93 93-94 94-97 97-98 98-100 100-105 108-110 110-114 114-115 115-116 116-120 120-122 122-125 125-126 126-130"),
T("1-2 2-8 9-11 11-12 12-16 16-18 18-20 20-24 24-25 25-31 32-34 34-40 41-46 46-46 46-54 58-62 62-66 66-71 73-77 81-84 84-85 85-91 91-92 92-93 93-96 96-101 102-106 106-106 106-110 110-111 111-116 116-117 117-118 118-119 119-124 124-124 124-125 125-129"),
T("1-2 2-7 7-8 8-13 18-22 22-23 23-28 28-32 32-38 38-40 40-41 41-43 43-43 43-44 44-48 52-54 54-55 55-58 58-61 61-65 66-68 68-69 69-72 79-84 84-86 86-88 93-97 97-99 99-101 101-102 102-105 105-109 116-117 117-120 120-123 123-123 123-127 129-132 132-132 132-134 134-138 141-142 142-144 144-146 146-148 148-150"),
T("1-4 4-4 4-6 6-10 10-11 11-12 12-18 21-22 22-23 23-27 27-28 28-31 31-32 32-33 33-38 38-42 42-50 52-54 54-62 63-64 64-68 68-74 75-78 78-82 82-83 83-85 85-86 86-91 92-96 96-102 102-104 104-108 108-112 112-114 114-117 123-124 124-128 134-136 136-137 137-139 139-141 141-144 144-144 144-146 146-147 147-149 149-154"),
]
TOTAL = 177.0
INTRO = 1.0
GAPS = [2.4,2.2,2.2,2.2,2.6,2.4,2.4,2.4,3.4,2.8]
SR = 24000
def load(i):
    w = wave.open(f"audio/s{i+1:02d}.wav"); assert w.getframerate()==SR and w.getnchannels()==1
    return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32)/32768
voice = np.zeros(int(TOTAL*SR), np.float32)
segs=[]; t=INTRO
for i,(txt,tm) in enumerate(zip(SCRIPT,TIMES)):
    a=load(i); words=txt.split()
    words=[w for w in words]
    assert len(words)==len(tm), (i+1,len(words),len(tm))
    n=int(t*SR); voice[n:n+len(a)] += a
    segs.append(dict(i=i+1,start=round(t,3),end=round(t+len(a)/SR,3),words=[dict(w=w,s=round(t+s,3),e=round(t+max(e,s+0.08),3)) for w,(s,e) in zip(words,tm)]))
    t += len(a)/SR + (GAPS[i] if i < len(GAPS) else 0)
print("fin de voz", round(t,2))
assert t < TOTAL-2.5
FPS=24
hop=SR//FPS
env=[float(np.sqrt(np.mean(voice[k*hop:(k+1)*hop]**2))) for k in range(int(TOTAL*FPS))]
m=np.percentile([e for e in env if e>0.01],90)
env=[round(min(1,e/m),3) for e in env]
# subtítulos: grupos cortos, como en la referencia
chunks=[]
for s in segs:
    cur=[]
    for w in s['words']:
        L=len(" ".join(x['w'] for x in cur+[w]))
        if cur and (L>30 or len(cur)>=6): chunks.append(cur); cur=[]
        cur.append(w)
        if w['w'][-1] in '.?!:' or (w['w'][-1] in ',—' and len(" ".join(x['w'] for x in cur))>=14): chunks.append(cur); cur=[]
    if cur: chunks.append(cur)
out=[]
for k,c in enumerate(chunks):
    nxt = chunks[k+1][0]['s'] if k+1<len(chunks) else TOTAL
    out.append(dict(s=c[0]['s'], e=round(min(nxt, c[-1]['e']+0.9),3), words=c))
np.save("data/voice.npy", voice)
json.dump(dict(total=TOTAL,fps=FPS,segs=[dict(i=s['i'],start=s['start'],end=s['end']) for s in segs],chunks=out,env=env,words={s['i']:s['words'] for s in segs}), open("data/timeline.json","w"), ensure_ascii=False)
for s in segs: print(s['i'], s['start'], s['end'])
