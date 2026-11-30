/** Ternkortet ses skråt oppefra: et tern er 64 x 32 pixel på skærmen (se design/README.md). */
export const TILE_W = 64;
export const TILE_H = 32;

/** Midten af ternet (col, row) på skærmen, med tern (0, 0) i (0, 0). */
export function tileToScreen(col: number, row: number): { x: number; y: number } {
  return { x: ((col - row) * TILE_W) / 2, y: ((col + row) * TILE_H) / 2 };
}
