import { describe, expect, it } from 'vitest';
import players from '../../../content/jugadores.json';
import testRoom from '../../../content/sala-de-prueba.json';
import { parseContent } from './parse-content';

const validFiles = { 'jugadores.json': players, 'sala-de-prueba.json': testRoom };

describe('contenido del juego', () => {
  it('un jugador corre a 165 píxeles por segundo', () => {
    expect(parseContent(validFiles).players.runSpeed).toBe(165);
  });

  it('el cuerpo de un jugador es un círculo de 8 píxeles de radio', () => {
    expect(parseContent(validFiles).players.bodyRadius).toBe(8);
  });

  it('la sala de prueba ocupa una pantalla de 640 × 360', () => {
    expect(parseContent(validFiles).testRoom).toEqual({ width: 640, height: 360 });
  });
});

describe('un dato inválido nombra el archivo y el campo', () => {
  it.each([
    ['un texto en lugar de un número', { ...players, runSpeed: '165' }, 'runSpeed'],
    ['una velocidad negativa', { ...players, runSpeed: -1 }, 'runSpeed'],
    ['un campo que falta', { ...players, bodyRadius: undefined }, 'bodyRadius'],
    ['un campo mal escrito', { ...players, runSped: 165 }, 'runSped'],
  ])('%s', (_name, invalidPlayers, field) => {
    const parse = () => parseContent({ ...validFiles, 'jugadores.json': invalidPlayers });
    expect(parse).toThrow('content/jugadores.json');
    expect(parse).toThrow(field);
  });

  it('avisa todos los errores juntos, no solo el primero', () => {
    const parse = () =>
      parseContent({
        'jugadores.json': { ...players, runSpeed: 0 },
        'sala-de-prueba.json': { ...testRoom, width: 0 },
      });
    expect(parse).toThrow('runSpeed');
    expect(parse).toThrow('width');
  });

  it('un archivo que falta', () => {
    expect(() => parseContent({ 'jugadores.json': players })).toThrow(
      'content/sala-de-prueba.json: falta el archivo',
    );
  });

  it('un archivo que nadie lee', () => {
    expect(() => parseContent({ ...validFiles, 'jugadore.json': players })).toThrow(
      'content/jugadore.json: no tiene un esquema',
    );
  });
});
