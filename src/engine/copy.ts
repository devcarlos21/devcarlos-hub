// Engine UI microcopy (see docs/design.md). Content copy lives in src/content.ts.
export const ui = {
  hint: 'Elige un piso. Cada puerta es una parte de mi trabajo.',
  back: 'Al pasillo',
  backShort: 'Pasillo',
  elevator: 'Elevador',
  goUp: (code: string) => `Subir al ${code}`,
  goDown: (code: string) => `Bajar al ${code}`,
  here: 'Estás aquí',
  loading: 'Revisando neumáticos…',
  notFound: 'Este piso no existe. Te regreso al lobby.',
  backInHall: 'De vuelta en el pasillo. Elige un piso.',
  towerLabel: 'Pisos del edificio',
  quickIndex: 'Índice',
  introStage: 'SS1 · LA TORRE',
  introLabel: 'Control horario',
  introGo: '¡VÁMONOS!',
  introSkip: 'Toca o presiona una tecla para saltar',
  // Template credit (footer). Keeping it is appreciated, not required (MIT).
  credit: { before: 'Hecho con la plantilla', name: 'La Torre', by: 'de', author: 'devcarlos21', url: 'https://github.com/devcarlos21/devcarlos-hub', authorUrl: 'https://github.com/devcarlos21' },
}
