/** Mensajes entre el panel y el servidor de desarrollo, que es el que puede escribir archivos. */
export const SAVE_REPLAY = 'factory-rejects:save-replay';
export const REPLAY_SAVED = 'factory-rejects:replay-saved';

export type ReplaySaved =
  /** `divergedAt` sale de repetir la partida en Node: `null` si salió idéntica. */
  { file: string; steps: number; divergedAt: number | null } | { error: string };
