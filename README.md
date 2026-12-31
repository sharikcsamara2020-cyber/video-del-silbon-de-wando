# video-del-silbon-de-wando

Videos animados en 3D (verticales, 1080×1920) de leyendas colombianas.

| Carpeta | Historia | Estado |
| --- | --- | --- |
| raíz (`web/`, `audio/`, `data/`) | La Tunda | terminado |
| `silbon/` | El Silbón | terminado |
| `guando/` | El Guando | terminado |
| `candileja/` | La Candileja, 3 partes | partes 1 y 2 terminadas; falta la voz de la parte 3 (`data/p3.json` es provisional) |
| `cura/` | El Cura sin Cabeza | muestra y guion; falta la voz |

Los videos, las portadas, los paquetes instalados y demás archivos generados no se guardan aquí.

## Para volver a generarlos

Hace falta Node, Playwright con Chromium, ffmpeg, Python (numpy, scipy, Pillow) y espeak-ng.

```sh
npm install                        # una sola vez, en la raíz
export NODE_PATH=$(npm root -g)    # donde está Playwright

python3 timeline.py && python3 voz_leo.py && ./full.sh      # La Tunda
cd silbon && python3 timeline.py && ./full.sh               # El Silbón (igual en guando/)
cd candileja && python3 timeline.py 1 && ./full.sh 1        # La Candileja, parte 1
cd cura && python3 wind.py && QS=vuelo=1 RS=1.0 node render.js video 0 264 muestra.mp4
```

La fuente Figtree se distribuye con su licencia (`LICENSE-Figtree.txt`).
