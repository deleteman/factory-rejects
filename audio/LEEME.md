# Sonidos de Factory Rejects

Son provisorios: sirven para que cada cosa que pasa se oiga, no son los definitivos.

| Archivo        | Contenido                                                                |
| -------------- | ------------------------------------------------------------------------ |
| `efectos/`     | Un `.ogg` por sonido, con el nombre que usa el juego                     |
| `sonidos.json` | Volumen, espera mínima, variación de tono, y de qué pack y archivo salió |
| `licencias/`   | Una por pack. Todo es CC0                                                |

## Cambiar un sonido

1. Poné el `.ogg` nuevo en `efectos/`, con el mismo nombre.
2. En `sonidos.json`, poné su `pack` y su `original`, y ajustá `volumen` si hace falta.
3. Si es de otro pack, agregá su licencia en `licencias/`. Si un pack ya no se usa, borrá la suya.
4. Recargá el juego.

Las pruebas avisan si falta un archivo o una licencia, o si sobra alguno.

`cobertura-rota` junta tres originales. `critico` junta dos: un golpe y un crujido. A `paso`, `caida` y `disparo-enemigo` se les sacaron los agudos. A los originales se les sacó el silencio del principio, se los pasó a un solo canal y se les emparejó el volumen con ffmpeg. Qué suena con cada cosa está en `src/game/sound/pick-sounds.ts`.
