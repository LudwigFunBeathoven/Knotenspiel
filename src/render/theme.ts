import type { Owner } from '../sim/types';

export const theme = {
  background: '#0b0e17',
  owner: {
    player: '#3b82f6',
    enemy: '#ef4444',
    neutral: '#8b93a3',
  } satisfies Record<Owner, string>,
  text: '#ffffff',
  label: '#9aa3b5',
  route: 'rgba(154, 163, 181, 0.22)',
  upgrade: '#f2c94c',
  buttonFill: 'rgba(18, 24, 38, 0.95)',
  capTrack: 'rgba(255, 255, 255, 0.08)',
  chargeTrack: 'rgba(255, 255, 255, 0.10)',
  charge: '#e8eefc',
  chargeTick: 'rgba(255, 255, 255, 0.35)',
  dragLine: 'rgba(255, 255, 255, 0.55)',
  dragTarget: '#ffffff',
  selection: 'rgba(147, 197, 253, 0.9)',
  boxFill: 'rgba(59, 130, 246, 0.12)',
  font: 'system-ui, sans-serif',
  /** Gap between planet edge and the capacity ring, in world units. */
  ringGap: 7,
  /** Gap between planet edge and the charge ring, in world units. */
  chargeGap: 17,
  /** Maximum number of dots drawn per fleet. */
  maxFleetDots: 14,
};
