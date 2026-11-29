/** Maps world coordinates to canvas pixels: uniform scale, centred, letterboxed. */
export interface View {
  scale: number;
  offsetX: number;
  offsetY: number;
}

/** Screen space kept free around the world, in CSS pixels (room for the corner controls). */
export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

const NO_INSETS: Insets = { top: 0, right: 0, bottom: 0, left: 0 };

export function computeView(
  canvasWidth: number,
  canvasHeight: number,
  worldWidth: number,
  worldHeight: number,
  insets: Insets = NO_INSETS,
): View {
  const w = Math.max(1, canvasWidth - insets.left - insets.right);
  const h = Math.max(1, canvasHeight - insets.top - insets.bottom);
  const scale = Math.min(w / worldWidth, h / worldHeight);
  return {
    scale,
    offsetX: insets.left + (w - worldWidth * scale) / 2,
    offsetY: insets.top + (h - worldHeight * scale) / 2,
  };
}

export function screenToWorld(view: View, sx: number, sy: number): { x: number; y: number } {
  return { x: (sx - view.offsetX) / view.scale, y: (sy - view.offsetY) / view.scale };
}
