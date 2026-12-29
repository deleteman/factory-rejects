declare module 'virtual:salas' {
  /** Las salas ya convertidas, por su ruta dentro de `content/`. Las arma `tools/tiled/`. */
  const rooms: Readonly<Record<string, unknown>>;
  export default rooms;
}
