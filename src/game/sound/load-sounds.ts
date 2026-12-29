import Phaser from 'phaser';
import { SOUND_NAMES } from './pick-sounds';
import { SoundPlayer } from './sound-player';

const urls = import.meta.glob<string>('/audio/efectos/*.ogg', {
  eager: true,
  query: '?url',
  import: 'default',
});

/** Carga todos los sonidos. Uno que falla avisa en la consola, y el juego sigue sin él. */
export async function loadSounds(game: Phaser.Game): Promise<SoundPlayer> {
  const manager = game.sound;
  if (!(manager instanceof Phaser.Sound.WebAudioSoundManager)) return new SoundPlayer(null);
  await Promise.all(
    SOUND_NAMES.map(async (name) => {
      try {
        const url = urls[`/audio/efectos/${name}.ogg`];
        if (url === undefined) throw new Error(`Falta audio/efectos/${name}.ogg`);
        const response = await fetch(url);
        const sound = await manager.context.decodeAudioData(await response.arrayBuffer());
        game.cache.audio.add(name, sound);
      } catch (error) {
        console.error(`No se pudo cargar el sonido ${name}`, error);
      }
    }),
  );
  return new SoundPlayer(manager);
}
