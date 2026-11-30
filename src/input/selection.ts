import type { GameState, Owner } from '../sim/types';

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Planets selected for a joint send (REQ-N2.09). Pure model without DOM. */
export class Selection {
  private ids: string[] = [];

  list(): readonly string[] {
    return this.ids;
  }

  has(id: string): boolean {
    return this.ids.includes(id);
  }

  clear(): void {
    this.ids = [];
  }

  /** Replaces the selection with the owner's planets whose centre lies in the box (world units). */
  selectBox(state: GameState, owner: Owner, box: Box): void {
    const [xa, xb] = [Math.min(box.x0, box.x1), Math.max(box.x0, box.x1)];
    const [ya, yb] = [Math.min(box.y0, box.y1), Math.max(box.y0, box.y1)];
    this.ids = state.planets.filter((p) => p.owner === owner && p.x >= xa && p.x <= xb && p.y >= ya && p.y <= yb).map((p) => p.id);
  }

  /** Drops planets that no longer belong to the owner. */
  prune(state: GameState, owner: Owner): void {
    this.ids = this.ids.filter((id) => state.planets.some((p) => p.id === id && p.owner === owner));
  }

  /** Sources for a send from `anchorId`: the whole selection if it contains the anchor, else the anchor alone. */
  sourcesFor(anchorId: string): string[] {
    return this.has(anchorId) ? [...this.ids] : [anchorId];
  }
}
