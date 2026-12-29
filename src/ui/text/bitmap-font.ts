import type Phaser from 'phaser';
import { z } from 'zod';

/** Las letras chicas son para lo que se lee con calma; las grandes, para lo que se ve de reojo. */
export const FONTS = { small: 'letras/chica', large: 'letras/grande' } as const;

/** Lo que dice el JSON de una hoja de letras: una celda por letra, en el orden de `letras`. */
export const fontSheetSchema = z.object({
  ancho: z.int().positive(),
  alto: z.int().positive(),
  columnas: z.int().positive(),
  /** Dónde empieza la letra adentro de su celda, que deja lugar para el borde. */
  ancla: z.tuple([z.int(), z.int()]),
  cuerpo: z.int().positive(),
  letras: z.string().min(1),
  /** Cuánto ocupa cada letra en el renglón. */
  avances: z.array(z.int().nonnegative()),
});
type FontSheet = z.infer<typeof fontSheetSchema>;

/** Arma los datos que Phaser necesita para escribir con una hoja de letras. */
export function bitmapFont(
  name: string,
  sheet: FontSheet,
  image: { width: number; height: number },
): Phaser.Types.GameObjects.BitmapText.BitmapFontData {
  const { ancho: width, alto: height, columnas, ancla, cuerpo, letras, avances } = sheet;
  const letters = Array.from(letras);
  if (letters.length !== avances.length) {
    throw new Error(`${name}.json: hay ${letters.length} letras y ${avances.length} avances`);
  }
  const chars = letters.map((letter, index) => {
    const x = (index % columnas) * width;
    const y = Math.floor(index / columnas) * height;
    const char = {
      ...{ x, y, width, height },
      centerX: Math.floor(width / 2),
      centerY: Math.floor(height / 2),
      xOffset: -ancla[0],
      yOffset: -ancla[1],
      xAdvance: avances[index] ?? 0,
      ...{ data: {}, kerning: {} },
      // Phaser cuenta la altura de la textura desde abajo.
      ...{ u0: x / image.width, v0: 1 - y / image.height },
      ...{ u1: (x + width) / image.width, v1: 1 - (y + height) / image.height },
    };
    return [letter.charCodeAt(0), char] as const;
  });
  return {
    font: name,
    size: cuerpo,
    lineHeight: height,
    retroFont: false,
    chars: Object.fromEntries(chars),
  };
}
