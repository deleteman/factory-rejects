import { z } from 'zod';
import sheet from '../../../audio/sonidos.json';
import { SOUND_NAMES } from './pick-sounds';

/** Cómo suena cada archivo de `audio/efectos/`, y de dónde salió. */
const soundSheetSchema = z.record(
  z.enum(SOUND_NAMES),
  z.strictObject({
    /** De 0 a 1, contra los demás. */
    volumen: z.number().min(0).max(1),
    /** En segundos, lo mínimo entre una vez y la siguiente. */
    espera: z.number().nonnegative(),
    /** Cuánto más grave o más agudo puede salir, para que repetido no canse. En centésimas de semitono. */
    variacion: z.number().nonnegative(),
    /** Su archivo en `audio/licencias/`, sin la extensión. */
    pack: z.string(),
    /** Cómo se llama en el pack. */
    original: z.string(),
  }),
);

export const soundSheet = soundSheetSchema.parse(sheet);
