import { z } from 'zod';

// Solo lo que se usa de los archivos de Tiled. Lo demás se ignora.

const offsets = { offsetx: z.number().optional(), offsety: z.number().optional() };

const objectSchema = z.object({
  id: z.int(),
  type: z.string().default(''),
  /** Número de pieza, con los bits altos para espejar. No está en los puntos. */
  gid: z.int().optional(),
  point: z.boolean().default(false),
  x: z.number(),
  y: z.number(),
  width: z.number().default(0),
  height: z.number().default(0),
  rotation: z.number().default(0),
});

const layerSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('tilelayer'),
    name: z.string(),
    data: z.array(z.int(), { error: 'el mapa tiene que guardarse con el formato de capa CSV' }),
    ...offsets,
  }),
  z.object({
    type: z.literal('objectgroup'),
    name: z.string(),
    objects: z.array(objectSchema),
    ...offsets,
  }),
]);

export const mapSchema = z.object({
  orientation: z.literal('orthogonal'),
  infinite: z.literal(false),
  width: z.int().positive(),
  height: z.int().positive(),
  tilewidth: z.int().positive(),
  tileheight: z.int().positive(),
  tilesets: z.array(z.object({ firstgid: z.int().positive(), source: z.string() })),
  layers: z.array(layerSchema),
});

const shapeSchema = z.object({
  x: z.number(),
  y: z.number(),
  width: z.number().default(0),
  height: z.number().default(0),
  rotation: z.number().default(0),
  // Solo aparecen si la forma no es un rectángulo.
  ellipse: z.unknown().optional(),
  polygon: z.unknown().optional(),
  polyline: z.unknown().optional(),
  capsule: z.unknown().optional(),
});

export const tilesetSchema = z.object({
  objectalignment: z.string().default('unspecified'),
  tiles: z.array(
    z.object({
      id: z.int(),
      type: z.string().default(''),
      image: z.string(),
      imagewidth: z.int(),
      imageheight: z.int(),
      /** El pedazo de la imagen que se usa. Sin esto, es toda. */
      width: z.int().optional(),
      height: z.int().optional(),
      properties: z.array(z.object({ name: z.string(), value: z.unknown() })).default([]),
      /** Las formas del editor de colisiones de Tiled. */
      objectgroup: z.object({ objects: z.array(shapeSchema) }).optional(),
    }),
  ),
});

export type TiledMap = z.infer<typeof mapSchema>;
export type TiledLayer = z.infer<typeof layerSchema>;
export type TiledObject = z.infer<typeof objectSchema>;
export type TiledShape = z.infer<typeof shapeSchema>;
