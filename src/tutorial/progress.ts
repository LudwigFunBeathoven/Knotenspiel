import { MISSION_IDS, type MissionId } from './types';

export type MissionStatus = 'offen' | 'geschafft' | 'gesperrt';

interface Saved {
  done: MissionId[];
  unlockAll: boolean;
  /** The start screen was shown once in this browser (the tutorial is then no longer highlighted). */
  seen: boolean;
}

const KEY = 'kn-tutorial';

/**
 * Tutorial progress (REQ-N7.04): mission n+1 opens after mission n; "Alle freischalten" opens all.
 * Kept in localStorage; every access is guarded. Without storage all missions are open.
 */
export class Progress {
  private data: Saved = { done: [], unlockAll: false, seen: false };
  private readonly available: boolean;

  constructor(private readonly storage: Pick<Storage, 'getItem' | 'setItem'> | null) {
    let ok = storage !== null;
    try {
      const text = storage?.getItem(KEY);
      if (text) {
        const raw = JSON.parse(text) as Partial<Saved>;
        this.data = {
          done: Array.isArray(raw.done) ? raw.done.filter((x): x is MissionId => MISSION_IDS.includes(x as MissionId)) : [],
          unlockAll: raw.unlockAll === true,
          seen: raw.seen === true,
        };
      }
    } catch {
      ok = false;
    }
    this.available = ok;
  }

  status(id: MissionId): MissionStatus {
    if (this.data.done.includes(id)) return 'geschafft';
    if (!this.available || this.data.unlockAll || id === 1 || this.data.done.includes((id - 1) as MissionId)) return 'offen';
    return 'gesperrt';
  }

  /** First start of this browser: the tutorial is highlighted. */
  firstVisit(): boolean {
    return !this.data.seen;
  }

  markSeen(): void {
    this.data.seen = true;
    this.save();
  }

  complete(id: MissionId): void {
    if (!this.data.done.includes(id)) this.data.done.push(id);
    this.save();
  }

  unlockAll(): void {
    this.data.unlockAll = true;
    this.save();
  }

  private save(): void {
    try {
      this.storage?.setItem(KEY, JSON.stringify(this.data));
    } catch {
      // Storage unavailable: progress lives only for this page.
    }
  }
}
