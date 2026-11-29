/** Maps world coordinates to canvas pixels: uniform scale, centred, letterboxed. */
export interface View {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export function computeView(
  canvasWidth: number,
  canvasHeight: number,
  worldWidth: number,
  worldHeight: number,
): View {
  const scale = Math.min(canvasWidth / worldWidth, canvasHeight / worldHeight);
  return {
    scale,
    offsetX: (canvasWidth - worldWidth * scale) / 2,
    offsetY: (canvasHeight - worldHeight * scale) / 2,
  };
}
